import { useState } from 'react';
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { format } from 'date-fns';

const TIME_RANGES = [
  { label: '2H', hours: 2 },
  { label: '6H', hours: 6 },
  { label: '24H', hours: 24 },
  { label: '7D', hours: 168 },
];

const LINES = [
  { key: 'temperature', label: 'Temperature', color: 'var(--color-orange)', unit: '°C', yAxis: 'left' },
  { key: 'humidity', label: 'Humidity', color: 'var(--color-blue)', unit: '%', yAxis: 'right' },
  { key: 'soilMoisturePercent', label: 'Soil Moisture', color: 'var(--color-green)', unit: '%', yAxis: 'right' },
];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__time">
        {label ? format(new Date(label), 'MMM d, HH:mm') : ''}
      </p>
      {payload.map((entry) => {
        const line = LINES.find((l) => l.key === entry.dataKey);
        return (
          <div key={entry.dataKey} className="chart-tooltip__row">
            <span className="chart-tooltip__dot" style={{ background: entry.color }} />
            <span className="chart-tooltip__label">{line?.label ?? entry.dataKey}</span>
            <span className="chart-tooltip__value">
              {entry.value !== null && entry.value !== undefined
                ? `${Number(entry.value).toFixed(1)}${line?.unit ?? ''}`
                : '—'}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function CustomLegend({ visibleLines, onToggle }) {
  return (
    <div className="chart-legend">
      {LINES.map((line) => (
        <button
          key={line.key}
          className={`legend-btn ${visibleLines[line.key] ? 'legend-btn--active' : 'legend-btn--muted'}`}
          onClick={() => onToggle(line.key)}
          style={{ '--accent': line.color }}
        >
          <span className="legend-btn__dot" />
          {line.label}
        </button>
      ))}
    </div>
  );
}

export default function SensorChart({ data, hours, onHoursChange }) {
  const [visibleLines, setVisibleLines] = useState({
    temperature: true,
    humidity: true,
    soilMoisturePercent: true,
  });

  const toggleLine = (key) =>
    setVisibleLines((prev) => ({ ...prev, [key]: !prev[key] }));

  const formatTick = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    return hours <= 6 ? format(d, 'HH:mm') : hours <= 24 ? format(d, 'HH:mm') : format(d, 'MM/dd');
  };

  const isEmpty = !data || data.length === 0;

  return (
    <div className="chart-card">
      <div className="chart-card__header">
        <h2 className="chart-card__title">Sensor Trends</h2>
        <div className="chart-card__controls">
          <CustomLegend visibleLines={visibleLines} onToggle={toggleLine} />
          <div className="time-range">
            {TIME_RANGES.map(({ label, hours: h }) => (
              <button
                key={h}
                className={`time-btn ${hours === h ? 'time-btn--active' : ''}`}
                onClick={() => onHoursChange(h)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="chart-card__body">
        {isEmpty ? (
          <div className="chart-empty">
            <span>No data for this time range yet.</span>
            <span className="chart-empty__hint">Send data from your ESP32 to see trends.</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="timestamp"
                tickFormatter={formatTick}
                tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
                axisLine={{ stroke: 'var(--border)' }}
                tickLine={false}
                minTickGap={40}
              />
              {/* Left Y-axis: Temperature */}
              <YAxis
                yAxisId="left"
                domain={['auto', 'auto']}
                tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}°`}
                width={36}
              />
              {/* Right Y-axis: Humidity / Soil % */}
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 100]}
                tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}%`}
                width={36}
              />
              <Tooltip content={<CustomTooltip />} />

              {LINES.map((line) =>
                visibleLines[line.key] ? (
                  <Line
                    key={line.key}
                    yAxisId={line.yAxis}
                    type="monotone"
                    dataKey={line.key}
                    stroke={line.color}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    isAnimationActive={false}
                    connectNulls
                  />
                ) : null
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
