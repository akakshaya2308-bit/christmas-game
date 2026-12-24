import * as THREE from 'three';
import { api } from './api.js';
import { audio } from './audio.js';
import { buildWarehouseEnvironment } from './warehouse.js';
import { buildPersonalHouse, HOUSE_ORIGIN } from './house.js';
import { pbr, SHARED_MATS, loadNormalizedGiftModel, buildFittedWrapOverlay } from './models.js';

const $ = (id) => document.getElementById(id);
function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
let toastTimer = null;
function toast(msg, ms = 3200) {
  const el = $('toast');
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.style.opacity = '0', ms);
}

// ============================================================
// THREE.JS RENDERER, SCENE & LIGHTING
// ============================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10253a);
scene.fog = new THREE.FogExp2(0x10253a, 0.0082);

const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 220);
camera.position.set(0, 1.72, 13.5);
scene.add(camera);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
document.body.appendChild(renderer.domElement);

// Studio-quality festive lighting
scene.add(new THREE.HemisphereLight(0xf3f7ff, 0x5c3e2f, 1.25));
const sunLight = new THREE.DirectionalLight(0xffe7bf, 1.65);
sunLight.position.set(-18, 28, 16);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -52;
sunLight.shadow.camera.right = 52;
sunLight.shadow.camera.top = 52;
sunLight.shadow.camera.bottom = -52;
sunLight.shadow.bias = -0.0006;
scene.add(sunLight);
const rimLight = new THREE.DirectionalLight(0x9bd2ff, 0.55);
rimLight.position.set(26, 16, -20);
scene.add(rimLight);

// Build environments
const warehouse = buildWarehouseEnvironment(scene);
const house = buildPersonalHouse(scene);

// Falling magical snow particles (ambient atmosphere)
const snowGeo = new THREE.BufferGeometry();
const snowN = 800;
const snowPos = new Float32Array(snowN * 3);
const snowVel = [];
for (let i = 0; i < snowN; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 260 + 60;
  snowPos[i * 3 + 1] = Math.random() * 20;
  snowPos[i * 3 + 2] = (Math.random() - 0.5) * 120 + 10;
  snowVel.push(0.45 + Math.random() * 0.7);
}
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snowPts = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({ color: 0xf0f8ff, size: 0.085, transparent: true, opacity: 0.72 })
);
scene.add(snowPts);

// Sparkle Burst Particle System
const sparkles = [];
const sparkGeo = new THREE.OctahedronGeometry(0.065, 0);
const sparkColors = [0xffe066, 0xffffff, 0xff5a68, 0x6bf2a8];
function spawnSparkles(pos, count = 22) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(
      sparkGeo,
      new THREE.MeshBasicMaterial({ color: sparkColors[i % sparkColors.length], transparent: true, opacity: 1 })
    );
    m.position.copy(pos);
    const a = Math.random() * Math.PI * 2;
    const sp = 1.1 + Math.random() * 2.5;
    scene.add(m);
    sparkles.push({
      mesh: m,
      vel: new THREE.Vector3(Math.cos(a) * sp, 1.5 + Math.random() * 2.4, Math.sin(a) * sp),
      life: 0,
      maxLife: 0.65 + Math.random() * 0.45
    });
  }
}

// Target ring & Search Waypoint Beacon
const targetRing = new THREE.Mesh(
  new THREE.RingGeometry(0.48, 0.62, 28),
  new THREE.MeshBasicMaterial({ color: 0xffe066, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
);
targetRing.rotation.x = -Math.PI / 2;
targetRing.visible = false;
scene.add(targetRing);

const waypointGroup = new THREE.Group();
waypointGroup.visible = false;
const wpBeam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.18, 0.52, 6.2, 20, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
);
wpBeam.position.y = 3.1;
const wpRing = new THREE.Mesh(
  new THREE.RingGeometry(0.75, 1.0, 32),
  new THREE.MeshBasicMaterial({ color: 0xffe066, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
);
wpRing.rotation.x = -Math.PI / 2; wpRing.position.y = 0.06;
const wpArrow = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.32, 0),
  pbr(0xffe066, { emissive: 0xffaa00, emissiveIntensity: 0.95 })
);
wpArrow.position.y = 2.1;
waypointGroup.add(wpBeam, wpRing, wpArrow);
scene.add(waypointGroup);

// ============================================================
// FIRST-PERSON SANTA CLAUS HANDS VIEWMODEL
// ============================================================
const viewModel = new THREE.Group();
camera.add(viewModel);

const vmLight = new THREE.PointLight(0xfff0d4, 0.95, 3.6);
vmLight.position.set(0.1, 0.25, -0.35);
viewModel.add(vmLight);

const santaRedMat = pbr(0xc91b2a, { roughness: 0.72, emissive: 0x240406, emissiveIntensity: 0.16 });
const santaFurMat = pbr(0xfbf9f4, { roughness: 0.92, emissive: 0x161614, emissiveIntensity: 0.1 });
const santaGloveMat = pbr(0xffffff, { roughness: 0.65, emissive: 0x181816, emissiveIntensity: 0.1 });
const santaBeltMat = pbr(0x211918, { roughness: 0.55 });

function buildSantaArm(side) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.rotation.x = -Math.PI / 2;
  root.add(body);

  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.114, 0.56, 18), santaRedMat);
  sleeve.position.y = 0.02;
  body.add(sleeve);

  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.011, 8, 18), SHARED_MATS.gold);
  trim.rotation.x = Math.PI / 2; trim.position.y = 0.265;
  body.add(trim);

  const cuff = new THREE.Group();
  cuff.position.y = 0.315;
  cuff.add(new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.108, 0.1, 18), santaFurMat));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), santaFurMat);
    puff.position.set(Math.cos(a) * 0.096, i % 2 ? 0.014 : -0.014, Math.sin(a) * 0.096);
    cuff.add(puff);
  }
  body.add(cuff);

  const glove = new THREE.Group();
  glove.position.y = 0.425;
  body.add(glove);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), santaGloveMat);
  palm.scale.set(0.86, 1.05, 1.0);
  glove.add(palm);

  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.055, 6, 8), santaGloveMat);
    f.position.set(side * 0.016, 0.075 - Math.abs(i - 1.5) * 0.008, 0.042 - i * 0.026);
    f.rotation.z = side * 0.52;
    glove.add(f);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.048, 6, 8), santaGloveMat);
  thumb.position.set(-side * 0.028, 0.012, 0.068);
  thumb.rotation.x = 0.6; thumb.rotation.z = -side * 0.35;
  glove.add(thumb);

  viewModel.add(root);
  return { root, glove };
}

const leftArm = buildSantaArm(-1);
const rightArm = buildSantaArm(1);

// Subtle jolly Santa belly & gold buckle when looking down
const santaBelly = new THREE.Group();
const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), santaRedMat);
bMesh.position.set(0, -1.04, -0.34); bMesh.scale.set(1.12, 0.92, 0.88);
const bBelt = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.055, 10, 28), santaBeltMat);
bBelt.position.set(0, -0.89, -0.36); bBelt.rotation.x = Math.PI / 2 - 0.14; bBelt.scale.set(1.06, 0.9, 1.0);
const bBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.045), SHARED_MATS.gold);
bBuckle.position.set(0, -0.82, -0.77); bBuckle.rotation.x = -0.18;
santaBelly.add(bMesh, bBelt, bBuckle);
viewModel.add(santaBelly);

