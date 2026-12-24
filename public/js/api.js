// Unified API client for Christmas Gift World (HttpOnly session cookies)

async function request(url, opts = {}) {
  const isForm = opts.body instanceof FormData;
  const headers = isForm
    ? { ...(opts.headers || {}) }
    : { 'Content-Type': 'application/json', ...(opts.headers || {}) };

  const res = await fetch(url, {
    credentials: 'same-origin',
    ...opts,
    headers,
    body: opts.body && !isForm && typeof opts.body !== 'string'
      ? JSON.stringify(opts.body)
      : opts.body
  });

  let data = null;
  try { data = await res.json(); } catch {}

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  // Player auth
  me: () => request('/api/auth/me'),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  // Personal House
  getMyHouse: () => request('/api/house/me'),
  saveMyHouse: (payload) => request('/api/house/me', { method: 'PUT', body: payload }),

  // Gifts & Search
  listGifts: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.area) qs.set('area', params.area);
    if (params.q) qs.set('q', params.q);
    const qstr = qs.toString();
    return request(`/api/gifts${qstr ? '?' + qstr : ''}`);
  },
  getGift: (id) => request(`/api/gifts/${encodeURIComponent(id)}`),

  // Player lookup & directory
  lookupPlayer: (email) => request(`/api/players/lookup?email=${encodeURIComponent(email)}`),
  playerDirectory: () => request('/api/players/directory'),

  // Deliveries & Notifications
  sendDelivery: (payload) => request('/api/deliveries', { method: 'POST', body: payload }),
  receivedDeliveries: () => request('/api/deliveries/received'),
  sentDeliveries: () => request('/api/deliveries/sent'),
  openDelivery: (id) => request(`/api/deliveries/${encodeURIComponent(id)}/open`, { method: 'POST' }),
  notifications: () => request('/api/notifications'),
  readAllNotifications: () => request('/api/notifications/read-all', { method: 'POST' }),
  readNotification: (id) => request(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }),

  // Admin auth (completely separate session cookie)
  adminMe: () => request('/api/admin/me'),
  adminLogin: (payload) => request('/api/admin/login', { method: 'POST', body: payload }),
  adminLogout: () => request('/api/admin/logout', { method: 'POST' }),

  // Protected Admin operations
  adminOverview: () => request('/api/admin/overview'),
  adminListGifts: () => request('/api/admin/gifts'),
  adminUploadModel: (file) => {
    const fd = new FormData();
    fd.append('model', file);
    return request('/api/admin/gifts/upload-model', { method: 'POST', body: fd });
  },
  adminCreateGift: (payload) => request('/api/admin/gifts', { method: 'POST', body: payload }),
  adminUpdateGift: (id, payload) => request(`/api/admin/gifts/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  adminSavePlacement: (id, payload) => request(`/api/admin/gifts/${encodeURIComponent(id)}/placement`, { method: 'PUT', body: payload }),
  adminDeleteGift: (id) => request(`/api/admin/gifts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  adminDeliveries: () => request('/api/admin/deliveries'),
  adminUsers: () => request('/api/admin/users'),
  adminGetSettings: () => request('/api/admin/settings'),
  adminSaveSettings: (payload) => request('/api/admin/settings', { method: 'PUT', body: payload })
};
