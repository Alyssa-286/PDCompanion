/*
 Alert Model - stores alerts generated from sensor events.
 Use cases: caregiver notifications, dashboard alert list, acknowledgment workflow.
*/

const mongoose = require('mongoose')

const AlertSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'Device' },
  sourceEvent: { type: mongoose.Schema.Types.ObjectId, ref: 'SensorEvent' },

  type: { type: String, enum: ['fall', 'sos', 'tremor', 'status'], required: true },
  severity: { type: String, enum: ['info', 'low', 'medium', 'high', 'critical'], default: 'info' },
  message: String,

  status: { type: String, enum: ['new', 'acknowledged', 'resolved'], default: 'new', index: true },
  acknowledgedAt: Date,
  resolvedAt: Date,

  notifications: {
    smsSent: { type: Boolean, default: false },
    pushSent: { type: Boolean, default: false },
    channels: [String],
  },

  data: {}, // store related features/predictions for context
}, { timestamps: true })

AlertSchema.index({ patient: 1, createdAt: -1 })

module.exports = mongoose.model('Alert', AlertSchema)