const heldMount = new THREE.Group();
heldMount.position.set(0, -0.25, -0.74);
viewModel.add(heldMount);

// ============================================================
// GAME STATE
// ============================================================
let currentUser = null;
let currentHouseCfg = null;
let currentEnv = 'warehouse'; // 'warehouse' | 'house'
let warehouseGifts = [];      // interactive entities loaded from DB
let carriedGift = null;
let hoveredGift = null;
let hoveredReceived = null;
let activeWaypoint = null;    // gift entity being guided to
let autoGlideTarget = null;   // THREE.Vector3 when user clicks "Walk There"
let conveyorGifts = [];
let unreadNotifs = 0;
let activeModal = null;
let houseDrawerOpen = false;
let receivedDeliveries = [];
let unwrapTarget = null;

// Physics / Motion State
let yaw = 0, pitch = 0, vy = 0, onGround = true, locked = false, dragLooking = false;
let carryBlend = 0, pickupAnim = 0, wrapAnim = 0, dispatchAnim = 0;
let swayX = 0, swayY = 0, bobPhase = 0, lastStepPhase = 0;
const keys = {};

const PLAYER_RADIUS = 0.48;
const EYE_HEIGHT = 1.72;

// ============================================================
// LOAD & SPAWN CURATED 3D GIFTS FROM BACKEND DATABASE
// ============================================================
const giftGroup = new THREE.Group();
scene.add(giftGroup);

async function syncWarehouseGiftsFromDB() {
  try {
    const res = await api.listGifts();
    const defs = res.gifts || [];
    // Clear existing non-carried warehouse entities
    for (const g of warehouseGifts) {
      if (g !== carriedGift) giftGroup.remove(g.mesh);
    }
    const nextList = carriedGift ? [carriedGift] : [];

    for (const def of defs) {
      if (carriedGift && carriedGift.def.id === def.id) continue;
      const { modelRoot, size, shapeHint } = await loadNormalizedGiftModel(def);
      const mesh = new THREE.Group();
      mesh.add(modelRoot);
      const px = def.position?.x ?? 0;
      const pz = def.position?.z ?? 6;
      const surfaceY = def.position?.y ?? 0.9;
      mesh.position.set(px, surfaceY + size.y / 2, pz);
      mesh.rotation.y = def.rotationY || 0;
      giftGroup.add(mesh);

      nextList.push({
        def,
        mesh,
        modelRoot,
        wrapOverlay: null,
        size,
        maxDim: Math.max(size.x, size.y, size.z),
        shapeHint,
        wrapMode: def.wrapMode || 'fitted',
        paperIdx: def.paperStyle >= 0 ? def.paperStyle : Math.floor(Math.random() * 5),
        wrapped: false,
        status: 'world',
        vel: new THREE.Vector3(0, 0, 0)
      });
    }
    warehouseGifts = nextList;
  } catch (err) {
    console.error('[Gifts] Failed to sync warehouse gifts:', err);
    toast('Could not load warehouse gifts from server.');
  }
}

// ============================================================
// AUTH & PERSISTENT SESSION
// ============================================================
let authMode = 'login';

async function loadSession() {
  try {
    const res = await api.me();
    currentUser = res.user;
    currentHouseCfg = res.house;
    unreadNotifs = res.counts?.unread || 0;
    refreshAuthUI(res.counts);
    if (currentUser) {
      house.applyHouseConfig(currentHouseCfg);
      populateHouseForm(currentHouseCfg);
      await loadReceivedGiftsForHouse();
    }
  } catch (err) {
    console.error('[Auth]', err);
  }
}

function refreshAuthUI(counts = null) {
  const signedIn = !!currentUser;
  $('btn-account').textContent = signedIn ? `🎅 ${currentUser.name}` : '👤 Sign In';
  $('btn-gifts-history').style.display = signedIn ? 'inline-flex' : 'none';
  $('btn-notifs').style.display = signedIn ? 'inline-flex' : 'none';
  $('btn-customize-house').style.display = (signedIn && currentEnv === 'house') ? 'inline-flex' : 'none';

  const nb = $('notif-badge');
  if (unreadNotifs > 0) { nb.style.display = 'inline-grid'; nb.textContent = unreadNotifs > 9 ? '9+' : String(unreadNotifs); }
  else nb.style.display = 'none';

  $('auth-signed-in').style.display = signedIn ? 'block' : 'none';
  $('auth-forms').style.display = signedIn ? 'none' : 'block';
  if (signedIn) {
    $('me-name').textContent = currentUser.name;
    $('me-email').textContent = currentUser.email;
    if (counts) {
      $('me-sent').textContent = String(counts.sent ?? 0);
      $('me-received').textContent = String(counts.received ?? 0);
    }
  }
}

document.querySelectorAll('[data-auth-tab]').forEach(btn => {
  btn.addEventListener('click', () => {
    authMode = btn.dataset.authTab;
    document.querySelectorAll('[data-auth-tab]').forEach(b => b.classList.toggle('active', b === btn));
    $('auth-name-wrap').style.display = authMode === 'register' ? 'flex' : 'none';
    $('btn-auth-submit').textContent = authMode === 'register' ? 'Create Account & My House' : 'Sign In';
    $('auth-err').textContent = '';
  });
});

$('auth-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('auth-err').textContent = '';
  try {
    const email = $('auth-email').value.trim();
    const password = $('auth-pass').value;
    const res = authMode === 'register'
      ? await api.register({ name: $('auth-name').value.trim(), email, password })
      : await api.login({ email, password });

    currentUser = res.user;
    currentHouseCfg = res.house;
    house.applyHouseConfig(currentHouseCfg);
    populateHouseForm(currentHouseCfg);
    await loadReceivedGiftsForHouse();
    const me = await api.me();
    unreadNotifs = me.counts?.unread || 0;
    refreshAuthUI(me.counts);
    closeModal('modal-auth');
    toast(`Welcome, ${currentUser.name}! Your Christmas House is ready.`);
    if (carriedGift && carriedGift.wrapped && isInDispatchZone()) {
      openDispatchModal();
    }
  } catch (err) {
    $('auth-err').textContent = err.message;
  }
});

$('btn-logout').addEventListener('click', async () => {
  await api.logout();
  currentUser = null;
  currentHouseCfg = null;
  unreadNotifs = 0;
  receivedDeliveries = [];
  await house.renderReceivedGifts([]);
  houseDrawerOpen = false;
  $('house-drawer').classList.remove('open');
  refreshAuthUI();
  closeModal('modal-auth');
  if (currentEnv === 'house') navigateTo('warehouse');
  toast('Signed out.');
});

$('btn-auth-visit-house').addEventListener('click', () => {
  closeModal('modal-auth');
  navigateTo('house');
});

