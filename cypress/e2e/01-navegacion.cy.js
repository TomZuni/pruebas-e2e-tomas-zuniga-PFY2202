// E2E 1: navegación básica por la aplicación.
describe('Navegación', () => {
  it('desde el inicio llega a Destinos y el menú marca la página activa', () => {
    cy.abrir('/')
    cy.contains('h1', 'Tu próximo viaje empieza aquí').should('be.visible')
    cy.contains('a', 'Explorar destinos').click()
    cy.location('hash').should('eq', '#/destinos')
    cy.contains('h1', 'Destinos').should('be.visible')
    cy.get('nav a[aria-current="page"]').should('contain.text', 'Destinos')
    cy.title().should('eq', 'Destinos | Horizonte Viajes')
  })

  it('el inicio muestra destinos destacados cargados desde la API REST', () => {
    cy.abrir('/')
    cy.contains('h3', 'Cusco').should('be.visible')
    cy.contains('h3', 'Buenos Aires').should('be.visible')
    cy.get('h3').should('have.length', 3 + 3) // 3 destacados + 3 pasos de "Así de simple"
  })

  it('una ruta inexistente muestra la página 404 y permite volver al inicio', () => {
    cy.abrir('/ruta/que/no/existe')
    cy.contains('h2', 'Página no encontrada').should('be.visible')
    cy.contains('a', 'Volver al inicio').click()
    cy.location('hash').should('eq', '#/')
  })
})
