import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

let io = null;

export const initializeSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  /* ── Auth middleware ── */
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Auth token missing'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      socket.userName = decoded.email;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.userName} (${socket.userRole})`);

    /* Each user joins their own room */
    socket.join(`user:${socket.userId}`);

    /* Admins & procurement join a shared "staff" room */
    if (['ADMIN', 'PROCUREMENT_OFFICER'].includes(socket.userRole)) {
      socket.join('staff');
    }

    /* Committee members join committee room */
    if (socket.userRole === 'COMMITTEE_MEMBER') {
      socket.join('committee');
    }

    /* Bidders join bidder room */
    if (socket.userRole === 'BIDDER') {
      socket.join('bidders');
    }

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.userName}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

/* ═══════════════════════════════════════════════ */
/*  Emit Helpers — call these from your controllers */
/* ═══════════════════════════════════════════════ */

export const emitToUser = (userId, event, payload) => {
  getIO().to(`user:${userId}`).emit(event, payload);
};

export const emitToStaff = (event, payload) => {
  getIO().to('staff').emit(event, payload);
};

export const emitToCommittee = (event, payload) => {
  getIO().to('committee').emit(event, payload);
};

export const emitToBidders = (event, payload) => {
  getIO().to('bidders').emit(event, payload);
};

export const emitToAll = (event, payload) => {
  getIO().emit(event, payload);
};