// ============================================================
// PERSONAL CHRISTMAS HOUSE CUSTOMIZATION
// ============================================================
function populateHouseForm(cfg) {
  if (!cfg) return;
  $('hc-title').value = cfg.houseTitle || '';
  $('hc-theme').value = cfg.theme || 'cozy_cabin';
  $('hc-ext-color').value = cfg.exteriorColor || '#b5383e';
  $('hc-roof-color').value = cfg.roofColor || '#2b4d59';
  $('hc-trim-color').value = cfg.trimColor || '#f6efe0';
  $('hc-wall-color').value = cfg.wallColor || '#2d635d';
  $('hc-floor').value = cfg.floorStyle || 'warm_oak';
  $('hc-tree-theme').value = cfg.treeTheme || 'classic_red_gold';
  $('hc-star').value = cfg.treeStarStyle || 'gold_star';
  $('hc-lights-color').value = cfg.lightsColor || '#ffd978';
  const d = cfg.decorations || {};
  $('hc-fireplace').value = d.fireplaceStyle || 'brick';
  $('hc-skirt-color').value = d.treeSkirtColor || '#b51d2d';
  $('hc-density').value = d.ornamentDensity || 'lush';
  $('hc-dec-wreath').checked = d.wreath !== false;
  $('hc-dec-garland').checked = d.garland !== false;
  $('hc-dec-stockings').checked = d.stockings !== false;
  $('hc-dec-rug').checked = d.rug !== false;
  $('hc-dec-fairy').checked = d.fairyLights !== false;
  $('hc-dec-snowman').checked = d.snowmanOutside !== false;
  $('hc-dec-candy').checked = d.candyCanes !== false;
}

function readHouseForm() {
  return {
    houseTitle: $('hc-title').value.trim() || 'My Christmas House',
    theme: $('hc-theme').value,
    exteriorColor: $('hc-ext-color').value,
    roofColor: $('hc-roof-color').value,
    trimColor: $('hc-trim-color').value,
    wallColor: $('hc-wall-color').value,
    floorStyle: $('hc-floor').value,
    treeTheme: $('hc-tree-theme').value,
    treeStarStyle: $('hc-star').value,
    lightsColor: $('hc-lights-color').value,
    decorations: {
      fireplaceStyle: $('hc-fireplace').value,
      treeSkirtColor: $('hc-skirt-color').value,
      ornamentDensity: $('hc-density').value,
      wreath: $('hc-dec-wreath').checked,
      garland: $('hc-dec-garland').checked,
      stockings: $('hc-dec-stockings').checked,
      rug: $('hc-dec-rug').checked,
      fairyLights: $('hc-dec-fairy').checked,
      snowmanOutside: $('hc-dec-snowman').checked,
      candyCanes: $('hc-dec-candy').checked
    }
  };
}

// Live theme presets when selecting house theme
const THEME_PRESETS = {
  cozy_cabin: { exteriorColor: '#b5383e', roofColor: '#2b4d59', trimColor: '#f6efe0', wallColor: '#2d635d', floorStyle: 'warm_oak' },
  candy_cottage: { exteriorColor: '#d94862', roofColor: '#f7dce4', trimColor: '#fff8ef', wallColor: '#6d3145', floorStyle: 'festive_checker' },
  winter_palace: { exteriorColor: '#4c7ca3', roofColor: '#d6ecfa', trimColor: '#ffffff', wallColor: '#1f445c', floorStyle: 'frosted_pine' },
  nordic_pine: { exteriorColor: '#2f5e4d', roofColor: '#1f3631', trimColor: '#e9d3a3', wallColor: '#334d43', floorStyle: 'dark_walnut' }
};
$('hc-theme').addEventListener('change', () => {
  const pre = THEME_PRESETS[$('hc-theme').value];
  if (pre) {
    $('hc-ext-color').value = pre.exteriorColor;
    $('hc-roof-color').value = pre.roofColor;
    $('hc-trim-color').value = pre.trimColor;
    $('hc-wall-color').value = pre.wallColor;
    $('hc-floor').value = pre.floorStyle;
  }
  house.applyHouseConfig(readHouseForm());
});

[
  'hc-title', 'hc-ext-color', 'hc-roof-color', 'hc-trim-color', 'hc-wall-color',
  'hc-floor', 'hc-fireplace', 'hc-tree-theme', 'hc-star', 'hc-lights-color',
  'hc-skirt-color', 'hc-density', 'hc-dec-wreath', 'hc-dec-garland',
  'hc-dec-stockings', 'hc-dec-rug', 'hc-dec-fairy', 'hc-dec-snowman', 'hc-dec-candy'
].forEach(id => {
  $(id).addEventListener('input', () => {
    $('hc-status').textContent = '';
    house.applyHouseConfig(readHouseForm());
  });
});

$('btn-save-house').addEventListener('click', async () => {
  if (!currentUser) { openModal('modal-auth'); return; }
  try {
    const res = await api.saveMyHouse(readHouseForm());
    currentHouseCfg = res.house;
    house.applyHouseConfig(currentHouseCfg);
    $('hc-status').textContent = '✅ Saved permanently to your account!';
    toast('House customizations saved!');
  } catch (err) {
    toast('Error saving house: ' + err.message);
  }
});

$('btn-customize-house').addEventListener('click', () => {
  if (!currentUser) { openModal('modal-auth'); return; }
  houseDrawerOpen = !houseDrawerOpen;
  $('house-drawer').classList.toggle('open', houseDrawerOpen);
  if (houseDrawerOpen && document.pointerLockElement === renderer.domElement) document.exitPointerLock();
});
$('btn-close-house-drawer').addEventListener('click', () => {
  houseDrawerOpen = false;
  $('house-drawer').classList.remove('open');
});

async function loadReceivedGiftsForHouse() {
  if (!currentUser) return;
  try {
    const res = await api.receivedDeliveries();
    receivedDeliveries = res.deliveries || [];
    await house.renderReceivedGifts(receivedDeliveries);
  } catch (err) {
    console.warn('[House] Could not load received gifts:', err);
  }
}

// ============================================================
// NAVIGATION (SMOOTH FADE TRANSITIONS BETWEEN ENVIRONMENTS)
// ============================================================
function navigateTo(dest) {
  if (dest === 'house' && !currentUser) {
    toast('Sign in or create an account to enter your Personal Christmas House!');
    openModal('modal-auth');
    return;
  }

  const veil = $('fade-veil');
  const labels = {
    house: `🏠 Traveling to ${currentHouseCfg?.houseTitle || 'My Christmas House'}...`,
    warehouse: "🏭 Entering Santa's Gift Warehouse...",
    wrapping: '🎀 Heading to Gift Wrapping Atelier...',
    dispatch: '🛷 Entering Grand Dispatch Area...'
  };
  veil.textContent = labels[dest] || 'Traveling...';
  veil.classList.add('active');
  audio.sfx('warp');
  autoGlideTarget = null;

  setTimeout(async () => {
    document.querySelectorAll('.nav-pill[data-nav]').forEach(p => p.classList.toggle('active', p.dataset.nav === dest));
    houseDrawerOpen = false;
    $('house-drawer').classList.remove('open');

    if (dest === 'house') {
      currentEnv = 'house';
      camera.position.copy(house.spawnPos);
      yaw = 0; pitch = -0.05;
      await loadReceivedGiftsForHouse();
      $('search-bar').style.display = 'none';
      $('btn-customize-house').style.display = 'inline-flex';
    } else {
      currentEnv = 'warehouse';
      $('search-bar').style.display = 'block';
      $('btn-customize-house').style.display = 'none';
      if (dest === 'warehouse') { camera.position.set(0, EYE_HEIGHT, 13.5); yaw = 0; pitch = 0; }
      if (dest === 'wrapping') { camera.position.set(25.5, EYE_HEIGHT, 0); yaw = -Math.PI / 2; pitch = -0.04; }
      if (dest === 'dispatch') { camera.position.set(0, EYE_HEIGHT, 24.5); yaw = Math.PI; pitch = -0.05; }
    }
    vy = 0; onGround = true;
    $('center-overlay').style.display = 'none';
    setTimeout(() => veil.classList.remove('active'), 160);
  }, 240);
}

