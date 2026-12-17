import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import rateLimit from 'express-rate-limit';
// ES Module fix for __dirname and __filename
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import routes
import authRoutes from './routes/auth.routes.js';
import tenderRoutes from './routes/tender.routes.js';
import bidRoutes from './routes/bid.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import aiRoutes from './routes/ai.routes.js';
import documentRoutes from './routes/document.routes.js';
import reportRoutes from './routes/report.routes.js';
import settingsRoutes from './routes/settings.routes.js';
import bidderRoutes from './routes/bidder.routes.js';
import userRoutes from './routes/user.routes.js';
import masterItemRoutes from './routes/masterItem.routes.js';
import erpRoutes from './routes/erp.routes.js';


import { createServer } from 'http';
import { initializeSocket } from './config/socket.js';
const app = express();


const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders:true,
  legacyHeaders: false,
  message: {
    success:false,
    message: 'Too many requests, please try again later. '
  }
});

const authLimiter = rateLimit({
  windowMs:15 * 60 * 1000,
  max: 40,
  message: {success: false,
    message: 'Too many login attempts'
  }
})

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Security middleware
app.use(helmet({ contentSecurityPolicy: false }));

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://bid-system-client.netlify.app'
];


// CORS
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());
app.use(compression());

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', {
    stream: fs.createWriteStream(path.join(__dirname, 'logs', 'access.log'), { flags: 'a' })
  }));
}

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api', limiter)
app.use('/api/auth',authLimiter, authRoutes);
app.use('/api/users',authLimiter, userRoutes);
app.use('/api/tenders', tenderRoutes);
app.use('/api/bids', bidRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/bidders', bidderRoutes);
app.use('/api/erp', erpRoutes);
app.use('/api/master-items', masterItemRoutes);


// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Error handler
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.isOperational ? err.message : 'Internal server error';
  
  if(process.env.NODE_ENV === 'development') {
    console.error(err);
  }
  
  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack:err.stack})
  });
});

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;

const httpServer = createServer(app);


initializeSocket(httpServer);

// Change from app.listen to httpServer.listen


// mongoose.connect(process.env.MONGODB_URI)
//   .then(() => {
//     console.log('📦 MongoDB Connected');
    
//   httpServer.listen(PORT, () => {
//   console.log(`🏥 Server running on port ${PORT}`);
//   console.log(`🔌 WebSocket ready`);
// });
//   })
//   .catch(err => {
//     console.error('❌ MongoDB connection error:', err.message);
//     process.exit(1);
//   });

export default app;

if (process.env.NODE_ENV !== 'test') {
  mongoose.connect(process.env.MONGODB_URI).then(() => {
    console.log('📦 MongoDB Connected');
    httpServer.listen(PORT, () => {
      console.log(`🏥 Server running on port ${PORT}`);
      console.log(`🔌 WebSocket ready`);
    });
  });
}