const { Server } = require('socket.io');
const { socketAuth } = require('../config/socket');
const { Vendor, Product, Order } = require('../models');
const { FRONTEND_URL } = require('../config');

// Store active connections
const activeConnections = {
  customers: new Map(), // userId -> socketId
  vendors: new Map(),   // vendorId -> socketId
  admins: new Map(),    // userId -> socketId
};

// Initialize Socket.io (CORS origin must match frontend so browser can connect)
const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: FRONTEND_URL,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // Main namespace (for all users)
  const mainNamespace = io.of('/');
  mainNamespace.use(socketAuth);

  mainNamespace.on('connection', async (socket) => {
    console.log(`User connected: ${socket.userId} (${socket.userRole})`);

    // Store connection based on role
    if (socket.userRole === 'customer') {
      activeConnections.customers.set(socket.userId.toString(), socket.id);
    } else if (socket.userRole === 'vendor') {
      const vendor = await Vendor.findOne({ userId: socket.userId });
      if (vendor) {
        activeConnections.vendors.set(vendor._id.toString(), socket.id);
      }
    } else if (socket.userRole === 'admin') {
      activeConnections.admins.set(socket.userId.toString(), socket.id);
    }

    // Join user's personal room
    socket.join(`user:${socket.userId}`);

    // Join role-based rooms
    if (socket.userRole === 'vendor') {
      const vendor = await Vendor.findOne({ userId: socket.userId });
      if (vendor) {
        socket.join(`vendor:${vendor._id}`);
      }
    } else if (socket.userRole === 'admin') {
      socket.join('admin');
    }

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.userId}`);
      
      // Remove from active connections
      if (socket.userRole === 'customer') {
        activeConnections.customers.delete(socket.userId.toString());
      } else if (socket.userRole === 'vendor') {
        const vendorId = Array.from(activeConnections.vendors.entries())
          .find(([_, socketId]) => socketId === socket.id)?.[0];
        if (vendorId) {
          activeConnections.vendors.delete(vendorId);
        }
      } else if (socket.userRole === 'admin') {
        activeConnections.admins.delete(socket.userId.toString());
      }
    });

    // Handle join room (for specific order tracking, etc.)
    socket.on('join:order', (orderId) => {
      socket.join(`order:${orderId}`);
      console.log(`User ${socket.userId} joined order room: ${orderId}`);
    });

    // Handle leave room
    socket.on('leave:order', (orderId) => {
      socket.leave(`order:${orderId}`);
      console.log(`User ${socket.userId} left order room: ${orderId}`);
    });
  });

  // Vendor namespace
  const vendorNamespace = io.of('/vendors');
  vendorNamespace.use(socketAuth);

  vendorNamespace.use(async (socket, next) => {
    if (socket.userRole !== 'vendor') {
      return next(new Error('Access denied: Vendor namespace requires vendor role'));
    }
    next();
  });

  vendorNamespace.on('connection', async (socket) => {
    console.log(`Vendor connected: ${socket.userId}`);

    const vendor = await Vendor.findOne({ userId: socket.userId });
    if (vendor) {
      socket.join(`vendor:${vendor._id}`);
      activeConnections.vendors.set(vendor._id.toString(), socket.id);
    }

    socket.on('disconnect', () => {
      console.log(`Vendor disconnected: ${socket.userId}`);
      if (vendor) {
        activeConnections.vendors.delete(vendor._id.toString());
      }
    });
  });

  // Admin namespace
  const adminNamespace = io.of('/admin');
  adminNamespace.use(socketAuth);

  adminNamespace.use(async (socket, next) => {
    if (socket.userRole !== 'admin') {
      return next(new Error('Access denied: Admin namespace requires admin role'));
    }
    next();
  });

  adminNamespace.on('connection', (socket) => {
    console.log(`Admin connected: ${socket.userId}`);

    socket.join('admin');
    activeConnections.admins.set(socket.userId.toString(), socket.id);

    socket.on('disconnect', () => {
      console.log(`Admin disconnected: ${socket.userId}`);
      activeConnections.admins.delete(socket.userId.toString());
    });
  });

  return { io, activeConnections };
};

// Helper functions to emit events
const emitToVendor = (io, vendorId, event, data) => {
  const socketId = activeConnections.vendors.get(vendorId.toString());
  if (socketId) {
    io.to(socketId).emit(event, data);
  }
  // Also emit to vendor namespace
  io.of('/vendors').to(`vendor:${vendorId}`).emit(event, data);
};

const emitToCustomer = (io, customerId, event, data) => {
  io.to(`user:${customerId}`).emit(event, data);
};

const emitToAdmin = (io, event, data) => {
  io.of('/admin').to('admin').emit(event, data);
};

const emitToOrderRoom = (io, orderId, event, data) => {
  io.to(`order:${orderId}`).emit(event, data);
};

module.exports = {
  initializeSocket,
  emitToVendor,
  emitToCustomer,
  emitToAdmin,
  emitToOrderRoom,
  activeConnections,
};

