describe('Products E2E Tests', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should display products page', () => {
    cy.visit('/products');
    cy.url().should('include', '/products');
    cy.contains('Products').should('be.visible');
  });

  it('should search for products', () => {
    cy.visit('/products');
    cy.get('input[type="search"]').type('test');
    cy.get('button').contains('Search').click();
    // Wait for results
    cy.wait(1000);
  });

  it('should filter products by category', () => {
    cy.visit('/products');
    // Assuming there's a category filter
    cy.get('[data-testid="category-filter"]').first().click();
    cy.wait(1000);
  });

  it('should navigate to product detail page', () => {
    cy.visit('/products');
    // Click on first product card
    cy.get('[data-testid="product-card"]').first().click();
    cy.url().should('include', '/products/');
  });

  it('should display product details', () => {
    cy.visit('/products');
    cy.get('[data-testid="product-card"]').first().click();
    
    // Check for product details
    cy.get('h1').should('be.visible');
    cy.contains('Add to Cart').should('be.visible');
  });
});
