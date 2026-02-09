import api from './api';

const productService = {
  // Get all products with filters
  getProducts: async (params = {}) => {
    const response = await api.get('/products', { params });
    return response.data;
  },

  // Get product by ID
  getProductById: async (id) => {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  // Create product (vendor only)
  createProduct: async (productData) => {
    const response = await api.post('/products', productData, {
      showLoading: true,
    });
    return response.data;
  },

  // Update product (vendor only)
  updateProduct: async (id, productData) => {
    const response = await api.put(`/products/${id}`, productData, {
      showLoading: true,
    });
    return response.data;
  },

  // Delete product (vendor only)
  deleteProduct: async (id) => {
    const response = await api.delete(`/products/${id}`, {
      showLoading: true,
    });
    return response.data;
  },

  // Get vendor's products
  getVendorProducts: async (params = {}) => {
    const response = await api.get('/products/vendor/my-products', { params });
    return response.data;
  },

  // Bulk upload products
  bulkUploadProducts: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/products/bulk-upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      showLoading: true,
      timeout: 60000, // 60 seconds for file upload
    });
    return response.data;
  },

  // Bulk update products
  bulkUpdateProducts: async (updates) => {
    const response = await api.put('/products/bulk-update', updates, {
      showLoading: true,
    });
    return response.data;
  },

  // Search products
  searchProducts: async (query, params = {}) => {
    const response = await api.get('/products', {
      params: {
        ...params,
        search: query,
      },
    });
    return response.data;
  },
};

export default productService;

