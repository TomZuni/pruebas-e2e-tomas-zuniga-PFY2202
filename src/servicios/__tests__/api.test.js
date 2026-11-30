// Pruebas del cliente de la API (REST y GraphQL) usando MSW como servidor falso.
import { http, HttpResponse } from 'msw'
import { servidor } from '../../test/servidor.js'
import { DESTINOS_PRUEBA } from '../../test/fixtures.js'
import {
  obtener, consultarGraphQL, ErrorApi, leerCache, leerRespaldo, borrarRespaldos, claveRest, claveGraphQL, rutas, vaciarCache,
} from '../api.js'
import { CONSULTA_VUELOS } from '../consultas.js'
import { leerPendientes } from '../estadoCarga.js'

// Atrapa el error de una promesa para poder revisarlo.
async function errorDe(promesa) {
  try {
    await promesa
  } catch (error) {
    return error
  }
  throw new Error('Se esperaba un error y la petición terminó bien')
}

describe('API REST: obtener()', () => {
  test('devuelve los datos de una respuesta 200', async () => {
    const destinos = await obtener(rutas.destinos)
    expect(destinos).toHaveLength(3)
    expect(destinos[0].nombre).toBe('Cusco')
  })

  test('rutas.destino arma la ruta de un destino', () => {
    expect(rutas.destino(5)).toBe('/destinos/5')
  })

  test('guarda la respuesta en caché y en el respaldo', async () => {
    await obtener(rutas.destinos)
    expect(leerCache(claveRest(rutas.destinos))).toHaveLength(3)
    expect(leerRespaldo(claveRest(rutas.destinos))).toHaveLength(3)
  })

  test('la segunda vez responde desde el caché, sin nueva petición', async () => {
    let llamadas = 0
    servidor.use(http.get('*/api/destinos', () => { llamadas += 1; return HttpResponse.json(DESTINOS_PRUEBA) }))
    await obtener(rutas.destinos)
    await obtener(rutas.destinos)
    expect(llamadas).toBe(1)
  })

  test('forzar: true se salta el caché y vuelve a pedir', async () => {
    let llamadas = 0
    servidor.use(http.get('*/api/destinos', () => { llamadas += 1; return HttpResponse.json(DESTINOS_PRUEBA) }))
    await obtener(rutas.destinos)
    await obtener(rutas.destinos, { forzar: true })
    expect(llamadas).toBe(2)
  })

  test('dos peticiones iguales a la vez comparten una sola petición', async () => {
    let llamadas = 0
    servidor.use(http.get('*/api/destinos', () => { llamadas += 1; return HttpResponse.json(DESTINOS_PRUEBA) }))
    const [a, b] = await Promise.all([obtener(rutas.destinos), obtener(rutas.destinos)])
    expect(llamadas).toBe(1)
    expect(a).toEqual(b)
  })

  test('cuenta las peticiones en curso y vuelve a cero al terminar', async () => {
    const promesa = obtener(rutas.destinos)
    expect(leerPendientes()).toBe(1)
    await promesa
    expect(leerPendientes()).toBe(0)
  })

  test('el caché vence pasado el tiempo de vigencia', async () => {
    await obtener(rutas.destinos)
    const ahora = Date.now()
    jest.spyOn(Date, 'now').mockReturnValue(ahora + 6 * 60 * 1000) // 6 minutos después
    expect(leerCache(claveRest(rutas.destinos))).toBeUndefined()
  })

  test('vaciarCache elimina los datos en memoria', async () => {
    await obtener(rutas.destinos)
    vaciarCache()
    expect(leerCache(claveRest(rutas.destinos))).toBeUndefined()
  })
})