document.querySelectorAll('.nav-pill[data-nav]').forEach(btn => {
  btn.addEventListener('click', () => navigateTo(btn.dataset.nav));
});

// ============================================================
// WAREHOUSE GIFT SEARCH & GUIDED NAVIGATION
// ============================================================
let searchDebounce = null;
const searchInput = $('gift-search-input');
const searchResults = $('gift-search-results');

searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim();
  $('btn-clear-search').style.display = q ? 'inline-flex' : 'none';
  clearTimeout(searchDebounce);
  if (!q) { searchResults.classList.remove('open'); return; }
  searchDebounce = setTimeout(() => runGiftSearch(q), 150);
});
searchInput.addEventListener('focus', () => {
  if (searchInput.value.trim()) runGiftSearch(searchInput.value.trim());
});
$('btn-clear-search').addEventListener('click', () => {
  searchInput.value = '';
  $('btn-clear-search').style.display = 'none';
  searchResults.classList.remove('open');
});
document.addEventListener('click', (e) => {
  if (!$('search-bar').contains(e.target)) searchResults.classList.remove('open');
});

async function runGiftSearch(q) {
  try {
    const res = await api.listGifts({ q });
    const list = res.gifts || [];
    if (!list.length) {
      searchResults.innerHTML = `<div style="padding:10px;font-size:12.5px;color:var(--muted);">No warehouse gifts match "<b>${escapeHtml(q)}</b>".</div>`;
      searchResults.classList.add('open');
      return;
    }
    searchResults.innerHTML = list.map(g => `
      <div class="search-item" data-gid="${g.id}">
        <div>
          <div class="sname">🎁 ${escapeHtml(g.name)}</div>
          <div class="smeta">${escapeHtml(g.area.toUpperCase())} • ${escapeHtml(g.keywords || g.category)}</div>
        </div>
        <span class="badge">Guide →</span>
      </div>
    `).join('');
    searchResults.classList.add('open');

    searchResults.querySelectorAll('.search-item').forEach(row => {
      row.addEventListener('click', () => {
        const entity = warehouseGifts.find(x => x.def.id === row.dataset.gid);
        searchResults.classList.remove('open');
        if (!entity) return;
        guideToGift(entity);
      });
    });
  } catch (err) {
    toast('Search failed: ' + err.message);
  }
}

function guideToGift(entity) {
  if (currentEnv !== 'warehouse') navigateTo('warehouse');
  activeWaypoint = entity;
  $('waypoint-text').textContent = `Target: "${entity.def.name}" (${entity.def.area.toUpperCase()})`;
  $('waypoint-chip').classList.add('show');
  toast(`Guiding Santa to "${entity.def.name}"! Follow the glowing golden beacon.`);
}

$('btn-clear-waypoint').addEventListener('click', () => {
  activeWaypoint = null;
  autoGlideTarget = null;
  waypointGroup.visible = false;
  $('waypoint-chip').classList.remove('show');
});

$('btn-glide-waypoint').addEventListener('click', () => {
  if (!activeWaypoint) return;
  const gp = activeWaypoint.mesh.position.clone();
  autoGlideTarget = gp;
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  $('center-overlay').style.display = 'none';
  toast(`Walking smoothly toward "${activeWaypoint.def.name}"...`);
});

// ============================================================
// INTERACTIONS: PICK UP, WRAP, DROP, DISPATCH, UNWRAP
// ============================================================
function isInWrappingZone() {
  return currentEnv === 'warehouse' && camera.position.x >= 24 && camera.position.x <= 54 && camera.position.z >= -9.5 && camera.position.z <= 9.5;
}
function isInDispatchZone() {
  return currentEnv === 'warehouse' && camera.position.x >= -13 && camera.position.x <= 13 && camera.position.z >= 25.5 && camera.position.z <= 52;
}

function updateCarryChip() {
  const chip = $('carry-chip');
  chip.className = 'carry-chip';
  if (!carriedGift) {
    chip.textContent = currentEnv === 'house'
      ? 'Walk to your tree & press E on a gift'
      : 'Pick up a 3D gift to begin';
  } else if (!carriedGift.wrapped) {
    chip.textContent = `Carrying "${carriedGift.def.name}" → Wrapping Area`;
    chip.classList.add('wrap-next');
  } else {
    chip.textContent = `Wrapped "${carriedGift.def.name}" → Dispatch Area`;
    chip.classList.add('dispatch-next');
  }
}

const tmpDir = new THREE.Vector3();
const tmpVec = new THREE.Vector3();
function findTargetWarehouseGift() {
  if (currentEnv !== 'warehouse' || carriedGift) return null;
  camera.getWorldDirection(tmpDir);
  let best = null, bestScore = Infinity;
  for (const g of warehouseGifts) {
    if (g.status !== 'world') continue;
    const dist = camera.position.distanceTo(g.mesh.position);
    if (dist > 4.2) continue;
    tmpVec.subVectors(g.mesh.position, camera.position).normalize();
    const dot = tmpDir.dot(tmpVec);
    if (dot < 0.35 && dist > 2.2) continue;
    const score = dist - dot * 1.4;
    if (score < bestScore) { bestScore = score; best = g; }
  }
  return best;
}

function findTargetReceivedGift() {
  if (currentEnv !== 'house') return null;
  const list = house.getReceivedEntities();
  camera.getWorldDirection(tmpDir);
  let best = null, bestScore = Infinity;
  for (const e of list) {
    const dist = camera.position.distanceTo(e.worldPos);
    if (dist > 4.5) continue;
    tmpVec.subVectors(e.worldPos, camera.position).normalize();
    const dot = tmpDir.dot(tmpVec);
    if (dot < 0.3 && dist > 2.4) continue;
    const score = dist - dot * 1.2;
    if (score < bestScore) { bestScore = score; best = e; }
  }
  return best;
}

function pickUpGift(g) {
  carriedGift = g;
  g.status = 'carried';
  g.vel.set(0, 0, 0);
  if (activeWaypoint === g) {
    activeWaypoint = null;
    autoGlideTarget = null;
    waypointGroup.visible = false;
    $('waypoint-chip').classList.remove('show');
  }
  heldMount.add(g.mesh);
  g.mesh.position.set(0, 0, 0);
  g.mesh.rotation.set(0.14, 0.25, 0);
  const norm = 0.38 / Math.max(g.maxDim, 0.25);
  g.mesh.scale.setScalar(norm);
  g.mesh.traverse(c => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = false; } });
  pickupAnim = 1;
  audio.sfx('pickup');
  updateCarryChip();
  toast(g.wrapped
    ? `Picked up wrapped "${g.def.name}". Take it to Grand Dispatch!`
    : `Picked up "${g.def.name}"! Carry it to the Wrapping Atelier and press E.`);
}

function dropCarriedGift() {
  if (!carriedGift) return;
  const g = carriedGift;
  carriedGift = null;
  g.status = 'world';
  giftGroup.add(g.mesh);
  g.mesh.scale.setScalar(1);
  g.mesh.rotation.set(0, yaw, 0);
  g.mesh.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const dropPos = camera.position.clone().addScaledVector(fwd, 1.55);
  dropPos.y = Math.max(g.size.y / 2 + 0.35, camera.position.y - 0.5);
  g.mesh.position.copy(dropPos);
  // Subtle forward toss velocity with natural gravity!
  g.vel.set(fwd.x * 1.6, 0.8, fwd.z * 1.6);
  audio.sfx('drop');
  updateCarryChip();
}

