// Se ejecuta antes de cada archivo de pruebas.
import '@testing-library/jest-dom'
import { servidor } from './servidor.js'
import { vaciarCache } from '../servicios/api.js'

// Se enciende el servidor MSW: cualquier fetch sin respuesta definida hace fallar la prueba.
beforeAll(() => servidor.listen({ onUnhandledRequest: 'error' }))

afterEach(() => {
  servidor.resetHandlers() // se quitan los cambios hechos con servidor.use(...)
  vaciarCache() // cada prueba parte sin datos en caché
  localStorage.clear() // ... y sin datos guardados en el navegador
  jest.restoreAllMocks()
})

afterAll(() => servidor.close())

// jsdom no implementa scrollTo; el Layout lo llama al cambiar de página.
beforeAll(() => { window.scrollTo = () => {} })
