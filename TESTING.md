# Testing Guide

Comprehensive testing guide for the Multi-Vendor Product Catalog platform.

## Table of Contents

1. [Overview](#overview)
2. [Running Tests](#running-tests)
3. [Test Structure](#test-structure)
4. [Writing Tests](#writing-tests)
5. [Test Coverage](#test-coverage)
6. [E2E Testing](#e2e-testing)

## Overview

The project uses three types of testing:

- **Unit Tests**: Test individual functions and components in isolation
- **Integration Tests**: Test API endpoints and component interactions
- **E2E Tests**: Test complete user workflows using Cypress

## Running Tests

### Backend Tests

```bash
cd server

# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run only unit tests
npm run test:unit

# Run only integration tests
npm run test:integration

# Run with coverage
npm test -- --coverage
```

### Frontend Tests

```bash
cd client

# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test:coverage
```

### E2E Tests

```bash
cd client

# Run E2E tests headlessly
npm run test:e2e

# Open Cypress test runner
npm run test:e2e:open
```

## Test Structure

### Backend Structure

```
server/
├── tests/
│   ├── setup.js              # Test configuration
│   ├── unit/                  # Unit tests
│   │   └── middleware/
│   │       └── auth.test.js
│   └── integration/           # Integration tests
│       ├── auth.test.js
│       └── products.test.js
└── jest.config.js             # Jest configuration
```

### Frontend Structure

```
client/
├── src/
│   └── tests/
│       ├── setup.js           # Test configuration
│       ├── components/        # Component tests
│       │   ├── Button.test.jsx
│       │   └── ProductCard.test.jsx
│       └── utils/             # Utility tests
│           └── analytics.test.js
├── cypress/
│   ├── e2e/                   # E2E tests
│   │   ├── auth.cy.js
│   │   ├── products.cy.js
│   │   └── cart.cy.js
│   └── support/               # Cypress support files
│       ├── commands.js
│       └── e2e.js
├── jest.config.js             # Jest configuration
└── cypress.config.js           # Cypress configuration
```

## Writing Tests

### Backend Unit Test Example

```javascript
const { authenticate } = require("../../../middleware/auth");

describe("authenticate middleware", () => {
  it("should authenticate user with valid token", async () => {
    // Test implementation
  });
});
```

### Frontend Component Test Example

```javascript
import { render, screen } from "@testing-library/react";
import Button from "../../components/common/Button";

describe("Button Component", () => {
  it("renders button with text", () => {
    render(<Button>Click Me</Button>);
    expect(screen.getByText("Click Me")).toBeInTheDocument();
  });
});
```

### Integration Test Example

```javascript
const request = require("supertest");
const { app } = require("../../server");

describe("POST /api/auth/register", () => {
  it("should register a new user", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "Test123!@#",
      })
      .expect(201);

    expect(response.body.success).toBe(true);
  });
});
```

### E2E Test Example

```javascript
describe("Authentication E2E Tests", () => {
  it("should login user", () => {
    cy.visit("/login");
    cy.get('input[name="email"]').type("test@example.com");
    cy.get('input[name="password"]').type("password123");
    cy.get('button[type="submit"]').click();
    cy.url().should("not.include", "/login");
  });
});
```

## Test Coverage

### Coverage Goals

- **Unit Tests**: 80%+ coverage
- **Integration Tests**: Critical paths covered
- **E2E Tests**: Main user flows covered

### Viewing Coverage

```bash
# Backend
cd server
npm test -- --coverage
open coverage/lcov-report/index.html

# Frontend
cd client
npm run test:coverage
open coverage/lcov-report/index.html
```

## E2E Testing

### Prerequisites

1. Start development server:

   ```bash
   cd client
   npm run dev
   ```

2. Start backend server:
   ```bash
   cd server
   npm run dev
   ```

### Running E2E Tests

```bash
# Open Cypress test runner
npm run test:e2e:open

# Run headlessly
npm run test:e2e
```

### Writing E2E Tests

1. Create test file in `cypress/e2e/`
2. Use Cypress commands
3. Test user workflows end-to-end

Example:

```javascript
describe("Shopping Cart", () => {
  it("should add product to cart", () => {
    cy.visit("/products");
    cy.get('[data-testid="product-card"]').first().click();
    cy.contains("Add to Cart").click();
    cy.get('[data-testid="cart-count"]').should("contain", "1");
  });
});
```

## Best Practices

1. **Write tests first** (TDD approach)
2. **Test behavior, not implementation**
3. **Keep tests isolated**
4. **Use descriptive test names**
5. **Mock external dependencies**
6. **Clean up after tests**
7. **Maintain test coverage**
8. **Run tests before committing**

## Continuous Integration

Tests run automatically on:

- Push to main/develop branches
- Pull requests
- Scheduled runs (optional)

See `.github/workflows/ci.yml` for CI configuration.

## Troubleshooting

### Tests failing locally

1. Check Node.js version (18+)
2. Clear node_modules and reinstall
3. Check environment variables
4. Verify database connection (for integration tests)

### E2E tests timing out

1. Increase timeout in `cypress.config.js`
2. Check if servers are running
3. Verify test selectors

### Coverage not updating

1. Clear coverage directory
2. Run tests with `--coverage` flag
3. Check jest configuration
