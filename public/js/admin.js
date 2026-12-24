import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { api } from './api.js';
import {
  PRESET_CATALOG, loadNormalizedGiftModel, buildFittedWrapOverlay, pbr
} from './models.js';

let adminUser = null;
let allGifts = [];
let allDeliveries = [];
let allUsers = [];

const $ = (id) => document.getElementById(id);
function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.style.opacity = '0', 3200);
}

// ============================================================
// POPULATE PRESETS DROPDOWN
// ============================================================
const presetSelect = $('gf-preset');
for (const p of PRESET_CATALOG) {
  const opt = document.createElement('option');
  opt.value = p.key;
  opt.textContent = `${p.emoji} ${p.label}`;
  presetSelect.appendChild(opt);
}

// ============================================================
// SEPARATE ADMIN LOGIN / LOGOUT
// ============================================================
async function checkAdminSession() {
  try {
    const res = await api.adminMe();
    if (res.admin) {
      adminUser = res.admin;
      showAdminApp();
    } else {
      showLoginScreen();
    }
  } catch {
    showLoginScreen();
  }
}

function showLoginScreen() {
  $('admin-login-screen').style.display = 'flex';
  $('admin-app').style.display = 'none';
}

async function showAdminApp() {
  $('admin-login-screen').style.display = 'none';
  $('admin-app').style.display = 'grid';
  $('adm-whoami').textContent = `${adminUser.name} • ${adminUser.email}`;
  initGiftPreview3D();
  initPlacement3D();
  await refreshAllData();
  await updateGiftPreview();
}

$('admin-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('adm-login-err').textContent = '';
  try {
    const res = await api.adminLogin({
      email: $('adm-email').value.trim(),
      password: $('adm-password').value
    });
    adminUser = res.admin;
    toast(`Welcome, ${adminUser.name}!`);
    await showAdminApp();
  } catch (err) {
    $('adm-login-err').textContent = err.message;
  }
});

$('adm-logout-btn').addEventListener('click', async () => {
  await api.adminLogout();
  adminUser = null;
  showLoginScreen();
  toast('Signed out of Admin Portal.');
});

// ============================================================
// SIDEBAR NAVIGATION
// ============================================================
function switchSection(secId) {
  document.querySelectorAll('.admin-nav-btn').forEach(b => b.classList.toggle('active', b.dataset.section === secId));
  document.querySelectorAll('.admin-section').forEach(s => s.classList.toggle('active', s.id === secId));
  if (secId === 'sec-gifts') setTimeout(() => { resizeGiftPreview(); updateGiftPreview(); }, 60);
  if (secId === 'sec-placement') setTimeout(() => { resizePlacement(); syncPlacementScene(); }, 60);
}
document.querySelectorAll('.admin-nav-btn').forEach(btn => {
  btn.addEventListener('click', () => switchSection(btn.dataset.section));
});
document.querySelectorAll('[data-jump]').forEach(btn => {
  btn.addEventListener('click', () => switchSection(btn.dataset.jump));
});
$('adm-refresh-all').addEventListener('click', refreshAllData);

// ============================================================
// LOAD ALL DATA
// ============================================================
async function refreshAllData() {
  try {
    const [ov, giftsRes, delRes, usersRes, setRes] = await Promise.all([
      api.adminOverview(),
      api.adminListGifts(),
      api.adminDeliveries(),
      api.adminUsers(),
      api.adminGetSettings()
    ]);

    const s = ov.stats;
    $('stat-users').textContent = s.totalUsers;
    $('stat-gifts').textContent = s.totalGifts;
    $('stat-active').textContent = s.activeGifts;
    $('stat-models').textContent = s.customModels;
    $('stat-deliveries').textContent = s.totalDeliveries;
    $('stat-opened').textContent = s.openedDeliveries;

    allGifts = giftsRes.gifts || [];
    allDeliveries = delRes.deliveries || [];
    allUsers = usersRes.users || [];
    $('adm-webhook').value = setRes.webhookUrl || '';

    renderGiftsTable();
    renderDeliveriesTable('adm-deliveries-table', allDeliveries);
    renderDeliveriesTable('overview-recent-deliveries', allDeliveries.slice(0, 6));
    renderUsersTable();
    populatePlacementSelect();
    if (placementScene) syncPlacementScene();
  } catch (err) {
    if (err.status === 401) showLoginScreen();
    else toast('Error loading data: ' + err.message);
  }
}

