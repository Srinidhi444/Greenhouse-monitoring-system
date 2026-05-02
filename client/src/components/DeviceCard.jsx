export default function DeviceCard({ name, isOn, runtime, trigger, icon, color = 'blue' }) {
  return (
    <div className={`device-card device-card--${isOn ? 'on' : 'off'}`}>
      <div className="device-card__header">
        <div className={`device-card__icon device-card__icon--${color}`}>{icon}</div>
        <div className="device-card__name">{name}</div>
        <div className={`device-card__badge ${isOn ? 'badge--on' : 'badge--off'}`}>
          {isOn ? 'ON' : 'OFF'}
        </div>
      </div>

      <div className={`device-card__indicator ${isOn ? 'indicator--active' : 'indicator--idle'}`}>
        <span className="indicator__dot" />
        <span className="indicator__label">{isOn ? 'Running' : 'Standby'}</span>
      </div>

      <p className="device-card__trigger">{trigger}</p>

      {runtime !== undefined && runtime !== null && (
        <div className="device-card__runtime">
          <div className="runtime-bar">
            <div
              className="runtime-bar__fill"
              style={{ width: `${Math.min(runtime, 100)}%` }}
            />
          </div>
          <span className="runtime-label">{runtime}% runtime (24h)</span>
        </div>
      )}
    </div>
  );
}
