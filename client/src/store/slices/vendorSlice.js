import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { API_URL } from '../../config';

// Get token helper
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Async thunks
export const fetchVendors = createAsyncThunk(
  'vendors/fetchVendors',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/vendors`, {
        params,
        headers: getAuthHeaders(),
      });
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to fetch vendors'
      );
    }
  }
);

export const fetchVendorById = createAsyncThunk(
  'vendors/fetchVendorById',
  async (vendorId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/vendors/${vendorId}`, {
        headers: getAuthHeaders(),
      });
      return response.data.data.vendor;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to fetch vendor'
      );
    }
  }
);

export const applyAsVendor = createAsyncThunk(
  'vendors/applyAsVendor',
  async (vendorData, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API_URL}/vendors/apply`,
        vendorData,
        {
          headers: getAuthHeaders(),
        }
      );
      return response.data.data.vendor;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to apply as vendor'
      );
    }
  }
);

export const updateVendorProfile = createAsyncThunk(
  'vendors/updateVendorProfile',
  async (vendorData, { rejectWithValue }) => {
    try {
      const response = await axios.put(
        `${API_URL}/vendors/profile`,
        vendorData,
        {
          headers: getAuthHeaders(),
        }
      );
      return response.data.data.vendor;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to update vendor profile'
      );
    }
  }
);

export const fetchVendorDashboardStats = createAsyncThunk(
  'vendors/fetchVendorDashboardStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(
        `${API_URL}/vendors/dashboard/stats`,
        {
          headers: getAuthHeaders(),
        }
      );
      return response.data.data.stats;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to fetch dashboard stats'
      );
    }
  }
);

const initialState = {
  vendors: [],
  currentVendor: null,
  vendorProfile: null,
  dashboardStats: null,
  filters: {
    status: null,
    search: '',
  },
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  },
  isLoading: false,
  error: null,
};

const vendorSlice = createSlice({
  name: 'vendors',
  initialState,
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
      state.pagination.page = 1;
    },
    clearFilters: (state) => {
      state.filters = initialState.filters;
      state.pagination.page = 1;
    },
    setCurrentVendor: (state, action) => {
      state.currentVendor = action.payload;
    },
    clearCurrentVendor: (state) => {
      state.currentVendor = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch vendors
    builder
      .addCase(fetchVendors.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchVendors.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendors = action.payload.vendors;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchVendors.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });

    // Fetch vendor by ID
    builder
      .addCase(fetchVendorById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchVendorById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentVendor = action.payload;
      })
      .addCase(fetchVendorById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });

    // Apply as vendor
    builder
      .addCase(applyAsVendor.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(applyAsVendor.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorProfile = action.payload;
      })
      .addCase(applyAsVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });

    // Update vendor profile
    builder
      .addCase(updateVendorProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateVendorProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorProfile = action.payload;
        if (state.currentVendor?._id === action.payload._id) {
          state.currentVendor = action.payload;
        }
      })
      .addCase(updateVendorProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });

    // Fetch dashboard stats
    builder
      .addCase(fetchVendorDashboardStats.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchVendorDashboardStats.fulfilled, (state, action) => {
        state.isLoading = false;
        state.dashboardStats = action.payload;
      })
      .addCase(fetchVendorDashboardStats.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setFilters,
  clearFilters,
  setCurrentVendor,
  clearCurrentVendor,
  clearError,
} = vendorSlice.actions;
export default vendorSlice.reducer;

