import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ── procedural textures ───────────────────────────────────────────── */

function hash2(x, y) {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function makeValueNoise(size, cells, octaves) {
  const grids = [];
  for (let o = 0; o < octaves; o++) {
    const n = cells * (1 << o);
    const g = new Float32Array((n + 1) * (n + 1));
    for (let i = 0; i < g.length; i++) g[i] = Math.random();
    grids.push({ n, g });
  }
  const data = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0;
      let amp = 0.55;
      let total = 0;
      for (const { n, g } of grids) {
        const fx = (x / size) * n;
        const fy = (y / size) * n;
        const x0 = Math.floor(fx) % n;
        const y0 = Math.floor(fy) % n;
        const x1 = (x0 + 1) % n;
        const y1 = (y0 + 1) % n;
        let tx = fx - Math.floor(fx);
        let ty = fy - Math.floor(fy);
        tx = tx * tx * (3 - 2 * tx);
        ty = ty * ty * (3 - 2 * ty);
        const a = g[y0 * (n + 1) + x0];
        const b = g[y0 * (n + 1) + x1];
        const c = g[y1 * (n + 1) + x0];
        const d = g[y1 * (n + 1) + x1];
        v += amp * ((a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty);
        total += amp;
        amp *= 0.5;
      }
      v /= total;
      const grain = (Math.random() - 0.5) * 0.055;
      data[y * size + x] = Math.max(0, Math.min(255, Math.floor((0.5 + (v - 0.5) * 0.75 + grain) * 255)));
    }
  }
  return { data, size };
}

