// E2E 4: resumen del viaje: noches, total y quitar elementos.
describe('Mi viaje: noches, total y validaciones', () => {
  it('sin selección muestra un estado vacío con enlace a los destinos', () => {
    cy.abrir('/mi-viaje')
    cy.contains('Aún no armas tu viaje').should('be.visible')
    cy.contains('a', 'Explorar destinos').click()
    cy.location('hash').should('eq', '#/destinos')
  })

  it('cambiar las noches recalcula el total', () => {
    cy.abrir('/destinos/1/vuelos')
    cy.elegirVuelo('v102')
    cy.contains('a', 'Hoteles').click()
    cy.elegirHotel('h101')
    cy.get('nav').contains('a', 'Mi viaje').click()

    cy.get('[data-total]').should('contain', '704.940') // 5 noches
    cy.get('[aria-label="Noches de hotel"]').should('exist')
    cy.get('button[aria-label^="Sumar uno"]').click() // el botón muestra "+"; su nombre está en aria-label
    cy.get('[data-total]').should('contain', '794.930') // 6 noches
    cy.get('button[aria-label^="Restar uno"]').click()
    cy.get('[data-total]').should('contain', '704.940') // vuelve a 5 noches
    cy.get('button[aria-label^="Restar uno"]').click()
    cy.get('[data-total]').should('contain', '614.950') // 4 noches
  })

  it('con solo el vuelo elegido no se puede confirmar y se sugiere elegir hotel', () => {
    cy.abrir('/destinos/1/vuelos')
    cy.elegirVuelo('v101')
    cy.get('nav').contains('a', 'Mi viaje').click()
    cy.contains('button', 'Confirmar viaje').should('be.disabled')
    cy.contains('Elige un vuelo y un hotel para poder confirmar.').should('be.visible')
    cy.contains('a', 'Ver hoteles').click()
    cy.location('hash').should('eq', '#/destinos/1/hoteles')
  })

  it('"Empezar de nuevo" vacía el viaje', () => {
    cy.abrir('/destinos/1/vuelos')
    cy.elegirVuelo('v101')
    cy.get('nav').contains('a', 'Mi viaje').click()
    cy.contains('button', 'Empezar de nuevo').click()
    cy.contains('Aún no armas tu viaje').should('be.visible')
  })
})
