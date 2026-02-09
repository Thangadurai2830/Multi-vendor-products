# API Service Layer

This directory contains the centralized API service layer for the Multi-Vendor Product Catalog application. All API calls should go through these services to ensure consistent error handling, authentication, and request/response processing.

## Structure

```
services/
├── api.js              # Axios instance with interceptors
├── authService.js      # Authentication endpoints
├── productService.js   # Product endpoints
├── vendorService.js    # Vendor endpoints
├── orderService.js     # Order endpoints
├── categoryService.js  # Category endpoints
├── reviewService.js    # Review endpoints
├── uploadService.js    # File upload endpoints
└── index.js            # Centralized exports
```

## Features

### 1. Centralized Axios Instance (`api.js`)

- **Base URL Configuration**: Automatically uses `VITE_API_URL` from environment variables
- **Request Interceptors**:
  - Automatically adds JWT token from localStorage
  - Shows loading indicators for non-GET requests
  - Adds cache-busting timestamps to GET requests
- **Response Interceptors**:
  - Parses response data consistently
  - Handles errors globally
  - Shows appropriate error messages
- **Error Handling**:
  - Automatic retry for network and server errors (up to 3 retries with exponential backoff)
  - Offline detection
  - 401 errors automatically log out user
  - Toast notifications for all errors
- **Timeout**: 30 seconds default (60 seconds for file uploads)

### 2. Service Modules

Each service module provides a clean interface for specific domain operations:

#### Auth Service (`authService.js`)
```javascript
import { authService } from '@/services';

// Register
await authService.register({ name, email, password });

// Login
await authService.login({ email, password });

// Get current user
await authService.getCurrentUser();

// Forgot password
await authService.forgotPassword(email);

// Reset password
await authService.resetPassword(token, password);

// Verify email
await authService.verifyEmail(token);
```

#### Product Service (`productService.js`)
```javascript
import { productService } from '@/services';

// Get products with filters
await productService.getProducts({ 
  category: 'categoryId',
  minPrice: 10,
  maxPrice: 100,
  page: 1,
  limit: 20
});

// Get product by ID
await productService.getProductById(productId);

// Create product (vendor only)
await productService.createProduct(productData);

// Update product (vendor only)
await productService.updateProduct(productId, productData);

// Delete product (vendor only)
await productService.deleteProduct(productId);

// Bulk upload
await productService.bulkUploadProducts(file);
```

#### Vendor Service (`vendorService.js`)
```javascript
import { vendorService } from '@/services';

// Get vendors
await vendorService.getVendors({ status: 'approved' });

// Get vendor by ID
await vendorService.getVendorById(vendorId);

// Apply as vendor
await vendorService.applyAsVendor(vendorData);

// Update vendor profile
await vendorService.updateVendorProfile(vendorData);

// Get dashboard stats
await vendorService.getVendorDashboardStats();
```

#### Order Service (`orderService.js`)
```javascript
import { orderService } from '@/services';

// Create order
await orderService.createOrder(orderData);

// Get customer orders
await orderService.getCustomerOrders({ page: 1, limit: 10 });

// Get vendor orders
await orderService.getVendorOrders({ status: 'pending' });

// Update order status
await orderService.updateOrderStatus(orderId, 'shipped');

// Cancel order
await orderService.cancelOrder(orderId, reason);
```

#### Upload Service (`uploadService.js`)
```javascript
import { uploadService } from '@/services';

// Upload single image
const result = await uploadService.uploadImage(file);
// Returns: { data: { image: 'url' } }

// Upload multiple images
const result = await uploadService.uploadImages([file1, file2]);
// Returns: { data: { images: ['url1', 'url2'] } }

// Upload document
const result = await uploadService.uploadDocument(file);

// Delete file
await uploadService.deleteFile(publicId);
```

## Error Handling

### Automatic Error Handling

The API service automatically handles common errors:

- **401 Unauthorized**: Automatically logs out user and redirects to login
- **403 Forbidden**: Shows access denied message
- **404 Not Found**: Shows resource not found message
- **422 Validation Error**: Shows validation error messages
- **429 Too Many Requests**: Shows rate limit message
- **5xx Server Errors**: Retries automatically (up to 3 times)
- **Network Errors**: Detects offline status and retries when online

### Manual Error Handling

```javascript
import { productService } from '@/services';
import { parseError, getErrorMessage } from '@/utils/errorHandler';

try {
  const result = await productService.getProductById(productId);
  // Handle success
} catch (error) {
  const parsedError = parseError(error);
  
  if (parsedError.type === 'VALIDATION_ERROR') {
    // Handle validation errors
    const validationErrors = formatValidationErrors(parsedError.errors);
  } else {
    // Handle other errors
    const message = getErrorMessage(error);
    console.error(message);
  }
}
```

## Loading States

Loading indicators are automatically shown for:
- All POST, PUT, DELETE requests
- Requests with `showLoading: true` option

```javascript
// Manually show loading for GET request
await productService.getProducts({}, { showLoading: true });
```

## Retry Logic

Failed requests are automatically retried for:
- Network errors
- 5xx server errors

Retry configuration:
- **Max retries**: 3
- **Initial delay**: 1 second
- **Backoff**: Exponential (1s, 2s, 4s)

## Offline Detection

The service automatically detects offline status and:
- Shows error message when going offline
- Shows success message when connection is restored
- Queues requests when offline (future enhancement)

## Usage in Components

### Using Services in React Components

```javascript
import { useEffect, useState } from 'react';
import { productService } from '@/services';

function ProductsList() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await productService.getProducts();
        setProducts(response.data.products);
      } catch (error) {
        // Error is already handled by interceptors
        console.error('Failed to fetch products:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Render products...
}
```

### Using Services in Redux Thunks

```javascript
import { createAsyncThunk } from '@reduxjs/toolkit';
import { productService } from '@/services';

export const fetchProducts = createAsyncThunk(
  'products/fetch',
  async (params, { rejectWithValue }) => {
    try {
      const response = await productService.getProducts(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch products');
    }
  }
);
```

## Best Practices

1. **Always use services**: Never make direct axios calls, always use service methods
2. **Handle errors appropriately**: Let interceptors handle common errors, handle specific cases manually
3. **Use TypeScript**: Consider adding TypeScript types for better type safety
4. **Test services**: Write unit tests for service methods
5. **Monitor errors**: In production, errors are logged and can be sent to error tracking services

## Environment Variables

Make sure to set the API URL in your `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

For production:

```env
VITE_API_URL=https://api.yourdomain.com/api
```

## Future Enhancements

- [ ] Request queuing for offline mode
- [ ] Request cancellation
- [ ] Response caching
- [ ] Request deduplication
- [ ] Rate limiting handling
- [ ] WebSocket integration
- [ ] GraphQL support (optional)

