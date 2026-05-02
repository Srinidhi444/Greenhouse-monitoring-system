import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts';

const COLOR_MAP = {
  orange: 'var(--color-orange)',
  blue: 'var(--color-blue)',
  green: 'var(--color-green)',
  red: 'var(--color-red)',
};

const STATUS_LABEL = {
  normal: 'Normal',
  warning: 'Warning',
  critical: 'Critical',
};

export default function StatCard({
  label,
  value,
  unit,
  precision = 1,
  status = 'normal',
  color = 'green',
  stats = null,
  sparklineData = [],
  sparklineKey,
  icon,
  lowerIsBetter = false,
}) {
  const accent = COLOR_MAP[color] || COLOR_MAP.green;
  const displayValue =
    value !== null && value !== undefined ? Number(value).toFixed(precision) : '—';

  return (
    <div className={`stat-card stat-card--${status}`}>
      <div className="stat-card__top">
        <div className="stat-card__icon-wrap" style={{ color: accent }}>
          {icon}
        </div>
        <div className="stat-card__label-row">
          <span className="stat-card__label">{label}</span>
          <span className={`badge badge--${status}`}>{STATUS_LABEL[status]}</span>
        </div>
      </div>

      <div className="stat-card__value-row">
        <span className="stat-card__value" style={{ color: accent }}>
          {displayValue}
        </span>
        <span className="stat-card__unit">{unit}</span>
      </div>

      {sparklineData.length > 2 && (
        <div className="stat-card__sparkline">
          <ResponsiveContainer width="100%" height={44}>
            <AreaChart data={sparklineData} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={`grad-${sparklineKey}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={accent} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={accent} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="sparkline-tooltip">
                      {Number(payload[0].value).toFixed(precision)}
                      {unit}
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey={sparklineKey}
                stroke={accent}
                strokeWidth={1.5}
                fill={`url(#grad-${sparklineKey})`}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {stats && (
        <div className="stat-card__stats">
          <div className="stat-mini">
            <span className="stat-mini__label">Avg</span>
            <span className="stat-mini__val">
              {stats.avg?.toFixed(precision)}
              {unit}
            </span>
          </div>
          <div className="stat-mini">
            <span className="stat-mini__label">Min</span>
            <span className="stat-mini__val">
              {stats.min?.toFixed(precision)}
              {unit}
            </span>
          </div>
          <div className="stat-mini">
            <span className="stat-mini__label">Max</span>
            <span className="stat-mini__val">
              {stats.max?.toFixed(precision)}
              {unit}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
