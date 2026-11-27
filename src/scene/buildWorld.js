import * as THREE from 'three';
import { createCottageStoneTexture, createSmokeTexture, createSnowSparkleNormalMap } from '../textures.js';
import { SNOW_GROUND_Y } from './buildGlobe.js';

/**
 * Builds the miniature winter wonderland inside the glass sphere:
 * - Sculpted snow landscape + frozen pond + stone footpath
 * - Grand snow-dusted Christmas tree with twinkling garlands, metallic baubles & 3D glowing star
 * - Cozy timber-and-stone cottage with warm lit windows, wreath & rising chimney smoke
 * - Animated miniature steam train circling a brass railway track with steam puffs
 * - Snowman, wrapped gift boxes, vintage streetlamp, wooden fence & background pines
 */
export function buildMiniatureWorld() {
  const world = new THREE.Group();

  // --- 1. Sculpted Snow Ground (Cool blue-tinted snow for warm/cold contrast) ---
  const snowNormal = createSnowSparkleNormalMap();
  const snowMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9e9ff,
    roughness: 0.56,
    metalness: 0.02,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
    normalMap: snowNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
  });

  const groundRadius = 2.13;
  const groundGeo = new THREE.CylinderGeometry(groundRadius, groundRadius * 0.96, 0.24, 64, 8);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    if (y > 0) {
      const dist = Math.hypot(x, z);
      const mound = Math.cos((dist / groundRadius) * Math.PI * 0.5) * 0.16;
      const drift = Math.sin(x * 2.2) * Math.cos(z * 2.1) * 0.045;
      // Slight depression for frozen pond at front-right
      const pondDist = Math.hypot(x - 0.72, z - 0.68);
      const pondDip = pondDist < 0.56 ? -0.075 * (1 - pondDist / 0.56) : 0;
      posAttr.setY(i, y + mound + drift + pondDip);
    }
  }
  groundGeo.computeVertexNormals();

  const groundMesh = new THREE.Mesh(groundGeo, snowMat);
  groundMesh.position.y = SNOW_GROUND_Y - 0.10;
  groundMesh.receiveShadow = true;
  world.add(groundMesh);

  // Frozen ice pond
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0x9cd2f5,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.86,
  });
  const pond = new THREE.Mesh(new THREE.CircleGeometry(0.46, 36), iceMat);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(0.72, SNOW_GROUND_Y + 0.032, 0.68);
  world.add(pond);

  // --- 2. Hero Christmas Tree ---
  const treeGroup = new THREE.Group();
  treeGroup.position.set(0.18, SNOW_GROUND_Y + 0.06, -0.05);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b2c17, roughness: 0.9 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.36, 12), trunkMat);
  trunk.position.y = 0.16;
  treeGroup.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x13422b,
    roughness: 0.78,
    metalness: 0.04,
  });

  const tiers = [
    { r: 0.78, h: 0.66, y: 0.54 },
    { r: 0.64, h: 0.58, y: 0.90 },
    { r: 0.49, h: 0.52, y: 1.24 },
    { r: 0.34, h: 0.44, y: 1.54 },
    { r: 0.20, h: 0.34, y: 1.80 },
  ];

  tiers.forEach((tier, idx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 16), foliageMat);
    cone.position.y = tier.y;
    cone.rotation.y = idx * 0.42;
    cone.castShadow = true;
    treeGroup.add(cone);

    // Snow frosting rim on each tier
    const snowRim = new THREE.Mesh(
      new THREE.ConeGeometry(tier.r * 0.92, tier.h * 0.34, 16),
      snowMat
    );
    snowRim.position.y = tier.y + tier.h * 0.26;
    snowRim.rotation.y = idx * 0.42;
    treeGroup.add(snowRim);
  });

  // Spiraling golden tinsel garland
  const garlandPoints = [];
  const turns = 4.6;
  const steps = 110;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 2 * turns;
    const y = 0.32 + t * 1.56;
    const radius = THREE.MathUtils.lerp(0.75, 0.13, t) + 0.03;
    garlandPoints.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(garlandPoints);
  const garlandGeo = new THREE.TubeGeometry(garlandCurve, 120, 0.015, 6, false);
  const garlandMat = new THREE.MeshStandardMaterial({
    color: 0xf7cf74,
    emissive: 0xd48e24,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.25,
  });
  treeGroup.add(new THREE.Mesh(garlandGeo, garlandMat));

  // Twinkling fairy lights along the spiral
  const fairyLights = [];
  const bulbGeo = new THREE.SphereGeometry(0.028, 10, 10);
  const palette = [0xffdf7e, 0xff5e6c, 0x76e4ff, 0xffb347];
  for (let i = 0; i < 42; i++) {
    const t = (i + 0.5) / 42;
    const pt = garlandCurve.getPoint(t);
    const color = palette[i % palette.length];
    const bulbMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.copy(pt);
    treeGroup.add(bulb);
    fairyLights.push({
      mat: bulbMat,
      phase: i * 0.65,
      speed: 0.65 + (i % 4) * 0.16,
    });
  }

  // Jewel metallic ornaments
  const ornamentColors = [0xd62839, 0xf2b749, 0x3b82f6, 0xe879f9];
  const orbGeo = new THREE.SphereGeometry(0.048, 14, 14);
  for (let i = 0; i < 24; i++) {
    const t = 0.08 + (i / 24) * 0.78;
    const angle = i * 2.39996; // Golden angle distribution
    const r = THREE.MathUtils.lerp(0.70, 0.19, t);
    const y = 0.34 + t * 1.50;
    const mat = new THREE.MeshStandardMaterial({
      color: ornamentColors[i % ornamentColors.length],
      metalness: 0.85,
      roughness: 0.16,
    });
    const orb = new THREE.Mesh(orbGeo, mat);
    orb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    treeGroup.add(orb);
  }

  // 3D Faceted Golden Star Topper
  const starGroup = new THREE.Group();
  starGroup.position.y = 2.04;
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffe28a,
    emissive: 0xffb938,
    emissiveIntensity: 1.45,
    metalness: 0.8,
    roughness: 0.2,
  });
  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), starMat);
  starCore.scale.set(1, 1.3, 0.45);
  starGroup.add(starCore);
  const starCross = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), starMat);
  starCross.scale.set(1.3, 1, 0.45);
  starCross.rotation.z = Math.PI / 4;
  starGroup.add(starCross);

  const starLight = new THREE.PointLight(0xffcf70, 1.35, 3.8, 1.8);
  starGroup.add(starLight);
  treeGroup.add(starGroup);

  world.add(treeGroup);

  // --- 3. Cozy Alpine Stone & Timber Cottage ---
  const cottage = new THREE.Group();
  cottage.position.set(-0.74, SNOW_GROUND_Y + 0.08, -0.34);
  cottage.rotation.y = 0.46;

  const stoneTex = createCottageStoneTexture();
  const wallMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.85,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x4c2d19,
    roughness: 0.78,
  });
  // Warm amber window light (rich contrast against cool-blue night snow)
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a3,
    emissive: 0xff9a2e,
    emissiveIntensity: 1.55,
    roughness: 0.22,
  });

  // Main body
  const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.54, 0.64), wallMat);
  cabinBody.position.y = 0.27;
  cabinBody.castShadow = true;
  cabinBody.receiveShadow = true;
  cottage.add(cabinBody);

  // Timber corner beams
  const beamGeo = new THREE.BoxGeometry(0.05, 0.54, 0.05);
  for (const [bx, bz] of [[-0.38, 0.31], [0.38, 0.31], [-0.38, -0.31], [0.38, -0.31]]) {
    const beam = new THREE.Mesh(beamGeo, timberMat);
    beam.position.set(bx, 0.27, bz);
    cottage.add(beam);
  }

  // Pitched Roof + Thick Drifted Snow Blanket + Eave Overhang
  const roofBase = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.50, 4), timberMat);
  roofBase.position.y = 0.74;
  roofBase.rotation.y = Math.PI / 4;
  cottage.add(roofBase);

  const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.46, 4), snowMat);
  roofSnow.position.y = 0.78;
  roofSnow.rotation.y = Math.PI / 4;
  cottage.add(roofSnow);

  // Soft snow-draped eave trim around roof base
  const eaveSnow = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.52, 0.06, 4), snowMat);
  eaveSnow.position.y = 0.53;
  eaveSnow.rotation.y = Math.PI / 4;
  cottage.add(eaveSnow);

  // Stone Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), wallMat);
  chimney.position.set(-0.20, 0.85, -0.10);
  cottage.add(chimney);

  const chimneySnow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.18), snowMat);
  chimneySnow.position.set(-0.20, 1.07, -0.10);
  cottage.add(chimneySnow);

  // Arched Front Door + Tiny Holly Wreath + Porch Lantern
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.04), timberMat);
  door.position.set(0.0, 0.15, 0.32);
  cottage.add(door);

  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.015, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x1a5e32, roughness: 0.6 })
  );
  wreath.position.set(0.0, 0.21, 0.345);
  cottage.add(wreath);

  const porchLantern = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), warmGlowMat);
  porchLantern.position.set(0.12, 0.30, 0.36);
  cottage.add(porchLantern);

  // Glowing Windows with Timber Mullions (front & sides)
  function addFramedWindow(x, y, z, rotY = 0) {
    const winGroup = new THREE.Group();
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.03), warmGlowMat);
    const frameH = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.018, 0.042), timberMat);
    const frameV = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.17, 0.042), timberMat);
    const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.055), snowMat);
    sillSnow.position.y = -0.082;
    winGroup.add(pane, frameH, frameV, sillSnow);
    winGroup.position.set(x, y, z);
    winGroup.rotation.y = rotY;
    cottage.add(winGroup);
  }

  addFramedWindow(-0.22, 0.29, 0.32, 0);
  addFramedWindow(0.22, 0.29, 0.32, 0);
  addFramedWindow(0.39, 0.29, 0.0, Math.PI / 2);
  addFramedWindow(-0.39, 0.29, 0.0, -Math.PI / 2);

  // Warm amber spill light onto the cool-blue snow around the cottage
  const cottageLight = new THREE.PointLight(0xff9c38, 1.65, 2.8, 1.8);
  cottageLight.position.set(0.0, 0.28, 0.58);
  cottage.add(cottageLight);

  const sideWarmLight = new THREE.PointLight(0xffa94d, 0.95, 2.0, 1.8);
  sideWarmLight.position.set(0.55, 0.28, 0.05);
  cottage.add(sideWarmLight);

  // Snow-dusted wooden fence beside the cottage
  for (let f = 0; f < 4; f++) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.03), timberMat);
    post.position.set(0.56 + f * 0.14, 0.08, 0.36);
    const postSnow = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), snowMat);
    postSnow.position.set(0.56 + f * 0.14, 0.17, 0.36);
    cottage.add(post, postSnow);
  }
  const fenceRail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.02), timberMat);
  fenceRail.position.set(0.77, 0.12, 0.36);
  cottage.add(fenceRail);

  world.add(cottage);

  // --- 4. Animated Chimney Smoke Puffs ---
  const smokeTex = createSmokeTexture();
  const smokeGroup = new THREE.Group();
  const smokeOrigin = new THREE.Vector3(-0.20, 1.09, -0.10).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.46);
  smokeOrigin.add(cottage.position);

  const smokePuffs = [];
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      color: 0xeaf2ff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    smokeGroup.add(sprite);
    smokePuffs.push({
      sprite,
      mat,
      life: i / 12,
      driftX: (Math.random() - 0.5) * 0.14,
      driftZ: (Math.random() - 0.5) * 0.14,
    });
  }
  world.add(smokeGroup);

  // --- 5. Miniature Brass Railway & Animated Steam Train ---
  const trackRadius = 1.48;
  const trackY = SNOW_GROUND_Y + 0.045;
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd6aa57, metalness: 0.85, roughness: 0.28 });

  const outerRail = new THREE.Mesh(new THREE.TorusGeometry(trackRadius + 0.055, 0.012, 8, 72), brassMat);
  outerRail.rotation.x = Math.PI / 2;
  outerRail.position.y = trackY;
  world.add(outerRail);

  const innerRail = new THREE.Mesh(new THREE.TorusGeometry(trackRadius - 0.055, 0.012, 8, 72), brassMat);
  innerRail.rotation.x = Math.PI / 2;
  innerRail.position.y = trackY;
  world.add(innerRail);

  // Railway wooden sleepers
  const sleeperGeo = new THREE.BoxGeometry(0.032, 0.014, 0.15);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const sleeper = new THREE.Mesh(sleeperGeo, timberMat);
    sleeper.position.set(Math.cos(a) * trackRadius, trackY - 0.008, Math.sin(a) * trackRadius);
    sleeper.rotation.y = -a + Math.PI / 2;
    world.add(sleeper);
  }

  // Locomotive + Coach
  const trainGroup = new THREE.Group();
  const trainRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c2e, metalness: 0.45, roughness: 0.35 });
  const trainBlackMat = new THREE.MeshStandardMaterial({ color: 0x1e222b, metalness: 0.6, roughness: 0.4 });

  function createLocomotive() {
    const loco = new THREE.Group();
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.20, 14), trainBlackMat);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 0.08, 0.04);
    loco.add(boiler);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.14, 0.11), trainRedMat);
    cab.position.set(0, 0.10, -0.09);
    loco.add(cab);

    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.02, 0.13), brassMat);
    cabRoof.position.set(0, 0.175, -0.09);
    loco.add(cabRoof);

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.075, 10), brassMat);
    stack.position.set(0, 0.15, 0.10);
    loco.add(stack);

    const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), warmGlowMat);
    headlight.position.set(0, 0.09, 0.145);
    loco.add(headlight);

    const headSpot = new THREE.PointLight(0xffe194, 0.9, 1.3, 2);
    headSpot.position.set(0, 0.10, 0.20);
    loco.add(headSpot);

    return loco;
  }

  function createCoach() {
    const coach = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.11, 0.22), trainRedMat);
    body.position.set(0, 0.085, 0);
    coach.add(body);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.022, 0.235), brassMat);
    roof.position.set(0, 0.145, 0);
    coach.add(roof);

    const coachWin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.15), warmGlowMat);
    coachWin.position.set(0, 0.095, 0);
    coach.add(coachWin);
    return coach;
  }

  const locoMesh = createLocomotive();
  const coachMesh = createCoach();
  trainGroup.add(locoMesh);
  trainGroup.add(coachMesh);
  world.add(trainGroup);

  // Train steam puffs
  const trainSteamPuffs = [];
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    world.add(sprite);
    trainSteamPuffs.push({ sprite, mat, life: i / 8, origin: new THREE.Vector3() });
  }

  // --- 6. Festive Details: Snowman, Gift Boxes, Streetlamp, Fence & Background Pines ---
  // Snowman near the pond & cottage foreground
  const snowman = new THREE.Group();
  snowman.position.set(0.46, SNOW_GROUND_Y + 0.05, 0.88);
  snowman.rotation.y = -0.35;
  const smBot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 16), snowMat);
  smBot.position.y = 0.095;
  const smMid = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 16), snowMat);
  smMid.position.y = 0.235;
  const smHead = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), snowMat);
  smHead.position.y = 0.345;
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.78 });
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.018, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.295;
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.09, 0.016), scarfMat);
  scarfTail.position.set(0.048, 0.25, 0.032);
  scarfTail.rotation.z = -0.22;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.08, 12), trainBlackMat);
  hat.position.y = 0.42;
  const hatSnow = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.014, 12), snowMat);
  hatSnow.position.y = 0.462;
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.012, 12), trainBlackMat);
  hatBrim.position.y = 0.385;
  const carrot = new THREE.Mesh(
    new THREE.ConeGeometry(0.014, 0.06, 8),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
  );
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 0.345, 0.072);
  const coalGeo = new THREE.SphereGeometry(0.0085, 8, 8);
  const eyeL = new THREE.Mesh(coalGeo, trainBlackMat);
  eyeL.position.set(-0.022, 0.362, 0.054);
  const eyeR = new THREE.Mesh(coalGeo, trainBlackMat);
  eyeR.position.set(0.022, 0.362, 0.054);
  const btn1 = new THREE.Mesh(coalGeo, trainBlackMat);
  btn1.position.set(0, 0.245, 0.08);
  const btn2 = new THREE.Mesh(coalGeo, trainBlackMat);
  btn2.position.set(0, 0.205, 0.076);
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.13, 6), timberMat);
  armL.position.set(-0.105, 0.245, 0.01);
  armL.rotation.z = 0.95;
  const armR = armL.clone();
  armR.position.set(0.105, 0.245, 0.01);
  armR.rotation.z = -0.95;
  snowman.add(smBot, smMid, smHead, scarf, scarfTail, hat, hatSnow, hatBrim, carrot, eyeL, eyeR, btn1, btn2, armL, armR);
  world.add(snowman);

  // Gift boxes around the Christmas tree
  const gifts = [
    { pos: [0.55, 0.14, 0.22], size: [0.16, 0.14, 0.16], col: 0xd62839, rib: 0xf5d388 },
    { pos: [0.38, 0.12, 0.44], size: [0.13, 0.11, 0.13], col: 0x2563eb, rib: 0xf8fafc },
    { pos: [-0.14, 0.13, 0.48], size: [0.15, 0.12, 0.12], col: 0xd97706, rib: 0xb91c1c },
    { pos: [0.64, 0.11, -0.18], size: [0.12, 0.10, 0.14], col: 0x059669, rib: 0xfde047 },
  ];
  for (const g of gifts) {
    const gift = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(...g.size),
      new THREE.MeshStandardMaterial({ color: g.col, roughness: 0.45, metalness: 0.15 })
    );
    const ribMat = new THREE.MeshStandardMaterial({ color: g.rib, metalness: 0.7, roughness: 0.25 });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(g.size[0] + 0.01, g.size[1] + 0.01, 0.025), ribMat);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.025, g.size[1] + 0.01, g.size[2] + 0.01), ribMat);
    gift.add(box, r1, r2);
    gift.position.set(g.pos[0], SNOW_GROUND_Y + g.pos[1], g.pos[2]);
    gift.rotation.y = Math.random() * 0.8;
    world.add(gift);
  }

  // Vintage glowing streetlamp
  const lamp = new THREE.Group();
  lamp.position.set(-0.22, SNOW_GROUND_Y + 0.06, 0.62);
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.56, 10), trainBlackMat);
  lampPost.position.y = 0.28;
  const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), warmGlowMat);
  lampHead.position.y = 0.58;
  const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.05, 8), trainBlackMat);
  lampCap.position.y = 0.64;
  const lampLight = new THREE.PointLight(0xffca6b, 1.1, 1.8, 2);
  lampLight.position.y = 0.58;
  lamp.add(lampPost, lampHead, lampCap, lampLight);
  world.add(lamp);

  // Miniature background pine trees
  const pinePositions = [
    [-1.08, -0.82, 0.65],
    [-0.45, -1.06, 0.82],
    [0.95, -0.78, 0.76],
    [1.14, -0.25, 0.58],
    [-1.12, 0.35, 0.62],
  ];
  for (const [px, pz, scale] of pinePositions) {
    const pine = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.ConeGeometry(0.24 * scale, 0.42 * scale, 10), foliageMat);
    p1.position.y = 0.21 * scale;
    const p2 = new THREE.Mesh(new THREE.ConeGeometry(0.18 * scale, 0.36 * scale, 10), foliageMat);
    p2.position.y = 0.42 * scale;
    const ps = new THREE.Mesh(new THREE.ConeGeometry(0.15 * scale, 0.22 * scale, 10), snowMat);
    ps.position.y = 0.49 * scale;
    pine.add(p1, p2, ps);
    pine.position.set(px, SNOW_GROUND_Y + 0.04, pz);
    world.add(pine);
  }

  // --- Animation Updater ---
  let trainAngle = 0.6;
  const smokeAnchor = new THREE.Vector3();

  return {
    world,
    starLight,
    cottageLight,
    update(dt, elapsed, beatEnergy = 0) {
      // Soft breathing glow synced gently to music-box beat envelope
      const beatLift = beatEnergy * 0.65;
      for (let i = 0; i < fairyLights.length; i++) {
        const fl = fairyLights[i];
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * fl.speed + fl.phase);
        const harmonic = 0.75 + 0.25 * Math.sin(elapsed * 1.1 + i * 0.45);
        fl.mat.emissiveIntensity = 0.68 + pulse * 0.44 + beatLift * harmonic;
      }

      // Gentle star topper rotation & soft beat-synced halo
      starGroup.rotation.y = elapsed * 0.48;
      starMat.emissiveIntensity = 1.42 + beatEnergy * 0.45;
      starLight.intensity = 1.25 + Math.sin(elapsed * 0.9) * 0.10 + beatEnergy * 0.35;

      // Advance miniature train along brass circular track
      trainAngle += dt * 0.42;
      const lx = Math.cos(trainAngle) * trackRadius;
      const lz = Math.sin(trainAngle) * trackRadius;
      locoMesh.position.set(lx, trackY, lz);
      locoMesh.rotation.y = -trainAngle;

      const coachAngle = trainAngle - 0.25;
      coachMesh.position.set(Math.cos(coachAngle) * trackRadius, trackY, Math.sin(coachAngle) * trackRadius);
      coachMesh.rotation.y = -coachAngle;

      // Update chimney smoke puffs
      for (const p of smokePuffs) {
        p.life += dt * 0.28;
        if (p.life >= 1) {
          p.life -= 1;
        }
        const t = p.life;
        p.sprite.position.set(
          smokeOrigin.x + p.driftX * t * 2.2 + Math.sin(elapsed * 1.6 + t * 5) * 0.03,
          smokeOrigin.y + t * 0.85,
          smokeOrigin.z + p.driftZ * t * 2.2
        );
        const s = 0.07 + t * 0.18;
        p.sprite.scale.set(s, s, 1);
        p.mat.opacity = Math.sin(t * Math.PI) * 0.20;
      }

      // Update train stack steam puffs
      smokeAnchor.set(
        Math.cos(trainAngle + 0.06) * trackRadius,
        trackY + 0.20,
        Math.sin(trainAngle + 0.06) * trackRadius
      );
      for (const tp of trainSteamPuffs) {
        tp.life += dt * 0.9;
        if (tp.life >= 1) {
          tp.life -= 1;
          tp.origin.copy(smokeAnchor);
        }
        const t = tp.life;
        tp.sprite.position.set(
          tp.origin.x,
          tp.origin.y + t * 0.34,
          tp.origin.z
        );
        const s = 0.045 + t * 0.13;
        tp.sprite.scale.set(s, s, 1);
        tp.mat.opacity = Math.sin(t * Math.PI) * 0.24;
      }
    },
  };
}
