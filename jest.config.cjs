// Configuración de Jest.
module.exports = {
  // Entorno que simula un navegador (jsdom) y además incluye fetch, Response, etc. para que MSW funcione.
  testEnvironment: 'jest-fixed-jsdom',
  testEnvironmentOptions: { customExportConditions: [''] },

  // Se ejecuta antes de cada archivo de pruebas: matchers de jest-dom y servidor MSW.
  setupFilesAfterEnv: ['<rootDir>/src/test/setupTests.js'],

  // Cada import de "config.js" (que usa import.meta de Vite) se reemplaza por una versión para pruebas.
  moduleNameMapper: {
    '^(\\.{1,2}/)+config\\.js$': '<rootDir>/src/test/config.js',
    '\\.css$': '<rootDir>/src/test/archivoVacio.js',
  },

  // Babel también debe procesar archivos .mjs, y dos dependencias de msw que se publican solo como módulos ES.
  transform: { '\\.[mc]?[jt]sx?$': 'babel-jest' },
  transformIgnorePatterns: ['/node_modules/(?!(rettime|until-async|@open-draft)/)'],

  testMatch: ['<rootDir>/src/**/*.test.{js,jsx}'],

  // ---- Cobertura (npm run test:coverage)
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    '!src/main.jsx', '!src/config.js', // punto de entrada: solo arranca la aplicación en el navegador
    '!src/mocks/browser.js', // arranque del Service Worker: solo existe en el navegador real
    '!src/test/**', // utilidades de las pruebas
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'html', 'lcov'],
  // La actividad pide al menos 50% en sentencias, funciones y líneas.
  coverageThreshold: {
    global: { statements: 50, functions: 50, lines: 50 },
  },
}
