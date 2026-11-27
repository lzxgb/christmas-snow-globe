import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { createAuroraSkyMaterial } from './shaders.js';
import { buildGlobeAssembly } from './scene/buildGlobe.js';
import { buildMiniatureWorld } from './scene/buildWorld.js';
import { createSnowSystem } from './scene/snowSystem.js';
import { createMusicBox } from './audio/musicBox.js';

// --- Lighting & Sky Themes ---
const THEMES = {
  aurora: {
    skyTop: new THREE.Color('#04091c'),
    skyHorizon: new THREE.Color('#0e254b'),
    auroraA: new THREE.Color('#2ef2b8'),
    auroraB: new THREE.Color('#5a8cff'),
    auroraIntensity: 1.0,
    fog: new THREE.Color('#09162e'),
    keyColor: new THREE.Color('#b6dcff'),
    keyIntensity: 1.65,
    rimColor: new THREE.Color('#5eead4'),
    rimIntensity: 1.15,
  },
  golden: {
    skyTop: new THREE.Color('#130b1c'),
    skyHorizon: new THREE.Color('#3a1c28'),
    auroraA: new THREE.Color('#ffaf5f'),
    auroraB: new THREE.Color('#ff6b6b'),
    auroraIntensity: 0.68,
    fog: new THREE.Color('#1a0e1b'),
    keyColor: new THREE.Color('#ffd394'),
    keyIntensity: 1.85,
    rimColor: new THREE.Color('#ff9d5c'),
    rimIntensity: 1.1,
  },
  rose: {
    skyTop: new THREE.Color('#140d28'),
    skyHorizon: new THREE.Color('#3b1f4e'),
    auroraA: new THREE.Color('#f472b6'),
    auroraB: new THREE.Color('#818cf8'),
    auroraIntensity: 0.9,
    fog: new THREE.Color('#1c1130'),
    keyColor: new THREE.Color('#f9d8ff'),
    keyIntensity: 1.65,
    rimColor: new THREE.Color('#f472b6'),
    rimIntensity: 1.2,
  },
};

// --- Camera Presets ---
const CAMERA_PRESETS = {
  overview: { pos: new THREE.Vector3(0.0, 1.05, 8.2), target: new THREE.Vector3(0.0, -0.18, 0.0) },
  cottage: { pos: new THREE.Vector3(-2.15, 0.28, 3.65), target: new THREE.Vector3(-0.62, -0.45, -0.22) },
  star: { pos: new THREE.Vector3(1.55, 2.35, 3.35), target: new THREE.Vector3(0.18, 1.05, -0.05) },
  train: { pos: new THREE.Vector3(0.0, 1.85, 4.35), target: new THREE.Vector3(0.0, -0.68, 0.0) },
};

// --- Renderer, Scene & Camera ---
const stageFrame = document.getElementById('stage-frame');
const canvas = document.getElementById('webgl-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(stageFrame.clientWidth, stageFrame.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(THEMES.aurora.fog, 0.032);

// HDR-like procedural environment for crystal glass & brass reflections
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
roomEnv.dispose();
pmremGenerator.dispose();
scene.environmentIntensity = 0.48;

const camera = new THREE.PerspectiveCamera(42, stageFrame.clientWidth / stageFrame.clientHeight, 0.1, 120);
camera.position.set(0, 2.8, 14.5);

// --- Post-Processing (UnrealBloom + OutputPass) ---
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(stageFrame.clientWidth, stageFrame.clientHeight),
  0.24, // soft bloom strength
  0.65, // radius
  0.85  // threshold≈0.85 so only fairy lights & star glow cleanly
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// --- Orbit Controls ---
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 3.2;
controls.maxDistance = 13.5;
controls.minPolarAngle = 0.25;
controls.maxPolarAngle = Math.PI * 0.56;
controls.target.set(0, -0.18, 0);

// --- Sky Dome & Reflective Dark-Ice Stage ---
const skyMat = createAuroraSkyMaterial();
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(55, 48, 32), skyMat);
scene.add(skyDome);

const stageMat = new THREE.MeshStandardMaterial({
  color: 0x0b1326,
  roughness: 0.22,
  metalness: 0.35,
});
const stageMesh = new THREE.Mesh(new THREE.CircleGeometry(14, 64), stageMat);
stageMesh.rotation.x = -Math.PI / 2;
stageMesh.position.y = -2.29;
stageMesh.receiveShadow = true;
scene.add(stageMesh);

