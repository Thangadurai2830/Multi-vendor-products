const express = require('express');
const router = express.Router();
const Analytics = require('../models/Analytics');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');

// @route   POST /api/analytics/track
// @desc    Track custom analytics event
// @access  Private (optional)
router.post('/track', optionalAuth, async (req, res) => {
  try {
    const { event, params, timestamp, userId, sessionId } = req.body;

    if (!event) {
      return res.status(400).json({
        success: false,
        message: 'Event name is required',
      });
    }

    // Extract relevant IDs from params
    const productId = params?.productId || params?.items?.[0]?.item_id;
    const vendorId = params?.vendorId || params?.vendorId;
    const orderId = params?.orderId || params?.transaction_id;
    const value = params?.value || params?.orderValue || 0;

    // Create analytics record
    const analytics = await Analytics.create({
      event,
      userId: req.user?._id || userId || null,
      sessionId: sessionId || req.sessionID || null,
      params: params || {},
      productId: productId || null,
      vendorId: vendorId || null,
      orderId: orderId || null,
      value: value || 0,
      currency: params?.currency || 'USD',
      userAgent: req.get('user-agent'),
      ipAddress: req.ip,
      referrer: req.get('referer'),
      url: req.get('referer') || req.headers.origin,
    });

    res.json({
      success: true,
      data: analytics,
    });
  } catch (error) {
    console.error('Analytics tracking error:', error);
    // Don't fail the request if analytics fails
    res.json({
      success: true,
      message: 'Event tracked (may have failed)',
    });
  }
});

