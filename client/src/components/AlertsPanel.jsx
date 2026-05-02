import { formatDistanceToNow } from 'date-fns';

const ALERT_META = {
  temperature_high: { label: 'High Temperature', icon: '🌡️' },
  temperature_low: { label: 'Low Temperature', icon: '❄️' },
  humidity_high: { label: 'High Humidity', icon: '💧' },
  humidity_low: { label: 'Low Humidity', icon: '🏜️' },
  soil_dry: { label: 'Dry Soil', icon: '🌱' },
  device_offline: { label: 'Device Offline', icon: '📡' },
};

export default function AlertsPanel({ alerts, onResolve }) {
  const active = alerts.filter((a) => !a.isResolved);
  const resolved = alerts.filter((a) => a.isResolved).slice(0, 5);

  return (
    <div className="panel">
      <div className="panel__header">
        <h2 className="panel__title">Alerts</h2>
        {active.length > 0 && (
          <span className="panel__badge panel__badge--danger">{active.length} active</span>
        )}
      </div>

      <div className="panel__body">
        {active.length === 0 && (
          <div className="alert-empty">
            <span className="alert-empty__icon">✓</span>
            <span>All clear — no active alerts</span>
          </div>
        )}

        {active.map((alert) => {
          const meta = ALERT_META[alert.type] || { label: alert.type, icon: '⚠️' };
          return (
            <div key={alert._id} className={`alert-item alert-item--${alert.severity}`}>
              <div className="alert-item__left">
                <span className="alert-item__icon">{meta.icon}</span>
                <div className="alert-item__body">
                  <div className="alert-item__label">{meta.label}</div>
                  <div className="alert-item__message">{alert.message}</div>
                  <div className="alert-item__time">
                    {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
                  </div>
                </div>
              </div>
              <button
                className="btn btn--sm btn--ghost"
                onClick={() => onResolve(alert._id)}
              >
                Resolve
              </button>
            </div>
          );
        })}

        {resolved.length > 0 && (
          <>
            <p className="panel__section-label">Recently Resolved</p>
            {resolved.map((alert) => {
              const meta = ALERT_META[alert.type] || { label: alert.type, icon: '✓' };
              return (
                <div key={alert._id} className="alert-item alert-item--resolved">
                  <span className="alert-item__icon">{meta.icon}</span>
                  <div className="alert-item__body">
                    <div className="alert-item__label">{meta.label}</div>
                    <div className="alert-item__time">
                      Resolved{' '}
                      {alert.resolvedAt
                        ? formatDistanceToNow(new Date(alert.resolvedAt), { addSuffix: true })
                        : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
