import * as THREE from 'three';
import {
  makeWoodFloorTexture, makeWallTexture, makeBrickTexture,
  makeRugTexture, makeSnowTexture, makeCandyCaneTexture, makeNameTagTexture
} from './textures.js';
import { pbr, SHARED_MATS, loadNormalizedGiftModel, buildFittedWrapOverlay } from './models.js';

export const HOUSE_ORIGIN = new THREE.Vector3(180, 0, 0);

const TREE_PALETTES = {
  classic_red_gold: { needle: 0x1b7a49, orb: [0xd92638, 0xffd257, 0xfff5db] },
  winter_ice: { needle: 0x3b7a8c, orb: [0x9be7ff, 0xffffff, 0x4aa3e0] },
  rainbow_joy: { needle: 0x1f8552, orb: [0xff5e78, 0xffd257, 0x5ce1ff, 0xb87aff] },
  royal_gold: { needle: 0x185c3a, orb: [0xffcf4d, 0xfff2bd, 0xc9933c] }
};

export function buildPersonalHouse(scene) {
  const root = new THREE.Group();
  root.position.copy(HOUSE_ORIGIN);
  scene.add(root);

  const colliders = [];
  const addCol = (lx, lz, sx, sz) => {
    const gx = HOUSE_ORIGIN.x + lx;
    const gz = HOUSE_ORIGIN.z + lz;
    colliders.push({ minX: gx - sx / 2, maxX: gx + sx / 2, minZ: gz - sz / 2, maxZ: gz + sz / 2 });
  };

  // Floor & Room shell (18m x 16m cozy cabin interior)
  const floorMat = pbr(0xffffff, { map: makeWoodFloorTexture('warm_oak', 4), roughness: 0.58 });
  const wallMat = pbr(0xffffff, { map: makeWallTexture('#2d635d', '#5c3621', 3), roughness: 0.68 });
  const extWallMat = pbr(0xb5383e, { roughness: 0.65 });
  const trimMat = pbr(0xf6efe0, { roughness: 0.55 });
  const roofMat = pbr(0x2b4d59, { roughness: 0.72 });
  const snowGroundMat = pbr(0xffffff, { map: makeSnowTexture(), roughness: 0.9 });
  const fireMat = pbr(0xffffff, { map: makeBrickTexture('brick'), roughness: 0.85 });
  const skirtMat = pbr(0xb51d2d, { roughness: 0.82 });
  const lightsColorMat = pbr(0xffd978, { emissive: 0xffd978, emissiveIntensity: 0.95 });
  const rugMat = pbr(0xffffff, { map: makeRugTexture('#8f1b28', '#1f7a4d'), roughness: 0.9 });

  const mkBox = (x, y, z, sx, sy, sz, mat, parent = root) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  };
  const mkCyl = (x, y, z, r1, r2, h, mat, parent = root, seg = 18) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  };

  // Snowy yard outside bay windows
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), snowGroundMat);
  yard.rotation.x = -Math.PI / 2; yard.position.set(0, -0.06, -12); yard.receiveShadow = true;
  root.add(yard);

  // Exterior cute facade shell seen through windows & porch
  mkBox(0, -0.15, 0, 18, 0.3, 16, floorMat);
  mkBox(0, 5.8, 0, 18.6, 0.32, 16.6, roofMat);
  // Sloped roof gable peak visible from front/windows
  const roofPeakL = mkBox(-4.8, 7.6, 0, 11.4, 0.45, 17.6, roofMat);
  roofPeakL.rotation.z = 0.38;
  const roofPeakR = mkBox(4.8, 7.6, 0, 11.4, 0.45, 17.6, roofMat);
  roofPeakR.rotation.z = -0.38;

  // Interior walls (North wall has big scenic window opening overlooking snowy yard & snowman)
  mkBox(-9, 2.85, 0, 0.36, 5.7, 16, wallMat); addCol(-9, 0, 0.45, 16);
  mkBox(9, 2.85, 0, 0.36, 5.7, 16, wallMat); addCol(9, 0, 0.45, 16);
  mkBox(0, 2.85, 8, 18, 5.7, 0.36, wallMat); addCol(0, 8, 18, 0.45);
  // Exterior cladding wrapper
  mkBox(-9.25, 2.85, 0, 0.22, 5.9, 16.4, extWallMat);
  mkBox(9.25, 2.85, 0, 0.22, 5.9, 16.4, extWallMat);
  mkBox(0, 2.85, 8.25, 18.6, 5.9, 0.22, extWallMat);

  // North Wall with panoramic window
  mkBox(-6.3, 2.85, -8, 5.4, 5.7, 0.36, wallMat);
  mkBox(6.3, 2.85, -8, 5.4, 5.7, 0.36, wallMat);
  mkBox(0, 0.65, -8, 7.2, 1.3, 0.36, wallMat);
  mkBox(0, 5.05, -8, 7.2, 1.3, 0.36, wallMat);
  addCol(0, -8, 18, 0.45);
  // Exterior cladding trim around north window
  mkBox(-6.3, 2.85, -8.24, 5.6, 5.9, 0.16, extWallMat);
  mkBox(6.3, 2.85, -8.24, 5.6, 5.9, 0.16, extWallMat);
  mkBox(0, 2.85, -8, 0.22, 3.2, 0.48, trimMat);
  mkBox(0, 2.85, -8, 7.4, 0.2, 0.48, trimMat);
  mkBox(0, 1.25, -7.85, 7.5, 0.22, 0.48, trimMat);
  mkBox(0, 4.45, -7.85, 7.5, 0.22, 0.48, trimMat);

  // Cozy Rug
  const rug = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), rugMat);
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.025, -1.6); rug.receiveShadow = true;
  root.add(rug);

  // Cozy Fireplace on West Wall
  mkBox(-8.15, 2.0, -1.4, 1.4, 4.0, 4.4, fireMat);
  mkBox(-7.95, 4.05, -1.4, 1.75, 0.28, 4.9, trimMat);
  mkBox(-7.42, 1.15, -1.4, 0.2, 1.9, 2.6, pbr(0x1e0e0b));
  const fireLight = new THREE.PointLight(0xff9240, 3.4, 14);
  fireLight.position.set(-6.7, 1.6, -1.4); root.add(fireLight);
  const flames = [];
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      pbr(i % 2 ? 0xffae33 : 0xff5a18, { emissive: 0xff5200, emissiveIntensity: 0.95 })
    );
    f.position.set(-7.3, 0.9 + (i % 2) * 0.2, -2.3 + i * 0.45);
    root.add(f);
    flames.push(f);
  }
  addCol(-8.15, -1.4, 1.6, 4.6);

  // Cozy Armchair & Side Table on East Wall
  mkBox(6.1, 0.45, -1.6, 1.7, 0.9, 1.7, pbr(0x9e2636, { roughness: 0.8 }));
  mkBox(6.75, 1.15, -1.6, 0.45, 1.3, 1.7, pbr(0x8c1e2e, { roughness: 0.8 }));
  mkBox(6.1, 0.85, -2.35, 1.7, 0.6, 0.3, pbr(0x8c1e2e, { roughness: 0.8 }));
  mkBox(6.1, 0.85, -0.85, 1.7, 0.6, 0.3, pbr(0x8c1e2e, { roughness: 0.8 }));
  addCol(6.2, -1.6, 2.0, 2.0);
  mkCyl(5.8, 0.42, 1.1, 0.55, 0.55, 0.84, SHARED_MATS.wood, root, 16);
  // Hot cocoa mug
  mkCyl(5.8, 0.92, 1.1, 0.12, 0.11, 0.2, SHARED_MATS.cream, root, 12);

  // Main Personalized Christmas Tree at (0, 0, -2.2)
  const treeGroup = new THREE.Group();
  treeGroup.position.set(0, 0, -2.2);
  root.add(treeGroup);
  addCol(0, -2.2, 1.4, 1.4);

  const treeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.4, 0.12, 32), skirtMat);
  treeSkirt.position.y = 0.06; treeSkirt.receiveShadow = true;
  treeGroup.add(treeSkirt);
  mkCyl(0, 0.42, 0, 0.38, 0.5, 0.84, SHARED_MATS.wood, treeGroup, 14);

  const treeNeedleMat = pbr(0x1b7a49, { roughness: 0.72 });
  const tierMeshes = [];
  for (let i = 0; i < 5; i++) {
    const t = mkCyl(0, 1.15 + i * 0.7, 0, 2.4 - i * 0.4, 0, 1.75, treeNeedleMat, treeGroup, 14);
    tierMeshes.push(t);
  }
  const ornamentsGroup = new THREE.Group();
  treeGroup.add(ornamentsGroup);
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 4.95, 0);
  treeGroup.add(starGroup);
  const treeLight = new THREE.PointLight(0xffd978, 2.4, 10);
  treeLight.position.set(0, 2.8, 1.6);
  treeGroup.add(treeLight);

  // Toggleable Decoration Groups
  const decGroups = {
    wreath: new THREE.Group(),
    garland: new THREE.Group(),
    stockings: new THREE.Group(),
    fairyLights: new THREE.Group(),
    snowmanOutside: new THREE.Group(),
    candyCanes: new THREE.Group()
  };
  Object.values(decGroups).forEach(g => root.add(g));

  // Wreath above fireplace
  const wRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.18, 12, 24), SHARED_MATS.green);
  wRing.rotation.y = Math.PI / 2; wRing.position.set(-7.4, 5.0, -1.4);
  decGroups.wreath.add(wRing);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), i % 2 ? SHARED_MATS.red : SHARED_MATS.gold);
    b.position.set(-7.26, 5.0 + Math.sin(a) * 0.65, -1.4 + Math.cos(a) * 0.65);
    decGroups.wreath.add(b);
  }

  // Garland draped across fireplace mantle
  const gCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.15, 3.88, -3.5),
    new THREE.Vector3(-7.1, 3.55, -2.4),
    new THREE.Vector3(-7.1, 3.55, -0.4),
    new THREE.Vector3(-7.15, 3.88, 0.7)
  ]);
  decGroups.garland.add(new THREE.Mesh(new THREE.TubeGeometry(gCurve, 24, 0.1, 8, false), SHARED_MATS.green));

  // Stockings hanging on fireplace
  for (let i = 0; i < 3; i++) {
    const sx = -7.08, sz = -2.4 + i * 1.0;
    const sMat = i === 1 ? SHARED_MATS.green : SHARED_MATS.red;
    mkBox(sx, 3.35, sz, 0.16, 0.68, 0.28, sMat, decGroups.stockings);
    mkBox(sx, 3.7, sz, 0.2, 0.14, 0.32, SHARED_MATS.cream, decGroups.stockings);
    mkBox(sx + 0.08, 3.05, sz + 0.14, 0.18, 0.2, 0.34, sMat, decGroups.stockings);
  }

  // Fairy lights string around room ceiling
  const addFairyRow = (x1, z1, x2, z2) => {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), lightsColorMat);
      bulb.position.set(x1 + (x2 - x1) * t, 5.15 - Math.sin(Math.PI * t) * 0.3, z1 + (z2 - z1) * t);
      decGroups.fairyLights.add(bulb);
    }
  };
  addFairyRow(-8.6, -7.7, 8.6, -7.7);
  addFairyRow(-8.6, 7.7, 8.6, 7.7);
  addFairyRow(-8.6, -7.7, -8.6, 7.7);
  addFairyRow(8.6, -7.7, 8.6, 7.7);

  // Cute friendly Snowman outside the panoramic window!
  const sm = decGroups.snowmanOutside;
  const snowM = pbr(0xf5fbff, { roughness: 0.72 });
  sm.position.set(-2.2, 0, -13.5);
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 16), snowM); b1.position.y = 0.85; sm.add(b1);
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 16), snowM); b2.position.y = 2.05; sm.add(b2);
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), snowM); b3.position.y = 2.95; sm.add(b3);
  const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.45, 10), pbr(0xff7722));
  carrot.rotation.x = Math.PI / 2; carrot.position.set(0, 2.95, 0.56); sm.add(carrot);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.1, 10, 20), SHARED_MATS.red);
  scarf.rotation.x = Math.PI / 2; scarf.position.y = 2.52; sm.add(scarf);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.6, 16), pbr(0x1f2229));
  hat.position.y = 3.55; sm.add(hat);

  // Candy canes flanking window
  const ccMat = pbr(0xffffff, { map: makeCandyCaneTexture(2), roughness: 0.25 });
  mkCyl(-3.9, 1.3, -7.4, 0.14, 0.14, 2.6, ccMat, decGroups.candyCanes, 14);
  mkCyl(3.9, 1.3, -7.4, 0.14, 0.14, 2.6, ccMat, decGroups.candyCanes, 14);

  // Exterior snowy pine trees outside panoramic view
  for (const [px, pz, s] of [[2.8, -14.5, 1.2], [6.5, -18, 1.5], [-7, -17, 1.4], [0, -21, 1.7]]) {
    mkCyl(px, 0.8 * s, pz, 0.22 * s, 0.3 * s, 1.6 * s, SHARED_MATS.darkWood, root, 10);
    mkCyl(px, 2.4 * s, pz, 1.6 * s, 0, 3.2 * s, pbr(0x1a5e45), root, 12);
    mkCyl(px, 3.8 * s, pz, 1.15 * s, 0, 2.4 * s, pbr(0xe8f4fc), root, 12);
  }

  // Soft interior lighting
  const mainLight = new THREE.PointLight(0xffe7c2, 3.2, 22);
  mainLight.position.set(0, 4.9, 1.2);
  root.add(mainLight);
  const winLight = new THREE.PointLight(0x9bd6ff, 1.6, 18);
  winLight.position.set(0, 3.4, -7.0);
  root.add(winLight);

  // ============================================================
  // APPLY PLAYER HOUSE CUSTOMIZATIONS
  // ============================================================
  function applyHouseConfig(cfg) {
    if (!cfg) return;
    extWallMat.color.set(cfg.exteriorColor || '#b5383e');
    trimMat.color.set(cfg.trimColor || '#f6efe0');
    roofMat.color.set(cfg.roofColor || '#2b4d59');
    wallMat.map = makeWallTexture(cfg.wallColor || '#2d635d', cfg.theme === 'candy_cottage' ? '#8c2d3d' : '#5c3621', 3);
    wallMat.needsUpdate = true;
    floorMat.map = makeWoodFloorTexture(cfg.floorStyle || 'warm_oak', 4);
    floorMat.needsUpdate = true;

    const dec = cfg.decorations || {};
    fireMat.map = makeBrickTexture(dec.fireplaceStyle || 'brick');
    fireMat.needsUpdate = true;
    skirtMat.color.set(dec.treeSkirtColor || '#b51d2d');
    lightsColorMat.color.set(cfg.lightsColor || '#ffd978');
    lightsColorMat.emissive.set(cfg.lightsColor || '#ffd978');
    treeLight.color.set(cfg.lightsColor || '#ffd978');

    rug.visible = dec.rug !== false;
    decGroups.wreath.visible = dec.wreath !== false;
    decGroups.garland.visible = dec.garland !== false;
    decGroups.stockings.visible = dec.stockings !== false;
    decGroups.fairyLights.visible = dec.fairyLights !== false;
    decGroups.snowmanOutside.visible = dec.snowmanOutside !== false;
    decGroups.candyCanes.visible = dec.candyCanes !== false;

    // Tree Theme & Ornament Density
    const pal = TREE_PALETTES[cfg.treeTheme] || TREE_PALETTES.classic_red_gold;
    treeNeedleMat.color.setHex(pal.needle);
    while (ornamentsGroup.children.length) ornamentsGroup.remove(ornamentsGroup.children[0]);
    const density = dec.ornamentDensity === 'minimal' ? 18 : dec.ornamentDensity === 'classic' ? 32 : 48;
    for (let i = 0; i < density; i++) {
      const a = i * 2.399;
      const r = 0.55 + (i % 5) * 0.32;
      const y = 1.0 + (i / density) * 3.4;
      const o = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 10),
        pbr(pal.orb[i % pal.orb.length], { roughness: 0.22, metalness: 0.65 })
      );
      o.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      ornamentsGroup.add(o);
    }

    // Tree Star Topper
    while (starGroup.children.length) starGroup.remove(starGroup.children[0]);
    if (cfg.treeStarStyle === 'angel_crystal') {
      starGroup.add(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 8), pbr(0xfff4d4, { emissive: 0xffe49c, emissiveIntensity: 0.65 })));
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 20), SHARED_MATS.gold);
      halo.rotation.x = Math.PI / 2; halo.position.y = 0.45; starGroup.add(halo);
    } else if (cfg.treeStarStyle === 'snowflake') {
      const ice = pbr(0xcff6ff, { emissive: 0x7fd8ff, emissiveIntensity: 0.75 });
      for (let i = 0; i < 3; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.09), ice);
        bar.rotation.z = (i * Math.PI) / 3;
        starGroup.add(bar);
      }
    } else {
      starGroup.add(new THREE.Mesh(
        new THREE.OctahedronGeometry(0.5, 0),
        pbr(0xffe15c, { roughness: 0.16, metalness: 0.85, emissive: 0xffaa00, emissiveIntensity: 0.75 })
      ));
    }
  }

  // ============================================================
  // RECEIVED GIFTS UNDER THE CHRISTMAS TREE
  // ============================================================
  const receivedGroup = new THREE.Group();
  root.add(receivedGroup);
  let receivedEntities = [];

  async function renderReceivedGifts(deliveries = []) {
    while (receivedGroup.children.length) receivedGroup.remove(receivedGroup.children[0]);
    receivedEntities = [];

    for (let i = 0; i < deliveries.length; i++) {
      const del = deliveries[i];
      const ringIdx = Math.floor(i / 8);
      const angle = (i % 8) * (Math.PI * 2 / 8) + ringIdx * 0.42 + 0.5;
      const radius = 2.05 + ringIdx * 1.15;
      const lx = Math.cos(angle) * radius;
      const lz = -2.2 + Math.sin(angle) * radius;

      const wrap = new THREE.Group();
      wrap.position.set(lx, 0, lz);
      wrap.rotation.y = -angle + Math.PI / 2;

      const gSnap = del.gift || {};
      const { modelRoot, size, shapeHint } = await loadNormalizedGiftModel({
        ...gSnap,
        scale: Math.min(0.95, (gSnap.scale || 1.0) * 0.82)
      });

      const contentContainer = new THREE.Group();
      contentContainer.position.y = size.y / 2 + 0.06;
      contentContainer.add(modelRoot);
      wrap.add(contentContainer);

      let wrapOverlay = null;
      if (!del.isOpened) {
        wrapOverlay = buildFittedWrapOverlay({
          bw: size.x, bh: size.y, bd: size.z,
          paperIdx: del.wrapPaperIdx ?? gSnap.paperStyle ?? 0,
          shapeHint,
          wrapMode: del.wrapMode || gSnap.wrapMode || 'fitted',
          tagTitle: `From: ${del.senderName}`,
          tagSub: gSnap.name || 'Christmas Gift'
        });
        wrapOverlay.position.y = size.y / 2 + 0.06;
        wrap.add(wrapOverlay);
        modelRoot.visible = ((del.wrapMode || gSnap.wrapMode) === 'ribboned');
      } else {
        // Opened present rests proudly on a satin base pad!
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(Math.max(size.x, size.z) * 0.55 + 0.1, Math.max(size.x, size.z) * 0.62 + 0.1, 0.08, 20),
          SHARED_MATS.gold
        );
        pad.position.y = 0.04;
        wrap.add(pad);
        modelRoot.visible = true;
      }

      // Floating readable sender label plaque
      const tagSprite = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15, 0.43),
        new THREE.MeshBasicMaterial({
          map: makeNameTagTexture(
            del.isOpened ? 'OPENED ✓' : 'FOR YOU!',
            `From ${del.senderName}`
          ),
          side: THREE.DoubleSide
        })
      );
      tagSprite.position.set(0, size.y + 0.55, 0);
      wrap.add(tagSprite);

      receivedGroup.add(wrap);
      receivedEntities.push({
        delivery: del,
        group: wrap,
        modelRoot,
        tagSprite,
        worldPos: new THREE.Vector3(HOUSE_ORIGIN.x + lx, 0.55, HOUSE_ORIGIN.z + lz)
      });
    }
  }

  return {
    root,
    colliders,
    spawnPos: new THREE.Vector3(HOUSE_ORIGIN.x, 1.72, HOUSE_ORIGIN.z + 5.2),
    applyHouseConfig,
    renderReceivedGifts,
    getReceivedEntities: () => receivedEntities,
    update(dt, t, playerPos) {
      fireLight.intensity = 3.2 + Math.sin(t * 10) * 0.5;
      flames.forEach((f, i) => {
        f.position.y = 0.9 + (i % 2) * 0.18 + Math.sin(t * 8.5 + i) * 0.1;
      });
      starGroup.rotation.y = t * 0.55;
      for (const e of receivedEntities) {
        if (e.delivery.isOpened) e.modelRoot.rotation.y += dt * 0.65;
        if (playerPos) e.tagSprite.lookAt(playerPos.x, e.tagSprite.position.y + 0.2, playerPos.z);
        e.tagSprite.position.y = (e.delivery.isOpened ? 1.15 : 1.05) + Math.sin(t * 2.2 + e.delivery.slotIndex) * 0.05;
      }
    }
  };
}