// @route   GET /api/analytics/vendor/dashboard
// @desc    Get vendor analytics dashboard data
// @access  Private (Vendor only)
router.get('/vendor/dashboard', authenticate, authorize('vendor'), async (req, res) => {
  try {
    const { Vendor } = require('../models');
    const vendor = await Vendor.findOne({ userId: req.userId });

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: 'Vendor profile not found',
      });
    }

    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    // Product views
    const productViews = await Analytics.countDocuments({
      event: 'product_view',
      vendorId: vendor._id,
      createdAt: { $gte: start, $lte: end },
    });

    // Add to cart events
    const addToCartEvents = await Analytics.countDocuments({
      event: 'add_to_cart',
      vendorId: vendor._id,
      createdAt: { $gte: start, $lte: end },
    });

    // Purchase events
    const purchaseEvents = await Analytics.aggregate([
      {
        $match: {
          event: 'purchase',
          vendorId: vendor._id,
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalRevenue: { $sum: '$value' },
        },
      },
    ]);

    const purchases = purchaseEvents[0] || { count: 0, totalRevenue: 0 };

    // Product performance (top viewed products)
    const topProducts = await Analytics.aggregate([
      {
        $match: {
          event: 'product_view',
          vendorId: vendor._id,
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: '$productId',
          views: { $sum: 1 },
        },
      },
      {
        $sort: { views: -1 },
      },
      {
        $limit: 10,
      },
    ]);

    // Daily stats for chart
    const dailyStats = await Analytics.aggregate([
      {
        $match: {
          vendorId: vendor._id,
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          views: {
            $sum: { $cond: [{ $eq: ['$event', 'product_view'] }, 1, 0] },
          },
          addToCart: {
            $sum: { $cond: [{ $eq: ['$event', 'add_to_cart'] }, 1, 0] },
          },
          purchases: {
            $sum: { $cond: [{ $eq: ['$event', 'purchase'] }, 1, 0] },
          },
          revenue: {
            $sum: { $cond: [{ $eq: ['$event', 'purchase'] }, '$value', 0] },
          },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    // Conversion rates
    const conversionRate = productViews > 0
      ? ((purchases.count / productViews) * 100).toFixed(2)
      : 0;

    const cartConversionRate = addToCartEvents > 0
      ? ((purchases.count / addToCartEvents) * 100).toFixed(2)
      : 0;

    // Get previous period for comparison
    const previousStart = new Date(start);
    const previousEnd = new Date(start);
    const periodDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    previousStart.setDate(previousStart.getDate() - periodDays);
    previousEnd.setTime(start.getTime());

    // Previous period stats
    const previousProductViews = await Analytics.countDocuments({
      event: 'product_view',
      vendorId: vendor._id,
      createdAt: { $gte: previousStart, $lte: previousEnd },
    });

    const previousPurchases = await Analytics.aggregate([
      {
        $match: {
          event: 'purchase',
          vendorId: vendor._id,
          createdAt: { $gte: previousStart, $lte: previousEnd },
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalRevenue: { $sum: '$value' },
        },
      },
    ]);

    const previousPurchaseData = previousPurchases[0] || { count: 0, totalRevenue: 0 };

    // Calculate growth percentages
    const viewsGrowth = previousProductViews > 0
      ? (((productViews - previousProductViews) / previousProductViews) * 100).toFixed(2)
      : productViews > 0 ? 100 : 0;

    const revenueGrowth = previousPurchaseData.totalRevenue > 0
      ? (((purchases.totalRevenue - previousPurchaseData.totalRevenue) / previousPurchaseData.totalRevenue) * 100).toFixed(2)
      : purchases.totalRevenue > 0 ? 100 : 0;

    const ordersGrowth = previousPurchaseData.count > 0
      ? (((purchases.count - previousPurchaseData.count) / previousPurchaseData.count) * 100).toFixed(2)
      : purchases.count > 0 ? 100 : 0;

    // Top performing products with more details
    const topProductsDetailed = await Analytics.aggregate([
      {
        $match: {
          event: 'product_view',
          vendorId: vendor._id,
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: '$productId',
          views: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product',
        },
      },
      {
        $unwind: { path: '$product', preserveNullAndEmptyArrays: true },
      },
      {
        $lookup: {
          from: 'analytics',
          let: { productId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$event', 'add_to_cart'] },
                    { $eq: ['$productId', '$$productId'] },
                    { $gte: ['$createdAt', start] },
                    { $lte: ['$createdAt', end] },
                  ],
                },
              },
            },
            {
              $count: 'count',
            },
          ],
          as: 'cartAdds',
        },
      },
      {
        $sort: { views: -1 },
      },
      {
        $limit: 10,
      },
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          productViews,
          addToCartEvents,
          purchases: purchases.count,
          revenue: purchases.totalRevenue,
          conversionRate: parseFloat(conversionRate),
          cartConversionRate: parseFloat(cartConversionRate),
          averageOrderValue: purchases.count > 0 ? (purchases.totalRevenue / purchases.count).toFixed(2) : 0,
          viewsGrowth: parseFloat(viewsGrowth),
          revenueGrowth: parseFloat(revenueGrowth),
          ordersGrowth: parseFloat(ordersGrowth),
        },
        topProducts: topProductsDetailed.map(p => ({
          _id: p._id,
          views: p.views,
          productName: p.product?.name || 'Unknown Product',
          addToCart: p.cartAdds?.[0]?.count || 0,
        })),
        dailyStats,
        period: {
          start: start.toISOString(),
          end: end.toISOString(),
        },
      },
    });
  } catch (error) {
    console.error('Analytics dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics data',
      error: error.message,
    });
  }
});

// @route   GET /api/analytics/product/:productId
// @desc    Get product analytics
// @access  Private (Vendor/Admin)
router.get('/product/:productId', authenticate, async (req, res) => {
  try {
    const { productId } = req.params;
    const { Product } = require('../models');

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Check if user has access (vendor owns product or is admin)
    if (req.userRole !== 'admin') {
      const { Vendor } = require('../models');
      const vendor = await Vendor.findOne({ userId: req.userId });
      if (!vendor || vendor._id.toString() !== product.vendorId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied',
        });
      }
    }

    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    // Product views
    const views = await Analytics.countDocuments({
      event: 'product_view',
      productId: product._id,
      createdAt: { $gte: start, $lte: end },
    });

    // Add to cart
    const addToCart = await Analytics.countDocuments({
      event: 'add_to_cart',
      productId: product._id,
      createdAt: { $gte: start, $lte: end },
    });

    // Purchases
    const purchases = await Analytics.aggregate([
      {
        $match: {
          event: 'purchase',
          'params.items.item_id': product._id.toString(),
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalQuantity: {
            $sum: {
              $arrayElemAt: [
                {
                  $map: {
                    input: { $objectToArray: '$params.items' },
                    as: 'item',
                    in: '$$item.quantity',
                  },
                },
                0,
              ],
            },
          },
        },
      },
    ]);

    const purchaseData = purchases[0] || { count: 0, totalQuantity: 0 };

    res.json({
      success: true,
      data: {
        productId: product._id,
        productName: product.name,
        views,
        addToCart,
        purchases: purchaseData.count,
        quantitySold: purchaseData.totalQuantity,
        conversionRate: views > 0 ? ((purchaseData.count / views) * 100).toFixed(2) : 0,
        period: {
          start: start.toISOString(),
          end: end.toISOString(),
        },
      },
    });
  } catch (error) {
    console.error('Product analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch product analytics',
      error: error.message,
    });
  }
});

