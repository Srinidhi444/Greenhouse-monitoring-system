const mongoose = require('mongoose');

const sensorReadingSchema = new mongoose.Schema({
  temperature: {
    type: Number,
    required: true,
    min: -50,
    max: 100,
  },
  humidity: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  soilMoisture: {
    type: Number,
    required: true,
    min: 0,
    max: 4095,
  },
  // Computed: 0 = dry, 100 = fully wet (inverted from raw ADC)
  soilMoisturePercent: {
    type: Number,
  },
  fan: {
    type: Boolean,
    default: false,
  },
  pump: {
    type: Boolean,
    default: false,
  },
  // Computed heat index based on temperature + humidity
  heatIndex: {
    type: Number,
  },
  // Server-generated timestamp — never from ESP32
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

sensorReadingSchema.pre('save', function (next) {
  // ESP32 ADC: 0 ≈ wet, 4095 ≈ dry → invert to intuitive 0–100 moisture %
  this.soilMoisturePercent = Math.max(
    0,
    Math.min(100, Math.round((1 - this.soilMoisture / 4095) * 100))
  );

  // Simplified heat index (Rothfusz equation approximation)
  const T = this.temperature;
  const H = this.humidity;
  const hi = -8.78 + 1.611 * T + 2.338 * H - 0.146 * T * H;
  this.heatIndex = Math.round(hi * 10) / 10;

  next();
});

module.exports = mongoose.model('SensorReading', sensorReadingSchema);
