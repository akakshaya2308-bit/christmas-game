import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { CONFIG } from './config.js';
import {
  db, initSchema, seedInitialData, cleanExpiredSessions,
  ensureDefaultHouse, formatHouseRow, formatGiftRow, DEFAULT_DECORATIONS
} from './db.js';
import {
  hashPassword, verifyPassword, generateToken, generateId,
  normalizeEmail, isValidEmail, setCookie, clearCookie, safeText, isGlbHeader
} from './auth-util.js';
import { attachPlayer, requirePlayer, attachAdmin, requireAdmin } from './middleware.js';

initSchema();
seedInitialData();
cleanExpiredSessions();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

app.use(attachPlayer);
app.use(attachAdmin);

// --- File Upload Storage (Admin 3D Gift Models) ---
const ALLOWED_EXTS = new Set(['.glb', '.gltf']);
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, CONFIG.UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTS.has(ext) ? ext : '.glb';
    cb(null, `${generateId('model')}${safeExt}`);
  }
});
const uploadModel = multer({
  storage,
  limits: { fileSize: CONFIG.MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTS.has(ext)) {
      return cb(new Error('Only .glb and .gltf 3D model files are supported.'));
    }
    cb(null, true);
  }
});

// Helper: verify uploaded file header integrity
function validateUploadedModel(file) {
  const ext = path.extname(file.filename).toLowerCase();
  const fullPath = file.path;
  if (ext === '.glb') {
    const fd = fs.openSync(fullPath, 'r');
    const buf = Buffer.alloc(12);
    const read = fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    if (read < 12 || !isGlbHeader(buf)) {
      fs.unlinkSync(fullPath);
      throw new Error('Invalid .glb file header. Please upload a valid binary glTF (.glb) model.');
    }
  } else if (ext === '.gltf') {
    const raw = fs.readFileSync(fullPath, 'utf8');
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.asset) {
        throw new Error('Missing glTF asset header');
      }
    } catch {
      fs.unlinkSync(fullPath);
      throw new Error('Invalid .gltf JSON file. Please upload a valid self-contained .gltf model.');
    }
  }
  return {
    modelType: ext === '.gltf' ? 'gltf' : 'glb',
    modelUrl: `/uploads/models/${file.filename}`,
    originalFilename: safeText(file.originalname, 120)
  };
}

// Helper: format delivery row
function formatDeliveryRow(row) {
  if (!row) return null;
  let snapshot = {};
  try { snapshot = JSON.parse(row.gift_snapshot_json || '{}'); } catch {}
  return {
    id: row.id,
    giftId: row.gift_id,
    gift: snapshot,
    senderId: row.sender_id,
    senderName: row.sender_name,
    senderEmail: row.sender_email,
    recipientId: row.recipient_id,
    recipientName: row.recipient_name,
    recipientEmail: row.recipient_email,
    personalNote: row.personal_note,
    wrapPaperIdx: row.wrap_paper_idx,
    wrapMode: row.wrap_mode,
    isOpened: !!row.is_opened,
    openedAt: row.opened_at,
    slotIndex: row.slot_index,
    createdAt: row.created_at
  };
}

// Validation helpers for area & house choices
const VALID_AREAS = new Set(['warehouse', 'wrapping', 'dispatch']);
const VALID_SHAPES = new Set(['auto', 'box', 'cylinder', 'sphere']);
const VALID_WRAP_MODES = new Set(['fitted', 'ribboned']);
const VALID_THEMES = new Set(['cozy_cabin', 'candy_cottage', 'winter_palace', 'nordic_pine']);
const VALID_INTERIORS = new Set(['classic_hearth', 'frosted_wonder', 'golden_lodge', 'gingerbread']);
const VALID_TREE_THEMES = new Set(['classic_red_gold', 'winter_ice', 'rainbow_joy', 'royal_gold']);
const VALID_STARS = new Set(['gold_star', 'angel_crystal', 'snowflake']);
const VALID_FLOORS = new Set(['warm_oak', 'dark_walnut', 'frosted_pine', 'festive_checker']);
const VALID_FIREPLACES = new Set(['brick', 'stone', 'gold_marble']);
const VALID_ORNAMENT_DENSITY = new Set(['minimal', 'classic', 'lush']);

