import * as THREE from 'three';

/* ── sky dome ─────────────────────────────────────────────────────── */

const domeVert = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
  }
`;

const domeFrag = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uPlanetDir;
  varying vec3 vDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                   mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                   mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = mix(uHorizon, uTop, smoothstep(-0.08, 0.66, h));

    // low warm band — distant dusk
    float band = exp(-pow((h - 0.02) / 0.115, 2.0));
    col += uGlow * band * 0.55;

    // nebular clouds
    float n = noise3(d * 5.5) * 0.55 + noise3(d * 13.0) * 0.3;
    float cloudBand = smoothstep(-0.04, 0.22, h) * (1.0 - smoothstep(0.35, 0.85, h));
    col += vec3(0.055, 0.045, 0.075) * n * cloudBand;

    // subtle halo around planet direction
    float pd = max(0.0, dot(d, normalize(uPlanetDir)));
    col += vec3(0.11, 0.065, 0.04) * pow(pd, 9.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;

/* ── planet shader ────────────────────────────────────────────────── */

const planetVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vPosW = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPosW, 1.0);
  }
`;

const planetFrag = /* glsl */ `
  uniform vec3 uShadow;
  uniform vec3 uLight;
  uniform vec3 uBandA;
  uniform vec3 uBandB;
  uniform vec3 uBandC;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float lat = uv.y;
    float swirl = fbm(vec2(uv.x * 18.0, uv.y * 5.0)) * 0.45;
    float bands = sin((lat + swirl * 0.12) * 62.0) * 0.5 + 0.5;
    float bands2 = sin((lat + swirl * 0.2) * 23.0 + 1.7) * 0.5 + 0.5;
    float fine = fbm(vec2(uv.x * 44.0, uv.y * 26.0));

    vec3 col = mix(uBandA, uBandB, smoothstep(0.15, 0.85, bands));
    col = mix(col, uBandC, smoothstep(0.5, 1.0, bands2) * 0.65);
    col *= 0.82 + fine * 0.36;
    col = mix(col, vec3(0.72, 0.62, 0.48), smoothstep(0.72, 0.95, abs(lat - 0.5) * 2.0) * 0.35);

    vec3 n = normalize(vNormalW);
    float diff = clamp(dot(n, normalize(uLight)), 0.0, 1.0);
    float terminator = smoothstep(-0.1, 0.38, diff);
    col *= 0.16 + 0.92 * terminator;

    // atmospheric rim lit from the light side
    vec3 viewDir = normalize(cameraPosition - vPosW);
    float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 3.2);
    float litRim = smoothstep(-0.25, 0.5, dot(n, normalize(uLight)));
    col += vec3(0.9, 0.48, 0.24) * rim * (0.25 + litRim * 0.75);

    // faint shadow side haze
    col += uShadow * (1.0 - terminator) * 0.35;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const ringVert = /* glsl */ `
  varying vec3 vLocal;
  void main() {
    vLocal = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ringFrag = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uInner;
  uniform float uOuter;
  varying vec3 vLocal;
  void main() {
    float r = length(vLocal.xy);
    float t = (r - uInner) / (uOuter - uInner);
    if (t < 0.0 || t > 1.0) discard;
    float radial = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.86, 1.0, t));
    float bands = 0.55 + 0.45 * sin(t * 92.0) * sin(t * 23.0 + 1.3);
    float gap = smoothstep(0.47, 0.5, t) * (1.0 - smoothstep(0.53, 0.56, t));
    float alpha = radial * bands * (0.5 - gap * 0.35);
    vec3 col = mix(uColorA, uColorB, t);
    gl_FragColor = vec4(col, alpha * 0.62);
  }
`;

function makeStars(count = 2600) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const u = Math.random();
    const phi = Math.acos(Math.pow(u, 0.55)); // bias above horizon
    const r = 398;
    v.set(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
    v.y = Math.abs(v.y) * 0.92 + 0.06;
    v.normalize().multiplyScalar(r);
    positions[i * 3] = v.x;
    positions[i * 3 + 1] = v.y + 20;
    positions[i * 3 + 2] = v.z;
    sizes[i] = Math.random() < 0.06 ? 2.6 + Math.random() * 1.4 : 0.7 + Math.random() * 1.3;
    phases[i] = Math.random() * 100;
    const warm = Math.random();
    colors[i * 3] = 0.75 + warm * 0.25;
    colors[i * 3 + 1] = 0.8 + warm * 0.14;
    colors[i * 3 + 2] = 1.0 - warm * 0.18;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  g.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize;
        vColor = aColor;
        vAlpha = 0.55 + 0.45 * sin(uTime * 0.6 + aPhase);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.02, d) * vAlpha;
        gl_FragColor = vec4(vColor, a);
      }
    `,
  });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  points.position.y = 0;
  return { points, material: mat };
}

