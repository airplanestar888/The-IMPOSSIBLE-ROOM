import * as THREE from 'three';
import { L } from './layout.js';
import {
  makeWallGeometry,
  makeArchFrameGeometry,
  makeArchShape,
  addWallLamp,
} from './geom.js';
import { addTiledFloor } from './StaticBuilder.js';

const HALF_W = 6;
const H = 13;
const Z_NEAR = -32;
const Z_FAR = -152;

function addCorridorBay(builder, mats, z, { mirrorNiche = false, skipNiche = false } = {}) {
  // pilasters on both walls
  for (const s of [-1, 1]) {
    const x = s * 5.72;
    builder.box(mats.ivory, 0.55, 6.6, 0.85, x, 3.9, z);
    builder.box(mats.stoneDark, 0.8, 0.6, 1.05, x, 0.3, z);
    builder.box(mats.bronze, 0.85, 0.05, 1.1, x, 0.6, z);
    builder.box(mats.stoneDark, 0.85, 0.28, 1.1, x, 7.25, z);
    builder.box(mats.bronze, 0.9, 0.05, 1.15, x, 7.1, z);
  }

  if (skipNiche) return;

  for (const s of [-1, 1]) {
    // arched blind niche
    const ry = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    const x = s * 5.965;
    const arch = new THREE.ShapeGeometry(makeArchShape(2.7, 2.9), 24);
    builder.addAt(arch, mirrorNiche ? mats.mirror : mats.stoneDeep, x, 1.5, z, 0, ry, 0);
    builder.addAt(makeArchFrameGeometry(2.7, 2.9, 0.12, 0.1, 24), mats.bronze, s * 5.9, 1.5, z, 0, ry, 0);
    if (!mirrorNiche) {
      builder.box(mats.bronze, 0.05, 3.2, 0.32, s * 5.86, 2.55, z);
      builder.box(mats.glowHot, 0.03, 2.4, 0.075, s * 5.82, 2.55, z);
      builder.box(mats.glow, 0.02, 2.7, 0.02, s * 5.8, 2.55, z - 0.15);
      builder.box(mats.bronze, 0.22, 0.07, 0.42, s * 5.82, 1.1, z);
    }
  }
}

