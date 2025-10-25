/*
 Report Model - stores weekly/monthly generated summaries
*/

const mongoose = require('mongoose')

const ReportSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  weekStart: Date,
  weekEnd: Date,
  type: { type: String, enum: ['weekly', 'monthly', 'custom'], default: 'weekly' },
  summaryText: String,
  metrics: {},
  aiMeta: {
    modelVersion: String,
    generatedAt: Date,
  },
}, { timestamps: true })

ReportSchema.index({ patient: 1, weekStart: -1 })

module.exports = mongoose.model('Report', ReportSchema)
