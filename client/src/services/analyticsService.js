import api from './api';

const analyticsService = {
  // Track custom event
  trackEvent: async (event, params) => {
    try {
      const response = await api.post('/analytics/track', {
        event,
        params,
        timestamp: new Date().toISOString(),
        sessionId: sessionStorage.getItem('analytics_session_id'),
      });
      return response.data;
    } catch (error) {
      // Silently fail - analytics should not break the app
      console.error('Analytics tracking error:', error);
      return { success: false };
    }
  },

  // Get vendor dashboard analytics
  getVendorDashboard: async (startDate, endDate) => {
    const response = await api.get('/analytics/vendor/dashboard', {
      params: {
        startDate,
        endDate,
      },
    });
    return response.data;
  },

  // Get product analytics
  getProductAnalytics: async (productId, startDate, endDate) => {
    const response = await api.get(`/analytics/product/${productId}`, {
      params: {
        startDate,
        endDate,
      },
    });
    return response.data;
  },

  // Get vendor performance metrics
  getVendorPerformance: async (startDate, endDate) => {
    const response = await api.get('/analytics/vendor/performance', {
      params: {
        startDate,
        endDate,
      },
    });
    return response.data;
  },
};

export default analyticsService;


