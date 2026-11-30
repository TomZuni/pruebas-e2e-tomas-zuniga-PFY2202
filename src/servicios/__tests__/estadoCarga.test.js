// Pruebas del contador de peticiones en curso.
import { peticionIniciada, peticionTerminada, leerPendientes, suscribir } from '../estadoCarga.js'

describe('estadoCarga', () => {
  afterEach(() => {
    while (leerPendientes() > 0) peticionTerminada()
  })

  test('empieza en cero', () => {
    expect(leerPendientes()).toBe(0)
  })

  test('cuenta las peticiones que empiezan y terminan', () => {
    peticionIniciada()
    peticionIniciada()
    expect(leerPendientes()).toBe(2)
    peticionTerminada()
    expect(leerPendientes()).toBe(1)
  })

  test('nunca baja de cero', () => {
    peticionTerminada()
    expect(leerPendientes()).toBe(0)
  })

  test('avisa a los suscritos en cada cambio y deja de avisar al desuscribirse', () => {
    const oyente = jest.fn()
    const desuscribir = suscribir(oyente)
    peticionIniciada()
    peticionTerminada()
    expect(oyente).toHaveBeenCalledTimes(2)

    desuscribir()
    peticionIniciada()
    expect(oyente).toHaveBeenCalledTimes(2)
  })
})
