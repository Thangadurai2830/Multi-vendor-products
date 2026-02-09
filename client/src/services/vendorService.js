import api from './api';

const vendorService = {
  // Get all vendors
  getVendors: async (params = {}) => {
    const response = await api.get('/vendors', { params });
    return response.data;
  },

  // Get vendor by ID
  getVendorById: async (id) => {
    const response = await api.get(`/vendors/${id}`);
    return response.data;
  },

  // Apply to become a vendor
  applyAsVendor: async (vendorData) => {
    const response = await api.post('/vendors/apply', vendorData, {
      showLoading: true,
    });
    return response.data;
  },

  // Update vendor profile (vendor only)
  updateVendorProfile: async (vendorData) => {
    const response = await api.put('/vendors/profile', vendorData, {
      showLoading: true,
    });
    return response.data;
  },

  // Get vendor dashboard stats
  getVendorDashboardStats: async () => {
    const response = await api.get('/vendors/dashboard/stats');
    return response.data;
  },

  // Approve vendor (admin only)
  approveVendor: async (id) => {
    const response = await api.put(`/vendors/${id}/approve`, {}, {
      showLoading: true,
    });
    return response.data;
  },

  // Suspend vendor (admin only)
  suspendVendor: async (id) => {
    const response = await api.put(`/vendors/${id}/suspend`, {}, {
      showLoading: true,
    });
    return response.data;
  },

  // Get vendor profile (current vendor)
  getVendorProfile: async () => {
    const response = await api.get('/vendors/profile');
    return response.data;
  },
};

export default vendorService;

