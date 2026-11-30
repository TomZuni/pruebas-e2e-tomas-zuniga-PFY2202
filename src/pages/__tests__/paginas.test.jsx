// Pruebas de las páginas con React Testing Library. Los datos llegan desde MSW (ver src/test/servidor.js).
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { servidor } from '../../test/servidor.js'
import { renderApp } from '../../test/utilidades.jsx'

const usuario = () => userEvent.setup()

describe('Inicio', () => {
  test('muestra la presentación, los pasos y 3 destinos destacados desde la API', async () => {
    renderApp('/')
    expect(screen.getByRole('heading', { name: /Tu próximo viaje empieza aquí/ })).toBeInTheDocument()
    expect(screen.getByText('Cargando destinos...')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Cusco' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Madrid' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem', { name: '' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: /1\. Elige un destino/ })).toBeInTheDocument()
  })

  test('si la API falla muestra un error con opción de reintentar', async () => {
    servidor.use(http.get('*/api/destinos', () => HttpResponse.json({}, { status: 500 }), { once: true }))
    renderApp('/')
    expect(await screen.findByRole('alert')).toHaveTextContent('El servidor tuvo un problema')
    await usuario().click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('heading', { name: 'Cusco' })).toBeInTheDocument()
  })

  test('el botón principal lleva a Destinos', async () => {
    renderApp('/')
    await usuario().click(screen.getByRole('link', { name: 'Explorar destinos' }))
    expect(await screen.findByRole('heading', { name: 'Destinos', level: 1 })).toBeInTheDocument()
  })
})

describe('Destinos', () => {
  test('lista los destinos y muestra el contador', async () => {
    renderApp('/destinos')
    expect(await screen.findByText('Mostrando 3 de 3 destinos')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /Ver vuelos y hoteles/ })).toHaveLength(3)
  })

  test('el filtro por continente muestra solo esos destinos y se puede volver a "Todos"', async () => {
    renderApp('/destinos')
    await screen.findByText('Mostrando 3 de 3 destinos')
    await usuario().click(screen.getByRole('button', { name: /Europa/ }))
    expect(screen.getByText('Mostrando 2 de 3 destinos')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Cusco' })).not.toBeInTheDocument()
    await usuario().click(screen.getByRole('button', { name: /Todos/ }))
    expect(screen.getByText('Mostrando 3 de 3 destinos')).toBeInTheDocument()
  })

  test('el buscador filtra por nombre o país', async () => {
    renderApp('/destinos')
    await screen.findByText('Mostrando 3 de 3 destinos')
    await usuario().type(screen.getByLabelText('Buscar destino o país'), 'itali')
    expect(screen.getByText('Mostrando 1 de 3 destinos')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Roma' })).toBeInTheDocument()
  })

  test('una búsqueda sin coincidencias muestra un mensaje', async () => {
    renderApp('/destinos')
    await screen.findByText('Mostrando 3 de 3 destinos')
    await usuario().type(screen.getByLabelText('Buscar destino o país'), 'zzzz')
    expect(screen.getByRole('heading', { name: 'Sin resultados' })).toBeInTheDocument()
  })

  test('si no hay destinos muestra el estado vacío', async () => {
    servidor.use(http.get('*/api/destinos', () => HttpResponse.json([])))
    renderApp('/destinos')
    expect(await screen.findByRole('heading', { name: 'Aún no hay destinos' })).toBeInTheDocument()
  })

  test('si falla la API muestra el error', async () => {
    servidor.use(http.get('*/api/destinos', () => HttpResponse.error()))
    renderApp('/destinos')
    expect(await screen.findByRole('alert')).toHaveTextContent('No hay conexión con el servidor')
  })
})