describe('API REST: errores', () => {
  test('404 -> ErrorApi "no-encontrado", que no es recuperable', async () => {
    const error = await errorDe(obtener(rutas.destino(99)))
    expect(error).toBeInstanceOf(ErrorApi)
    expect(error.tipo).toBe('no-encontrado')
    expect(error.estado).toBe(404)
    expect(error.recuperable).toBe(false)
  })

  test('500 -> ErrorApi "servidor", que sí es recuperable', async () => {
    servidor.use(http.get('*/api/destinos', () => HttpResponse.json({}, { status: 500 })))
    const error = await errorDe(obtener(rutas.destinos))
    expect(error.tipo).toBe('servidor')
    expect(error.estado).toBe(500)
    expect(error.recuperable).toBe(true)
  })

  test('otro código 4xx -> ErrorApi "cliente"', async () => {
    servidor.use(http.get('*/api/destinos', () => HttpResponse.json({}, { status: 403 })))
    const error = await errorDe(obtener(rutas.destinos))
    expect(error.tipo).toBe('cliente')
    expect(error.recuperable).toBe(false)
  })

  test('falla de red -> ErrorApi "red"', async () => {
    servidor.use(http.get('*/api/destinos', () => HttpResponse.error()))
    const error = await errorDe(obtener(rutas.destinos))
    expect(error.tipo).toBe('red')
    expect(error.recuperable).toBe(true)
  })

  test('JSON ilegible en una respuesta 200 -> ErrorApi "respuesta"', async () => {
    servidor.use(http.get('*/api/destinos', () => new HttpResponse('esto no es json', { status: 200 })))
    const error = await errorDe(obtener(rutas.destinos))
    expect(error.tipo).toBe('respuesta')
  })

  test('un error no se guarda en caché y libera la petición en curso', async () => {
    servidor.use(http.get('*/api/destinos', () => HttpResponse.json({}, { status: 500 })))
    await errorDe(obtener(rutas.destinos))
    expect(leerCache(claveRest(rutas.destinos))).toBeUndefined()
    expect(leerPendientes()).toBe(0)
  })

  test('si el servidor no responde, a los 8 segundos se corta con "tiempo"', async () => {
    jest.useFakeTimers()
    // fetch falso que nunca responde, pero respeta la cancelación (AbortController)
    jest.spyOn(globalThis, 'fetch').mockImplementation(
      (url, { signal }) =>
        new Promise((resolve, reject) => {
          signal.addEventListener('abort', () => reject(Object.assign(new Error('cancelado'), { name: 'AbortError' })))
        }),
    )
    const promesa = errorDe(obtener(rutas.destinos))
    await jest.advanceTimersByTimeAsync(8000)
    const error = await promesa
    expect(error.tipo).toBe('tiempo')
    expect(error.recuperable).toBe(true)
    jest.useRealTimers()
  })
})

describe('API GraphQL: consultarGraphQL()', () => {
  test('envía la consulta con sus variables y devuelve el contenido de "data"', async () => {
    const datos = await consultarGraphQL(CONSULTA_VUELOS, { destinoId: '1', soloDisponibles: false })
    expect(datos.vuelos).toHaveLength(3)
    expect(datos.vuelos[0]).toHaveProperty('aerolinea')
  })

  test('la variable soloDisponibles cambia el resultado y usa otra clave de caché', async () => {
    const todos = await consultarGraphQL(CONSULTA_VUELOS, { destinoId: '1', soloDisponibles: false })
    const disponibles = await consultarGraphQL(CONSULTA_VUELOS, { destinoId: '1', soloDisponibles: true })
    expect(todos.vuelos).toHaveLength(3)
    expect(disponibles.vuelos).toHaveLength(2)
    expect(claveGraphQL(CONSULTA_VUELOS, { a: 1 })).not.toBe(claveGraphQL(CONSULTA_VUELOS, { a: 2 }))
  })

  test('la clave de GraphQL funciona también sin variables', () => {
    expect(claveGraphQL(CONSULTA_VUELOS)).toBe('graphql:Vuelos:{}')
  })

  test('repetir la misma consulta usa el caché', async () => {
    let llamadas = 0
    servidor.use(http.post('*/graphql', () => { llamadas += 1; return HttpResponse.json({ data: { vuelos: [] } }) }))
    await consultarGraphQL(CONSULTA_VUELOS, { destinoId: '1' })
    await consultarGraphQL(CONSULTA_VUELOS, { destinoId: '1' })
    expect(llamadas).toBe(1)
  })

  test('envía el cuerpo con query, variables y operationName', async () => {
    let cuerpo
    servidor.use(http.post('*/graphql', async ({ request }) => { cuerpo = await request.json(); return HttpResponse.json({ data: { vuelos: [] } }) }))
    await consultarGraphQL(CONSULTA_VUELOS, { destinoId: '2' })
    expect(cuerpo.operationName).toBe('Vuelos')
    expect(cuerpo.variables).toEqual({ destinoId: '2' })
    expect(cuerpo.query).toContain('query Vuelos')
  })
})

