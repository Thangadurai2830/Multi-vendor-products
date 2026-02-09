import api from './api';

const orderService = {
  // Create order
  createOrder: async (orderData) => {
    const response = await api.post('/orders', orderData, {
      showLoading: true,
    });
    return response.data;
  },

  // Get customer orders
  getCustomerOrders: async (params = {}) => {
    const response = await api.get('/orders/customer/my-orders', { params });
    return response.data;
  },

  // Get vendor orders
  getVendorOrders: async (params = {}) => {
    const response = await api.get('/orders/vendor/my-vendor-orders', {
      params,
    });
    return response.data;
  },

  // Get order by ID
  getOrderById: async (id) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  // Update order status
  updateOrderStatus: async (id, status) => {
    const response = await api.put(
      `/orders/${id}/status`,
      { status },
      {
        showLoading: true,
      }
    );
    return response.data;
  },

  // Cancel order
  cancelOrder: async (id, reason) => {
    const response = await api.post(
      `/orders/${id}/cancel`,
      { reason },
      {
        showLoading: true,
      }
    );
    return response.data;
  },

  // Get all orders (admin only)
  getAllOrders: async (params = {}) => {
    const response = await api.get('/orders', { params });
    return response.data;
  },
};

export default orderService;

