import { formatDistanceToNow } from 'date-fns';

export default function SystemStatus({ health, config }) {
  const isOnline = health?.status === 'online';
  const lastSeen = health?.lastSeen ? new Date(health.lastSeen) : null;

  return (
    <div className="system-card">
      <div className="system-card__header">
        <span className="system-card__label">System Status</span>
        <span className={`status-dot ${isOnline ? 'status-dot--online' : 'status-dot--offline'}`} />
      </div>

      <div className="system-card__rows">
        <StatusRow
          label="ESP32"
          value={isOnline ? 'Online' : 'Offline'}
          valueClass={isOnline ? 'val--green' : 'val--red'}
        />
        <StatusRow
          label="Last Seen"
          value={lastSeen ? formatDistanceToNow(lastSeen, { addSuffix: true }) : 'Never'}
        />
        <StatusRow
          label="Total Readings"
          value={health?.totalReadings?.toLocaleString() ?? '0'}
        />
        <StatusRow
          label="Active Alerts"
          value={health?.activeAlerts ?? 0}
          valueClass={health?.activeAlerts > 0 ? 'val--yellow' : 'val--green'}
        />
        <StatusRow
          label="Location"
          value={config?.location ?? '—'}
        />
      </div>
    </div>
  );
}

function StatusRow({ label, value, valueClass = '' }) {
  return (
    <div className="status-row">
      <span className="status-row__label">{label}</span>
      <span className={`status-row__value ${valueClass}`}>{value}</span>
    </div>
  );
}