describe('Detalle del destino (rutas anidadas)', () => {
  test('/destinos/:id redirige a la pestaña de vuelos y muestra la información del destino (REST)', async () => {
    renderApp('/destinos/1')
    expect(await screen.findByRole('heading', { name: 'Cusco', level: 1 })).toBeInTheDocument()
    expect(screen.getByText(/Perú · América del Sur/)).toBeInTheDocument()
    expect(screen.getByText('Valle Sagrado')).toBeInTheDocument()
    expect(screen.getByText(/Mejor época para viajar:/)).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: /Vuelos desde Santiago a Cusco/ })).toBeInTheDocument()
  })

  test('muestra los vuelos de GraphQL', async () => {
    renderApp('/destinos/1/vuelos')
    expect(await screen.findByText(/Pacífico Air/)).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(3)
  })

  test('"solo disponibles" vuelve a consultar con la variable y quita el agotado', async () => {
    renderApp('/destinos/1/vuelos')
    await screen.findByText(/Pacífico Air/)
    await usuario().click(screen.getByLabelText('Mostrar solo vuelos disponibles'))
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2))
    expect(screen.queryByText('Sin asientos disponibles')).not.toBeInTheDocument()
  })

  test('cambiar de pestaña a Hoteles muestra los hoteles (GraphQL)', async () => {
    renderApp('/destinos/1/vuelos')
    await screen.findByText(/Pacífico Air/)
    await usuario().click(screen.getByRole('link', { name: /Hoteles/ }))
    expect(await screen.findByRole('heading', { name: 'Hotel Plaza Inca' })).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(3)
    await usuario().click(screen.getByLabelText('Mostrar solo hoteles disponibles'))
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2))
  })

  test('un destino que no existe muestra un 404 sin consultar GraphQL', async () => {
    let consultasGraphQL = 0
    servidor.use(http.post('*/graphql', () => { consultasGraphQL += 1; return HttpResponse.json({ data: {} }) }))
    renderApp('/destinos/99/vuelos')
    expect(await screen.findByRole('alert')).toHaveTextContent('No encontramos lo que buscas')
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver todos los destinos' })).toBeInTheDocument()
    expect(consultasGraphQL).toBe(0)
  })

  test('si GraphQL falla, el destino se ve igual y los vuelos muestran el error con Reintentar', async () => {
    servidor.use(http.post('*/graphql', () => HttpResponse.json({ data: null, errors: [{ message: 'caído', extensions: { code: 'INTERNAL_SERVER_ERROR' } }] }), { once: true }))
    renderApp('/destinos/1/vuelos')
    expect(await screen.findByRole('alert')).toHaveTextContent('El servicio de vuelos y hoteles falló')
    expect(screen.getByRole('heading', { name: 'Cusco', level: 1 })).toBeInTheDocument()
    await usuario().click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText(/Pacífico Air/)).toBeInTheDocument()
  })

  test('si GraphQL cae pero hay vuelos guardados, los muestra con un aviso', async () => {
    renderApp('/destinos/1/vuelos')
    await screen.findByText(/Pacífico Air/)
    // el usuario vuelve más tarde (se pierde el caché en memoria) y el servicio está caído
    const { vaciarCache } = require('../../servicios/api.js')
    vaciarCache()
    servidor.use(http.post('*/graphql', () => HttpResponse.json({ data: null, errors: [{ message: 'caído', extensions: { code: 'INTERNAL_SERVER_ERROR' } }] })))
    renderApp('/destinos/1/vuelos')
    expect(await screen.findByText(/No pudimos actualizar los datos/)).toBeInTheDocument()
    expect(screen.getAllByText(/Pacífico Air/).length).toBeGreaterThan(0)
  })

  test('sin vuelos o sin hoteles se muestra un estado vacío', async () => {
    servidor.use(http.post('*/graphql', () => HttpResponse.json({ data: { vuelos: [], hoteles: [] } })))
    renderApp('/destinos/1/vuelos')
    expect(await screen.findByRole('heading', { name: 'No hay vuelos para mostrar' })).toBeInTheDocument()
    await usuario().click(screen.getByRole('link', { name: /Hoteles/ }))
    expect(await screen.findByRole('heading', { name: 'No hay hoteles para mostrar' })).toBeInTheDocument()
  })
})