// --- Lighting ---
const hemiLight = new THREE.HemisphereLight(0x9cc5ff, 0x1e1626, 0.85);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(THEMES.aurora.keyColor, THEMES.aurora.keyIntensity);
keyLight.position.set(5.5, 8.2, 6.4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(THEMES.aurora.rimColor, THEMES.aurora.rimIntensity);
rimLight.position.set(-6.0, 4.2, -5.0);
scene.add(rimLight);

// --- Build Globe & Miniature World ---
const globeAssembly = buildGlobeAssembly();
const miniatureWorld = buildMiniatureWorld();
globeAssembly.globeRoot.add(miniatureWorld.world);
scene.add(globeAssembly.globeRoot);

const snowSystem = createSnowSystem(globeAssembly.globeRoot, scene);
const musicBox = createMusicBox();

const urlParams = new URLSearchParams(window.location.search);
let currentTheme = THEMES.aurora;
let currentThemeKey = 'aurora';
let currentMelodyIdx = 0;
let isIntroActive = true;
let autoOrbit = true;
let orbitPhase = 0;
const ORBIT_LOOP_DURATION = 32.0; // Seamless 360° loop duration in seconds
let isVerticalMode = urlParams.get('vertical') === '1';
const isCaptureMode = urlParams.get('capture') === '1';
let manualBeatOverride = null;

let cameraLerpAlpha = 0;
let desiredCamPos = CAMERA_PRESETS.overview.pos.clone();
let desiredCamTarget = CAMERA_PRESETS.overview.target.clone();
let isCameraTransitioning = false;

// Damped spring shake physics for the globe
let shakeVelX = 0;
let shakeVelZ = 0;
let shakeAngleX = 0;
let shakeAngleZ = 0;

// Raycaster for clicking / dragging the glass sphere directly
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };
let prevPointerPos = { x: 0, y: 0 };
let isPointerDownOnGlobe = false;
let lastDragShakeTime = 0;

function isVerticalFraming() {
  return isVerticalMode || stageFrame.clientWidth / Math.max(1, stageFrame.clientHeight) < 0.85;
}

function updatePointerNDC(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 2300);
}

