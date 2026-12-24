import crypto from 'node:crypto';
import { CONFIG } from './config.js';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, expectedHashHex) {
  if (!salt || !expectedHashHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function generateId(prefix = 'id') {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isValidEmail(email) {
  const e = normalizeEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 160;
}

export function parseCookies(req) {
  const raw = req.headers?.cookie || '';
  const out = {};
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

export function setCookie(res, name, value, maxAgeMs) {
  const maxAge = Math.max(0, Math.floor(maxAgeMs / 1000));
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    ...(CONFIG.COOKIE_SECURE ? ['Secure'] : []),
    `Max-Age=${maxAge}`
  ];
  res.append('Set-Cookie', parts.join('; '));
}

export function clearCookie(res, name) {
  const parts = [
    `${name}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    ...(CONFIG.COOKIE_SECURE ? ['Secure'] : []),
    'Max-Age=0'
  ];
  res.append('Set-Cookie', parts.join('; '));
}

export function safeText(val, maxLen = 200) {
  return String(val ?? '').trim().slice(0, maxLen);
}

export function isGlbHeader(buffer) {
  if (!buffer || buffer.length < 12) return false;
  return buffer.readUInt32LE(0) === 0x46546c67;
}
