// Pruebas del menú, el panel de pruebas del mock y la estructura común (Layout).
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp, renderConViaje } from '../../test/utilidades.jsx'
import * as utils from '../../utils.js'
import { obtener, rutas, leerRespaldo, claveRest } from '../../servicios/api.js'
import MenuPrincipal from '../MenuPrincipal.jsx'
import PanelPruebas from '../PanelPruebas.jsx'
import { leerModo } from '../../mocks/modo.js'

describe('MenuPrincipal', () => {
  test('muestra los tres enlaces y marca el activo', () => {
    renderConViaje(<MenuPrincipal />, { ruta: '/destinos' })
    expect(screen.getByRole('link', { name: 'Inicio' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Destinos' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /Mi viaje/ })).toHaveAttribute('href', '/mi-viaje')
  })

  test('sin nada elegido no muestra la insignia de Mi viaje', () => {
    renderConViaje(<MenuPrincipal />)
    expect(screen.queryByLabelText(/elementos elegidos/)).not.toBeInTheDocument()
  })

  test('muestra la insignia cuando hay un viaje guardado', () => {
    localStorage.setItem('viajes:mi-viaje', JSON.stringify({ destino: { id: 1 }, vuelo: { id: 'v1' }, hotel: { id: 'h1' }, noches: 5 }))
    renderConViaje(<MenuPrincipal />)
    expect(screen.getByLabelText('2 elementos elegidos')).toBeInTheDocument()
  })
})

describe('PanelPruebas', () => {
  beforeEach(() => jest.spyOn(utils, 'recargarPagina').mockImplementation(() => {}))

  test('muestra las 6 opciones y el modo actual marcado', () => {
    renderConViaje(<PanelPruebas />)
    expect(screen.getAllByRole('radio')).toHaveLength(6)
    expect(screen.getByRole('radio', { name: /Normal/ })).toBeChecked()
    expect(screen.queryByText('Error 500', { selector: 'span.rounded-full' })).not.toBeInTheDocument()
  })

  test('elegir un modo lo guarda y recarga la página', async () => {
    renderConViaje(<PanelPruebas />)
    await userEvent.setup().click(screen.getByRole('radio', { name: /Error 500/ }))
    expect(leerModo()).toBe('error500')
    expect(utils.recargarPagina).toHaveBeenCalledTimes(1)
  })

  test('si hay un modo activo, lo muestra junto al título', () => {
    localStorage.setItem('viajes:modo-mock', 'lento')
    renderConViaje(<PanelPruebas />)
    expect(screen.getByRole('radio', { name: /Lento/ })).toBeChecked()
    expect(within(screen.getByText(/Panel de pruebas/).closest('summary')).getByText('Lento (4 s)')).toBeInTheDocument()
  })

  test('"Borrar datos guardados" elimina los respaldos y recarga', async () => {
    await obtener(rutas.destinos)
    expect(leerRespaldo(claveRest(rutas.destinos))).not.toBeNull()
    renderConViaje(<PanelPruebas />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Borrar datos guardados/ }))
    expect(leerRespaldo(claveRest(rutas.destinos))).toBeNull()
    expect(utils.recargarPagina).toHaveBeenCalled()
  })
})

describe('Layout', () => {
  test('actualiza el título de la pestaña según la página', async () => {
    renderApp('/destinos')
    await waitFor(() => expect(document.title).toBe('Destinos | Horizonte Viajes'))
  })

  test('el título de una página de destino es "Vuelos y hoteles"', async () => {
    renderApp('/destinos/1/hoteles')
    await waitFor(() => expect(document.title).toBe('Vuelos y hoteles | Horizonte Viajes'))
  })

  test('una ruta inexistente tiene su propio título', async () => {
    renderApp('/no-existe')
    await waitFor(() => expect(document.title).toBe('Página no encontrada | Horizonte Viajes'))
  })

  test('si el navegador no pudo iniciar el mock, avisa con un mensaje', () => {
    renderApp('/mi-viaje', { mockFallo: true })
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron iniciar las APIs mock')
  })

  test('sin fallo del mock no aparece el aviso', () => {
    renderApp('/mi-viaje')
    expect(screen.queryByText(/No se pudieron iniciar las APIs mock/)).not.toBeInTheDocument()
  })
})