function triggerGlobeShake(intensity = 1.0, dirX = 0, dirZ = 0) {
  const impulseX = dirX !== 0 ? dirX : (Math.random() - 0.5) * 1.35 * intensity;
  const impulseZ = dirZ !== 0 ? dirZ : (Math.random() > 0.5 ? 1 : -1) * (1.05 + Math.random() * 0.55) * intensity;
  shakeVelX = THREE.MathUtils.clamp(shakeVelX + impulseX, -2.8, 2.8);
  shakeVelZ = THREE.MathUtils.clamp(shakeVelZ + impulseZ, -2.8, 2.8);
  snowSystem.triggerShake(intensity);
  if (intensity >= 0.45) {
    musicBox.playShakeChime();
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (isIntroActive) return;
  updatePointerNDC(e.clientX, e.clientY);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(globeAssembly.glassMesh, false);
  isPointerDownOnGlobe = hits.length > 0;
  pointerDownPos = { x: e.clientX, y: e.clientY };
  prevPointerPos = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointermove', (e) => {
  if (isIntroActive || !isPointerDownOnGlobe) return;
  const dx = e.clientX - prevPointerPos.x;
  const dy = e.clientY - prevPointerPos.y;
  prevPointerPos = { x: e.clientX, y: e.clientY };
  const speed = Math.hypot(dx, dy);
  const now = performance.now();
  if (speed > 6 && now - lastDragShakeTime > 55) {
    lastDragShakeTime = now;
    const strength = THREE.MathUtils.clamp(speed / 38, 0.18, 0.85);
    triggerGlobeShake(strength, dy * 0.025, -dx * 0.032);
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (isIntroActive || !isPointerDownOnGlobe) return;
  const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  isPointerDownOnGlobe = false;
  if (moved < 7) {
    // Direct click/tap on the crystal dome gives a crisp shake impulse
    triggerGlobeShake(1.05);
  }
});

function enterSnowNight() {
  isIntroActive = false;
  document.getElementById('intro-overlay').classList.add('fade-out');
  document.getElementById('hud').classList.remove('hud-hidden');
  const vertical = isVerticalFraming();
  desiredCamPos.set(0, vertical ? 1.35 : 1.05, vertical ? 12.6 : 8.1);
  desiredCamTarget.set(0, vertical ? -0.25 : -0.15, 0);
  orbitPhase = 0;
  setAutoOrbit(true);
  isCameraTransitioning = true;
  cameraLerpAlpha = 0;
  snowSystem.triggerShake(0.65);

  if (hasGiftParams && !isCaptureMode && !musicBox.isPlaying()) {
    musicBox.start();
    musicBtn.classList.add('active');
    musicLabel.textContent = '八音盒 · 开';
  }
}

function replayIntro() {
  isIntroActive = true;
  document.getElementById('hud').classList.add('hud-hidden');
  document.getElementById('intro-overlay').classList.remove('fade-out');
  desiredCamPos.set(0, 2.8, 14.5);
  desiredCamTarget.set(0, -0.18, 0);
  isCameraTransitioning = true;
  cameraLerpAlpha = 0;
}

// --- UI Bindings ---
document.getElementById('enter-btn').addEventListener('click', enterSnowNight);
document.getElementById('replay-btn').addEventListener('click', replayIntro);
document.getElementById('shake-btn').addEventListener('click', () => triggerGlobeShake(1.15));

const snowLabel = document.getElementById('snow-label');
document.getElementById('snow-btn').addEventListener('click', () => {
  const lvl = snowSystem.cycleLevel();
  snowLabel.textContent = `飘雪 · ${lvl.label}`;
  showToast(`雪势已切换为「${lvl.label}」`);
});

// Music Box controls
const musicBtn = document.getElementById('music-btn');
const musicLabel = document.getElementById('music-label');
const melodyLabel = document.getElementById('melody-label');

musicBtn.addEventListener('click', () => {
  const playing = musicBox.toggle();
  musicBtn.classList.toggle('active', playing);
  musicLabel.textContent = playing ? '八音盒 · 开' : '八音盒 · 关';
  showToast(playing ? `正在播放：${musicBox.getMelodyName()}` : '八音盒已暂停');
});

document.getElementById('melody-btn').addEventListener('click', () => {
  const name = musicBox.nextMelody();
  currentMelodyIdx = (currentMelodyIdx + 1) % 3;
  melodyLabel.textContent = name;
  if (!musicBox.isPlaying()) {
    musicBox.start();
    musicBtn.classList.add('active');
    musicLabel.textContent = '八音盒 · 开';
  }
  showToast(`已切换曲目：${name}`);
});

const orbitBtn = document.getElementById('orbit-btn');
const orbitLabel = document.getElementById('orbit-label');
function setAutoOrbit(enabled) {
  autoOrbit = enabled;
  orbitBtn.classList.toggle('active', enabled);
  orbitLabel.textContent = enabled ? '运镜 · 开' : '运镜 · 关';
}

orbitBtn.addEventListener('click', () => {
  setAutoOrbit(!autoOrbit);
  if (autoOrbit) {
    isCameraTransitioning = false;
    orbitPhase = Math.atan2(camera.position.x, camera.position.z);
  }
  showToast(autoOrbit ? '已开启电影级无缝环绕运镜' : '已切换为手动自由视角');
});

const verticalBtn = document.getElementById('vertical-btn');
const verticalLabel = document.getElementById('vertical-label');

function syncViewportSize() {
  const w = Math.max(1, stageFrame.clientWidth);
  const h = Math.max(1, stageFrame.clientHeight);
  camera.aspect = w / h;
  camera.fov = isVerticalFraming() ? 45 : 42;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
  snowSystem.onResize();
}

function applyVerticalMode(enabled, notify = true) {
  isVerticalMode = enabled;
  document.body.classList.toggle('vertical-mode', enabled);
  verticalBtn.classList.toggle('active', enabled);
  verticalLabel.textContent = enabled ? '9:16 竖屏中' : '9:16 竖屏';
  requestAnimationFrame(() => {
    syncViewportSize();
    if (!autoOrbit && !isIntroActive) {
      const baseDist = isVerticalFraming() ? 12.6 : 8.2;
      const dir = camera.position.clone().sub(controls.target).normalize();
      desiredCamPos.copy(controls.target).addScaledVector(dir, baseDist);
      isCameraTransitioning = true;
    }
  });
  if (notify) {
    showToast(enabled ? '已切换 9:16 竖屏录屏构图' : '已恢复全屏横屏构图');
  }
}

verticalBtn.addEventListener('click', () => applyVerticalMode(!isVerticalMode));
if (isVerticalMode) {
  applyVerticalMode(true, false);
}

// Camera Preset buttons
document.getElementById('camera-presets').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  const presetKey = btn.dataset.preset;
  const preset = CAMERA_PRESETS[presetKey];
  if (!preset) return;
  document.querySelectorAll('#camera-presets .seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');

  if (presetKey === 'overview') {
    setAutoOrbit(true);
    isCameraTransitioning = false;
    return;
  }

  setAutoOrbit(false);
  desiredCamPos.copy(preset.pos);
  if (isVerticalFraming()) {
    // Pull back slightly in 9:16 portrait so miniature subject fits comfortably
    const offset = desiredCamPos.clone().sub(preset.target).multiplyScalar(1.32);
    desiredCamPos.copy(preset.target).add(offset);
  }
  desiredCamTarget.copy(preset.target);
  isCameraTransitioning = true;
  cameraLerpAlpha = 0;
});

