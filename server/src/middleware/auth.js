/*
 * ============================================
 * Authentication Middleware
 * ============================================
 * 
 * WHAT THIS DOES:
 * - Protects routes that require login
 * - Verifies JWT tokens
 * - Attaches user info to request
 * 
 * HOW TO USE:
 * const { protect, authorize } = require('../middleware/auth');
 * 
 * // Protect route (must be logged in)
 * router.get('/profile', protect, getProfile);
 * 
 * // Protect route and check role
 * router.get('/patients', protect, authorize('caregiver', 'admin'), getPatients);
 * 
 * ============================================
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

/**
 * Protect routes - Verify JWT token
 * @middleware
 */
exports.protect = async (req, res, next) => {
  try {
    let token;
    
    // Get token from Authorization header
    // Format: "Bearer <token>"
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    // Make sure token exists
    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'Not authorized to access this route. Please log in.'
      });
    }
    
    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Get user from database (exclude password)
      req.user = await User.findById(decoded.id).select('-password');
      
      if (!req.user) {
        return res.status(401).json({
          status: 'error',
          message: 'User no longer exists'
        });
      }
      
      // Continue to next middleware
      next();
      
    } catch (error) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid or expired token'
      });
    }
    
  } catch (error) {
    logger.error('Auth middleware error:', error);
    next(error);
  }
};

/**
 * Authorize specific roles
 * @param {...string} roles - Allowed roles (e.g., 'admin', 'caregiver')
 * @middleware
 */
exports.authorize = (...roles) => {
  return (req, res, next) => {
    // Check if user role is in allowed roles
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: `Role '${req.user.role}' is not authorized to access this route`
      });
    }
    next();
  };
};

/**
 * Optional auth - Adds user if token exists, but doesn't require it
 * @middleware
 */
exports.optionalAuth = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id).select('-password');
      } catch (error) {
        // Token invalid, but that's okay for optional auth
        logger.debug('Optional auth - invalid token');
      }
    }
    
    next();
    
  } catch (error) {
    next(error);
  }
};

/*
 * ============================================
 * TEAM NOTES - HOW JWT AUTHENTICATION WORKS:
 * ============================================
 * 
 * 1. USER LOGS IN:
 *    - User sends email + password
 *    - Server verifies credentials
 *    - Server creates JWT token with user ID
 *    - Server sends token to user
 * 
 * 2. USER MAKES REQUEST:
 *    - User includes token in Authorization header
 *    - Header format: "Authorization: Bearer <token>"
 * 
 * 3. SERVER VERIFIES:
 *    - protect middleware runs first
 *    - Extracts token from header
 *    - Verifies token signature
 *    - Gets user from database
 *    - Attaches user to req.user
 *    - Next middleware can access req.user
 * 
 * 4. AUTHORIZATION:
 *    - authorize middleware checks user role
 *    - Only allowed roles can continue
 * 
 * EXAMPLE USAGE:
 * 
 * // Public route (no auth needed)
 * router.get('/public', getPublicData);
 * 
 * // Protected route (must be logged in)
 * router.get('/profile', protect, getProfile);
 * 
 * // Admin only route
 * router.delete('/user/:id', protect, authorize('admin'), deleteUser);
 * 
 * // Caregiver or admin
 * router.get('/patients', protect, authorize('caregiver', 'admin'), getPatients);
 * 
 * ============================================
 */
