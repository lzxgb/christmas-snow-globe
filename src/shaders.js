import * as THREE from 'three';

/**
 * Custom GLSL Sky & Aurora Borealis Dome Shader.
 */
export function createAuroraSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSkyTop: { value: new THREE.Color('#04091c') },
      uSkyHorizon: { value: new THREE.Color('#0f2347') },
      uAuroraA: { value: new THREE.Color('#2ef2b8') },
      uAuroraB: { value: new THREE.Color('#5a8cff') },
      uAuroraIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyHorizon;
      uniform vec3 uAuroraA;
      uniform vec3 uAuroraB;
      uniform float uAuroraIntensity;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.02;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uSkyHorizon, uSkyTop, pow(h, 0.72));

        // Twinkling procedural starfield in upper hemisphere
        if (dir.y > -0.1) {
          vec2 starUv = dir.xz / (dir.y + 0.45) * 42.0;
          vec2 cell = floor(starUv);
          vec2 local = fract(starUv) - 0.5;
          float rnd = hash(cell);
          if (rnd > 0.965) {
            float d = length(local);
            float twinkle = 0.78 + 0.22 * sin(uTime * (0.55 + rnd * 1.2) + rnd * 60.0);
            float star = smoothstep(0.18, 0.0, d) * twinkle * smoothstep(-0.08, 0.25, dir.y);
            col += mix(vec3(0.8, 0.9, 1.0), vec3(1.0, 0.92, 0.75), fract(rnd * 17.3)) * star * 1.05;
          }
        }

        // Flowing Aurora Borealis ribbons
        if (dir.y > 0.02) {
          vec2 uv = dir.xz / (dir.y + 0.35);
          float t = uTime * 0.14;
          float n1 = fbm(uv * 1.35 + vec2(t, -t * 0.6));
          float n2 = fbm(uv * 2.2 - vec2(t * 0.7, n1 * 1.4));
          float ribbon = smoothstep(0.46, 0.82, n2) * smoothstep(0.02, 0.34, dir.y) * smoothstep(0.92, 0.25, dir.y);
          vec3 auroraCol = mix(uAuroraA, uAuroraB, clamp(n1 * 1.3, 0.0, 1.0));
          col += auroraCol * ribbon * 0.85 * uAuroraIntensity;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Inner crystal rim-fresnel highlight shell for the glass dome.
 */
export function createGlassRimMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uRimColor: { value: new THREE.Color('#a6dcff') },
      uWarmColor: { value: new THREE.Color('#ffdca3') },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRimColor;
      uniform vec3 uWarmColor;
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 4.8);
        float shimmer = 0.88 + 0.12 * sin(vLocalPos.y * 2.4 + uTime * 0.6);
        vec3 col = mix(uRimColor, uWarmColor, smoothstep(0.4, -1.6, vLocalPos.y) * 0.35);
        float alpha = fresnel * 0.18 * shimmer;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Pure GPU Vertex+Fragment ShaderMaterial for interior globe snow & stardust.
 * Zero CPU per-frame position updates: driven purely by uTime (with event-stamped shake burst).
 */
export function createGpuInteriorSnowMaterial({ centerY, safeRadius, groundY }) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uShakeTime: { value: -100 },
      uShakeStrength: { value: 0 },
      uSpeedMul: { value: 1.0 },
      uCenterY: { value: centerY },
      uSafeRadius: { value: safeRadius },
      uGroundY: { value: groundY },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aAlpha;

      uniform float uTime;
      uniform float uShakeTime;
      uniform float uShakeStrength;
      uniform float uSpeedMul;
      uniform float uCenterY;
      uniform float uSafeRadius;
      uniform float uGroundY;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float t = uTime * uSpeedMul;
        float topY = uCenterY + uSafeRadius;
        float span = topY - uGroundY;

        // Calm continuous downward snowfall wrapped seamlessly
        float fallOffset = mod((position.y - uGroundY) - t * aSeed.y, span);
        float y = uGroundY + fallOffset;

        // Gentle wind sway
        float swayX = sin(uTime * 0.85 + aSeed.x + y * 1.4) * 0.14;
        float swayZ = cos(uTime * 0.72 + aSeed.z + y * 1.2) * 0.14;
        vec3 pos = vec3(position.x + swayX, y, position.z + swayZ);

        // Shake impulse envelope (decays smoothly back to calm snowfall)
        float shakeAge = max(0.0, uTime - uShakeTime);
        float shakeEnv = uShakeStrength * exp(-shakeAge * 1.05);
        if (shakeEnv > 0.005) {
          float swirlAng = shakeEnv * (2.6 + aSeed.z * 0.35) * (0.4 + 0.6 * sin(shakeAge * 1.8 + aSeed.x));
          float c = cos(swirlAng);
          float s = sin(swirlAng);
          vec2 rotated = mat2(c, -s, s, c) * pos.xz;
          pos.xz = rotated + vec2(
            sin(shakeAge * 4.2 + aSeed.x * 1.7),
            cos(shakeAge * 3.8 + aSeed.z * 1.9)
          ) * shakeEnv * 0.38;
          pos.y += shakeEnv * (0.55 + 0.95 * abs(sin(shakeAge * 2.5 + aSeed.x)));
        }

        // Constrain particles strictly inside the spherical glass dome above the snow ground
        vec3 rel = pos - vec3(0.0, uCenterY, 0.0);
        float dist = length(rel);
        if (dist > uSafeRadius) {
          float shellR = uSafeRadius * (0.70 + 0.27 * fract(aSeed.x * 0.173 + aSeed.z * 0.311));
          rel = normalize(rel) * shellR;
          pos = vec3(0.0, uCenterY, 0.0) + rel;
        }
        pos.y = max(pos.y, uGroundY + 0.05);

        // Soft fade at top/bottom cycle seam
        float normH = clamp((pos.y - uGroundY) / span, 0.0, 1.0);
        float edgeFade = smoothstep(0.0, 0.08, normH) * smoothstep(1.0, 0.88, normH);

        vColor = aColor;
        vAlpha = aAlpha * (0.35 + 0.65 * edgeFade);

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (185.0 / max(0.5, -mvPosition.z)), 1.5, 42.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float softEdge = smoothstep(0.5, 0.10, d);
        float brightCore = smoothstep(0.26, 0.0, d) * 0.45;
        float alpha = (softEdge + brightCore) * vAlpha;
        gl_FragColor = vec4(vColor, min(alpha, 1.0));
      }
    `,
  });
}

/**
 * Pure GPU Vertex+Fragment ShaderMaterial for exterior atmospheric snowfall.
 */
export function createGpuExteriorSnowMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSpeedMul: { value: 1.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aAlpha;

      uniform float uTime;
      uniform float uSpeedMul;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float t = uTime * uSpeedMul;
        float minY = -3.8;
        float span = 13.5;
        float y = minY + mod((position.y - minY) - t * aSeed.y, span);
        float x = position.x + sin(uTime * 0.65 + aSeed.x) * 0.55;
        float z = position.z + cos(uTime * 0.52 + aSeed.z) * 0.42;

        float normH = (y - minY) / span;
        float fade = smoothstep(0.0, 0.10, normH) * smoothstep(1.0, 0.85, normH);

        vColor = aColor;
        vAlpha = aAlpha * fade;

        vec4 mvPosition = modelViewMatrix * vec4(x, y, z, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (195.0 / max(0.5, -mvPosition.z)), 1.5, 44.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.08, d);
        gl_FragColor = vec4(vColor, soft * vAlpha);
      }
    `,
  });
}
