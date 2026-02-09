const express = require('express');
const router = express.Router();
const { body, validationResult, query } = require('express-validator');
const { Review, Product, Vendor, Order } = require('../models');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');

// Helper function to calculate and update product rating
const updateProductRating = async (productId) => {
  try {
    const ratingStats = await Review.aggregate([
      {
        $match: {
          productId: productId,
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

    const product = await Product.findById(productId);
    if (!product) return;

    if (ratingStats.length > 0) {
      const stats = ratingStats[0];
      // Store rating in product metadata or create a rating field
      // Since Product model doesn't have a rating field, we'll add it to metadata
      if (!product.metadata) {
        product.metadata = new Map();
      }
      product.metadata.set('averageRating', parseFloat(stats.averageRating.toFixed(2)));
      product.metadata.set('reviewCount', stats.reviewCount);
    } else {
      if (!product.metadata) {
        product.metadata = new Map();
      }
      product.metadata.set('averageRating', 0);
      product.metadata.set('reviewCount', 0);
    }

    await product.save();
  } catch (error) {
    console.error('Error updating product rating:', error);
  }
};

// Helper function to calculate and update vendor rating
const updateVendorRating = async (vendorId) => {
  try {
    // Get all products for this vendor
    const products = await Product.find({ vendorId: vendorId }).select('_id');

    if (products.length === 0) {
      const vendor = await Vendor.findById(vendorId);
      if (vendor) {
        vendor.rating = 0;
        await vendor.save();
      }
      return;
    }

    const productIds = products.map((p) => p._id);

    // Calculate average rating from all approved reviews of vendor's products
    const ratingStats = await Review.aggregate([
      {
        $match: {
          productId: { $in: productIds },
          isApproved: true,
        },
      },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]);

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return;

    if (ratingStats.length > 0 && ratingStats[0].reviewCount > 0) {
      const stats = ratingStats[0];
      vendor.rating = parseFloat(stats.averageRating.toFixed(2));
    } else {
      vendor.rating = 0;
    }

    await vendor.save();
  } catch (error) {
    console.error('Error updating vendor rating:', error);
  }
};

// Helper function to check if user has purchased the product
const checkVerifiedPurchase = async (userId, productId) => {
  try {
    const order = await Order.findOne({
      customerId: userId,
      status: 'delivered',
      'items.productId': productId,
    });

    return !!order;
  } catch (error) {
    console.error('Error checking verified purchase:', error);
    return false;
  }
};

// @route   POST /api/reviews
// @desc    Create a new review
// @access  Private (Authenticated users)
router.post(
  '/',
  authenticate,
  [
    body('productId')
      .notEmpty()
      .withMessage('Product ID is required')
      .isMongoId()
      .withMessage('Invalid product ID'),
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be between 1 and 5'),
    body('comment')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Comment cannot exceed 1000 characters'),
    body('images')
      .optional()
      .isArray()
      .withMessage('Images must be an array'),
    body('images.*')
      .optional()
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

      const { productId, rating, comment, images } = req.body;

      // Verify product exists
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found',
        });
      }

      // Check if user already reviewed this product
      const existingReview = await Review.findOne({
        productId: productId,
        userId: req.userId,
      });

      if (existingReview) {
        return res.status(400).json({
          success: false,
          message: 'You have already reviewed this product. You can update your existing review.',
        });
      }

      // Check if user has purchased the product (for verified purchase badge)
      const isVerifiedPurchase = await checkVerifiedPurchase(req.userId, productId);

      // Create review (pending approval by default)
      const review = await Review.create({
        productId: productId,
        userId: req.userId,
        rating,
        comment: comment || '',
        images: images || [],
        isVerifiedPurchase,
        isApproved: false, // Require admin approval
      });

      // Update product and vendor ratings (only if auto-approved, otherwise wait for approval)
      // For now, we'll update immediately. You can change this to only update when isApproved is true
      await updateProductRating(productId);
      await updateVendorRating(product.vendorId);

      await review.populate('userId', 'name email profileImage');
      await review.populate('productId', 'name images');

      // Emit Socket.io event for new review notification
      const io = req.app.get('io');
      if (io) {
        const { notifyVendorNewReview } = require('../socket/events');
        await notifyVendorNewReview(io, review, productId);
      }

      res.status(201).json({
        success: true,
        message: 'Review submitted successfully. It will be visible after approval.',
        data: {
          review,
        },
      });
    } catch (error) {
      console.error('Create review error:', error);
      
      // Handle duplicate key error
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: 'You have already reviewed this product',
        });
      }

      res.status(500).json({
        success: false,
        message: 'Server error during review creation',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/reviews/product/:productId
// @desc    Get reviews for a specific product
// @access  Public
router.get(
  '/product/:productId',
  optionalAuth,
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    query('rating')
      .optional()
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating filter must be between 1 and 5'),
    query('sortBy')
      .optional()
      .isIn(['date', 'rating', 'helpful'])
      .withMessage('Invalid sort field'),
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

      const { productId } = req.params;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;

      // Verify product exists
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found',
        });
      }

      // Build filter
      const filter = {
        productId: productId,
        isApproved: true, // Only show approved reviews
      };

      if (req.query.rating) {
        filter.rating = parseInt(req.query.rating);
      }

      // Build sort
      let sort = { createdAt: -1 }; // Default sort by date
      if (req.query.sortBy) {
        switch (req.query.sortBy) {
          case 'rating':
            sort = { rating: -1, createdAt: -1 };
            break;
          case 'helpful':
            sort = { helpfulCount: -1, createdAt: -1 };
            break;
          case 'date':
          default:
            sort = { createdAt: -1 };
        }
      }

      // Get reviews
      const reviews = await Review.find(filter)
        .populate('userId', 'name email profileImage')
        .sort(sort)
        .skip(skip)
        .limit(limit);

      // Get total count
      const total = await Review.countDocuments(filter);

      // Get rating statistics
      const ratingStats = await Review.aggregate([
        {
          $match: {
            productId: productId,
            isApproved: true,
          },
        },
        {
          $group: {
            _id: '$rating',
            count: { $sum: 1 },
          },
        },
        {
          $sort: { _id: -1 },
        },
      ]);

      const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      ratingStats.forEach((stat) => {
        ratingDistribution[stat._id] = stat.count;
      });

      // Calculate average rating
      const avgRatingResult = await Review.aggregate([
        {
          $match: {
            productId: productId,
            isApproved: true,
          },
        },
        {
          $group: {
            _id: null,
            averageRating: { $avg: '$rating' },
            totalReviews: { $sum: 1 },
          },
        },
      ]);

      const averageRating =
        avgRatingResult.length > 0 && avgRatingResult[0].totalReviews > 0
          ? parseFloat(avgRatingResult[0].averageRating.toFixed(2))
          : 0;
      const totalReviews = avgRatingResult.length > 0 ? avgRatingResult[0].totalReviews : 0;

      res.json({
        success: true,
        data: {
          reviews,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
          statistics: {
            averageRating,
            totalReviews,
            ratingDistribution,
          },
        },
      });
    } catch (error) {
      console.error('Get product reviews error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/reviews/vendor/:vendorId
// @desc    Get reviews for all products of a vendor
// @access  Public
router.get(
  '/vendor/:vendorId',
  optionalAuth,
  [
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

      const { vendorId } = req.params;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;

      // Verify vendor exists
      const vendor = await Vendor.findById(vendorId);
      if (!vendor) {
        return res.status(404).json({
          success: false,
          message: 'Vendor not found',
        });
      }

      // Get all products for this vendor
      const products = await Product.find({ vendorId: vendorId }).select('_id');
      const productIds = products.map((p) => p._id);

      if (productIds.length === 0) {
        return res.json({
          success: true,
          data: {
            reviews: [],
            pagination: {
              page,
              limit,
              total: 0,
              pages: 0,
            },
            statistics: {
              averageRating: 0,
              totalReviews: 0,
            },
          },
        });
      }

      // Build filter
      const filter = {
        productId: { $in: productIds },
        isApproved: true,
      };

      // Get reviews
      const reviews = await Review.find(filter)
        .populate('userId', 'name email profileImage')
        .populate('productId', 'name images')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      // Get total count
      const total = await Review.countDocuments(filter);

      // Calculate average rating
      const avgRatingResult = await Review.aggregate([
        {
          $match: {
            productId: { $in: productIds },
            isApproved: true,
          },
        },
        {
          $group: {
            _id: null,
            averageRating: { $avg: '$rating' },
            totalReviews: { $sum: 1 },
          },
        },
      ]);

      const averageRating =
        avgRatingResult.length > 0 && avgRatingResult[0].totalReviews > 0
          ? parseFloat(avgRatingResult[0].averageRating.toFixed(2))
          : 0;
      const totalReviews = avgRatingResult.length > 0 ? avgRatingResult[0].totalReviews : 0;

      res.json({
        success: true,
        data: {
          reviews,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
          statistics: {
            averageRating,
            totalReviews,
            vendorRating: vendor.rating,
          },
        },
      });
    } catch (error) {
      console.error('Get vendor reviews error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   PUT /api/reviews/:id
// @desc    Update review
// @access  Private (Review owner only)
router.put(
  '/:id',
  authenticate,
  [
    body('rating')
      .optional()
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be between 1 and 5'),
    body('comment')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Comment cannot exceed 1000 characters'),
    body('images')
      .optional()
      .isArray()
      .withMessage('Images must be an array'),
    body('images.*')
      .optional()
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

      // Find review
      const review = await Review.findById(req.params.id);
      if (!review) {
        return res.status(404).json({
          success: false,
          message: 'Review not found',
        });
      }

      // Check ownership
      if (review.userId.toString() !== req.userId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to update this review',
        });
      }

      const oldRating = review.rating;
      const oldProductId = review.productId;

      // Update allowed fields
      if (req.body.rating !== undefined) {
        review.rating = req.body.rating;
      }
      if (req.body.comment !== undefined) {
        review.comment = req.body.comment;
      }
      if (req.body.images !== undefined) {
        review.images = req.body.images;
      }

      // Reset approval status if rating or comment changed (for moderation)
      if (req.body.rating !== undefined || req.body.comment !== undefined) {
        review.isApproved = false;
      }

      await review.save();

      // Update product and vendor ratings
      await updateProductRating(review.productId);
      
      // Get product to find vendor
      const product = await Product.findById(review.productId);
      if (product) {
        await updateVendorRating(product.vendorId);
      }

      await review.populate('userId', 'name email profileImage');
      await review.populate('productId', 'name images');

      res.json({
        success: true,
        message: 'Review updated successfully. It will be visible after re-approval.',
        data: {
          review,
        },
      });
    } catch (error) {
      console.error('Update review error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   DELETE /api/reviews/:id
// @desc    Delete review
// @access  Private (Review owner or Admin)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    // Find review
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    // Check ownership or admin
    const isOwner = review.userId.toString() === req.userId.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this review',
      });
    }

    const productId = review.productId;

    // Get product to find vendor before deleting review
    const product = await Product.findById(productId);
    const vendorId = product ? product.vendorId : null;

    // Delete review
    await Review.findByIdAndDelete(req.params.id);

    // Update product and vendor ratings
    await updateProductRating(productId);
    if (vendorId) {
      await updateVendorRating(vendorId);
    }

    res.json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
});

module.exports = router;