// ============================================================
// 3D GIFT PREVIEW VIEWPORT (OrbitControls + Live Wrap Toggle)
// ============================================================
let prevScene, prevCam, prevRenderer, prevControls, prevRoot;
let prevShowWrapped = false;

function initGiftPreview3D() {
  if (prevRenderer) return;
  const wrap = $('gift-preview-box');
  prevScene = new THREE.Scene();
  prevScene.add(new THREE.HemisphereLight(0xfff6e5, 0x264147, 1.35));
  const key = new THREE.DirectionalLight(0xffe7bc, 2.0);
  key.position.set(3, 5, 4); key.castShadow = true;
  prevScene.add(key);
  const rim = new THREE.DirectionalLight(0x88ccff, 0.9);
  rim.position.set(-4, 3, -3); prevScene.add(rim);

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.25, 0.22, 32),
    pbr(0x16393c, { roughness: 0.4, metalness: 0.2 })
  );
  pedestal.position.y = -0.11; pedestal.receiveShadow = true;
  prevScene.add(pedestal);
  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(1.11, 0.03, 12, 48), pbr(0xf2c14e, { roughness: 0.22, metalness: 0.85 }));
  goldRing.rotation.x = Math.PI / 2; goldRing.position.y = 0.005;
  prevScene.add(goldRing);

  prevRoot = new THREE.Group();
  prevScene.add(prevRoot);

  prevCam = new THREE.PerspectiveCamera(42, Math.max(1, wrap.clientWidth) / Math.max(1, wrap.clientHeight), 0.1, 40);
  prevCam.position.set(2.1, 1.7, 2.6);

  prevRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  prevRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  prevRenderer.setSize(wrap.clientWidth, wrap.clientHeight);
  prevRenderer.shadowMap.enabled = true;
  prevRenderer.outputColorSpace = THREE.SRGBColorSpace;
  prevRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  wrap.appendChild(prevRenderer.domElement);

  prevControls = new OrbitControls(prevCam, prevRenderer.domElement);
  prevControls.enableDamping = true;
  prevControls.target.set(0, 0.48, 0);

  const animate = () => {
    requestAnimationFrame(animate);
    if (prevRoot && prevRoot.children.length) prevRoot.rotation.y += 0.005;
    prevControls.update();
    prevRenderer.render(prevScene, prevCam);
  };
  animate();
  window.addEventListener('resize', resizeGiftPreview);
}

function resizeGiftPreview() {
  if (!prevRenderer) return;
  const wrap = $('gift-preview-box');
  const w = Math.max(100, wrap.clientWidth), h = Math.max(100, wrap.clientHeight);
  prevCam.aspect = w / h;
  prevCam.updateProjectionMatrix();
  prevRenderer.setSize(w, h);
}

