# Socket.io Real-time Features

## Overview

This Socket.io implementation provides real-time communication for the Multi-Vendor Catalog platform with namespaces for different user roles and various event types.

## Setup

Socket.io is initialized in `server.js` and integrated with the Express server. The Socket.io instance is made available to routes via `app.set('io', io)`.

## Namespaces

### 1. Main Namespace (`/`)
- **Access**: All authenticated users
- **Authentication**: JWT token required
- **Rooms**:
  - `user:{userId}` - Personal room for each user
  - `vendor:{vendorId}` - Room for vendor-specific events
  - `order:{orderId}` - Room for order-specific updates
  - `admin` - Room for admin users

### 2. Vendor Namespace (`/vendors`)
- **Access**: Vendor role only
- **Authentication**: JWT token + vendor role verification
- **Rooms**: `vendor:{vendorId}`

### 3. Admin Namespace (`/admin`)
- **Access**: Admin role only
- **Authentication**: JWT token + admin role verification
- **Rooms**: `admin`

## Real-time Events

### Order Events

#### `order:new`
- **Emitted to**: Vendor
- **Triggered**: When a new order is created
- **Data**:
  ```javascript
  {
    orderId: string,
    order: ObjectId,
    customerName: string,
    total: number,
    itemCount: number,
    status: string,
    createdAt: Date,
    message: string
  }
  ```

#### `order:status-update`
- **Emitted to**: Customer, Order room
- **Triggered**: When order status is updated
- **Data**:
  ```javascript
  {
    orderId: string,
    order: ObjectId,
    status: string,
    trackingNumber: string,
    estimatedDeliveryDate: Date,
    message: string,
    updatedAt: Date
  }
  ```

#### `order:cancelled`
- **Emitted to**: Vendor, Customer, Order room
- **Triggered**: When order is cancelled
- **Data**:
  ```javascript
  {
    orderId: string,
    order: ObjectId,
    customerName: string,
    reason: string,
    message: string,
    timestamp: Date
  }
  ```

### Product Events

#### `product:low-stock`
- **Emitted to**: Vendor, Admin
- **Triggered**: When product stock falls below 10 units
- **Data**:
  ```javascript
  {
    productId: ObjectId,
    productName: string,
    currentStock: number,
    sku: string,
    message: string,
    severity: 'medium' | 'high' | 'critical',
    timestamp: Date
  }
  ```

#### `product:out-of-stock`
- **Emitted to**: Vendor, Admin
- **Triggered**: When product stock reaches 0
- **Data**:
  ```javascript
  {
    productId: ObjectId,
    productName: string,
    sku: string,
    message: string,
    severity: 'critical',
    timestamp: Date
  }
  ```

### Review Events

#### `review:new`
- **Emitted to**: Vendor
- **Triggered**: When a new review is created
- **Data**:
  ```javascript
  {
    reviewId: ObjectId,
    productId: ObjectId,
    productName: string,
    rating: number,
    comment: string,
    reviewerName: string,
    message: string,
    timestamp: Date
  }
  ```

### Chat Events (Placeholder)

#### `chat:new-message`
- **Emitted to**: Recipient (customer/vendor/admin)
- **Triggered**: When a new message is sent
- **Data**:
  ```javascript
  {
    message: string,
    senderId: ObjectId,
    senderName: string,
    recipientId: ObjectId,
    recipientType: 'customer' | 'vendor' | 'admin',
    timestamp: Date
  }
  ```

## Client Connection

### Main Namespace
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:5000', {
  auth: {
    token: 'your-jwt-token'
  },
  transports: ['websocket', 'polling']
});

socket.on('connect', () => {
  console.log('Connected to server');
});

// Join order room
socket.emit('join:order', orderId);

// Listen for order status updates
socket.on('order:status-update', (data) => {
  console.log('Order status updated:', data);
});
```

### Vendor Namespace
```javascript
const vendorSocket = io('http://localhost:5000/vendors', {
  auth: {
    token: 'your-jwt-token'
  }
});

vendorSocket.on('order:new', (data) => {
  console.log('New order received:', data);
});

vendorSocket.on('product:low-stock', (data) => {
  console.log('Low stock alert:', data);
});
```

### Admin Namespace
```javascript
const adminSocket = io('http://localhost:5000/admin', {
  auth: {
    token: 'your-jwt-token'
  }
});

adminSocket.on('product:low-stock', (data) => {
  console.log('Low stock alert:', data);
});
```

## Event Handlers

All event handlers are located in `server/socket/events.js`:

- `notifyVendorNewOrder(io, order)` - Notify vendor of new order
- `notifyCustomerOrderStatus(io, order)` - Notify customer of status update
- `checkAndNotifyLowStock(io, productId, vendorId)` - Check and notify low stock
- `notifyProductOutOfStock(io, productId, vendorId)` - Notify out of stock
- `notifyOrderCancellation(io, order)` - Notify order cancellation
- `notifyVendorNewReview(io, review, productId)` - Notify vendor of new review
- `notifyNewMessage(io, messageData)` - Notify new chat message

## Integration with Routes

Socket.io events are automatically emitted from route handlers:

- **Orders Route**: Emits events on order creation, status update, and cancellation
- **Products Route**: Emits events on product quantity updates (low stock alerts)
- **Reviews Route**: Emits events on review creation

## Active Connections Tracking

The system tracks active connections in `activeConnections`:
- `customers`: Map of userId -> socketId
- `vendors`: Map of vendorId -> socketId
- `admins`: Map of userId -> socketId

## Security

- All namespaces require JWT authentication
- Role-based access control for vendor and admin namespaces
- User-specific rooms prevent unauthorized access
- Token validation on connection

## Error Handling

Socket.io errors are logged and handled gracefully:
- Authentication errors return appropriate error messages
- Connection errors are logged
- Event emission errors are caught and logged

