# Multi-Vendor Product Catalog

A professional B2B/B2C platform where multiple sellers can list products/services with a modern, responsive UI design and animations.

## Project Structure

```
multi-vendor-catalog/
├── client/          # Frontend application
└── server/          # Backend API server
```

## Getting Started

### Option 1: Run both client and server (recommended)

From the project root:

```bash
npm install
npm run dev
```

This starts the **client** (Vite on http://localhost:5173) and the **server** (API on http://localhost:5000) together.

**First time:** Copy `server/env.example` to `server/.env` and set at least `MONGODB_URI` (MongoDB connection string) and `JWT_SECRET` (any long random string).

### Option 2: Run client and server separately

**Frontend (Client):**

```bash
cd client
npm install
npm run dev
```

**Backend (Server):**

```bash
cd server
npm install
cp env.example .env
# Edit .env: set MONGODB_URI and JWT_SECRET
npm run dev
```

**Important:** The frontend uses the API at `http://localhost:5000`. If you see **ERR_CONNECTION_REFUSED** or "Failed to fetch", start the backend. Redis is optional; the server runs without it if the `redis` package is missing or `REDIS_URL` is not set.

## Features

- Multi-vendor product catalog
- Responsive design for all devices
- Modern UI with smooth animations
- B2B and B2C support
- High-performance search functionality