async function updateGiftPreview() {
  if (!prevRoot) return;
  while (prevRoot.children.length) prevRoot.remove(prevRoot.children[0]);

  const modelTypeVal = $('gf-model-type').value;
  const uploadedUrl = $('gf-model-url').value.trim();
  const def = {
    modelType: modelTypeVal === 'uploaded' && uploadedUrl ? (uploadedUrl.endsWith('.gltf') ? 'gltf' : 'glb') : (modelTypeVal === 'box' ? 'box' : 'preset'),
    modelPreset: $('gf-preset').value,
    modelUrl: uploadedUrl || null,
    scale: parseFloat($('gf-scale').value) || 1.0,
    shapeHint: $('gf-shape').value,
    wrapMode: $('gf-wrap-mode').value,
    paperStyle: parseInt($('gf-paper').value, 10)
  };

  const { modelRoot, size, shapeHint } = await loadNormalizedGiftModel(def);
  const container = new THREE.Group();
  container.position.y = size.y / 2;
  container.add(modelRoot);

  if (prevShowWrapped) {
    const wrapOverlay = buildFittedWrapOverlay({
      bw: size.x, bh: size.y, bd: size.z,
      paperIdx: def.paperStyle >= 0 ? def.paperStyle : 0,
      shapeHint,
      wrapMode: def.wrapMode,
      tagTitle: $('gf-name').value.trim() || 'Gift Preview',
      tagSub: 'North Pole Workshop'
    });
    container.add(wrapOverlay);
    modelRoot.visible = (def.wrapMode === 'ribboned');
  }
  prevRoot.add(container);
  prevControls.target.set(0, Math.max(0.35, size.y * 0.5), 0);
}

$('prev-toggle-wrap').addEventListener('click', () => {
  prevShowWrapped = !prevShowWrapped;
  $('prev-toggle-wrap').textContent = prevShowWrapped ? '🔍 Show Unwrapped 3D' : '🎁 Show Wrapped';
  updateGiftPreview();
});
$('prev-reset-cam').addEventListener('click', () => {
  prevCam.position.set(2.1, 1.7, 2.6);
  prevControls.target.set(0, 0.48, 0);
});

// React to form changes live
['gf-model-type', 'gf-preset', 'gf-shape', 'gf-wrap-mode', 'gf-paper', 'gf-scale', 'gf-name'].forEach(id => {
  $(id).addEventListener('input', () => {
    $('gf-scale-val').textContent = `${parseFloat($('gf-scale').value).toFixed(2)}x`;
    $('gf-preset-wrap').style.display = $('gf-model-type').value === 'preset' ? 'flex' : 'none';
    updateGiftPreview();
  });
});

// ============================================================
// DRAG-DROP .GLB / .GLTF UPLOAD
// ============================================================
const dropzone = $('gf-dropzone');
const fileInput = $('gf-file');
dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('drag'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag'));
dropzone.addEventListener('drop', e => {
  e.preventDefault(); dropzone.classList.remove('drag');
  if (e.dataTransfer.files[0]) upload3DModel(e.dataTransfer.files[0]);
});
fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) upload3DModel(fileInput.files[0]);
  fileInput.value = '';
});

async function upload3DModel(file) {
  $('gf-err').textContent = '';
  $('gf-upload-status').textContent = `Uploading "${file.name}"...`;
  try {
    const info = await api.adminUploadModel(file);
    $('gf-model-url').value = info.modelUrl;
    $('gf-original-filename').value = info.originalFilename;
    $('gf-model-type').value = 'uploaded';
    $('gf-preset-wrap').style.display = 'none';
    if (!$('gf-name').value.trim()) {
      $('gf-name').value = file.name.replace(/\.(glb|gltf)$/i, '').replace(/[_-]+/g, ' ');
    }
    $('gf-upload-status').textContent = `✅ Uploaded: ${info.originalFilename} (live preview ready!)`;
    toast(`Model "${info.originalFilename}" uploaded! Add keywords & save.`);
    await updateGiftPreview();
  } catch (err) {
    $('gf-upload-status').textContent = 'Upload failed — try a self-contained .glb or .gltf file.';
    $('gf-err').textContent = err.message;
  }
}

