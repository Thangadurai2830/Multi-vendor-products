import axios from 'axios';
import store from '../store/store';
import { logoutUser } from '../store/slices/authSlice';
import { setLoading, addNotification } from '../store/slices/uiSlice';
import toast from 'react-hot-toast';
import { API_URL } from '../config';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000, // 30 seconds
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request queue for retry logic
const requestQueue = [];
let isRetrying = false;

// Retry configuration
const retryConfig = {
  retries: 3,
  retryDelay: 1000, // 1 second
  retryCondition: (error) => {
    // Retry on network errors or 5xx errors
    return (
      !error.response ||
      (error.response.status >= 500 && error.response.status < 600)
    );
  },
};

// Check if device is online
const isOnline = () => {
  return navigator.onLine;
};

// Retry failed request
const retryRequest = async (config, retryCount = 0) => {
  if (retryCount >= retryConfig.retries) {
    throw new Error('Max retries exceeded');
  }

  const delay = retryConfig.retryDelay * Math.pow(2, retryCount); // Exponential backoff
  await new Promise((resolve) => setTimeout(resolve, delay));

  try {
    return await axios(config);
  } catch (error) {
    if (retryConfig.retryCondition(error)) {
      return retryRequest(config, retryCount + 1);
    }
    throw error;
  }
};

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token to requests
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Show loading indicator for non-GET requests or long-running requests
    if (config.method !== 'get' || config.showLoading) {
      store.dispatch(setLoading({ isLoading: true }));
    }

    // Add timestamp to prevent caching
    if (config.method === 'get') {
      config.params = {
        ...config.params,
        _t: Date.now(),
      };
    }

    return config;
  },
  (error) => {
    store.dispatch(setLoading({ isLoading: false }));
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Hide loading indicator
    store.dispatch(setLoading({ isLoading: false }));

    // Parse response data
    const data = response.data;
    
    // Handle different response formats
    if (data.success !== undefined) {
      return {
        ...response,
        data: data.data || data,
        success: data.success,
        message: data.message,
      };
    }

    return response;
  },
  async (error) => {
    // Hide loading indicator
    store.dispatch(setLoading({ isLoading: false }));

    const originalRequest = error.config;

    // Handle network errors
    if (!error.response) {
      if (!isOnline()) {
        store.dispatch(
          addNotification({
            type: 'error',
            message: 'No internet connection. Please check your network.',
          })
        );
        toast.error('No internet connection');
        return Promise.reject(error);
      }

      // Retry on network errors
      if (retryConfig.retryCondition(error) && !originalRequest._retry) {
        originalRequest._retry = true;
        try {
          return await retryRequest(originalRequest);
        } catch (retryError) {
          store.dispatch(
            addNotification({
              type: 'error',
              message: 'Network error. Please try again later.',
            })
          );
          toast.error('Network error. Please try again.');
          return Promise.reject(retryError);
        }
      }
    }

    // Handle HTTP errors
    const status = error.response?.status;
    const message = error.response?.data?.message || error.message || 'An error occurred';

    switch (status) {
      case 401:
        // Unauthorized - logout user
        if (!originalRequest._retry) {
          originalRequest._retry = true;
          store.dispatch(logoutUser());
          store.dispatch(
            addNotification({
              type: 'error',
              message: 'Your session has expired. Please login again.',
            })
          );
          toast.error('Session expired. Please login again.');
          
          // Redirect to login
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);

      case 403:
        // Forbidden
        store.dispatch(
          addNotification({
            type: 'error',
            message: 'You do not have permission to perform this action.',
          })
        );
        toast.error('Access denied');
        return Promise.reject(error);

      case 404:
        // Not found
        store.dispatch(
          addNotification({
            type: 'error',
            message: 'The requested resource was not found.',
          })
        );
        toast.error('Resource not found');
        return Promise.reject(error);

      case 422:
        // Validation error
        const validationErrors = error.response?.data?.errors || {};
        const validationMessage = Object.values(validationErrors)
          .flat()
          .join(', ') || message;
        store.dispatch(
          addNotification({
            type: 'error',
            message: validationMessage,
          })
        );
        toast.error(validationMessage);
        return Promise.reject(error);

      case 429:
        // Too many requests
        store.dispatch(
          addNotification({
            type: 'error',
            message: 'Too many requests. Please try again later.',
          })
        );
        toast.error('Too many requests. Please slow down.');
        return Promise.reject(error);

      case 500:
      case 502:
      case 503:
      case 504:
        // Server errors - retry if applicable
        if (retryConfig.retryCondition(error) && !originalRequest._retry) {
          originalRequest._retry = true;
          try {
            return await retryRequest(originalRequest);
          } catch (retryError) {
            store.dispatch(
              addNotification({
                type: 'error',
                message: 'Server error. Please try again later.',
              })
            );
            toast.error('Server error. Please try again.');
            return Promise.reject(retryError);
          }
        }
        store.dispatch(
          addNotification({
            type: 'error',
            message: 'Server error. Please try again later.',
          })
        );
        toast.error('Server error. Please try again.');
        return Promise.reject(error);

      default:
        // Other errors
        store.dispatch(
          addNotification({
            type: 'error',
            message: message,
          })
        );
        toast.error(message);
        return Promise.reject(error);
    }
  }
);

// Add offline/online event listeners
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    store.dispatch(
      addNotification({
        type: 'success',
        message: 'Connection restored.',
      })
    );
    toast.success('Connection restored');
  });

  window.addEventListener('offline', () => {
    store.dispatch(
      addNotification({
        type: 'error',
        message: 'No internet connection.',
      })
    );
    toast.error('No internet connection');
  });
}

export default api;

