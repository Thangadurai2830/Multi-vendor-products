/**
 * Central server config – used by server and referenced by frontend env.
 * Frontend should set VITE_API_URL and VITE_SOCKET_URL to match this server.
 */
require('dotenv').config();

const PORT = parseInt(process.env.PORT, 10) || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const NODE_ENV = process.env.NODE_ENV || 'development';

// Base URL of this API server (for CORS, emails, docs). No trailing slash.
const SERVER_BASE_URL =
  process.env.SERVER_BASE_URL || `http://localhost:${PORT}`;

// API base path (prefix for all API routes)
const API_BASE_PATH = '/api';

// Full API URL (what frontend should use as VITE_API_URL)
const API_URL = `${SERVER_BASE_URL}${API_BASE_PATH}`;

/**
 * CORS options – allow frontend origin so browser can call this API.
 * In development, allow common localhost origins.
 */
const corsAllowedOrigins = [
  FRONTEND_URL,
  'http://localhost:5173', // Vite default
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (corsAllowedOrigins.includes(origin)) return callback(null, true);
    callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

module.exports = {
  PORT,
  NODE_ENV,
  FRONTEND_URL,
  SERVER_BASE_URL,
  API_BASE_PATH,
  API_URL,
  corsOptions,
};
