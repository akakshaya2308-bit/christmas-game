-- ============================================================
-- Christmas Gift World (Phase 1) — Supabase Postgres Schema
-- Run this entire script inside Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Player Accounts
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'player',
  created_at BIGINT NOT NULL
);

-- 2. Player Server-Side Sessions
CREATE TABLE IF NOT EXISTS public.sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  expires_at BIGINT NOT NULL,
  created_at BIGINT NOT NULL
);

-- 3. Separate Admin Accounts
CREATE TABLE IF NOT EXISTS public.admins (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

-- 4. Separate Admin Server-Side Sessions
CREATE TABLE IF NOT EXISTS public.admin_sessions (
  token TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES public.admins(id) ON DELETE CASCADE,
  expires_at BIGINT NOT NULL,
  created_at BIGINT NOT NULL
);

-- 5. Personal Christmas Houses
CREATE TABLE IF NOT EXISTS public.houses (
  user_id TEXT PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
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
  updated_at BIGINT NOT NULL
);

-- 6. Warehouse 3D Gifts
CREATE TABLE IF NOT EXISTS public.gifts (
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
  scale DOUBLE PRECISION NOT NULL DEFAULT 1.0,
  area TEXT NOT NULL DEFAULT 'warehouse',
  pos_x DOUBLE PRECISION NOT NULL DEFAULT 0,
  pos_y DOUBLE PRECISION NOT NULL DEFAULT 0,
  pos_z DOUBLE PRECISION NOT NULL DEFAULT 6,
  rot_y DOUBLE PRECISION NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

-- 7. Gift Deliveries
CREATE TABLE IF NOT EXISTS public.deliveries (
  id TEXT PRIMARY KEY,
  client_request_id TEXT UNIQUE,
  gift_id TEXT,
  gift_snapshot_json TEXT NOT NULL,
  sender_id TEXT NOT NULL REFERENCES public.users(id),
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  recipient_id TEXT NOT NULL REFERENCES public.users(id),
  recipient_name TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  personal_note TEXT NOT NULL DEFAULT '',
  wrap_paper_idx INTEGER NOT NULL DEFAULT 0,
  wrap_mode TEXT NOT NULL DEFAULT 'fitted',
  is_opened BOOLEAN NOT NULL DEFAULT FALSE,
  opened_at BIGINT,
  slot_index INTEGER NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL
);

-- 8. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'gift_received',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  delivery_id TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at BIGINT NOT NULL
);

-- 9. App Settings
CREATE TABLE IF NOT EXISTS public.settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Indexes for fast search, house loading, and session lookups
CREATE INDEX IF NOT EXISTS idx_gifts_area ON public.gifts(area);
CREATE INDEX IF NOT EXISTS idx_gifts_active ON public.gifts(active);
CREATE INDEX IF NOT EXISTS idx_deliveries_recipient ON public.deliveries(recipient_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_sender ON public.deliveries(sender_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON public.sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON public.admin_sessions(expires_at);

-- ============================================================
-- ROW LEVEL SECURITY (LOCKED DOWN BY DEFAULT)
-- Only your Express backend using SUPABASE_SERVICE_ROLE_KEY
-- can read/write these tables. Public anon access is blocked!
-- ============================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.houses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- STORAGE BUCKET FOR 3D .GLB / .GLTF GIFT MODELS
-- Public read so Three.js GLTFLoader can load models smoothly;
-- uploads/deletes happen ONLY via your protected Express Admin API.
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('gift-models', 'gift-models', TRUE)
ON CONFLICT (id) DO UPDATE SET public = TRUE;