describe('API GraphQL: errores', () => {
  test('errors con código NOT_FOUND (HTTP 200) -> "no-encontrado"', async () => {
    const error = await errorDe(consultarGraphQL(CONSULTA_VUELOS, { destinoId: '99' }))
    expect(error.tipo).toBe('no-encontrado')
    expect(error.message).toMatch(/99/)
  })

  test('errors con código INTERNAL_SERVER_ERROR -> "graphql", recuperable', async () => {
    servidor.use(http.post('*/graphql', () => HttpResponse.json({ data: null, errors: [{ message: 'falló', extensions: { code: 'INTERNAL_SERVER_ERROR' } }] })))
    const error = await errorDe(consultarGraphQL(CONSULTA_VUELOS, { destinoId: '1' }))
    expect(error.tipo).toBe('graphql')
    expect(error.recuperable).toBe(true)
  })

  test('errors sin código (consulta inválida) -> "cliente"', async () => {
    servidor.use(http.post('*/graphql', () => HttpResponse.json({ errors: [{ message: 'Cannot query field "x"' }] })))
    const error = await errorDe(consultarGraphQL(CONSULTA_VUELOS, { destinoId: '1' }))
    expect(error.tipo).toBe('cliente')
    expect(error.message).toMatch(/Cannot query/)
  })

  test('errors vacío -> mensaje genérico', async () => {
    servidor.use(http.post('*/graphql', () => HttpResponse.json({ errors: [{}], data: null })))
    const error = await errorDe(consultarGraphQL(CONSULTA_VUELOS, { destinoId: '1' }))
    expect(error.message).toMatch(/no es válida/)
  })

  test('HTTP 400 con arreglo errors -> error de GraphQL', async () => {
    servidor.use(http.post('*/graphql', () => HttpResponse.json({ errors: [{ message: 'Falta el campo "query"' }] }, { status: 400 })))
    const error = await errorDe(consultarGraphQL(CONSULTA_VUELOS, { destinoId: '1' }))
    expect(error.tipo).toBe('cliente')
    expect(error.message).toMatch(/query/)
  })

  test('HTTP 500 en GraphQL -> "servidor"', async () => {
    servidor.use(http.post('*/graphql', () => HttpResponse.json({}, { status: 500 })))
    const error = await errorDe(consultarGraphQL(CONSULTA_VUELOS, { destinoId: '1' }))
    expect(error.tipo).toBe('servidor')
  })
})

describe('respaldo en localStorage', () => {
  test('leerRespaldo devuelve null si no hay nada guardado', () => {
    expect(leerRespaldo('clave-que-no-existe')).toBeNull()
  })

  test('leerRespaldo devuelve null si el contenido guardado está dañado', () => {
    localStorage.setItem('viajes:respaldo:rest:/destinos', '{no es json')
    expect(leerRespaldo('rest:/destinos')).toBeNull()
  })

  test('borrarRespaldos elimina solo los respaldos de la aplicación', async () => {
    await obtener(rutas.destinos)
    localStorage.setItem('otra-cosa', 'se queda')
    borrarRespaldos()
    expect(leerRespaldo(claveRest(rutas.destinos))).toBeNull()
    expect(localStorage.getItem('otra-cosa')).toBe('se queda')
  })

  test('si localStorage falla, las funciones no rompen la aplicación', async () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('lleno') })
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado') })
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('bloqueado') })
    await expect(obtener(rutas.destinos)).resolves.toHaveLength(3) // guardarRespaldo falla en silencio
    expect(leerRespaldo('lo-que-sea')).toBeNull()
    expect(() => borrarRespaldos()).not.toThrow()
  })
})
