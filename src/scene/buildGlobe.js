import * as THREE from 'three';
import { createGlassRimMaterial } from '../shaders.js';
import { createWalnutTextures, drawPlaqueCanvas } from '../textures.js';

export const GLOBE_CENTER_Y = 0.35;
export const GLOBE_RADIUS = 2.45;
export const SNOW_GROUND_Y = -0.82;

/**
 * Builds the crystal dome, ornate carved walnut & antique-brass pedestal,
 * rotating clockwork wind-up key, live-editable engraved plaque,
 * and velvet ribbon + evergreen garnish at the foot.
 */
export function buildGlobeAssembly() {
  const globeRoot = new THREE.Group();

  // 1. Real Optical Crystal Glass Dome (MeshPhysicalMaterial)
  const glassGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 72, 56);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transmission: 1.0,
    roughness: 0.05,
    metalness: 0.0,
    ior: 1.5,
    thickness: 0.45,
    attenuationColor: new THREE.Color(0xdcf0ff),
    attenuationDistance: 9.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    specularIntensity: 0.9,
    specularColor: new THREE.Color(0xe6f3ff),
    envMapIntensity: 0.46,
    transparent: false,
    depthWrite: false,
  });
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.y = GLOBE_CENTER_Y;
  glassMesh.name = 'crystal-glass-dome';
  glassMesh.renderOrder = 10;
  globeRoot.add(glassMesh);

  // Inner Fresnel rim glow shell
  const rimGeo = new THREE.SphereGeometry(GLOBE_RADIUS - 0.025, 64, 48);
  const rimMat = createGlassRimMaterial();
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = GLOBE_CENTER_Y;
  rimMesh.renderOrder = 11;
  globeRoot.add(rimMesh);

  // 2. Luxury Pedestal (LatheGeometry with stepped molding)
  const { map: woodMap, roughnessMap: woodRough } = createWalnutTextures();
  const walnutMat = new THREE.MeshStandardMaterial({
    map: woodMap,
    roughnessMap: woodRough,
    roughness: 0.44,
    metalness: 0.08,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9ae5f,
    metalness: 0.88,
    roughness: 0.26,
  });

  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x5d4423,
    metalness: 0.72,
    roughness: 0.38,
  });

  // Main lathe walnut body
  const lathePoints = [
    new THREE.Vector2(0.0, -2.28),
    new THREE.Vector2(2.68, -2.28),
    new THREE.Vector2(2.70, -2.14),
    new THREE.Vector2(2.55, -2.02),
    new THREE.Vector2(2.42, -1.96),
    new THREE.Vector2(2.26, -1.66),
    new THREE.Vector2(2.16, -1.36),
    new THREE.Vector2(2.14, -1.08),
    new THREE.Vector2(2.26, -0.96),
    new THREE.Vector2(2.22, -0.84),
    new THREE.Vector2(0.0, -0.84),
  ];
  const baseGeo = new THREE.LatheGeometry(lathePoints, 72);
  const baseMesh = new THREE.Mesh(baseGeo, walnutMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  globeRoot.add(baseMesh);

  // Decorative brass trim rings
  const ringSpecs = [
    { r: 2.23, tube: 0.036, y: -0.86 },
    { r: 2.16, tube: 0.026, y: -1.10 },
    { r: 2.43, tube: 0.034, y: -1.96 },
    { r: 2.69, tube: 0.028, y: -2.23 },
  ];
  for (const spec of ringSpecs) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(spec.r, spec.tube, 18, 72), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = spec.y;
    globeRoot.add(ring);
  }

  // Carved scrollwork medallions & studs around the middle waist
  const studCount = 24;
  for (let i = 0; i < studCount; i++) {
    const angle = (i / studCount) * Math.PI * 2;
    // Skip direct front where the plaque sits
    if (Math.abs(Math.sin(angle)) < 0.34 && Math.cos(angle) > 0) continue;
    const radius = 2.19;
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;

    const medallion = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 24), brassMat);
    medallion.position.set(x, -1.52, z);
    medallion.lookAt(x * 2, -1.52, z * 2);
    globeRoot.add(medallion);

    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), darkBronzeMat);
    gem.position.set(x * 1.006, -1.52, z * 1.006);
    globeRoot.add(gem);
  }

  // 3. Curved Engraved Brass Nameplate on Front (+Z)
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 768;
  plaqueCanvas.height = 256;
  drawPlaqueCanvas(plaqueCanvas, 'MERRY CHRISTMAS', 'WINTER REVERIE · 2026');
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  plaqueTex.anisotropy = 4;

  const plaqueArc = Math.PI * 0.28;
  const plaqueGeo = new THREE.CylinderGeometry(2.26, 2.34, 0.50, 36, 1, true, -plaqueArc / 2, plaqueArc);
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    metalness: 0.78,
    roughness: 0.32,
  });
  const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaqueMesh.position.y = -1.54;
  globeRoot.add(plaqueMesh);

  // Brass frame backing behind plaque
  const backingGeo = new THREE.CylinderGeometry(2.25, 2.33, 0.54, 36, 1, true, -plaqueArc / 2 - 0.02, plaqueArc + 0.04);
  const backingMesh = new THREE.Mesh(backingGeo, darkBronzeMat);
  backingMesh.position.y = -1.54;
  globeRoot.add(backingMesh);

  // 4. Clockwork Wind-Up Key on Right Side (+X)
  const windUpKey = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 16), brassMat);
  shaft.rotation.z = Math.PI / 2;
  windUpKey.add(shaft);

  const bowLeft = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 12, 24), brassMat);
  bowLeft.position.set(0.18, 0.08, 0);
  bowLeft.rotation.y = Math.PI / 2;
  windUpKey.add(bowLeft);

  const bowRight = bowLeft.clone();
  bowRight.position.set(0.18, -0.08, 0);
  windUpKey.add(bowRight);

  windUpKey.position.set(2.34, -1.58, 0);
  globeRoot.add(windUpKey);

  // 5. Velvet Crimson Ribbon & Snow-Dusted Pine Sprigs Around Pedestal Foot
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0x9b1829,
    roughness: 0.58,
    metalness: 0.08,
  });

  // Flowing ribbon wave lying on stage around base
  const ribbonCurvePoints = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const angle = -0.35 + t * Math.PI * 1.35;
    const r = 2.86 + Math.sin(t * Math.PI * 3.0) * 0.24;
    const y = -2.265 + Math.sin(t * Math.PI * 6.0) * 0.015;
    ribbonCurvePoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const ribbonCurve = new THREE.CatmullRomCurve3(ribbonCurvePoints);
  const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 80, 0.055, 8, false);
  ribbonGeo.scale(1, 0.25, 1);
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.position.y = -1.70;
  globeRoot.add(ribbonMesh);

  // Evergreen branches with berries flanking the pedestal
  const needleMat = new THREE.MeshStandardMaterial({ color: 0x163d28, roughness: 0.8 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xd62839, roughness: 0.25, metalness: 0.2 });
  const frostMat = new THREE.MeshStandardMaterial({ color: 0xedf6ff, roughness: 0.65 });

  const sprigAngles = [0.65, 0.92, -2.35, -2.62];
  for (const ang of sprigAngles) {
    const sprig = new THREE.Group();
    const len = 0.72;
    const stem = new THREE.Mesh(new THREE.ConeGeometry(0.16, len, 7), needleMat);
    stem.rotation.z = Math.PI / 2;
    sprig.add(stem);

    const frostTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, len * 0.45, 7), frostMat);
    frostTip.rotation.z = Math.PI / 2;
    frostTip.position.set(0.12, 0.04, 0);
    sprig.add(frostTip);

    for (let b = 0; b < 3; b++) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), berryMat);
      berry.position.set(-0.08 + b * 0.09, 0.06, (b % 2 === 0 ? 1 : -1) * 0.06);
      sprig.add(berry);
    }

    const r = 2.95;
    sprig.position.set(Math.cos(ang) * r, -2.23, Math.sin(ang) * r);
    sprig.rotation.y = -ang + 0.4;
    globeRoot.add(sprig);
  }

  return {
    globeRoot,
    glassMesh,
    rimMat,
    windUpKey,
    updatePlaque(title, subtitle) {
      drawPlaqueCanvas(plaqueCanvas, title, subtitle);
      plaqueTex.needsUpdate = true;
    },
  };
}
