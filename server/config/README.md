# Server config

- **`index.js`** – Central app config: `PORT`, `FRONTEND_URL`, CORS, `API_URL`. Used by `server.js` so the frontend can connect.
- **`cloudinary.js`** – Cloudinary SDK config (upload).
- **`socket.js`** – Socket.io auth middleware (JWT).

## Connecting frontend to this server

1. **Server** (this folder’s parent): set in `.env`:
   - `PORT=5000`
   - `FRONTEND_URL=http://localhost:5173` (your client origin for CORS)

2. **Client**: in `client/.env` set (see `client/.env.example`):
   - `VITE_API_URL=http://localhost:5000/api`
   - `VITE_SOCKET_URL=http://localhost:5000`

3. The client uses `client/src/config.js`, which reads these `VITE_*` variables. The API client and Socket service use that config.

Same values in production: set `FRONTEND_URL` to your deployed frontend URL and `VITE_API_URL` / `VITE_SOCKET_URL` to your deployed API URL when building the client.
