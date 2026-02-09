# Redux Store Documentation

## Overview

The Redux store is configured using Redux Toolkit and manages the application state across five main slices: auth, products, vendors, cart, and UI.

## Store Structure

```
src/store/
├── slices/
│   ├── authSlice.js      # Authentication state
│   ├── productSlice.js   # Products state
│   ├── vendorSlice.js    # Vendors state
│   ├── cartSlice.js      # Shopping cart state
│   └── uiSlice.js        # UI state (modals, notifications, etc.)
├── hooks.js              # Typed hooks
├── store.js              # Store configuration
└── README.md             # This file
```

## Slices

### 1. Auth Slice (`authSlice.js`)

**State:**
- `user`: Current user object
- `token`: JWT token
- `role`: User role (admin, vendor, customer)
- `isAuthenticated`: Boolean authentication status
- `isLoading`: Loading state
- `error`: Error message

**Actions:**
- `loginUser`: Async thunk for user login
- `registerUser`: Async thunk for user registration
- `getCurrentUser`: Async thunk to fetch current user
- `logoutUser`: Async thunk for logout
- `clearError`: Clear error message
- `updateUser`: Update user information

**Usage:**
```javascript
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, logoutUser } from '../store/slices/authSlice';

const dispatch = useDispatch();
const { user, isAuthenticated, isLoading } = useSelector((state) => state.auth);

// Login
dispatch(loginUser({ email, password }));

// Logout
dispatch(logoutUser());
```

### 2. Product Slice (`productSlice.js`)

**State:**
- `products`: Array of products
- `currentProduct`: Currently selected product
- `filters`: Product filters object
- `pagination`: Pagination information
- `isLoading`: Loading state
- `error`: Error message

**Actions:**
- `fetchProducts`: Async thunk to fetch products with filters
- `fetchProductById`: Async thunk to fetch single product
- `createProduct`: Async thunk to create product (vendor only)
- `updateProduct`: Async thunk to update product (vendor only)
- `deleteProduct`: Async thunk to delete product (vendor only)
- `fetchVendorProducts`: Async thunk to fetch vendor's products
- `setFilters`: Set product filters
- `clearFilters`: Clear all filters
- `setCurrentProduct`: Set current product
- `clearCurrentProduct`: Clear current product

**Usage:**
```javascript
import { fetchProducts, setFilters } from '../store/slices/productSlice';

// Fetch products with filters
dispatch(fetchProducts({ category: 'electronics', page: 1, limit: 12 }));

// Set filters
dispatch(setFilters({ minPrice: 100, maxPrice: 500 }));
```

### 3. Vendor Slice (`vendorSlice.js`)

**State:**
- `vendors`: Array of vendors
- `currentVendor`: Currently selected vendor
- `vendorProfile`: Current user's vendor profile
- `dashboardStats`: Vendor dashboard statistics
- `filters`: Vendor filters
- `pagination`: Pagination information
- `isLoading`: Loading state
- `error`: Error message

**Actions:**
- `fetchVendors`: Async thunk to fetch vendors (admin only)
- `fetchVendorById`: Async thunk to fetch single vendor
- `applyAsVendor`: Async thunk to apply as vendor
- `updateVendorProfile`: Async thunk to update vendor profile
- `fetchVendorDashboardStats`: Async thunk to fetch dashboard stats
- `setFilters`: Set vendor filters
- `clearFilters`: Clear all filters
- `setCurrentVendor`: Set current vendor
- `clearCurrentVendor`: Clear current vendor

**Usage:**
```javascript
import { applyAsVendor, fetchVendorDashboardStats } from '../store/slices/vendorSlice';

// Apply as vendor
dispatch(applyAsVendor(vendorData));

// Fetch dashboard stats
dispatch(fetchVendorDashboardStats());
```

### 4. Cart Slice (`cartSlice.js`)

**State:**
- `items`: Array of cart items
- `vendorId`: Current cart vendor ID
- `isOpen`: Cart sidebar open state

**Actions:**
- `addToCart`: Add product to cart
- `removeFromCart`: Remove item from cart
- `updateCartItemQuantity`: Update item quantity
- `clearCart`: Clear all cart items
- `toggleCart`: Toggle cart sidebar
- `openCart`: Open cart sidebar
- `closeCart`: Close cart sidebar
- `setVendorId`: Set cart vendor ID

**Selectors:**
- `selectCartItems`: Get cart items
- `selectCartTotal`: Calculate cart total
- `selectCartItemCount`: Get total item count
- `selectCartVendorId`: Get cart vendor ID
- `selectIsCartOpen`: Get cart open state

**Usage:**
```javascript
import { addToCart, removeFromCart, selectCartTotal } from '../store/slices/cartSlice';

// Add to cart
dispatch(addToCart({ product, quantity: 2, variant: { name: 'Size', value: 'Large' } }));

// Get cart total
const total = useSelector(selectCartTotal);
```

### 5. UI Slice (`uiSlice.js`)

**State:**
- `isLoading`: Global loading state
- `loadingMessage`: Loading message
- `notifications`: Array of notifications
- `isSidebarOpen`: Sidebar open state
- `isMobileMenuOpen`: Mobile menu open state
- `modals`: Object with modal states
- `theme`: Current theme (light/dark)
- `searchQuery`: Search query string
- `isSearchOpen`: Search modal open state

**Actions:**
- `setLoading`: Set loading state
- `clearLoading`: Clear loading state
- `addNotification`: Add notification
- `removeNotification`: Remove notification
- `clearNotifications`: Clear all notifications
- `toggleSidebar`: Toggle sidebar
- `openModal`: Open specific modal
- `closeModal`: Close specific modal
- `setTheme`: Set theme
- `toggleTheme`: Toggle theme
- `setSearchQuery`: Set search query

**Usage:**
```javascript
import { addNotification, openModal, setTheme } from '../store/slices/uiSlice';

// Add notification
dispatch(addNotification({ 
  type: 'success', 
  message: 'Product added to cart!' 
}));

// Open modal
dispatch(openModal('login'));

// Set theme
dispatch(setTheme('dark'));
```

## Store Configuration

The store is configured in `store.js` with:
- All reducers combined
- Middleware configuration for serialization
- DevTools enabled in development mode

## Integration

The store is integrated in `main.jsx`:

```javascript
import { Provider } from 'react-redux';
import store from './store/store';

<Provider store={store}>
  <App />
</Provider>
```

## Environment Variables

Make sure to set the API URL in your `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

## Best Practices

1. **Use Selectors**: Use selectors for derived state instead of calculating in components
2. **Async Actions**: Use async thunks for API calls
3. **Error Handling**: Always handle errors in async thunks
4. **Loading States**: Use loading states to show spinners/loaders
5. **Local Storage**: Cart and auth tokens are persisted in localStorage automatically

## Example Component

```javascript
import { useDispatch, useSelector } from 'react-redux';
import { fetchProducts, setFilters } from '../store/slices/productSlice';
import { addToCart } from '../store/slices/cartSlice';
import { addNotification } from '../store/slices/uiSlice';

function ProductsPage() {
  const dispatch = useDispatch();
  const { products, isLoading, filters } = useSelector((state) => state.products);

  useEffect(() => {
    dispatch(fetchProducts(filters));
  }, [dispatch, filters]);

  const handleAddToCart = (product) => {
    dispatch(addToCart({ product, quantity: 1 }));
    dispatch(addNotification({
      type: 'success',
      message: 'Product added to cart!'
    }));
  };

  // ... rest of component
}
```

