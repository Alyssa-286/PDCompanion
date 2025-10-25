/*
 * ============================================
 * SensorEvent Model - Stores Sensor Data
 * ============================================
 * 
 * WHAT THIS STORES:
 * - Sensor readings from devices
 * - Processed features (RMS, FFT, etc.)
 * - AI predictions
 * - Event classifications (tremor, fall, etc.)
 * 
 * WHY NOT STORE RAW DATA:
 * - Raw sensor data is huge (100Hz = 360,000 data points/hour)
 * - We process on device and send only features
 * - Saves bandwidth and storage
 * 
 * ============================================
 */

const mongoose = require('mongoose');

const SensorEventSchema = new mongoose.Schema({
  
  // Source Information
  device: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Device',
    required: true
  },
  
  deviceId: {
    type: String,
    required: true,
    index: true
  },
  
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Event Type
  type: {
    type: String,
    enum: ['tremor', 'fall', 'sos', 'heart_rate', 'medication_ack', 'general'],
    required: true,
    index: true
  },
  
  // Timestamps
  timestamp: {
    type: Date,
    default: Date.now,
    required: true,
    index: true
  },
  
  windowStart: Date, // Start of data window
  windowEnd: Date,   // End of data window
  
  // Processed Features (from device or computed)
  features: {
    // Accelerometer features
    accel_x: Number,
    accel_y: Number,
    accel_z: Number,
    accel_magnitude: Number,
    accel_rms: Number,
    
    // Gyroscope features
    gyro_x: Number,
    gyro_y: Number,
    gyro_z: Number,
    gyro_rms: Number,
    
    // Frequency domain (FFT)
    fft_peak_freq: Number,      // Dominant frequency (Hz)
    fft_peak_power: Number,     // Power at dominant frequency
    fft_band_3_5_hz: Number,    // Power in 3-5 Hz band
    fft_band_5_7_hz: Number,    // Power in 5-7 Hz band
    
    // Time domain
    variance: Number,
    zero_crossing_rate: Number,
    kurtosis: Number,
    skewness: Number,
    
    // Movement characteristics
    motion_intensity: Number,
    movement_count: Number,
    
    // Device metadata
    sample_rate: Number,
    window_size: Number,
    battery_level: Number
  },
  
  // AI Model Predictions
  predictions: {
    tremor: {
      severity: {
        type: String,
        enum: ['none', 'mild', 'moderate', 'severe']
      },
      confidence: Number,      // 0-1
      score: Number,          // Continuous severity score
      frequency: Number       // Detected tremor frequency
    },
    
    fall: {
      detected: Boolean,
      probability: Number,    // 0-1
      confidence: Number,
      impactForce: Number
    },
    
    medicationState: {
      type: String,
      enum: ['on', 'off', 'unknown'],
      confidence: Number
    },
    
    // Model metadata
    modelVersion: String,
    inferenceTime: Number  // milliseconds
  },
  
  // Event Severity/Priority
  severity: {
    type: String,
    enum: ['info', 'low', 'medium', 'high', 'critical'],
    default: 'info'
  },
  
  // Alert Generation
  alertGenerated: {
    type: Boolean,
    default: false
  },
  
  alertId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Alert'
  },
  
  // Additional Context
  context: {
    activity: String,        // e.g., 'walking', 'resting', 'eating'
    location: String,
    medicationTaken: Boolean,
    timeSinceMedication: Number, // minutes
  },
  
  // Raw Data Reference (optional, stored elsewhere)
  rawDataUrl: String,        // S3/cloud storage URL if raw data saved
  
  // Processing Metadata
  processed: {
    type: Boolean,
    default: false
  },
  
  processedAt: Date,
  processingErrors: [String],
  
  // Notes
  notes: String,
  
}, {
  timestamps: true
});

// ============================================
// INDEXES FOR FAST QUERIES
// ============================================
SensorEventSchema.index({ patient: 1, timestamp: -1 });
SensorEventSchema.index({ deviceId: 1, timestamp: -1 });
SensorEventSchema.index({ type: 1, timestamp: -1 });
SensorEventSchema.index({ severity: 1, timestamp: -1 });
SensorEventSchema.index({ 'predictions.tremor.severity': 1 });
SensorEventSchema.index({ alertGenerated: 1 });

