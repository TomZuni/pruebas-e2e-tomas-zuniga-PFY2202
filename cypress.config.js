// Configuración de Cypress (pruebas end-to-end).
// Las pruebas abren la aplicación real en un navegador; las APIs REST y GraphQL las responde el
// mock de MSW que ya trae la propia aplicación (src/mocks), así que no hace falta ningún servidor aparte.
import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    viewportWidth: 1280,
    viewportHeight: 800,
    defaultCommandTimeout: 10000, // las respuestas del mock demoran ~0,5 s
    video: false,
    screenshotsFolder: 'cypress/screenshots',
  },
})
