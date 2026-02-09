const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  value: {
    type: String,
    required: true,
    trim: true,
  },
  price: {
    type: Number,
    default: 0,
  },
  quantity: {
    type: Number,
    default: 0,
  },
  sku: {
    type: String,
    trim: true,
  },
});

const productSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: [true, 'Vendor ID is required'],
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Product name cannot be more than 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    subCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    compareAtPrice: {
      type: Number,
      default: null,
      min: [0, 'Compare at price cannot be negative'],
    },
    cost: {
      type: Number,
      default: 0,
      min: [0, 'Cost cannot be negative'],
    },
    sku: {
      type: String,
      trim: true,
      uppercase: true,
    },
    barcode: {
      type: String,
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
      default: 0,
    },
    weight: {
      type: Number,
      default: 0,
      min: [0, 'Weight cannot be negative'],
    },
    dimensions: {
      length: {
        type: Number,
        default: 0,
      },
      width: {
        type: Number,
        default: 0,
      },
      height: {
        type: Number,
        default: 0,
      },
      unit: {
        type: String,
        enum: ['cm', 'in', 'm'],
        default: 'cm',
      },
    },
    images: [
      {
        type: String,
        required: true,
      },
    ],
    variants: [variantSchema],
    tags: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for optimal search performance

// Text index for full-text search on name and description
productSchema.index({ name: 'text', description: 'text' }, {
  weights: {
    name: 10,  // Name has higher weight than description
    description: 5,
  },
  name: 'product_text_search',
});

// Compound indexes for common query patterns
productSchema.index({ category: 1, isActive: 1, price: 1 }); // Category + active + price filter
productSchema.index({ vendorId: 1, isActive: 1, createdAt: -1 }); // Vendor products
productSchema.index({ isFeatured: 1, isActive: 1, createdAt: -1 }); // Featured products
productSchema.index({ category: 1, isActive: 1, isFeatured: 1 }); // Category + featured

// Partial index for active products only (saves space and improves performance)
productSchema.index(
  { price: 1, createdAt: -1 },
  { 
    partialFilterExpression: { isActive: true },
    name: 'active_products_price_date'
  }
);

// Index for vendor and category filtering
productSchema.index({ vendorId: 1, category: 1, isActive: 1 });

// Index for price range queries
productSchema.index({ price: 1, isActive: 1 });

// Index for sorting by date
productSchema.index({ createdAt: -1, isActive: 1 });

// Index for tags (array field)
productSchema.index({ tags: 1, isActive: 1 });

// Index for SKU lookups
productSchema.index({ sku: 1 }, { sparse: true, unique: true });

// Compound index for search with filters
productSchema.index({ 
  name: 1, 
  description: 1, 
  category: 1, 
  isActive: 1 
});

module.exports = mongoose.model('Product', productSchema);

