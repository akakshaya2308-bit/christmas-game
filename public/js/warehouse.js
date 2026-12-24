import * as THREE from 'three';
import {
  makeWoodFloorTexture, makeWoodBumpTexture, makeWallTexture,
  makeCandyCaneTexture, makeBeltTexture, makeBrickTexture,
  makeWindowVistaTexture, makeRugTexture, makeSignTexture
} from './textures.js';
import { pbr, SHARED_MATS } from './models.js';

export function buildWarehouseEnvironment(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const colliders = []; // { minX, maxX, minZ, maxZ }
  const addCollider = (cx, cz, sx, sz) => {
    colliders.push({
      minX: cx - sx / 2, maxX: cx + sx / 2,
      minZ: cz - sz / 2, maxZ: cz + sz / 2
    });
  };

  const floorTex = makeWoodFloorTexture('warm_oak', 6);
  const floorBump = makeWoodBumpTexture(6);
  const floorMat = pbr(0xffffff, { map: floorTex, bumpMap: floorBump, bumpScale: 0.03, roughness: 0.62 });
  const wallMat = pbr(0xffffff, { map: makeWallTexture('#215753', '#5c3621', 4), roughness: 0.68 });
  const roofMat = pbr(0x1b3740, { roughness: 0.8 });
  const candyMat = pbr(0xffffff, { map: makeCandyCaneTexture(3), roughness: 0.25, metalness: 0.05 });
  const brickMat = pbr(0xffffff, { map: makeBrickTexture('brick'), roughness: 0.85 });
  const windowVistaMat = new THREE.MeshBasicMaterial({ map: makeWindowVistaTexture() });
  const beltTex = makeBeltTexture();
  const beltMat = pbr(0xffffff, { map: beltTex, roughness: 0.62 });

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const mkBox = (x, y, z, sx, sy, sz, mat, cast = true, receive = true) => {
    const m = new THREE.Mesh(boxGeo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = cast;
    m.receiveShadow = receive;
    group.add(m);
    return m;
  };
  const mkCyl = (x, y, z, r1, r2, h, mat, seg = 16) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    group.add(m); return m;
  };
  const mkSph = (x, y, z, r, mat) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat);
    m.position.set(x, y, z); m.castShadow = true;
    group.add(m); return m;
  };

  function doorwayWallZ(cx, z, w, open = false, doorW = 6.6, doorH = 5.0) {
    if (!open) {
      mkBox(cx, 3.6, z, w, 7.2, 0.4, wallMat);
      addCollider(cx, z, w, 0.45);
      return;
    }
    const sideW = (w - doorW) / 2;
    const lx = cx - doorW / 2 - sideW / 2;
    const rx = cx + doorW / 2 + sideW / 2;
    mkBox(lx, 3.6, z, sideW, 7.2, 0.4, wallMat);
    mkBox(rx, 3.6, z, sideW, 7.2, 0.4, wallMat);
    addCollider(lx, z, sideW, 0.45);
    addCollider(rx, z, sideW, 0.45);
    mkBox(cx, doorH + (7.2 - doorH) / 2, z, doorW, 7.2 - doorH, 0.4, wallMat);
    // Gold arch frame
    mkBox(cx - doorW / 2, doorH / 2, z, 0.32, doorH, 0.62, SHARED_MATS.gold);
    mkBox(cx + doorW / 2, doorH / 2, z, 0.32, doorH, 0.62, SHARED_MATS.gold);
    mkBox(cx, doorH, z, doorW + 0.64, 0.36, 0.64, SHARED_MATS.gold);
  }

  function doorwayWallX(x, cz, d, open = false, doorW = 6.6, doorH = 5.0) {
    if (!open) {
      mkBox(x, 3.6, cz, 0.4, 7.2, d, wallMat);
      addCollider(x, cz, 0.45, d);
      return;
    }
    const sideD = (d - doorW) / 2;
    const tz = cz - doorW / 2 - sideD / 2;
    const bz = cz + doorW / 2 + sideD / 2;
    mkBox(x, 3.6, tz, 0.4, 7.2, sideD, wallMat);
    mkBox(x, 3.6, bz, 0.4, 7.2, sideD, wallMat);
    addCollider(x, tz, 0.45, sideD);
    addCollider(x, bz, 0.45, sideD);
    mkBox(x, doorH + (7.2 - doorH) / 2, cz, 0.4, 7.2 - doorH, doorW, wallMat);
    mkBox(x, doorH / 2, cz - doorW / 2, 0.62, doorH, 0.32, SHARED_MATS.gold);
    mkBox(x, doorH / 2, cz + doorW / 2, 0.62, doorH, 0.32, SHARED_MATS.gold);
    mkBox(x, doorH, cz, 0.64, 0.36, doorW + 0.64, SHARED_MATS.gold);
  }

  function buildRoom(cx, cz, w, d, doors = {}) {
    mkBox(cx, -0.18, cz, w, 0.36, d, floorMat, false, true);
    mkBox(cx, 7.2, cz, w, 0.36, d, roofMat, false, false);
    doorwayWallX(cx - w / 2, cz, d, !!doors.west);
    doorwayWallX(cx + w / 2, cz, d, !!doors.east);
    doorwayWallZ(cx, cz - d / 2, w, !!doors.north);
    doorwayWallZ(cx, cz + d / 2, w, !!doors.south);
    // Warm timber ceiling beams
    for (let x = cx - w / 2 + 2; x < cx + w / 2; x += 6) {
      mkBox(x, 6.8, cz, 0.28, 0.44, d, SHARED_MATS.wood, false, false);
    }
  }

  // Build the 3 core upgraded workshop areas (Main Gift Warehouse, Wrapping Area, Dispatch Area)
  buildRoom(0, 0, 34, 34, { east: true, south: true });       // Main Gift Warehouse
  buildRoom(39, 0, 38, 34, { west: true });                   // Gift Wrapping Area
  buildRoom(0, 39, 34, 38, { north: true });                  // Dispatch Area

  // Grand connecting corridor: Warehouse <-> Wrapping Area
  mkBox(18.5, -0.18, 0, 4.4, 0.36, 7.0, floorMat, false, true);
  mkBox(18.5, 5.15, 0, 4.4, 0.32, 7.0, roofMat, false, false);
  mkBox(18.5, 2.5, -3.5, 4.4, 5.0, 0.32, wallMat);
  mkBox(18.5, 2.5, 3.5, 4.4, 5.0, 0.32, wallMat);
  addCollider(18.5, -3.5, 4.4, 0.4);
  addCollider(18.5, 3.5, 4.4, 0.4);
  // Red runner carpet
  mkBox(18.5, 0.016, 0, 6.6, 0.03, 3.2, SHARED_MATS.red, false, true);
  mkBox(18.5, 0.02, -1.5, 6.6, 0.03, 0.16, SHARED_MATS.gold, false, true);
  mkBox(18.5, 0.02, 1.5, 6.6, 0.03, 0.16, SHARED_MATS.gold, false, true);

  // Grand connecting corridor: Warehouse <-> Dispatch Area
  mkBox(0, -0.18, 18.5, 7.0, 0.36, 4.4, floorMat, false, true);
  mkBox(0, 5.15, 18.5, 7.0, 0.32, 4.4, roofMat, false, false);
  mkBox(-3.5, 2.5, 18.5, 0.32, 5.0, 4.4, wallMat);
  mkBox(3.5, 2.5, 18.5, 0.32, 5.0, 4.4, wallMat);
  addCollider(-3.5, 18.5, 0.4, 4.4);
  addCollider(3.5, 18.5, 0.4, 4.4);
  mkBox(0, 0.016, 18.5, 3.2, 0.03, 6.6, SHARED_MATS.red, false, true);
  mkBox(-1.5, 0.02, 18.5, 0.16, 0.03, 6.6, SHARED_MATS.gold, false, true);
  mkBox(1.5, 0.02, 18.5, 0.16, 0.03, 6.6, SHARED_MATS.gold, false, true);

  // Signs & Candy-Cane Pillars
  const addSign = (x, y, z, text, sub, rotY = 0, w = 7.4, h = 1.75) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: makeSignTexture(text, sub) })
    );
    m.position.set(x, y, z); m.rotation.y = rotY;
    group.add(m);
  };
  addSign(0, 5.9, -16.72, 'SANTA’S GIFT WAREHOUSE', 'SEARCH, EXPLORE & PICK UP 3D GIFTS');
  addSign(39, 5.9, -16.72, 'GIFT WRAPPING ATELIER', 'BRING ANY GIFT & PRESS E TO WRAP');
  addSign(0, 5.9, 20.5, 'GRAND DISPATCH AREA', 'BRING A WRAPPED GIFT & PRESS E TO SEND', 0, 7.6, 1.5);
  addSign(16.7, 5.55, 0, 'WRAPPING AREA →', 'CUSTOM SHAPE-FIT WRAP', -Math.PI / 2, 5.8, 1.25);
  addSign(20.3, 5.55, 0, '← MAIN WAREHOUSE', 'BROWSE ALL GIFTS', Math.PI / 2, 5.8, 1.25);
  addSign(0, 5.55, 16.7, '↓ DISPATCH AREA', 'SEND TO FRIENDS’ HOUSES', Math.PI, 5.8, 1.25);

  const candyPillar = (x, z, h = 5.3) => {
    mkCyl(x, h / 2, z, 0.28, 0.28, h, candyMat, 18);
    mkCyl(x, 0.12, z, 0.36, 0.4, 0.24, SHARED_MATS.gold, 18);
    mkCyl(x, h - 0.1, z, 0.36, 0.36, 0.22, SHARED_MATS.gold, 18);
  };
  candyPillar(16.55, -3.55); candyPillar(16.55, 3.55);
  candyPillar(-3.55, 16.55); candyPillar(3.55, 16.55);

  // Wreaths over doorway arches
  const addWreath = (x, y, z, rotY = 0) => {
    const w = new THREE.Group();
    w.position.set(x, y, z); w.rotation.y = rotY;
    w.add(new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.19, 12, 24), SHARED_MATS.green));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), i % 2 ? SHARED_MATS.red : SHARED_MATS.gold);
      b.position.set(Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0.16);
      w.add(b);
    }
    group.add(w);
  };
  addWreath(16.65, 4.4, 0, -Math.PI / 2);
  addWreath(0, 4.4, 16.65, Math.PI);
  addWreath(20.35, 4.4, 0, Math.PI / 2);
  addWreath(0, 4.4, 20.35, 0);

  // --- Showcase Pedestals for curated 3D gifts (clean, museum-quality warehouse layout!) ---
  const pedestalCoords = [
    [-3.8, 6.8], [3.8, 6.8], [-8.2, 2.8], [8.2, 2.8],
    [-8.2, -4.8], [8.2, -4.8], [-3.8, -8.4], [3.8, -8.4],
    [-12.2, 9.2], [12.2, 9.2],
    // Dispatch staging pedestal
    [-7.5, 25.5]
  ];
  for (const [px, pz] of pedestalCoords) {
    mkCyl(px, 0.45, pz, 0.82, 0.92, 0.9, pbr(0x1b4542, { roughness: 0.45 }), 20);
    mkCyl(px, 0.91, pz, 0.88, 0.88, 0.06, SHARED_MATS.gold, 20);
    mkCyl(px, 0.08, pz, 0.98, 1.02, 0.16, SHARED_MATS.darkWood, 20);
    addCollider(px, pz, 1.35, 1.35);
  }

  // Cozy Brick Fireplace Feature on Warehouse West Wall
  mkBox(-16.25, 2.2, -2.5, 1.1, 4.4, 6.0, brickMat);
  mkBox(-16.1, 4.45, -2.5, 1.35, 0.3, 6.4, SHARED_MATS.wood);
  mkBox(-15.75, 1.4, -2.5, 0.18, 2.2, 3.6, pbr(0x21110d));
  const fireLight = new THREE.PointLight(0xff8f3d, 3.6, 15);
  fireLight.position.set(-14.8, 1.9, -2.5);
  group.add(fireLight);
  const flames = [];
  for (let i = 0; i < 6; i++) {
    const f = mkSph(-15.65, 1.0 + (i % 2) * 0.25, -3.7 + i * 0.48, 0.24, pbr(i % 2 ? 0xffaa2b : 0xff5a18, { emissive: 0xff5200, emissiveIntensity: 0.95 }));
    flames.push(f);
  }

  // Central Grand Christmas Tree + Plush Crimson Rug
  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(4.6, 40),
    pbr(0xffffff, { map: makeRugTexture('#8f1b28', '#1f7a4d'), roughness: 0.9 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.025, 0);
  rug.receiveShadow = true;
  group.add(rug);

  mkCyl(0, 0.48, 0, 0.52, 0.72, 0.96, SHARED_MATS.wood, 16);
  addCollider(0, 0, 1.9, 1.9);
  for (let i = 0; i < 5; i++) {
    mkCyl(0, 1.4 + i * 0.82, 0, 3.35 - i * 0.56, 0, 2.1, pbr(0x1b7a49, { roughness: 0.72 }), 14);
  }
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.68, 0),
    pbr(0xffe46b, { roughness: 0.15, metalness: 0.88, emissive: 0xffaa00, emissiveIntensity: 0.8 })
  );
  star.position.set(0, 5.95, 0);
  group.add(star);

  for (let i = 0; i < 48; i++) {
    const a = i * 2.399;
    const r = 0.6 + (i % 5) * 0.44;
    const y = 1.0 + (i / 48) * 4.4;
    mkSph(Math.cos(a) * r, y, Math.sin(a) * r, 0.13, i % 3 === 0 ? SHARED_MATS.gold : (i % 3 === 1 ? SHARED_MATS.red : SHARED_MATS.cream));
  }

  // Rising golden sparkle particles orbiting the grand tree
  const tmGeo = new THREE.BufferGeometry();
  const tmN = 56, tmPos = new Float32Array(tmN * 3);
  for (let i = 0; i < tmN; i++) {
    const a = Math.random() * Math.PI * 2, r = 1.7 + Math.random() * 2.2;
    tmPos[i * 3] = Math.cos(a) * r;
    tmPos[i * 3 + 1] = Math.random() * 6.0;
    tmPos[i * 3 + 2] = Math.sin(a) * r;
  }
  tmGeo.setAttribute('position', new THREE.BufferAttribute(tmPos, 3));
  const treeMagic = new THREE.Points(tmGeo, new THREE.PointsMaterial({ color: 0xffe885, size: 0.15, transparent: true, opacity: 0.9 }));
  group.add(treeMagic);

  // --- Wrapping Atelier Worktables (X = 31, 39, 47) ---
  for (const tx of [31, 39, 47]) {
    mkBox(tx, 0.96, 0, 5.0, 0.24, 10.0, SHARED_MATS.wood);
    mkBox(tx - 2.25, 0.48, -4.4, 0.24, 0.96, 0.24, SHARED_MATS.darkWood);
    mkBox(tx + 2.25, 0.48, -4.4, 0.24, 0.96, 0.24, SHARED_MATS.darkWood);
    mkBox(tx - 2.25, 0.48, 4.4, 0.24, 0.96, 0.24, SHARED_MATS.darkWood);
    mkBox(tx + 2.25, 0.48, 4.4, 0.24, 0.96, 0.24, SHARED_MATS.darkWood);
    // Emerald felt cutting mat with gold border
    mkBox(tx, 1.09, 0, 4.1, 0.03, 8.2, pbr(0x1b7a4c, { roughness: 0.88 }), false, true);
    mkBox(tx, 1.085, 0, 4.3, 0.02, 8.4, SHARED_MATS.gold, false, true);
    // Wrapping paper rolls on edges
    mkCyl(tx - 1.5, 1.32, -3.5, 0.2, 0.2, 0.85, SHARED_MATS.red, 14);
    mkCyl(tx - 0.95, 1.32, -3.5, 0.2, 0.2, 0.85, SHARED_MATS.blue, 14);
    mkCyl(tx + 1.4, 1.24, 3.6, 0.22, 0.22, 0.34, SHARED_MATS.gold, 14);
    addCollider(tx, 0, 5.1, 10.1);
  }

  // --- Dispatch Area Conveyors (Z = 31, 39, 47) ---
  const beltZs = [31, 39, 47];
  for (const bz of beltZs) {
    mkBox(0, 1.2, bz, 20, 0.32, 2.2, beltMat);
    mkBox(0, 1.22, bz - 1.18, 20, 0.44, 0.16, SHARED_MATS.red);
    mkBox(0, 1.22, bz + 1.18, 20, 0.44, 0.16, SHARED_MATS.red);
    for (let x = -9; x <= 9; x += 2.0) mkCyl(x, 0.85, bz, 0.24, 0.24, 1.9, SHARED_MATS.silver, 12);
    // Golden sleigh chute arch at end
    mkBox(10.2, 2.1, bz - 1.3, 0.38, 3.4, 0.38, SHARED_MATS.gold);
    mkBox(10.2, 2.1, bz + 1.3, 0.38, 3.4, 0.38, SHARED_MATS.gold);
    mkBox(10.2, 3.8, bz, 0.46, 0.42, 3.0, SHARED_MATS.gold);
    mkBox(10.4, 2.0, bz, 0.22, 2.8, 2.4, pbr(0x16293d, { emissive: 0x0c345c, emissiveIntensity: 0.45 }));
    addCollider(0, bz, 20.6, 2.5);
  }

  // North Pole Starry Windows along north walls
  for (const roomX of [0, 39]) {
    for (let i = 0; i < 3; i++) {
      const wx = roomX - 8.5 + i * 8.5;
      mkBox(wx, 3.9, -16.72, 3.4, 3.2, 0.12, windowVistaMat, false, false);
      mkBox(wx, 3.9, -16.58, 3.62, 0.18, 0.22, SHARED_MATS.gold);
      mkBox(wx, 3.9, -16.58, 0.18, 3.45, 0.22, SHARED_MATS.gold);
      mkBox(wx, 2.24, -16.52, 3.74, 0.2, 0.3, SHARED_MATS.cream);
    }
  }

  // Warm hanging pendant lights + festive fairy garlands
  const addPendant = (x, y, z, colorHex, intensity = 2.6, dist = 24) => {
    const p = new THREE.PointLight(colorHex, intensity, dist, 1.35);
    p.position.set(x, y, z);
    group.add(p);
    mkCyl(x, y + 0.7, z, 0.04, 0.04, 1.1, SHARED_MATS.darkWood, 8);
    mkSph(x, y - 0.05, z, 0.28, pbr(0xffeec0, { emissive: colorHex, emissiveIntensity: 0.9 }));
  };
  for (const x of [-10, 0, 10]) for (const z of [-10, 10]) addPendant(x, 5.9, z, 0xffd599, 2.2, 22);
  for (const x of [31, 39, 47]) addPendant(x, 5.8, 0, 0xffdfa8, 2.6, 22);
  for (const z of [31, 39, 47]) addPendant(0, 5.8, z, 0xceeaff, 2.4, 24);

  const bulbMats = [
    pbr(0xffde6a, { emissive: 0xffb700, emissiveIntensity: 0.95 }),
    pbr(0xff5263, { emissive: 0xd91b2e, emissiveIntensity: 0.9 }),
    pbr(0x5ef0a5, { emissive: 0x16b368, emissiveIntensity: 0.9 }),
    pbr(0x7fd1ff, { emissive: 0x2692e0, emissiveIntensity: 0.9 })
  ];
  function addGarland(x1, z1, x2, z2, y) {
    const pts = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      pts.push(new THREE.Vector3(x1 + (x2 - x1) * t, y - 0.65 * Math.sin(Math.PI * t), z1 + (z2 - z1) * t));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.1, 8, false), SHARED_MATS.green));
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      mkSph(x1 + (x2 - x1) * t, y - 0.65 * Math.sin(Math.PI * t) - 0.08, z1 + (z2 - z1) * t, 0.13, bulbMats[i % bulbMats.length]);
    }
  }
  addGarland(-15.5, -14.5, 15.5, -14.5, 6.2);
  addGarland(-15.5, 14.5, 15.5, 14.5, 6.2);
  addGarland(22, -13, 56, -13, 6.1);
  addGarland(22, 13, 56, 13, 6.1);
  addGarland(-14, 24, 14, 24, 6.1);
  addGarland(-14, 53, 14, 53, 6.1);

  // Station Beacons (pulsing floor rings)
  const makeBeacon = (x, z, color, rx, rz) => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1.0, 40),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.045, z);
    m.scale.set(rx, rz, 1);
    group.add(m);
    return m;
  };
  const wrapBeacon = makeBeacon(39, 0, 0xffd257, 13.5, 8.2);
  const dispatchBeacon = makeBeacon(0, 39, 0x6bf2a8, 12.2, 11.8);

  return {
    group,
    colliders,
    beltZs,
    wrapBeacon,
    dispatchBeacon,
    update(dt, t, showWrap, showDispatch) {
      beltTex.offset.x -= dt * 0.42;
      star.rotation.y = t * 0.72;
      fireLight.intensity = 3.4 + Math.sin(t * 10.5) * 0.55;
      flames.forEach((f, i) => {
        f.position.y = 1.0 + (i % 2) * 0.2 + Math.sin(t * 9 + i * 1.3) * 0.12;
        f.scale.setScalar(0.88 + Math.sin(t * 12 + i) * 0.18);
      });
      const arr = tmGeo.attributes.position.array;
      for (let i = 0; i < tmN; i++) {
        arr[i * 3 + 1] += dt * (0.4 + (i % 4) * 0.12);
        if (arr[i * 3 + 1] > 6.2) arr[i * 3 + 1] = 0.25;
      }
      tmGeo.attributes.position.needsUpdate = true;
      treeMagic.rotation.y = t * 0.28;

      const pulse = 0.35 + 0.35 * Math.sin(t * 4.8);
      wrapBeacon.material.opacity = showWrap ? pulse : 0;
      dispatchBeacon.material.opacity = showDispatch ? pulse : 0;
    }
  };
}
