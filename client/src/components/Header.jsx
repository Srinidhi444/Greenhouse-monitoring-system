import { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';

export default function Header({ health, config, lastUpdated, loading }) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const isOnline = health?.status === 'online';
  const deviceName = config?.name || 'Greenhouse';

  const updatedLabel = lastUpdated
    ? formatDistanceToNow(lastUpdated, { addSuffix: true })
    : 'Never';

  return (
    <header className="header">
      <div className="header__left">
        <div className="header__brand">
          <span className="header__leaf">🌿</span>
          <div>
            <h1 className="header__title">GreenSense</h1>
            <span className="header__subtitle">{deviceName}</span>
          </div>
        </div>
      </div>

      <div className="header__center">
        <div className="header__clock">
          {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </div>
        <div className="header__date">
          {now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
        </div>
      </div>

      <div className="header__right">
        <div className="header__meta">
          <span className="header__updated">
            {loading ? 'Fetching…' : `Updated ${updatedLabel}`}
          </span>
          {health && (
            <span className="header__readings">
              {health.totalReadings?.toLocaleString()} readings
            </span>
          )}
        </div>
        <div className={`status-pill ${isOnline ? 'status-pill--online' : 'status-pill--offline'}`}>
          <span className="status-pill__dot" />
          {isOnline ? 'ESP32 Online' : 'ESP32 Offline'}
        </div>
      </div>
    </header>
  );
}
