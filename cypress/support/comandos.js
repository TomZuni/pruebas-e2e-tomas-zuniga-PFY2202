// Comandos propios para no repetir pasos en las pruebas.

// Abre la aplicación (rutas con "#", porque usa HashRouter) y, si se pide,
// deja activo un modo de falla del servidor mock ANTES de que cargue la página.
Cypress.Commands.add('abrir', (ruta = '/', modo) => {
  cy.visit(`/#${ruta}`, {
    onBeforeLoad(win) {
      if (modo) win.localStorage.setItem('viajes:modo-mock', modo)
    },
  })
})

// Elige un vuelo o un hotel por su id (atributos data-vuelo / data-hotel de las tarjetas).
Cypress.Commands.add('elegirVuelo', (id) => {
  cy.get(`[data-vuelo="${id}"]`).contains('button', 'Elegir este vuelo').click()
  cy.get(`[data-vuelo="${id}"]`).contains('button', 'Vuelo elegido').should('be.visible')
})

Cypress.Commands.add('elegirHotel', (id) => {
  cy.get(`[data-hotel="${id}"]`).contains('button', 'Elegir este hotel').click()
  cy.get(`[data-hotel="${id}"]`).contains('button', 'Hotel elegido').should('be.visible')
})
