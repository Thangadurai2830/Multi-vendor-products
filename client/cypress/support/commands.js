// ***********************************************
// This example commands.js shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************

Cypress.Commands.add('login', (email, password) => {
  cy.visit('/login');
  cy.get('input[name="email"]').type(email);
  cy.get('input[name="password"]').type(password);
  cy.get('button[type="submit"]').click();
  cy.url().should('not.include', '/login');
});

Cypress.Commands.add('register', (userData) => {
  cy.visit('/register');
  cy.get('input[name="name"]').type(userData.name);
  cy.get('input[name="email"]').type(userData.email);
  cy.get('input[name="password"]').type(userData.password);
  cy.get('input[name="confirmPassword"]').type(userData.password);
  cy.get('button[type="submit"]').click();
});

Cypress.Commands.add('addToCart', (productId) => {
  cy.visit(`/products/${productId}`);
  cy.get('button').contains('Add to Cart').click();
  cy.get('[data-testid="cart-notification"]').should('be.visible');
});

Cypress.Commands.add('checkout', () => {
  cy.visit('/cart');
  cy.get('button').contains('Checkout').click();
  cy.url().should('include', '/checkout');
});