function wrapCarriedGift() {
  if (!carriedGift || carriedGift.wrapped) return;
  const g = carriedGift;
  g.wrapped = true;
  if (g.wrapOverlay) g.mesh.remove(g.wrapOverlay);
  g.wrapOverlay = buildFittedWrapOverlay({
    bw: g.size.x, bh: g.size.y, bd: g.size.z,
    paperIdx: g.paperIdx,
    shapeHint: g.shapeHint,
    wrapMode: g.wrapMode,
    tagTitle: g.def.name,
    tagSub: 'North Pole Workshop'
  });
  g.mesh.add(g.wrapOverlay);
  g.modelRoot.visible = (g.wrapMode === 'ribboned');
  wrapAnim = 1;
  audio.sfx('wrap');
  const wp = new THREE.Vector3();
  heldMount.getWorldPosition(wp);
  spawnSparkles(wp, 28);
  updateCarryChip();
  toast(`Wrapped "${g.def.name}" (${g.shapeHint} shape fit)! Head to Grand Dispatch & press E to send.`);
}

// ============================================================
// GIFT SENDING & VERIFIED RECIPIENT DELIVERY
// ============================================================
let recipientVerified = false;
let lookupTimer = null;

async function openDispatchModal() {
  if (!carriedGift || !carriedGift.wrapped) return;
  openModal('modal-dispatch');
  $('disp-err').textContent = '';
  $('disp-lookup-status').textContent = '';
  $('disp-gift-summary').textContent = `Sending "${carriedGift.def.name}" (${carriedGift.shapeHint} fit)`;
  $('disp-paper').value = String(carriedGift.paperIdx);

  if (!currentUser) {
    $('disp-auth-gate').style.display = 'block';
    $('disp-form').style.display = 'none';
    return;
  }
  $('disp-auth-gate').style.display = 'none';
  $('disp-form').style.display = 'block';
  recipientVerified = false;

  try {
    const res = await api.playerDirectory();
    const sel = $('disp-player-select');
    sel.innerHTML = '<option value="">-- Choose a registered recipient --</option>';
    for (const p of res.players || []) {
      const opt = document.createElement('option');
      opt.value = p.email;
      opt.textContent = `${p.name} (${p.email})${p.isSelf ? ' [You]' : ''}`;
      sel.appendChild(opt);
    }
  } catch {}
}

$('btn-disp-login').addEventListener('click', () => openModal('modal-auth'));
$('disp-player-select').addEventListener('change', () => {
  const v = $('disp-player-select').value;
  if (v) { $('disp-email').value = v; verifyRecipientEmail(v); }
});
$('disp-email').addEventListener('input', () => {
  clearTimeout(lookupTimer);
  recipientVerified = false;
  const email = $('disp-email').value.trim();
  if (!email) { $('disp-lookup-status').textContent = ''; return; }
  lookupTimer = setTimeout(() => verifyRecipientEmail(email), 280);
});

async function verifyRecipientEmail(email) {
  const st = $('disp-lookup-status');
  st.style.color = 'var(--muted)';
  st.textContent = 'Checking registered accounts...';
  try {
    const res = await api.lookupPlayer(email);
    if (res.exists) {
      recipientVerified = true;
      st.style.color = 'var(--mint)';
      st.textContent = `✅ Registered House Found: ${res.player.name} (${res.player.email})`;
    } else {
      recipientVerified = false;
      st.style.color = 'var(--danger)';
      st.textContent = `✕ ${res.reason || 'Unregistered email address.'}`;
    }
  } catch (err) {
    st.style.color = 'var(--danger)';
    st.textContent = err.message;
  }
}

$('disp-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentUser || !carriedGift) return;
  $('disp-err').textContent = '';
  const recipientEmail = $('disp-email').value.trim();
  const btn = $('btn-disp-submit');
  btn.disabled = true;

  try {
    const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const paperIdx = parseInt($('disp-paper').value, 10) || 0;
    const res = await api.sendDelivery({
      giftId: carriedGift.def.id,
      recipientEmail,
      personalNote: $('disp-note').value.trim(),
      wrapPaperIdx: paperIdx,
      wrapMode: carriedGift.wrapMode,
      clientRequestId: requestId
    });

    // Launch gift onto conveyor belt visually & respawn a fresh copy in warehouse!
    const sentGift = carriedGift;
    carriedGift = null;
    dispatchAnim = 1;
    audio.sfx('dispatch');

    scene.add(sentGift.mesh);
    sentGift.mesh.scale.setScalar(0.85);
    sentGift.mesh.rotation.set(0, 0, 0);
    sentGift.mesh.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    const bz = warehouse.beltZs[conveyorGifts.length % warehouse.beltZs.length];
    sentGift.mesh.position.set(-7.5, 1.38 + (sentGift.size.y * 0.85) / 2, bz);
    conveyorGifts.push(sentGift);
    spawnSparkles(sentGift.mesh.position.clone().add(new THREE.Vector3(0, 0.35, 0)), 32);
    if (conveyorGifts.length > 10) { const old = conveyorGifts.shift(); scene.remove(old.mesh); }

    updateCarryChip();
    closeModal('modal-dispatch');
    $('disp-email').value = '';
    $('disp-player-select').value = '';
    toast(`🎉 "${sentGift.def.name}" delivered under ${res.delivery.recipientName}'s Christmas tree!`, 4500);

    // Refresh warehouse stock copy & own received gifts if sent to self
    await syncWarehouseGiftsFromDB();
    if (res.delivery.recipientEmail === currentUser.email) await loadReceivedGiftsForHouse();
  } catch (err) {
    $('disp-err').textContent = err.message;
  } finally {
    btn.disabled = false;
  }
});

// ============================================================
// 3D GIFT OPENING REVEAL MODAL
// ============================================================
let unwrapRenderer, unwrapScene, unwrapCam, unwrapRoot;

function initUnwrapViewport() {
  if (unwrapRenderer) return;
  const wrap = $('unwrap-canvas-wrap');
  unwrapScene = new THREE.Scene();
  unwrapScene.add(new THREE.HemisphereLight(0xfff6e5, 0x264147, 1.4));
  const l = new THREE.DirectionalLight(0xffe7bc, 2.0);
  l.position.set(2.5, 4, 3); unwrapScene.add(l);
  unwrapRoot = new THREE.Group();
  unwrapScene.add(unwrapRoot);
  unwrapCam = new THREE.PerspectiveCamera(42, Math.max(1, wrap.clientWidth) / Math.max(1, wrap.clientHeight), 0.1, 20);
  unwrapCam.position.set(0, 1.15, 2.5);
  unwrapCam.lookAt(0, 0.45, 0);
  unwrapRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  unwrapRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  unwrapRenderer.setSize(wrap.clientWidth, wrap.clientHeight);
  unwrapRenderer.outputColorSpace = THREE.SRGBColorSpace;
  wrap.appendChild(unwrapRenderer.domElement);

  const tick = () => {
    requestAnimationFrame(tick);
    if (unwrapRoot && $('modal-unwrap').classList.contains('open')) {
      unwrapRoot.rotation.y += 0.014;
      unwrapRenderer.render(unwrapScene, unwrapCam);
    }
  };
  tick();
}

