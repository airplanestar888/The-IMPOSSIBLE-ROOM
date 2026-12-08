import * as THREE from 'three';
import { L } from './layout.js';
import {
  makeWallGeometry,
  makeArchFrameGeometry,
  addDoor,
  addWallLamp,
} from './geom.js';
import { addTiledFloor } from './StaticBuilder.js';

export function buildVestibule({ scene, builder, collision, mats }) {
  const X = 8;
  const Z0 = 33.4;
  const Z1 = 56;
  const H = 16;

  addTiledFloor(builder, mats.floor, {
    minX: -X, maxX: X, minZ: 32, maxZ: Z1, y: 0, tile: 3.2, gap: 0.05,
    base: [0.13, 0.138, 0.158], variance: 0.012, warmChance: 0.05,
  });

  // red carpet toward the chamber
  builder.box(mats.fabricRust, 3.6, 0.025, 20.5, 0, 0.03, 44.5);
  builder.box(mats.bronze, 3.7, 0.012, 0.06, 0, 0.045, 34.3);
  builder.box(mats.bronze, 3.7, 0.012, 0.06, 0, 0.045, 54.7);
  builder.box(mats.bronze, 0.05, 0.012, 20.5, 1.83, 0.043, 44.5);
  builder.box(mats.bronze, 0.05, 0.012, 20.5, -1.83, 0.043, 44.5);

  // facing wall to the chamber
  const face = makeWallGeometry(16, H, 0.25, [{ x: 0, width: 10, spring: 9 }], 32);
  builder.addAt(face, mats.ivory, 0, 0, Z0, 0, 0, 0);
  builder.addAt(makeArchFrameGeometry(10, 9, 0.65, 0.6, 36), mats.stoneDark, 0, 0, Z0 + 0.28, 0, 0, 0);
  builder.addAt(makeArchFrameGeometry(10, 9, 0.12, 0.7, 36), mats.bronze, 0, 0, Z0 + 0.3, 0, 0, 0);

  // side walls
  for (const s of [-1, 1]) {
    const wall = makeWallGeometry(Z1 - Z0, H, 0.8, []);
    builder.addAt(wall, mats.ivory, s * X, 0, (Z0 + Z1) / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
    builder.box(mats.wainscot, 0.16, 3.0, Z1 - Z0, s * (X - 0.08), 1.5, (Z0 + Z1) / 2);
    builder.box(mats.bronze, 0.22, 0.05, Z1 - Z0, s * (X - 0.08), 3.02, (Z0 + Z1) / 2);
    builder.box(mats.stoneDeep, 0.02, 2.7, 0.035, s * (X - 0.17), 1.4, 40);
    builder.box(mats.stoneDeep, 0.02, 2.7, 0.035, s * (X - 0.17), 1.4, 47);
    // pilasters
    builder.box(mats.ivory, 0.5, 12, 1.1, s * (X - 0.25), 6, 40);
    builder.box(mats.ivory, 0.5, 12, 1.1, s * (X - 0.25), 6, 50);
    builder.box(mats.stoneDark, 0.7, 0.5, 1.4, s * (X - 0.25), 0.25, 40);
    builder.box(mats.stoneDark, 0.7, 0.5, 1.4, s * (X - 0.25), 0.25, 50);
  }

  // south end wall + monumental doors
  const south = makeWallGeometry(16, H, 0.8, []);
  builder.addAt(south, mats.ivory, 0, 0, Z1, 0, Math.PI, 0);
  builder.box(mats.wainscot, 16, 3.0, 0.16, 0, 1.5, Z1 - 0.08);
  builder.box(mats.bronze, 16, 0.05, 0.22, 0, 3.02, Z1 - 0.08);
  addDoor(builder, mats, { x: 0, y: 0.7, z: Z1 - 0.3, ry: Math.PI, width: 6.0, height: 9.6, glow: true, frameDepth: 0.9 });
  builder.box(mats.stoneDark, 8.4, 0.45, 2.4, 0, 0.22, Z1 - 1.2);
  builder.box(mats.stoneDark, 7.6, 0.24, 1.9, 0, 0.56, Z1 - 1.2);
  builder.box(mats.bronze, 8.45, 0.05, 2.45, 0, 0.44, Z1 - 1.2);
  // door lintel crest
  builder.torus(mats.bronze, 1.0, 0.05, 0, 11.6, Z1 - 0.32, 0, 0, 0, Math.PI * 2, 40);
  builder.addAt(new THREE.SphereGeometry(0.14, 12, 10), mats.glowHot, 0, 11.6, Z1 - 0.38);

  // ceiling
  builder.box(mats.ceiling, 16.4, 0.25, Z1 - Z0, 0, H, (Z0 + Z1) / 2);
  for (const z of [38.5, 44.5, 50.5]) {
    builder.box(mats.ivory, 16, 0.6, 0.5, 0, H - 0.45, z);
  }
  builder.box(mats.ivory, 0.6, 0.6, Z1 - Z0, 0, H - 0.45, (Z0 + Z1) / 2);
  builder.torus(mats.bronze, 2.6, 0.09, 0, H - 0.75, 44.5, -Math.PI / 2, 0, 0, Math.PI * 2, 64);
  builder.disc(mats.glowDim, 2.35, 0, H - 0.73, 44.5, 64);
  builder.ring(mats.bronze, 0.8, 1.0, 0, H - 0.74, 44.5, 48);

  // sconces
  for (const [z, ry] of [[38, Math.PI / 2], [50, Math.PI / 2]]) {
    addWallLamp(builder, mats, { x: -X + 0.1, y: 5.4, z, ry, height: 1.1 });
  }
  for (const [z, ry] of [[38, -Math.PI / 2], [50, -Math.PI / 2]]) {
    addWallLamp(builder, mats, { x: X - 0.1, y: 5.4, z, ry, height: 1.1 });
  }

  /* ── collision ─────────────────────────────────────────────────── */
  collision.addBox(-X, -1, 32, X, 0.02, Z1);
  collision.addBox(-X, H, 32, X, H + 2, Z1);
  collision.addBox(-X - 0.9, 0, Z0, -X, H, Z1);
  collision.addBox(X, 0, Z0, X + 0.9, H, Z1);
  collision.addBox(-X, 0, Z1, X, H, Z1 + 0.8);
  // facing wall segments
  collision.addBox(-X, 0, Z0, -5, H, Z0 + 0.35);
  collision.addBox(5, 0, Z0, X, H, Z0 + 0.35);
  collision.addBox(-5, 14, Z0, 5, H, Z0 + 0.35);

  /* ── lighting ──────────────────────────────────────────────────── */
  const lights = {};
  lights.a = new THREE.PointLight(0xffa76f, 300, 15, 2);
  lights.a.position.set(0, H - 2.4, 44.5);
  scene.add(lights.a);
  return {
    lights,
    update(t) {
      lights.a.intensity = 295 + Math.sin(t * 0.9) * 22;
    },
  };
}