function sanitizeHex(val, fallback) {
  const s = String(val || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fallback;
}

// ============================================================
// STATIC ASSETS & PAGES
// ============================================================
app.use('/vendor/three', express.static(CONFIG.THREE_DIR, { maxAge: '7d' }));
app.use('/uploads/models', express.static(CONFIG.UPLOAD_DIR, { maxAge: '1d' }));
app.use(express.static(CONFIG.PUBLIC_DIR, { index: 'index.html' }));

app.get('/admin', (_req, res) => {
  res.sendFile(path.join(CONFIG.PUBLIC_DIR, 'admin.html'));
});

app.get('/health', (_req, res) => {
  res.json({ ok: true, time: Date.now() });
});

// ============================================================
// PLAYER AUTHENTICATION API
// ============================================================
app.post('/api/auth/register', (req, res) => {
  const name = safeText(req.body?.name, 50);
  const email = normalizeEmail(req.body?.email);
  const password = String(req.body?.password || '');

  if (name.length < 2) return res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
  if (!isValidEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters long.' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
  }

  const userId = generateId('usr');
  const { salt, hash } = hashPassword(password);
  const now = Date.now();

  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, password_salt, role, created_at)
    VALUES (?, ?, ?, ?, ?, 'player', ?)
  `).run(userId, name, email, hash, salt, now);

  ensureDefaultHouse(userId, name);

  db.prepare(`
    INSERT INTO notifications (id, user_id, type, title, message, delivery_id, is_read, created_at)
    VALUES (?, ?, 'system', ?, ?, NULL, 0, ?)
  `).run(
    generateId('ntf'), userId,
    'Welcome to Christmas Gift World!',
    `Your personal Christmas House is ready, ${name}! Visit Santa's Warehouse to pick, wrap, and send gifts to friends.`,
    now
  );

  const token = generateToken(32);
  db.prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(token, userId, now + CONFIG.SESSION_TTL_MS, now);
  setCookie(res, CONFIG.PLAYER_COOKIE, token, CONFIG.SESSION_TTL_MS);

  const house = formatHouseRow(db.prepare('SELECT * FROM houses WHERE user_id = ?').get(userId));
  res.status(201).json({
    user: { id: userId, name, email, role: 'player', createdAt: now },
    house
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = String(req.body?.password || '');

  if (!isValidEmail(email) || !password) {
    return res.status(400).json({ error: 'Please enter both email and password.' });
  }

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!row || !verifyPassword(password, row.password_salt, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  ensureDefaultHouse(row.id, row.name);
  const now = Date.now();
  const token = generateToken(32);
  db.prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(token, row.id, now + CONFIG.SESSION_TTL_MS, now);
  setCookie(res, CONFIG.PLAYER_COOKIE, token, CONFIG.SESSION_TTL_MS);

  const house = formatHouseRow(db.prepare('SELECT * FROM houses WHERE user_id = ?').get(row.id));
  res.json({
    user: { id: row.id, name: row.name, email: row.email, role: row.role, createdAt: row.created_at },
    house
  });
});

app.post('/api/auth/logout', (req, res) => {
  if (req.sessionToken) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(req.sessionToken);
  }
  clearCookie(res, CONFIG.PLAYER_COOKIE);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  if (!req.user) return res.json({ user: null, house: null, counts: { unread: 0, received: 0, sent: 0 } });
  ensureDefaultHouse(req.user.id, req.user.name);
  const house = formatHouseRow(db.prepare('SELECT * FROM houses WHERE user_id = ?').get(req.user.id));
  const unread = db.prepare('SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id).c;
  const received = db.prepare('SELECT COUNT(*) as c FROM deliveries WHERE recipient_id = ?').get(req.user.id).c;
  const unopened = db.prepare('SELECT COUNT(*) as c FROM deliveries WHERE recipient_id = ? AND is_opened = 0').get(req.user.id).c;
  const sent = db.prepare('SELECT COUNT(*) as c FROM deliveries WHERE sender_id = ?').get(req.user.id).c;
  res.json({ user: req.user, house, counts: { unread, received, unopened, sent } });
});

// ============================================================
// PERSONAL CHRISTMAS HOUSE API
// ============================================================
app.get('/api/house/me', requirePlayer, (req, res) => {
  ensureDefaultHouse(req.user.id, req.user.name);
  const house = formatHouseRow(db.prepare('SELECT * FROM houses WHERE user_id = ?').get(req.user.id));
  res.json({ house });
});

app.put('/api/house/me', requirePlayer, (req, res) => {
  ensureDefaultHouse(req.user.id, req.user.name);
  const current = formatHouseRow(db.prepare('SELECT * FROM houses WHERE user_id = ?').get(req.user.id));
  const b = req.body || {};

  const houseTitle = safeText(b.houseTitle ?? current.houseTitle, 60) || current.houseTitle;
  const theme = VALID_THEMES.has(b.theme) ? b.theme : current.theme;
  const exteriorColor = sanitizeHex(b.exteriorColor, current.exteriorColor);
  const trimColor = sanitizeHex(b.trimColor, current.trimColor);
  const roofColor = sanitizeHex(b.roofColor, current.roofColor);
  const interiorTheme = VALID_INTERIORS.has(b.interiorTheme) ? b.interiorTheme : current.interiorTheme;
  const wallColor = sanitizeHex(b.wallColor, current.wallColor);
  const floorStyle = VALID_FLOORS.has(b.floorStyle) ? b.floorStyle : current.floorStyle;
  const treeTheme = VALID_TREE_THEMES.has(b.treeTheme) ? b.treeTheme : current.treeTheme;
  const treeStarStyle = VALID_STARS.has(b.treeStarStyle) ? b.treeStarStyle : current.treeStarStyle;
  const lightsColor = sanitizeHex(b.lightsColor, current.lightsColor);

  const inDec = b.decorations || {};
  const decorations = {
    wreath: typeof inDec.wreath === 'boolean' ? inDec.wreath : current.decorations.wreath,
    garland: typeof inDec.garland === 'boolean' ? inDec.garland : current.decorations.garland,
    stockings: typeof inDec.stockings === 'boolean' ? inDec.stockings : current.decorations.stockings,
    rug: typeof inDec.rug === 'boolean' ? inDec.rug : current.decorations.rug,
    fairyLights: typeof inDec.fairyLights === 'boolean' ? inDec.fairyLights : current.decorations.fairyLights,
    snowmanOutside: typeof inDec.snowmanOutside === 'boolean' ? inDec.snowmanOutside : current.decorations.snowmanOutside,
    candyCanes: typeof inDec.candyCanes === 'boolean' ? inDec.candyCanes : current.decorations.candyCanes,
    fireplaceStyle: VALID_FIREPLACES.has(inDec.fireplaceStyle) ? inDec.fireplaceStyle : current.decorations.fireplaceStyle,
    treeSkirtColor: sanitizeHex(inDec.treeSkirtColor, current.decorations.treeSkirtColor || DEFAULT_DECORATIONS.treeSkirtColor),
    ornamentDensity: VALID_ORNAMENT_DENSITY.has(inDec.ornamentDensity) ? inDec.ornamentDensity : current.decorations.ornamentDensity
  };

  const now = Date.now();
  db.prepare(`
    UPDATE houses SET
      house_title = ?, theme = ?, exterior_color = ?, trim_color = ?, roof_color = ?,
      interior_theme = ?, wall_color = ?, floor_style = ?, tree_theme = ?,
      tree_star_style = ?, lights_color = ?, decorations_json = ?, updated_at = ?
    WHERE user_id = ?
  `).run(
    houseTitle, theme, exteriorColor, trimColor, roofColor,
    interiorTheme, wallColor, floorStyle, treeTheme,
    treeStarStyle, lightsColor, JSON.stringify(decorations), now, req.user.id
  );

  const updated = formatHouseRow(db.prepare('SELECT * FROM houses WHERE user_id = ?').get(req.user.id));
  res.json({ house: updated });
});

// ============================================================
// PUBLIC WAREHOUSE GIFTS & KEYWORD SEARCH API
// ============================================================
app.get('/api/gifts', (req, res) => {
  const area = safeText(req.query.area, 30);
  const query = safeText(req.query.q, 80).toLowerCase();

  let rows;
  if (area && VALID_AREAS.has(area)) {
    rows = db.prepare('SELECT * FROM gifts WHERE active = 1 AND area = ? ORDER BY created_at DESC').all(area);
  } else {
    rows = db.prepare('SELECT * FROM gifts WHERE active = 1 ORDER BY created_at DESC').all();
  }

  let gifts = rows.map(formatGiftRow);

  if (query) {
    const terms = query.split(/\s+/).filter(Boolean);
    gifts = gifts
      .map(g => {
        const nameL = g.name.toLowerCase();
        const kwL = g.keywords.toLowerCase();
        const descL = g.description.toLowerCase();
        const catL = g.category.toLowerCase();
        let score = 0;
        for (const term of terms) {
          if (nameL === term) score += 20;
          else if (nameL.includes(term)) score += 10;
          if (kwL.split(',').some(k => k.trim() === term)) score += 12;
          else if (kwL.includes(term)) score += 6;
          if (catL.includes(term)) score += 4;
          if (descL.includes(term)) score += 2;
        }
        return { gift: g, score };
      })
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(x => x.gift);
  }

  res.json({ gifts });
});

app.get('/api/gifts/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM gifts WHERE id = ? AND active = 1').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Gift not found.' });
  res.json({ gift: formatGiftRow(row) });
});

