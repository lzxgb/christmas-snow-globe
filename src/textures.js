import * as THREE from 'three';

/**
 * Soft glowing snowflake sprite texture for GPU particle shaders.
 */
export function createSnowflakeTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(235, 246, 255, 0.88)');
  grad.addColorStop(0.62, 'rgba(195, 225, 255, 0.28)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle 6-branch crystalline glint inside sprite
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size * 0.36);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft circular smoke/steam puff texture.
 */
export function createSmokeTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, 4, cx, cx, cx);
  grad.addColorStop(0, 'rgba(255, 250, 244, 0.72)');
  grad.addColorStop(0.45, 'rgba(230, 238, 255, 0.28)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural rich dark walnut / mahogany wood texture for the luxury base.
 */
export function createWalnutTextures() {
  const w = 512;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d');

  ctx.fillStyle = '#24130b';
  ctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#484848';
  rctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y++) {
    const wave = Math.sin(y * 0.04) * 18 + Math.sin(y * 0.13) * 6;
    const tone = Math.sin((y + wave) * 0.09) * 0.5 + 0.5;
    const r = Math.floor(28 + tone * 34);
    const g = Math.floor(14 + tone * 17);
    const b = Math.floor(8 + tone * 10);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, w, 1);

    const rv = Math.floor(42 + (1 - tone) * 44);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(0, y, w, 1);
  }

  // Fine grain streaks
  for (let i = 0; i < 420; i++) {
    const y = Math.random() * h;
    const len = 60 + Math.random() * 220;
    const x = Math.random() * w;
    ctx.strokeStyle = `rgba(12, 5, 2, ${0.08 + Math.random() * 0.14})`;
    ctx.lineWidth = 1 + Math.random() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + len * 0.3, y + (Math.random() - 0.5) * 4, x + len * 0.7, y + (Math.random() - 0.5) * 4, x + len, y);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap };
}

/**
 * Procedural sparkle bump/normal-like texture for crystalline snow ground.
 */
export function createSnowSparkleNormalMap() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgb(128, 128, 255)';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const nx = Math.floor(96 + Math.random() * 64);
    const ny = Math.floor(96 + Math.random() * 64);
    const r = Math.random() > 0.92 ? 2.1 : 1.0;
    ctx.fillStyle = `rgb(${nx},${ny},248)`;
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

/**
 * Engraved brushed-brass nameplate texture (live editable!).
 */
export function drawPlaqueCanvas(canvas, title = 'MERRY CHRISTMAS', subtitle = 'WINTER REVERIE · 2026') {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');

  // Brushed gold gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#9c732e');
  grad.addColorStop(0.25, '#e8c474');
  grad.addColorStop(0.5, '#f9e3a8');
  grad.addColorStop(0.75, '#cfa04d');
  grad.addColorStop(1, '#8c6222');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine horizontal brushed metal grain
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.055})`;
    ctx.fillRect(0, y, w, 1);
  }

  // Engraved inner frame border
  ctx.strokeStyle = 'rgba(54, 34, 8, 0.72)';
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  ctx.strokeStyle = 'rgba(255, 245, 210, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Corner brass rivets
  const rivets = [
    [42, 42],
    [w - 42, 42],
    [42, h - 42],
    [w - 42, h - 42],
  ];
  for (const [rx, ry] of rivets) {
    ctx.beginPath();
    ctx.arc(rx, ry, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#5c3c12';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rx - 1.5, ry - 1.5, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#f5d98f';
    ctx.fill();
  }

  // Engraved text with highlight bevel
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const safeTitle = (title || 'MERRY CHRISTMAS').trim();
  const fontSize = safeTitle.length > 18 ? 44 : 56;
  ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, "PingFang SC", serif`;
  ctx.fillStyle = 'rgba(255, 246, 214, 0.55)';
  ctx.fillText(safeTitle, w / 2, h * 0.43 + 2);
  ctx.fillStyle = '#382208';
  ctx.fillText(safeTitle, w / 2, h * 0.43);

  const safeSub = (subtitle || 'WINTER REVERIE').trim();
  ctx.font = `500 24px "PingFang SC", "Segoe UI", sans-serif`;
  ctx.fillStyle = 'rgba(255, 246, 214, 0.42)';
  ctx.fillText(safeSub, w / 2, h * 0.71 + 1.5);
  ctx.fillStyle = '#4a2e0d';
  ctx.fillText(safeSub, w / 2, h * 0.71);
}

/**
 * Procedural stone wall texture for the miniature cottage.
 */
export function createCottageStoneTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#75685f';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 5 + (r % 2);
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 128 + Math.floor((Math.random() - 0.5) * 42);
      const warm = Math.floor(shade * 1.06);
      const cool = Math.floor(shade * 0.92);
      ctx.fillStyle = `rgb(${warm}, ${shade}, ${cool})`;
      ctx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
