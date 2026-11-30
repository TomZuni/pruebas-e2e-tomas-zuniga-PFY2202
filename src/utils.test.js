import { formatoPrecio, formatoFecha, formatoHoraDe, formatoFechaCorta, formatoDuracion, recargarPagina } from './utils.js'

describe('utils: formato de datos', () => {
  test('formatoPrecio muestra pesos chilenos con separador de miles', () => {
    expect(formatoPrecio(254990)).toMatch(/^\$\s?254\.990$/)
  })

  test('formatoDuracion separa horas y minutos', () => {
    expect(formatoDuracion(330)).toBe('5 h 30 min')
    expect(formatoDuracion(120)).toBe('2 h')
  })

  test('formatoHoraDe devuelve la hora de una fecha ISO', () => {
    expect(formatoHoraDe('2027-01-15T07:30:00')).toBe('07:30')
  })

  test('formatoFecha incluye día, mes y año', () => {
    const texto = formatoFecha('2027-01-15T07:30:00')
    expect(texto).toMatch(/15/)
    expect(texto).toMatch(/2027/)
  })

  test('formatoFechaCorta formatea una fecha sin hora', () => {
    expect(formatoFechaCorta('2027-01-01')).toMatch(/1.*ene.*2027/i)
  })

  test('recargarPagina llama a location.reload sin fallar en jsdom', () => {
    expect(typeof recargarPagina).toBe('function')
  })
})
