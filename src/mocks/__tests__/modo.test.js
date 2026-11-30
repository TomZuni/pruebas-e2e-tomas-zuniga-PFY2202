// Pruebas de los modos de funcionamiento del servidor mock.
import { MODOS, leerModo, guardarModo } from '../modo.js'

describe('modo del servidor mock', () => {
  test('por defecto es "normal"', () => {
    expect(leerModo()).toBe('normal')
  })

  test('guardarModo y leerModo guardan y recuperan el modo elegido', () => {
    guardarModo('error500')
    expect(leerModo()).toBe('error500')
  })

  test('un modo desconocido vuelve a "normal"', () => {
    localStorage.setItem('viajes:modo-mock', 'inventado')
    expect(leerModo()).toBe('normal')
  })

  test('hay un modo por cada falla que se puede simular', () => {
    expect(MODOS.map((m) => m.id)).toEqual(['normal', 'lento', 'error500', 'errorGraphQL', 'sinConexion', 'colgado'])
  })

  test('si localStorage no está disponible, no rompe y usa "normal"', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado') })
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('bloqueado') })
    expect(leerModo()).toBe('normal')
    expect(() => guardarModo('lento')).not.toThrow()
  })
})
