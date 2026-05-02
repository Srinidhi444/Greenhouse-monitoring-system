const express = require('express');
const router = express.Router();
const SensorReading = require('../models/SensorReading');
const DeviceConfig = require('../models/DeviceConfig');
const Alert = require('../models/Alert');

// ─── Helpers ────────────────────────────────────────────────────────────────

async function getDeviceConfig() {
  let config = await DeviceConfig.findOne();
  if (!config) config = await DeviceConfig.create({});
  return config;
}

async function checkAndCreateAlerts(reading, config) {
  const checks = [
    {
      condition: reading.temperature > config.temperatureThreshold,
      type: 'temperature_high',
      severity: reading.temperature > config.temperatureThreshold + 5 ? 'critical' : 'warning',
      message: `Temperature ${reading.temperature}°C exceeds threshold of ${config.temperatureThreshold}°C`,
      value: reading.temperature,
      threshold: config.temperatureThreshold,
    },
    {
      condition: reading.soilMoisture > config.soilMoistureThreshold,
      type: 'soil_dry',
      severity: 'warning',
      message: `Soil is dry (ADC: ${reading.soilMoisture}, moisture: ${reading.soilMoisturePercent}%) — threshold ADC ${config.soilMoistureThreshold}`,
      value: reading.soilMoisture,
      threshold: config.soilMoistureThreshold,
    },
    {
      condition: reading.humidity > config.humidityThreshold,
      type: 'humidity_high',
      severity: 'warning',
      message: `Humidity ${reading.humidity}% exceeds threshold of ${config.humidityThreshold}%`,
      value: reading.humidity,
      threshold: config.humidityThreshold,
    },
  ];

  for (const check of checks) {
    if (check.condition) {
      // Only create if no active alert of this type already exists
      const existing = await Alert.findOne({ type: check.type, isResolved: false });
      if (!existing) {
        await Alert.create({
          type: check.type,
          severity: check.severity,
          message: check.message,
          value: check.value,
          threshold: check.threshold,
        });
      }
    } else {
      // Auto-resolve active alerts when condition clears
      await Alert.updateMany(
        { type: check.type, isResolved: false },
        { isResolved: true, resolvedAt: new Date() }
      );
    }
  }
}

// ─── Routes ─────────────────────────────────────────────────────────────────

