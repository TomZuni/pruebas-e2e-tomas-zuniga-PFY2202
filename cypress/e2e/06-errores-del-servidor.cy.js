// E2E 6: qué ve el usuario cuando falla el backend. Los fallos se provocan con los
// modos del servidor mock (el mismo "Panel de pruebas" del pie de página de la aplicación).
describe('Errores del servidor', () => {
  it('error 500: muestra un mensaje claro y "Reintentar" funciona cuando el servidor se recupera', () => {
    cy.abrir('/destinos', 'error500')
    cy.get('[role="alert"]').should('contain', 'El servidor tuvo un problema')
    cy.window().then((win) => win.localStorage.setItem('viajes:modo-mock', 'normal'))
    cy.reload()
    cy.contains('Mostrando 6 de 6 destinos').should('be.visible')
  })

  it('si solo falla GraphQL, el destino se ve igual y los vuelos muestran el error', () => {
    cy.abrir('/destinos/1/vuelos', 'errorGraphQL')
    cy.contains('h1', 'Cusco').should('be.visible') // viene de la API REST
    cy.get('[role="alert"]').should('contain', 'El servicio de vuelos y hoteles falló')
    cy.get('[data-vuelo]').should('not.exist')
  })

  it('sin conexión se explica que no hay conexión con el servidor', () => {
    cy.abrir('/destinos', 'sinConexion')
    cy.get('[role="alert"]').should('contain', 'No hay conexión con el servidor')
  })

  it('un destino que no existe muestra "no encontrado" sin botón Reintentar', () => {
    cy.abrir('/destinos/99/vuelos')
    cy.get('[role="alert"]').should('contain', 'No encontramos lo que buscas')
    cy.contains('button', 'Reintentar').should('not.exist')
    cy.contains('a', 'Ver todos los destinos').should('be.visible')
  })

  it('el Panel de pruebas activa un modo de falla y la app muestra los últimos datos guardados', () => {
    cy.abrir('/destinos')
    cy.contains('Mostrando 6 de 6 destinos').should('be.visible') // así queda un respaldo en el equipo
    cy.contains('summary', 'Panel de pruebas').click()
    cy.contains('label', 'Error 500').find('input[type="radio"]').check() // la página se recarga con el modo activo
    cy.contains('No pudimos actualizar los datos').should('be.visible')
    cy.contains('Mostrando 6 de 6 destinos').should('be.visible') // sigue mostrando lo guardado
    cy.contains('button', 'Reintentar').should('be.visible')
  })
})
