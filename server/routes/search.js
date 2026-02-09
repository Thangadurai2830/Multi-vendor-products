const express = require('express');
const router = express.Router();
const { Product, Category, Vendor } = require('../models');
const SearchAnalytics = require('../models/SearchAnalytics');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { cache } = require('../middleware/cache');

// @route   GET /api/search
// @desc    Full-text search across products, categories, and vendors
// @access  Public
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { q, type, limit = 20, page = 1 } = req.query;

    if (!q || q.trim().length === 0) {
      return res.json({
        success: true,
        data: {
          products: [],
          categories: [],
          vendors: [],
          total: 0,
        },
      });
    }

    const searchQuery = q.trim();
    const skip = (page - 1) * limit;

    // Build search conditions
    const productSearch = {
      $or: [
        { name: { $regex: searchQuery, $options: 'i' } },
        { description: { $regex: searchQuery, $options: 'i' } },
        { tags: { $in: [new RegExp(searchQuery, 'i')] } },
        { sku: { $regex: searchQuery, $options: 'i' } },
      ],
      isActive: true,
    };

    const categorySearch = {
      $or: [
        { name: { $regex: searchQuery, $options: 'i' } },
        { description: { $regex: searchQuery, $options: 'i' } },
      ],
      isActive: true,
    };

    const vendorSearch = {
      $or: [
        { businessName: { $regex: searchQuery, $options: 'i' } },
        { businessDescription: { $regex: searchQuery, $options: 'i' } },
      ],
      status: 'approved',
    };

    // Execute searches based on type
    const results = {
      products: [],
      categories: [],
      vendors: [],
      total: 0,
    };

    if (!type || type === 'all' || type === 'products') {
      const products = await Product.find(productSearch)
        .populate('vendorId', 'businessName businessEmail')
        .populate('category', 'name')
        .select('name description price images rating quantity isActive isFeatured')
        .limit(parseInt(limit))
        .skip(skip)
        .sort({ isFeatured: -1, createdAt: -1 })
        .lean();

      results.products = products;
    }

    if (!type || type === 'all' || type === 'categories') {
      const categories = await Category.find(categorySearch)
        .select('name description image')
        .limit(5)
        .lean();

      results.categories = categories;
    }

    if (!type || type === 'all' || type === 'vendors') {
      const vendors = await Vendor.find(vendorSearch)
        .populate('userId', 'name email')
        .select('businessName businessDescription logo banner rating')
        .limit(5)
        .lean();

      results.vendors = vendors;
    }

    // Calculate total
    results.total =
      results.products.length + results.categories.length + results.vendors.length;

    res.json({
      success: true,
      data: results,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: results.total,
      },
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      success: false,
      message: 'Search failed',
      error: error.message,
    });
  }
});

// @route   GET /api/search/autocomplete
// @desc    Get autocomplete suggestions
// @access  Public
router.get('/autocomplete', optionalAuth, async (req, res) => {
  try {
    const { q, limit = 10 } = req.query;

    if (!q || q.trim().length < 2) {
      return res.json({
        success: true,
        data: {
          suggestions: [],
        },
      });
    }

    const searchQuery = q.trim();
    const suggestions = [];

    // Product name suggestions
    const products = await Product.find({
      name: { $regex: searchQuery, $options: 'i' },
      isActive: true,
    })
      .select('name images price')
      .limit(parseInt(limit))
      .lean();

    products.forEach((product) => {
      suggestions.push({
        type: 'product',
        text: product.name,
        value: product.name,
        data: {
          id: product._id,
          name: product.name,
          image: product.images?.[0],
          price: product.price,
        },
      });
    });

    // Category suggestions
    const categories = await Category.find({
      name: { $regex: searchQuery, $options: 'i' },
      isActive: true,
    })
      .select('name image')
      .limit(3)
      .lean();

    categories.forEach((category) => {
      suggestions.push({
        type: 'category',
        text: category.name,
        value: category.name,
        data: {
          id: category._id,
          name: category.name,
          image: category.image,
        },
      });
    });

    // Vendor suggestions
    const vendors = await Vendor.find({
      businessName: { $regex: searchQuery, $options: 'i' },
      status: 'approved',
    })
      .select('businessName logo')
      .limit(3)
      .lean();

    vendors.forEach((vendor) => {
      suggestions.push({
        type: 'vendor',
        text: vendor.businessName,
        value: vendor.businessName,
        data: {
          id: vendor._id,
          name: vendor.businessName,
          image: vendor.logo,
        },
      });
    });

    res.json({
      success: true,
      data: {
        suggestions: suggestions.slice(0, parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Autocomplete error:', error);
    res.status(500).json({
      success: false,
      message: 'Autocomplete failed',
      error: error.message,
    });
  }
});

// @route   GET /api/search/popular
// @desc    Get popular search terms
// @access  Public
router.get('/popular', cache(1800), // Cache for 30 minutes
async (req, res) => {
  try {
    // Try to get from analytics first
    let popularSearches = [];
    try {
      const analytics = await SearchAnalytics.getPopularSearches(10);
      popularSearches = analytics.map((item) => item.query);
    } catch (error) {
      console.error('Failed to get analytics:', error);
    }

    // Fallback to product/category names if no analytics
    if (popularSearches.length === 0) {
      const popularProducts = await Product.find({ isActive: true })
        .select('name')
        .sort({ rating: -1, createdAt: -1 })
        .limit(10)
        .lean();

      const popularCategories = await Category.find({ isActive: true })
        .select('name')
        .sort({ order: 1 })
        .limit(10)
        .lean();

      popularSearches = [
        ...popularProducts.map((p) => p.name),
        ...popularCategories.map((c) => c.name),
      ].slice(0, 10);
    }

    res.json({
      success: true,
      data: {
        searches: popularSearches,
      },
    });
  } catch (error) {
    console.error('Popular searches error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch popular searches',
      error: error.message,
    });
  }
});

// @route   POST /api/search/analytics
// @desc    Track search query (for analytics)
// @access  Private (optional)
router.post('/analytics', optionalAuth, async (req, res) => {
  try {
    const { query, resultsCount, filters, searchType } = req.body;

    // Save search analytics
    await SearchAnalytics.create({
      query: query.trim(),
      userId: req.user?._id || null,
      resultsCount: resultsCount || 0,
      filters: filters || {},
      searchType: searchType || 'all',
      sessionId: req.sessionID || null,
      userAgent: req.get('user-agent'),
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'Search tracked',
    });
  } catch (error) {
    console.error('Search analytics error:', error);
    // Don't fail the request if analytics fails
    res.json({
      success: true,
      message: 'Search tracked (analytics may have failed)',
    });
  }
});

module.exports = router;

