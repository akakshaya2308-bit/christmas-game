<<<<<<< HEAD
# Christmas Gift World — Phase 1

A full-stack, cartoon-realistic 3D Christmas gaming experience built with **Three.js**, **Express**, and **Node SQLite** (`node:sqlite`, zero native build required).

## Quick Start

```bash
npm install
npm start
```

Then open:
- **3D Game (Player App):** `http://localhost:3000`
- **Separate Admin Dashboard:** `http://localhost:3000/admin`

## Default Admin Credentials

Configured via `.env` (see `.env.example`):
- **Email:** `admin@northpole.workshop`
- **Password:** `SantaAdmin!2026`

> Admin authentication uses a completely separate database table (`admins`), session table (`admin_sessions`), and `HttpOnly` cookie (`cgw_admin_sid`). Change these in `.env` before deploying.

## Key Features Implemented

1. **Upgraded 3D Cartoon-Realistic Warehouse** (`public/js/warehouse.js`)
   - Main Gift Warehouse, Gift Wrapping Atelier, and Grand Dispatch Area connected by candy-cane corridors
   - Retains only 3 classic traditional gift boxes plus 12 curated 3D cartoon gifts (teddy bear, train, robot, snow globe, star trophy, mini guitar, cake, rocket, nutcracker, aurora lantern, music box, plush reindeer)
   - PBR lighting, shadows, bump-mapped plank floors, starry aurora windows, animated fireplace, snow particles, and glowing station beacons
2. **Player Authentication & Persistent Accounts** (`/api/auth/*`)
   - Email registration & login with `scrypt` password hashing + per-user random salt + `timingSafeEqual`
   - Server-side SQLite sessions via `HttpOnly; SameSite=Lax` cookie
3. **Personal Customizable Christmas House** (`public/js/house.js`)
   - Live customizable exterior/roof/trim/wall colors, themes, floor style, fireplace style, tree theme, topper, fairy light color, tree skirt, ornament density, and toggleable decorations
   - Received gifts appear under the recipient's Christmas tree with sender name plaques
   - Interactive 3D gift opening reveals the actual 3D gift model + sender's personal note
4. **Separate Admin Dashboard** (`public/admin.html`, `public/js/admin.js`)
   - Upload `.glb`/`.gltf` custom 3D gift models (validated server-side with GLB header verification)
   - Live interactive `OrbitControls` 3D preview with shape-fitted wrap toggle
   - Add, edit, and delete gifts with descriptions and searchable keywords
   - Interactive 3D Warehouse Placement Editor (click anywhere on the 3D warehouse map or enter coordinates)
   - Delivery records audit ledger, registered players list, and webhook settings
5. **Interactive Warehouse Gift Search & Guidance**
   - Top search bar searches admin-assigned names, keywords, descriptions, and categories
   - Selecting a result activates a glowing golden 3D beacon and optional smooth "Walk There" navigation
6. **Verified Player-to-Player Gift Delivery**
   - Server validates that recipient email belongs to a registered account
   - Idempotency key (`clientRequestId`) prevents duplicate deliveries
   - Snapshots gift 3D metadata at send time, delivers under recipient's tree, and creates persistent notifications
7. **Realistic First-Person Interactions & Physics**
   - Santa Claus gloved hands viewmodel with smooth walk bob, sway, lift, wrap swirl, and dispatch push animations
   - Pointer-lock FPS look plus click-drag look fallback
   - AABB collision detection against walls, pedestals, tree, tables, conveyors, and house furniture
   - Dropped gifts fall with gravity and soft bounce damping

## Legacy Prototype

The original single-file prototype is preserved at `santas_gift_warehouse.html` for reference.
=======
# christmas-game
>>>>>>> d1de989c4e22dd4b562b3d1b63612080d98f0b79
