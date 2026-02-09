# Socket.io Real-time Features

This document describes the real-time features implemented using Socket.io for the Multi-Vendor Product Catalog platform.

## Overview

The application uses Socket.io for real-time communication between the client and server, enabling instant notifications, order updates, and chat functionality.

## Architecture

### Client-Side (`services/socketService.js`)

- **Singleton Service**: Centralized Socket.io client management
- **Automatic Connection**: Connects when user is authenticated
- **Role-Based Rooms**: Automatically joins vendor/admin rooms based on user role
- **Event Handlers**: Listens for real-time events and dispatches Redux actions
- **Reconnection Logic**: Automatic reconnection with exponential backoff

### Server-Side Events

The server emits the following events:

#### For Vendors:
- `order:new` - New order received
- `product:low-stock` - Low stock alert
- `product:out-of-stock` - Product out of stock
- `review:new` - New review received
- `order:cancelled` - Order cancelled

#### For Customers:
- `order:status-update` - Order status changed
- `order:cancelled` - Order cancelled

#### For All Users:
- `chat:new-message` - New chat message
- `chat:typing` - Typing indicator

## Notification System

### Notification Bell Component

The `NotificationBell` component displays real-time notifications in the header:

- **Unread Count Badge**: Shows number of unread notifications
- **Dropdown Menu**: Lists all notifications with timestamps
- **Mark as Read**: Individual and bulk mark as read
- **Action Links**: Navigate to relevant pages from notifications
- **Auto-dismiss**: Notifications can be dismissed manually

### Notification Types

1. **Success**: Green (order confirmations, successful actions)
2. **Error**: Red (errors, cancellations)
3. **Warning**: Yellow (low stock, warnings)
4. **Info**: Blue (general information, updates)

### Notification Features

- Real-time updates via Socket.io
- Unread count tracking
- Timestamp display (relative time)
- Action buttons for quick navigation
- Persistent storage (keeps last 50 notifications)
- Auto-cleanup of old notifications

## Chat System

### Chat Components

1. **ChatList** (`components/chat/ChatList.jsx`):
   - Floating chat button
   - Manages multiple open chat windows
   - Conversation list

2. **ChatWindow** (`components/chat/ChatWindow.jsx`):
   - Individual chat window
   - Real-time message sending/receiving
   - Typing indicators
   - Message history
   - Auto-scroll to latest message

### Chat Features

- **Real-time Messaging**: Instant message delivery via Socket.io
- **Typing Indicators**: Shows when recipient is typing
- **Message History**: Loads and displays message history
- **Multiple Conversations**: Support for multiple open chat windows
- **Auto-scroll**: Automatically scrolls to latest message
- **Message Timestamps**: Shows time for each message

### Chat Usage

```javascript
// Open chat with vendor
const openChat = (vendorId) => {
  socketService.joinConversation(conversationId);
  // Chat window opens automatically
};

// Send message
socketService.sendMessage(conversationId, 'Hello!');

// Send typing indicator
socketService.sendTyping(conversationId, true);
```

## Socket Service API

### Connection Management

```javascript
import socketService from '@/services/socketService';

// Connect (automatically called by useSocket hook)
socketService.connect(token, userRole);

// Disconnect
socketService.disconnect();

// Get connection status
const status = socketService.getConnectionStatus();
```

### Room Management

```javascript
// Join order room (for tracking specific orders)
socketService.joinOrderRoom(orderId);

// Leave order room
socketService.leaveOrderRoom(orderId);

// Join conversation room
socketService.joinConversation(conversationId);

// Leave conversation room
socketService.leaveConversation(conversationId);
```

### Event Handling

```javascript
// Listen to custom event
socketService.on('customEvent', (data) => {
  console.log('Received:', data);
});

// Remove event listener
socketService.off('customEvent', handler);

// Emit custom event
socketService.emit('customEvent', data);
```

## Integration

### useSocket Hook

The `useSocket` hook automatically manages Socket.io connection:

```javascript
import { useSocket } from '@/hooks/useSocket';

function MyComponent() {
  // Automatically connects when authenticated
  const { socket, isConnected } = useSocket();
  
  return (
    <div>
      {isConnected ? 'Connected' : 'Disconnected'}
    </div>
  );
}
```

### Redux Integration

Notifications are automatically added to Redux store:

```javascript
import { useSelector } from 'react-redux';
import { selectNotifications, selectUnreadNotificationCount } from '@/store/slices/uiSlice';

function MyComponent() {
  const notifications = useSelector(selectNotifications);
  const unreadCount = useSelector(selectUnreadNotificationCount);
  
  // Use notifications...
}
```

## Real-time Events Flow

### Order Flow

1. **Customer places order** → Server emits `order:new` to vendor
2. **Vendor receives notification** → Notification appears in bell
3. **Vendor updates status** → Server emits `order:status-update` to customer
4. **Customer receives notification** → Order status updated in real-time

### Stock Alerts

1. **Product quantity drops** → Server checks stock levels
2. **Low stock detected** → Server emits `product:low-stock` to vendor
3. **Out of stock** → Server emits `product:out-of-stock` to vendor
4. **Vendor receives alerts** → Notifications appear in real-time

### Chat Flow

1. **User sends message** → Socket emits `chat:send-message`
2. **Server broadcasts** → Server emits `chat:new-message` to recipient
3. **Recipient receives** → Message appears in chat window
4. **Typing indicator** → Shows when user is typing

## Environment Variables

```env
VITE_SOCKET_URL=http://localhost:5000
```

For production:

```env
VITE_SOCKET_URL=https://api.yourdomain.com
```

## Best Practices

1. **Always use useSocket hook**: Don't manually connect/disconnect
2. **Clean up listeners**: Remove event listeners in useEffect cleanup
3. **Handle disconnections**: Check connection status before emitting
4. **Error handling**: Handle connection errors gracefully
5. **Reconnection**: Let Socket.io handle automatic reconnection

## Troubleshooting

### Connection Issues

- Check `VITE_SOCKET_URL` environment variable
- Verify server is running and Socket.io is initialized
- Check browser console for connection errors
- Verify JWT token is valid

### Events Not Received

- Check if user is in correct room
- Verify event names match server events
- Check if socket is connected
- Verify user role has permission for event

### Performance

- Limit number of open chat windows
- Clean up old notifications regularly
- Remove unused event listeners
- Use debouncing for typing indicators

## Future Enhancements

- [ ] Message read receipts
- [ ] File sharing in chat
- [ ] Voice/video calls
- [ ] Push notifications
- [ ] Offline message queuing
- [ ] Message search
- [ ] Chat groups
- [ ] Emoji reactions

