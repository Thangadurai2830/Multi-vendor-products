const express = require('express');
const router = express.Router();
const { body, validationResult, query } = require('express-validator');
const { Product, Category, Vendor, Review } = require('../models');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const { cache, clearCache } = require('../middleware/cache');

// @route   POST /api/products
// @desc    Create a new product
// @access  Private (Vendor only)
router.post(
  '/',
  authenticate,
  authorize('vendor'),
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Product name is required')
      .isLength({ min: 2, max: 200 })
      .withMessage('Product name must be between 2 and 200 characters'),
    body('description')
      .trim()
      .notEmpty()
      .withMessage('Product description is required'),
    body('category')
      .notEmpty()
      .withMessage('Category is required')
      .isMongoId()
      .withMessage('Invalid category ID'),
    body('subCategory')
      .optional()
      .isMongoId()
      .withMessage('Invalid subcategory ID'),
    body('price')
      .isFloat({ min: 0 })
      .withMessage('Price must be a positive number'),
    body('compareAtPrice')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Compare at price must be a positive number'),
    body('cost')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Cost must be a positive number'),
    body('quantity')
      .isInt({ min: 0 })
      .withMessage('Quantity must be a non-negative integer'),
    body('images')
      .isArray({ min: 1 })
      .withMessage('At least one image is required'),
    body('images.*')
      .isURL()
      .withMessage('Each image must be a valid URL'),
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

      // Find vendor profile
      const vendor = await Vendor.findOne({ userId: req.userId });
      if (!vendor) {
        return res.status(404).json({
          success: false,
          message: 'Vendor profile not found. Please complete your vendor registration first.',
        });
      }

      // Check if vendor is approved
      if (vendor.status !== 'approved') {
        return res.status(403).json({
          success: false,
          message: 'Your vendor account is not approved yet. Please wait for admin approval.',
        });
      }

      // Verify category exists
      const category = await Category.findById(req.body.category);
      if (!category || !category.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or inactive category',
        });
      }

      // Verify subcategory if provided
      if (req.body.subCategory) {
        const subCategory = await Category.findById(req.body.subCategory);
        if (!subCategory || !subCategory.isActive) {
          return res.status(400).json({
            success: false,
            message: 'Invalid or inactive subcategory',
          });
        }
      }

      // Create product
      const productData = {
        vendorId: vendor._id,
        name: req.body.name,
        description: req.body.description,
        category: req.body.category,
        subCategory: req.body.subCategory,
        price: req.body.price,
        compareAtPrice: req.body.compareAtPrice,
        cost: req.body.cost || 0,
        sku: req.body.sku?.toUpperCase(),
        barcode: req.body.barcode,
        quantity: req.body.quantity,
        weight: req.body.weight || 0,
        dimensions: req.body.dimensions || {
          length: 0,
          width: 0,
          height: 0,
          unit: 'cm',
        },
        images: req.body.images,
        variants: req.body.variants || [],
        tags: req.body.tags?.map((tag) => tag.toLowerCase().trim()) || [],
        isActive: req.body.isActive !== undefined ? req.body.isActive : true,
        isFeatured: req.body.isFeatured || false,
        metadata: req.body.metadata || {},
      };

      const product = await Product.create(productData);
      await product.populate('category', 'name slug');
      await product.populate('subCategory', 'name slug');
      await product.populate('vendorId', 'businessName logo');

      res.status(201).json({
        success: true,
        message: 'Product created successfully',
        data: {
          product,
        },
      });
    } catch (error) {
      console.error('Create product error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error during product creation',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/products
// @desc    Get all products with advanced filtering and search
// @access  Public
router.get(
  '/',
  optionalAuth,
  cache(300), // Cache for 5 minutes
  [
    query('category')
      .optional()
      .isMongoId()
      .withMessage('Invalid category ID'),
    query('subCategory')
      .optional()
      .isMongoId()
      .withMessage('Invalid subcategory ID'),
    query('vendorId')
      .optional()
      .isMongoId()
      .withMessage('Invalid vendor ID'),
    query('minPrice')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Min price must be a positive number'),
    query('maxPrice')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Max price must be a positive number'),
    query('minRating')
      .optional()
      .isFloat({ min: 0, max: 5 })
      .withMessage('Min rating must be between 0 and 5'),
    query('search')
      .optional()
      .trim(),
    query('tags')
      .optional()
      .isString(),
    query('isFeatured')
      .optional()
      .isBoolean()
      .withMessage('isFeatured must be a boolean'),
    query('inStock')
      .optional()
      .isBoolean()
      .withMessage('inStock must be a boolean'),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    query('sortBy')
      .optional()
      .isIn(['price', 'rating', 'date', 'name', 'popularity'])
      .withMessage('Invalid sort field'),
    query('sortOrder')
      .optional()
      .isIn(['asc', 'desc'])
      .withMessage('Sort order must be asc or desc'),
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
      const limit = parseInt(req.query.limit) || 12;
      const skip = (page - 1) * limit;

      // Build filter
      const filter = {
        isActive: true,
      };

      // Category filter
      if (req.query.category) {
        filter.category = req.query.category;
      }

      // Subcategory filter
      if (req.query.subCategory) {
        filter.subCategory = req.query.subCategory;
      }

      // Vendor filter
      if (req.query.vendorId) {
        filter.vendorId = req.query.vendorId;
      }

      // Price range filter
      if (req.query.minPrice || req.query.maxPrice) {
        filter.price = {};
        if (req.query.minPrice) {
          filter.price.$gte = parseFloat(req.query.minPrice);
        }
        if (req.query.maxPrice) {
          filter.price.$lte = parseFloat(req.query.maxPrice);
        }
      }

      // Full-text search on name and description
      if (req.query.search) {
        const searchTerm = req.query.search.trim();
        // Use regex for name and description, and include tags/SKU
        filter.$or = [
          { name: { $regex: searchTerm, $options: 'i' } },
          { description: { $regex: searchTerm, $options: 'i' } },
          { tags: { $in: [new RegExp(searchTerm, 'i')] } },
          { sku: { $regex: searchTerm, $options: 'i' } },
        ];
      }

      // Tags filter
      if (req.query.tags) {
        const tagsArray = req.query.tags.split(',').map((tag) => tag.trim().toLowerCase());
        filter.tags = { $in: tagsArray };
      }

      // Featured filter
      if (req.query.isFeatured !== undefined) {
        filter.isFeatured = req.query.isFeatured === 'true';
      }

      // Stock filter
      if (req.query.inStock === 'true') {
        filter.quantity = { $gt: 0 };
      } else if (req.query.inStock === 'false') {
        filter.quantity = { $lte: 0 };
      }

      // Build sort
      let sort = { createdAt: -1 }; // Default sort by date
      if (req.query.sortBy) {
        const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
        switch (req.query.sortBy) {
          case 'price':
            sort = { price: sortOrder };
            break;
          case 'date':
          case 'newest':
            sort = { createdAt: sortOrder };
            break;
          case 'name':
            sort = { name: sortOrder };
            break;
          case 'rating':
            // Use aggregation pipeline for rating sort
            sort = { 'rating.averageRating': sortOrder, createdAt: -1 };
            break;
          case 'popularity':
            // Sort by featured first, then by creation date
            sort = { isFeatured: -1, createdAt: -1 };
            break;
          default:
            sort = { createdAt: -1 };
        }
      }

      // Get products with pagination
      const products = await Product.find(filter)
        .populate('category', 'name slug image')
        .populate('subCategory', 'name slug')
        .populate('vendorId', 'businessName logo rating status')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean();

      // Get total count
      const total = await Product.countDocuments(filter);

      // Get aggregated filter counts (excluding current filters for accurate counts)
      const baseFilter = { isActive: true };
      const filterCounts = await Product.aggregate([
        { $match: baseFilter },
        {
          $facet: {
            categories: [
              { $group: { _id: '$category', count: { $sum: 1 } } },
              { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'categoryInfo' } },
              { $unwind: '$categoryInfo' },
              { $project: { _id: 1, name: '$categoryInfo.name', count: 1 } },
              { $sort: { count: -1 } },
              { $limit: 20 },
            ],
            vendors: [
              { $group: { _id: '$vendorId', count: { $sum: 1 } } },
              { $lookup: { from: 'vendors', localField: '_id', foreignField: '_id', as: 'vendorInfo' } },
              { $unwind: '$vendorInfo' },
              { $project: { _id: 1, name: '$vendorInfo.businessName', count: 1 } },
              { $sort: { count: -1 } },
              { $limit: 20 },
            ],
            priceRanges: [
              {
                $bucket: {
                  groupBy: '$price',
                  boundaries: [0, 25, 50, 100, 250, 500, 1000, Infinity],
                  default: '1000+',
                  output: { count: { $sum: 1 }, min: { $min: '$price' }, max: { $max: '$price' } },
                },
              },
            ],
          },
        },
      ]);

      // Calculate average ratings for products (if minRating filter is applied)
      let productsWithRatings = products;
      if (req.query.minRating) {
        const productIds = products.map((p) => p._id);
        const ratings = await Review.aggregate([
          {
            $match: {
              productId: { $in: productIds },
              isApproved: true,
            },
          },
          {
            $group: {
              _id: '$productId',
              averageRating: { $avg: '$rating' },
              reviewCount: { $sum: 1 },
            },
          },
        ]);

        const ratingMap = {};
        ratings.forEach((r) => {
          ratingMap[r._id.toString()] = r.averageRating;
        });

        productsWithRatings = products
          .map((product) => {
            const avgRating = ratingMap[product._id.toString()] || 0;
            return {
              ...product.toObject(),
              averageRating: parseFloat(avgRating.toFixed(2)),
            };
          })
          .filter((product) => product.averageRating >= parseFloat(req.query.minRating));
      }

      res.json({
        success: true,
        data: {
          products: productsWithRatings,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
            hasNextPage: page < Math.ceil(total / limit),
            hasPrevPage: page > 1,
          },
          filters: {
            category: req.query.category || null,
            subCategory: req.query.subCategory || null,
            vendorId: req.query.vendorId || null,
            minPrice: req.query.minPrice || null,
            maxPrice: req.query.maxPrice || null,
            minRating: req.query.minRating || null,
            search: req.query.search || null,
            tags: req.query.tags || null,
            isFeatured: req.query.isFeatured || null,
            inStock: req.query.inStock || null,
            sortBy: req.query.sortBy || 'date',
            sortOrder: req.query.sortOrder || 'desc',
          },
          filterCounts: filterCounts[0] || {
            categories: [],
            vendors: [],
            priceRanges: [],
            ratings: [],
          },
        },
      });
    } catch (error) {
      console.error('Get products error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/products/:id
// @desc    Get product by ID
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug image description')
      .populate('subCategory', 'name slug')
      .populate('vendorId', 'businessName logo rating status businessDescription');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Check if product is active (unless user is vendor owner or admin)
    const isOwner =
      req.user?.role === 'vendor' &&
      product.vendorId.userId?.toString() === req.userId?.toString();
    const isAdmin = req.user?.role === 'admin';

    if (!product.isActive && !isOwner && !isAdmin) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Get average rating and review count
    const ratingStats = await Review.aggregate([
      {
        $match: {
          productId: product._id,
          isApproved: true,
        },
      },
      {
        $group: {
          _id: '$productId',
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
          ratingDistribution: {
            $push: '$rating',
          },
        },
      },
    ]);

    let ratingData = {
      averageRating: 0,
      reviewCount: 0,
      ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    };

    if (ratingStats.length > 0) {
      const stats = ratingStats[0];
      ratingData.averageRating = parseFloat(stats.averageRating.toFixed(2));
      ratingData.reviewCount = stats.reviewCount;
      stats.ratingDistribution.forEach((rating) => {
        ratingData.ratingDistribution[rating] =
          (ratingData.ratingDistribution[rating] || 0) + 1;
      });
    }

    res.json({
      success: true,
      data: {
        product: {
          ...product.toObject(),
          rating: ratingData,
        },
      },
    });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
});

// @route   PUT /api/products/:id
// @desc    Update product
// @access  Private (Vendor only - own products)
router.put(
  '/:id',
  authenticate,
  authorize('vendor'),
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 200 })
      .withMessage('Product name must be between 2 and 200 characters'),
    body('description')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Description cannot be empty'),
    body('price')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Price must be a positive number'),
    body('quantity')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Quantity must be a non-negative integer'),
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

      // Find product
      const product = await Product.findById(req.params.id).populate('vendorId', 'userId');

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found',
        });
      }

      // Check if user owns this product
      const vendor = await Vendor.findOne({ userId: req.userId });
      if (!vendor || product.vendorId._id.toString() !== vendor._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to update this product',
        });
      }

      // Update allowed fields
      const allowedFields = [
        'name',
        'description',
        'category',
        'subCategory',
        'price',
        'compareAtPrice',
        'cost',
        'sku',
        'barcode',
        'quantity',
        'weight',
        'dimensions',
        'images',
        'variants',
        'tags',
        'isActive',
        'isFeatured',
        'metadata',
      ];

      allowedFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          if (field === 'tags') {
            product[field] = req.body[field].map((tag) => tag.toLowerCase().trim());
          } else if (field === 'sku') {
            product[field] = req.body[field]?.toUpperCase();
          } else {
            product[field] = req.body[field];
          }
        }
      });

      await product.save();
      await product.populate('category', 'name slug');
      await product.populate('subCategory', 'name slug');
      await product.populate('vendorId', 'businessName logo');

      // Check for low stock alerts
      const io = req.app.get('io');
      if (io && req.body.quantity !== undefined) {
        const { checkAndNotifyLowStock, notifyProductOutOfStock } = require('../socket/events');
        if (product.quantity === 0) {
          await notifyProductOutOfStock(io, product._id, product.vendorId);
        } else {
          await checkAndNotifyLowStock(io, product._id, product.vendorId);
        }
      }

      res.json({
        success: true,
        message: 'Product updated successfully',
        data: {
          product,
        },
      });
    } catch (error) {
      console.error('Update product error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   DELETE /api/products/:id
// @desc    Delete product (soft delete by setting isActive to false)
// @access  Private (Vendor only - own products)
router.delete('/:id', authenticate, authorize('vendor'), async (req, res) => {
  try {
    // Find product
    const product = await Product.findById(req.params.id).populate('vendorId', 'userId');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Check if user owns this product
    const vendor = await Vendor.findOne({ userId: req.userId });
    if (!vendor || product.vendorId._id.toString() !== vendor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this product',
      });
    }

    // Soft delete - set isActive to false
    product.isActive = false;
    await product.save();

    res.json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
});

// @route   GET /api/products/vendor/my-products
// @desc    Get vendor's own products
// @access  Private (Vendor only)
router.get(
  '/vendor/my-products',
  authenticate,
  authorize('vendor'),
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    query('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean'),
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
      const limit = parseInt(req.query.limit) || 12;
      const skip = (page - 1) * limit;

      // Build filter
      const filter = {
        vendorId: vendor._id,
      };

      if (req.query.isActive !== undefined) {
        filter.isActive = req.query.isActive === 'true';
      }

      // Get products
      const products = await Product.find(filter)
        .populate('category', 'name slug')
        .populate('subCategory', 'name slug')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      // Get total count
      const total = await Product.countDocuments(filter);

      res.json({
        success: true,
        data: {
          products,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      console.error('Get vendor products error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   POST /api/products/bulk-upload
// @desc    Bulk upload products from CSV/JSON
// @access  Private (Vendor only)
router.post(
  '/bulk-upload',
  authenticate,
  authorize('vendor'),
  [
    body('products')
      .isArray({ min: 1 })
      .withMessage('Products array is required and must not be empty'),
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

      if (vendor.status !== 'approved') {
        return res.status(403).json({
          success: false,
          message: 'Vendor account must be approved to upload products',
        });
      }

      const products = req.body.products;
      const results = {
        success: [],
        failed: [],
      };

      // Process each product
      for (let i = 0; i < products.length; i++) {
        const productData = products[i];
        try {
          // Validate required fields
          if (!productData.name || !productData.description || !productData.category || !productData.price) {
            results.failed.push({
              index: i,
              data: productData,
              error: 'Missing required fields: name, description, category, price',
            });
            continue;
          }

          // Verify category exists
          const category = await Category.findById(productData.category);
          if (!category || !category.isActive) {
            results.failed.push({
              index: i,
              data: productData,
              error: 'Invalid or inactive category',
            });
            continue;
          }

          // Create product
          const newProduct = await Product.create({
            vendorId: vendor._id,
            name: productData.name,
            description: productData.description,
            category: productData.category,
            subCategory: productData.subCategory || null,
            price: productData.price,
            compareAtPrice: productData.compareAtPrice || null,
            cost: productData.cost || 0,
            sku: productData.sku?.toUpperCase(),
            barcode: productData.barcode,
            quantity: productData.quantity || 0,
            weight: productData.weight || 0,
            dimensions: productData.dimensions || {
              length: 0,
              width: 0,
              height: 0,
              unit: 'cm',
            },
            images: productData.images || [],
            variants: productData.variants || [],
            tags: productData.tags?.map((tag) => tag.toLowerCase().trim()) || [],
            isActive: productData.isActive !== undefined ? productData.isActive : true,
            isFeatured: productData.isFeatured || false,
            metadata: productData.metadata || {},
          });

          results.success.push({
            index: i,
            productId: newProduct._id,
            name: newProduct.name,
          });
        } catch (error) {
          results.failed.push({
            index: i,
            data: productData,
            error: error.message,
          });
        }
      }

      res.json({
        success: true,
        message: `Bulk upload completed. ${results.success.length} succeeded, ${results.failed.length} failed.`,
        data: results,
      });
    } catch (error) {
      console.error('Bulk upload error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error during bulk upload',
        error: error.message,
      });
    }
  }
);

// @route   PUT /api/products/bulk-update
// @desc    Bulk update products
// @access  Private (Vendor only)
router.put(
  '/bulk-update',
  authenticate,
  authorize('vendor'),
  [
    body('updates')
      .isArray({ min: 1 })
      .withMessage('Updates array is required and must not be empty'),
    body('updates.*.productId')
      .notEmpty()
      .withMessage('Product ID is required for each update')
      .isMongoId()
      .withMessage('Invalid product ID'),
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

      const updates = req.body.updates;
      const results = {
        success: [],
        failed: [],
      };

      // Process each update
      for (let i = 0; i < updates.length; i++) {
        const updateData = updates[i];
        try {
          // Find product
          const product = await Product.findById(updateData.productId);

          if (!product) {
            results.failed.push({
              index: i,
              productId: updateData.productId,
              error: 'Product not found',
            });
            continue;
          }

          // Check ownership
          if (product.vendorId.toString() !== vendor._id.toString()) {
            results.failed.push({
              index: i,
              productId: updateData.productId,
              error: 'You do not have permission to update this product',
            });
            continue;
          }

          // Update allowed fields
          const allowedFields = [
            'name',
            'description',
            'category',
            'subCategory',
            'price',
            'compareAtPrice',
            'cost',
            'sku',
            'barcode',
            'quantity',
            'weight',
            'dimensions',
            'images',
            'variants',
            'tags',
            'isActive',
            'isFeatured',
            'metadata',
          ];

          allowedFields.forEach((field) => {
            if (updateData[field] !== undefined) {
              if (field === 'tags') {
                product[field] = updateData[field].map((tag) => tag.toLowerCase().trim());
              } else if (field === 'sku') {
                product[field] = updateData[field]?.toUpperCase();
              } else {
                product[field] = updateData[field];
              }
            }
          });

          await product.save();

          results.success.push({
            index: i,
            productId: product._id,
            name: product.name,
          });
        } catch (error) {
          results.failed.push({
            index: i,
            productId: updateData.productId,
            error: error.message,
          });
        }
      }

      res.json({
        success: true,
        message: `Bulk update completed. ${results.success.length} succeeded, ${results.failed.length} failed.`,
        data: results,
      });
    } catch (error) {
      console.error('Bulk update error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error during bulk update',
        error: error.message,
      });
    }
  }
);

module.exports = router;

