const { Product, Order } = require('../models');
const { emitToVendor, emitToCustomer, emitToAdmin, emitToOrderRoom } = require('./index');

// Helper: get id from populated or raw ref
const getId = (ref) => (ref && (ref._id || ref).toString()) || ref;

// Event: New order notification to vendor
const notifyVendorNewOrder = async (io, order) => {
  try {
    const vendorId = getId(order.vendorId);
    const orderData = {
      orderId: order.orderId,
      order: order._id,
      customerName: (order.customerId && (order.customerId.name || order.customerId)) || 'Customer',
      total: order.total,
      itemCount: order.items.length,
      status: order.status,
      createdAt: order.createdAt,
      message: `New order received: ${order.orderId}`,
    };

    emitToVendor(io, vendorId, 'order:new', orderData);
  } catch (error) {
    console.error('Error notifying vendor of new order:', error);
  }
};

// Event: Order status update to customer
const notifyCustomerOrderStatus = async (io, order) => {
  try {
    const customerId = getId(order.customerId);
    const statusData = {
      orderId: order.orderId,
      order: order._id,
      status: order.status,
      trackingNumber: order.trackingNumber,
      estimatedDeliveryDate: order.estimatedDeliveryDate,
      message: `Your order ${order.orderId} status has been updated to ${order.status}`,
      updatedAt: new Date(),
    };

    emitToCustomer(io, customerId, 'order:status-update', statusData);
    emitToOrderRoom(io, order._id, 'order:status-update', statusData);
  } catch (error) {
    console.error('Error notifying customer of order status:', error);
  }
};

// Event: Low stock alert
const checkAndNotifyLowStock = async (io, productId, vendorId) => {
  try {
    const product = await Product.findById(productId);
    if (!product) return;

    // Check if stock is low (less than 10 units)
    if (product.quantity < 10 && product.quantity >= 0) {
      const stockData = {
        productId: product._id,
        productName: product.name,
        currentStock: product.quantity,
        sku: product.sku,
        message: `Low stock alert: ${product.name} has only ${product.quantity} units remaining`,
        severity: product.quantity === 0 ? 'critical' : product.quantity < 5 ? 'high' : 'medium',
        timestamp: new Date(),
      };

      // Notify vendor
      emitToVendor(io, vendorId, 'product:low-stock', stockData);

      // Notify admin
      emitToAdmin(io, 'product:low-stock', {
        ...stockData,
        vendorId: vendorId,
      });
    }
  } catch (error) {
    console.error('Error checking low stock:', error);
  }
};

// Event: New message in chat (placeholder for future chat system)
const notifyNewMessage = async (io, messageData) => {
  try {
    const { recipientId, recipientType, message, senderId, senderName } = messageData;

    const chatData = {
      message,
      senderId,
      senderName,
      timestamp: new Date(),
      ...messageData,
    };

    if (recipientType === 'customer') {
      emitToCustomer(io, recipientId, 'chat:new-message', chatData);
    } else if (recipientType === 'vendor') {
      emitToVendor(io, recipientId, 'chat:new-message', chatData);
    } else if (recipientType === 'admin') {
      emitToAdmin(io, 'chat:new-message', chatData);
    }
  } catch (error) {
    console.error('Error notifying new message:', error);
  }
};

// Event: Product out of stock
const notifyProductOutOfStock = async (io, productId, vendorId) => {
  try {
    const product = await Product.findById(productId);
    if (!product) return;

    const stockData = {
      productId: product._id,
      productName: product.name,
      sku: product.sku,
      message: `Product out of stock: ${product.name}`,
      severity: 'critical',
      timestamp: new Date(),
    };

    emitToVendor(io, vendorId, 'product:out-of-stock', stockData);
    emitToAdmin(io, 'product:out-of-stock', {
      ...stockData,
      vendorId: vendorId,
    });
  } catch (error) {
    console.error('Error notifying product out of stock:', error);
  }
};

// Event: Order cancellation notification
const notifyOrderCancellation = async (io, order) => {
  try {
    const vendorId = getId(order.vendorId);
    const customerId = getId(order.customerId);

    // Notify vendor
    const vendorData = {
      orderId: order.orderId,
      order: order._id,
      customerName: (order.customerId && order.customerId.name) || 'Customer',
      reason: order.notes,
      message: `Order ${order.orderId} has been cancelled`,
      timestamp: new Date(),
    };

    emitToVendor(io, vendorId, 'order:cancelled', vendorData);

    // Notify customer
    const customerData = {
      orderId: order.orderId,
      order: order._id,
      message: `Your order ${order.orderId} has been cancelled`,
      timestamp: new Date(),
    };

    emitToCustomer(io, customerId, 'order:cancelled', customerData);
    emitToOrderRoom(io, order._id, 'order:cancelled', customerData);
  } catch (error) {
    console.error('Error notifying order cancellation:', error);
  }
};

// Event: New review notification (to vendor)
const notifyVendorNewReview = async (io, review, productId) => {
  try {
    const product = await Product.findById(productId);
    if (!product) return;

    const reviewData = {
      reviewId: review._id,
      productId: product._id,
      productName: product.name,
      rating: review.rating,
      comment: review.comment,
      reviewerName: review.userId?.name || 'Customer',
      message: `New review received for ${product.name}`,
      timestamp: new Date(),
    };

    emitToVendor(io, product.vendorId, 'review:new', reviewData);
  } catch (error) {
    console.error('Error notifying vendor of new review:', error);
  }
};

module.exports = {
  notifyVendorNewOrder,
  notifyCustomerOrderStatus,
  checkAndNotifyLowStock,
  notifyNewMessage,
  notifyProductOutOfStock,
  notifyOrderCancellation,
  notifyVendorNewReview,
};

