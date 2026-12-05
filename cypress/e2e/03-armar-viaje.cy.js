// E2E 3: el flujo principal. Un usuario arma su viaje de principio a fin:
// destino (REST) -> vuelo (GraphQL) -> hotel (GraphQL) -> resumen con total -> confirmar.
describe('Flujo completo: armar y confirmar un viaje', () => {
  it('elige Cusco, un vuelo y un hotel, revisa el total y confirma', () => {
    cy.abrir('/destinos')

    // 1. Destino
    cy.contains('a', 'Cusco').click() // la tarjeta completa es el enlace
    cy.contains('h1', 'Cusco').should('be.visible')
    cy.location('hash').should('eq', '#/destinos/1/vuelos')

    // 2. Vuelo: PA 118 cuesta $254.990
    cy.elegirVuelo('v102')
    cy.get('nav').contains('a', 'Mi viaje').find('[aria-label$="elegidos"]').should('have.attr', 'aria-label', '1 elementos elegidos')
    cy.get('[data-estado="seleccion"]').should('contain', 'Pacífico Air PA 118').and('contain', 'falta elegir hotel')

    // 3. Hotel: Plaza Inca cuesta $89.990 por noche
    cy.contains('a', 'Hoteles').click()
    cy.location('hash').should('eq', '#/destinos/1/hoteles')
    cy.elegirHotel('h101')
    cy.get('nav').contains('a', 'Mi viaje').find('[aria-label$="elegidos"]').should('have.attr', 'aria-label', '2 elementos elegidos')

    // 4. Resumen: $254.990 + 5 noches x $89.990 = $704.940
    cy.get('nav').contains('a', 'Mi viaje').click()
    cy.contains('h1', 'Mi viaje a Cusco').should('be.visible')
    cy.contains('Pacífico Air').should('be.visible')
    cy.contains('Hotel Plaza Inca').should('be.visible')
    cy.get('[data-total]').should('contain', '704.940')

    // 5. Confirmar
    cy.contains('button', 'Confirmar viaje').should('be.enabled').click()
    cy.contains('h1, h2', '¡Viaje confirmado!').should('be.visible')
    cy.contains('Cusco por').should('contain', '704.940')
    cy.get('[aria-label$="elementos elegidos"]').should('not.exist')
  })

  it('el viaje armado se conserva al recargar la página', () => {
    cy.abrir('/destinos/1/vuelos')
    cy.elegirVuelo('v104')
    cy.reload()
    cy.contains('h1', 'Cusco').should('be.visible')
    cy.get('[data-vuelo="v104"]').contains('button', 'Vuelo elegido').should('be.visible')
  })
})