// Pause auto-orbit & camera transition when user manually drags OrbitControls
controls.addEventListener('start', () => {
  isCameraTransitioning = false;
  if (autoOrbit && !isIntroActive) {
    setAutoOrbit(false);
  }
});

// Lighting Theme buttons
document.getElementById('theme-presets').addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  const themeKey = btn.dataset.theme;
  const nextTheme = THEMES[themeKey];
  if (!nextTheme) return;
  document.querySelectorAll('#theme-presets .seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  currentTheme = nextTheme;
  currentThemeKey = themeKey;
});

// Zen Mode
const hudEl = document.getElementById('hud');
document.getElementById('zen-btn').addEventListener('click', () => {
  hudEl.classList.add('zen-mode');
});
document.getElementById('zen-restore-btn').addEventListener('click', () => {
  hudEl.classList.remove('zen-mode');
});

// Bespoke Gift & Share Link Modal + URL Parameter Hydration
const engraveModal = document.getElementById('engrave-modal');
const giftToInput = document.getElementById('gift-to-input');
const giftFromInput = document.getElementById('gift-from-input');
const titleInput = document.getElementById('plaque-title-input');
const subInput = document.getElementById('plaque-sub-input');
const shareUrlPreview = document.getElementById('share-url-preview');

const introBadgeEl = document.querySelector('.intro-badge');
const introTitleEl = document.querySelector('.intro-title');
const introSubEl = document.querySelector('.intro-subtitle');

function applyGiftPersonalization({ to, from, title, wish }) {
  const cleanTo = (to || '').trim();
  const cleanFrom = (from || '').trim();
  const cleanWish = (wish || '').trim();

  const resolvedTitle = (title || '').trim() || (cleanTo ? `TO ${cleanTo}` : 'MERRY CHRISTMAS');
  const resolvedSub =
    cleanWish ||
    (cleanFrom ? `FROM ${cleanFrom} · 2026` : 'WINTER REVERIE · 2026');

  titleInput.value = resolvedTitle;
  subInput.value = resolvedSub;
  globeAssembly.updatePlaque(resolvedTitle, resolvedSub);

  introBadgeEl.textContent = cleanFrom
    ? `FROM ${cleanFrom} · BESPOKE SNOW GLOBE`
    : 'WINTER REVERIE · COLLECTOR EDITION';
  introTitleEl.textContent = cleanTo ? `Merry Christmas, ${cleanTo}` : 'Merry Christmas';
  introSubEl.textContent = cleanWish || '轻触晶莹雪夜，唤醒属于你的冬日微缩童话';
}

function buildShareUrl() {
  const params = new URLSearchParams();
  const to = giftToInput.value.trim();
  const from = giftFromInput.value.trim();
  const title = titleInput.value.trim();
  const sub = subInput.value.trim();

  if (to) params.set('to', to);
  if (from) params.set('from', from);
  if (title && title !== 'MERRY CHRISTMAS') params.set('title', title);
  if (sub && sub !== 'WINTER REVERIE · 2026') params.set('wish', sub);
  if (currentThemeKey !== 'aurora') params.set('theme', currentThemeKey);
  const snowKey = snowSystem.getCurrentLevel().key;
  if (snowKey !== 'light') params.set('snow', snowKey);
  if (currentMelodyIdx !== 0) params.set('melody', String(currentMelodyIdx));
  if (isVerticalMode) params.set('vertical', '1');

  const base = `${window.location.origin}${window.location.pathname}`;
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

function refreshSharePreview() {
  shareUrlPreview.value = buildShareUrl();
}

// Hydrate initial state from URL query parameters (?to=&from=&wish=&theme=&snow=&melody=)
const paramTo = urlParams.get('to') || '';
const paramFrom = urlParams.get('from') || '';
const paramTitle = urlParams.get('title') || '';
const paramWish = urlParams.get('wish') || urlParams.get('sub') || '';
const paramTheme = urlParams.get('theme');
const paramSnow = urlParams.get('snow');
const paramMelody = urlParams.get('melody');
const hasGiftParams = Boolean(paramTo || paramFrom || paramTitle || paramWish);

if (paramTheme && THEMES[paramTheme]) {
  currentTheme = THEMES[paramTheme];
  currentThemeKey = paramTheme;
  document.querySelectorAll('#theme-presets .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.theme === paramTheme);
  });
}