// ============================================================
// RECIPIENT VERIFICATION & DELIVERY SYSTEM
// ============================================================
app.get('/api/players/lookup', requirePlayer, (req, res) => {
  const email = normalizeEmail(req.query.email);
  if (!isValidEmail(email)) {
    return res.json({ exists: false, reason: 'Enter a valid email address.' });
  }
  const user = db.prepare('SELECT id, name, email FROM users WHERE email = ?').get(email);
  if (!user) {
    return res.json({ exists: false, reason: 'No registered player account found for this email.' });
  }
  res.json({
    exists: true,
    player: { name: user.name, email: user.email, isSelf: user.id === req.user.id }
  });
});

app.get('/api/players/directory', requirePlayer, (req, res) => {
  const rows = db.prepare('SELECT id, name, email, created_at FROM users ORDER BY name ASC').all();
  res.json({
    players: rows.map(r => ({
      name: r.name,
      email: r.email,
      isSelf: r.id === req.user.id
    }))
  });
});

app.post('/api/deliveries', requirePlayer, async (req, res) => {
  const b = req.body || {};
  const giftId = safeText(b.giftId, 80);
  const recipientEmail = normalizeEmail(b.recipientEmail);
  const personalNote = safeText(b.personalNote, 500) || 'Ho ho ho! Merry Christmas!';
  const clientRequestId = safeText(b.clientRequestId, 100) || generateId('req');
  const wrapPaperIdx = Number.isInteger(b.wrapPaperIdx) && b.wrapPaperIdx >= 0 && b.wrapPaperIdx <= 4 ? b.wrapPaperIdx : 0;
  const wrapMode = VALID_WRAP_MODES.has(b.wrapMode) ? b.wrapMode : 'fitted';

  if (!isValidEmail(recipientEmail)) {
    return res.status(400).json({ error: 'Please enter a valid recipient email address.' });
  }

  // Idempotency check to prevent duplicate deliveries
  const dup = db.prepare('SELECT * FROM deliveries WHERE client_request_id = ?').get(clientRequestId);
  if (dup) {
    return res.status(200).json({ delivery: formatDeliveryRow(dup), duplicate: true });
  }

  // Verify recipient account actually exists!
  const recipient = db.prepare('SELECT id, name, email FROM users WHERE email = ?').get(recipientEmail);
  if (!recipient) {
    return res.status(404).json({
      error: `No registered player account exists for "${recipientEmail}". Ask them to register first!`
    });
  }

  const giftRow = db.prepare('SELECT * FROM gifts WHERE id = ? AND active = 1').get(giftId);
  if (!giftRow) {
    return res.status(404).json({ error: 'Selected gift is no longer available in the warehouse.' });
  }

  const giftObj = formatGiftRow(giftRow);
  const snapshot = {
    id: giftObj.id,
    name: giftObj.name,
    description: giftObj.description,
    keywords: giftObj.keywords,
    category: giftObj.category,
    modelType: giftObj.modelType,
    modelPreset: giftObj.modelPreset,
    modelUrl: giftObj.modelUrl,
    shapeHint: giftObj.shapeHint,
    wrapMode: wrapMode || giftObj.wrapMode,
    paperStyle: wrapPaperIdx,
    scale: giftObj.scale
  };

  ensureDefaultHouse(recipient.id, recipient.name);

  // Assign deterministic slot under recipient's Christmas tree
  const existingCount = db.prepare('SELECT COUNT(*) as c FROM deliveries WHERE recipient_id = ?').get(recipient.id).c;
  const deliveryId = generateId('del');
  const now = Date.now();

  db.prepare(`
    INSERT INTO deliveries (
      id, client_request_id, gift_id, gift_snapshot_json,
      sender_id, sender_name, sender_email,
      recipient_id, recipient_name, recipient_email,
      personal_note, wrap_paper_idx, wrap_mode,
      is_opened, opened_at, slot_index, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?)
  `).run(
    deliveryId, clientRequestId, giftObj.id, JSON.stringify(snapshot),
    req.user.id, req.user.name, req.user.email,
    recipient.id, recipient.name, recipient.email,
    personalNote, wrapPaperIdx, wrapMode,
    existingCount, now
  );

  // Create persistent notification for recipient
  db.prepare(`
    INSERT INTO notifications (id, user_id, type, title, message, delivery_id, is_read, created_at)
    VALUES (?, ?, 'gift_received', ?, ?, ?, 0, ?)
  `).run(
    generateId('ntf'),
    recipient.id,
    `New Gift from ${req.user.name}!`,
    `${req.user.name} sent you "${giftObj.name}"! Visit My Christmas House to unwrap it under your tree.`,
    deliveryId,
    now
  );

  const created = formatDeliveryRow(db.prepare('SELECT * FROM deliveries WHERE id = ?').get(deliveryId));

  // Optional webhook forwarding (never blocks delivery)
  const webhookSetting = db.prepare('SELECT value FROM settings WHERE key = ?').get('webhook_url');
  if (webhookSetting?.value) {
    fetch(webhookSetting.value, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(created)
    }).catch(() => {});
  }

  res.status(201).json({ delivery: created });
});

