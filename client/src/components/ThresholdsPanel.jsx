import { useState, useEffect } from 'react';

export default function ThresholdsPanel({ config, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    name: '',
    location: '',
    temperatureThreshold: '',
    humidityThreshold: '',
    soilMoistureThreshold: '',
  });

  useEffect(() => {
    if (config) {
      setForm({
        name: config.name ?? '',
        location: config.location ?? '',
        temperatureThreshold: config.temperatureThreshold ?? '',
        humidityThreshold: config.humidityThreshold ?? '',
        soilMoistureThreshold: config.soilMoistureThreshold ?? '',
      });
    }
  }, [config]);

  const handleSave = async () => {
    setSaving(true);
    const result = await onUpdate({
      name: form.name,
      location: form.location,
      temperatureThreshold: parseFloat(form.temperatureThreshold),
      humidityThreshold: parseFloat(form.humidityThreshold),
      soilMoistureThreshold: parseInt(form.soilMoistureThreshold, 10),
    });
    setSaving(false);
    if (result) {
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  const soilPct = config
    ? Math.round((1 - config.soilMoistureThreshold / 4095) * 100)
    : '—';

  return (
    <div className="panel">
      <div className="panel__header">
        <h2 className="panel__title">Thresholds & Config</h2>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {saved && <span className="save-confirm">Saved ✓</span>}
          {!editing ? (
            <button className="btn btn--sm btn--outline" onClick={() => setEditing(true)}>
              Edit
            </button>
          ) : (
            <>
              <button className="btn btn--sm btn--ghost" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button className="btn btn--sm btn--primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="panel__body">
        {editing ? (
          <div className="threshold-form">
            <div className="form-group">
              <label className="form-label">Device Name</label>
              <input
                className="form-input"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input
                className="form-input"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                Fan ON above (°C)
                <span className="form-hint">Fan activates when temperature exceeds this</span>
              </label>
              <input
                className="form-input"
                type="number"
                step="0.5"
                min="0"
                max="60"
                value={form.temperatureThreshold}
                onChange={(e) => setForm((p) => ({ ...p, temperatureThreshold: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                Pump ON above (ADC raw)
                <span className="form-hint">
                  Higher = drier. Current: ≈{Math.round((1 - form.soilMoistureThreshold / 4095) * 100)}% moisture
                </span>
              </label>
              <input
                className="form-input"
                type="number"
                step="50"
                min="0"
                max="4095"
                value={form.soilMoistureThreshold}
                onChange={(e) => setForm((p) => ({ ...p, soilMoistureThreshold: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                Humidity alert above (%)
              </label>
              <input
                className="form-input"
                type="number"
                step="1"
                min="0"
                max="100"
                value={form.humidityThreshold}
                onChange={(e) => setForm((p) => ({ ...p, humidityThreshold: e.target.value }))}
              />
            </div>
          </div>
        ) : (
          <div className="threshold-list">
            {config ? (
              <>
                <ThresholdRow
                  icon="🌡️"
                  label="Fan ON above"
                  value={`${config.temperatureThreshold}°C`}
                  note="Temperature threshold"
                />
                <ThresholdRow
                  icon="🌱"
                  label="Pump ON when soil ADC >"
                  value={`${config.soilMoistureThreshold} (~${soilPct}% moisture)`}
                  note="Soil dryness threshold"
                />
                <ThresholdRow
                  icon="💧"
                  label="Humidity alert above"
                  value={`${config.humidityThreshold}%`}
                  note="Humidity threshold"
                />
                <ThresholdRow
                  icon="📍"
                  label="Location"
                  value={config.location}
                  note=""
                />
              </>
            ) : (
              <div className="threshold-empty">No config loaded</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ThresholdRow({ icon, label, value, note }) {
  return (
    <div className="threshold-row">
      <span className="threshold-row__icon">{icon}</span>
      <div className="threshold-row__body">
        <span className="threshold-row__label">{label}</span>
        {note && <span className="threshold-row__note">{note}</span>}
      </div>
      <span className="threshold-row__value">{value}</span>
    </div>
  );
}
