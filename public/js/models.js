import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeWrapTexture, makeNameTagTexture } from './textures.js';

export const WRAP_PAPER_NAMES = [
  'Crimson Candy Stripes',
  'Emerald Starlight Polka',
  'Sapphire Storybook Diamonds',
  'Royal Plum Gold Stripes',
  'Golden Sparkle Foil'
];

export const wrapPaperTexs = [
  makeWrapTexture('#c91f32', '#ffd96b', 0),
  makeWrapTexture('#198250', '#fff4d4', 1),
  makeWrapTexture('#246ab8', '#ffe480', 2),
  makeWrapTexture('#7d3db0', '#ffebb0', 0),
  makeWrapTexture('#dca028', '#fff8e0', 1)
];

// Cartoon-realistic PBR material helper (warm, tactile, Pixar-inspired finish)
export function pbr(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.48,
    metalness: opts.metalness ?? 0.06,
    ...(opts.map ? { map: opts.map } : {}),
    ...(opts.bumpMap ? { bumpMap: opts.bumpMap, bumpScale: opts.bumpScale ?? 0.02 } : {}),
    ...(opts.emissive !== undefined ? { emissive: opts.emissive, emissiveIntensity: opts.emissiveIntensity ?? 0.25 } : {}),
    ...(opts.transparent ? { transparent: true, opacity: opts.opacity ?? 0.72 } : {}),
    ...(opts.side ? { side: opts.side } : {})
  });
}

export const SHARED_MATS = {
  red: pbr(0xcf2436, { roughness: 0.36 }),
  green: pbr(0x1f824f, { roughness: 0.42 }),
  blue: pbr(0x2d74c7, { roughness: 0.36 }),
  purple: pbr(0x884cb8, { roughness: 0.4 }),
  cream: pbr(0xfff1d6, { roughness: 0.56 }),
  wood: pbr(0x8a5636, { roughness: 0.68 }),
  darkWood: pbr(0x4a2e1e, { roughness: 0.72 }),
  gold: pbr(0xf2bf48, { roughness: 0.24, metalness: 0.78, emissive: 0x452b04, emissiveIntensity: 0.16 }),
  silver: pbr(0xd4e2ec, { roughness: 0.22, metalness: 0.82 }),
  ribbonGold: pbr(0xffdf6b, { roughness: 0.28, metalness: 0.45, emissive: 0x5c3f05, emissiveIntensity: 0.22 }),
  sealRed: pbr(0xc41c2c, { roughness: 0.26, metalness: 0.15 }),
  tagCream: pbr(0xfff5dc, { roughness: 0.72 }),
  ink: new THREE.MeshBasicMaterial({ color: 0x1b0f0e, side: THREE.BackSide })
};

export const wrapPaperMats = wrapPaperTexs.map((tex, i) => pbr(0xffffff, {
  map: tex,
  roughness: i === 4 ? 0.26 : 0.42,
  metalness: i === 4 ? 0.52 : 0.08,
  emissive: [0x26060a, 0x061f13, 0x08172c, 0x190b26, 0x2e1f05][i],
  emissiveIntensity: 0.12
}));

export const wrapPaperFoilMats = wrapPaperTexs.map((tex, i) => pbr(0xffffff, {
  map: tex,
  roughness: 0.2,
  metalness: 0.32,
  emissive: [0x3b0a10, 0x0a301e, 0x0d2648, 0x2a103e, 0x472f06][i],
  emissiveIntensity: 0.2,
  transparent: true,
  opacity: 0.58
}));

