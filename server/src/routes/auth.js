/*
 * ============================================
 * Authentication Routes
 * ============================================
 * 
 * ENDPOINTS IN THIS FILE:
 * - POST /api/auth/register  - Register new user
 * - POST /api/auth/login     - Login user
 * - GET  /api/auth/me        - Get current user
 * - POST /api/auth/logout    - Logout
 * 
 * TODO FOR YOUR TEAM:
 * [ ] Implement all route handlers
 * [ ] Add input validation with Joi
 * [ ] Add rate limiting for login attempts
 * [ ] Implement password reset flow
 * [ ] Add email verification
 * [ ] Add refresh token logic
 * 
 * ============================================
 */

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const logger = require('../utils/logger');

// ============================================
// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
// ============================================
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;
    
    // TODO: Add input validation
    if (!name || !email || !password || !phone) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide all required fields'
      });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'User with this email already exists'
      });
    }
    
    // Create user (password will be hashed automatically by model)
    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: role || 'patient'
    });
    
    // Generate JWT token
    const token = user.getSignedJwtToken();
    
    logger.info(`New user registered: ${email}`);
    
    // Send response (exclude password)
    res.status(201).json({
      status: 'success',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone
      }
    });
    
  } catch (error) {
    next(error);
  }
});

// ============================================
// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
// ============================================
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide email and password'
      });
    }
    
    // Find user (include password for comparison)
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid credentials'
      });
    }
    
    // Check password
    const isMatch = await user.matchPassword(password);
    
    if (!isMatch) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid credentials'
      });
    }
    
    // Update last login
    user.lastLogin = new Date();
    await user.save();
    
    // Generate token
    const token = user.getSignedJwtToken();
    
    logger.info(`User logged in: ${email}`);
    
    res.json({
      status: 'success',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone
      }
    });
    
  } catch (error) {
    next(error);
  }
});

// ============================================
// @route   GET /api/auth/me
// @desc    Get current logged-in user
// @access  Private
// ============================================
router.get('/me', protect, async (req, res, next) => {
  try {
    // req.user is set by protect middleware
    const user = await User.findById(req.user.id)
      .populate('patients', 'name email phone')
      .populate('caregivers', 'name email phone');
    
    res.json({
      status: 'success',
      user
    });
    
  } catch (error) {
    next(error);
  }
});

// ============================================
// @route   POST /api/auth/logout
// @desc    Logout user (client should delete token)
// @access  Private
// ============================================
router.post('/logout', protect, (req, res) => {
  // In stateless JWT auth, logout is client-side (delete token)
  // Optionally, you can implement token blacklist here
  
  logger.info(`User logged out: ${req.user.email}`);
  
  res.json({
    status: 'success',
    message: 'Logged out successfully'
  });
});

// ============================================
// TODO: ADDITIONAL ROUTES TO IMPLEMENT
// ============================================

// POST /api/auth/forgot-password
// - Generate reset token
// - Send email with reset link

// PUT /api/auth/reset-password/:token
// - Verify reset token
// - Update password

// POST /api/auth/verify-email/:token
// - Verify email address

// POST /api/auth/refresh-token
// - Generate new access token from refresh token

module.exports = router;

/*
 * ============================================
 * TESTING THIS ROUTE:
 * ============================================
 * 
 * # Register
 * curl -X POST http://localhost:5000/api/auth/register \
 *   -H "Content-Type: application/json" \
 *   -d '{"name":"John Doe","email":"john@test.com","password":"pass123","phone":"+1234567890"}'
 * 
 * # Login
 * curl -X POST http://localhost:5000/api/auth/login \
 *   -H "Content-Type: application/json" \
 *   -d '{"email":"john@test.com","password":"pass123"}'
 * 
 * # Get current user (replace TOKEN)
 * curl http://localhost:5000/api/auth/me \
 *   -H "Authorization: Bearer TOKEN"
 * 
 * ============================================
 */
