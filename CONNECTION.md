# Multi-Vendor Platform – Full Stack Connection Guide

This document explains how the **frontend (React/Vite)**, **backend (Node/Express)**, and **MongoDB** are wired together so the project runs as a single live application.

---

## 1. Architecture Overview

```
┌─────────────────┐     HTTP/REST + Socket.io      ┌─────────────────┐
│  Client (Vite)   │ ◄──────────────────────────►  │  Server (Node)   │
│  Port: 5173     │     CORS, JWT, WebSocket       │  Port: 5000      │
└─────────────────┘                                └────────┬────────┘
                                                             │
                                                             │ Mongoose
                                                             ▼
                                                    ┌─────────────────┐
                                                    │  MongoDB        │
                                                    │  (Atlas/Local)  │
                                                    └─────────────────┘
```

- **Frontend**: React + Redux Toolkit + React Router + Axios. Uses `VITE_API_URL` and `VITE_SOCKET_URL` to talk to the backend.
- **Backend**: Express + Mongoose + JWT + Socket.io. Uses `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL` (for CORS and email links).
- **Database**: All persistent data (users, vendors, products, categories, orders, reviews) is stored in MongoDB.

---

## 2. Prerequisites

- **Node.js** (v18+)
- **MongoDB** (local instance or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))
- **npm** (or yarn)

---

## 3. Backend Setup (Server)

### 3.1 Install dependencies

```bash
cd server
npm install
```

### 3.2 Environment variables

Copy the example env and fill in values:

```bash
cp env.example .env
```

Edit `server/.env`:

| Variable                                                               | Description                        | Example                                               |
| ---------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------- |
| `PORT`                                                                 | API server port                    | `5000`                                                |
| `MONGODB_URI`                                                          | MongoDB connection string          | `mongodb://127.0.0.1:27017/multi-vendor` or Atlas URI |
| `JWT_SECRET`                                                           | Secret for JWT signing             | Long random string                                    |
| `JWT_EXPIRE`                                                           | Token expiry                       | `30d`                                                 |
| `FRONTEND_URL`                                                         | Client origin (CORS + email links) | `http://localhost:5173`                               |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`                 | Email (optional)                   | Gmail / SendGrid etc.                                 |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image uploads (optional)           | From Cloudinary dashboard                             |
| `REDIS_URL`                                                            | Optional caching                   | `redis://localhost:6379`                              |

### 3.3 Run the server

```bash
npm run dev
```

You should see:

- `Connected to MongoDB`
- `Server running on port 5000`
- `API: http://localhost:5000/api`
- `Socket.io initialized`

### 3.4 Seed admin (optional)

```bash
npm run seed:admin
```

Use the printed credentials to log in as admin.

---

## 4. Frontend Setup (Client)

### 4.1 Install dependencies

```bash
cd client
npm install
```

### 4.2 Environment variables

Copy the example env:

```bash
cp .env.example .env
```

Edit `client/.env` so the client points at your backend:

| Variable          | Description                                | Example                     |
| ----------------- | ------------------------------------------ | --------------------------- |
| `VITE_API_URL`    | Backend API base URL                       | `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | Backend base URL (no `/api`) for Socket.io | `http://localhost:5000`     |

**Important:**

- `VITE_API_URL` must match `http://localhost:5000/api` (or your server URL + `/api`).
- `VITE_SOCKET_URL` must match the server origin (e.g. `http://localhost:5000`) with **no** `/api`.
- Backend `FRONTEND_URL` must match the client origin (e.g. `http://localhost:5173`).

**Optional – use Vite proxy (same origin in dev):**  
The client `vite.config.js` proxies `/api` and `/socket.io` to `http://localhost:5000`. You can set:

- `VITE_API_URL=http://localhost:5173/api`
- `VITE_SOCKET_URL=http://localhost:5173`

so all requests go to the Vite dev server and are proxied to the backend (no CORS needed in dev).

### 4.3 Run the client

```bash
npm run dev
```

App runs at **http://localhost:5173**.

---

## 5. Run Full Stack (Root)

From the project root:

```bash
npm run dev
```

This runs both client and server with `concurrently` (client on 5173, server on 5000).

---

## 6. How Frontend and Backend Are Connected

### 6.1 API calls

- **Base URL**: All API requests use `client/src/config.js` → `API_URL` (from `VITE_API_URL`).
- **Axios**: `client/src/services/api.js` creates an axios instance with `baseURL: API_URL`.
- **Auth**: Request interceptor adds `Authorization: Bearer <token>` from `localStorage.getItem('token')`.
- **Responses**: Response interceptor normalizes `{ success, data, message }`, handles 401 (logout + redirect to login), and shows toasts for errors.

### 6.2 Auth flow

