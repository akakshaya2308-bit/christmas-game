import * as THREE from 'three';

function finalizeTex(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

export function makeWoodFloorTexture(variant = 'warm_oak', repeat = 6) {
  const palettes = {
    warm_oak: ['#8c5b3b', '#76492e', '#825335', '#6e4329'],
    dark_walnut: ['#4e3324', '#3f281b', '#573928', '#382217'],
    frosted_pine: ['#98a6aa', '#84949a', '#a4b2b6', '#79888e'],
    festive_checker: ['#b22a34', '#f4ebd8', '#1d6e4a', '#f4ebd8']
  };
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const pal = palettes[variant] || palettes.warm_oak;

  if (variant === 'festive_checker') {
    const s = 64;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? pal[0] : pal[1];
        if ((x + y) % 4 === 2) ctx.fillStyle = pal[2];
        ctx.fillRect(x * s, y * s, s, s);
        ctx.strokeStyle = 'rgba(25,18,14,0.16)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x * s + 1, y * s + 1, s - 2, s - 2);
      }
    }
    return finalizeTex(c, repeat, repeat);
  }

  ctx.fillStyle = pal[1];
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    ctx.fillStyle = pal[row % pal.length];
    ctx.fillRect(0, row * plankH + 2, 512, plankH - 4);
    ctx.fillStyle = 'rgba(255,235,200,0.12)';
    ctx.fillRect(0, row * plankH + 4, 512, 8);
    ctx.strokeStyle = 'rgba(32,16,8,0.16)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      const gy = row * plankH + 18 + g * 14;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(160, gy + ((row + g) % 2 ? 6 : -5), 340, gy - ((row + g) % 2 ? 4 : -6), 512, gy);
      ctx.stroke();
    }
    const kx = (row * 137 + 90) % 420 + 46, ky = row * plankH + 34;
    ctx.fillStyle = 'rgba(40,20,12,0.22)';
    ctx.beginPath(); ctx.ellipse(kx, ky, 14, 6.5, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(22,12,8,0.45)';
    ctx.fillRect(0, (row + 1) * plankH - 3, 512, 3);
    const offset = (row % 2) * 128 + (row * 37) % 80;
    for (let x = offset; x < 512; x += 256) {
      ctx.fillRect(x, row * plankH, 4, plankH);
      ctx.fillStyle = 'rgba(28,18,12,0.5)';
      ctx.beginPath(); ctx.arc(x - 10, row * plankH + 14, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 12, row * plankH + 48, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(22,12,8,0.45)';
    }
  }
  return finalizeTex(c, repeat, repeat);
}

export function makeWoodBumpTexture(repeat = 6) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a0a0a0'; ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    ctx.fillStyle = '#303030';
    ctx.fillRect(0, row * 32, 256, 2);
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, row * 32 + 3, 256, 5);
    const off = (row % 2) * 64 + (row * 19) % 40;
    ctx.fillStyle = '#2c2c2c';
    ctx.fillRect(off, row * 32, 3, 32);
    ctx.fillRect((off + 128) % 256, row * 32, 3, 32);
  }
  return finalizeTex(c, repeat, repeat);
}

export function makeWallTexture(baseHex = '#255e5a', wainscotHex = '#633c25', repeatX = 4) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(255,244,208,0.065)';
  for (let y = 0; y < 192; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 4); ctx.lineTo(x + 28, y + 16);
      ctx.lineTo(x + 16, y + 28); ctx.lineTo(x + 4, y + 16);
      ctx.closePath(); ctx.fill();
    }
  }
  for (let x = 0; x < 256; x += 64) {
    ctx.fillStyle = x % 128 === 0 ? 'rgba(255,245,220,0.045)' : 'rgba(10,24,28,0.08)';
    ctx.fillRect(x, 0, 64, 256);
    ctx.fillStyle = 'rgba(12,24,28,0.22)';
    ctx.fillRect(x, 0, 3, 256);
  }
  ctx.fillStyle = wainscotHex; ctx.fillRect(0, 196, 256, 60);
  for (let x = 0; x < 256; x += 32) {
    ctx.strokeStyle = 'rgba(20,10,6,0.34)'; ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, 204, 24, 44);
  }
  ctx.fillStyle = '#e7b84c'; ctx.fillRect(0, 190, 256, 8);
  ctx.fillStyle = '#fff0b3'; ctx.fillRect(0, 191, 256, 2);
  return finalizeTex(c, repeatX, 1);
}

export function makeCandyCaneTexture(repeatY = 3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff8ee'; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#d92232';
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i + 28, 0);
    ctx.lineTo(i - 228, 256); ctx.lineTo(i - 256, 256);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd66b';
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i + 30, 0); ctx.lineTo(i + 35, 0);
    ctx.lineTo(i - 221, 256); ctx.lineTo(i - 226, 256);
    ctx.closePath(); ctx.fill();
  }
  return finalizeTex(c, 1, repeatY);
}

export function makeBeltTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#25333a'; ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#3b4f59';
  for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 12, 128);
  ctx.strokeStyle = '#ffd45e'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let x = 32; x < 256; x += 128) {
    ctx.beginPath(); ctx.moveTo(x - 16, 26); ctx.lineTo(x + 22, 64); ctx.lineTo(x - 16, 102); ctx.stroke();
  }
  return finalizeTex(c, 6, 1);
}