export const PRESET_CATALOG = [
  { key: 'teddy', label: 'Teddy Bear', emoji: '🧸', shape: 'box' },
  { key: 'train', label: 'Toy Train', emoji: '🚂', shape: 'box' },
  { key: 'robot', label: 'Toy Robot', emoji: '🤖', shape: 'cylinder' },
  { key: 'snowglobe', label: 'Snow Globe', emoji: '🔮', shape: 'sphere' },
  { key: 'star', label: 'Star Trophy', emoji: '⭐', shape: 'cylinder' },
  { key: 'guitar', label: 'Mini Guitar', emoji: '🎸', shape: 'box' },
  { key: 'cake', label: 'Holiday Cake', emoji: '🎂', shape: 'cylinder' },
  { key: 'rocket', label: 'Toy Rocket', emoji: '🚀', shape: 'cylinder' },
  { key: 'nutcracker', label: 'Nutcracker', emoji: '💂', shape: 'cylinder' },
  { key: 'lantern', label: 'Aurora Lantern', emoji: '🏮', shape: 'cylinder' },
  { key: 'musicbox', label: 'Music Box', emoji: '🎶', shape: 'box' },
  { key: 'reindeer', label: 'Plush Reindeer', emoji: '🦌', shape: 'box' }
];

function addMesh(group, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, outline = false) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  if (outline) {
    const o = new THREE.Mesh(geo, SHARED_MATS.ink);
    o.scale.setScalar(1.032);
    m.add(o);
  }
  group.add(m);
  return m;
}

