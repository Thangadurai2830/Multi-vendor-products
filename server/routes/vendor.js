const express = require('express');
const router = express.Router();
const { body, validationResult, query } = require('express-validator');
const { Vendor, User, Product, Order } = require('../models');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');

// @route   POST /api/vendors/apply
// @desc    Apply to become a vendor
// @access  Private (Authenticated users with vendor role)
router.post(
  '/apply',
  authenticate,
  [
    body('businessName')
      .trim()
      .notEmpty()
      .withMessage('Business name is required')
      .isLength({ min: 2, max: 200 })
      .withMessage('Business name must be between 2 and 200 characters'),
    body('businessDescription')
      .optional()
      .trim()
      .isLength({ max: 2000 })
      .withMessage('Description cannot exceed 2000 characters'),
    body('businessEmail')
      .isEmail()
      .withMessage('Please provide a valid business email')
      .normalizeEmail(),
    body('phone')
      .trim()
      .notEmpty()
      .withMessage('Phone number is required'),
    body('address')
      .trim()
      .notEmpty()
      .withMessage('Address is required'),
    body('city')
      .trim()
      .notEmpty()
      .withMessage('City is required'),
    body('state')
      .trim()
      .notEmpty()
      .withMessage('State is required'),
    body('country')
      .trim()
      .notEmpty()
      .withMessage('Country is required'),
    body('postalCode')
      .trim()
      .notEmpty()
      .withMessage('Postal code is required'),
    body('taxId')
      .optional()
      .trim(),
    body('businessRegistrationNumber')
      .optional()
      .trim(),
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

      // Check if user role is vendor
      if (req.user.role !== 'vendor') {
        return res.status(403).json({
          success: false,
          message: 'Only users with vendor role can apply to become a vendor',
        });
      }

      // Check if vendor profile already exists
      const existingVendor = await Vendor.findOne({ userId: req.userId });
      if (existingVendor) {
        return res.status(400).json({
          success: false,
          message: 'Vendor profile already exists for this user',
          data: {
            vendor: existingVendor,
          },
        });
      }

      // Create vendor profile
      const vendorData = {
        userId: req.userId,
        businessName: req.body.businessName,
        businessDescription: req.body.businessDescription,
        businessEmail: req.body.businessEmail,
        phone: req.body.phone,
        address: req.body.address,
        city: req.body.city,
        state: req.body.state,
        country: req.body.country,
        postalCode: req.body.postalCode,
        taxId: req.body.taxId,
        businessRegistrationNumber: req.body.businessRegistrationNumber,
        logo: req.body.logo,
        banner: req.body.banner,
        status: 'pending',
      };

      const vendor = await Vendor.create(vendorData);

      // Populate user details
      await vendor.populate('userId', 'name email');

      res.status(201).json({
        success: true,
        message: 'Vendor application submitted successfully. Waiting for admin approval.',
        data: {
          vendor,
        },
      });
    } catch (error) {
      console.error('Vendor application error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error during vendor application',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/vendors
// @desc    Get all vendors (with filtering and pagination)
// @access  Private (Admin only)
router.get(
  '/',
  authenticate,
  authorize('admin'),
  [
    query('status')
      .optional()
      .isIn(['pending', 'approved', 'suspended'])
      .withMessage('Invalid status'),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    query('search')
      .optional()
      .trim(),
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
      const filter = {};
      if (req.query.status) {
        filter.status = req.query.status;
      }
      if (req.query.search) {
        filter.$or = [
          { businessName: { $regex: req.query.search, $options: 'i' } },
          { businessEmail: { $regex: req.query.search, $options: 'i' } },
        ];
      }

      // Get vendors with pagination
      const vendors = await Vendor.find(filter)
        .populate('userId', 'name email profileImage isVerified')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      // Get total count
      const total = await Vendor.countDocuments(filter);

      res.json({
        success: true,
        data: {
          vendors,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      console.error('Get vendors error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/vendors/dashboard/stats
// @desc    Get vendor dashboard statistics (totalProducts, totalOrders, revenue, pendingOrders)
// @access  Private (Vendor only)
router.get(
  '/dashboard/stats',
  authenticate,
  authorize('vendor'),
  async (req, res) => {
    try {
      const vendor = await Vendor.findOne({ userId: req.userId });

      if (!vendor) {
        return res.status(404).json({
          success: false,
          message: 'Vendor profile not found',
        });
      }

      const totalProducts = await Product.countDocuments({
        vendorId: vendor._id,
        isActive: true,
      });

      const totalOrders = await Order.countDocuments({
        vendorId: vendor._id,
      });

      const pendingOrders = await Order.countDocuments({
        vendorId: vendor._id,
        status: { $in: ['pending', 'confirmed', 'processing'] },
      });

      const revenueResult = await Order.aggregate([
        {
          $match: {
            vendorId: vendor._id,
            status: 'delivered',
            paymentStatus: 'paid',
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$total' },
          },
        },
      ]);

      const revenue = revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentOrders = await Order.countDocuments({
        vendorId: vendor._id,
        createdAt: { $gte: thirtyDaysAgo },
      });

      const lowStockProducts = await Product.countDocuments({
        vendorId: vendor._id,
        isActive: true,
        quantity: { $lt: 10 },
      });

      res.json({
        success: true,
        data: {
          stats: {
            totalProducts,
            totalOrders,
            revenue: parseFloat(Number(revenue).toFixed(2)),
            pendingOrders,
            recentOrders,
            lowStockProducts,
            vendorRating: vendor.rating,
            totalSales: vendor.totalSales,
          },
        },
      });
    } catch (error) {
      console.error('Get vendor stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/vendors/profile
// @desc    Get current vendor's profile (by auth token)
// @access  Private (Vendor only)
router.get(
  '/profile',
  authenticate,
  authorize('vendor'),
  async (req, res) => {
    try {
      const vendor = await Vendor.findOne({ userId: req.userId }).populate(
        'userId',
        'name email profileImage'
      );

      if (!vendor) {
        return res.status(404).json({
          success: false,
          message: 'Vendor profile not found. Please apply to become a vendor first.',
        });
      }

      res.json({
        success: true,
        data: { vendor },
      });
    } catch (error) {
      console.error('Get vendor profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   GET /api/vendors/:id
// @desc    Get vendor by ID
// @access  Public (or Private based on requirements)
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id).populate(
      'userId',
      'name email profileImage'
    );

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: 'Vendor not found',
      });
    }

    // Only show approved vendors to public, or if user is admin/vendor themselves
    const isAuthorized =
      req.user?.role === 'admin' ||
      (req.user?.role === 'vendor' && vendor.userId._id.toString() === req.userId?.toString());

    if (vendor.status !== 'approved' && !isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Vendor profile is not available',
      });
    }

    res.json({
      success: true,
      data: {
        vendor,
      },
    });
  } catch (error) {
    console.error('Get vendor error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
});

// @route   PUT /api/vendors/:id/approve
// @desc    Approve vendor
// @access  Private (Admin only)
router.put(
  '/:id/approve',
  authenticate,
  authorize('admin'),
  async (req, res) => {
    try {
      const vendor = await Vendor.findById(req.params.id);

      if (!vendor) {
        return res.status(404).json({
          success: false,
          message: 'Vendor not found',
        });
      }

      if (vendor.status === 'approved') {
        return res.status(400).json({
          success: false,
          message: 'Vendor is already approved',
        });
      }

      vendor.status = 'approved';
      await vendor.save();

      await vendor.populate('userId', 'name email');

      res.json({
        success: true,
        message: 'Vendor approved successfully',
        data: {
          vendor,
        },
      });
    } catch (error) {
      console.error('Approve vendor error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   PUT /api/vendors/:id/suspend
// @desc    Suspend vendor
// @access  Private (Admin only)
router.put(
  '/:id/suspend',
  authenticate,
  authorize('admin'),
  async (req, res) => {
    try {
      const vendor = await Vendor.findById(req.params.id);

      if (!vendor) {
        return res.status(404).json({
          success: false,
          message: 'Vendor not found',
        });
      }

      if (vendor.status === 'suspended') {
        return res.status(400).json({
          success: false,
          message: 'Vendor is already suspended',
        });
      }

      vendor.status = 'suspended';
      await vendor.save();

      await vendor.populate('userId', 'name email');

      res.json({
        success: true,
        message: 'Vendor suspended successfully',
        data: {
          vendor,
        },
      });
    } catch (error) {
      console.error('Suspend vendor error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

// @route   PUT /api/vendors/profile
// @desc    Update vendor's own profile
// @access  Private (Vendor only)
router.put(
  '/profile',
  authenticate,
  authorize('vendor'),
  [
    body('businessName')
      .optional()
      .trim()
      .isLength({ min: 2, max: 200 })
      .withMessage('Business name must be between 2 and 200 characters'),
    body('businessDescription')
      .optional()
      .trim()
      .isLength({ max: 2000 })
      .withMessage('Description cannot exceed 2000 characters'),
    body('businessEmail')
      .optional()
      .isEmail()
      .withMessage('Please provide a valid business email')
      .normalizeEmail(),
    body('phone')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Phone number cannot be empty'),
    body('address')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Address cannot be empty'),
    body('city')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('City cannot be empty'),
    body('state')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('State cannot be empty'),
    body('country')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Country cannot be empty'),
    body('postalCode')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Postal code cannot be empty'),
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
          message: 'Vendor profile not found. Please apply to become a vendor first.',
        });
      }

      // Update allowed fields
      const allowedFields = [
        'businessName',
        'businessDescription',
        'businessEmail',
        'phone',
        'address',
        'city',
        'state',
        'country',
        'postalCode',
        'taxId',
        'businessRegistrationNumber',
        'logo',
        'banner',
      ];

      allowedFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          vendor[field] = req.body[field];
        }
      });

      // If status was pending and vendor updates, keep it pending (admin needs to re-approve)
      if (vendor.status === 'approved' && Object.keys(req.body).length > 0) {
        // Optionally, you can set status back to pending if critical fields change
        // vendor.status = 'pending';
      }

      await vendor.save();
      await vendor.populate('userId', 'name email profileImage');

      res.json({
        success: true,
        message: 'Vendor profile updated successfully',
        data: {
          vendor,
        },
      });
    } catch (error) {
      console.error('Update vendor profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  }
);

module.exports = router;