function addReplicaSection(builder, mats, z0, z1) {
  const len = z0 - z1;
  const zc = (z0 + z1) / 2;
  addTiledFloor(builder, mats.floor, {
    minX: -HALF_W, maxX: HALF_W, minZ: z1, maxZ: z0, y: 0, tile: 3, gap: 0.05,
    base: [0.115, 0.122, 0.142], variance: 0.01, warmChance: 0.06,
  });
  for (const s of [-1, 1]) {
    const wallGeo = makeWallGeometry(len, H, 0.5, [], 6);
    builder.addAt(wallGeo, mats.ivory, s * HALF_W, 0, zc, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
    builder.box(mats.wainscot, 0.14, 2.6, len, s * (HALF_W - 0.07), 1.3, zc);
  }
  builder.box(mats.stoneDeep, 12, 0.2, len, 0, H, zc);
  builder.box(mats.bronze, 0.24, 0.015, len, 0, 0.015, zc);
  for (let z = z0 - 3; z > z1; z -= 4.5) {
    builder.torus(mats.stoneDark, 5.9, 0.14, 0, 7.1, z, 0, 0, 0, Math.PI, 28);
    builder.box(mats.glow, 0.55, 0.02, 1.6, 0, 12.88, z - 1.5);
    addCorridorBay(builder, mats, z, { skipNiche: Math.random() > 0.5 });
  }
  // a single ghost light far down the reflected hall
  builder.addAt(new THREE.SphereGeometry(0.1, 8, 8), mats.glowHot, 0, 4.4, z1 + 8);
}

export function buildCorridor({ scene, builder, collision, mats }) {
  const zc = (Z_NEAR - 0.6 + Z_FAR) / 2; // roughly -92
  const len = Math.abs(Z_FAR - (Z_NEAR - 1.4));

  /* ── floor ─────────────────────────────────────────────────────── */
  addTiledFloor(builder, mats.floor, {
    minX: -HALF_W, maxX: HALF_W, minZ: Z_NEAR - 1.4, maxZ: Z_NEAR, y: 0, tile: 3, gap: 0.05,
    base: [0.115, 0.122, 0.142], variance: 0.01, warmChance: 0.06,
  });
  addTiledFloor(builder, mats.floor, {
    minX: -HALF_W, maxX: HALF_W, minZ: Z_FAR, maxZ: Z_NEAR - 1.4, y: 0, tile: 3, gap: 0.05,
    base: [0.115, 0.122, 0.142], variance: 0.01, warmChance: 0.06,
  });

  // central bronze runner and cross bands
  builder.box(mats.bronze, 0.28, 0.014, len, 0, 0.016, zc);
  builder.box(mats.bronzeBright, 0.05, 0.008, len, 0.18, 0.02, zc);
  builder.box(mats.bronzeBright, 0.05, 0.008, len, -0.18, 0.02, zc);
  for (let z = Z_NEAR - 4; z > Z_FAR; z -= 6) {
    builder.box(mats.bronze, 11.6, 0.012, 0.07, 0, 0.016, z);
  }

  /* ── walls ─────────────────────────────────────────────────────── */
  const nearEdge = Z_NEAR - 1.4;
  const wallLen = Z_FAR - nearEdge; // negative
  const wallCenter = (nearEdge + Z_FAR) / 2;
  for (const s of [-1, 1]) {
    const wallGeo = makeWallGeometry(Math.abs(wallLen), H, 0.6, [], 6);
    builder.addAt(wallGeo, mats.ivory, s * HALF_W, 0, wallCenter, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
    // wainscot
    builder.box(mats.wainscot, 0.16, 2.6, Math.abs(wallLen), s * (HALF_W - 0.08), 1.3, wallCenter);
    builder.box(mats.bronze, 0.22, 0.05, Math.abs(wallLen), s * (HALF_W - 0.08), 2.62, wallCenter);
    // panel seams
    for (let z = nearEdge - 2; z > Z_FAR; z -= 4) {
      builder.box(mats.stoneDeep, 0.022, 2.3, 0.035, s * (HALF_W - 0.17), 1.2, z);
    }
  }

  // chamfered entrance reveals
  for (const s of [-1, 1]) {
    builder.boxR(mats.stoneDark, 0.7, 11, 4.6, s * 5.5, 5.5, Z_NEAR - 2.0, 0, s * 0.24, 0);
  }

  /* ── vault ribs / ceiling ──────────────────────────────────────── */
  builder.box(mats.stoneDeep, 12.4, 0.3, Math.abs(wallLen), 0, H + 0.05, wallCenter);
  for (let z = Z_NEAR - 4; z > Z_FAR + 2; z -= 4.5) {
    builder.torus(mats.stoneDark, 5.9, 0.16, 0, 7.05, z, 0, 0, 0, Math.PI, 32);
    builder.torus(mats.bronze, 5.75, 0.022, 0, 7.05, z + 0.1, 0, 0, 0, Math.PI, 32);
  }
  // wall spring line
  for (const s of [-1, 1]) {
    builder.box(mats.stoneDark, 0.25, 0.18, Math.abs(wallLen), s * (HALF_W - 0.12), 7.05, wallCenter);
    builder.box(mats.bronze, 0.28, 0.03, Math.abs(wallLen), s * (HALF_W - 0.12), 7.14, wallCenter);
  }

  // skylight slots
  for (let z = Z_NEAR - 12; z > Z_FAR + 5; z -= 24) {
    builder.box(mats.stoneDark, 1.2, 0.12, 2.8, 0, H - 0.06, z);
    builder.box(mats.glow, 0.85, 0.03, 2.4, 0, H - 0.14, z);
    builder.box(mats.bronze, 1.3, 0.08, 0.1, 0, H - 0.16, z - 1.35);
    builder.box(mats.bronze, 1.3, 0.08, 0.1, 0, H - 0.16, z + 1.35);
  }

  /* ── bays, niches, lamps ───────────────────────────────────────── */
  let i = 0;
  for (let z = Z_NEAR - 8; z > Z_FAR + 4; z -= 12) {
    addCorridorBay(builder, mats, z, { mirrorNiche: i % 3 === 2 });
    i++;
  }
  // wall lamps at mid-bay
  let j = 0;
  for (let z = Z_NEAR - 14; z > Z_FAR + 4; z -= 12) {
    const s = j % 2 === 0 ? 1 : -1;
    addWallLamp(builder, mats, { x: s * (HALF_W - 0.1), y: 4.6, z, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, height: 1.3 });
    j++;
  }

  /* ── freestanding portal arches ────────────────────────────────── */
  const portalZs = [-68, -104, -140];
  for (const z of portalZs) {
    builder.addAt(makeArchFrameGeometry(9.8, 5.9, 0.32, 0.5, 32), mats.stoneDark, 0, 0, z - 0.25, 0, 0, 0);
    builder.addAt(makeArchFrameGeometry(9.8, 5.9, 0.075, 0.56, 32), mats.bronze, 0, 0, z - 0.28, 0, 0, 0);
    builder.addAt(makeArchFrameGeometry(9.8, 5.9, 0.018, 0.6, 32), mats.glow, 0, 0, z - 0.29, 0, 0, 0);
    collision.addBox(-5.2, 0, z - 0.6, -4.7, 11.4, z + 0.6);
    collision.addBox(4.7, 0, z - 0.6, 5.2, 11.4, z + 0.6);
    builder.box(mats.stoneDeep, 12, 0.16, 1.2, 0, 0.08, z);
    builder.box(mats.bronze, 12, 0.015, 0.06, 0, 0.17, z - 0.55);
  }

  /* ── the mirror at the end ─────────────────────────────────────── */
  const endWall = makeWallGeometry(12, H, 0.6, [{ x: 0, width: 10.6, spring: 7.4 }], 40);
  builder.addAt(endWall, mats.stoneDark, 0, 0, Z_FAR, 0, Math.PI, 0);
  builder.addAt(makeArchFrameGeometry(10.6, 7.4, 0.35, 0.7, 40), mats.bronze, 0, 0, Z_FAR + 0.15, 0, Math.PI, 0);
  builder.addAt(makeArchFrameGeometry(10.6, 7.4, 0.05, 0.78, 40), mats.glow, 0, 0, Z_FAR + 0.16, 0, Math.PI, 0);
  // veil — the replica corridor beyond supplies the "infinite" reflection
  const veilMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a1118,
    metalness: 0.75,
    roughness: 0.04,
    transparent: true,
    opacity: 0.28,
    envMapIntensity: 3.0,
    side: THREE.DoubleSide,
  });
  const veilGeo = new THREE.ShapeGeometry(makeArchShape(10.6, 7.4), 48);
  const veil = new THREE.Mesh(veilGeo, veilMat);
  veil.position.set(0, 0, Z_FAR + 0.1);
  scene.add(veil);

  // replica corridor
  addReplicaSection(builder, mats, Z_FAR, -204);
  // final cap so the replica does not open to the void
  builder.box(mats.blackMatte, 13, H + 1, 0.5, 0, H / 2, -205);
  builder.torus(mats.bronze, 4.6, 0.08, 0, 6.2, -204.4, -Math.PI / 2, 0, 0, Math.PI * 2, 48);
  builder.addAt(new THREE.SphereGeometry(0.09, 8, 8), mats.glowHot, 0, 6.2, -204.4);

  /* ── collision shell ──────────────────────────────────────────── */
  collision.addBox(-HALF_W - 1.2, -1, Z_FAR, HALF_W + 1.2, 0.02, Z_NEAR);
  collision.addBox(-HALF_W - 1, H, Z_FAR, HALF_W + 1, H + 4, Z_NEAR);
  collision.addBox(-HALF_W - 1.2, 0, Z_FAR, -HALF_W, H, Z_NEAR - 1.2);
  collision.addBox(HALF_W, 0, Z_FAR, HALF_W + 1.2, H, Z_NEAR - 1.2);
  collision.addBox(-HALF_W - 1, 0, Z_FAR - 1.2, HALF_W + 1, H, Z_FAR);

  /* ── lighting ──────────────────────────────────────────────────── */
  const lights = {};
  lights.a = new THREE.PointLight(0xff9a55, 1500, 130, 2);
  lights.a.position.set(0, 9.8, -92);
  scene.add(lights.a);

  return {
    lights,
    veil,
    update(t) {
      lights.a.intensity = 1450 + Math.sin(t * 1.1) * 70;
      veilMat.opacity = 0.26 + Math.sin(t * 0.4) * 0.035;
    },
  };
}
