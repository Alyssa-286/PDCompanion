/*
 * ============================================
 * Database Configuration - MongoDB Connection
 * ============================================
 * 
 * WHAT THIS FILE DOES:
 * - Establishes connection to MongoDB database
 * - Handles connection errors
 * - Configures mongoose settings
 * 
 * MONGODB BASICS FOR BEGINNERS:
 * - MongoDB is a NoSQL database (stores JSON-like documents)
 * - Mongoose is a library that makes it easier to work with MongoDB
 * - Collections = like tables in SQL (e.g., users, sensors, alerts)
 * - Documents = like rows in SQL (individual records)
 * 
 * ============================================
 */

const mongoose = require('mongoose');
const logger = require('../utils/logger');

/**
 * Connect to MongoDB database
 * @returns {Promise<void>}
 */
const connectDB = async () => {
  try {
    // Get MongoDB connection string from environment variable
    const mongoURI = process.env.MONGODB_URI;
    
    if (!mongoURI) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }
    
    // Mongoose connection options
    const options = {
      // Use new URL parser
      useNewUrlParser: true,
      
      // Use new connection management engine
      useUnifiedTopology: true,
      
      // Timeout settings (milliseconds)
      serverSelectionTimeoutMS: 5000, // Wait 5s for server selection
      socketTimeoutMS: 45000,          // Close sockets after 45s of inactivity
      
      // Connection pool size (number of connections to maintain)
      maxPoolSize: 10,
      minPoolSize: 2,
      
      // Automatically create indexes (useful in development)
      autoIndex: process.env.NODE_ENV === 'development',
    };
    
    // Connect to MongoDB
    logger.info('Connecting to MongoDB...');
    const conn = await mongoose.connect(mongoURI, options);
    
    logger.info(`✓ MongoDB connected: ${conn.connection.host}`);
    logger.info(`  Database: ${conn.connection.name}`);
    
  } catch (error) {
    logger.error('✗ MongoDB connection error:', error.message);
    
    // Provide helpful error messages
    if (error.message.includes('authentication failed')) {
      logger.error('Check your MongoDB username and password');
    } else if (error.message.includes('ENOTFOUND')) {
      logger.error('Check your MongoDB connection string');
    }
    
    // Exit process with failure
    process.exit(1);
  }
};

// ============================================
// CONNECTION EVENT HANDLERS
// ============================================

// When connected
mongoose.connection.on('connected', () => {
  logger.info('Mongoose connected to MongoDB');
});

// When connection is disconnected
mongoose.connection.on('disconnected', () => {
  logger.warn('Mongoose disconnected from MongoDB');
});

// When connection has an error
mongoose.connection.on('error', (err) => {
  logger.error('Mongoose connection error:', err);
});

// When Node process ends, close mongoose connection
process.on('SIGINT', async () => {
  try {
    await mongoose.connection.close();
    logger.info('Mongoose connection closed through app termination');
    process.exit(0);
  } catch (err) {
    logger.error('Error closing mongoose connection:', err);
    process.exit(1);
  }
});

module.exports = connectDB;

/*
 * ============================================
 * TEAM NOTES:
 * ============================================
 * 
 * MONGODB SETUP OPTIONS:
 * 
 * 1. LOCAL MONGODB (Development):
 *    - Install MongoDB Community Edition
 *    - Connection string: mongodb://localhost:27017/pd-safecap-dev
 *    - Good for offline development
 * 
 * 2. MONGODB ATLAS (Recommended):
 *    - Free cloud MongoDB (512MB free tier)
 *    - No installation needed
 *    - Steps:
 *      a) Go to https://cloud.mongodb.com
 *      b) Create account and free cluster
 *      c) Add your IP to whitelist (or allow all: 0.0.0.0/0)
 *      d) Create database user
 *      e) Get connection string
 *      f) Add to .env as MONGODB_URI
 * 
 * 3. DOCKER (Alternative):
 *    docker run -d -p 27017:27017 --name mongodb mongo:latest
 * 
 * TROUBLESHOOTING:
 * 
 * - "MongoNetworkError": Check your internet/MongoDB is running
 * - "Authentication failed": Wrong username/password
 * - "Cannot find database": Database is created automatically on first write
 * 
 * ============================================
 */