app.get('/api/deliveries/received', requirePlayer, (req, res) => {
  const rows = db.prepare('SELECT * FROM deliveries WHERE recipient_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({ deliveries: rows.map(formatDeliveryRow) });
});

app.get('/api/deliveries/sent', requirePlayer, (req, res) => {
  const rows = db.prepare('SELECT * FROM deliveries WHERE sender_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({ deliveries: rows.map(formatDeliveryRow) });
});

app.post('/api/deliveries/:id/open', requirePlayer, (req, res) => {
  const row = db.prepare('SELECT * FROM deliveries WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Gift delivery not found.' });
  if (row.recipient_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only open gifts delivered to your own Christmas House.' });
  }

  const wasOpened = !!row.is_opened;
  const now = Date.now();
  if (!wasOpened) {
    db.prepare('UPDATE deliveries SET is_opened = 1, opened_at = ? WHERE id = ?').run(now, row.id);
    if (row.sender_id !== req.user.id) {
      let giftName = 'your gift';
      try { giftName = JSON.parse(row.gift_snapshot_json).name || giftName; } catch {}
      db.prepare(`
        INSERT INTO notifications (id, user_id, type, title, message, delivery_id, is_read, created_at)
        VALUES (?, ?, 'gift_opened', ?, ?, ?, 0, ?)
      `).run(
        generateId('ntf'),
        row.sender_id,
        `${req.user.name} opened your gift!`,
        `${req.user.name} unwrapped "${giftName}" under their Christmas tree!`,
        row.id,
        now
      );
    }
  }
  const updated = formatDeliveryRow(db.prepare('SELECT * FROM deliveries WHERE id = ?').get(row.id));
  res.json({ delivery: updated, newlyOpened: !wasOpened });
});

// ============================================================
// NOTIFICATIONS API
// ============================================================
app.get('/api/notifications', requirePlayer, (req, res) => {
  const rows = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 60').all(req.user.id);
  const unread = rows.filter(r => !r.is_read).length;
  res.json({
    unread,
    notifications: rows.map(r => ({
      id: r.id,
      type: r.type,
      title: r.title,
      message: r.message,
      deliveryId: r.delivery_id,
      isRead: !!r.is_read,
      createdAt: r.created_at
    }))
  });
});

app.post('/api/notifications/read-all', requirePlayer, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ ok: true });
});

