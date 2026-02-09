/**
 * Frontend config – connects to server (see server/config/index.js).
 * Set VITE_API_URL and VITE_SOCKET_URL in .env to match your backend.
 */
const getEnv = (key, fallback) => {
  const v = import.meta.env[key];
  return v !== undefined && v !== '' ? v : fallback;
};

// Server API base URL (must match server PORT and CORS FRONTEND_URL)
export const API_URL = getEnv('VITE_API_URL', 'http://localhost:5000/api');

// Server base URL for Socket.io (same host as API, no /api path)
export const SOCKET_URL = getEnv('VITE_SOCKET_URL', 'http://localhost:5000');

// Optional: analytics, Sentry, etc.
export const GA_MEASUREMENT_ID = getEnv('VITE_GA_MEASUREMENT_ID', '');
export const SENTRY_DSN = getEnv('VITE_SENTRY_DSN', '');
export const ANALYTICS_BACKEND = getEnv('VITE_ANALYTICS_BACKEND', 'false');

export default {
  API_URL,
  SOCKET_URL,
  GA_MEASUREMENT_ID,
  SENTRY_DSN,
  ANALYTICS_BACKEND,
};
