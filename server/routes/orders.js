const express = require('express');
const router = express.Router();
const { body, validationResult, query } = require('express-validator');
const { Order, Product, Vendor, User } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');

// Order status workflow definition
const ORDER_STATUS_WORKFLOW = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'], // Only for refunds
  cancelled: [], // Terminal state
  refunded: [], // Terminal state
};

// Helper function to check if status transition is valid
const isValidStatusTransition = (currentStatus, newStatus) => {
  if (!ORDER_STATUS_WORKFLOW[currentStatus]) {
    return false;
  }
  return ORDER_STATUS_WORKFLOW[currentStatus].includes(newStatus);
};

// @route   POST /api/orders
// @desc    Create a new order
// @access  Private (Customer only)
router.post(
  '/',
  authenticate,
  authorize('customer'),
  [
    body('vendorId')
      .notEmpty()
      .withMessage('Vendor ID is required')
      .isMongoId()
      .withMessage('Invalid vendor ID'),
    body('items')
      .isArray({ min: 1 })
      .withMessage('At least one item is required'),
    body('items.*.productId')
      .notEmpty()
      .withMessage('Product ID is required for each item')
      .isMongoId()
      .withMessage('Invalid product ID'),
    body('items.*.quantity')
      .isInt({ min: 1 })
      .withMessage('Quantity must be at least 1'),
    body('paymentMethod')
      .notEmpty()
      .withMessage('Payment method is required')
      .isIn(['credit_card', 'debit_card', 'paypal', 'stripe', 'cash_on_delivery', 'bank_transfer'])
      .withMessage('Invalid payment method'),
    body('shippingAddress.fullName')
      .trim()
      .notEmpty()
      .withMessage('Shipping address full name is required'),
    body('shippingAddress.phone')
      .trim()
      .notEmpty()
      .withMessage('Shipping address phone is required'),
    body('shippingAddress.address')
      .trim()
      .notEmpty()
      .withMessage('Shipping address is required'),
    body('shippingAddress.city')
      .trim()
      .notEmpty()
      .withMessage('Shipping city is required'),
    body('shippingAddress.state')
      .trim()
      .notEmpty()
      .withMessage('Shipping state is required'),
    body('shippingAddress.country')
      .trim()
      .notEmpty()
      .withMessage('Shipping country is required'),
    body('shippingAddress.postalCode')
      .trim()
      .notEmpty()
      .withMessage('Shipping postal code is required'),
    body('billingAddress.fullName')
      .trim()
      .notEmpty()
      .withMessage('Billing address full name is required'),
    body('billingAddress.phone')
      .trim()
      .notEmpty()
      .withMessage('Billing address phone is required'),
    body('billingAddress.address')
      .trim()
      .notEmpty()
      .withMessage('Billing address is required'),
    body('billingAddress.city')
      .trim()
      .notEmpty()
      .withMessage('Billing city is required'),
    body('billingAddress.state')
      .trim()
      .notEmpty()
      .withMessage('Billing state is required'),
    body('billingAddress.country')
      .trim()
      .notEmpty()
      .withMessage('Billing country is required'),
    body('billingAddress.postalCode')
      .trim()
      .notEmpty()
      .withMessage('Billing postal code is required'),
  ],
  async (req, res) => {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { vendorId, items, paymentMethod, shippingAddress, billingAddress, notes, tax, shipping } = req.body;

      // Verify vendor exists and is approved
      const vendor = await Vendor.findById(vendorId);
      if (!vendor) {
        return res.status(404).json({
          success: false,
          message: 'Vendor not found',
        });
      }

      if (vendor.status !== 'approved') {
        return res.status(400).json({
          success: false,
          message: 'Cannot place order with unapproved vendor',
        });
      }

      // Process order items and calculate totals
      const orderItems = [];
      let subtotal = 0;

      for (const item of items) {
        // Get product details
        const product = await Product.findById(item.productId);
        if (!product) {
          return res.status(404).json({
            success: false,
            message: `Product with ID ${item.productId} not found`,
          });
        }

        // Verify product belongs to the vendor
        if (product.vendorId.toString() !== vendorId) {
          return res.status(400).json({
            success: false,
            message: `Product ${product.name} does not belong to this vendor`,
          });
        }

        // Check if product is active
        if (!product.isActive) {
          return res.status(400).json({
            success: false,
            message: `Product ${product.name} is not available`,
          });
        }

        // Check stock availability
        if (product.quantity < item.quantity) {
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for product ${product.name}. Available: ${product.quantity}, Requested: ${item.quantity}`,
          });
        }

        // Calculate item price (use variant price if provided, otherwise product price)
        const itemPrice = item.variant?.price || product.price;
        const itemSubtotal = itemPrice * item.quantity;
        subtotal += itemSubtotal;

        // Build order item
        orderItems.push({
          productId: product._id,
          productName: product.name,
          productImage: product.images && product.images.length > 0 ? product.images[0] : null,
          quantity: item.quantity,
          price: itemPrice,
          variant: item.variant || null,
          subtotal: itemSubtotal,
        });

        // Update product quantity (reserve stock)
        product.quantity -= item.quantity;
        await product.save();
      }

      // Calculate totals
      const calculatedTax = tax || 0;
      const calculatedShipping = shipping || 0;
      const total = subtotal + calculatedTax + calculatedShipping;

      // Create order
      const order = await Order.create({
        customerId: req.userId,
        vendorId: vendorId,
        items: orderItems,
        subtotal,
        tax: calculatedTax,
        shipping: calculatedShipping,
        total,
        paymentMethod,
        paymentStatus: paymentMethod === 'cash_on_delivery' ? 'pending' : 'paid',
        shippingAddress,
        billingAddress,
        notes: notes || '',
        status: 'pending',
      });

      // Populate order details
      await order.populate('customerId', 'name email');
      await order.populate('vendorId', 'businessName businessEmail');

      // Emit Socket.io event for new order notification
      const io = req.app.get('io');
      if (io) {
        const { notifyVendorNewOrder, checkAndNotifyLowStock } = require('../socket/events');
        await notifyVendorNewOrder(io, order);
        
        // Check for low stock alerts
        for (const item of orderItems) {
          await checkAndNotifyLowStock(io, item.productId, vendorId);
        }
      }

      res.status(201).json({
        success: true,
        message: 'Order created successfully',
        data: {
          order,
        },
      });
    } catch (error) {
      console.error('Create order error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error during order creation',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/orders/customer/my-orders
// @desc    Get customer's orders
// @access  Private (Customer only)
router.get(
  '/customer/my-orders',
  authenticate,
  authorize('customer'),
  [
    query('status')
      .optional()
      .isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'])
      .withMessage('Invalid status'),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
  ],
  async (req, res) => {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;

      // Build filter
      const filter = {
        customerId: req.userId,
      };

      if (req.query.status) {
        filter.status = req.query.status;
      }

      // Get orders
      const orders = await Order.find(filter)
        .populate('vendorId', 'businessName logo')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      // Get total count
      const total = await Order.countDocuments(filter);

      res.json({
        success: true,
        data: {
          orders,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      console.error('Get customer orders error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/orders/vendor/my-vendor-orders
// @desc    Get vendor's orders
// @access  Private (Vendor only)
router.get(
  '/vendor/my-vendor-orders',
  authenticate,
  authorize('vendor'),
  [
    query('status')
      .optional()
      .isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'])
      .withMessage('Invalid status'),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
  ],
  async (req, res) => {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      // Find vendor
      const vendor = await Vendor.findOne({ userId: req.userId });
      if (!vendor) {
        return res.status(404).json({
          success: false,
          message: 'Vendor profile not found',
        });
      }

      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;

      // Build filter
      const filter = {
        vendorId: vendor._id,
      };

      if (req.query.status) {
        filter.status = req.query.status;
      }

      // Get orders
      const orders = await Order.find(filter)
        .populate('customerId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      // Get total count
      const total = await Order.countDocuments(filter);

      res.json({
        success: true,
        data: {
          orders,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      console.error('Get vendor orders error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/orders/:id
// @desc    Get order by ID
// @access  Private (Customer/Vendor/Admin)
router.get('/:id', authenticate, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customerId', 'name email phone')
      .populate('vendorId', 'businessName businessEmail logo')
      .populate('items.productId', 'name images');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // Check access permissions
    const isCustomer = order.customerId._id.toString() === req.userId.toString();
    const isVendor = req.user.role === 'vendor';
    const isAdmin = req.user.role === 'admin';

    if (isVendor) {
      const vendor = await Vendor.findOne({ userId: req.userId });
      if (vendor && order.vendorId._id.toString() !== vendor._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to view this order',
        });
      }
    }

    if (!isCustomer && !isVendor && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this order',
      });
    }

    res.json({
      success: true,
      data: {
        order,
      },
    });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status
// @access  Private (Vendor/Admin only)
router.put(
  '/:id/status',
  authenticate,
  authorize('vendor', 'admin'),
  [
    body('status')
      .notEmpty()
      .withMessage('Status is required')
      .isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'])
      .withMessage('Invalid status'),
    body('trackingNumber')
      .optional()
      .trim(),
    body('estimatedDeliveryDate')
      .optional()
      .isISO8601()
      .withMessage('Invalid date format'),
  ],
  async (req, res) => {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      // Find order
      const order = await Order.findById(req.params.id);
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found',
        });
      }

      // Check vendor ownership (unless admin)
      if (req.user.role === 'vendor') {
        const vendor = await Vendor.findOne({ userId: req.userId });
        if (!vendor || order.vendorId.toString() !== vendor._id.toString()) {
          return res.status(403).json({
            success: false,
            message: 'You do not have permission to update this order',
          });
        }
      }

      const { status, trackingNumber, estimatedDeliveryDate } = req.body;

      // Validate status transition
      if (!isValidStatusTransition(order.status, status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from ${order.status} to ${status}`,
          allowedTransitions: ORDER_STATUS_WORKFLOW[order.status],
        });
      }

      // Update order status
      order.status = status;

      // Update tracking number if provided (usually for shipped status)
      if (trackingNumber) {
        order.trackingNumber = trackingNumber;
      }

      // Update estimated delivery date if provided
      if (estimatedDeliveryDate) {
        order.estimatedDeliveryDate = new Date(estimatedDeliveryDate);
      }

      // Update payment status if order is cancelled or refunded
      if (status === 'cancelled' || status === 'refunded') {
        if (order.paymentStatus === 'paid') {
          order.paymentStatus = 'refunded';
        }
      }

      // If order is cancelled, restore product quantities
      if (status === 'cancelled' && order.status !== 'cancelled') {
        for (const item of order.items) {
          const product = await Product.findById(item.productId);
          if (product) {
            product.quantity += item.quantity;
            await product.save();
          }
        }
      }

      await order.save();
      await order.populate('customerId', 'name email');
      await order.populate('vendorId', 'businessName');

      // Emit Socket.io event for order status update
      const io = req.app.get('io');
      if (io) {
        const { notifyCustomerOrderStatus } = require('../socket/events');
        await notifyCustomerOrderStatus(io, order);
      }

      res.json({
        success: true,
        message: 'Order status updated successfully',
        data: {
          order,
        },
      });
    } catch (error) {
      console.error('Update order status error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   POST /api/orders/:id/cancel
// @desc    Cancel order
// @access  Private (Customer/Vendor)
router.post(
  '/:id/cancel',
  authenticate,
  [
    body('reason')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Reason cannot exceed 500 characters'),
  ],
  async (req, res) => {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      // Find order
      const order = await Order.findById(req.params.id);
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found',
        });
      }

      // Check permissions
      const isCustomer = order.customerId.toString() === req.userId.toString();
      let isVendor = false;

      if (req.user.role === 'vendor') {
        const vendor = await Vendor.findOne({ userId: req.userId });
        if (vendor && order.vendorId.toString() === vendor._id.toString()) {
          isVendor = true;
        }
      }

      if (!isCustomer && !isVendor) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to cancel this order',
        });
      }

      // Check if order can be cancelled
      if (!isValidStatusTransition(order.status, 'cancelled')) {
        return res.status(400).json({
          success: false,
          message: `Order cannot be cancelled from ${order.status} status. Only orders in pending, confirmed, or processing status can be cancelled.`,
        });
      }

      // Cancel order
      order.status = 'cancelled';
      
      // Update payment status if paid
      if (order.paymentStatus === 'paid') {
        order.paymentStatus = 'refunded';
      }

      // Add cancellation reason to notes
      if (req.body.reason) {
        order.notes = order.notes 
          ? `${order.notes}\n[Cancellation Reason: ${req.body.reason}]`
          : `[Cancellation Reason: ${req.body.reason}]`;
      }

      // Restore product quantities
      for (const item of order.items) {
        const product = await Product.findById(item.productId);
        if (product) {
          product.quantity += item.quantity;
          await product.save();
        }
      }

      await order.save();
      await order.populate('customerId', 'name email');
      await order.populate('vendorId', 'businessName');

      // Emit Socket.io event for order cancellation
      const io = req.app.get('io');
      if (io) {
        const { notifyOrderCancellation } = require('../socket/events');
        await notifyOrderCancellation(io, order);
      }

      res.json({
        success: true,
        message: 'Order cancelled successfully',
        data: {
          order,
        },
      });
    } catch (error) {
      console.error('Cancel order error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

module.exports = router;

