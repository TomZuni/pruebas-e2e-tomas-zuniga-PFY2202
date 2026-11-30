// Pruebas del estado global del viaje (Context API) y del hook useViaje.
import { renderHook, act } from '@testing-library/react'
import { ViajeProvider } from '../ViajeContext.jsx'
import useViaje from '../../hooks/useViaje.js'

const CUSCO = { id: 1, nombre: 'Cusco', pais: 'Perú', icono: '🏔️' }
const MADRID = { id: 2, nombre: 'Madrid', pais: 'España', icono: '🏰' }
const VUELO = { id: 'v1', precio: 100000 }
const HOTEL = { id: 'h1', precioNoche: 50000 }

const montar = () => renderHook(() => useViaje(), { wrapper: ViajeProvider })

describe('ViajeContext', () => {
  test('el viaje empieza vacío, con 5 noches', () => {
    const { result } = montar()
    expect(result.current.viaje).toEqual({ destino: null, vuelo: null, hotel: null, noches: 5 })
    expect(result.current.elementosElegidos).toBe(0)
  })

  test('elegir un vuelo y un hotel actualiza el viaje y el contador', () => {
    const { result } = montar()
    act(() => result.current.elegirVuelo(CUSCO, VUELO))
    expect(result.current.viaje.vuelo).toEqual(VUELO)
    expect(result.current.viaje.destino).toEqual(CUSCO)
    expect(result.current.elementosElegidos).toBe(1)

    act(() => result.current.elegirHotel(CUSCO, HOTEL))
    expect(result.current.viaje.hotel).toEqual(HOTEL)
    expect(result.current.elementosElegidos).toBe(2)
  })

  test('elegir algo de otro destino empieza un viaje nuevo', () => {
    const { result } = montar()
    act(() => result.current.elegirVuelo(CUSCO, VUELO))
    act(() => result.current.elegirHotel(MADRID, HOTEL))
    expect(result.current.viaje.destino.nombre).toBe('Madrid')
    expect(result.current.viaje.vuelo).toBeNull() // el vuelo de Cusco se descartó
    expect(result.current.viaje.hotel).toEqual(HOTEL)
  })

  test('quitarVuelo y quitarHotel eliminan solo esa parte', () => {
    const { result } = montar()
    act(() => { result.current.elegirVuelo(CUSCO, VUELO) })
    act(() => { result.current.elegirHotel(CUSCO, HOTEL) })
    act(() => result.current.quitarVuelo())
    expect(result.current.viaje.vuelo).toBeNull()
    expect(result.current.viaje.hotel).toEqual(HOTEL)
    act(() => result.current.quitarHotel())
    expect(result.current.elementosElegidos).toBe(0)
  })

  test('cambiarNoches respeta el mínimo (1) y el máximo (30)', () => {
    const { result } = montar()
    act(() => result.current.cambiarNoches(8))
    expect(result.current.viaje.noches).toBe(8)
    act(() => result.current.cambiarNoches(0))
    expect(result.current.viaje.noches).toBe(1)
    act(() => result.current.cambiarNoches(99))
    expect(result.current.viaje.noches).toBe(30)
  })

  test('reiniciar deja el viaje vacío', () => {
    const { result } = montar()
    act(() => result.current.elegirVuelo(CUSCO, VUELO))
    act(() => result.current.reiniciar())
    expect(result.current.viaje.destino).toBeNull()
  })

  test('el viaje se guarda en localStorage y se recupera al volver a montar', () => {
    const primero = montar()
    act(() => primero.result.current.elegirVuelo(CUSCO, VUELO))
    primero.unmount()
    const segundo = montar()
    expect(segundo.result.current.viaje.vuelo).toEqual(VUELO)
  })

  test('si el contenido guardado está dañado, empieza con un viaje vacío', () => {
    localStorage.setItem('viajes:mi-viaje', '{dañado')
    expect(montar().result.current.viaje.destino).toBeNull()
  })

  test('si localStorage no permite guardar, el viaje igual funciona en memoria', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('lleno') })
    const { result } = montar()
    act(() => result.current.elegirVuelo(CUSCO, VUELO))
    expect(result.current.viaje.vuelo).toEqual(VUELO)
  })

  test('useViaje fuera de ViajeProvider lanza un error claro', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useViaje())).toThrow('useViaje debe usarse dentro de <ViajeProvider>')
  })
})