if (paramSnow) {
  const lvl = snowSystem.setLevel(paramSnow);
  snowLabel.textContent = `飘雪 · ${lvl.label}`;
}

if (paramMelody !== null) {
  const idx = Number(paramMelody);
  if (!Number.isNaN(idx) && idx >= 0 && idx < 3) {
    currentMelodyIdx = idx;
    melodyLabel.textContent = musicBox.setMelody(idx);
  }
}

if (hasGiftParams) {
  giftToInput.value = paramTo;
  giftFromInput.value = paramFrom;
  applyGiftPersonalization({ to: paramTo, from: paramFrom, title: paramTitle, wish: paramWish });
}

document.getElementById('engrave-btn').addEventListener('click', () => {
  refreshSharePreview();
  engraveModal.classList.remove('hidden');
});
document.getElementById('engrave-close').addEventListener('click', () => {
  engraveModal.classList.add('hidden');
});

[giftToInput, giftFromInput].forEach((el) => {
  el.addEventListener('input', () => {
    const to = giftToInput.value.trim();
    const from = giftFromInput.value.trim();
    if (to) titleInput.value = `TO ${to} · XMAS`;
    if (from && !urlParams.get('wish')) subInput.value = `FROM ${from} · 2026`;
    refreshSharePreview();
  });
});

[titleInput, subInput].forEach((el) => {
  el.addEventListener('input', refreshSharePreview);
});

document.getElementById('engrave-reset').addEventListener('click', () => {
  giftToInput.value = '';
  giftFromInput.value = '';
  applyGiftPersonalization({
    to: '',
    from: '',
    title: 'MERRY CHRISTMAS',
    wish: 'WINTER REVERIE · 2026',
  });
  introSubEl.textContent = '轻触晶莹雪夜，唤醒属于你的冬日微缩童话';
  subInput.value = 'WINTER REVERIE · 2026';
  refreshSharePreview();
  showToast('已恢复默认铭牌刻字');
});

document.getElementById('engrave-apply').addEventListener('click', () => {
  applyGiftPersonalization({
    to: giftToInput.value,
    from: giftFromInput.value,
    title: titleInput.value,
    wish: subInput.value,
  });
  engraveModal.classList.add('hidden');
  setAutoOrbit(false);
  desiredCamPos.set(0.0, 0.25, isVerticalFraming() ? 8.2 : 6.2);
  desiredCamTarget.set(0.0, -0.75, 0.0);
  isCameraTransitioning = true;
  showToast('专属铜牌刻字已更新');
});

document.getElementById('copy-link-btn').addEventListener('click', async () => {
  applyGiftPersonalization({
    to: giftToInput.value,
    from: giftFromInput.value,
    title: titleInput.value,
    wish: subInput.value,
  });
  const shareUrl = buildShareUrl();
  shareUrlPreview.value = shareUrl;
  window.history.replaceState(null, '', shareUrl);
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast('专属送礼链接已复制，快发给 TA 吧！');
  } catch {
    shareUrlPreview.select();
    document.execCommand('copy');
    showToast('已生成专属链接，可直接复制上方网址');
  }
});

