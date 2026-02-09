import api from './api';

const reviewService = {
  // Create review
  createReview: async (reviewData) => {
    const response = await api.post('/reviews', reviewData, {
      showLoading: true,
    });
    return response.data;
  },

  // Get reviews by product
  getProductReviews: async (productId, params = {}) => {
    const response = await api.get(`/reviews/product/${productId}`, {
      params,
    });
    return response.data;
  },

  // Get reviews by vendor
  getVendorReviews: async (vendorId, params = {}) => {
    const response = await api.get(`/reviews/vendor/${vendorId}`, { params });
    return response.data;
  },

  // Update review
  updateReview: async (id, reviewData) => {
    const response = await api.put(`/reviews/${id}`, reviewData, {
      showLoading: true,
    });
    return response.data;
  },

  // Delete review
  deleteReview: async (id) => {
    const response = await api.delete(`/reviews/${id}`, {
      showLoading: true,
    });
    return response.data;
  },
};

export default reviewService;