function makeNoiseTexture(renderer, size = 256, cells = 5, octaves = 4) {
  const { data } = makeValueNoise(size, cells, octaves);
  const texture = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.needsUpdate = true;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function makeBrushedTexture(renderer, size = 256) {
  const data = new Uint8Array(size * size);
  const rows = new Float32Array(size);
  for (let y = 0; y < size; y++) rows[y] = Math.random();
  for (let y = 0; y < size; y++) {
    const smooth = (rows[y] * 0.6 + rows[(y + 1) % size] * 0.2 + rows[(y + size - 1) % size] * 0.2);
    for (let x = 0; x < size; x++) {
      const streak = Math.sin((x / size) * Math.PI * 2 * 26 + y * 0.12) * 0.06;
      const v = 0.5 + (smooth - 0.5) * 0.5 + streak + (Math.random() - 0.5) * 0.04;
      data[y * size + x] = Math.max(0, Math.min(255, Math.floor(v * 255)));
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.needsUpdate = true;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/* ── material library ──────────────────────────────────────────────── */

export function createMaterials(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envMap = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
  if (envScene.dispose) envScene.dispose();

  const grain = makeNoiseTexture(renderer, 256, 4, 5);
  const fineGrain = makeNoiseTexture(renderer, 256, 16, 3);
  const brushed = makeBrushedTexture(renderer);

  const mats = {};

  mats.stoneDark = new THREE.MeshStandardMaterial({
    color: 0x1d1f24,
    roughness: 0.84,
    metalness: 0.1,
    bumpMap: grain,
    bumpScale: 0.06,
    roughnessMap: grain,
    envMapIntensity: 0.55,
  });

  mats.stoneMatte = new THREE.MeshStandardMaterial({
    color: 0x1a1c21,
    roughness: 0.96,
    metalness: 0.02,
    bumpMap: grain,
    bumpScale: 0.05,
    envMapIntensity: 0.25,
  });

  mats.stoneDeep = new THREE.MeshStandardMaterial({
    color: 0x101216,
    roughness: 0.9,
    metalness: 0.08,
    bumpMap: grain,
    bumpScale: 0.04,
    envMapIntensity: 0.4,
  });

  mats.ivory = new THREE.MeshStandardMaterial({
    color: 0x968b76,
    roughness: 0.95,
    metalness: 0.02,
    bumpMap: fineGrain,
    bumpScale: 0.045,
    roughnessMap: grain,
    envMapIntensity: 0.32,
  });

  mats.ivoryBright = new THREE.MeshStandardMaterial({
    color: 0xa89d88,
    roughness: 0.93,
    metalness: 0.02,
    bumpMap: fineGrain,
    bumpScale: 0.04,
    envMapIntensity: 0.36,
  });

  mats.stoneMid = new THREE.MeshStandardMaterial({
    color: 0x35383f,
    roughness: 0.72,
    metalness: 0.22,
    bumpMap: grain,
    bumpScale: 0.04,
    envMapIntensity: 0.55,
  });

  mats.ivoryShade = new THREE.MeshStandardMaterial({
    color: 0x857b6b,
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.25,
  });

  mats.wainscot = new THREE.MeshStandardMaterial({
    color: 0x17191d,
    roughness: 0.7,
    metalness: 0.14,
    bumpMap: grain,
    bumpScale: 0.03,
    envMapIntensity: 0.5,
  });

  mats.bronze = new THREE.MeshStandardMaterial({
    color: 0x8d5d31,
    roughness: 0.34,
    metalness: 0.96,
    roughnessMap: brushed,
    envMapIntensity: 1.3,
  });

  mats.bronzeBright = new THREE.MeshStandardMaterial({
    color: 0xc08a51,
    roughness: 0.2,
    metalness: 1.0,
    envMapIntensity: 1.7,
  });

  mats.iron = new THREE.MeshStandardMaterial({
    color: 0x0e1014,
    roughness: 0.46,
    metalness: 0.82,
    roughnessMap: brushed,
    envMapIntensity: 0.9,
  });

  mats.floor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.48,
    metalness: 0.14,
    bumpMap: fineGrain,
    bumpScale: 0.02,
    envMapIntensity: 0.55,
  });

  mats.floorHall = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.16,
    envMapIntensity: 0.7,
  });

  mats.ceiling = new THREE.MeshStandardMaterial({
    color: 0x7c7365,
    roughness: 0.96,
    metalness: 0.02,
    side: THREE.DoubleSide,
    shadowSide: THREE.DoubleSide,
    bumpMap: grain,
    bumpScale: 0.03,
    envMapIntensity: 0.3,
  });

  mats.glow = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xff8438).multiplyScalar(1.9),
    toneMapped: true,
  });

  mats.glowHot = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffcf9c).multiplyScalar(2.4),
    toneMapped: true,
  });

  mats.glowCool = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0x7fa4cc).multiplyScalar(0.9),
    toneMapped: true,
  });

  mats.glowDim = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xff8a46).multiplyScalar(0.75),
    toneMapped: true,
  });

  mats.glass = new THREE.MeshPhysicalMaterial({
    color: 0x0a1016,
    metalness: 0.15,
    roughness: 0.05,
    transparent: true,
    opacity: 0.2,
    envMapIntensity: 2.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  mats.fabricRust = new THREE.MeshStandardMaterial({
    color: 0x6c3223,
    roughness: 0.95,
    metalness: 0,
    bumpMap: fineGrain,
    bumpScale: 0.05,
    envMapIntensity: 0.2,
  });

  mats.fabricBlue = new THREE.MeshStandardMaterial({
    color: 0x2c3b4a,
    roughness: 0.95,
    metalness: 0,
    envMapIntensity: 0.2,
  });

  mats.wood = new THREE.MeshStandardMaterial({
    color: 0x3a2a1f,
    roughness: 0.6,
    metalness: 0.05,
    bumpMap: brushed,
    bumpScale: 0.03,
    envMapIntensity: 0.5,
  });

  mats.mirror = new THREE.MeshPhysicalMaterial({
    color: 0x070a0e,
    metalness: 0.9,
    roughness: 0.055,
    envMapIntensity: 2.8,
  });

  mats.blackMatte = new THREE.MeshStandardMaterial({
    color: 0x090a0c,
    roughness: 0.92,
    metalness: 0.0,
  });

  // shadows
  for (const key of ['stoneDeep', 'wainscot', 'iron', 'blackMatte']) {
    mats[key].userData.noShadow = true;
  }

  return { mats, envMap, textures: { grain, fineGrain, brushed } };
}
