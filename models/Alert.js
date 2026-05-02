const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      'temperature_high',
      'temperature_low',
      'humidity_high',
      'humidity_low',
      'soil_dry',
      'device_offline',
    ],
    required: true,
    index: true,
  },
  severity: {
    type: String,
    enum: ['info', 'warning', 'critical'],
    default: 'warning',
  },
  message: {
    type: String,
    required: true,
  },
  // The sensor value that triggered the alert
  value: {
    type: Number,
  },
  // The threshold that was breached
  threshold: {
    type: Number,
  },
  isResolved: {
    type: Boolean,
    default: false,
    index: true,
  },
  resolvedAt: {
    type: Date,
    default: null,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

module.exports = mongoose.model('Alert', alertSchema);
