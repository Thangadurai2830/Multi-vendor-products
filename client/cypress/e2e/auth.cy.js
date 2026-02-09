describe('Authentication E2E Tests', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should navigate to login page', () => {
    cy.visit('/login');
    cy.url().should('include', '/login');
    cy.contains('Login').should('be.visible');
  });

  it('should navigate to register page', () => {
    cy.visit('/register');
    cy.url().should('include', '/register');
    cy.contains('Register').should('be.visible');
  });

  it('should show validation errors on empty form submission', () => {
    cy.visit('/register');
    cy.get('button[type="submit"]').click();
    // Check for validation errors
    cy.get('input[name="email"]:invalid').should('exist');
  });

  it('should navigate between login and register', () => {
    cy.visit('/login');
    cy.contains('Register').click();
    cy.url().should('include', '/register');
    
    cy.contains('Login').click();
    cy.url().should('include', '/login');
  });
});
