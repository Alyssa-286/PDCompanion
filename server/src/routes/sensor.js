/*
 * ============================================
 * Sensor Data Routes
 * ============================================
 * 
 * ENDPOINTS:
 * - POST /api/sensor/event - Receive data from IoT devices
 * - GET  /api/sensor/events - Get all events (admin)
 * - GET  /api/sensor/patient/:id/events - Get patient's events
 * 
 * THIS IS WHERE ESP32 DEVICES SEND DATA!
 * 
 * ============================================
 */

const express = require('express');
const router = express.Router();
const SensorEvent = require('../models/SensorEvent');
const Device = require('../models/Device');
const { protect, authorize } = require('../middleware/auth');
const logger = require('../utils/logger');

// ============================================
// @route   POST /api/sensor/event
// @desc    Receive sensor data from IoT device
// @access  Public (devices) or Protected
// ============================================
router.post('/event', async (req, res, next) => {
  try {
    const { 
      deviceId, 
      patientId, 
      type, 
      timestamp,
      features,
      predictions
    } = req.body;
    
    // TODO: Add device authentication (API key or JWT)
    // TODO: Validate input with Joi
    
    // Verify device exists
    const device = await Device.findOne({ deviceId });
    if (!device) {
      return res.status(404).json({
        status: 'error',
        message: 'Device not found'
      });
    }
    
    // Update device last seen
    device.status.lastSeen = new Date();
    device.status.isOnline = true;
    if (features.battery_level) {
      device.status.batteryLevel = features.battery_level;
    }
    await device.save();
    
    // Create sensor event
    const event = await SensorEvent.create({
      device: device._id,
      deviceId,
      patient: patientId || device.owner,
      type,
      timestamp: timestamp || new Date(),
      features,
      predictions: predictions || {}
    });
    
    logger.info(`Sensor event received: ${type} from ${deviceId}`);
    
    // Check if alert should be generated
    if (event.shouldAlert()) {
      const alert = await event.generateAlert();
      
      // TODO: Send notifications (SMS, push)
      // TODO: Broadcast via WebSocket to dashboards
      const io = req.app.get('io');
      if (io) {
        io.to(`patient-${event.patient}`).emit('new-alert', {
          alert,
          event
        });
      }
      
      logger.warn(`Alert generated for event ${event._id}`);
    }
    
    // Broadcast sensor update via WebSocket
    const io = req.app.get('io');
    if (io) {
      io.to(`patient-${event.patient}`).emit('sensor-update', {
        event: {
          id: event._id,
          type: event.type,
          timestamp: event.timestamp,
          features: event.features,
          predictions: event.predictions
        }
      });
    }
    
    res.status(201).json({
      status: 'success',
      eventId: event._id,
      message: 'Sensor data received'
    });
    
  } catch (error) {
    logger.error('Error processing sensor event:', error);
    next(error);
  }
});

// ============================================
// @route   GET /api/sensor/events
// @desc    Get all sensor events (with pagination)
// @access  Private (Admin only)
// ============================================
router.get('/events', protect, authorize('admin'), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;
    
    const events = await SensorEvent.find()
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .populate('device', 'deviceId type')
      .populate('patient', 'name email');
    
    const total = await SensorEvent.countDocuments();
    
    res.json({
      status: 'success',
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      events
    });
    
  } catch (error) {
    next(error);
  }
});

// ============================================
// @route   GET /api/sensor/patient/:patientId/events
// @desc    Get sensor events for a specific patient
// @access  Private (Patient, their caregiver, or admin)
// ============================================
router.get('/patient/:patientId/events', protect, async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { type, startDate, endDate, limit = 50 } = req.query;
    
    // TODO: Check authorization
    // - Patient can see their own data
    // - Caregivers can see their patients' data
    // - Admin can see everything
    
    // Build query
    const query = { patient: patientId };
    
    if (type) {
      query.type = type;
    }
    
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }
    
    const events = await SensorEvent.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .populate('device', 'deviceId type');
    
    res.json({
      status: 'success',
      count: events.length,
      events
    });
    
  } catch (error) {
    next(error);
  }
});

// ============================================
// @route   GET /api/sensor/patient/:patientId/stats
// @desc    Get statistical summary of sensor data
// @access  Private
// ============================================
router.get('/patient/:patientId/stats', protect, async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { days = 7 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    
    // Get tremor statistics
    const tremorStats = await SensorEvent.getTremorStats(
      patientId,
      startDate,
      new Date()
    );
    
    // Count events by type
    const eventCounts = await SensorEvent.aggregate([
      {
        $match: {
          patient: mongoose.Types.ObjectId(patientId),
          timestamp: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Get daily summary
    const today = new Date();
    const dailySummary = await SensorEvent.getDailySummary(patientId, today);
    
    res.json({
      status: 'success',
      period: {
        days: parseInt(days),
        start: startDate,
        end: new Date()
      },
      tremorStats,
      eventCounts,
      dailySummary
    });
    
  } catch (error) {
    next(error);
  }
});

// ============================================
// TODO: ADDITIONAL ENDPOINTS
// ============================================

// POST /api/sensor/calibrate
// - Calibrate device sensors

// GET /api/sensor/events/:id
// - Get single event details

// DELETE /api/sensor/events/:id
// - Delete event (admin only)

// POST /api/sensor/batch
// - Receive multiple events at once (for offline buffering)

module.exports = router;

/*
 * ============================================
 * TESTING:
 * ============================================
 * 
 * # Send tremor data
 * curl -X POST http://localhost:5000/api/sensor/event \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "deviceId": "wrist_001",
 *     "patientId": "PATIENT_ID",
 *     "type": "tremor",
 *     "features": {
 *       "accel_rms": 0.25,
 *       "fft_peak_freq": 4.5,
 *       "fft_peak_power": 0.35
 *     }
 *   }'
 * 
 * # Send fall alert
 * curl -X POST http://localhost:5000/api/sensor/event \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "deviceId": "cap_001",
 *     "patientId": "PATIENT_ID",
 *     "type": "fall",
 *     "features": {
 *       "accel_magnitude": 3.2,
 *       "impact_force": 3.5
 *     },
 *     "predictions": {
 *       "fall": {
 *         "detected": true,
 *         "probability": 0.95,
 *         "confidence": 0.92
 *       }
 *     }
 *   }'
 * 
 * ============================================
 */
