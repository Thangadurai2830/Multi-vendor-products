const mongoose = require('mongoose');

const analyticsSchema = new mongoose.Schema(
  {
    event: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    sessionId: {
      type: String,
      index: true,
    },
    params: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      index: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
    },
    value: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    userAgent: String,
    ipAddress: String,
    referrer: String,
    url: String,
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
analyticsSchema.index({ event: 1, createdAt: -1 });
analyticsSchema.index({ userId: 1, createdAt: -1 });
analyticsSchema.index({ vendorId: 1, createdAt: -1 });
analyticsSchema.index({ productId: 1, createdAt: -1 });
analyticsSchema.index({ sessionId: 1, createdAt: -1 });
analyticsSchema.index({ createdAt: -1 });

// Virtual for event date (for grouping)
analyticsSchema.virtual('date').get(function () {
  return this.createdAt.toISOString().split('T')[0];
});

module.exports = mongoose.model('Analytics', analyticsSchema);