export function buildPresetModel(key = 'teddy') {
  const g = new THREE.Group();
  const M = SHARED_MATS;

  if (key === 'classic_box') {
    addMesh(g, new THREE.BoxGeometry(0.72, 0.56, 0.72), M.red, 0, 0.28, 0);
    addMesh(g, new THREE.BoxGeometry(0.78, 0.12, 0.78), M.red, 0, 0.58, 0);
    addMesh(g, new THREE.BoxGeometry(0.74, 0.58, 0.11), M.ribbonGold, 0, 0.29, 0);
    addMesh(g, new THREE.BoxGeometry(0.11, 0.58, 0.74), M.ribbonGold, 0, 0.29, 0);
    addMesh(g, new THREE.TorusGeometry(0.13, 0.04, 10, 18, Math.PI * 1.2), M.ribbonGold, -0.08, 0.7, 0, 0, 0, 0.45);
    addMesh(g, new THREE.TorusGeometry(0.13, 0.04, 10, 18, Math.PI * 1.2), M.ribbonGold, 0.08, 0.7, 0, 0, 0, 2.65);
    return g;
  }

  if (key === 'teddy') {
    const fur = pbr(0xc48649, { roughness: 0.82 });
    const belly = pbr(0xf2d5ac, { roughness: 0.86 });
    const eye = pbr(0x1f1412, { roughness: 0.18 });
    addMesh(g, new THREE.SphereGeometry(0.32, 20, 16), fur, 0, 0.36, 0);
    addMesh(g, new THREE.SphereGeometry(0.21, 16, 12), belly, 0, 0.33, 0.17);
    addMesh(g, new THREE.SphereGeometry(0.25, 20, 16), fur, 0, 0.79, 0);
    addMesh(g, new THREE.SphereGeometry(0.095, 14, 12), fur, -0.2, 0.99, 0);
    addMesh(g, new THREE.SphereGeometry(0.095, 14, 12), fur, 0.2, 0.99, 0);
    addMesh(g, new THREE.SphereGeometry(0.095, 12, 10), belly, 0, 0.74, 0.21);
    addMesh(g, new THREE.SphereGeometry(0.04, 10, 8), eye, 0, 0.77, 0.29);
    addMesh(g, new THREE.SphereGeometry(0.032, 10, 8), eye, -0.09, 0.85, 0.22);
    addMesh(g, new THREE.SphereGeometry(0.032, 10, 8), eye, 0.09, 0.85, 0.22);
    addMesh(g, new THREE.CapsuleGeometry(0.09, 0.19, 8, 10), fur, -0.34, 0.44, 0.06, 0, 0, 0.65);
    addMesh(g, new THREE.CapsuleGeometry(0.09, 0.19, 8, 10), fur, 0.34, 0.44, 0.06, 0, 0, -0.65);
    addMesh(g, new THREE.CapsuleGeometry(0.105, 0.16, 8, 10), fur, -0.18, 0.12, 0.16, 1.35, 0, 0);
    addMesh(g, new THREE.CapsuleGeometry(0.105, 0.16, 8, 10), fur, 0.18, 0.12, 0.16, 1.35, 0, 0);
    // Cute crimson bow tie
    addMesh(g, new THREE.ConeGeometry(0.06, 0.12, 8), M.red, -0.06, 0.59, 0.22, 0, 0, -Math.PI / 2);
    addMesh(g, new THREE.ConeGeometry(0.06, 0.12, 8), M.red, 0.06, 0.59, 0.22, 0, 0, Math.PI / 2);
    addMesh(g, new THREE.SphereGeometry(0.035, 10, 8), M.gold, 0, 0.59, 0.24);
    return g;
  }

  if (key === 'train') {
    addMesh(g, new THREE.BoxGeometry(0.98, 0.3, 0.44), M.red, 0, 0.24, 0);
    addMesh(g, new THREE.BoxGeometry(0.4, 0.42, 0.44), M.blue, -0.26, 0.56, 0);
    addMesh(g, new THREE.BoxGeometry(0.46, 0.07, 0.5), M.gold, -0.26, 0.78, 0);
    addMesh(g, new THREE.CylinderGeometry(0.19, 0.19, 0.54, 18), M.gold, 0.22, 0.51, 0, 0, 0, Math.PI / 2);
    addMesh(g, new THREE.CylinderGeometry(0.08, 0.055, 0.28, 14), M.darkWood, 0.36, 0.74, 0);
    addMesh(g, new THREE.SphereGeometry(0.08, 12, 10), pbr(0xfff4c2, { emissive: 0xffd066, emissiveIntensity: 0.7 }), 0.5, 0.51, 0);
    for (const wx of [-0.33, 0, 0.33]) {
      for (const wz of [-0.24, 0.24]) {
        addMesh(g, new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14), M.darkWood, wx, 0.12, wz, Math.PI / 2, 0, 0);
        addMesh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.095, 10), M.gold, wx, 0.12, wz, Math.PI / 2, 0, 0);
      }
    }
    return g;
  }

  if (key === 'robot') {
    const bodyM = pbr(0x3a96db, { roughness: 0.28, metalness: 0.45 });
    const eyeM = pbr(0xff4757, { emissive: 0xd91b2e, emissiveIntensity: 0.8 });
    addMesh(g, new THREE.BoxGeometry(0.5, 0.54, 0.34), bodyM, 0, 0.56, 0);
    addMesh(g, new THREE.BoxGeometry(0.32, 0.22, 0.04), M.gold, 0, 0.58, 0.18);
    addMesh(g, new THREE.BoxGeometry(0.38, 0.34, 0.32), M.silver, 0, 1.04, 0);
    addMesh(g, new THREE.SphereGeometry(0.055, 12, 10), eyeM, -0.1, 1.06, 0.16);
    addMesh(g, new THREE.SphereGeometry(0.055, 12, 10), eyeM, 0.1, 1.06, 0.16);
    addMesh(g, new THREE.CylinderGeometry(0.025, 0.025, 0.22, 10), M.gold, 0, 1.31, 0);
    addMesh(g, new THREE.SphereGeometry(0.065, 12, 10), eyeM, 0, 1.43, 0);
    addMesh(g, new THREE.BoxGeometry(0.14, 0.38, 0.14), M.gold, -0.34, 0.56, 0);
    addMesh(g, new THREE.BoxGeometry(0.14, 0.38, 0.14), M.gold, 0.34, 0.56, 0);
    addMesh(g, new THREE.BoxGeometry(0.16, 0.28, 0.2), M.silver, -0.14, 0.14, 0);
    addMesh(g, new THREE.BoxGeometry(0.16, 0.28, 0.2), M.silver, 0.14, 0.14, 0);
    return g;
  }

  if (key === 'snowglobe') {
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 24, 20),
      new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, roughness: 0.06, metalness: 0.02, transparent: true, opacity: 0.36, transmission: 0.4 })
    );
    glass.position.set(0, 0.54, 0);
    g.add(glass);
    addMesh(g, new THREE.CylinderGeometry(0.32, 0.39, 0.22, 22), M.darkWood, 0, 0.11, 0);
    addMesh(g, new THREE.TorusGeometry(0.32, 0.028, 10, 22), M.gold, 0, 0.22, 0, Math.PI / 2, 0, 0);
    addMesh(g, new THREE.ConeGeometry(0.18, 0.38, 12), M.green, 0, 0.45, 0);
    addMesh(g, new THREE.OctahedronGeometry(0.07), M.gold, 0, 0.67, 0);
    addMesh(g, new THREE.SphereGeometry(0.11, 12, 10), M.cream, -0.15, 0.32, 0.1);
    return g;
  }

  if (key === 'star') {
    addMesh(g, new THREE.CylinderGeometry(0.24, 0.3, 0.18, 18), M.darkWood, 0, 0.09, 0);
    addMesh(g, new THREE.CylinderGeometry(0.07, 0.1, 0.42, 14), M.gold, 0, 0.36, 0);
    const starMat = pbr(0xffe15c, { roughness: 0.18, metalness: 0.85, emissive: 0x9c6d08, emissiveIntensity: 0.45 });
    addMesh(g, new THREE.OctahedronGeometry(0.34, 0), starMat, 0, 0.8, 0);
    addMesh(g, new THREE.OctahedronGeometry(0.25, 0), starMat, 0, 0.8, 0, Math.PI / 4, Math.PI / 4, 0);
    return g;
  }

  if (key === 'guitar') {
    const body = pbr(0xd42236, { roughness: 0.22, metalness: 0.22 });
    addMesh(g, new THREE.CylinderGeometry(0.26, 0.26, 0.12, 20), body, 0, 0.28, 0, Math.PI / 2, 0, 0);
    addMesh(g, new THREE.CylinderGeometry(0.19, 0.19, 0.12, 20), body, 0, 0.56, 0, Math.PI / 2, 0, 0);
    addMesh(g, new THREE.CylinderGeometry(0.08, 0.08, 0.14, 14), M.darkWood, 0, 0.36, 0.015, Math.PI / 2, 0, 0);
    addMesh(g, new THREE.BoxGeometry(0.1, 0.65, 0.075), M.wood, 0, 0.96, 0);
    addMesh(g, new THREE.BoxGeometry(0.17, 0.2, 0.085), M.gold, 0, 1.33, 0);
    return g;
  }

  if (key === 'cake') {
    addMesh(g, new THREE.CylinderGeometry(0.42, 0.42, 0.28, 24), M.cream, 0, 0.14, 0);
    addMesh(g, new THREE.CylinderGeometry(0.31, 0.31, 0.24, 24), pbr(0xff92ad, { roughness: 0.52 }), 0, 0.4, 0);
    addMesh(g, new THREE.CylinderGeometry(0.19, 0.19, 0.2, 24), M.cream, 0, 0.62, 0);
    addMesh(g, new THREE.SphereGeometry(0.075, 14, 10), M.red, 0, 0.78, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addMesh(g, new THREE.SphereGeometry(0.045, 10, 8), M.red, Math.cos(a) * 0.36, 0.29, Math.sin(a) * 0.36);
    }
    return g;
  }

  if (key === 'rocket') {
    addMesh(g, new THREE.CylinderGeometry(0.2, 0.24, 0.86, 20), M.cream, 0, 0.54, 0);
    addMesh(g, new THREE.ConeGeometry(0.2, 0.4, 20), M.red, 0, 1.16, 0);
    addMesh(g, new THREE.SphereGeometry(0.095, 14, 12), pbr(0x3ba4f0, { roughness: 0.15, metalness: 0.4 }), 0, 0.66, 0.17);
    addMesh(g, new THREE.TorusGeometry(0.1, 0.02, 8, 16), M.gold, 0, 0.66, 0.19);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addMesh(g, new THREE.BoxGeometry(0.06, 0.34, 0.24), M.red, Math.cos(a) * 0.24, 0.21, Math.sin(a) * 0.24, 0, -a, 0);
    }
    return g;
  }

  if (key === 'nutcracker') {
    addMesh(g, new THREE.CylinderGeometry(0.22, 0.26, 0.14, 16), M.gold, 0, 0.07, 0);
    addMesh(g, new THREE.CylinderGeometry(0.075, 0.085, 0.34, 12), M.cream, -0.09, 0.3, 0);
    addMesh(g, new THREE.CylinderGeometry(0.075, 0.085, 0.34, 12), M.cream, 0.09, 0.3, 0);
    addMesh(g, new THREE.CylinderGeometry(0.2, 0.22, 0.42, 16), M.red, 0, 0.66, 0);
    addMesh(g, new THREE.BoxGeometry(0.42, 0.06, 0.24), M.gold, 0, 0.84, 0);
    addMesh(g, new THREE.CylinderGeometry(0.16, 0.16, 0.28, 16), pbr(0xf7cba4, { roughness: 0.6 }), 0, 1.0, 0);
    addMesh(g, new THREE.CylinderGeometry(0.19, 0.17, 0.28, 16), pbr(0x1f2229, { roughness: 0.6 }), 0, 1.24, 0);
    addMesh(g, new THREE.SphereGeometry(0.045, 10, 8), M.gold, 0, 1.26, 0.18);
    addMesh(g, new THREE.SphereGeometry(0.028, 8, 8), pbr(0x1a1414), -0.06, 1.03, 0.15);
    addMesh(g, new THREE.SphereGeometry(0.028, 8, 8), pbr(0x1a1414), 0.06, 1.03, 0.15);
    return g;
  }

  if (key === 'lantern') {
    addMesh(g, new THREE.CylinderGeometry(0.26, 0.3, 0.12, 8), M.gold, 0, 0.06, 0);
    addMesh(g, new THREE.CylinderGeometry(0.2, 0.2, 0.48, 8), pbr(0xffeaa3, { roughness: 0.18, emissive: 0xffb733, emissiveIntensity: 0.85, transparent: true, opacity: 0.78 }), 0, 0.36, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addMesh(g, new THREE.CylinderGeometry(0.025, 0.025, 0.54, 8), M.gold, Math.cos(a) * 0.22, 0.36, Math.sin(a) * 0.22);
    }
    addMesh(g, new THREE.ConeGeometry(0.3, 0.24, 8), M.gold, 0, 0.72, 0);
    addMesh(g, new THREE.TorusGeometry(0.11, 0.024, 8, 16), M.gold, 0, 0.9, 0);
    return g;
  }

  if (key === 'musicbox') {
    addMesh(g, new THREE.BoxGeometry(0.76, 0.34, 0.56), M.darkWood, 0, 0.17, 0);
    addMesh(g, new THREE.BoxGeometry(0.78, 0.06, 0.58), M.gold, 0, 0.36, 0);
    addMesh(g, new THREE.BoxGeometry(0.76, 0.08, 0.56), M.red, 0, 0.46, -0.14, -0.45, 0, 0);
    addMesh(g, new THREE.CylinderGeometry(0.12, 0.14, 0.14, 16), M.gold, 0, 0.43, 0.02);
    addMesh(g, new THREE.OctahedronGeometry(0.09), pbr(0xfff08a, { emissive: 0xffb800, emissiveIntensity: 0.55 }), 0, 0.59, 0.02);
    return g;
  }

  // reindeer
  const coat = pbr(0x9e6739, { roughness: 0.8 });
  const antler = pbr(0xd6a656, { roughness: 0.48 });
  addMesh(g, new THREE.CapsuleGeometry(0.19, 0.38, 10, 12), coat, 0, 0.38, 0, Math.PI / 2, 0, 0);
  addMesh(g, new THREE.CylinderGeometry(0.07, 0.08, 0.3, 10), coat, -0.12, 0.16, 0.16);
  addMesh(g, new THREE.CylinderGeometry(0.07, 0.08, 0.3, 10), coat, 0.12, 0.16, 0.16);
  addMesh(g, new THREE.CylinderGeometry(0.07, 0.08, 0.3, 10), coat, -0.12, 0.16, -0.16);
  addMesh(g, new THREE.CylinderGeometry(0.07, 0.08, 0.3, 10), coat, 0.12, 0.16, -0.16);
  addMesh(g, new THREE.CylinderGeometry(0.1, 0.12, 0.28, 12), coat, 0, 0.58, 0.24, -0.35, 0, 0);
  addMesh(g, new THREE.SphereGeometry(0.17, 16, 14), coat, 0, 0.74, 0.31);
  addMesh(g, new THREE.SphereGeometry(0.055, 10, 8), M.red, 0, 0.72, 0.47);
  addMesh(g, new THREE.CylinderGeometry(0.022, 0.026, 0.26, 8), antler, -0.12, 0.96, 0.27, -0.15, 0, 0.42);
  addMesh(g, new THREE.CylinderGeometry(0.022, 0.026, 0.26, 8), antler, 0.12, 0.96, 0.27, -0.15, 0, -0.42);
  // Festive red scarf
  addMesh(g, new THREE.TorusGeometry(0.13, 0.042, 8, 18), M.red, 0, 0.53, 0.22, Math.PI / 2 - 0.3, 0, 0);
  return g;
}