1. **Login**: `POST /api/auth/login` → backend returns `{ data: { user, token } }` → frontend stores `token` and `user` in localStorage and Redux (`authSlice`).
2. **Protected routes**: Requests send `Authorization: Bearer <token>`. Backend `middleware/auth.js` verifies JWT and sets `req.user`.
3. **Logout**: Frontend clears `token` and `user`; 401 responses also trigger logout and redirect to `/login`.

### 6.3 Real-time (Socket.io)

- **Server**: `server/socket/index.js` attaches Socket.io to the HTTP server, uses `config/socket.js` for JWT auth, and creates main + vendor + admin namespaces.
- **Client**: Uses `SOCKET_URL` from config. When the user is logged in, the client can connect with the same JWT so the server can map socket to user/vendor/admin.
- **Events**: New order → vendor; order status update / cancellation → customer; low stock / out of stock → vendor/admin. See `server/socket/events.js`.

### 6.4 MongoDB

- **Connection**: Backend connects in `server/server.js` using `MONGODB_URI` from `.env`. If it is missing or invalid, the process exits.
- **Models**: All entities are in `server/models/` (User, Vendor, Product, Category, Order, Review, etc.). They are required in `server/models/index.js` and used in routes and socket events.

---

## 7. API Route Summary

| Area           | Routes                                                                                                                                                                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Auth**       | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password/:token`, `GET /api/auth/verify-email/:token`                                                      |
| **Vendors**    | `POST /api/vendors/apply`, `GET /api/vendors` (admin), `GET /api/vendors/dashboard/stats`, `GET /api/vendors/profile`, `GET /api/vendors/:id`, `PUT /api/vendors/:id/approve`, `PUT /api/vendors/:id/suspend`, `PUT /api/vendors/profile` |
| **Products**   | `POST /api/products`, `GET /api/products`, `GET /api/products/:id`, `PUT /api/products/:id`, `DELETE /api/products/:id`, `GET /api/products/vendor/my-products`, `POST /api/products/bulk-upload`, `PUT /api/products/bulk-update`        |
| **Categories** | `POST /api/categories` (admin), `GET /api/categories`, `GET /api/categories/:id`, `PUT /api/categories/:id` (admin), `DELETE /api/categories/:id` (admin)                                                                                 |
| **Orders**     | `POST /api/orders`, `GET /api/orders/customer/my-orders`, `GET /api/orders/vendor/my-vendor-orders`, `GET /api/orders/:id`, `PUT /api/orders/:id/status`, `POST /api/orders/:id/cancel`                                                   |
| **Reviews**    | `POST /api/reviews`, `GET /api/reviews/product/:productId`, `GET /api/reviews/vendor/:vendorId`, `PUT /api/reviews/:id`, `DELETE /api/reviews/:id`                                                                                        |
| **Upload**     | `POST /api/upload/image`, `POST /api/upload/image/single`, `POST /api/upload/image/multiple`, `POST /api/upload/document`, `DELETE /api/upload/:publicId`                                                                                 |

---

## 8. Troubleshooting

| Issue                                      | Check                                                                                                |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| "Cannot connect to server" / Network Error | Backend running on port 5000? `VITE_API_URL` = `http://localhost:5000/api`?                          |
| CORS errors                                | Backend `FRONTEND_URL` in `.env` = `http://localhost:5173` (or your client origin).                  |
| 401 Unauthorized                           | Valid token in localStorage? Login again.                                                            |
| MongoDB connection error                   | `MONGODB_URI` in `server/.env` correct? MongoDB running (or Atlas reachable)?                        |
| Socket not connecting                      | `VITE_SOCKET_URL` = `http://localhost:5000` (no `/api`). Client sends JWT in Socket handshake auth.  |
| Email not sending                          | SMTP vars set in `server/.env`. If not set, server logs the email and continues.                     |
| Upload fails                               | Cloudinary env vars set; use `POST /api/upload/image/single` or `.../image/multiple` with form-data. |

---

## 9. Production Checklist

- Set `NODE_ENV=production` on the server.
- Use a real MongoDB (e.g. Atlas) and strong `JWT_SECRET`.
- Set `FRONTEND_URL` to your production client URL.
- Set client `VITE_API_URL` and `VITE_SOCKET_URL` to your production API and Socket URL.
- Enable HTTPS and ensure CORS only allows your production frontend.
- Configure Sentry/error tracking and backups as needed.

Your frontend, backend, and MongoDB are fully connected when:

1. Backend starts and logs "Connected to MongoDB" and "Server running on port 5000".
2. Client starts and loads from `http://localhost:5173`.
3. Login/register works and API requests return data.
4. Real-time events (e.g. new order for vendor) work when Socket.io is connected with a valid token.
