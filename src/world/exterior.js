import * as THREE from 'three';
import { makeArchFrameGeometry } from './geom.js';
import { makeGlowSpriteTexture } from './sky.js';

/**
 * Impossible skyline visible only through the great windows.
 * All of it is real geometry sitting outside the building envelope.
 */
export function buildExterior(scene, builder, mats) {
  let seed = 918273;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const windowGrid = (x, z, w, h, y, faceDir = -1) => {
    const cols = Math.max(1, Math.floor(w / 2.2));
    const rows = Math.max(1, Math.floor(h / 3.2));
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if (rnd() < 0.55) continue;
        const wx = x - w / 2 + (i + 0.5) * (w / cols);
        const wy = y - h / 2 + (j + 0.5) * (h / rows);
        const warm = rnd() < 0.72;
        const g = new THREE.BoxGeometry(0.7, 1.05, 0.1);
        builder.addAt(g, warm ? mats.glowDim : mats.glowCool, wx, wy, z + faceDir * 0.06, 0, 0, 0);
      }
    }
  };

  /* ── south: the inverted city ─────────────────────────────────── */
  for (let i = 0; i < 9; i++) {
    const x = 14 + i * 11 + rnd() * 6;
    const z = 92 + rnd() * 55;
    const w = 6 + rnd() * 8;
    const h = 18 + rnd() * 34;
    const slabY = 58 + rnd() * 26;
    // floating platform slab
    builder.box(mats.stoneDeep, w + 7, 2.4, w + 1.5, x, slabY, z);
    builder.box(mats.bronze, w + 7.3, 0.18, w + 1.8, x, slabY + 1.28, z);
    // hanging tower
    builder.box(mats.stoneDeep, w, h, w * 0.8, x, slabY - 1.2 - h / 2, z);
    builder.box(mats.bronze, w + 0.8, 0.5, w * 0.8 + 0.8, x, slabY - 1.6, z);
    builder.box(mats.stoneDeep, w * 0.4, h * 0.35, w * 0.4, x + w * 0.22, slabY - h - 1.2 - h * 0.17, z);
    windowGrid(x, z - w * 0.4 - 0.05, w * 0.72, h * 0.72, slabY - 1.6 - h * 0.4, -1);
    // inverted brace
    if (i % 2 === 0) {
      builder.tube(mats.bronze, new THREE.Vector3(x - w / 2, slabY - 2, z), new THREE.Vector3(x - w / 2 - 6, slabY + 12, z - 3), 0.18, 6);
    }
  }

  // a colossal ruined arch to the south
  builder.addAt(makeArchFrameGeometry(22, 16, 2.2, 3.4, 40), mats.stoneDeep, 34, 34, 128, 0, 0.25, 0.06);
  builder.addAt(makeArchFrameGeometry(22, 16, 0.5, 3.5, 40), mats.bronze, 34, 34, 128.2, 0, 0.25, 0.06);

  // broken suspended walkway
  for (let i = 0; i < 12; i++) {
    const x = 78 + i * 2.4;
    const y = 52 - i * 1.4 + Math.sin(i * 0.7) * 2;
    builder.box(mats.stoneDeep, 2.4, 0.45, 4.2, x, y, 96 + i * 0.8, 0.08);
  }

  // floating rings
  builder.torus(mats.bronze, 17, 0.45, 96, 72, 152, 0.6, 0.2, 0.4, Math.PI * 2, 64);
  builder.torus(mats.stoneDeep, 27, 1.2, 12, 88, 176, 0.3, -0.4, 0.2, Math.PI * 2, 64);

  // luminous south sun
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(24, 48, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffcf9a).multiplyScalar(1.5), fog: false })
  );
  sun.position.set(58, 82, 262);
  scene.add(sun);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowSpriteTexture(),
    color: 0xffb27a,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  sunGlow.position.copy(sun.position);
  sunGlow.scale.setScalar(190);
  scene.add(sunGlow);

  /* ── north: the suspended necropolis ──────────────────────────── */
  for (let i = 0; i < 7; i++) {
    const x = 30 + i * 13 + rnd() * 6;
    const z = -82 - rnd() * 70;
    const w = 7 + rnd() * 10;
    const h = 6 + rnd() * 10;
    const y = 26 + rnd() * 36;
    builder.boxR(mats.stoneDeep, w, h, w * 1.4, x, y, z, 0.12 * (rnd() - 0.5), rnd() * 0.6, 0.08 * (rnd() - 0.5));
    builder.box(mats.bronze, w + 0.3, 0.14, w * 1.4 + 0.3, x, y + h / 2, z);
    windowGrid(x, z + w * 0.7 + 0.06, w * 0.8, h * 0.7, y, 1);
    if (i % 2 === 0) {
      builder.tube(mats.iron, new THREE.Vector3(x + 3, y - 2, z), new THREE.Vector3(x + 8, y - 24, z + 4), 0.22, 6);
    }
  }

  builder.addAt(makeArchFrameGeometry(18, 12, 1.6, 2.6, 40), mats.stoneDeep, 92, 20, -104, 0, -0.28, -0.05);
  builder.torus(mats.bronze, 24, 0.6, 112, 56, -158, 0.8, 0.35, 0.3, Math.PI * 2, 64);

  // distant cold star
  const coldStar = new THREE.Mesh(
    new THREE.SphereGeometry(12, 40, 28),
    new THREE.MeshBasicMaterial({ color: 0x9fc4e6, fog: false })
  );
  coldStar.position.set(74, 66, -214);
  scene.add(coldStar);
  const coldGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowSpriteTexture(),
    color: 0x9fc8ef,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  coldGlow.position.copy(coldStar.position);
  coldGlow.scale.setScalar(120);
  scene.add(coldGlow);

  // suspended monolith directly outside the north windows
  builder.boxR(mats.stoneDeep, 10, 30, 6, 48, 18, -74, 0, 0.3, 0.1);
  builder.torus(mats.bronze, 7, 0.18, 48, 34, -74, 0.2, 0.3, 0.1, Math.PI * 2, 48);
  for (let i = 0; i < 5; i++) {
    builder.box(mats.glowDim, 0.5, 0.9, 0.1, 43 + rnd() * 10, 8 + rnd() * 20, -70.9, 0);
  }
}