async function openUnwrapModal(delivery) {
  unwrapTarget = delivery;
  openModal('modal-unwrap');
  initUnwrapViewport();
  setTimeout(() => {
    const wrap = $('unwrap-canvas-wrap');
    unwrapCam.aspect = Math.max(1, wrap.clientWidth) / Math.max(1, wrap.clientHeight);
    unwrapCam.updateProjectionMatrix();
    unwrapRenderer.setSize(wrap.clientWidth, wrap.clientHeight);
  }, 40);

  const gName = delivery.gift?.name || 'Christmas Gift';
  $('unwrap-title').textContent = delivery.isOpened ? `🎁 ${gName}` : '🎁 A Gift For You!';
  $('unwrap-sub').textContent = `From ${delivery.senderName} (${delivery.senderEmail}) • ${new Date(delivery.createdAt).toLocaleString()}`;
  $('unwrap-note-box').textContent = `“${delivery.personalNote}”`;
  $('unwrap-desc').textContent = delivery.isOpened ? (delivery.gift?.description || '') : 'Click "Unwrap Present!" to reveal the 3D gift hidden inside!';
  $('btn-confirm-unwrap').style.display = delivery.isOpened ? 'none' : 'inline-flex';

  while (unwrapRoot.children.length) unwrapRoot.remove(unwrapRoot.children[0]);
  const { modelRoot, size, shapeHint } = await loadNormalizedGiftModel(delivery.gift || {});
  const box = new THREE.Group();
  box.position.y = size.y / 2;
  box.add(modelRoot);
  if (!delivery.isOpened) {
    const ov = buildFittedWrapOverlay({
      bw: size.x, bh: size.y, bd: size.z,
      paperIdx: delivery.wrapPaperIdx ?? 0,
      shapeHint,
      wrapMode: delivery.wrapMode || 'fitted',
      tagTitle: `From: ${delivery.senderName}`,
      tagSub: 'Tap Unwrap!'
    });
    box.add(ov);
    modelRoot.visible = (delivery.wrapMode === 'ribboned');
  }
  unwrapRoot.add(box);
}

$('btn-confirm-unwrap').addEventListener('click', async () => {
  if (!unwrapTarget) return;
  try {
    const res = await api.openDelivery(unwrapTarget.id);
    audio.sfx('open');
    await loadReceivedGiftsForHouse();
    await openUnwrapModal(res.delivery);
    toast(`✨ You unwrapped "${res.delivery.gift?.name}" from ${res.delivery.senderName}!`);
  } catch (err) {
    toast(err.message);
  }
});

// ============================================================
// HISTORY & NOTIFICATIONS MODALS
// ============================================================
async function openHistoryModal() {
  openModal('modal-history');
  try {
    const [recRes, sentRes] = await Promise.all([api.receivedDeliveries(), api.sentDeliveries()]);
    const rec = recRes.deliveries || [];
    const sent = sentRes.deliveries || [];
    $('hist-received-list').innerHTML = rec.length
      ? rec.map(d => `
        <div class="list-item">
          <div>
            <b>🎁 ${escapeHtml(d.isOpened ? (d.gift?.name || 'Gift') : 'Wrapped Present')}</b>
            <span class="badge ${d.isOpened ? 'green' : ''}">${d.isOpened ? 'Opened' : 'Unopened'}</span>
            <div class="meta">From: <b>${escapeHtml(d.senderName)}</b> • "${escapeHtml(d.personalNote.slice(0, 65))}"</div>
          </div>
          <button class="btn btn-gold btn-sm" data-open-id="${d.id}">${d.isOpened ? 'Inspect 3D' : 'Unwrap'}</button>
        </div>
      `).join('')
      : '<div class="note">No gifts received under your tree yet.</div>';
    $('hist-received-list').querySelectorAll('[data-open-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = rec.find(x => x.id === btn.dataset.openId);
        if (d) openUnwrapModal(d);
      });
    });

    $('hist-sent-list').innerHTML = sent.length
      ? sent.map(d => `
        <div class="list-item">
          <div>
            <b>🛷 ${escapeHtml(d.gift?.name || 'Gift')}</b>
            <span class="badge ${d.isOpened ? 'green' : 'blue'}">${d.isOpened ? 'Opened by recipient' : 'Delivered under tree'}</span>
            <div class="meta">To: <b>${escapeHtml(d.recipientName)}</b> (${escapeHtml(d.recipientEmail)}) • ${new Date(d.createdAt).toLocaleString()}</div>
          </div>
        </div>
      `).join('')
      : '<div class="note">You have not sent any gifts yet. Pick one in the warehouse, wrap it, and dispatch it!</div>';
  } catch (err) {
    toast(err.message);
  }
}

async function openNotifsModal() {
  openModal('modal-notifs');
  try {
    const res = await api.notifications();
    unreadNotifs = res.unread || 0;
    refreshAuthUI();
    const list = res.notifications || [];
    $('notifs-list').innerHTML = list.length
      ? list.map(n => `
        <div class="list-item ${n.isRead ? '' : 'unread'}">
          <div>
            <b>${escapeHtml(n.title)}</b>
            <div class="meta">${escapeHtml(n.message)}</div>
            <div class="meta" style="font-size:10px;">${new Date(n.createdAt).toLocaleString()}</div>
          </div>
          ${n.deliveryId && n.type === 'gift_received' ? `<button class="btn btn-gold btn-sm" data-goto-house="1">Open Tree</button>` : ''}
        </div>
      `).join('')
      : '<div class="note">No notifications yet.</div>';
    $('notifs-list').querySelectorAll('[data-goto-house]').forEach(b => {
      b.addEventListener('click', () => { closeModal('modal-notifs'); navigateTo('house'); });
    });
  } catch (err) {
    toast(err.message);
  }
}

$('btn-mark-all-read').addEventListener('click', async () => {
  await api.readAllNotifications();
  unreadNotifs = 0;
  refreshAuthUI();
  await openNotifsModal();
});

// Poll unread notifications gently every 18s when logged in
setInterval(async () => {
  if (!currentUser) return;
  try {
    const res = await api.notifications();
    if (res.unread > unreadNotifs) {
      audio.sfx('notify');
      toast('🔔 You received a new notification!');
      if (currentEnv === 'house') await loadReceivedGiftsForHouse();
    }
    unreadNotifs = res.unread || 0;
    refreshAuthUI();
  } catch {}
}, 18000);

// ============================================================
// MODALS & HUD BUTTONS
// ============================================================
function openModal(id) {
  document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
  activeModal = id;
  if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  $('center-overlay').style.display = 'none';
  $(id).classList.add('open');
}
function closeModal(id) {
  $(id).classList.remove('open');
  if (activeModal === id) activeModal = null;
}
document.querySelectorAll('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close')));
});
document.querySelectorAll('[data-hist-tab]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-hist-tab]').forEach(b => b.classList.toggle('active', b === btn));
    $('hist-received').classList.toggle('active', btn.dataset.histTab === 'received');
    $('hist-sent').classList.toggle('active', btn.dataset.histTab === 'sent');
  });
});

$('btn-account').addEventListener('click', () => openModal('modal-auth'));
$('btn-start-auth').addEventListener('click', () => openModal('modal-auth'));
$('btn-start-house').addEventListener('click', () => { $('center-overlay').style.display = 'none'; navigateTo('house'); });
$('btn-gifts-history').addEventListener('click', openHistoryModal);
$('btn-notifs').addEventListener('click', openNotifsModal);
$('btn-music').addEventListener('click', () => {
  const on = audio.toggleMusic();
  $('btn-music').textContent = on ? '♪ ON' : '♪ OFF';
  toast(on ? 'Christmas music ON' : 'Christmas music muted');
});