export function detectShapeHint(bw, bh, bd, override = 'auto') {
  if (override && override !== 'auto') return override;
  const minH = Math.min(bw, bd);
  const maxH = Math.max(bw, bd);
  if (bh > maxH * 1.25 && maxH / Math.max(minH, 0.001) < 1.38) return 'cylinder';
  if (Math.max(bw, bh, bd) / Math.max(Math.min(bw, bh, bd), 0.001) < 1.22) return 'sphere';
  return 'box';
}

export function buildFittedWrapOverlay({ bw, bh, bd, paperIdx = 0, shapeHint = 'box', wrapMode = 'fitted', tagTitle = '', tagSub = '' }) {
  const overlay = new THREE.Group();
  const isFoil = wrapMode === 'ribboned';
  const safeIdx = Math.abs(paperIdx >= 0 ? paperIdx : 0) % wrapPaperMats.length;
  const paperMat = isFoil ? wrapPaperFoilMats[safeIdx] : wrapPaperMats[safeIdx];
  const s = Math.max(bw, bh, bd, 0.35);
  let bowY = bh / 2;

  if (shapeHint === 'sphere') {
    const r = Math.max(bw, bh, bd) * 0.55;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), paperMat);
    shell.castShadow = !isFoil;
    overlay.add(shell);
    const bandA = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.068, 10, 32), SHARED_MATS.ribbonGold);
    const bandB = bandA.clone(); bandB.rotation.y = Math.PI / 2;
    overlay.add(bandA, bandB);
    bowY = r;
  } else if (shapeHint === 'cylinder') {
    const r = Math.max(bw, bd) * 0.55;
    const h = bh * 1.05;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), paperMat);
    shell.castShadow = !isFoil;
    overlay.add(shell);
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.06, r * 1.06, h * 0.08, 24), paperMat);
    topCap.position.y = h / 2 + h * 0.02;
    overlay.add(topCap);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, r * 0.072, 8, 24), SHARED_MATS.ribbonGold);
    collar.rotation.x = Math.PI / 2; collar.position.y = h * 0.34;
    const ribA = new THREE.Mesh(new THREE.BoxGeometry(r * 2.08, h * 1.08, r * 0.14), SHARED_MATS.ribbonGold);
    const ribB = new THREE.Mesh(new THREE.BoxGeometry(r * 0.14, h * 1.08, r * 2.08), SHARED_MATS.ribbonGold);
    overlay.add(collar, ribA, ribB);
    bowY = h / 2 + h * 0.06;
  } else {
    const pad = isFoil ? 1.05 : 1.09;
    const fw = bw * pad, fh = bh * pad, fd = bd * pad;
    const shell = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fd), paperMat);
    shell.castShadow = !isFoil;
    overlay.add(shell);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(fw * 1.06, Math.max(0.05, fh * 0.13), fd * 1.06), paperMat);
    lid.position.y = fh / 2 + Math.max(0.015, fh * 0.02);
    lid.name = 'wrap_lid';
    overlay.add(lid);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(fw * 1.03, fh * 1.06, Math.max(0.06, fd * 0.14)), SHARED_MATS.ribbonGold);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.06, fw * 0.14), fh * 1.06, fd * 1.03), SHARED_MATS.ribbonGold);
    overlay.add(b1, b2);
    bowY = fh / 2 + Math.max(0.05, fh * 0.09);
  }

  const bowR = Math.max(0.08, s * 0.15);
  const bow1 = new THREE.Mesh(new THREE.TorusGeometry(bowR, bowR * 0.28, 10, 18, 1.18 * Math.PI), SHARED_MATS.ribbonGold);
  bow1.position.set(-bowR * 0.65, bowY + bowR * 0.52, 0);
  bow1.rotation.z = 0.5;
  const bow2 = bow1.clone();
  bow2.position.x = bowR * 0.65;
  bow2.rotation.z = 2.6;
  overlay.add(bow1, bow2);

  // Cream gift tag with wax seal
  const tag = new THREE.Group();
  tag.position.set(bw * 0.26, bowY + 0.035, bd * 0.22);
  tag.rotation.y = 0.32;
  const cardMat = tagTitle
    ? pbr(0xffffff, { map: makeNameTagTexture(tagTitle, tagSub), roughness: 0.7 })
    : SHARED_MATS.tagCream;
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.28 * s, 0.022 * s, 0.14 * s), cardMat);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.04 * s, 0.03 * s, 12), SHARED_MATS.sealRed);
  seal.position.set(-0.09 * s, 0.015 * s, 0);
  tag.add(card, seal);
  overlay.add(tag);

  return overlay;
}

