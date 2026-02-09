import { io } from 'socket.io-client';
import store from '../store/store';
import { addNotification } from '../store/slices/uiSlice';
import { logoutUser } from '../store/slices/authSlice';
import { SOCKET_URL } from '../config';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  /**
   * Initialize socket connection
   */
  connect(token, userRole) {
    if (this.socket?.connected) {
      return;
    }

    this.socket = io(SOCKET_URL, {
      auth: {
        token,
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: this.maxReconnectAttempts,
    });

    this.setupEventHandlers(userRole);
  }

  /**
   * Setup socket event handlers
   */
  setupEventHandlers(userRole) {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket.id);
      this.isConnected = true;
      this.reconnectAttempts = 0;

      // Join role-specific rooms
      if (userRole === 'vendor') {
        this.joinVendorRoom();
      } else if (userRole === 'admin') {
        this.joinAdminRoom();
      }
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      this.isConnected = false;

      if (reason === 'io server disconnect') {
        // Server disconnected, reconnect manually
        this.socket.connect();
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      this.reconnectAttempts++;

      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        store.dispatch(
          addNotification({
            type: 'error',
            message: 'Unable to connect to server. Some real-time features may not work.',
          })
        );
      }
    });

    // Authentication events
    this.socket.on('unauthorized', (error) => {
      console.error('Socket unauthorized:', error);
      store.dispatch(logoutUser());
      this.disconnect();
    });

    // Real-time events
    this.setupRealtimeEventHandlers(userRole);
  }

  /**
   * Setup real-time event handlers based on user role
   */
  setupRealtimeEventHandlers(userRole) {
    if (!this.socket) return;

    // New order notification (for vendors)
    if (userRole === 'vendor') {
      this.socket.on('order:new', (orderData) => {
        store.dispatch(
          addNotification({
            type: 'success',
            message: `New order received: #${orderData.orderId}`,
            data: orderData,
            action: {
              label: 'View Order',
              path: `/vendor/orders/${orderData._id}`,
            },
          })
        );
      });

      // Low stock alert
      this.socket.on('product:low-stock', (productData) => {
        store.dispatch(
          addNotification({
            type: 'warning',
            message: `Low stock alert: ${productData.name} (${productData.quantity} remaining)`,
            data: productData,
            action: {
              label: 'View Product',
              path: `/vendor/products/${productData._id}/edit`,
            },
          })
        );
      });

      // Product out of stock
      this.socket.on('product:out-of-stock', (productData) => {
        store.dispatch(
          addNotification({
            type: 'error',
            message: `Product out of stock: ${productData.name}`,
            data: productData,
            action: {
              label: 'Restock',
              path: `/vendor/products/${productData._id}/edit`,
            },
          })
        );
      });

      // New review
      this.socket.on('review:new', (reviewData) => {
        store.dispatch(
          addNotification({
            type: 'info',
            message: `New review received for ${reviewData.productName}`,
            data: reviewData,
          })
        );
      });
    }

    // Order status updates (for customers)
    if (userRole === 'customer') {
      this.socket.on('order:status-update', (orderData) => {
        const statusMessages = {
          confirmed: 'Your order has been confirmed',
          processing: 'Your order is being processed',
          shipped: 'Your order has been shipped',
          delivered: 'Your order has been delivered',
          cancelled: 'Your order has been cancelled',
        };

        store.dispatch(
          addNotification({
            type: orderData.status === 'cancelled' ? 'error' : 'success',
            message: `Order #${orderData.orderId || orderData.order}: ${statusMessages[orderData.status] || 'Status updated'}`,
            data: orderData,
            action: {
              label: 'View Order',
              path: `/orders/${orderData.order || orderData._id}`,
            },
          })
        );
      });
    }

    // Chat messages (for all users)
    this.socket.on('chat:new-message', (messageData) => {
      store.dispatch(
        addNotification({
          type: 'info',
          message: `New message from ${messageData.senderName}`,
          data: messageData,
          action: {
            label: 'Open Chat',
            path: `/chat/${messageData.conversationId}`,
          },
        })
      );
    });

    // Order cancellation notification
    this.socket.on('order:cancelled', (orderData) => {
      store.dispatch(
        addNotification({
          type: 'error',
          message: `Order #${orderData.orderId} has been cancelled`,
          data: orderData,
        })
      );
    });
  }

  /**
   * Join vendor room
   */
  joinVendorRoom() {
    if (!this.socket) return;
    // Vendor room is automatically joined on connection
    // This is a placeholder for future custom room joining
  }

  /**
   * Join admin room
   */
  joinAdminRoom() {
    if (!this.socket) return;
    // Admin room is automatically joined on connection
    // This is a placeholder for future custom room joining
  }

  /**
   * Join user-specific room
   */
  joinUserRoom(userId) {
    if (!this.socket) return;
    // User room is automatically joined on connection
    // This is a placeholder for future custom room joining
  }

  /**
   * Join order room for tracking
   */
  joinOrderRoom(orderId) {
    if (!this.socket) return;
    this.socket.emit('join:order', orderId);
  }

  /**
   * Leave order room
   */
  leaveOrderRoom(orderId) {
    if (!this.socket) return;
    this.socket.emit('leave:order', orderId);
  }

  /**
   * Join conversation room for chat
   */
  joinConversation(conversationId) {
    if (!this.socket) return;
    this.socket.emit('join:conversation', conversationId);
  }

  /**
   * Leave conversation room
   */
  leaveConversation(conversationId) {
    if (!this.socket) return;
    this.socket.emit('leave:conversation', conversationId);
  }

  /**
   * Send chat message
   */
  sendMessage(conversationId, message) {
    if (!this.socket) return;
    this.socket.emit('chat:send-message', {
      conversationId,
      message,
    });
  }

  /**
   * Send typing indicator
   */
  sendTyping(conversationId, isTyping) {
    if (!this.socket) return;
    this.socket.emit('chat:typing', {
      conversationId,
      isTyping,
    });
  }

  /**
   * Emit custom event
   */
  emit(event, data) {
    if (!this.socket) return;
    this.socket.emit(event, data);
  }

  /**
   * Listen to custom event
   */
  on(event, callback) {
    if (!this.socket) return;
    this.socket.on(event, callback);
  }

  /**
   * Remove event listener
   */
  off(event, callback) {
    if (!this.socket) return;
    this.socket.off(event, callback);
  }

  /**
   * Disconnect socket
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  /**
   * Get connection status
   */
  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      socketId: this.socket?.id,
    };
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService;

