// Pruebas de los servidores mock REST y GraphQL de la aplicación (handlers reales de src/mocks/handlers.js).
// Se reemplaza la espera artificial de 700 ms para que las pruebas sean rápidas.
import { delay } from 'msw'
import { servidor } from '../../test/servidor.js'
import { handlers } from '../handlers.js'
import { guardarModo } from '../modo.js'

jest.mock('msw', () => ({ ...jest.requireActual('msw'), delay: jest.fn(() => Promise.resolve()) }))

const A_GRAPHQL = (cuerpo) => fetch('http://localhost/graphql', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: cuerpo })
const CONSULTA = JSON.stringify({ query: 'query V($d: ID!) { vuelos(destinoId: $d) { id } }', variables: { d: '1' } })

beforeEach(() => servidor.use(...handlers)) // los handlers reales pasan por delante de los de prueba

describe('API REST mock', () => {
  test('GET /api/destinos devuelve los 6 destinos', async () => {
    const respuesta = await fetch('http://localhost/api/destinos')
    expect(respuesta.status).toBe(200)
    expect(await respuesta.json()).toHaveLength(6)
  })

  test('GET /api/destinos/:id devuelve un destino', async () => {
    const destino = await (await fetch('http://localhost/api/destinos/3')).json()
    expect(destino.nombre).toBe('Río de Janeiro')
  })

  test('GET /api/destinos/:id responde 404 si no existe', async () => {
    const respuesta = await fetch('http://localhost/api/destinos/999')
    expect(respuesta.status).toBe(404)
    expect((await respuesta.json()).mensaje).toMatch(/999/)
  })

  test('usa una espera simulada en cada respuesta', async () => {
    await fetch('http://localhost/api/destinos')
    expect(delay).toHaveBeenCalledWith(700)
  })
})

describe('API GraphQL mock', () => {
  test('POST /graphql ejecuta la consulta', async () => {
    const { data } = await (await A_GRAPHQL(CONSULTA)).json()
    expect(data.vuelos.length).toBeGreaterThan(0)
  })

  test('un cuerpo que no es JSON responde 400', async () => {
    const respuesta = await A_GRAPHQL('esto no es json')
    expect(respuesta.status).toBe(400)
    expect((await respuesta.json()).errors[0].message).toMatch(/JSON/)
  })

  test('un cuerpo sin "query" responde 400', async () => {
    const respuesta = await A_GRAPHQL(JSON.stringify({ variables: {} }))
    expect(respuesta.status).toBe(400)
    expect((await respuesta.json()).errors[0].message).toMatch(/query/)
  })
})

describe('modos de falla', () => {
  test('error500: REST y GraphQL responden con error 500', async () => {
    guardarModo('error500')
    expect((await fetch('http://localhost/api/destinos')).status).toBe(500)
    expect((await fetch('http://localhost/api/destinos/1')).status).toBe(500)
    expect((await A_GRAPHQL(CONSULTA)).status).toBe(500)
  })

  test('errorGraphQL: solo GraphQL falla (con HTTP 200 y "errors")', async () => {
    guardarModo('errorGraphQL')
    expect((await fetch('http://localhost/api/destinos')).status).toBe(200)
    const respuesta = await A_GRAPHQL(CONSULTA)
    expect(respuesta.status).toBe(200)
    expect((await respuesta.json()).errors[0].extensions.code).toBe('INTERNAL_SERVER_ERROR')
  })

  test('sinConexion: la petición falla como si no hubiera red', async () => {
    guardarModo('sinConexion')
    await expect(fetch('http://localhost/api/destinos')).rejects.toThrow()
  })

  test('lento: espera 4 segundos', async () => {
    guardarModo('lento')
    await fetch('http://localhost/api/destinos')
    expect(delay).toHaveBeenCalledWith(4000)
  })

  test('colgado: la espera es infinita (se simula con delay)', async () => {
    guardarModo('colgado')
    delay.mockReturnValueOnce(Promise.resolve()) // en la prueba no se espera de verdad
    await fetch('http://localhost/api/destinos')
    expect(delay).toHaveBeenCalledWith('infinite')
  })
})