const sharedGltfLoader = new GLTFLoader();

// Build & normalize any gift definition (DB gift row or snapshot) into a cleancentered THREE.Group
export async function loadNormalizedGiftModel(def) {
  let inner = null;
  if ((def.modelType === 'glb' || def.modelType === 'gltf') && def.modelUrl) {
    try {
      const gltf = await sharedGltfLoader.loadAsync(def.modelUrl);
      inner = gltf.scene;
    } catch (err) {
      console.warn('[Model] Failed to load GLTF model, using fallback preset:', def.modelUrl, err);
      inner = buildPresetModel('classic_box');
    }
  } else if (def.modelType === 'box') {
    inner = buildPresetModel('classic_box');
  } else {
    inner = buildPresetModel(def.modelPreset || 'teddy');
  }

  const targetScale = Number(def.scale) || 1.0;
  const rawBox = new THREE.Box3().setFromObject(inner);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);
  const maxRaw = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.01);
  const normFactor = (0.94 * targetScale) / maxRaw;
  inner.scale.multiplyScalar(normFactor);
  inner.position.sub(rawCenter.multiplyScalar(normFactor));

  const normBox = new THREE.Box3().setFromObject(inner);
  const normSize = new THREE.Vector3();
  const normCenter = new THREE.Vector3();
  normBox.getSize(normSize);
  normBox.getCenter(normCenter);
  inner.position.sub(normCenter);

  inner.traverse(c => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  const shapeHint = detectShapeHint(normSize.x, normSize.y, normSize.z, def.shapeHint || 'auto');
  return {
    modelRoot: inner,
    size: { x: normSize.x, y: normSize.y, z: normSize.z },
    shapeHint
  };
}
