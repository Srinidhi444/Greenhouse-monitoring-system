# Greenhouse Monitoring Dashboard

A smart greenhouse monitoring and alert dashboard built with:
- **Backend**: Node.js, Express, MongoDB, Mongoose
- **Frontend**: React + Vite
- **Dashboard features**: live sensor data, historical charts, device status, alerts, thresholds, and system health

## What this project does

This project provides a greenhouse monitoring system that:
- receives sensor telemetry from devices like ESP32
- stores sensor readings in MongoDB
- computes live statistics and chart data for the dashboard
- generates alerts when temperature, humidity, or soil moisture thresholds are breached
- exposes a configuration endpoint for dashboard threshold updates
- serves a modern React dashboard UI for monitoring greenhouse conditions

## Key components

### Backend

- `server.js`
  - starts an Express server on `PORT` (default `5000`)
  - connects to MongoDB via `mongoose`
  - serves API routes from `routes/api.js`
  - serves static assets from `public/`

- `routes/api.js`
  - `POST /api/data` — ingest new sensor readings from devices
  - `GET /api/data/latest` — fetch latest reading
  - `GET /api/data` — fetch recent readings list
  - `GET /api/data/stats` — aggregate statistics over a time window
  - `GET /api/data/chart` — time-series data for charts
  - `GET /api/alerts` — alert list
  - `PATCH /api/alerts/:id/resolve` — resolve an alert
  - `GET /api/config` and `PUT /api/config` — read/update greenhouse config
  - `GET /api/health` — service status and device health
  - `GET /api/thresholds` — lightweight threshold endpoint for devices

- `models/`
  - `SensorReading.js` — temperature, humidity, soil moisture, pump/fan state, heat index, and timestamp
  - `DeviceConfig.js` — greenhouse metadata, thresholds, last seen time, and active status
  - `Alert.js` — alert type, severity, message, trigger value, threshold, and resolution state

### Frontend

- `client/` is a Vite + React app using:
  - `react`, `react-dom`
  - `recharts` for charts
  - `date-fns` for date handling

- `client/src/App.jsx`
  - polls the backend every 10 seconds
  - loads latest data, stats, chart data, alerts, health, and config
  - renders status cards, device cards, charts, alerts, and threshold controls

- `client/src/api.js`
  - wraps dashboard API calls used by the React app

## How to run

1. Install backend dependencies:
   ```bash
   npm install
   ```

2. Install frontend dependencies:
   ```bash
   cd client
   npm install
   cd ..
   ```

3. Configure environment variables in a `.env` file (optional):
   ```text
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/greenhouse
   ```

4. Start the app:
   - backend only:
     ```bash
     npm start
     ```
   - development with auto-reload and frontend dev server:
     ```bash
     npm run dev:full
     ```

5. Open the dashboard in your browser at the address shown by Vite or the Express server.

## Notes

- The backend also supports ESP32-style ingestion without the `/api` prefix by mounting the router at the root.
- The dashboard is built to work both with `public/` static assets and the `client/` Vite app.
- MongoDB is required for storing sensor readings, configuration, and alerts.

## Project structure

- `server.js` — main Express application
- `routes/api.js` — API endpoints for data, config, alerts, and health
- `models/` — MongoDB schemas for readings, config, and alerts
- `client/` — React/Vite dashboard frontend
- `public/` — static assets and fallback HTML for production serving