// @route   GET /api/analytics/vendor/performance
// @desc    Get vendor performance metrics
// @access  Private (Vendor only)
router.get('/vendor/performance', authenticate, authorize('vendor'), async (req, res) => {
  try {
    const { Vendor, Order } = require('../models');
    const vendor = await Vendor.findOne({ userId: req.userId });

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: 'Vendor profile not found',
      });
    }

    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    // Get all orders for the vendor
    const orders = await Order.find({
      vendorId: vendor._id,
      createdAt: { $gte: start, $lte: end },
    }).populate('customerId', 'name email');

    // Calculate performance metrics
    const totalOrders = orders.length;
    const completedOrders = orders.filter(o => o.status === 'delivered').length;
    const cancelledOrders = orders.filter(o => o.status === 'cancelled').length;
    const pendingOrders = orders.filter(o => ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)).length;

    const totalRevenue = orders
      .filter(o => o.status !== 'cancelled' && o.status !== 'refunded')
      .reduce((sum, o) => sum + o.total, 0);

    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const completionRate = totalOrders > 0 ? ((completedOrders / totalOrders) * 100).toFixed(2) : 0;
    const cancellationRate = totalOrders > 0 ? ((cancelledOrders / totalOrders) * 100).toFixed(2) : 0;

    // Average delivery time (if tracking is available)
    const deliveredOrders = orders.filter(o => o.status === 'delivered' && o.updatedAt);
    const avgDeliveryTime = deliveredOrders.length > 0
      ? deliveredOrders.reduce((sum, o) => {
          const deliveryTime = (o.updatedAt - o.createdAt) / (1000 * 60 * 60 * 24); // days
          return sum + deliveryTime;
        }, 0) / deliveredOrders.length
      : 0;

    // Customer metrics
    const uniqueCustomers = new Set(orders.map(o => o.customerId?._id?.toString()).filter(Boolean)).size;
    const repeatCustomerRate = uniqueCustomers > 0
      ? ((totalOrders - uniqueCustomers) / totalOrders * 100).toFixed(2)
      : 0;

    // Product performance
    const productPerformance = await Analytics.aggregate([
      {
        $match: {
          vendorId: vendor._id,
          event: { $in: ['product_view', 'add_to_cart', 'purchase'] },
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: '$productId',
          views: { $sum: { $cond: [{ $eq: ['$event', 'product_view'] }, 1, 0] } },
          addToCart: { $sum: { $cond: [{ $eq: ['$event', 'add_to_cart'] }, 1, 0] } },
          purchases: { $sum: { $cond: [{ $eq: ['$event', 'purchase'] }, 1, 0] } },
        },
      },
      {
        $sort: { views: -1 },
      },
      {
        $limit: 20,
      },
    ]);

    res.json({
      success: true,
      data: {
        orderMetrics: {
          totalOrders,
          completedOrders,
          cancelledOrders,
          pendingOrders,
          completionRate: parseFloat(completionRate),
          cancellationRate: parseFloat(cancellationRate),
          averageOrderValue: parseFloat(averageOrderValue.toFixed(2)),
          averageDeliveryTime: parseFloat(avgDeliveryTime.toFixed(2)),
        },
        revenueMetrics: {
          totalRevenue,
          averageOrderValue: parseFloat(averageOrderValue.toFixed(2)),
        },
        customerMetrics: {
          uniqueCustomers,
          repeatCustomerRate: parseFloat(repeatCustomerRate),
          averageOrdersPerCustomer: uniqueCustomers > 0 ? (totalOrders / uniqueCustomers).toFixed(2) : 0,
        },
        productPerformance,
        period: {
          start: start.toISOString(),
          end: end.toISOString(),
        },
      },
    });
  } catch (error) {
    console.error('Vendor performance error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vendor performance data',
      error: error.message,
    });
  }
});

module.exports = router;