app.post('/api/notifications/:id/read', requirePlayer, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

// ============================================================
// SEPARATE ADMIN AUTHENTICATION API
// ============================================================
app.post('/api/admin/login', (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = String(req.body?.password || '');

  if (!isValidEmail(email) || !password) {
    return res.status(400).json({ error: 'Please enter admin email and password.' });
  }

  const row = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
  if (!row || !verifyPassword(password, row.password_salt, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  const now = Date.now();
  const token = generateToken(32);
  db.prepare('INSERT INTO admin_sessions (token, admin_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(token, row.id, now + CONFIG.SESSION_TTL_MS, now);
  setCookie(res, CONFIG.ADMIN_COOKIE, token, CONFIG.SESSION_TTL_MS);

  res.json({
    admin: { id: row.id, name: row.name, email: row.email, createdAt: row.created_at }
  });
});

app.post('/api/admin/logout', (req, res) => {
  if (req.adminToken) {
    db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(req.adminToken);
  }
  clearCookie(res, CONFIG.ADMIN_COOKIE);
  res.json({ ok: true });
});

app.get('/api/admin/me', (req, res) => {
  res.json({ admin: req.admin || null });
});

// ============================================================
// PROTECTED ADMIN MANAGEMENT APIs
// ============================================================
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const totalGifts = db.prepare('SELECT COUNT(*) as c FROM gifts').get().c;
  const activeGifts = db.prepare('SELECT COUNT(*) as c FROM gifts WHERE active = 1').get().c;
  const customModels = db.prepare("SELECT COUNT(*) as c FROM gifts WHERE model_type IN ('glb','gltf')").get().c;
  const totalDeliveries = db.prepare('SELECT COUNT(*) as c FROM deliveries').get().c;
  const openedDeliveries = db.prepare('SELECT COUNT(*) as c FROM deliveries WHERE is_opened = 1').get().c;
  res.json({
    stats: { totalUsers, totalGifts, activeGifts, customModels, totalDeliveries, openedDeliveries }
  });
});

app.get('/api/admin/gifts', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM gifts ORDER BY updated_at DESC').all();
  res.json({ gifts: rows.map(formatGiftRow) });
});

// Upload a .glb/.gltf model file and get back its URL for live preview before saving
app.post('/api/admin/gifts/upload-model', requireAdmin, (req, res) => {
  uploadModel.single('model')(req, res, err => {
    if (err) return res.status(400).json({ error: err.message || 'Model upload failed.' });
    if (!req.file) return res.status(400).json({ error: 'Please select a .glb or .gltf file.' });
    try {
      const info = validateUploadedModel(req.file);
      res.status(201).json(info);
    } catch (e) {
      res.status(400).json({ error: e.message });
    }
  });
});

app.post('/api/admin/gifts', requireAdmin, (req, res) => {
  const handleCreate = (body, uploadedInfo = null) => {
    const name = safeText(body.name, 60);
    if (name.length < 2) return res.status(400).json({ error: 'Gift name is required (at least 2 characters).' });

    const description = safeText(body.description, 400);
    const keywords = safeText(body.keywords, 240);
    const category = safeText(body.category, 30) || 'toy';
    const shapeHint = VALID_SHAPES.has(body.shapeHint) ? body.shapeHint : 'auto';
    const wrapMode = VALID_WRAP_MODES.has(body.wrapMode) ? body.wrapMode : 'fitted';
    const parsedPaper = parseInt(body.paperStyle, 10);
    const paperStyle = Number.isInteger(parsedPaper) && parsedPaper >= -1 && parsedPaper <= 4 ? parsedPaper : -1;
    const scale = Math.max(0.35, Math.min(2.6, parseFloat(body.scale) || 1.0));
    const area = VALID_AREAS.has(body.area) ? body.area : 'warehouse';
    const posX = clampNum(body.posX ?? body.position?.x, -56, 56, 0);
    const posY = clampNum(body.posY ?? body.position?.y, 0.0, 5.0, area === 'wrapping' ? 1.12 : 0.9);
    const posZ = clampNum(body.posZ ?? body.position?.z, -56, 56, area === 'wrapping' ? 0 : area === 'dispatch' ? 28 : 6);
    const rotY = clampNum(body.rotY ?? body.rotationY, -Math.PI * 2, Math.PI * 2, 0);
    const active = body.active === false || body.active === 'false' || body.active === 0 ? 0 : 1;

    let modelType = 'preset';
    let modelPreset = safeText(body.modelPreset, 40) || 'teddy';
    let modelUrl = null;
    let originalFilename = null;

    if (uploadedInfo) {
      modelType = uploadedInfo.modelType;
      modelPreset = null;
      modelUrl = uploadedInfo.modelUrl;
      originalFilename = uploadedInfo.originalFilename;
    } else if (body.modelUrl && String(body.modelUrl).startsWith('/uploads/models/')) {
      const cleanName = path.basename(String(body.modelUrl));
      const fullPath = path.join(CONFIG.UPLOAD_DIR, cleanName);
      if (!fs.existsSync(fullPath)) {
        return res.status(400).json({ error: 'Referenced uploaded model file was not found.' });
      }
      modelType = cleanName.endsWith('.gltf') ? 'gltf' : 'glb';
      modelPreset = null;
      modelUrl = `/uploads/models/${cleanName}`;
      originalFilename = safeText(body.originalFilename || cleanName, 120);
    } else if (body.modelType === 'box') {
      modelType = 'box';
      modelPreset = 'classic_box';
    }

    const id = generateId('gift');
    const now = Date.now();
    db.prepare(`
      INSERT INTO gifts (
        id, name, description, keywords, category, model_type, model_preset,
        model_url, original_filename, shape_hint, wrap_mode, paper_style, scale,
        area, pos_x, pos_y, pos_z, rot_y, active, created_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, name, description, keywords, category, modelType, modelPreset,
      modelUrl, originalFilename, shapeHint, wrapMode, paperStyle, scale,
      area, posX, posY, posZ, rotY, active, req.admin.id, now, now
    );

    const row = db.prepare('SELECT * FROM gifts WHERE id = ?').get(id);
    res.status(201).json({ gift: formatGiftRow(row) });
  };

  if (req.is('multipart/form-data')) {
    uploadModel.single('model')(req, res, err => {
      if (err) return res.status(400).json({ error: err.message || 'Model upload failed.' });
      let uploadedInfo = null;
      if (req.file) {
        try { uploadedInfo = validateUploadedModel(req.file); }
        catch (e) { return res.status(400).json({ error: e.message }); }
      }
      handleCreate(req.body || {}, uploadedInfo);
    });
  } else {
    handleCreate(req.body || {}, null);
  }
});

app.put('/api/admin/gifts/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM gifts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Gift not found.' });

  const b = req.body || {};
  const name = safeText(b.name ?? existing.name, 60);
  if (name.length < 2) return res.status(400).json({ error: 'Gift name is required.' });
  const description = safeText(b.description ?? existing.description, 400);
  const keywords = safeText(b.keywords ?? existing.keywords, 240);
  const category = safeText(b.category ?? existing.category, 30) || 'toy';
  const shapeHint = VALID_SHAPES.has(b.shapeHint) ? b.shapeHint : existing.shape_hint;
  const wrapMode = VALID_WRAP_MODES.has(b.wrapMode) ? b.wrapMode : existing.wrap_mode;
  const parsedPaper = b.paperStyle !== undefined ? parseInt(b.paperStyle, 10) : existing.paper_style;
  const paperStyle = Number.isInteger(parsedPaper) && parsedPaper >= -1 && parsedPaper <= 4 ? parsedPaper : existing.paper_style;
  const scale = Math.max(0.35, Math.min(2.6, parseFloat(b.scale ?? existing.scale) || existing.scale));
  const area = VALID_AREAS.has(b.area) ? b.area : existing.area;
  const posX = clampNum(b.posX ?? b.position?.x, -56, 56, existing.pos_x);
  const posY = clampNum(b.posY ?? b.position?.y, 0.0, 5.0, existing.pos_y);
  const posZ = clampNum(b.posZ ?? b.position?.z, -56, 56, existing.pos_z);
  const rotY = clampNum(b.rotY ?? b.rotationY, -Math.PI * 2, Math.PI * 2, existing.rot_y);
  const active = b.active !== undefined ? (b.active ? 1 : 0) : existing.active;

  let modelType = existing.model_type;
  let modelPreset = existing.model_preset;
  let modelUrl = existing.model_url;
  let originalFilename = existing.original_filename;

  if (b.modelUrl && String(b.modelUrl).startsWith('/uploads/models/') && b.modelUrl !== existing.model_url) {
    const cleanName = path.basename(String(b.modelUrl));
    if (fs.existsSync(path.join(CONFIG.UPLOAD_DIR, cleanName))) {
      modelType = cleanName.endsWith('.gltf') ? 'gltf' : 'glb';
      modelPreset = null;
      modelUrl = `/uploads/models/${cleanName}`;
      originalFilename = safeText(b.originalFilename || cleanName, 120);
    }
  } else if (b.modelType === 'preset' && b.modelPreset) {
    modelType = 'preset';
    modelPreset = safeText(b.modelPreset, 40);
    modelUrl = null;
  } else if (b.modelType === 'box') {
    modelType = 'box';
    modelPreset = 'classic_box';
    modelUrl = null;
  }

  db.prepare(`
    UPDATE gifts SET
      name = ?, description = ?, keywords = ?, category = ?,
      model_type = ?, model_preset = ?, model_url = ?, original_filename = ?,
      shape_hint = ?, wrap_mode = ?, paper_style = ?, scale = ?,
      area = ?, pos_x = ?, pos_y = ?, pos_z = ?, rot_y = ?, active = ?, updated_at = ?
    WHERE id = ?
  `).run(
    name, description, keywords, category,
    modelType, modelPreset, modelUrl, originalFilename,
    shapeHint, wrapMode, paperStyle, scale,
    area, posX, posY, posZ, rotY, active, Date.now(), req.params.id
  );

  res.json({ gift: formatGiftRow(db.prepare('SELECT * FROM gifts WHERE id = ?').get(req.params.id)) });
});

app.put('/api/admin/gifts/:id/placement', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM gifts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Gift not found.' });
  const b = req.body || {};
  const area = VALID_AREAS.has(b.area) ? b.area : existing.area;
  const posX = clampNum(b.posX ?? b.position?.x, -56, 56, existing.pos_x);
  const posY = clampNum(b.posY ?? b.position?.y, 0.0, 5.0, existing.pos_y);
  const posZ = clampNum(b.posZ ?? b.position?.z, -56, 56, existing.pos_z);
  const rotY = clampNum(b.rotY ?? b.rotationY, -Math.PI * 2, Math.PI * 2, existing.rot_y);
  db.prepare('UPDATE gifts SET area = ?, pos_x = ?, pos_y = ?, pos_z = ?, rot_y = ?, updated_at = ? WHERE id = ?')
    .run(area, posX, posY, posZ, rotY, Date.now(), req.params.id);
  res.json({ gift: formatGiftRow(db.prepare('SELECT * FROM gifts WHERE id = ?').get(req.params.id)) });
});

app.delete('/api/admin/gifts/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM gifts WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Gift not found.' });
  db.prepare('DELETE FROM gifts WHERE id = ?').run(req.params.id);

  // Clean up orphaned uploaded model file if no gift or delivery references it
  if (existing.model_url && existing.model_url.startsWith('/uploads/models/')) {
    const stillUsedGift = db.prepare('SELECT COUNT(*) as c FROM gifts WHERE model_url = ?').get(existing.model_url).c;
    const stillUsedDel = db.prepare('SELECT COUNT(*) as c FROM deliveries WHERE gift_snapshot_json LIKE ?').get(`%${existing.model_url}%`).c;
    if (!stillUsedGift && !stillUsedDel) {
      const fullPath = path.join(CONFIG.UPLOAD_DIR, path.basename(existing.model_url));
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
  }
  res.json({ ok: true });
});

app.get('/api/admin/deliveries', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM deliveries ORDER BY created_at DESC LIMIT 200').all();
  res.json({ deliveries: rows.map(formatDeliveryRow) });
});

app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const rows = db.prepare(`
    SELECT u.id, u.name, u.email, u.created_at,
      h.house_title, h.theme,
      (SELECT COUNT(*) FROM deliveries d WHERE d.sender_id = u.id) AS sent_count,
      (SELECT COUNT(*) FROM deliveries d WHERE d.recipient_id = u.id) AS received_count
    FROM users u
    LEFT JOIN houses h ON h.user_id = u.id
    ORDER BY u.created_at DESC
  `).all();
  res.json({ users: rows });
});

app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  const webhook = db.prepare('SELECT value FROM settings WHERE key = ?').get('webhook_url');
  res.json({ webhookUrl: webhook?.value || '' });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const webhookUrl = safeText(req.body?.webhookUrl, 300);
  if (webhookUrl && !/^https?:\/\//i.test(webhookUrl)) {
    return res.status(400).json({ error: 'Webhook URL must start with http:// or https://.' });
  }
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run('webhook_url', webhookUrl);
  res.json({ webhookUrl });
});

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

// Graceful error handler
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(CONFIG.PORT, () => {
  console.log(`\n🎄 Christmas Gift World Server running at http://localhost:${CONFIG.PORT}`);
  console.log(`🛠️  Separate Admin Dashboard:               http://localhost:${CONFIG.PORT}/admin`);
  console.log(`🔐 Admin Email (from .env):               ${CONFIG.ADMIN_EMAIL}\n`);
});
