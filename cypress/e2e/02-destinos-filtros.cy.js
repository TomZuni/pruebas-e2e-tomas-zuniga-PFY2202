// E2E 2: lista de destinos (API REST), filtro por continente y buscador.
describe('Destinos: filtros y búsqueda', () => {
  beforeEach(() => cy.abrir('/destinos'))

  it('lista los 6 destinos que entrega la API REST', () => {
    cy.contains('Mostrando 6 de 6 destinos').should('be.visible')
    cy.contains('a', 'Ver vuelos y hoteles').should('exist')
    cy.get('a').filter(':contains("Ver vuelos y hoteles")').should('have.length', 6)
  })

  it('el filtro por continente deja solo los destinos de Europa y se puede volver a "Todos"', () => {
    cy.contains('Mostrando 6 de 6 destinos')
    cy.contains('button', 'Europa').click()
    cy.contains('Mostrando 2 de 6 destinos').should('be.visible')
    cy.contains('h2, h3', 'Madrid').should('be.visible')
    cy.contains('h2, h3', 'Roma').should('be.visible')
    cy.contains('h2, h3', 'Cusco').should('not.exist')
    cy.contains('button', 'Todos').click()
    cy.contains('Mostrando 6 de 6 destinos').should('be.visible')
  })

  it('el buscador filtra por país y avisa cuando no hay resultados', () => {
    cy.contains('Mostrando 6 de 6 destinos')
    cy.get('#busqueda').type('italia')
    cy.contains('Mostrando 1 de 6 destinos').should('be.visible')
    cy.contains('h2, h3', 'Roma').should('be.visible')
    cy.get('#busqueda').clear().type('zzzz')
    cy.contains('Sin resultados').should('be.visible')
  })
})
