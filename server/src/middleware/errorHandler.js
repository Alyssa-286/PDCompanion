/*
 * ============================================
 * Error Handler Middleware
 * ============================================
 * 
 * WHAT THIS DOES:
 * - Catches all errors in the application
 * - Formats error responses consistently
 * - Logs errors for debugging
 * - Prevents server crashes
 * 
 * HOW IT WORKS:
 * - Express automatically calls this when an error occurs
 * - Must have 4 parameters (err, req, res, next)
 * - This is the LAST middleware in index.js
 * 
 * ============================================
 */

const logger = require('../utils/logger');

/**
 * Global error handling middleware
 * @param {Error} err - The error object
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {Function} next - Next middleware function
 */
const errorHandler = (err, req, res, next) => {
  // Log the error
  logger.error(`Error: ${err.message}`);
  logger.error(`Stack: ${err.stack}`);
  logger.error(`URL: ${req.method} ${req.url}`);
  logger.error(`Body: ${JSON.stringify(req.body)}`);
  
  // Default to 500 server error
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  
  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map(e => e.message).join(', ');
  }
  
  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    message = `${field} already exists`;
  }
  
  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }
  
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }
  
  // Send error response
  res.status(statusCode).json({
    status: 'error',
    message,
    ...(process.env.NODE_ENV === 'development' && {
      stack: err.stack,
      error: err
    })
  });
};

module.exports = errorHandler;
