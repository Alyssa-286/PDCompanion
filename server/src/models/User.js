/*
 * ============================================
 * User Model - Database Schema for Users
 * ============================================
 * 
 * WHAT THIS FILE DOES:
 * - Defines structure of user documents in MongoDB
 * - Handles password hashing
 * - Generates JWT tokens
 * - Manages user roles (patient, caregiver, admin)
 * 
 * MONGOOSE BASICS FOR BEGINNERS:
 * - Schema = blueprint for documents
 * - Model = class for creating/querying documents
 * - Document = actual data stored in database
 * 
 * EXAMPLE USER DOCUMENT:
 * {
 *   _id: "507f1f77bcf86cd799439011",
 *   name: "John Doe",
 *   email: "john@example.com",
 *   password: "$2a$10$hashed...", // Hashed, never plain text!
 *   role: "patient",
 *   phone: "+1234567890",
 *   createdAt: "2025-10-25T10:00:00.000Z"
 * }
 * 
 * ============================================
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// ============================================
// USER SCHEMA DEFINITION
// ============================================
const UserSchema = new mongoose.Schema({
  
  // Basic Information
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email'
    ]
  },
  
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false // Don't return password by default in queries
  },
  
  phone: {
    type: String,
    required: [true, 'Please provide a phone number for alerts'],
    match: [
      /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,4}[-\s\.]?[0-9]{1,9}$/,
      'Please provide a valid phone number'
    ]
  },
  
  // User Role
  role: {
    type: String,
    enum: {
      values: ['patient', 'caregiver', 'admin'],
      message: '{VALUE} is not a valid role'
    },
    default: 'patient'
  },
  
  // Profile Information
  profile: {
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say']
    },
    address: String,
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String
    },
    // For patients
    diagnosis: {
      condition: String,
      diagnosedDate: Date,
      severity: {
        type: String,
        enum: ['mild', 'moderate', 'severe']
      }
    },
    // Current medications
    medications: [{
      name: String,
      dosage: String,
      frequency: String,
      startDate: Date
    }]
  },
  
  // Relationships
  // For caregivers: list of patients they manage
  patients: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // For patients: list of their caregivers
  caregivers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Notification Preferences
  notifications: {
    email: { type: Boolean, default: true },
    sms: { type: Boolean, default: true },
    push: { type: Boolean, default: true },
    // Firebase Cloud Messaging token for push notifications
    fcmToken: String
  },
  
  // Privacy & Consent
  consent: {
    dataCollection: { type: Boolean, default: false },
    dataSharing: { type: Boolean, default: false },
    locationTracking: { type: Boolean, default: false },
    agreedAt: Date
  },
  
  // Account Status
  isActive: {
    type: Boolean,
    default: true
  },
  
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  
  lastLogin: Date,
  
  // Password reset fields
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  
}, {
  timestamps: true, // Automatically adds createdAt and updatedAt
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ============================================
// INDEXES FOR FASTER QUERIES
// ============================================
UserSchema.index({ email: 1 });
UserSchema.index({ role: 1 });
UserSchema.index({ createdAt: -1 });

// ============================================
// MIDDLEWARE - RUNS BEFORE SAVING
// ============================================

// Hash password before saving (if password was modified)
UserSchema.pre('save', async function(next) {
  // Only hash if password was modified
  if (!this.isModified('password')) {
    return next();
  }
  
  // Generate salt (random string added to password)
  const salt = await bcrypt.genSalt(10);
  
  // Hash the password with salt
  this.password = await bcrypt.hash(this.password, salt);
  
  next();
});

// ============================================
// INSTANCE METHODS (called on individual documents)
// ============================================

/**
 * Generate JWT token for this user
 * @returns {string} JWT token
 */
UserSchema.methods.getSignedJwtToken = function() {
  return jwt.sign(
    { id: this._id, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

/**
 * Check if provided password matches hashed password
 * @param {string} enteredPassword - Password to check
 * @returns {Promise<boolean>} True if password matches
 */
UserSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

/**
 * Generate password reset token
 * @returns {string} Reset token
 */
UserSchema.methods.getResetPasswordToken = function() {
  // Generate token
  const crypto = require('crypto');
  const resetToken = crypto.randomBytes(20).toString('hex');
  
  // Hash and set to resetPasswordToken field
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  
  // Set expire time (10 minutes)
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000;
  
  return resetToken;
};

// ============================================
// VIRTUAL FIELDS (computed, not stored in DB)
// ============================================

// Full name (if we had firstName and lastName)
// UserSchema.virtual('fullName').get(function() {
//   return `${this.firstName} ${this.lastName}`;
// });

// Age from date of birth
UserSchema.virtual('age').get(function() {
  if (!this.profile?.dateOfBirth) return null;
  
  const today = new Date();
  const birthDate = new Date(this.profile.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
});

// ============================================
// STATIC METHODS (called on the Model itself)
// ============================================

/**
 * Find user by credentials
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise<User|null>} User if credentials match
 */
UserSchema.statics.findByCredentials = async function(email, password) {
  const user = await this.findOne({ email }).select('+password');
  
  if (!user) {
    return null;
  }
  
  const isMatch = await user.matchPassword(password);
  
  if (!isMatch) {
    return null;
  }
  
  return user;
};

// Export the model
module.exports = mongoose.model('User', UserSchema);

/*
 * ============================================
 * TEAM NOTES - HOW TO USE THIS MODEL:
 * ============================================
 * 
 * CREATE A NEW USER:
 * const User = require('./models/User');
 * const user = await User.create({
 *   name: 'John Doe',
 *   email: 'john@example.com',
 *   password: 'password123', // Will be hashed automatically
 *   phone: '+1234567890',
 *   role: 'patient'
 * });
 * 
 * FIND A USER:
 * const user = await User.findById(userId);
 * const user = await User.findOne({ email: 'john@example.com' });
 * const users = await User.find({ role: 'patient' });
 * 
 * UPDATE A USER:
 * user.name = 'Jane Doe';
 * await user.save();
 * 
 * // Or update directly
 * await User.findByIdAndUpdate(userId, { name: 'Jane Doe' });
 * 
 * DELETE A USER:
 * await User.findByIdAndDelete(userId);
 * 
 * CHECK PASSWORD:
 * const isMatch = await user.matchPassword('password123');
 * 
 * GENERATE TOKEN:
 * const token = user.getSignedJwtToken();
 * 
 * POPULATE RELATIONSHIPS:
 * const user = await User.findById(userId).populate('caregivers');
 * // Now user.caregivers contains full caregiver documents
 * 
 * ============================================
 */
