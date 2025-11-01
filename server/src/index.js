/*
 * ============================================
 * PD SafeCap - Main Server Entry Point
 * ============================================
 * 
 * WHAT THIS FILE DOES:
 * This is the starting point of our backend server.
 * When you run "npm run dev", this file starts everything.
 * 
 * It sets up:
 * 1. Express server (handles HTTP requests)
 * 2. Database connection (MongoDB)
 * 3. All API routes
 * 4. WebSocket for real-time updates
 * 5. Error handling
 * 
 * TEAM NOTES:
 * - This file IMPORTS and USES code from other files
 * - Think of it as the "main()" function in other languages
 * - All the actual logic is in other files (routes, models, etc.)
 * 
 * HOW TO RUN:
 * 1. Make sure you have .env file set up
 * 2. Run: npm install
 * 3. Run: npm run dev
 * 4. Server starts on http://localhost:5000
 * 
 * ============================================
 */

// ============================================
// IMPORT DEPENDENCIES
// ============================================
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const http = require('http');
const socketIO = require('socket.io');
require('dotenv').config(); // Load environment variables from .env file

// Import custom modules (we'll create these)
const logger = require('./utils/logger');
const connectDB = require('./config/database');
const errorHandler = require('./middleware/errorHandler');

const a=6;
// Import route files
const authRoutes = require('./routes/auth');
const sensorRoutes = require('./routes/sensor');
const patientRoutes = require('./routes/patient');
const caregiverRoutes = require('./routes/caregiver');
const alertRoutes = require('./routes/alert');
const reportRoutes = require('./routes/report');

// ============================================
// INITIALIZE EXPRESS APP
// ============================================
const app = express();

// Create HTTP server (needed for Socket.io)
const server = http.createServer(app);

// ============================================
// SOCKET.IO SETUP (Real-time Communication)
// ============================================
// Socket.io allows real-time bidirectional communication
// Use case: Push live sensor data to dashboard without refresh

const io = socketIO(server, {
  cors: {
    origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
    methods: ['GET', 'POST'],
    credentials: true
  },
  path: process.env.SOCKET_IO_PATH || '/socket.io'
});

// Make io accessible in routes
app.set('io', io);

// Socket.io connection handler
io.on('connection', (socket) => {
  logger.info(`New WebSocket connection: ${socket.id}`);
  
  // Client can join a "room" for specific patient
  socket.on('join-patient-room', (patientId) => {
    socket.join(`patient-${patientId}`);
    logger.info(`Socket ${socket.id} joined room: patient-${patientId}`);
  });
  
  // Handle disconnection
  socket.on('disconnect', () => {
    logger.info(`Socket disconnected: ${socket.id}`);
  });
  
  // TODO: Add more socket event handlers as needed
  // - 'send-alert': Real-time alert delivery
  // - 'tremor-update': Live tremor data streaming
  // - 'caregiver-message': Chat between patient and caregiver
});

// ============================================
// MIDDLEWARE SETUP
// ============================================
// Middleware = functions that process requests BEFORE they reach routes

// 1. Security headers (helmet)
app.use(helmet());

// 2. CORS - Allow requests from frontend
app.use(cors({
  origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true
}));

// 3. Body parser - Parse JSON request bodies
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 4. HTTP request logger
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev')); // Pretty console output
} else {
  app.use(morgan('combined')); // Standard Apache format
}

// 5. Rate limiting - Prevent abuse
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // Limit each IP to 100 requests per window
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting to API routes
app.use('/api/', limiter);

// ============================================
// API ROUTES
// ============================================
// Routes define what happens when someone visits a URL

// Health check endpoint (test if server is alive)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'PD SafeCap API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to PD SafeCap API',
    version: process.env.API_VERSION || 'v1',
    documentation: '/api/docs', // TODO: Add Swagger docs
    endpoints: {
      auth: '/api/auth',
      sensor: '/api/sensor',
      patient: '/api/patient',
      caregiver: '/api/caregiver',
      alert: '/api/alert',
      report: '/api/report'
    }
  });
});

// Mount API routes
// All these routes will be prefixed with /api
app.use('/api/auth', authRoutes);
app.use('/api/sensor', sensorRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/caregiver', caregiverRoutes);
app.use('/api/alert', alertRoutes);
app.use('/api/report', reportRoutes);

// ============================================
// 404 HANDLER (Route not found)
// ============================================
app.use((req, res, next) => {
  res.status(404).json({
    status: 'error',
    message: `Route ${req.originalUrl} not found`
  });
});

// ============================================
// ERROR HANDLING MIDDLEWARE
// ============================================
// This catches all errors and returns formatted responses
app.use(errorHandler);

// ============================================
// DATABASE CONNECTION
// ============================================
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();
    
    // Start listening for requests
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      logger.info(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║         🧢 PD SafeCap API Server Running! 🧢               ║
║                                                            ║
║  Environment: ${process.env.NODE_ENV?.toUpperCase().padEnd(10)}                                    ║
║  Port:        ${PORT.toString().padEnd(10)}                                    ║
║  URL:         http://localhost:${PORT}                          ║
║  Socket.io:   http://localhost:${PORT}/socket.io                ║
║                                                            ║
║  Press Ctrl+C to stop                                      ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
      `);
    });
    
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1); // Exit with error code
  }
};

// ============================================
// GRACEFUL SHUTDOWN
// ============================================
// Handle shutdown signals properly (close connections, etc.)

const gracefulShutdown = async (signal) => {
  logger.info(`\n${signal} received. Starting graceful shutdown...`);
  
  server.close(async () => {
    logger.info('HTTP server closed');
    
    // Close database connection
    try {
      await mongoose.connection.close();
      logger.info('MongoDB connection closed');
    } catch (error) {
      logger.error('Error closing MongoDB connection:', error);
    }
    
    // Close Socket.io connections
    io.close(() => {
      logger.info('Socket.io connections closed');
    });
    
    logger.info('Graceful shutdown complete');
    process.exit(0);
  });
  
  // Force shutdown after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

// Listen for termination signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('UNHANDLED REJECTION! 💥 Shutting down...');
  logger.error(err);
  gracefulShutdown('UNHANDLED_REJECTION');
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  logger.error(err);
  process.exit(1);
});

// ============================================
// START THE SERVER
// ============================================
startServer();

// Export for testing
module.exports = { app, server, io };

/*
 * ============================================
 * TODO FOR YOUR TEAM:
 * ============================================
 * 
 * [ ] Add Swagger/OpenAPI documentation
 * [ ] Implement request validation middleware
 * [ ] Add compression middleware for responses
 * [ ] Set up Redis for session management (optional)
 * [ ] Add API versioning (v1, v2, etc.)
 * [ ] Implement request logging to file
 * [ ] Add health check endpoints for monitoring
 * [ ] Set up PM2 or Docker for production deployment
 * [ ] Add request ID tracking for debugging
 * [ ] Implement API key authentication for devices
 * 
 * TESTING:
 * [ ] Write integration tests for all routes
 * [ ] Test WebSocket connections
 * [ ] Load testing with many concurrent connections
 * [ ] Test graceful shutdown
 * 
 * ============================================
 */
