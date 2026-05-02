const mongoose = require('mongoose');

const deviceConfigSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      default: 'Greenhouse Alpha',
      trim: true,
    },
    location: {
      type: String,
      default: 'Main Bay',
      trim: true,
    },
    // Fan turns ON when temperature exceeds this (°C)
    temperatureThreshold: {
      type: Number,
      default: 28,
      min: 0,
      max: 60,
    },
    // Alert fires when humidity exceeds this (%)
    humidityThreshold: {
      type: Number,
      default: 80,
      min: 0,
      max: 100,
    },
    // Pump turns ON when raw ADC value exceeds this (higher = drier)
    soilMoistureThreshold: {
      type: Number,
      default: 2500,
      min: 0,
      max: 4095,
    },
    // Tracking
    lastSeen: {
      type: Date,
      default: null,
    },
    totalReadings: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('DeviceConfig', deviceConfigSchema);