export function makeBrickTexture(style = 'brick') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (style === 'gold_marble') {
    ctx.fillStyle = '#efe7d8'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(205,164,74,0.42)'; ctx.lineWidth = 4;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * 256, 0);
      ctx.bezierCurveTo(Math.random() * 256, 85, Math.random() * 256, 170, Math.random() * 256, 256);
      ctx.stroke();
    }
    return finalizeTex(c, 1, 1);
  }
  const stone = style === 'stone';
  ctx.fillStyle = stone ? '#4d5459' : '#472a20';
  ctx.fillRect(0, 0, 256, 256);
  const shades = stone
    ? ['#7a8288', '#6a7278', '#8c949a', '#5f676d']
    : ['#9e3e2d', '#8c3526', '#a84734', '#7d2f22'];
  const bh = 32, bw = 64;
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 32;
    for (let x = -32; x < 288; x += bw) {
      ctx.fillStyle = shades[(row * 3 + Math.abs(x)) % 4];
      ctx.fillRect(x + off + 2, row * bh + 2, bw - 4, bh - 4);
      ctx.fillStyle = 'rgba(255,235,215,0.12)';
      ctx.fillRect(x + off + 4, row * bh + 4, bw - 8, 5);
    }
  }
  return finalizeTex(c, 2, 2);
}

export function makeWindowVistaTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#091834'); sky.addColorStop(0.55, '#194678'); sky.addColorStop(1, '#79bce4');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(98, 245, 200, 0.25)';
  ctx.beginPath(); ctx.moveTo(0, 100); ctx.bezierCurveTo(80, 40, 175, 120, 256, 55); ctx.lineTo(256, 95); ctx.bezierCurveTo(175, 155, 80, 80, 0, 132); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3b8'; ctx.beginPath(); ctx.arc(192, 58, 28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#153a66'; ctx.beginPath(); ctx.arc(204, 52, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 30; i++) {
    ctx.beginPath(); ctx.arc((i * 73) % 244 + 6, (i * 41) % 130 + 8, i % 3 === 0 ? 2.5 : 1.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#e7f5ff';
  ctx.beginPath(); ctx.moveTo(0, 200); ctx.quadraticCurveTo(64, 158, 136, 196); ctx.quadraticCurveTo(205, 166, 256, 194); ctx.lineTo(256, 256); ctx.lineTo(0, 256); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#164d44';
  for (const [tx, th] of [[38, 56], [72, 42], [176, 52], [218, 46]]) {
    ctx.beginPath(); ctx.moveTo(tx, 196 - th); ctx.lineTo(tx - 18, 198); ctx.lineTo(tx + 18, 198); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#dff2ff';
    ctx.beginPath(); ctx.moveTo(tx, 196 - th); ctx.lineTo(tx - 9, 196 - th + 20); ctx.lineTo(tx + 9, 196 - th + 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#164d44';
  }
  return finalizeTex(c, 1, 1);
}

export function makeRugTexture(mainHex = '#8f1b28', ringHex = '#1f7a4d') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = mainHex; ctx.fillRect(0, 0, 512, 512);
  ctx.translate(256, 256);
  ctx.strokeStyle = '#f2c355'; ctx.lineWidth = 18;
  ctx.beginPath(); ctx.arc(0, 0, 232, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = ringHex; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.arc(0, 0, 200, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd978'; ctx.lineWidth = 5;
  ctx.setLineDash([16, 12]);
  ctx.beginPath(); ctx.arc(0, 0, 170, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,214,108,0.38)';
  for (let i = 0; i < 8; i++) {
    ctx.save(); ctx.rotate((i * Math.PI) / 4);
    ctx.beginPath(); ctx.moveTo(0, -145); ctx.lineTo(18, -42); ctx.lineTo(0, -15); ctx.lineTo(-18, -42); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeWrapTexture(bg, accent, style = 0) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = accent;
  if (style % 3 === 0) {
    for (let i = -256; i < 512; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i + 18, 0);
      ctx.lineTo(i - 238, 256); ctx.lineTo(i - 256, 256);
      ctx.closePath(); ctx.fill();
    }
  } else if (style % 3 === 1) {
    for (let y = 24; y < 256; y += 64) {
      for (let x = 24; x < 256; x += 64) {
        const ox = ((y / 64) % 2) * 32;
        ctx.beginPath(); ctx.arc((x + ox) % 256, y, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect((x + ox + 28) % 256 - 2, y - 9, 4, 18);
        ctx.fillRect((x + ox + 28) % 256 - 9, y - 2, 18, 4);
      }
    }
  } else {
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x + 32, y + 10); ctx.lineTo(x + 54, y + 32);
        ctx.lineTo(x + 32, y + 54); ctx.lineTo(x + 10, y + 32);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  return finalizeTex(c, 1, 1);
}

export function makeSnowTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7f2fa'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(182,212,235,0.35)';
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(c, 8, 8);
}

export function makeNameTagTexture(title, subtitle = '') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff6df'; ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#c79739'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 492, 172);
  ctx.strokeStyle = '#d12636'; ctx.lineWidth = 4; ctx.strokeRect(22, 22, 468, 148);
  ctx.fillStyle = '#7e1a24'; ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(String(title).slice(0, 22), 256, 86);
  if (subtitle) {
    ctx.fillStyle = '#254d42'; ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText(String(subtitle).slice(0, 30), 256, 134);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeSignTexture(text, sub = '', bg = '#12302d', border = '#f2c155') {
  const c = document.createElement('canvas'); c.width = 640; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 640, 160);
  ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(6, 6, 628, 148);
  ctx.fillStyle = '#ffe9b2'; ctx.font = 'bold 42px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(text, 320, sub ? 78 : 96);
  if (sub) {
    ctx.fillStyle = '#b9dfd1'; ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText(sub, 320, 122);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
