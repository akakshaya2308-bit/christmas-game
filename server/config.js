import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');

const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PROD = NODE_ENV === 'production';

const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const USE_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@northpole.workshop').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || (IS_PROD ? '' : 'SantaAdmin!2026');

if (IS_PROD) {
  if (!ADMIN_PASSWORD || ADMIN_PASSWORD === 'CHANGE_ME_TO_A_STRONG_UNIQUE_PASSWORD' || ADMIN_PASSWORD.length < 10) {
    throw new Error(
      '[Config] In production (NODE_ENV=production), ADMIN_PASSWORD must be set to a strong unique password (at least 10 characters).'
    );
  }
  if (!ADMIN_EMAIL || ADMIN_EMAIL === 'admin@yourdomain.com') {
    throw new Error('[Config] In production, ADMIN_EMAIL must be set to your real admin email.');
  }
}

export const CONFIG = {
  PORT: parseInt(process.env.PORT || '3000', 10),
  NODE_ENV,
  IS_PROD,
  TRUST_PROXY: process.env.TRUST_PROXY === 'true' || IS_PROD,
  COOKIE_SECURE: process.env.COOKIE_SECURE === 'true' || IS_PROD,
  USE_SUPABASE,
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_STORAGE_BUCKET: (process.env.SUPABASE_STORAGE_BUCKET || 'gift-models').trim(),
  DB_PATH: path.resolve(ROOT_DIR, process.env.DB_PATH || './data/christmas_world.db'),
  UPLOAD_DIR: path.resolve(ROOT_DIR, process.env.UPLOAD_DIR || './uploads/models'),
  PUBLIC_DIR: path.resolve(ROOT_DIR, './public'),
  THREE_DIR: path.resolve(ROOT_DIR, './node_modules/three'),
  SESSION_TTL_MS: parseInt(process.env.SESSION_TTL_DAYS || '14', 10) * 24 * 60 * 60 * 1000,
  PLAYER_COOKIE: 'cgw_player_sid',
  ADMIN_COOKIE: 'cgw_admin_sid',
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ADMIN_NAME: process.env.ADMIN_NAME || 'Head Workshop Admin',
  SMTP_WEBHOOK_URL: (process.env.SMTP_WEBHOOK_URL || '').trim(),
  MAX_UPLOAD_BYTES: 25 * 1024 * 1024 // 25 MB
};

if (!USE_SUPABASE) {
  fs.mkdirSync(path.dirname(CONFIG.DB_PATH), { recursive: true });
  fs.mkdirSync(CONFIG.UPLOAD_DIR, { recursive: true });
}