function enterPlayMode() {
  if (!audio.started && audio.musicEnabled) audio.startMusic();
  $('center-overlay').style.display = 'none';
  renderer.domElement.requestPointerLock?.();
}
$('btn-play').addEventListener('click', enterPlayMode);

document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;
});

// Mouse look (works with Pointer Lock AND smooth drag fallback!)
renderer.domElement.addEventListener('mousedown', (e) => {
  if (activeModal || houseDrawerOpen) return;
  if ($('center-overlay').style.display !== 'none') return;
  dragLooking = true;
  if (!locked && e.button === 0 && !audio.started && audio.musicEnabled) audio.startMusic();
});
window.addEventListener('mouseup', () => { dragLooking = false; });
window.addEventListener('mousemove', (e) => {
  if (activeModal || houseDrawerOpen) return;
  if (!locked && !dragLooking) return;
  const dx = e.movementX * 0.0024;
  const dy = e.movementY * 0.0024;
  yaw -= dx;
  pitch = Math.max(-1.42, Math.min(1.42, pitch - dy));
  swayX = Math.max(-0.08, Math.min(0.08, swayX - dx * 0.35));
  swayY = Math.max(-0.08, Math.min(0.08, swayY + dy * 0.35));
});

function handleInteract() {
  if (activeModal) return;
  if (currentEnv === 'house') {
    if (hoveredReceived) openUnwrapModal(hoveredReceived.delivery);
    return;
  }
  if (carriedGift) {
    if (!carriedGift.wrapped && isInWrappingZone()) { wrapCarriedGift(); return; }
    if (carriedGift.wrapped && isInDispatchZone()) { openDispatchModal(); return; }
    if (!carriedGift.wrapped && isInDispatchZone()) { toast('Wrap this gift first at the Wrapping Atelier!'); return; }
    toast(carriedGift.wrapped ? 'Carry this wrapped gift to Grand Dispatch!' : 'Carry this gift to the Wrapping Atelier!');
    return;
  }
  if (hoveredGift) pickUpGift(hoveredGift);
}

window.addEventListener('keydown', (e) => {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if (e.code === 'Escape') {
    if (activeModal) closeModal(activeModal);
    else if (houseDrawerOpen) { houseDrawerOpen = false; $('house-drawer').classList.remove('open'); }
    else if (!locked) $('center-overlay').style.display = 'flex';
    return;
  }
  if (e.key === '/' && !typing) {
    e.preventDefault();
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
    $('search-bar').style.display = 'block';
    searchInput.focus();
    return;
  }
  if (typing || activeModal) return;
  keys[e.code] = true;
  if (e.code === 'KeyE') handleInteract();
  if (e.code === 'KeyQ' && carriedGift) dropCarriedGift();
  if (e.code === 'KeyM') {
    const on = audio.toggleMusic();
    $('btn-music').textContent = on ? '♪ ON' : '♪ OFF';
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

// ============================================================
// COLLISION DETECTION (AABB vs Player Circle)
// ============================================================
function resolveCollisions(pos, colliders) {
  for (const c of colliders) {
    const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = PLAYER_RADIUS - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        const dl = Math.abs(pos.x - c.minX), dr = Math.abs(c.maxX - pos.x);
        const dt = Math.abs(pos.z - c.minZ), db = Math.abs(c.maxZ - pos.z);
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) pos.x = c.minX - PLAYER_RADIUS;
        else if (m === dr) pos.x = c.maxX + PLAYER_RADIUS;
        else if (m === dt) pos.z = c.minZ - PLAYER_RADIUS;
        else pos.z = c.maxZ + PLAYER_RADIUS;
      }
    }
  }
}

function getZoneName() {
  if (currentEnv === 'house') return (currentHouseCfg?.houseTitle || 'MY CHRISTMAS HOUSE').toUpperCase();
  const p = camera.position;
  if (p.x > 19) return 'WRAPPING ATELIER';
  if (p.z > 19) return 'GRAND DISPATCH';
  return 'MAIN WAREHOUSE';
}

// ============================================================
// NATURAL SANTA HAND ANIMATIONS
// ============================================================
function updateHands(dt, t, moveSpeed) {
  const targetCarry = carriedGift ? 1 : 0;
  carryBlend += (targetCarry - carryBlend) * Math.min(1, dt * 10);
  swayX *= Math.pow(0.025, dt);
  swayY *= Math.pow(0.025, dt);
  pickupAnim = Math.max(0, pickupAnim - dt * 3.1);
  wrapAnim = Math.max(0, wrapAnim - dt * 2.0);
  dispatchAnim = Math.max(0, dispatchAnim - dt * 2.9);

  if (moveSpeed > 0.25 && onGround) {
    bobPhase += dt * (moveSpeed > 6.5 ? 12.8 : 8.5);
    if (Math.sin(bobPhase) * Math.sin(lastStepPhase) < 0 && Math.sin(bobPhase) < 0) audio.sfx('step');
    lastStepPhase = bobPhase;
  }
  const amp = moveSpeed > 0.25 && onGround ? (moveSpeed > 6.5 ? 0.026 : 0.015) : 0.005;
  const bobX = Math.cos(bobPhase) * amp * 0.8 + swayX;
  const bobY = Math.abs(Math.sin(bobPhase)) * amp + Math.sin(t * 2.0) * 0.007 + swayY;

  const liftDip = -Math.sin(pickupAnim * Math.PI) * 0.1;
  const wrapSwirl = Math.sin(wrapAnim * Math.PI * 3) * 0.032 * wrapAnim;
  const push = -Math.sin(dispatchAnim * Math.PI) * 0.17;

  const rx = THREE.MathUtils.lerp(0.42, 0.35, carryBlend);
  const ry = THREE.MathUtils.lerp(-0.44, -0.39, carryBlend) + bobY + liftDip + wrapSwirl;
  const rz = THREE.MathUtils.lerp(-0.22, -0.28, carryBlend) + push;
  const pArm = THREE.MathUtils.lerp(0.24, 0.29, carryBlend) + Math.sin(pickupAnim * Math.PI) * 0.16;
  const yArm = THREE.MathUtils.lerp(0.28, 0.35, carryBlend) - Math.sin(wrapAnim * Math.PI * 2) * 0.08;

  leftArm.root.position.set(-rx + bobX, ry, rz);
  leftArm.root.rotation.set(pArm, -yArm, THREE.MathUtils.lerp(0.06, 0.1, carryBlend));
  rightArm.root.position.set(rx + bobX, ry - wrapSwirl * 0.5, rz);
  rightArm.root.rotation.set(pArm, yArm, -THREE.MathUtils.lerp(0.06, 0.1, carryBlend));

  heldMount.position.set(bobX * 0.85, -0.25 + bobY * 0.9 + liftDip + wrapSwirl * 1.6, -0.74 + push * 0.6);
  heldMount.rotation.set(0.14 + Math.sin(t * 2.0) * 0.02, wrapAnim * Math.PI * 2, Math.cos(bobPhase) * amp * 0.8);

  const lookDown = Math.max(0, -pitch);
  santaBelly.visible = lookDown > 0.12;
  santaBelly.position.set(0, Math.min(0.32, lookDown * 0.28) + bobY * 0.35, 0);
}

