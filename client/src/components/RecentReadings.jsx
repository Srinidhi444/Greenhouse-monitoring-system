import { format } from 'date-fns';

function ValueCell({ value, unit, threshold, mode = 'above', precision = 1 }) {
  let cls = '';
  if (value !== null && value !== undefined && threshold) {
    if (mode === 'above' && value > threshold) cls = 'cell--warn';
    if (mode === 'above' && value > threshold + 5) cls = 'cell--critical';
    if (mode === 'below' && value < threshold) cls = 'cell--warn';
  }
  return (
    <td className={`td-mono ${cls}`}>
      {value !== null && value !== undefined ? `${Number(value).toFixed(precision)}${unit}` : '—'}
    </td>
  );
}

export default function RecentReadings({ readings, config }) {
  if (!readings || readings.length === 0) {
    return (
      <div className="table-card">
        <div className="table-card__header">
          <h2 className="table-card__title">Recent Readings</h2>
        </div>
        <div className="table-empty">
          No readings yet. Send data from your ESP32 to see them here.
        </div>
      </div>
    );
  }

  const rows = [...readings].reverse().slice(0, 12);

  return (
    <div className="table-card">
      <div className="table-card__header">
        <h2 className="table-card__title">Recent Readings</h2>
        <span className="table-card__count">{rows.length} entries</span>
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Temp (°C)</th>
              <th>Humidity (%)</th>
              <th>Soil ADC</th>
              <th>Moisture %</th>
              <th>Heat Index</th>
              <th>Fan</th>
              <th>Pump</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r._id}>
                <td className="td-mono td-time">
                  {r.timestamp ? format(new Date(r.timestamp), 'MMM d, HH:mm:ss') : '—'}
                </td>
                <ValueCell
                  value={r.temperature}
                  unit="°C"
                  threshold={config?.temperatureThreshold}
                  precision={1}
                />
                <ValueCell
                  value={r.humidity}
                  unit="%"
                  threshold={config?.humidityThreshold}
                  precision={0}
                />
                <ValueCell
                  value={r.soilMoisture}
                  unit=""
                  threshold={config?.soilMoistureThreshold}
                  precision={0}
                />
                <td className="td-mono">{r.soilMoisturePercent ?? '—'}%</td>
                <td className="td-mono">{r.heatIndex?.toFixed(1) ?? '—'}°C</td>
                <td>
                  <span className={`device-badge ${r.fan ? 'device-badge--on' : 'device-badge--off'}`}>
                    {r.fan ? 'ON' : 'OFF'}
                  </span>
                </td>
                <td>
                  <span className={`device-badge ${r.pump ? 'device-badge--on' : 'device-badge--off'}`}>
                    {r.pump ? 'ON' : 'OFF'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
