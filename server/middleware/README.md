# Middleware

## Authentication Middleware

### `authenticate`
JWT token verification middleware that:
- Extracts token from Authorization header
- Verifies token validity
- Attaches user to request object
- Handles token expiration and invalid tokens

**Usage:**
```javascript
const { authenticate } = require('./middleware/auth');
router.get('/protected-route', authenticate, controller);
```

### `authorize(...roles)`
Role-based access control middleware that:
- Checks if user has required role
- Must be used after `authenticate` middleware
- Accepts multiple roles: `authorize('admin', 'vendor')`

**Usage:**
```javascript
const { authenticate, authorize } = require('./middleware/auth');
router.get('/admin-route', authenticate, authorize('admin'), controller);
```

### `optionalAuth`
Optional authentication middleware that:
- Doesn't fail if no token is provided
- Attaches user to request if valid token exists
- Useful for routes that work with or without authentication

**Usage:**
```javascript
const { optionalAuth } = require('./middleware/auth');
router.get('/public-route', optionalAuth, controller);
```

