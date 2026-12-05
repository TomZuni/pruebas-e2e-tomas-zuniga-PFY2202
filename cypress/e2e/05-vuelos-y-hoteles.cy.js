// E2E 5: vuelos y hoteles (API GraphQL): disponibilidad y filtro "solo disponibles".
describe('Vuelos y hoteles (GraphQL)', () => {
  it('muestra los 4 vuelos de Cusco y marca el agotado', () => {
    cy.abrir('/destinos/1/vuelos')
    cy.get('[data-vuelo]').should('have.length', 4)
    cy.get('[data-vuelo="v103"]').contains('button', 'Agotado').should('be.disabled')
  })

  it('"solo disponibles" quita el vuelo agotado', () => {
    cy.abrir('/destinos/1/vuelos')
    cy.get('[data-vuelo]').should('have.length', 4)
    cy.contains('label', 'solo vuelos disponibles').find('input').check()
    cy.get('[data-vuelo]').should('have.length', 3)
    cy.get('[data-vuelo="v103"]').should('not.exist')
  })

  it('los hoteles se filtran igual y un hotel agotado no se puede elegir', () => {
    cy.abrir('/destinos/1/hoteles')
    cy.get('[data-hotel]').should('have.length', 3)
    cy.get('[data-hotel="h103"]').contains('button', 'Agotado').should('be.disabled')
    cy.contains('label', 'solo hoteles disponibles').find('input').check()
    cy.get('[data-hotel]').should('have.length', 2)
  })

  it('elegir algo de otro destino reemplaza el viaje anterior', () => {
    cy.abrir('/destinos/1/vuelos')
    cy.elegirVuelo('v101')
    cy.abrir('/destinos/5/vuelos')
    cy.contains('h1', 'Madrid').should('be.visible')
    cy.get('[data-estado="seleccion"]').should('not.exist') // lo elegido era de Cusco
  })
})