// HD Postcard Snapshot
document.getElementById('snapshot-btn').addEventListener('click', () => {
  const flash = document.getElementById('snapshot-flash');
  flash.classList.add('flash');
  requestAnimationFrame(() => setTimeout(() => flash.classList.remove('flash'), 60));

  composer.render();
  const outCanvas = document.createElement('canvas');
  outCanvas.width = canvas.width;
  outCanvas.height = canvas.height;
  const ctx = outCanvas.getContext('2d');
  ctx.drawImage(canvas, 0, 0);

  // Subtle postcard frame & custom blessing footer
  const pad = Math.max(18, outCanvas.width * 0.018);
  ctx.strokeStyle = 'rgba(245, 211, 136, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, pad, outCanvas.width - pad * 2, outCanvas.height - pad * 2);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255, 246, 224, 0.88)';
  ctx.font = `500 ${Math.max(16, Math.floor(outCanvas.width * 0.015))}px Georgia, "PingFang SC", serif`;
  ctx.fillText(
    `${titleInput.value || 'MERRY CHRISTMAS'}  ·  ${subInput.value || 'WINTER REVERIE'}`,
    outCanvas.width - pad * 1.8,
    outCanvas.height - pad * 1.6
  );

  const link = document.createElement('a');
  link.download = `winter-reverie-snowglobe-${Date.now()}.png`;
  link.href = outCanvas.toDataURL('image/png');
  link.click();
  showToast('高清圣诞明信片已保存');
});

// In-Browser 15s Video Recorder (Canvas + Music Box Audio -> .webm)
const recordBtn = document.getElementById('record-btn');
const recordLabel = document.getElementById('record-label');
let activeRecorder = null;
let recordStopTimer = null;

function stopVideoRecording() {
  clearTimeout(recordStopTimer);
  if (activeRecorder && activeRecorder.state === 'recording') {
    activeRecorder.stop();
  }
}

recordBtn.addEventListener('click', () => {
  if (activeRecorder && activeRecorder.state === 'recording') {
    stopVideoRecording();
    return;
  }
  if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
    showToast('当前浏览器不支持内置录制');
    return;
  }

  // Start music box if idle so the video includes soundtrack
  if (!musicBox.isPlaying()) {
    musicBox.start();
    musicBtn.classList.add('active');
    musicLabel.textContent = '八音盒 · 开';
  }

  const videoStream = canvas.captureStream(60);
  const audioStream = musicBox.getAudioStream();
  const tracks = [...videoStream.getVideoTracks()];
  if (audioStream) {
    tracks.push(...audioStream.getAudioTracks());
  }
  const combined = new MediaStream(tracks);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';

  const chunks = [];
  activeRecorder = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  activeRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };
  activeRecorder.onstop = () => {
    recordBtn.classList.remove('active');
    recordLabel.textContent = '录制视频';
    const blob = new Blob(chunks, { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `winter-reverie-demo-${Date.now()}.webm`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    showToast('15 秒效果视频已导出 (.webm)');
    activeRecorder = null;
  };

  activeRecorder.start(250);
  recordBtn.classList.add('active');
  let secs = 15;
  recordLabel.textContent = `录制中 ${secs}s`;
  showToast('正在录制 15 秒效果视频（再次点击可提前结束）');

  const countdown = setInterval(() => {
    secs -= 1;
    if (!activeRecorder || activeRecorder.state !== 'recording') {
      clearInterval(countdown);
      return;
    }
    recordLabel.textContent = `录制中 ${Math.max(0, secs)}s`;
  }, 1000);

  recordStopTimer = setTimeout(() => {
    clearInterval(countdown);
    stopVideoRecording();
  }, 15000);
});

// Keyboard & Double-Click Shortcuts
canvas.addEventListener('dblclick', () => {
  if (!isIntroActive) triggerGlobeShake(1.1);
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && document.activeElement.tagName !== 'INPUT') {
    e.preventDefault();
    if (isIntroActive) {
      enterSnowNight();
    } else {
      triggerGlobeShake(1.1);
    }
  }
});

// Resize Handler
window.addEventListener('resize', syncViewportSize);

// --- Main Animation Loop ---
const clock = new THREE.Clock();
const _orbitPos = new THREE.Vector3();
const _orbitLook = new THREE.Vector3();