// Compound indexes for common queries
SensorEventSchema.index({ patient: 1, type: 1, timestamp: -1 });

// ============================================
// STATIC METHODS
// ============================================

/**
 * Get tremor severity statistics for a patient in a time range
 */
SensorEventSchema.statics.getTremorStats = async function(patientId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        patient: mongoose.Types.ObjectId(patientId),
        type: 'tremor',
        timestamp: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$predictions.tremor.severity',
        count: { $sum: 1 },
        avgScore: { $avg: '$predictions.tremor.score' },
        avgFrequency: { $avg: '$predictions.tremor.frequency' }
      }
    }
  ]);
};

/**
 * Get recent events for a patient
 */
SensorEventSchema.statics.getRecentEvents = async function(patientId, limit = 50) {
  return this.find({ patient: patientId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('device', 'deviceId type')
    .lean();
};

/**
 * Get daily tremor summary
 */
SensorEventSchema.statics.getDailySummary = async function(patientId, date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  return this.aggregate([
    {
      $match: {
        patient: mongoose.Types.ObjectId(patientId),
        timestamp: { $gte: startOfDay, $lte: endOfDay }
      }
    },
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        avgSeverity: { $avg: {
          $cond: [
            { $eq: ['$type', 'tremor'] },
            '$predictions.tremor.score',
            0
          ]
        }}
      }
    }
  ]);
};

// ============================================
// INSTANCE METHODS
// ============================================

/**
 * Check if this event should generate an alert
 */
SensorEventSchema.methods.shouldAlert = function() {
  // Fall events always alert
  if (this.type === 'fall' && this.predictions.fall?.detected) {
    return true;
  }
  
  // SOS always alerts
  if (this.type === 'sos') {
    return true;
  }
  
  // Severe tremor alerts
  if (this.type === 'tremor' && this.predictions.tremor?.severity === 'severe') {
    return true;
  }
  
  return false;
};

/**
 * Generate alert from this event
 */
SensorEventSchema.methods.generateAlert = async function() {
  if (this.alertGenerated) {
    return null; // Already generated
  }
  
  const Alert = mongoose.model('Alert');
  
  const alert = await Alert.create({
    patient: this.patient,
    device: this.device,
    sourceEvent: this._id,
    type: this.type,
    severity: this.severity,
    message: this.getAlertMessage(),
    data: {
      features: this.features,
      predictions: this.predictions
    }
  });
  
  this.alertGenerated = true;
  this.alertId = alert._id;
  await this.save();
  
  return alert;
};

/**
 * Get human-readable alert message
 */
SensorEventSchema.methods.getAlertMessage = function() {
  switch (this.type) {
    case 'fall':
      return 'Fall detected! Patient may need assistance.';
    case 'sos':
      return 'SOS button pressed by patient.';
    case 'tremor':
      const severity = this.predictions.tremor?.severity || 'unknown';
      return `${severity.charAt(0).toUpperCase() + severity.slice(1)} tremor detected.`;
    default:
      return 'Sensor event detected.';
  }
};

module.exports = mongoose.model('SensorEvent', SensorEventSchema);

/*
 * ============================================
 * USAGE EXAMPLES:
 * ============================================
 * 
 * // Create sensor event
 * const event = await SensorEvent.create({
 *   device: deviceId,
 *   deviceId: 'cap_001',
 *   patient: patientId,
 *   type: 'tremor',
 *   features: {
 *     accel_rms: 0.25,
 *     fft_peak_freq: 4.5,
 *     fft_peak_power: 0.35
 *   },
 *   predictions: {
 *     tremor: {
 *       severity: 'moderate',
 *       confidence: 0.85,
 *       score: 0.6,
 *       frequency: 4.5
 *     }
 *   }
 * });
 * 
 * // Check if should alert
 * if (event.shouldAlert()) {
 *   await event.generateAlert();
 * }
 * 
 * // Get patient's tremor stats for last week
 * const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
 * const stats = await SensorEvent.getTremorStats(patientId, weekAgo, new Date());
 * 
 * // Get recent events
 * const recent = await SensorEvent.getRecentEvents(patientId, 20);
 * 
 * ============================================
 */