export function makeGlowSpriteTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.18, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.55, 'rgba(255,255,255,0)');
  g.addColorStop(0.72, 'rgba(255,220,180,0.22)');
  g.addColorStop(0.86, 'rgba(255,160,90,0.10)');
  g.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSky(scene) {
  const group = new THREE.Group();
  group.name = 'sky';

  const planetDir = new THREE.Vector3(80, 320, -140);
  const dirNorm = planetDir.clone().normalize();

  const domeUniforms = {
    uTop: { value: new THREE.Color(0x05080f) },
    uHorizon: { value: new THREE.Color(0x1a2330) },
    uGlow: { value: new THREE.Color(0x6b3a22) },
    uPlanetDir: { value: dirNorm },
  };

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(420, 48, 36),
    new THREE.ShaderMaterial({
      uniforms: domeUniforms,
      vertexShader: domeVert,
      fragmentShader: domeFrag,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  dome.position.y = 20;
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  group.add(dome);

  const stars = makeStars(2800);
  group.add(stars.points);

  // ── gas giant
  const planetRadius = 56;
  const planetGeo = new THREE.SphereGeometry(planetRadius, 96, 64);
  const planetMat = new THREE.ShaderMaterial({
    uniforms: {
      uShadow: { value: new THREE.Color(0x101828) },
      uLight: { value: new THREE.Vector3(-0.55, 0.45, 0.7).normalize() },
      uBandA: { value: new THREE.Color(0x9a6a44) },
      uBandB: { value: new THREE.Color(0xd8b98c) },
      uBandC: { value: new THREE.Color(0x5d4a3c) },
    },
    vertexShader: planetVert,
    fragmentShader: planetFrag,
    fog: false,
  });
  const planet = new THREE.Mesh(planetGeo, planetMat);
  planet.position.copy(planetDir);
  planet.rotation.z = 0.22;
  planet.frustumCulled = false;
  group.add(planet);

  // rings
  const ringInner = planetRadius * 1.35;
  const ringOuter = planetRadius * 2.15;
  const ringMat = new THREE.ShaderMaterial({
    uniforms: {
      uColorA: { value: new THREE.Color(0x8a725a) },
      uColorB: { value: new THREE.Color(0xc9a878) },
      uInner: { value: ringInner },
      uOuter: { value: ringOuter },
    },
    vertexShader: ringVert,
    fragmentShader: ringFrag,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.NormalBlending,
    fog: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(ringInner, ringOuter, 160, 1), ringMat);
  ring.position.copy(planet.position);
  ring.rotation.set(-Math.PI / 2 + 0.62, 0.1, 0.12);
  ring.frustumCulled = false;
  group.add(ring);

  // halo sprite
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowSpriteTexture(),
    color: 0xffb47a,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    fog: false,
  }));
  halo.position.copy(planet.position);
  halo.scale.setScalar(planetRadius * 3.4);
  halo.renderOrder = 5;
  group.add(halo);

  // ── horizon moon
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(17, 48, 32),
    new THREE.MeshBasicMaterial({ color: 0x9ba4ae, fog: false })
  );
  moon.position.set(-290, 128, -250);
  group.add(moon);

  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowSpriteTexture(),
    color: 0x9db4d0,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    fog: false,
  }));
  moonGlow.position.copy(moon.position);
  moonGlow.scale.setScalar(150);
  moonGlow.renderOrder = 4;
  group.add(moonGlow);

  scene.add(group);

  return {
    group,
    planet,
    ring,
    update(t) {
      stars.material.uniforms.uTime.value = t;
      planet.rotation.y = t * 0.006;
      ring.rotation.z = 0.12 + t * 0.001;
      domeUniforms.uGlow.value.setHex(0x6b3a22);
    },
  };
}