// POST /api/data — ESP32 sends sensor data here
router.post('/data', async (req, res) => {
  try {
    const { temperature, humidity, soil, fan, pump } = req.body;

    if (temperature === undefined || humidity === undefined || soil === undefined) {
      return res.status(400).json({ error: 'Missing required fields: temperature, humidity, soil' });
    }

    const config = await getDeviceConfig();

    const reading = new SensorReading({
      temperature: parseFloat(temperature),
      humidity: parseFloat(humidity),
      soilMoisture: parseInt(soil, 10),
      fan: Boolean(fan),
      pump: Boolean(pump),
      // timestamp is set by the server in the schema default — never from ESP32
    });

    await reading.save();

    config.lastSeen = new Date();
    config.totalReadings += 1;
    config.isActive = true;
    await config.save();

    await checkAndCreateAlerts(reading, config);

    res.status(201).json({ success: true, id: reading._id, timestamp: reading.timestamp });
  } catch (err) {
    console.error('POST /data error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/data — paginated list of readings
router.get('/data', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 100, 1000);
    const from = req.query.from ? new Date(req.query.from) : null;
    const to = req.query.to ? new Date(req.query.to) : null;

    const filter = {};
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = from;
      if (to) filter.timestamp.$lte = to;
    }

    const readings = await SensorReading.find(filter)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    res.json(readings.reverse());
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/data/latest — most recent reading
router.get('/data/latest', async (req, res) => {
  try {
    const reading = await SensorReading.findOne().sort({ timestamp: -1 }).lean();
    if (!reading) return res.status(404).json({ error: 'No readings yet' });
    res.json(reading);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/data/stats?hours=24 — aggregated statistics
router.get('/data/stats', async (req, res) => {
  try {
    const hours = parseInt(req.query.hours) || 24;
    const since = new Date(Date.now() - hours * 3600 * 1000);

    const [agg] = await SensorReading.aggregate([
      { $match: { timestamp: { $gte: since } } },
      {
        $group: {
          _id: null,
          avgTemp: { $avg: '$temperature' },
          minTemp: { $min: '$temperature' },
          maxTemp: { $max: '$temperature' },
          avgHumidity: { $avg: '$humidity' },
          minHumidity: { $min: '$humidity' },
          maxHumidity: { $max: '$humidity' },
          avgSoil: { $avg: '$soilMoisture' },
          minSoil: { $min: '$soilMoisture' },
          maxSoil: { $max: '$soilMoisture' },
          avgSoilPct: { $avg: '$soilMoisturePercent' },
          fanOnCount: { $sum: { $cond: ['$fan', 1, 0] } },
          pumpOnCount: { $sum: { $cond: ['$pump', 1, 0] } },
          total: { $sum: 1 },
        },
      },
    ]);

    if (!agg) return res.json({ period: `${hours}h`, noData: true });

    res.json({
      period: `${hours}h`,
      temperature: {
        avg: Math.round(agg.avgTemp * 10) / 10,
        min: Math.round(agg.minTemp * 10) / 10,
        max: Math.round(agg.maxTemp * 10) / 10,
      },
      humidity: {
        avg: Math.round(agg.avgHumidity * 10) / 10,
        min: Math.round(agg.minHumidity * 10) / 10,
        max: Math.round(agg.maxHumidity * 10) / 10,
      },
      soilMoisture: {
        avg: Math.round(agg.avgSoil),
        min: Math.round(agg.minSoil),
        max: Math.round(agg.maxSoil),
        avgPercent: Math.round(agg.avgSoilPct),
      },
      fanRuntime: Math.round((agg.fanOnCount / agg.total) * 100),
      pumpRuntime: Math.round((agg.pumpOnCount / agg.total) * 100),
      totalReadings: agg.total,
    });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/data/chart?hours=24 — time-bucketed data for charts
router.get('/data/chart', async (req, res) => {
  try {
    const hours = parseInt(req.query.hours) || 24;
    const since = new Date(Date.now() - hours * 3600 * 1000);

    // For short windows return raw readings; otherwise bucket by interval
    if (hours <= 3) {
      const readings = await SensorReading.find({ timestamp: { $gte: since } })
        .sort({ timestamp: 1 })
        .select('temperature humidity soilMoisture soilMoisturePercent fan pump timestamp')
        .lean();
      return res.json(readings);
    }

    const bucketMs = hours <= 24 ? 15 * 60 * 1000 : 60 * 60 * 1000;

    const data = await SensorReading.aggregate([
      { $match: { timestamp: { $gte: since } } },
      {
        $group: {
          _id: {
            $toDate: {
              $subtract: [
                { $toLong: '$timestamp' },
                { $mod: [{ $toLong: '$timestamp' }, bucketMs] },
              ],
            },
          },
          temperature: { $avg: '$temperature' },
          humidity: { $avg: '$humidity' },
          soilMoisture: { $avg: '$soilMoisture' },
          soilMoisturePercent: { $avg: '$soilMoisturePercent' },
          fanOn: { $max: { $cond: ['$fan', 1, 0] } },
          pumpOn: { $max: { $cond: ['$pump', 1, 0] } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          timestamp: '$_id',
          temperature: { $round: ['$temperature', 1] },
          humidity: { $round: ['$humidity', 1] },
          soilMoisture: { $round: ['$soilMoisture', 0] },
          soilMoisturePercent: { $round: ['$soilMoisturePercent', 0] },
          fanOn: 1,
          pumpOn: 1,
          count: 1,
        },
      },
    ]);

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/alerts?active=true&limit=20
router.get('/alerts', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const filter = req.query.active === 'true' ? { isResolved: false } : {};
    const alerts = await Alert.find(filter).sort({ timestamp: -1 }).limit(limit).lean();
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/alerts/:id/resolve
router.patch('/alerts/:id/resolve', async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { isResolved: true, resolvedAt: new Date() },
      { new: true }
    );
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    res.json(alert);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/thresholds — lightweight endpoint for ESP32 to fetch thresholds
router.get('/thresholds', async (req, res) => {
  try {
    const config = await getDeviceConfig();
    res.json({
      tempThreshold: config.temperatureThreshold,
      soilThreshold: config.soilMoistureThreshold,
      humidityThreshold: config.humidityThreshold,
    });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/config
router.get('/config', async (req, res) => {
  try {
    const config = await getDeviceConfig();
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/config — update thresholds and device info
router.put('/config', async (req, res) => {
  try {
    const { name, location, temperatureThreshold, humidityThreshold, soilMoistureThreshold } =
      req.body;
    const config = await getDeviceConfig();

    if (name !== undefined) config.name = String(name).trim();
    if (location !== undefined) config.location = String(location).trim();
    if (temperatureThreshold !== undefined)
      config.temperatureThreshold = parseFloat(temperatureThreshold);
    if (humidityThreshold !== undefined)
      config.humidityThreshold = parseFloat(humidityThreshold);
    if (soilMoistureThreshold !== undefined)
      config.soilMoistureThreshold = parseInt(soilMoistureThreshold, 10);

    await config.save();
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/health — system health summary
router.get('/health', async (req, res) => {
  try {
    const config = await getDeviceConfig();
    const activeAlerts = await Alert.countDocuments({ isResolved: false });

    const now = Date.now();
    const lastSeenMs = config.lastSeen ? now - new Date(config.lastSeen).getTime() : null;
    const isOnline = lastSeenMs !== null && lastSeenMs < 300_000;

    res.json({
      status: isOnline ? 'online' : 'offline',
      lastSeen: config.lastSeen,
      lastSeenAgo: lastSeenMs,
      totalReadings: config.totalReadings,
      activeAlerts,
      deviceName: config.name,
    });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
