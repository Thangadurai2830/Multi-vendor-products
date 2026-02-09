import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { trackLogin, trackSignUp, setUserProperties } from '../../utils/analytics';
import { API_URL } from '../../config';

/** Message when backend is unreachable (server not running). */
const SERVER_UNREACHABLE_MSG =
  'Cannot connect to server. Make sure the backend is running (e.g. run "npm run dev" in the server folder or from project root).';

// Async thunks for API calls
export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/auth/login`, credentials);
      const data = response.data;
      // MFA required: return so Login can show OTP step
      if (data.requiresMfa && data.data?.mfaToken) {
        return { requiresMfa: true, mfaToken: data.data.mfaToken, mfaMethod: data.mfaMethod || 'email' };
      }
      if (data.data?.token) {
        localStorage.setItem('token', data.data.token);
        localStorage.setItem('user', JSON.stringify(data.data.user));
      }
      return data.data;
    } catch (error) {
      const isNetworkError =
        !error.response &&
        (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error'));
      return rejectWithValue(
        isNetworkError
          ? SERVER_UNREACHABLE_MSG
          : error.response?.data?.message || 'Login failed'
      );
    }
  }
);

export const mfaVerifyLogin = createAsyncThunk(
  'auth/mfaVerifyLogin',
  async ({ mfaToken, code }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/auth/mfa/verify-login`, { mfaToken, code });
      const data = response.data?.data || response.data;
      if (data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Invalid verification code'
      );
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/auth/register`, userData);
      // Store token in localStorage
      if (response.data.data.token) {
        localStorage.setItem('token', response.data.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.data.user));
      }
      return response.data.data;
    } catch (error) {
      const isNetworkError =
        !error.response &&
        (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error'));
      return rejectWithValue(
        isNetworkError
          ? SERVER_UNREACHABLE_MSG
          : error.response?.data?.message || 'Registration failed'
      );
    }
  }
);

export const getCurrentUser = createAsyncThunk(
  'auth/getCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No token found');
      }

      const response = await axios.get(`${API_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data.data.user;
    } catch (error) {
      const isNetworkError =
        !error.response &&
        (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error'));
      return rejectWithValue(
        isNetworkError
          ? SERVER_UNREACHABLE_MSG
          : error.response?.data?.message || 'Failed to get user'
      );
    }
  }
);

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  return null;
});

export const forgotPassword = createAsyncThunk(
  'auth/forgotPassword',
  async (email, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/auth/forgot-password`, {
        email,
      });
      return response.data.message;
    } catch (error) {
      const isNetworkError =
        !error.response &&
        (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error'));
      return rejectWithValue(
        isNetworkError
          ? SERVER_UNREACHABLE_MSG
          : error.response?.data?.message || 'Failed to send reset email'
      );
    }
  }
);

export const resetPassword = createAsyncThunk(
  'auth/resetPassword',
  async ({ token, password }, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API_URL}/auth/reset-password/${token}`,
        { password }
      );
      return response.data.message;
    } catch (error) {
      const isNetworkError =
        !error.response &&
        (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error'));
      return rejectWithValue(
        isNetworkError
          ? SERVER_UNREACHABLE_MSG
          : error.response?.data?.message || 'Failed to reset password'
      );
    }
  }
);

export const verifyEmail = createAsyncThunk(
  'auth/verifyEmail',
  async (token, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/auth/verify-email/${token}`);
      return response.data;
    } catch (error) {
      const isNetworkError =
        !error.response &&
        (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error'));
      return rejectWithValue(
        isNetworkError
          ? SERVER_UNREACHABLE_MSG
          : error.response?.data?.message || 'Email verification failed'
      );
    }
  }
);

const initialState = {
  user: JSON.parse(localStorage.getItem('user')) || null,
  token: localStorage.getItem('token') || null,
  role: JSON.parse(localStorage.getItem('user'))?.role || null,
  isAuthenticated: !!localStorage.getItem('token'),
  isLoading: false,
  error: null,
  mfaRequired: false,
  mfaToken: null,
  mfaMethod: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
      localStorage.setItem('user', JSON.stringify(state.user));
    },
  },
  extraReducers: (builder) => {
    // Login
    builder
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        if (action.payload.requiresMfa) {
          state.mfaRequired = true;
          state.mfaToken = action.payload.mfaToken;
          state.mfaMethod = action.payload.mfaMethod;
          return;
        }
        state.mfaRequired = false;
        state.mfaToken = null;
        state.mfaMethod = null;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.role = action.payload.user?.role;
        state.isAuthenticated = !!action.payload.token;
        trackLogin('email');
        if (action.payload.user) {
          setUserProperties(action.payload.user.id || action.payload.user._id, {
            role: action.payload.user.role,
            email: action.payload.user.email,
          });
        }
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
        state.mfaRequired = false;
        state.mfaToken = null;
      })
      .addCase(mfaVerifyLogin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(mfaVerifyLogin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.mfaRequired = false;
        state.mfaToken = null;
        state.mfaMethod = null;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.role = action.payload.user?.role;
        state.isAuthenticated = true;
        state.error = null;
        if (action.payload.user) {
          setUserProperties(action.payload.user.id || action.payload.user._id, {
            role: action.payload.user.role,
            email: action.payload.user.email,
          });
        }
      })
      .addCase(mfaVerifyLogin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });

    // Register
    builder
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.role = action.payload.user.role;
        state.isAuthenticated = true;
        state.error = null;
        
        // Track sign up and set user properties
        trackSignUp('email');
        setUserProperties(action.payload.user._id, {
          role: action.payload.user.role,
          email: action.payload.user.email,
        });
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
      });

    // Get current user
    builder
      .addCase(getCurrentUser.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getCurrentUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.role = action.payload.role;
        state.isAuthenticated = true;
        localStorage.setItem('user', JSON.stringify(action.payload));
      })
      .addCase(getCurrentUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
        state.role = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      });

    // Logout
    builder
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.role = null;
        state.isAuthenticated = false;
        state.error = null;
      });

    // Forgot password
    builder
      .addCase(forgotPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(forgotPassword.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(forgotPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });

    // Reset password
    builder
      .addCase(resetPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(resetPassword.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(resetPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });

    // Verify email
    builder
      .addCase(verifyEmail.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(verifyEmail.fulfilled, (state, action) => {
        state.isLoading = false;
        if (state.user) {
          state.user.isVerified = true;
          localStorage.setItem('user', JSON.stringify(state.user));
        }
        state.error = null;
      })
      .addCase(verifyEmail.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, updateUser } = authSlice.actions;
export default authSlice.reducer;