describe('Mi viaje', () => {
  test('sin selección muestra un estado vacío con enlace a destinos', () => {
    renderApp('/mi-viaje')
    expect(screen.getByRole('heading', { name: 'Aún no armas tu viaje' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Explorar destinos' })).toHaveAttribute('href', '/destinos')
  })

  test('con un viaje guardado calcula el total y deja cambiar las noches', async () => {
    localStorage.setItem('viajes:mi-viaje', JSON.stringify({
      destino: { id: 1, nombre: 'Cusco', pais: 'Perú', icono: '🏔️' },
      vuelo: { id: 'v2', aerolinea: 'Pacífico Air', numero: 'PA 118', origen: 'Santiago (SCL)', destino: 'Cusco (CUZ)', salida: '2027-01-15T23:10:00', llegada: '2027-01-16T05:10:00', precio: 254990 },
      hotel: { id: 'h1', nombre: 'Hotel Plaza Inca', zona: 'Centro', precioNoche: 89990 },
      noches: 5,
    }))
    renderApp('/mi-viaje')
    expect(screen.getByRole('heading', { name: /Mi viaje a Cusco/ })).toBeInTheDocument()
    const total = document.querySelector('[data-total]')
    expect(total).toHaveTextContent('704.940') // 254.990 + 5 x 89.990

    await usuario().click(screen.getByRole('button', { name: /Sumar uno/ }))
    expect(total).toHaveTextContent('794.930') // 6 noches
    await usuario().click(screen.getByRole('button', { name: /Restar uno/ }))
    await usuario().click(screen.getByRole('button', { name: /Restar uno/ }))
    expect(total).toHaveTextContent('614.950') // 4 noches
  })

  test('el botón Confirmar está deshabilitado hasta tener vuelo y hotel', () => {
    localStorage.setItem('viajes:mi-viaje', JSON.stringify({ destino: { id: 1, nombre: 'Cusco', pais: 'Perú', icono: '🏔️' }, vuelo: { id: 'v1', precio: 1000, salida: '2027-01-15T07:30:00', llegada: '2027-01-15T13:00:00' }, hotel: null, noches: 5 }))
    renderApp('/mi-viaje')
    expect(screen.getByRole('button', { name: 'Confirmar viaje' })).toBeDisabled()
    expect(screen.getByText('Elige un vuelo y un hotel para poder confirmar.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver hoteles' })).toHaveAttribute('href', '/destinos/1/hoteles')
  })

  test('sin vuelo sugiere ver vuelos, y se puede quitar el vuelo o el hotel elegidos', async () => {
    localStorage.setItem('viajes:mi-viaje', JSON.stringify({
      destino: { id: 1, nombre: 'Cusco', pais: 'Perú', icono: '🏔️' },
      vuelo: { id: 'v1', aerolinea: 'X', numero: '1', origen: 'a', destino: 'b', precio: 1000, salida: '2027-01-15T07:30:00', llegada: '2027-01-15T13:00:00' },
      hotel: { id: 'h1', nombre: 'H', zona: 'Z', precioNoche: 500 }, noches: 2,
    }))
    renderApp('/mi-viaje')
    await usuario().click(screen.getByRole('button', { name: 'Quitar vuelo' }))
    expect(screen.getByRole('link', { name: 'Ver vuelos' })).toHaveAttribute('href', '/destinos/1/vuelos')
    await usuario().click(screen.getByRole('button', { name: 'Quitar hotel' }))
    expect(screen.getByRole('link', { name: 'Ver hoteles' })).toBeInTheDocument()
  })

  test('"Empezar de nuevo" vacía el viaje', async () => {
    localStorage.setItem('viajes:mi-viaje', JSON.stringify({ destino: { id: 1, nombre: 'Cusco', pais: 'Perú', icono: '🏔️' }, vuelo: null, hotel: null, noches: 5 }))
    renderApp('/mi-viaje')
    await usuario().click(screen.getByRole('button', { name: 'Empezar de nuevo' }))
    expect(screen.getByRole('heading', { name: 'Aún no armas tu viaje' })).toBeInTheDocument()
  })

  test('confirmar el viaje muestra el mensaje y limpia la selección', async () => {
    localStorage.setItem('viajes:mi-viaje', JSON.stringify({
      destino: { id: 1, nombre: 'Cusco', pais: 'Perú', icono: '🏔️' },
      vuelo: { id: 'v1', aerolinea: 'X', numero: '1', origen: 'a', destino: 'b', precio: 100000, salida: '2027-01-15T07:30:00', llegada: '2027-01-15T13:00:00' },
      hotel: { id: 'h1', nombre: 'H', zona: 'Z', precioNoche: 50000 }, noches: 2,
    }))
    renderApp('/mi-viaje')
    await usuario().click(screen.getByRole('button', { name: 'Confirmar viaje' }))
    expect(screen.getByRole('heading', { name: '¡Viaje confirmado!' })).toBeInTheDocument()
    expect(screen.getByText(/Cusco por .*200\.000/)).toBeInTheDocument()
    expect(screen.queryByLabelText(/elementos elegidos/)).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('viajes:mi-viaje')).destino).toBeNull()
  })
})