function stepFrame(dt, elapsed) {
  // Update shaders
  skyMat.uniforms.uTime.value = elapsed;
  globeAssembly.rimMat.uniforms.uTime.value = elapsed;

  // Smoothly interpolate sky & lighting theme
  const themeLerp = Math.min(1, dt * 2.6);
  skyMat.uniforms.uSkyTop.value.lerp(currentTheme.skyTop, themeLerp);
  skyMat.uniforms.uSkyHorizon.value.lerp(currentTheme.skyHorizon, themeLerp);
  skyMat.uniforms.uAuroraA.value.lerp(currentTheme.auroraA, themeLerp);
  skyMat.uniforms.uAuroraB.value.lerp(currentTheme.auroraB, themeLerp);
  skyMat.uniforms.uAuroraIntensity.value = THREE.MathUtils.lerp(
    skyMat.uniforms.uAuroraIntensity.value,
    currentTheme.auroraIntensity,
    themeLerp
  );
  scene.fog.color.lerp(currentTheme.fog, themeLerp);
  keyLight.color.lerp(currentTheme.keyColor, themeLerp);
  keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, currentTheme.keyIntensity, themeLerp);
  rimLight.color.lerp(currentTheme.rimColor, themeLerp);
  rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, currentTheme.rimIntensity, themeLerp);

  // Damped spring wobble when globe is shaken
  const springK = 42.0;
  const damping = 4.2;
  shakeVelX += (-springK * shakeAngleX - damping * shakeVelX) * dt;
  shakeVelZ += (-springK * shakeAngleZ - damping * shakeVelZ) * dt;
  shakeAngleX += shakeVelX * dt;
  shakeAngleZ += shakeVelZ * dt;
  globeAssembly.globeRoot.rotation.x = shakeAngleX;
  globeAssembly.globeRoot.rotation.z = shakeAngleZ;

  // Rotate clockwork wind-up key when music box is playing (or during capture mode)
  if (musicBox.isPlaying() || isCaptureMode) {
    globeAssembly.windUpKey.rotation.x += dt * 1.85;
  }

  // Camera intro, preset transitions & seamless looping cinematic orbit
  if (isIntroActive) {
    const introDist = isVerticalFraming() ? 14.8 : 11.8;
    camera.position.x = Math.sin(elapsed * 0.16) * 2.2;
    camera.position.z = introDist + Math.cos(elapsed * 0.16) * 0.9;
    camera.position.y = 2.0 + Math.sin(elapsed * 0.22) * 0.35;
    controls.target.set(0, 0.05, 0);
  } else if (isCameraTransitioning) {
    cameraLerpAlpha = Math.min(1, cameraLerpAlpha + dt * 1.4);
    const t = Math.min(1, dt * 4.2);
    camera.position.lerp(desiredCamPos, t);
    controls.target.lerp(desiredCamTarget, t);
    if (camera.position.distanceTo(desiredCamPos) < 0.03) {
      isCameraTransitioning = false;
    }
  } else if (autoOrbit) {
    orbitPhase = (orbitPhase + (dt / ORBIT_LOOP_DURATION) * Math.PI * 2) % (Math.PI * 2);
    const vertical = isVerticalFraming();
    const baseRadius = vertical ? 12.6 : 8.1;
    const baseHeight = vertical ? 1.35 : 1.05;
    const pushBreath = 0.85 * (0.5 - 0.5 * Math.cos(orbitPhase * 2.0));
    const r = baseRadius - pushBreath;
    const targetY = baseHeight + Math.sin(orbitPhase) * 0.32;

    _orbitPos.set(Math.sin(orbitPhase) * r, targetY, Math.cos(orbitPhase) * r);
    _orbitLook.set(0, vertical ? -0.25 : -0.15, 0);
    const smooth = Math.min(1, dt * 2.8);
    camera.position.lerp(_orbitPos, smooth);
    controls.target.lerp(_orbitLook, smooth);
  }

  controls.update();

  // Sample music-box AnalyserNode envelope and drive soft bloom + fairy lights
  const beatEnergy = manualBeatOverride !== null ? manualBeatOverride : musicBox.getBeatEnergy();
  bloomPass.strength = 0.22 + beatEnergy * 0.08;

  // Update world & GPU particles
  miniatureWorld.update(dt, elapsed, beatEnergy);
  snowSystem.update(dt, elapsed);

  composer.render();
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  stepFrame(dt, clock.elapsedTime);
}

if (isCaptureMode) {
  document.getElementById('zen-restore-btn').style.display = 'none';
  window.__stepDemo = (dt, elapsed) => stepFrame(dt, elapsed);
  window.__demoApi = {
    enterSnowNight,
    triggerGlobeShake,
    setTheme(key) {
      if (THEMES[key]) currentTheme = THEMES[key];
    },
    setZen(enabled) {
      hudEl.classList.toggle('zen-mode', enabled);
    },
    setBeat(val) {
      manualBeatOverride = val;
    },
  };
  stepFrame(0.016, 0);
} else {
  animate();
}
