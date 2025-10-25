/*
 * ============================================
 * Logger Utility - Winston Logger Configuration
 * ============================================
 * 
 * WHAT THIS FILE DOES:
 * - Creates a logging system for the application
 * - Logs to both console and files
 * - Different log levels: error, warn, info, debug
 * 
 * WHY WE NEED THIS:
 * - console.log() is basic, logger is professional
 * - Saves logs to files for debugging production issues
 * - Can filter by log level
 * - Timestamps and formatting
 * 
 * USAGE IN YOUR CODE:
 * const logger = require('./utils/logger');
 * logger.info('User logged in');
 * logger.error('Database connection failed', error);
 * logger.warn('Low battery detected');
 * 
 * ============================================
 */

const winston = require('winston');
const path = require('path');

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Define colors for each level
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue',
};

// Tell winston to use these colors
winston.addColors(colors);

// Define log format
const format = winston.format.combine(
  // Add timestamp
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  
  // Add colors (only for console)
  winston.format.colorize({ all: true }),
  
  // Define format template
  winston.format.printf(
    (info) => `${info.timestamp} [${info.level}]: ${info.message}`
  )
);

// Define where to write logs
const transports = [
  // Console output (always)
  new winston.transports.Console(),
  
  // Error log file (only errors)
  new winston.transports.File({
    filename: path.join('logs', 'error.log'),
    level: 'error',
  }),
  
  // Combined log file (all levels)
  new winston.transports.File({
    filename: path.join('logs', 'combined.log'),
  }),
];

// Create the logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  levels,
  format,
  transports,
});

module.exports = logger;

/*
 * ============================================
 * USAGE EXAMPLES:
 * ============================================
 * 
 * // Log information
 * logger.info('Server started on port 5000');
 * 
 * // Log warnings
 * logger.warn('Battery level below 20%');
 * 
 * // Log errors
 * logger.error('Failed to send notification:', error);
 * 
 * // Log debug info (only in development)
 * logger.debug('User data:', userData);
 * 
 * // Log HTTP requests
 * logger.http(`${req.method} ${req.url}`);
 * 
 * ============================================
 */
