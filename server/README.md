# Backend Server Setup

## Environment Variables

Create a `.env` file in the server root directory with the following variables:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

You can copy `env.example` to `.env` and fill in your actual values.

## Installation

Dependencies are already installed. If you need to reinstall:

```bash
npm install
```

## Running the Server

Development mode (with auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

## Project Structure

```
server/
├── config/          # Configuration files (database, cloudinary, etc.)
├── controllers/     # Request handlers
├── middleware/      # Custom middleware (auth, error handling, etc.)
├── models/          # MongoDB/Mongoose models
├── routes/          # API route definitions
├── utils/           # Utility functions
└── validators/      # Input validation schemas
```

