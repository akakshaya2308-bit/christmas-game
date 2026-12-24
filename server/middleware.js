import { CONFIG } from './config.js';
import { db } from './db.js';
import { parseCookies, clearCookie } from './auth-util.js';

export function attachPlayer(req, _res, next) {
  req.user = null;
  req.sessionToken = null;
  const cookies = parseCookies(req);
  const token = cookies[CONFIG.PLAYER_COOKIE];
  if (!token) return next();
  const row = db.prepare(`
    SELECT s.token, s.expires_at, u.id, u.name, u.email, u.role, u.created_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `).get(token);
  if (!row || row.expires_at < Date.now()) {
    if (row) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return next();
  }
  req.sessionToken = row.token;
  req.user = {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at
  };
  next();
}

export function requirePlayer(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
  }
  next();
}

export function attachAdmin(req, _res, next) {
  req.admin = null;
  req.adminToken = null;
  const cookies = parseCookies(req);
  const token = cookies[CONFIG.ADMIN_COOKIE];
  if (!token) return next();
  const row = db.prepare(`
    SELECT s.token, s.expires_at, a.id, a.name, a.email, a.created_at
    FROM admin_sessions s
    JOIN admins a ON a.id = s.admin_id
    WHERE s.token = ?
  `).get(token);
  if (!row || row.expires_at < Date.now()) {
    if (row) db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
    return next();
  }
  req.adminToken = row.token;
  req.admin = {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at
  };
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.admin) {
    clearCookie(res, CONFIG.ADMIN_COOKIE);
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  next();
}
