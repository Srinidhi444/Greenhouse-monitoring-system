import { useState, useEffect, useCallback } from 'react';
import { api } from './api';
import Header from './components/Header';
import StatCard from './components/StatCard';
import DeviceCard from './components/DeviceCard';
import SensorChart from './components/SensorChart';
import AlertsPanel from './components/AlertsPanel';
import RecentReadings from './components/RecentReadings';
import ThresholdsPanel from './components/ThresholdsPanel';
import SystemStatus from './components/SystemStatus';

const POLL_INTERVAL = 10_000; // 10 seconds

export default function App() {
  const [latest, setLatest] = useState(null);
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [recentReadings, setRecentReadings] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [health, setHealth] = useState(null);
  const [config, setConfig] = useState(null);
  const [chartHours, setChartHours] = useState(24);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState(false);

  const fetchAll = useCallback(async () => {
    const [latestData, statsData, chartDataResult, readings, alertsData, healthData, configData] =
      await Promise.all([
        api.getLatest(),
        api.getStats(24),
        api.getChartData(chartHours),
        api.getRecentReadings(12),
        api.getAlerts(15),
        api.getHealth(),
        api.getConfig(),
      ]);

    if (!healthData && !latestData) {
      setError(true);
    } else {
      setError(false);
    }

    if (latestData) setLatest(latestData);
    if (statsData && !statsData.noData) setStats(statsData);
    if (chartDataResult) setChartData(chartDataResult);
    if (readings) setRecentReadings(readings.slice().reverse());
    if (alertsData) setAlerts(alertsData);
    if (healthData) setHealth(healthData);
    if (configData) setConfig(configData);

    setLastUpdated(new Date());
    setLoading(false);
  }, [chartHours]);

  // Initial fetch + polling
  useEffect(() => {
    fetchAll();
    const id = setInterval(fetchAll, POLL_INTERVAL);
    return () => clearInterval(id);
  }, [fetchAll]);

  // Re-fetch chart when time range changes
  useEffect(() => {
    api.getChartData(chartHours).then((d) => {
      if (d) setChartData(d);
    });
  }, [chartHours]);

  const handleResolveAlert = async (id) => {
    const updated = await api.resolveAlert(id);
    if (updated) {
      setAlerts((prev) =>
        prev.map((a) => (a._id === id ? { ...a, isResolved: true, resolvedAt: updated.resolvedAt } : a))
      );
    }
  };

  const handleUpdateConfig = async (updates) => {
    const updated = await api.updateConfig(updates);
    if (updated) setConfig(updated);
    return updated;
  };

  // Derive status from latest reading vs thresholds
  const getStatus = (value, threshold, mode = 'above') => {
    if (value === null || value === undefined || !threshold) return 'normal';
    if (mode === 'above') {
      if (value >= threshold + 5) return 'critical';
      if (value >= threshold) return 'warning';
    } else {
      if (value <= threshold - 5) return 'critical';
      if (value <= threshold) return 'warning';
    }
    return 'normal';
  };

  const tempStatus = latest && config
    ? getStatus(latest.temperature, config.temperatureThreshold)
    : 'normal';

  const soilStatus = latest && config
    ? getStatus(latest.soilMoisture, config.soilMoistureThreshold)
    : 'normal';

  const humidityStatus = latest && config
    ? getStatus(latest.humidity, config.humidityThreshold)
    : 'normal';

  const sparklineData = chartData.slice(-30);

  if (error && loading) {
    return (
      <div className="app">
        <div className="error-screen">
          <div className="error-icon">⚡</div>
          <h2>Cannot reach the server</h2>
          <p>Make sure the backend is running on port 5000 and MongoDB is connected.</p>
          <button className="btn btn--primary" onClick={fetchAll}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <Header
        health={health}
        config={config}
        lastUpdated={lastUpdated}
        loading={loading}
      />

      <main className="main">
        {loading ? (
          <div className="loading-grid">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton-card" />
            ))}
          </div>
        ) : (
          <>
            {/* ── Stat cards row ── */}
            <section className="stats-row">
              <StatCard
                label="Temperature"
                value={latest?.temperature}
                unit="°C"
                precision={1}
                status={tempStatus}
                color="orange"
                stats={stats?.temperature}
                sparklineData={sparklineData}
                sparklineKey="temperature"
                icon={<TempIcon />}
              />
              <StatCard
                label="Humidity"
                value={latest?.humidity}
                unit="%"
                precision={0}
                status={humidityStatus}
                color="blue"
                stats={stats?.humidity}
                sparklineData={sparklineData}
                sparklineKey="humidity"
                icon={<HumidityIcon />}
              />
              <StatCard
                label="Soil Moisture"
                value={latest?.soilMoisturePercent}
                unit="%"
                precision={0}
                status={soilStatus}
                color="green"
                stats={stats ? {
                  avg: stats.soilMoisture.avgPercent,
                  min: Math.round((1 - stats.soilMoisture.max / 4095) * 100),
                  max: Math.round((1 - stats.soilMoisture.min / 4095) * 100),
                } : null}
                sparklineData={sparklineData}
                sparklineKey="soilMoisturePercent"
                icon={<SoilIcon />}
                lowerIsBetter
              />
              <SystemStatus health={health} config={config} />
            </section>

            {/* ── Devices + Chart ── */}
            <section className="middle-row">
              <div className="devices-col">
                <h2 className="section-title">Devices</h2>
                <div className="devices-grid">
                  <DeviceCard
                    name="Cooling Fan"
                    isOn={latest?.fan ?? false}
                    runtime={stats?.fanRuntime}
                    trigger={
                      latest?.fan
                        ? `Temp ${latest?.temperature}°C > ${config?.temperatureThreshold}°C`
                        : 'Within range'
                    }
                    icon={<FanIcon spinning={latest?.fan} />}
                    color="blue"
                  />
                  <DeviceCard
                    name="Water Pump"
                    isOn={latest?.pump ?? false}
                    runtime={stats?.pumpRuntime}
                    trigger={
                      latest?.pump
                        ? `Soil dry (${latest?.soilMoisturePercent}%)`
                        : 'Soil adequate'
                    }
                    icon={<PumpIcon />}
                    color="green"
                  />
                </div>
              </div>

              <div className="chart-col">
                <SensorChart
                  data={chartData}
                  hours={chartHours}
                  onHoursChange={setChartHours}
                />
              </div>
            </section>

            {/* ── Alerts + Thresholds ── */}
            <section className="panels-row">
              <AlertsPanel alerts={alerts} onResolve={handleResolveAlert} />
              <ThresholdsPanel config={config} onUpdate={handleUpdateConfig} />
            </section>

            {/* ── Recent readings table ── */}
            <section className="table-section">
              <RecentReadings readings={recentReadings} config={config} />
            </section>
          </>
        )}
      </main>
    </div>
  );
}

// ─── Inline SVG Icons ──────────────────────────────────────────────────────

function TempIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
    </svg>
  );
}

function HumidityIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
    </svg>
  );
}

function SoilIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22V12" />
      <path d="M5 12H2a10 10 0 0 0 20 0h-3" />
      <path d="M8 5.07A11 11 0 0 1 12 5c1.93 0 3.73.52 5.27 1.43" />
      <path d="M6.05 7.05A7.5 7.5 0 0 0 12 5c1.6 0 3.07.49 4.28 1.33" />
    </svg>
  );
}

function FanIcon({ spinning }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ animation: spinning ? 'spin 1.5s linear infinite' : 'none' }}
    >
      <path d="M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618l1.45-5.412z" />
      <circle cx="12" cy="12" r="1" />
    </svg>
  );
}

function PumpIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2h8" />
      <path d="M6 8h12" />
      <path d="M5 8v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8" />
      <path d="M12 8v12" />
    </svg>
  );
}
