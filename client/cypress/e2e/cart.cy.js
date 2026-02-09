describe('Shopping Cart E2E Tests', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should display empty cart message', () => {
    cy.visit('/cart');
    cy.url().should('include', '/cart');
    cy.contains('Your cart is empty').should('be.visible');
  });

  it('should add product to cart from product page', () => {
    cy.visit('/products');
    cy.get('[data-testid="product-card"]').first().click();
    
    cy.contains('Add to Cart').click();
    cy.contains('added to cart').should('be.visible');
  });

  it('should update cart count in header', () => {
    cy.visit('/products');
    cy.get('[data-testid="product-card"]').first().click();
    cy.contains('Add to Cart').click();
    
    // Check cart icon has count
    cy.get('[data-testid="cart-count"]').should('contain', '1');
  });

  it('should navigate to checkout from cart', () => {
    cy.visit('/cart');
    cy.contains('Checkout').click();
    cy.url().should('include', '/checkout');
  });
});