// ============================================================
// GIFT CREATE / EDIT / DELETE FORM
// ============================================================
function resetGiftForm() {
  $('gf-id').value = '';
  $('gf-model-url').value = '';
  $('gf-original-filename').value = '';
  $('gf-model-type').value = 'preset';
  $('gf-preset').value = 'teddy';
  $('gf-preset-wrap').style.display = 'flex';
  $('gf-name').value = '';
  $('gf-category').value = 'toy';
  $('gf-desc').value = '';
  $('gf-keywords').value = '';
  $('gf-shape').value = 'auto';
  $('gf-wrap-mode').value = 'fitted';
  $('gf-paper').value = '-1';
  $('gf-scale').value = '1.0';
  $('gf-scale-val').textContent = '1.00x';
  $('gf-area').value = 'warehouse';
  $('gf-active').value = 'true';
  $('gf-upload-status').textContent = 'Drag & drop a self-contained .glb or .gltf file (max 25 MB), or click to browse';
  $('gift-form-title').textContent = 'Add New 3D Gift';
  $('gf-err').textContent = '';
  $('gf-ok').textContent = '';
  updateGiftPreview();
}

function loadGiftIntoForm(g) {
  $('gf-id').value = g.id;
  $('gf-model-url').value = g.modelUrl || '';
  $('gf-original-filename').value = g.originalFilename || '';
  $('gf-model-type').value = g.modelUrl ? 'uploaded' : (g.modelType === 'box' ? 'box' : 'preset');
  $('gf-preset').value = g.modelPreset || 'teddy';
  $('gf-preset-wrap').style.display = $('gf-model-type').value === 'preset' ? 'flex' : 'none';
  $('gf-name').value = g.name;
  $('gf-category').value = g.category || 'toy';
  $('gf-desc').value = g.description || '';
  $('gf-keywords').value = g.keywords || '';
  $('gf-shape').value = g.shapeHint || 'auto';
  $('gf-wrap-mode').value = g.wrapMode || 'fitted';
  $('gf-paper').value = String(g.paperStyle ?? -1);
  $('gf-scale').value = String(g.scale ?? 1.0);
  $('gf-scale-val').textContent = `${Number(g.scale ?? 1.0).toFixed(2)}x`;
  $('gf-area').value = g.area || 'warehouse';
  $('gf-active').value = g.active ? 'true' : 'false';
  $('gf-upload-status').textContent = g.originalFilename
    ? `Active model: ${g.originalFilename}`
    : 'Drag & drop a .glb/.gltf to replace the current model';
  $('gift-form-title').textContent = `Edit Gift: ${g.name}`;
  $('gf-err').textContent = '';
  $('gf-ok').textContent = '';
  switchSection('sec-gifts');
  updateGiftPreview();
}

$('btn-new-gift-form').addEventListener('click', resetGiftForm);
$('btn-gf-reset').addEventListener('click', resetGiftForm);

$('btn-gf-save').addEventListener('click', async () => {
  $('gf-err').textContent = '';
  $('gf-ok').textContent = '';
  const id = $('gf-id').value;
  const mt = $('gf-model-type').value;
  const area = $('gf-area').value;
  const defaultPos = area === 'wrapping'
    ? { x: 39, y: 1.12, z: -2.0 }
    : area === 'dispatch'
      ? { x: -5.0, y: 0.9, z: 25.5 }
      : { x: (Math.random() - 0.5) * 10, y: 0.9, z: 5 + Math.random() * 6 };

  const payload = {
    name: $('gf-name').value.trim(),
    description: $('gf-desc').value.trim(),
    keywords: $('gf-keywords').value.trim(),
    category: $('gf-category').value,
    modelType: mt === 'uploaded' ? 'glb' : mt,
    modelPreset: mt === 'preset' ? $('gf-preset').value : (mt === 'box' ? 'classic_box' : null),
    modelUrl: mt === 'uploaded' ? $('gf-model-url').value.trim() : null,
    originalFilename: mt === 'uploaded' ? $('gf-original-filename').value.trim() : null,
    shapeHint: $('gf-shape').value,
    wrapMode: $('gf-wrap-mode').value,
    paperStyle: parseInt($('gf-paper').value, 10),
    scale: parseFloat($('gf-scale').value) || 1.0,
    area,
    active: $('gf-active').value === 'true',
    ...(id ? {} : { position: defaultPos })
  };

  if (mt === 'uploaded' && !payload.modelUrl) {
    $('gf-err').textContent = 'Please upload a .glb/.gltf model file first.';
    return;
  }

  try {
    const res = id ? await api.adminUpdateGift(id, payload) : await api.adminCreateGift(payload);
    $('gf-ok').textContent = id ? `Updated "${res.gift.name}"!` : `Created "${res.gift.name}" in ${area}!`;
    toast(id ? 'Gift updated in database!' : 'New 3D gift added to warehouse!');
    await refreshAllData();
    if (!id) resetGiftForm();
  } catch (err) {
    $('gf-err').textContent = err.message;
  }
});

