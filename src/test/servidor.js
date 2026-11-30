// Servidor MSW para las pruebas (corre en Node, sin navegador ni Service Worker).
// Responde a las mismas rutas que usa la aplicación: REST (/api/destinos) y GraphQL (/graphql).
// Cada prueba puede cambiar una respuesta con servidor.use(...) para simular fallas.
import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { DESTINOS_PRUEBA, VUELOS_PRUEBA, HOTELES_PRUEBA } from './fixtures.js'

export const handlersBase = [
  http.get('*/api/destinos', () => HttpResponse.json(DESTINOS_PRUEBA)),

  http.get('*/api/destinos/:id', ({ params }) => {
    const destino = DESTINOS_PRUEBA.find((d) => String(d.id) === params.id)
    return destino ? HttpResponse.json(destino) : HttpResponse.json({ mensaje: 'no existe' }, { status: 404 })
  }),

  http.post('*/graphql', async ({ request }) => {
    const { operationName, variables } = await request.json()
    const { destinoId, soloDisponibles } = variables
    if (!DESTINOS_PRUEBA.some((d) => String(d.id) === String(destinoId))) {
      return HttpResponse.json({ data: null, errors: [{ message: `El destino "${destinoId}" no existe`, extensions: { code: 'NOT_FOUND' } }] })
    }
    const filtrar = (lista) => lista.filter((x) => String(x.destinoId) === String(destinoId) && (!soloDisponibles || x.disponible))
    if (operationName === 'Vuelos') return HttpResponse.json({ data: { vuelos: filtrar(VUELOS_PRUEBA) } })
    if (operationName === 'Hoteles') return HttpResponse.json({ data: { hoteles: filtrar(HOTELES_PRUEBA) } })
    return HttpResponse.json({ errors: [{ message: 'Operación desconocida' }] }, { status: 400 })
  }),
]

export const servidor = setupServer(...handlersBase)