describe('Página no encontrada', () => {
  test('una ruta que no existe muestra el 404 con enlace al inicio', () => {
    renderApp('/ruta/inexistente')
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
  })
})

describe('Flujo completo: armar un viaje', () => {
  test('destinos -> Cusco -> vuelo -> hotel -> Mi viaje -> confirmar', async () => {
    const u = usuario()
    renderApp('/destinos')

    // 1. Elegir destino (API REST)
    await u.click(await screen.findByRole('link', { name: /Cusco/ }))
    expect(await screen.findByRole('heading', { name: 'Cusco', level: 1 })).toBeInTheDocument()

    // 2. Elegir vuelo (API GraphQL): el menú muestra 1 elemento
    const vuelo = (await screen.findByText(/Pacífico Air/)).closest('article')
    await u.click(within(vuelo).getByRole('button', { name: 'Elegir este vuelo' }))
    expect(within(vuelo).getByRole('button', { name: /Vuelo elegido/ })).toBeInTheDocument()
    expect(screen.getByLabelText('1 elementos elegidos')).toBeInTheDocument()
    expect(screen.getByText(/Tu selección:/).closest('[data-estado="seleccion"]')).toHaveTextContent('Pacífico Air PA 118')

    // 3. Elegir hotel (API GraphQL)
    await u.click(screen.getByRole('link', { name: /Hoteles/ }))
    const hotel = (await screen.findByRole('heading', { name: 'Hotel Plaza Inca' })).closest('article')
    await u.click(within(hotel).getByRole('button', { name: 'Elegir este hotel' }))
    expect(screen.getByLabelText('2 elementos elegidos')).toBeInTheDocument()

    // 4. Ver el resumen: 254.990 + 5 noches x 89.990
    await u.click(screen.getByRole('link', { name: /Mi viaje/ }))
    expect(await screen.findByRole('heading', { name: /Mi viaje a Cusco/ })).toBeInTheDocument()
    expect(document.querySelector('[data-total]')).toHaveTextContent('704.940')

    // 5. Confirmar
    await u.click(screen.getByRole('button', { name: 'Confirmar viaje' }))
    expect(screen.getByRole('heading', { name: '¡Viaje confirmado!' })).toBeInTheDocument()
    expect(screen.queryByLabelText(/elementos elegidos/)).not.toBeInTheDocument()
  })

  test('elegir algo de otro destino reemplaza el viaje anterior', async () => {
    const u = usuario()
    renderApp('/destinos/1/vuelos')
    const vuelo = (await screen.findByText(/Pacífico Air/)).closest('article')
    await u.click(within(vuelo).getByRole('button', { name: 'Elegir este vuelo' }))
    expect(screen.getByLabelText('1 elementos elegidos')).toBeInTheDocument()

    await u.click(screen.getByRole('link', { name: 'Destinos' }))
    await u.click(await screen.findByRole('link', { name: /Madrid/ }))
    await screen.findByRole('heading', { name: 'Madrid', level: 1 })
    expect(screen.queryByText(/Tu selección:/)).not.toBeInTheDocument() // lo elegido era de Cusco
  })
})
