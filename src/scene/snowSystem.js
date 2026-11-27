import * as THREE from 'three';
import { createGpuExteriorSnowMaterial, createGpuInteriorSnowMaterial } from '../shaders.js';
import { GLOBE_CENTER_Y, GLOBE_RADIUS, SNOW_GROUND_Y } from './buildGlobe.js';

const SNOW_LEVELS = [
  { key: 'light', label: '轻雪', insideRatio: 0.55, outsideRatio: 0.45, speedMul: 0.85 },
  { key: 'medium', label: '中雪', insideRatio: 0.80, outsideRatio: 0.75, speedMul: 1.12 },
  { key: 'blizzard', label: '暴雪', insideRatio: 1.0, outsideRatio: 1.0, speedMul: 1.48 },
];

/**
 * 100% GPU-simulated snow particle system (5,200 total particles).
 * Zero per-frame CPU vertex buffer updates: only uTime is sent every frame,
 * with event-stamped shake burst uniforms for interactive swirling.
 */
export function createSnowSystem(globeRoot, scene) {
  const MAX_IN = 3600;
  const MAX_OUT = 1600;
  const safeRadius = GLOBE_RADIUS - 0.13;

  // --- Interior Snow + Subtle Golden Stardust ---
  const inPositions = new Float32Array(MAX_IN * 3);
  const inSeeds = new Float32Array(MAX_IN * 3);
  const inSizes = new Float32Array(MAX_IN);
  const inColors = new Float32Array(MAX_IN * 3);
  const inAlphas = new Float32Array(MAX_IN);

  for (let i = 0; i < MAX_IN; i++) {
    // Rejection sample uniformly inside sphere above snow ground
    let px = 0;
    let py = GLOBE_CENTER_Y + 0.6;
    let pz = 0;
    for (let tries = 0; tries < 24; tries++) {
      const u = Math.random() * 2 - 1;
      const theta = Math.random() * Math.PI * 2;
      const r = Math.cbrt(Math.random()) * safeRadius;
      const s = Math.sqrt(1 - u * u);
      const x = r * s * Math.cos(theta);
      const y = GLOBE_CENTER_Y + r * u;
      const z = r * s * Math.sin(theta);
      if (y > SNOW_GROUND_Y + 0.06) {
        px = x;
        py = y;
        pz = z;
        break;
      }
    }

    inPositions[i * 3] = px;
    inPositions[i * 3 + 1] = py;
    inPositions[i * 3 + 2] = pz;

    inSeeds[i * 3] = Math.random() * Math.PI * 2;
    inSeeds[i * 3 + 1] = 0.22 + Math.random() * 0.36;
    inSeeds[i * 3 + 2] = Math.random() * Math.PI * 2;

    const isStardust = i % 11 === 0;
    inSizes[i] = isStardust ? 0.17 + Math.random() * 0.14 : 0.13 + Math.random() * 0.18;
    if (isStardust) {
      inColors[i * 3] = 1.0;
      inColors[i * 3 + 1] = 0.88;
      inColors[i * 3 + 2] = 0.60;
    } else {
      inColors[i * 3] = 0.90 + Math.random() * 0.10;
      inColors[i * 3 + 1] = 0.95 + Math.random() * 0.05;
      inColors[i * 3 + 2] = 1.0;
    }
    inAlphas[i] = 0.55 + Math.random() * 0.40;
  }

  const inGeo = new THREE.BufferGeometry();
  inGeo.setAttribute('position', new THREE.BufferAttribute(inPositions, 3));
  inGeo.setAttribute('aSeed', new THREE.BufferAttribute(inSeeds, 3));
  inGeo.setAttribute('aSize', new THREE.BufferAttribute(inSizes, 1));
  inGeo.setAttribute('aColor', new THREE.BufferAttribute(inColors, 3));
  inGeo.setAttribute('aAlpha', new THREE.BufferAttribute(inAlphas, 1));

  const inMat = createGpuInteriorSnowMaterial({
    centerY: GLOBE_CENTER_Y,
    safeRadius,
    groundY: SNOW_GROUND_Y,
  });
  const inPoints = new THREE.Points(inGeo, inMat);
  inPoints.frustumCulled = false;
  inPoints.renderOrder = 6;
  globeRoot.add(inPoints);

  // --- Exterior Atmospheric Snowfall ---
  const outPositions = new Float32Array(MAX_OUT * 3);
  const outSeeds = new Float32Array(MAX_OUT * 3);
  const outSizes = new Float32Array(MAX_OUT);
  const outColors = new Float32Array(MAX_OUT * 3);
  const outAlphas = new Float32Array(MAX_OUT);

  for (let i = 0; i < MAX_OUT; i++) {
    outPositions[i * 3] = (Math.random() - 0.5) * 28;
    outPositions[i * 3 + 1] = -3.8 + Math.random() * 13.5;
    outPositions[i * 3 + 2] = (Math.random() - 0.5) * 24 - 2.0;

    outSeeds[i * 3] = Math.random() * Math.PI * 2;
    outSeeds[i * 3 + 1] = 0.42 + Math.random() * 0.68;
    outSeeds[i * 3 + 2] = Math.random() * Math.PI * 2;

    outSizes[i] = 0.16 + Math.random() * 0.28;
    outColors[i * 3] = 0.86;
    outColors[i * 3 + 1] = 0.93;
    outColors[i * 3 + 2] = 1.0;
    outAlphas[i] = 0.28 + Math.random() * 0.45;
  }

  const outGeo = new THREE.BufferGeometry();
  outGeo.setAttribute('position', new THREE.BufferAttribute(outPositions, 3));
  outGeo.setAttribute('aSeed', new THREE.BufferAttribute(outSeeds, 3));
  outGeo.setAttribute('aSize', new THREE.BufferAttribute(outSizes, 1));
  outGeo.setAttribute('aColor', new THREE.BufferAttribute(outColors, 3));
  outGeo.setAttribute('aAlpha', new THREE.BufferAttribute(outAlphas, 1));

  const outMat = createGpuExteriorSnowMaterial();
  const outPoints = new THREE.Points(outGeo, outMat);
  outPoints.frustumCulled = false;
  scene.add(outPoints);

  let levelIdx = 0;
  let lastElapsed = 0;

  function applyLevel() {
    const lvl = SNOW_LEVELS[levelIdx];
    inGeo.setDrawRange(0, Math.floor(MAX_IN * lvl.insideRatio));
    outGeo.setDrawRange(0, Math.floor(MAX_OUT * lvl.outsideRatio));
    inMat.uniforms.uSpeedMul.value = lvl.speedMul;
    outMat.uniforms.uSpeedMul.value = lvl.speedMul;
    return lvl;
  }
  applyLevel();

  return {
    getCurrentLevel() {
      return SNOW_LEVELS[levelIdx];
    },
    cycleLevel() {
      levelIdx = (levelIdx + 1) % SNOW_LEVELS.length;
      return applyLevel();
    },
    setLevel(key) {
      const idx = SNOW_LEVELS.findIndex((l) => l.key === key);
      if (idx >= 0) {
        levelIdx = idx;
      }
      return applyLevel();
    },
    triggerShake(strength = 1.0) {
      const age = Math.max(0, lastElapsed - inMat.uniforms.uShakeTime.value);
      const residual = inMat.uniforms.uShakeStrength.value * Math.exp(-age * 1.05);
      inMat.uniforms.uShakeTime.value = lastElapsed;
      inMat.uniforms.uShakeStrength.value = Math.min(2.2, residual + strength * 1.15);
    },
    onResize() {
      const pr = Math.min(window.devicePixelRatio, 2);
      inMat.uniforms.uPixelRatio.value = pr;
      outMat.uniforms.uPixelRatio.value = pr;
    },
    update(_dt, elapsed) {
      lastElapsed = elapsed;
      inMat.uniforms.uTime.value = elapsed;
      outMat.uniforms.uTime.value = elapsed;
    },
  };
}
