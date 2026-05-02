const BASE = '/api';

async function req(path, options = {}) {
  try {
    const res = await fetch(`${BASE}${path}`, options);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export const api = {
  getLatest: () => req('/data/latest'),
  getStats: (hours = 24) => req(`/data/stats?hours=${hours}`),
  getChartData: (hours = 24) => req(`/data/chart?hours=${hours}`),
  getRecentReadings: (limit = 12) => req(`/data?limit=${limit}`),
  getAlerts: (limit = 15) => req(`/alerts?limit=${limit}`),
  getHealth: () => req('/health'),
  getConfig: () => req('/config'),

  updateConfig: (body) =>
    req('/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),

  resolveAlert: (id) => req(`/alerts/${id}/resolve`, { method: 'PATCH' }),
};
