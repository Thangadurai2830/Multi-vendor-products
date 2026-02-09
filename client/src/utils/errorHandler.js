/**
 * Centralized error handling utilities
 */

// Error types
export const ErrorTypes = {
  NETWORK: 'NETWORK_ERROR',
  AUTH: 'AUTH_ERROR',
  VALIDATION: 'VALIDATION_ERROR',
  SERVER: 'SERVER_ERROR',
  CLIENT: 'CLIENT_ERROR',
  UNKNOWN: 'UNKNOWN_ERROR',
};

/**
 * Parse error and return structured error object
 */
export const parseError = (error) => {
  if (!error.response) {
    // Network error
    return {
      type: ErrorTypes.NETWORK,
      message: error.message || 'Network error. Please check your connection.',
      status: null,
      data: null,
    };
  }

  const { status, data } = error.response;
  const message = data?.message || error.message || 'An error occurred';

  if (status === 401 || status === 403) {
    return {
      type: ErrorTypes.AUTH,
      message,
      status,
      data,
    };
  }

  if (status === 422) {
    return {
      type: ErrorTypes.VALIDATION,
      message,
      status,
      data,
      errors: data?.errors || {},
    };
  }

  if (status >= 500) {
    return {
      type: ErrorTypes.SERVER,
      message: 'Server error. Please try again later.',
      status,
      data,
    };
  }

  if (status >= 400) {
    return {
      type: ErrorTypes.CLIENT,
      message,
      status,
      data,
    };
  }

  return {
    type: ErrorTypes.UNKNOWN,
    message,
    status,
    data,
  };
};

/**
 * Format validation errors for display
 */
export const formatValidationErrors = (errors) => {
  if (!errors || typeof errors !== 'object') {
    return [];
  }

  return Object.entries(errors).map(([field, messages]) => ({
    field,
    messages: Array.isArray(messages) ? messages : [messages],
  }));
};

/**
 * Get user-friendly error message
 */
export const getErrorMessage = (error) => {
  const parsed = parseError(error);
  return parsed.message;
};

/**
 * Check if error is retryable
 */
export const isRetryableError = (error) => {
  const parsed = parseError(error);
  return (
    parsed.type === ErrorTypes.NETWORK ||
    parsed.type === ErrorTypes.SERVER
  );
};

/**
 * Log error for debugging (can be extended to send to error tracking service)
 */
export const logError = (error, context = {}) => {
  const parsed = parseError(error);
  
  console.error('Error occurred:', {
    ...parsed,
    context,
    timestamp: new Date().toISOString(),
  });

  // In production, send to error tracking service (e.g., Sentry)
  if (process.env.NODE_ENV === 'production') {
    // Example: Sentry.captureException(error, { extra: context });
  }
};

export default {
  parseError,
  formatValidationErrors,
  getErrorMessage,
  isRetryableError,
  logError,
  ErrorTypes,
};

