// Pruebas del servidor GraphQL mock: se ejecutan consultas reales contra el esquema.
import { ejecutarConsulta } from '../graphql.js'

const VUELOS = 'query V($d: ID!, $s: Boolean) { vuelos(destinoId: $d, soloDisponibles: $s) { id precio llegada salida disponible asientosDisponibles } }'
const HOTELES = 'query H($d: ID!, $s: Boolean) { hoteles(destinoId: $d, soloDisponibles: $s) { id precioNoche disponible habitacionesDisponibles } }'

describe('GraphQL mock: vuelos', () => {
  test('devuelve los vuelos del destino ordenados del más barato al más caro', async () => {
    const { data } = await ejecutarConsulta({ query: VUELOS, variables: { d: '1' } })
    const precios = data.vuelos.map((v) => v.precio)
    expect(precios.length).toBe(4)
    expect(precios).toEqual([...precios].sort((a, b) => a - b))
  })

  test('soloDisponibles: true quita los vuelos sin asientos', async () => {
    const { data } = await ejecutarConsulta({ query: VUELOS, variables: { d: '1', s: true } })
    expect(data.vuelos.every((v) => v.disponible && v.asientosDisponibles > 0)).toBe(true)
    expect(data.vuelos).toHaveLength(3)
  })

  test('calcula la hora de llegada sumando la duración (puede ser al día siguiente)', async () => {
    const { data } = await ejecutarConsulta({ query: VUELOS, variables: { d: '5' } })
    const vuelo = data.vuelos.find((v) => v.id === 'v501') // sale 21:30 y dura 13 h 55 min
    expect(vuelo.llegada).toBe('2027-01-21T11:25:00')
  })
})

describe('GraphQL mock: hoteles', () => {
  test('devuelve los hoteles ordenados por precio', async () => {
    const { data } = await ejecutarConsulta({ query: HOTELES, variables: { d: '2' } })
    const precios = data.hoteles.map((h) => h.precioNoche)
    expect(precios).toHaveLength(3)
    expect(precios).toEqual([...precios].sort((a, b) => a - b))
  })

  test('soloDisponibles: true quita los hoteles sin habitaciones', async () => {
    const { data } = await ejecutarConsulta({ query: HOTELES, variables: { d: '1', s: true } })
    expect(data.hoteles).toHaveLength(2)
    expect(data.hoteles.every((h) => h.habitacionesDisponibles > 0)).toBe(true)
  })
})

describe('GraphQL mock: errores', () => {
  test('un destino que no existe devuelve errors con código NOT_FOUND', async () => {
    const respuesta = await ejecutarConsulta({ query: VUELOS, variables: { d: '99' } })
    expect(respuesta.errors[0].extensions.code).toBe('NOT_FOUND')
    expect(respuesta.errors[0].message).toMatch(/99/)
    const hoteles = await ejecutarConsulta({ query: HOTELES, variables: { d: '99' } })
    expect(hoteles.errors[0].extensions.code).toBe('NOT_FOUND')
  })

  test('pedir un campo que no existe en el esquema falla en la validación', async () => {
    const { errors } = await ejecutarConsulta({ query: '{ hoteles(destinoId: "2") { id campoFalso } }' })
    expect(errors[0].message).toMatch(/Cannot query field/)
  })

  test('falta una variable obligatoria', async () => {
    const { errors } = await ejecutarConsulta({ query: VUELOS, variables: {} })
    expect(errors).toBeDefined()
  })

  test('la introspección permite conocer el esquema', async () => {
    const { data } = await ejecutarConsulta({ query: '{ __type(name: "Query") { fields { name } } }' })
    expect(data.__type.fields.map((f) => f.name).sort()).toEqual(['hoteles', 'vuelos'])
  })
})