// ============================================================
// MAIN RENDER & PHYSICS LOOP
// ============================================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.045);
  const t = clock.elapsedTime;

  // Ambient falling snow
  const sArr = snowGeo.attributes.position.array;
  for (let i = 0; i < snowN; i++) {
    sArr[i * 3 + 1] -= snowVel[i] * dt;
    if (sArr[i * 3 + 1] < 0) sArr[i * 3 + 1] = 20;
  }
  snowGeo.attributes.position.needsUpdate = true;

  // Environments animation
  warehouse.update(dt, t, !!(carriedGift && !carriedGift.wrapped), !!(carriedGift && carriedGift.wrapped));
  house.update(dt, t, currentEnv === 'house' ? camera.position : null);

  // Dropped gift gravity & gentle bounce physics
  for (const g of warehouseGifts) {
    if (g.status === 'world' && g.vel.lengthSq() > 0.0001) {
      g.vel.y -= 15.5 * dt;
      g.mesh.position.addScaledVector(g.vel, dt);
      const minFloorY = g.size.y / 2;
      if (g.mesh.position.y <= minFloorY) {
        g.mesh.position.y = minFloorY;
        g.vel.y = -g.vel.y * 0.28;
        g.vel.x *= 0.62;
        g.vel.z *= 0.62;
        if (Math.abs(g.vel.y) < 0.25) g.vel.set(0, 0, 0);
      }
      g.mesh.position.x = Math.max(-16, Math.min(56, g.mesh.position.x));
      g.mesh.position.z = Math.max(-16, Math.min(56, g.mesh.position.z));
    }
  }

  // Conveyor belt gifts travel into the sleigh chute!
  for (const g of conveyorGifts) {
    if (g.mesh.position.x < 9.2) g.mesh.position.x += dt * 1.65;
    else g.mesh.position.x = -7.5;
  }

  // Sparkle particles
  for (let i = sparkles.length - 1; i >= 0; i--) {
    const sp = sparkles[i];
    sp.life += dt;
    if (sp.life >= sp.maxLife) { scene.remove(sp.mesh); sparkles.splice(i, 1); continue; }
    sp.vel.y -= 5.2 * dt;
    sp.mesh.position.addScaledVector(sp.vel, dt);
    sp.mesh.rotation.x += dt * 6;
    sp.mesh.rotation.y += dt * 4;
    const f = 1 - sp.life / sp.maxLife;
    sp.mesh.scale.setScalar(f);
    sp.mesh.material.opacity = f;
  }

  // Waypoint Beacon Animation
  if (activeWaypoint && currentEnv === 'warehouse') {
    waypointGroup.visible = true;
    const gp = activeWaypoint.mesh.position;
    waypointGroup.position.set(gp.x, 0, gp.z);
    wpArrow.position.y = 2.0 + Math.sin(t * 4.5) * 0.25;
    wpArrow.rotation.y = t * 2.5;
    const dist = camera.position.distanceTo(gp);
    $('waypoint-text').textContent = `"${activeWaypoint.def.name}" — ${dist.toFixed(1)}m away`;
  } else {
    waypointGroup.visible = false;
  }

  // Player Movement + Collisions
  let moveSpeed = 0;
  const canMove = !activeModal && !houseDrawerOpen && $('center-overlay').style.display === 'none';

  if (canMove) {
    // Optional smooth auto-glide walk when user clicks "Walk There" from search
    if (autoGlideTarget && currentEnv === 'warehouse') {
      const to = new THREE.Vector3(autoGlideTarget.x - camera.position.x, 0, autoGlideTarget.z - camera.position.z);
      const dist = to.length();
      if (dist < 2.3) {
        autoGlideTarget = null;
      } else {
        to.normalize();
        const targetYaw = Math.atan2(-to.x, -to.z);
        let diff = targetYaw - yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        yaw += diff * Math.min(1, dt * 6);
        camera.position.addScaledVector(to, 6.2 * dt);
        moveSpeed = 6.2;
      }
    }

    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;

    const speed = (keys.ShiftLeft || keys.ShiftRight) ? 9.4 : 5.4;
    const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const move = new THREE.Vector3();
    if (keys.KeyW || keys.ArrowUp) move.add(fwd);
    if (keys.KeyS || keys.ArrowDown) move.sub(fwd);
    if (keys.KeyD || keys.ArrowRight) move.add(right);
    if (keys.KeyA || keys.ArrowLeft) move.sub(right);
    if (move.lengthSq() > 0) {
      autoGlideTarget = null;
      move.normalize().multiplyScalar(speed * dt);
      camera.position.add(move);
      moveSpeed = speed;
    }

    if (keys.Space && onGround) { vy = 6.2; onGround = false; }
    vy -= 17.5 * dt;
    camera.position.y += vy * dt;
    if (camera.position.y < EYE_HEIGHT) { camera.position.y = EYE_HEIGHT; vy = 0; onGround = true; }

    resolveCollisions(camera.position, currentEnv === 'house' ? house.colliders : warehouse.colliders);
  }

  // Interaction Prompts & Target Highlight
  const promptEl = $('prompt');
  const ch = $('crosshair');
  ch.classList.remove('target');
  targetRing.visible = false;
  hoveredGift = null;
  hoveredReceived = null;

  if (canMove) {
    if (currentEnv === 'house') {
      hoveredReceived = findTargetReceivedGift();
      if (hoveredReceived) {
        const d = hoveredReceived.delivery;
        targetRing.visible = true;
        targetRing.position.set(hoveredReceived.worldPos.x, 0.08, hoveredReceived.worldPos.z);
        targetRing.scale.setScalar(1.25 + 0.08 * Math.sin(t * 6));
        promptEl.style.display = 'block';
        promptEl.textContent = d.isOpened
          ? `[ E ]  Inspect "${d.gift?.name}" from ${d.senderName}`
          : `[ E ]  Open Present from ${d.senderName}!`;
        ch.classList.add('target');
      } else {
        promptEl.style.display = 'none';
      }
    } else {
      hoveredGift = findTargetWarehouseGift();
      if (hoveredGift) {
        targetRing.visible = true;
        targetRing.position.set(hoveredGift.mesh.position.x, Math.max(0.06, hoveredGift.mesh.position.y - hoveredGift.size.y / 2 + 0.04), hoveredGift.mesh.position.z);
        targetRing.scale.setScalar(Math.max(0.85, hoveredGift.maxDim * 1.15) * (1 + 0.07 * Math.sin(t * 7)));
      }

      if (carriedGift && !carriedGift.wrapped && isInWrappingZone()) {
        promptEl.style.display = 'block';
        promptEl.textContent = `[ E ]  Wrap "${carriedGift.def.name}" (${carriedGift.shapeHint} fit)`;
        ch.classList.add('target');
      } else if (carriedGift && carriedGift.wrapped && isInDispatchZone()) {
        promptEl.style.display = 'block';
        promptEl.textContent = `[ E ]  Dispatch "${carriedGift.def.name}" to Player Email`;
        ch.classList.add('target');
      } else if (hoveredGift) {
        promptEl.style.display = 'block';
        promptEl.textContent = `[ E ]  Pick Up "${hoveredGift.def.name}"`;
        ch.classList.add('target');
      } else {
        promptEl.style.display = 'none';
      }
    }
  } else {
    promptEl.style.display = 'none';
  }

  $('zone-label').textContent = getZoneName();
  updateHands(dt, t, moveSpeed);
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// Boot Sequence
(async function boot() {
  await Promise.all([syncWarehouseGiftsFromDB(), loadSession()]);
  updateCarryChip();
  animate();
})();
