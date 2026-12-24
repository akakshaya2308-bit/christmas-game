import { DatabaseSync } from 'node:sqlite';
import { CONFIG } from './config.js';
import { hashPassword, generateId } from './auth-util.js';

export const db = new DatabaseSync(CONFIG.DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'player',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS houses (
      user_id TEXT PRIMARY KEY,
      house_title TEXT NOT NULL DEFAULT 'Cozy Christmas Cottage',
      theme TEXT NOT NULL DEFAULT 'cozy_cabin',
      exterior_color TEXT NOT NULL DEFAULT '#b5383e',
      trim_color TEXT NOT NULL DEFAULT '#f6efe0',
      roof_color TEXT NOT NULL DEFAULT '#2b4d59',
      interior_theme TEXT NOT NULL DEFAULT 'classic_hearth',
      wall_color TEXT NOT NULL DEFAULT '#2d635d',
      floor_style TEXT NOT NULL DEFAULT 'warm_oak',
      tree_theme TEXT NOT NULL DEFAULT 'classic_red_gold',
      tree_star_style TEXT NOT NULL DEFAULT 'gold_star',
      lights_color TEXT NOT NULL DEFAULT '#ffd978',
      decorations_json TEXT NOT NULL DEFAULT '{}',
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS gifts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      keywords TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'toy',
      model_type TEXT NOT NULL DEFAULT 'preset',
      model_preset TEXT,
      model_url TEXT,
      original_filename TEXT,
      shape_hint TEXT NOT NULL DEFAULT 'auto',
      wrap_mode TEXT NOT NULL DEFAULT 'fitted',
      paper_style INTEGER NOT NULL DEFAULT -1,
      scale REAL NOT NULL DEFAULT 1.0,
      area TEXT NOT NULL DEFAULT 'warehouse',
      pos_x REAL NOT NULL DEFAULT 0,
      pos_y REAL NOT NULL DEFAULT 0,
      pos_z REAL NOT NULL DEFAULT 6,
      rot_y REAL NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_by TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS deliveries (
      id TEXT PRIMARY KEY,
      client_request_id TEXT UNIQUE,
      gift_id TEXT,
      gift_snapshot_json TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      sender_email TEXT NOT NULL,
      recipient_id TEXT NOT NULL,
      recipient_name TEXT NOT NULL,
      recipient_email TEXT NOT NULL,
      personal_note TEXT NOT NULL DEFAULT '',
      wrap_paper_idx INTEGER NOT NULL DEFAULT 0,
      wrap_mode TEXT NOT NULL DEFAULT 'fitted',
      is_opened INTEGER NOT NULL DEFAULT 0,
      opened_at INTEGER,
      slot_index INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (sender_id) REFERENCES users(id),
      FOREIGN KEY (recipient_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'gift_received',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      delivery_id TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_gifts_area ON gifts(area);
    CREATE INDEX IF NOT EXISTS idx_gifts_active ON gifts(active);
    CREATE INDEX IF NOT EXISTS idx_deliveries_recipient ON deliveries(recipient_id);
    CREATE INDEX IF NOT EXISTS idx_deliveries_sender ON deliveries(sender_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
  `);
}

export const DEFAULT_DECORATIONS = {
  wreath: true,
  garland: true,
  stockings: true,
  rug: true,
  fairyLights: true,
  snowmanOutside: true,
  candyCanes: true,
  fireplaceStyle: 'brick',
  treeSkirtColor: '#b51d2d',
  ornamentDensity: 'lush'
};

export function ensureDefaultHouse(userId, userName = 'Player') {
  const existing = db.prepare('SELECT user_id FROM houses WHERE user_id = ?').get(userId);
  if (existing) return;
  const now = Date.now();
  db.prepare(`
    INSERT INTO houses (
      user_id, house_title, theme, exterior_color, trim_color, roof_color,
      interior_theme, wall_color, floor_style, tree_theme, tree_star_style,
      lights_color, decorations_json, updated_at
    ) VALUES (?, ?, 'cozy_cabin', '#b5383e', '#f6efe0', '#2b4d59',
      'classic_hearth', '#2d635d', 'warm_oak', 'classic_red_gold', 'gold_star',
      '#ffd978', ?, ?)
  `).run(userId, `${userName}'s Christmas House`, JSON.stringify(DEFAULT_DECORATIONS), now);
}

export function formatHouseRow(row) {
  if (!row) return null;
  let decorations = { ...DEFAULT_DECORATIONS };
  try {
    decorations = { ...DEFAULT_DECORATIONS, ...JSON.parse(row.decorations_json || '{}') };
  } catch {}
  return {
    userId: row.user_id,
    houseTitle: row.house_title,
    theme: row.theme,
    exteriorColor: row.exterior_color,
    trimColor: row.trim_color,
    roofColor: row.roof_color,
    interiorTheme: row.interior_theme,
    wallColor: row.wall_color,
    floorStyle: row.floor_style,
    treeTheme: row.tree_theme,
    treeStarStyle: row.tree_star_style,
    lightsColor: row.lights_color,
    decorations,
    updatedAt: row.updated_at
  };
}

export function formatGiftRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    keywords: row.keywords,
    keywordList: row.keywords
      .split(',')
      .map(s => s.trim())
      .filter(Boolean),
    category: row.category,
    modelType: row.model_type,
    modelPreset: row.model_preset,
    modelUrl: row.model_url,
    originalFilename: row.original_filename,
    shapeHint: row.shape_hint,
    wrapMode: row.wrap_mode,
    paperStyle: row.paper_style,
    scale: row.scale,
    area: row.area,
    position: { x: row.pos_x, y: row.pos_y, z: row.pos_z },
    rotationY: row.rot_y,
    active: !!row.active,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function seedInitialData() {
  // 1. Seed default Admin account (separate credentials table!)
  const existingAdmin = db.prepare('SELECT id FROM admins WHERE email = ?').get(CONFIG.ADMIN_EMAIL);
  if (!existingAdmin) {
    const { salt, hash } = hashPassword(CONFIG.ADMIN_PASSWORD);
    db.prepare(`
      INSERT INTO admins (id, name, email, password_hash, password_salt, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(generateId('adm'), CONFIG.ADMIN_NAME, CONFIG.ADMIN_EMAIL, hash, salt, Date.now());
    console.log(`[Seed] Default admin created: ${CONFIG.ADMIN_EMAIL}`);
  }

  // 2. Seed curated 3D gifts if table is empty
  //    Retains only 3 classic gift boxes + rich variety of 3D cartoon gifts!
  const giftCount = db.prepare('SELECT COUNT(*) as cnt FROM gifts').get().cnt;
  if (giftCount === 0) {
    const now = Date.now();
    const starterGifts = [
      // Main Gift Warehouse — center showcase pedestals & walkways around the grand tree
      {
        name: 'Cuddly Teddy Bear',
        description: 'Soft caramel plush teddy bear wearing a cozy velvet bow tie — loved by every dreamer.',
        keywords: 'teddy, bear, plush, soft, cuddle, toy, animal, kids, brown',
        category: 'plush',
        modelType: 'preset', modelPreset: 'teddy', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 0, scale: 1.05,
        area: 'warehouse', posX: -3.8, posY: 0.9, posZ: 6.8, rotY: 0.35
      },
      {
        name: 'North Pole Express Train',
        description: 'Painted red and sapphire steam locomotive with brass boiler and wooden wheels.',
        keywords: 'train, locomotive, express, railway, red, toy, steam, classic, wheels',
        category: 'vehicle',
        modelType: 'preset', modelPreset: 'train', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 2, scale: 1.15,
        area: 'warehouse', posX: 3.8, posY: 0.9, posZ: 6.8, rotY: -0.45
      },
      {
        name: 'Retro Tin Robot',
        description: 'Sky-blue wind-up companion with glowing antennae and articulated chrome boots.',
        keywords: 'robot, sci-fi, retro, blue, metal, space, toy, bot, gadget',
        category: 'tech',
        modelType: 'preset', modelPreset: 'robot', shapeHint: 'cylinder', wrapMode: 'fitted', paperStyle: 1, scale: 1.05,
        area: 'warehouse', posX: -8.2, posY: 0.9, posZ: 2.8, rotY: 0.9
      },
      {
        name: 'Crystal Snow Globe',
        description: 'Hand-blown glass dome cradling a snowy pine tree and glittering golden star.',
        keywords: 'snowglobe, snow globe, crystal, glass, sphere, winter, magic, decor, tree',
        category: 'keepsake',
        modelType: 'preset', modelPreset: 'snowglobe', shapeHint: 'sphere', wrapMode: 'ribboned', paperStyle: 4, scale: 1.0,
        area: 'warehouse', posX: 8.2, posY: 0.9, posZ: 2.8, rotY: -0.8
      },
      {
        name: 'Golden Star Trophy',
        description: 'Radiant North Pole star mounted on a polished walnut pedestal for someone special.',
        keywords: 'star, trophy, gold, award, shiny, bright, wish, magic, champion',
        category: 'keepsake',
        modelType: 'preset', modelPreset: 'star', shapeHint: 'cylinder', wrapMode: 'fitted', paperStyle: 4, scale: 1.0,
        area: 'warehouse', posX: -8.2, posY: 0.9, posZ: -4.8, rotY: 0.4
      },
      {
        name: 'Mini Rock Guitar',
        description: 'Cherry-red electric mini guitar tuned for cheerful holiday carol jams.',
        keywords: 'guitar, music, rock, instrument, red, song, concert, band, audio',
        category: 'music',
        modelType: 'preset', modelPreset: 'guitar', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 3, scale: 1.1,
        area: 'warehouse', posX: 8.2, posY: 0.9, posZ: -4.8, rotY: -0.5
      },
      {
        name: 'Peppermint Toy Rocket',
        description: 'Ready-for-launch holiday rocket painted in candy cream and crimson fins.',
        keywords: 'rocket, space, ship, astronaut, launch, fly, adventure, red, sci-fi',
        category: 'vehicle',
        modelType: 'preset', modelPreset: 'rocket', shapeHint: 'cylinder', wrapMode: 'fitted', paperStyle: 2, scale: 1.05,
        area: 'warehouse', posX: -3.8, posY: 0.9, posZ: -8.4, rotY: 0.2
      },
      {
        name: 'Frosted Holiday Cake',
        description: 'Three-tier strawberry-cream storybook celebration cake topped with a ruby cherry.',
        keywords: 'cake, dessert, sweet, food, bakery, party, strawberry, cream, treat',
        category: 'treat',
        modelType: 'preset', modelPreset: 'cake', shapeHint: 'cylinder', wrapMode: 'ribboned', paperStyle: 0, scale: 1.0,
        area: 'warehouse', posX: 3.8, posY: 0.9, posZ: -8.4, rotY: -0.2
      },
      {
        name: 'Wooden Nutcracker',
        description: 'Classic painted soldier nutcracker crafted from birchwood in Santa’s workshop.',
        keywords: 'nutcracker, soldier, wood, classic, christmas, doll, figurine, traditional',
        category: 'keepsake',
        modelType: 'preset', modelPreset: 'nutcracker', shapeHint: 'cylinder', wrapMode: 'fitted', paperStyle: 0, scale: 1.1,
        area: 'warehouse', posX: -12.2, posY: 0.9, posZ: 9.2, rotY: 0.6
      },
      {
        name: 'Aurora Lantern',
        description: 'Warm glowing brass lantern holding shimmering northern lights magic inside.',
        keywords: 'lantern, light, lamp, aurora, glow, brass, candle, cozy, night',
        category: 'decor',
        modelType: 'preset', modelPreset: 'lantern', shapeHint: 'cylinder', wrapMode: 'ribboned', paperStyle: 4, scale: 1.0,
        area: 'warehouse', posX: 12.2, posY: 0.9, posZ: 9.2, rotY: -0.6
      },
      // Retain only a small number (3) of classic traditional gift boxes
      {
        name: 'Crimson Surprise Box',
        description: 'Traditional storybook scarlet gift box tied neatly with golden satin ribbon.',
        keywords: 'box, classic, crimson, red, traditional, surprise, ribbon, present',
        category: 'classic',
        modelType: 'box', modelPreset: 'classic_box', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 0, scale: 0.95,
        area: 'warehouse', posX: -1.8, posY: 0.4, posZ: 9.6, rotY: 0.22
      },
      {
        name: 'Emerald Classic Box',
        description: 'Deep pine-green keepsake parcel ready for a thoughtful holiday note.',
        keywords: 'box, classic, emerald, green, traditional, keepsake, present',
        category: 'classic',
        modelType: 'box', modelPreset: 'classic_box', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 1, scale: 0.92,
        area: 'warehouse', posX: 1.8, posY: 0.4, posZ: 9.6, rotY: -0.18
      },
      // Wrapping Area starter items sitting cleanly on the worktables
      {
        name: 'Golden Music Box',
        description: 'Clockwork velvet keepsake box that chimes Jingle Bells when opened.',
        keywords: 'music box, box, gold, chime, song, melody, clockwork, jewel',
        category: 'music',
        modelType: 'preset', modelPreset: 'musicbox', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 3, scale: 0.95,
        area: 'wrapping', posX: 31, posY: 1.12, posZ: -1.6, rotY: 0.3
      },
      {
        name: 'Plush Snowy Reindeer',
        description: 'Cheerful velvet reindeer sporting tiny golden antlers and a bright red scarf.',
        keywords: 'reindeer, rudolph, deer, plush, animal, soft, toy, red nose, sleigh',
        category: 'plush',
        modelType: 'preset', modelPreset: 'reindeer', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 1, scale: 1.05,
        area: 'wrapping', posX: 47, posY: 1.12, posZ: 1.4, rotY: -0.4
      },
      // Dispatch Area — 1 ready classic box on display bench
      {
        name: 'Royal Sapphire Parcel',
        description: 'Sparkling sapphire classic box staged near the Grand Dispatch sleigh chute.',
        keywords: 'box, classic, sapphire, blue, parcel, dispatch, royal, gift',
        category: 'classic',
        modelType: 'box', modelPreset: 'classic_box', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 2, scale: 0.96,
        area: 'dispatch', posX: -7.5, posY: 0.9, posZ: 25.5, rotY: 0.15
      }
    ];

    const stmt = db.prepare(`
      INSERT INTO gifts (
        id, name, description, keywords, category, model_type, model_preset,
        model_url, original_filename, shape_hint, wrap_mode, paper_style, scale,
        area, pos_x, pos_y, pos_z, rot_y, active, created_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'seed', ?, ?)
    `);

    for (const g of starterGifts) {
      stmt.run(
        generateId('gift'), g.name, g.description, g.keywords, g.category,
        g.modelType, g.modelPreset, g.shapeHint, g.wrapMode, g.paperStyle, g.scale,
        g.area, g.posX, g.posY, g.posZ, g.rotY, now, now
      );
    }
    console.log(`[Seed] Seeded ${starterGifts.length} curated 3D gifts.`);
  }

  // 3. Seed default settings
  const hasWebhook = db.prepare('SELECT key FROM settings WHERE key = ?').get('webhook_url');
  if (!hasWebhook && CONFIG.SMTP_WEBHOOK_URL) {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('webhook_url', CONFIG.SMTP_WEBHOOK_URL);
  }
}

export function cleanExpiredSessions() {
  const now = Date.now();
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(now);
}
