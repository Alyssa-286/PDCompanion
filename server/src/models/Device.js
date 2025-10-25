/*
 * ============================================
 * Device Model - IoT Hardware Devices
 * ============================================
 * 
 * WHAT THIS STORES:
 * - Information about physical devices (cap, wrist)
 * - Device ownership and pairing
 * - Device status and health
 * - Firmware version for OTA updates
 * 
 * ============================================
 */

const mongoose = require('mongoose');

const DeviceSchema = new mongoose.Schema({
  
  // Device Identification
  deviceId: {
    type: String,
    required: [true, 'Device ID is required'],
    unique: true,
    trim: true
  },
  
  // Device Type
  type: {
    type: String,
    enum: ['cap', 'wrist'],
    required: [true, 'Device type is required']
  },
  
  // Owner (Patient)
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Device owner is required']
  },
  
  // Hardware Information
  hardware: {
    macAddress: String,
    model: String,
    manufacturer: { type: String, default: 'PD SafeCap' },
    serialNumber: String
  },
  
  // Firmware
  firmware: {
    version: String,
    lastUpdated: Date,
    updateAvailable: { type: Boolean, default: false }
  },
  
  // Device Status
  status: {
    isOnline: { type: Boolean, default: false },
    lastSeen: Date,
    batteryLevel: {
      type: Number,
      min: 0,
      max: 100
    },
    batteryStatus: {
      type: String,
      enum: ['charging', 'discharging', 'full', 'low']
    },
    signalStrength: Number // Wi-Fi/BLE signal strength
  },
  
  // Configuration
  config: {
    sampleRate: { type: Number, default: 100 }, // Hz
    fallThreshold: { type: Number, default: 2.5 }, // g-force
    tremorThreshold: { type: Number, default: 0.15 }, // g-force
    alertsEnabled: { type: Boolean, default: true },
    deepSleepEnabled: { type: Boolean, default: false }
  },
  
  // Calibration Data
  calibration: {
    calibratedAt: Date,
    calibratedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    accelerometerOffset: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
      z: { type: Number, default: 0 }
    },
    gyroscopeOffset: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
      z: { type: Number, default: 0 }
    }
  },
  
  // Device Health
  health: {
    totalUptime: { type: Number, default: 0 }, // seconds
    totalEvents: { type: Number, default: 0 },
    lastError: {
      message: String,
      timestamp: Date
    },
    errorCount: { type: Number, default: 0 }
  },
  
  // Location (optional, with consent)
  location: {
    enabled: { type: Boolean, default: false },
    lastKnown: {
      latitude: Number,
      longitude: Number,
      accuracy: Number,
      timestamp: Date
    }
  },
  
  // Pairing and Activation
  isPaired: { type: Boolean, default: false },
  pairedAt: Date,
  activatedAt: Date,
  isActive: { type: Boolean, default: true },
  
  // Notes
  notes: String,
  
}, {
  timestamps: true
});

// Indexes
DeviceSchema.index({ deviceId: 1 });
DeviceSchema.index({ owner: 1, type: 1 });
DeviceSchema.index({ 'status.isOnline': 1 });

// Update lastSeen when device connects
DeviceSchema.methods.updateLastSeen = function() {
  this.status.lastSeen = new Date();
  this.status.isOnline = true;
  return this.save();
};

// Check if device is online (seen in last 5 minutes)
DeviceSchema.methods.checkOnlineStatus = function() {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  this.status.isOnline = this.status.lastSeen > fiveMinutesAgo;
  return this.status.isOnline;
};

module.exports = mongoose.model('Device', DeviceSchema);

/*
 * USAGE EXAMPLES:
 * 
 * // Register new device
 * const device = await Device.create({
 *   deviceId: 'cap_001',
 *   type: 'cap',
 *   owner: userId,
 *   hardware: {
 *     macAddress: 'AA:BB:CC:DD:EE:FF',
 *     model: 'ESP32-DevKit',
 *     serialNumber: 'SN12345'
 *   }
 * });
 * 
 * // Update device status
 * device.status.batteryLevel = 75;
 * device.status.batteryStatus = 'discharging';
 * await device.updateLastSeen();
 * 
 * // Find user's devices
 * const devices = await Device.find({ owner: userId });
 * 
 * // Check if online
 * const isOnline = device.checkOnlineStatus();
 */