// ============================================================
// TABLES (GIFTS, DELIVERIES, USERS)
// ============================================================
$('adm-gift-filter').addEventListener('input', renderGiftsTable);

function renderGiftsTable() {
  const filter = $('adm-gift-filter').value.trim().toLowerCase();
  const list = filter
    ? allGifts.filter(g =>
        g.name.toLowerCase().includes(filter) ||
        g.keywords.toLowerCase().includes(filter) ||
        g.area.toLowerCase().includes(filter)
      )
    : allGifts;

  $('adm-gift-count').textContent = String(list.length);
  if (!list.length) {
    $('adm-gifts-table').innerHTML = '<div class="note">No gifts match your filter.</div>';
    return;
  }

  const rows = list.map(g => `
    <tr>
      <td><b>${escapeHtml(g.name)}</b><div style="font-size:11px;color:var(--muted);">${escapeHtml(g.modelUrl ? g.originalFilename || g.modelType.toUpperCase() : g.modelPreset || g.modelType)}</div></td>
      <td><span class="badge blue">${escapeHtml(g.area)}</span></td>
      <td>${escapeHtml(g.keywords || '—')}</td>
      <td>(${g.position.x.toFixed(1)}, ${g.position.y.toFixed(1)}, ${g.position.z.toFixed(1)})</td>
      <td>${g.active ? '<span class="badge green">Active</span>' : '<span class="badge red">Hidden</span>'}</td>
      <td style="white-space:nowrap;">
        <button class="btn btn-ghost btn-sm" data-edit="${g.id}">Edit</button>
        <button class="btn btn-gold btn-sm" data-place="${g.id}">Place</button>
        <button class="btn btn-danger btn-sm" data-del="${g.id}">Delete</button>
      </td>
    </tr>
  `).join('');

  $('adm-gifts-table').innerHTML = `
    <table class="data-table">
      <thead><tr><th>Gift / Model</th><th>Area</th><th>Keywords</th><th>Coords</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;

  $('adm-gifts-table').querySelectorAll('[data-edit]').forEach(btn => {
    btn.addEventListener('click', () => {
      const g = allGifts.find(x => x.id === btn.dataset.edit);
      if (g) loadGiftIntoForm(g);
    });
  });
  $('adm-gifts-table').querySelectorAll('[data-place]').forEach(btn => {
    btn.addEventListener('click', () => {
      switchSection('sec-placement');
      $('pl-gift-select').value = btn.dataset.place;
      loadPlacementFormFromSelected();
    });
  });
  $('adm-gifts-table').querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const g = allGifts.find(x => x.id === btn.dataset.del);
      if (!g || !confirm(`Delete "${g.name}" from the warehouse?`)) return;
      try {
        await api.adminDeleteGift(g.id);
        toast(`Deleted "${g.name}".`);
        await refreshAllData();
      } catch (err) { toast('Delete failed: ' + err.message); }
    });
  });
}

function renderDeliveriesTable(elId, list) {
  const el = $(elId);
  if (!list.length) {
    el.innerHTML = '<div class="note">No gift deliveries recorded yet.</div>';
    return;
  }
  const rows = list.map(d => `
    <tr>
      <td><b>${escapeHtml(d.gift?.name || 'Gift')}</b></td>
      <td>${escapeHtml(d.senderName)}<div style="font-size:11px;color:var(--muted);">${escapeHtml(d.senderEmail)}</div></td>
      <td>${escapeHtml(d.recipientName)}<div style="font-size:11px;color:var(--muted);">${escapeHtml(d.recipientEmail)}</div></td>
      <td style="max-width:220px;font-size:11.5px;">${escapeHtml(d.personalNote)}</td>
      <td>${d.isOpened ? '<span class="badge green">Opened</span>' : '<span class="badge">Under Tree</span>'}</td>
      <td style="font-size:11px;color:var(--muted);">${new Date(d.createdAt).toLocaleString()}</td>
    </tr>
  `).join('');
  el.innerHTML = `
    <table class="data-table">
      <thead><tr><th>Gift</th><th>Sender</th><th>Recipient</th><th>Personal Note</th><th>Status</th><th>Delivered At</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function renderUsersTable() {
  if (!allUsers.length) {
    $('adm-users-table').innerHTML = '<div class="note">No registered players yet.</div>';
    return;
  }
  const rows = allUsers.map(u => `
    <tr>
      <td><b>${escapeHtml(u.name)}</b></td>
      <td>${escapeHtml(u.email)}</td>
      <td>${escapeHtml(u.house_title || 'Christmas House')} <span class="badge">${escapeHtml(u.theme || 'cozy_cabin')}</span></td>
      <td>${u.sent_count}</td>
      <td>${u.received_count}</td>
      <td style="font-size:11px;color:var(--muted);">${new Date(u.created_at).toLocaleDateString()}</td>
    </tr>
  `).join('');
  $('adm-users-table').innerHTML = `
    <table class="data-table">
      <thead><tr><th>Player Name</th><th>Email</th><th>Personal House</th><th>Sent</th><th>Received</th><th>Joined</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

// ============================================================
// INTERACTIVE 3D WAREHOUSE PLACEMENT EDITOR
// ============================================================
let placementScene, placementCam, placementRenderer, placementControls;
let floorMeshes = [];
let giftMarkersGroup = null;
let highlightRing = null;
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

function initPlacement3D() {
  if (placementRenderer) return;
  const wrap = $('placement-preview-box');
  placementScene = new THREE.Scene();
  placementScene.background = new THREE.Color(0x0d212b);

  placementScene.add(new THREE.HemisphereLight(0xeef6ff, 0x3b2c24, 1.3));
  const sun = new THREE.DirectionalLight(0xffe7bf, 1.5);
  sun.position.set(18, 42, 22);
  placementScene.add(sun);

  // Floors matching exact game coordinates!
  const makeAreaFloor = (name, x, z, w, d, color) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.25, d),
      pbr(color, { roughness: 0.72 })
    );
    m.position.set(x, -0.125, z);
    m.userData.area = name;
    placementScene.add(m);
    floorMeshes.push(m);
    return m;
  };
  makeAreaFloor('warehouse', 0, 0, 34, 34, 0x7c5338);
  makeAreaFloor('wrapping', 39, 0, 38, 34, 0x2c6e58);
  makeAreaFloor('dispatch', 0, 39, 34, 38, 0x32506d);

  // Corridors
  const cor1 = new THREE.Mesh(new THREE.BoxGeometry(4, 0.22, 6.8), pbr(0xaa2836));
  cor1.position.set(18.5, -0.11, 0); placementScene.add(cor1);
  const cor2 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 4), pbr(0xaa2836));
  cor2.position.set(0, -0.11, 18.5); placementScene.add(cor2);

  // Warehouse Christmas Tree landmark
  const tree = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.2, 10), pbr(0x1f854d));
  tree.position.set(0, 2.6, 0); placementScene.add(tree);

  // Wrapping tables landmarks (X=31,39,47)
  for (const tx of [31, 39, 47]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(5, 1.0, 10), pbr(0x8a5837));
    t.position.set(tx, 0.5, 0); placementScene.add(t);
  }
  // Dispatch conveyor landmarks (Z=31,39,47)
  for (const bz of [31, 39, 47]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(20, 1.1, 2.2), pbr(0x28363e));
    b.position.set(0, 0.55, bz); placementScene.add(b);
  }

  highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.65, 32),
    new THREE.MeshBasicMaterial({ color: 0xffe066, side: THREE.DoubleSide })
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.08;
  placementScene.add(highlightRing);

  giftMarkersGroup = new THREE.Group();
  placementScene.add(giftMarkersGroup);

  placementCam = new THREE.PerspectiveCamera(48, Math.max(1, wrap.clientWidth) / Math.max(1, wrap.clientHeight), 0.5, 220);
  placementCam.position.set(22, 56, 58);

  placementRenderer = new THREE.WebGLRenderer({ antialias: true });
  placementRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  placementRenderer.setSize(wrap.clientWidth, wrap.clientHeight);
  placementRenderer.outputColorSpace = THREE.SRGBColorSpace;
  wrap.appendChild(placementRenderer.domElement);

  placementControls = new OrbitControls(placementCam, placementRenderer.domElement);
  placementControls.enableDamping = true;
  placementControls.target.set(14, 0, 12);

  // Left-click floor to place selected gift
  let downPos = null;
  placementRenderer.domElement.addEventListener('pointerdown', (e) => { downPos = { x: e.clientX, y: e.clientY }; });
  placementRenderer.domElement.addEventListener('pointerup', (e) => {
    if (!downPos || Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
    const rect = placementRenderer.domElement.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, placementCam);
    const hits = raycaster.intersectObjects(floorMeshes, false);
    if (hits.length) {
      const hit = hits[0];
      const area = hit.object.userData.area;
      $('pl-area').value = area;
      $('pl-x').value = hit.point.x.toFixed(1);
      $('pl-z').value = hit.point.z.toFixed(1);
      if (area === 'wrapping' && Math.abs(hit.point.z) <= 5 && [31, 39, 47].some(tx => Math.abs(hit.point.x - tx) <= 2.6)) {
        $('pl-y').value = '1.12';
      }
      updatePlacementHighlight();
    }
  });

  const animate = () => {
    requestAnimationFrame(animate);
    if (highlightRing) {
      const s = 1 + 0.08 * Math.sin(performance.now() * 0.006);
      highlightRing.scale.set(s, s, 1);
    }
    placementControls.update();
    placementRenderer.render(placementScene, placementCam);
  };
  animate();
  window.addEventListener('resize', resizePlacement);
}

function resizePlacement() {
  if (!placementRenderer) return;
  const wrap = $('placement-preview-box');
  const w = Math.max(100, wrap.clientWidth), h = Math.max(100, wrap.clientHeight);
  placementCam.aspect = w / h;
  placementCam.updateProjectionMatrix();
  placementRenderer.setSize(w, h);
}

function populatePlacementSelect() {
  const sel = $('pl-gift-select');
  const prev = sel.value;
  sel.innerHTML = '';
  for (const g of allGifts) {
    const opt = document.createElement('option');
    opt.value = g.id;
    opt.textContent = `${g.name} [${g.area}]`;
    sel.appendChild(opt);
  }
  if (prev && allGifts.some(g => g.id === prev)) sel.value = prev;
  loadPlacementFormFromSelected();
}

function loadPlacementFormFromSelected() {
  const g = allGifts.find(x => x.id === $('pl-gift-select').value);
  if (!g) return;
  $('pl-area').value = g.area;
  $('pl-x').value = g.position.x.toFixed(1);
  $('pl-y').value = g.position.y.toFixed(2);
  $('pl-z').value = g.position.z.toFixed(1);
  $('pl-rot').value = (g.rotationY || 0).toFixed(2);
  $('pl-ok').textContent = '';
  $('pl-err').textContent = '';
  updatePlacementHighlight();
}

function updatePlacementHighlight() {
  const x = parseFloat($('pl-x').value) || 0;
  const y = parseFloat($('pl-y').value) || 0.9;
  const z = parseFloat($('pl-z').value) || 0;
  $('pl-x-val').textContent = x.toFixed(1);
  $('pl-y-val').textContent = y.toFixed(2);
  $('pl-z-val').textContent = z.toFixed(1);
  if (highlightRing) {
    highlightRing.position.set(x, Math.max(0.08, y - 0.1), z);
  }
  if (giftMarkersGroup) {
    const selId = $('pl-gift-select').value;
    giftMarkersGroup.children.forEach(m => {
      if (m.userData.giftId === selId) {
        m.position.set(x, y, z);
        m.rotation.y = parseFloat($('pl-rot').value) || 0;
      }
    });
  }
}

function syncPlacementScene() {
  if (!giftMarkersGroup) return;
  while (giftMarkersGroup.children.length) giftMarkersGroup.remove(giftMarkersGroup.children[0]);
  const selId = $('pl-gift-select').value;
  for (const g of allGifts) {
    const isSel = g.id === selId;
    const marker = new THREE.Mesh(
      new THREE.CylinderGeometry(isSel ? 0.85 : 0.6, isSel ? 0.95 : 0.68, isSel ? 1.4 : 1.0, 14),
      pbr(isSel ? 0xffe066 : (g.active ? 0x2fd68a : 0x8b959e), { roughness: 0.35 })
    );
    marker.position.set(g.position.x, g.position.y, g.position.z);
    marker.userData.giftId = g.id;
    giftMarkersGroup.add(marker);
  }
  updatePlacementHighlight();
}

$('pl-gift-select').addEventListener('change', () => { loadPlacementFormFromSelected(); syncPlacementScene(); });
['pl-x', 'pl-y', 'pl-z', 'pl-rot', 'pl-area'].forEach(id => $(id).addEventListener('input', updatePlacementHighlight));

document.querySelectorAll('[data-snap]').forEach(btn => {
  btn.addEventListener('click', () => {
    const s = btn.dataset.snap;
    $('pl-y').value = s === 'table' ? '1.12' : s === 'floor' ? '0.45' : '0.9';
    updatePlacementHighlight();
  });
});

document.querySelectorAll('[data-cam-area]').forEach(btn => {
  btn.addEventListener('click', () => {
    const a = btn.dataset.camArea;
    if (a === 'warehouse') { placementCam.position.set(0, 32, 26); placementControls.target.set(0, 0, 0); }
    else if (a === 'wrapping') { placementCam.position.set(39, 32, 26); placementControls.target.set(39, 0, 0); }
    else if (a === 'dispatch') { placementCam.position.set(0, 32, 65); placementControls.target.set(0, 0, 39); }
    else { placementCam.position.set(22, 56, 58); placementControls.target.set(14, 0, 12); }
  });
});

$('btn-pl-save').addEventListener('click', async () => {
  const id = $('pl-gift-select').value;
  if (!id) return;
  $('pl-ok').textContent = '';
  $('pl-err').textContent = '';
  try {
    const res = await api.adminSavePlacement(id, {
      area: $('pl-area').value,
      posX: parseFloat($('pl-x').value),
      posY: parseFloat($('pl-y').value),
      posZ: parseFloat($('pl-z').value),
      rotY: parseFloat($('pl-rot').value)
    });
    $('pl-ok').textContent = `Saved "${res.gift.name}" at (${res.gift.position.x.toFixed(1)}, ${res.gift.position.y.toFixed(2)}, ${res.gift.position.z.toFixed(1)}) in ${res.gift.area}!`;
    toast('Warehouse placement coordinates saved!');
    await refreshAllData();
  } catch (err) {
    $('pl-err').textContent = err.message;
  }
});

// ============================================================
// SETTINGS
// ============================================================
$('btn-adm-save-settings').addEventListener('click', async () => {
  try {
    await api.adminSaveSettings({ webhookUrl: $('adm-webhook').value.trim() });
    $('adm-settings-ok').textContent = 'Settings saved!';
    toast('Settings updated.');
  } catch (err) {
    toast('Error: ' + err.message);
  }
});

// Boot
checkAdminSession();
