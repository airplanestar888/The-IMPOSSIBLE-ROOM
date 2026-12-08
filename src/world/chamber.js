import * as THREE from 'three';
import { L } from './layout.js';
import {
  makeWallGeometry,
  makeArchFrameGeometry,
  addColumn,
  addWallLamp,
  addDoor,
  addBalustrade,
} from './geom.js';
import { addTiledFloor } from './StaticBuilder.js';
import { createWater } from './water.js';
import { createOrrery } from './orrery.js';

const HALF = 32;
const WALL_H = 40;

/** Axis-aware helpers for the four enclosing walls. */
function wallMatrix(side) {
  const m = new THREE.Matrix4();
  if (side === 'south') { m.makeRotationY(0); m.setPosition(0, 0, HALF); }
  if (side === 'north') { m.makeRotationY(Math.PI); m.setPosition(0, 0, -HALF); }
  if (side === 'east') { m.makeRotationY(Math.PI / 2); m.setPosition(HALF, 0, 0); }
  if (side === 'west') { m.makeRotationY(-Math.PI / 2); m.setPosition(-HALF, 0, 0); }
  return m;
}

export function buildChamber({ scene, builder, collision, mats }) {
  const group = new THREE.Group();
  group.name = 'chamber';

  /* ── floor ─────────────────────────────────────────────────────── */
  addTiledFloor(builder, mats.floor, {
    minX: -HALF, maxX: HALF, minZ: -HALF, maxZ: HALF,
    y: 0, tile: 4, gap: 0.055, base: [0.135, 0.143, 0.16], variance: 0.014, warmChance: 0.07,
  });

  // perimeter shadow gutter
  builder.box(mats.blackMatte, 64, 0.05, 0.5, 0, 0.025, 31.4);
  builder.box(mats.blackMatte, 64, 0.05, 0.5, 0, 0.025, -31.4);
  builder.box(mats.blackMatte, 0.5, 0.05, 64, 31.4, 0.025, 0);
  builder.box(mats.blackMatte, 0.5, 0.05, 64, -31.4, 0.025, 0);

  // brass floor mandala
  for (const [inner, outer] of [[15.4, 15.55], [19.6, 19.72], [26.6, 26.75]]) {
    builder.ring(mats.bronze, inner, outer, 0, 0.012, 0, 96);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + Math.PI / 48;
    if (i % 3 === 0) continue;
    const r = 23.1;
    builder.box(mats.bronze, 0.055, 0.012, 11.1, Math.cos(a) * r, 0.012, Math.sin(a) * r, Math.PI / 2 - a);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    builder.cyl(mats.bronzeBright, 0.55, 0.55, 0.012, 24, Math.cos(a) * 26.6, 0.014, Math.sin(a) * 26.6);
    builder.disc(mats.stoneDeep, 0.44, Math.cos(a) * 26.6, 0.022, Math.sin(a) * 26.6, 24);
  }

  /* ── pool ──────────────────────────────────────────────────────── */
  builder.cyl(mats.stoneDark, 16.3, 16.6, 0.1, 96, 0, 0.05, 0);
  builder.cyl(mats.stoneDark, 15.1, 15.4, 0.16, 96, 0, 0.12, 0);
  builder.cyl(mats.stoneDeep, 14.6, 14.8, 0.3, 96, 0, 0.27, 0);
  builder.cyl(mats.wainscot, 11.75, 11.75, 0.52, 96, 0, 0.38, 0, 0, 0, 0, true);
  builder.torus(mats.bronze, 11.78, 0.11, 0, 0.63, 0, -Math.PI / 2, 0, 0, Math.PI * 2, 96);
  builder.ring(mats.stoneDark, 11.05, 11.9, 0, 0.635, 0, 96);
  builder.ring(mats.bronze, 11.0, 11.08, 0, 0.642, 0, 96);
  builder.disc(mats.blackMatte, 11.1, 0, 0.2, 0, 96);

  const water = createWater(10.98, 0.66);
  scene.add(water);

  /* ── enclosing walls ───────────────────────────────────────────── */
  const southWall = makeWallGeometry(64, WALL_H, L.chamber.wallT, [
    { x: 0, width: 10, spring: 9 },
    { x: -20, width: 7, baseY: 20, spring: 4 },
    { x: 20, width: 7, baseY: 20, spring: 4 },
  ]);
  builder.add(southWall, mats.ivory, wallMatrix('south'));

  const northWall = makeWallGeometry(64, WALL_H, L.chamber.wallT, [
    { x: 0, width: 10, spring: 6 },
  ]);
  builder.add(northWall, mats.ivory, wallMatrix('north'));

  const eastWall = makeWallGeometry(64, WALL_H, L.chamber.wallT, [
    { x: 0, width: 14, spring: 17 },
  ]);
  builder.add(eastWall, mats.ivory, wallMatrix('east'));

  const westWall = makeWallGeometry(64, WALL_H, L.chamber.wallT, [
    { x: 0, width: 12, spring: 14 },
  ]);
  builder.add(westWall, mats.ivory, wallMatrix('west'));

  /* ── wall dressing: wainscot, pilasters, cornice ───────────────── */
  const wains = [
    // [x, z, w, d]
    [-18.5, 31.9, 27, 0.16], [18.5, 31.9, 27, 0.16],
    [-18.5, -31.9, 27, 0.16], [18.5, -31.9, 27, 0.16],
    [31.9, -19.5, 0.16, 25], [31.9, 19.5, 0.16, 25],
    [-31.9, -19, 0.16, 26], [-31.9, 19, 0.16, 26],
  ];
  for (const [x, z, w, d] of wains) {
    builder.box(mats.wainscot, w, 3.25, d, x, 1.625, z);
    builder.box(mats.bronze, w, 0.05, d + 0.05, x, 3.27, z);
    // panel seams
    const along = w > d ? w : d;
    for (let i = 1; i < 6; i++) {
      const off = -along / 2 + (along / 6) * i;
      if (w > d) builder.box(mats.stoneDeep, 0.035, 2.9, d + 0.03, x + off, 1.5, z);
      else builder.box(mats.stoneDeep, d + 0.03, 2.9, 0.035, x, 1.5, z + off);
    }
  }

  const pilasterXs = [-26, -10.5, 10.5, 26];
  function addPilaster(axis, wallCoord, along, facingSign) {
    const depth = 0.5;
    const width = 1.35;
    const px = axis === 'x' ? wallCoord - facingSign * depth / 2 : along;
    const pz = axis === 'x' ? along : wallCoord - facingSign * depth / 2;
    const w = axis === 'x' ? depth : width;
    const d = axis === 'x' ? width : depth;
    builder.box(mats.ivory, w, 33, d, px, 16.5, pz);
    builder.box(mats.wainscot, w + 0.04, 3.3, d + 0.04, px, 1.65, pz);
    builder.box(mats.stoneDark, w + 0.25, 0.55, d + 0.25, px, 0.275, pz);
    builder.box(mats.stoneDark, w + 0.45, 0.4, d + 0.45, px, 33.1, pz);
    builder.box(mats.bronze, w + 0.5, 0.07, d + 0.5, px, 32.88, pz);
    for (const s of [-1, 0, 1]) {
      if (axis === 'x') builder.box(mats.stoneDeep, 0.02, 26, 0.09, px - facingSign * (depth / 2 + 0.01), 18, pz + s * width * 0.27);
      else builder.box(mats.stoneDeep, 0.09, 26, 0.02, px + s * width * 0.27, 18, pz - facingSign * (depth / 2 + 0.01));
    }
  }
  for (const x of pilasterXs) {
    addPilaster('z', 32, x, 1);
    addPilaster('z', -32, x, -1);
  }
  for (const z of pilasterXs) {
    addPilaster('x', 32, z, 1);
    addPilaster('x', -32, z, -1);
  }

  // corner columns
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addColumn(builder, mats, {
        x: sx * 28.4, z: sz * 28.4, height: 34.5, radius: 1.05,
      });
      collision.addBoxC(sx * 28.4, 17, sz * 28.4, 2.5, 34, 2.5);
    }
  }

  // main cornice
  const corniceY = 33.6;
  builder.box(mats.ivory, 64, 1.5, 0.55, 0, corniceY, 31.72);
  builder.box(mats.ivory, 64, 1.5, 0.55, 0, corniceY, -31.72);
  builder.box(mats.ivory, 0.55, 1.5, 64, 31.72, corniceY, 0);
  builder.box(mats.ivory, 0.55, 1.5, 64, -31.72, corniceY, 0);
  builder.box(mats.bronze, 64, 0.06, 0.65, 0, corniceY - 0.79, 31.7);
  builder.box(mats.bronze, 64, 0.06, 0.65, 0, corniceY - 0.79, -31.7);
  builder.box(mats.bronze, 0.65, 0.06, 64, 31.7, corniceY - 0.79, 0);
  builder.box(mats.bronze, 0.65, 0.06, 64, -31.7, corniceY - 0.79, 0);
  builder.box(mats.stoneDark, 64, 0.26, 0.68, 0, corniceY + 0.82, 31.68);
  builder.box(mats.stoneDark, 64, 0.26, 0.68, 0, corniceY + 0.82, -31.68);
  builder.box(mats.stoneDark, 0.68, 0.26, 64, 31.68, corniceY + 0.82, 0);
  builder.box(mats.stoneDark, 0.68, 0.26, 64, -31.68, corniceY + 0.82, 0);
  // dentils
  for (let i = 0; i < 40; i++) {
    const p = -31 + i * 1.58;
    builder.box(mats.stoneDark, 0.22, 0.24, 0.7, p, corniceY - 0.95, 31.68);
    builder.box(mats.stoneDark, 0.22, 0.24, 0.7, p, corniceY - 0.95, -31.68);
    builder.box(mats.stoneDark, 0.7, 0.24, 0.22, 31.68, corniceY - 0.95, p);
    builder.box(mats.stoneDark, 0.7, 0.24, 0.22, -31.68, corniceY - 0.95, p);
  }

  // upper blind panels
  const upperPanels = [-25.6, -12.8, 0, 12.8, 25.6];
  for (const p of upperPanels) {
    if (p !== 0) {
      for (const [x, z, ry] of [[p, 31.62, 0], [p, -31.62, Math.PI]]) {
        builder.box(mats.stoneDark, 4.4, 2.5, 0.14, x, 36.1, z, ry);
        builder.box(mats.bronze, 4.7, 0.07, 0.18, x, 34.85, z, ry);
        builder.box(mats.bronze, 4.7, 0.07, 0.18, x, 37.35, z, ry);
        builder.box(mats.bronze, 0.07, 2.5, 0.18, x - 2.3, 36.1, z, ry);
        builder.box(mats.bronze, 0.07, 2.5, 0.18, x + 2.3, 36.1, z, ry);
      }
      for (const [px, pz, ry] of [[31.62, p, -Math.PI / 2], [-31.62, p, Math.PI / 2]]) {
        builder.box(mats.stoneDark, 4.4, 2.5, 0.14, px, 36.1, pz, ry);
        builder.box(mats.bronze, 4.7, 0.07, 0.18, px, 34.85, pz, ry);
        builder.box(mats.bronze, 4.7, 0.07, 0.18, px, 37.35, pz, ry);
        builder.box(mats.bronze, 0.07, 2.5, 0.18, px, 36.1, pz - 2.3, ry);
        builder.box(mats.bronze, 0.07, 2.5, 0.18, px, 36.1, pz + 2.3, ry);
      }
    }
  }

  /* ── arches ────────────────────────────────────────────────────── */
  // main east arch surround
  builder.addAt(makeArchFrameGeometry(14, 17, 1.0, 0.9, 40), mats.stoneDark, 31.9, 0, 0, 0, -Math.PI / 2, 0);
  builder.addAt(makeArchFrameGeometry(14, 17, 0.14, 1.02, 40), mats.bronze, 31.86, 0, 0, 0, -Math.PI / 2, 0);
  // west arch
  builder.addAt(makeArchFrameGeometry(12, 14, 1.0, 0.9, 40), mats.stoneDark, -31.9, 0, 0, 0, Math.PI / 2, 0);
  builder.addAt(makeArchFrameGeometry(12, 14, 0.14, 1.02, 40), mats.bronze, -31.86, 0, 0, 0, Math.PI / 2, 0);
  // north arch
  builder.addAt(makeArchFrameGeometry(10, 6, 0.9, 0.8, 36), mats.stoneDark, 0, 0, -31.9, 0, 0, 0);
  builder.addAt(makeArchFrameGeometry(10, 6, 0.13, 0.92, 36), mats.bronze, 0, 0, -31.88, 0, 0, 0);
  // south arch
  builder.addAt(makeArchFrameGeometry(10, 9, 0.9, 0.8, 36), mats.stoneDark, 0, 0, 31.9, 0, Math.PI, 0);
  builder.addAt(makeArchFrameGeometry(10, 9, 0.13, 0.92, 36), mats.bronze, 0, 0, 31.88, 0, Math.PI, 0);

  // slim light lines tracing the spring line of the great arches
  builder.box(mats.glow, 0.05, 0.05, 13.6, 32.6, 17.02, 0);
  builder.box(mats.glow, 0.05, 0.05, 11.6, -32.6, 14.02, 0);
  builder.box(mats.glow, 0.05, 0.05, 9.6, 0, 6.02, -32.6, Math.PI / 2);
  builder.box(mats.glow, 0.05, 0.05, 9.6, 0, 9.02, 32.6, Math.PI / 2);

  /* ── windows ───────────────────────────────────────────────────── */
  for (const wx of [-20, 20]) {
    builder.addAt(makeArchFrameGeometry(7, 4, 0.34, 0.55, 28), mats.stoneDark, wx, 20, 31.82, 0, Math.PI, 0);
    builder.addAt(makeArchFrameGeometry(7, 4, 0.08, 0.62, 28), mats.bronze, wx, 20, 31.8, 0, Math.PI, 0);
    builder.box(mats.stoneDark, 8.2, 0.35, 1.1, wx, 19.85, 31.4);
    builder.box(mats.bronze, 8.3, 0.06, 1.15, wx, 20.02, 31.4);
    for (const off of [-1.15, 1.15]) builder.box(mats.bronze, 0.075, 7.4, 0.16, wx + off, 23.7, 31.85);
    builder.box(mats.bronze, 7, 0.075, 0.16, wx, 24.2, 31.85);
    builder.box(mats.bronze, 0.06, 3.4, 0.14, wx, 22.2, 31.87);
  }

  // high door above the south entrance
  addDoor(builder, mats, { x: 0, y: 16.8, z: 31.85, ry: Math.PI, width: 5.4, height: 8.4, glow: true });
  // doors set into the ceiling — gravity has clearly failed here
  const ceilingDoor = (cx, cz, w, d) => {
    builder.box(mats.stoneDark, w + 0.5, 0.22, d + 0.5, cx, 39.78, cz);
    builder.box(mats.blackMatte, w, 0.2, d, cx, 39.66, cz);
    builder.box(mats.glowHot, w * 0.8, 0.015, 0.035, cx, 39.53, cz);
    builder.box(mats.glow, w * 0.9, 0.012, 0.02, cx, 39.55, cz + d * 0.18);
    builder.box(mats.bronze, w + 0.3, 0.06, 0.08, cx, 39.5, cz - d / 2 - 0.18);
    builder.box(mats.bronze, w + 0.3, 0.06, 0.08, cx, 39.5, cz + d / 2 + 0.18);
    builder.box(mats.bronze, 0.08, 0.06, d + 0.3, cx - w / 2 - 0.18, 39.5, cz);
    builder.box(mats.bronze, 0.08, 0.06, d + 0.3, cx + w / 2 + 0.18, 39.5, cz);
    builder.box(mats.bronze, 0.18, 0.1, 0.3, cx + w * 0.32, 39.54, cz, 0);
  };
  ceilingDoor(13, -8, 3.0, 5.0);
  ceilingDoor(-17, 14, 2.4, 4.2);
  // east wall door, high up
  addDoor(builder, mats, { x: 31.82, y: 25.4, z: -18, ry: -Math.PI / 2, width: 2.6, height: 4.4, glow: true });

  /* ── ceiling & oculus ──────────────────────────────────────────── */
  const ceilingShape = new THREE.Shape();
  ceilingShape.moveTo(-32, -32);
  ceilingShape.lineTo(32, -32);
  ceilingShape.lineTo(32, 32);
  ceilingShape.lineTo(-32, 32);
  ceilingShape.lineTo(-32, -32);
  const oculusHole = new THREE.Path();
  oculusHole.absarc(0, 0, 10.6, 0, Math.PI * 2, true);
  ceilingShape.holes.push(oculusHole);
  const ceilingGeo = new THREE.ShapeGeometry(ceilingShape, 96);
  builder.addAt(ceilingGeo, mats.ceiling, 0, 40, 0, -Math.PI / 2, 0, 0);

  // oculus drum
  builder.cyl(mats.stoneMid, 10.9, 10.9, 5.4, 96, 0, 42.7, 0, 0, 0, 0, true);
  builder.torus(mats.bronze, 10.95, 0.18, 0, 40.15, 0, -Math.PI / 2, 0, 0, Math.PI * 2, 96);
  builder.torus(mats.bronzeBright, 10.4, 0.07, 0, 39.98, 0, -Math.PI / 2, 0, 0, Math.PI * 2, 96);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    builder.box(mats.bronze, 0.12, 0.12, 0.85, Math.cos(a) * 10.55, 39.92, Math.sin(a) * 10.55, -a);
  }

  // ceiling rose beams
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    builder.box(mats.stoneMid, 21.4, 0.76, 0.7, Math.cos(a) * 21.25, 38.72, Math.sin(a) * 21.25, -a);
  }
  for (const r of [17.2, 24.2, 31.1]) {
    builder.torus(mats.stoneMid, r, 0.36, 0, 38.72, 0, -Math.PI / 2, 0, 0, Math.PI * 2, 96);
  }
  builder.torus(mats.bronze, 30.7, 0.06, 0, 38.45, 0, -Math.PI / 2, 0, 0, Math.PI * 2, 96);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    builder.box(mats.bronze, 0.1, 0.1, 0.8, Math.cos(a) * 27.8, 38.3, Math.sin(a) * 27.8, -a);
  }

  /* ── suspended bridge ──────────────────────────────────────────── */
  const bx = 13;
  const bridgeSegs = 28;
  const zStart = -31.1;
  const zEnd = 31.1;
  for (let i = 0; i < bridgeSegs; i++) {
    const t = (i + 0.5) / bridgeSegs;
    const z = zStart + (zEnd - zStart) * t;
    const y = 16.6 + Math.sin(t * Math.PI) * 1.55;
    const segLen = (zEnd - zStart) / bridgeSegs + 0.05;
    builder.box(mats.stoneDark, 2.9, 0.42, segLen, bx, y, z);
    builder.box(mats.bronze, 2.95, 0.05, segLen, bx, y + 0.235, z);
    builder.box(mats.stoneDeep, 2.5, 0.18, segLen, bx, y - 0.3, z);
    collision.addBoxC(bx, y, z, 2.9, 0.56, segLen);
    // bronze cable rail
    for (const s of [-1, 1]) {
      const rx = bx + s * 1.38;
      builder.box(mats.bronze, 0.05, 0.05, segLen, rx, y + 1.1, z);
      if (i % 2 === 0) {
        builder.box(mats.bronze, 0.09, 1.1, 0.09, rx, y + 0.55, z);
        builder.cyl(mats.bronzeBright, 0.1, 0.13, 0.18, 12, rx, y + 1.18, z);
      }
    }
    if (i % 6 === 2) {
      builder.cyl(mats.bronzeBright, 0.18, 0.22, 0.34, 16, bx, y + 0.35, z);
      builder.addAt(new THREE.SphereGeometry(0.23, 16, 12), mats.glowHot, bx, y + 0.62, z);
    }
  }

  // bridge end landings + doors
  builder.box(mats.stoneDark, 2.9, 0.42, 1.6, bx, 16.6, 31.4);
  builder.box(mats.stoneDark, 2.9, 0.42, 1.6, bx, 16.6, -31.4);
  collision.addBoxC(bx, 16.6, 31.4, 2.9, 0.42, 1.6);
  collision.addBoxC(bx, 16.6, -31.4, 2.9, 0.42, 1.6);
  addDoor(builder, mats, { x: bx, y: 16.6, z: 31.82, ry: Math.PI, width: 3.2, height: 5.2, glow: true });
  addDoor(builder, mats, { x: bx, y: 16.6, z: -31.82, ry: 0, width: 3.2, height: 5.2, glow: true });

  /* ── hanging inverted stair from the ceiling ───────────────────── */
  for (let i = 0; i < 14; i++) {
    const y = 38.9 - i * 0.42;
    const x = -20 + i * 0.95;
    builder.box(mats.stoneDark, 1.9, 0.24, 1.15, x, y, 22);
    builder.box(mats.bronze, 1.86, 0.025, 0.06, x, y - 0.13, 21.48);
  }
  for (const s of [-1, 1]) {
    const a = new THREE.Vector3(-20.4, 38.35, 22 + s * 1.05);
    const b = new THREE.Vector3(-6.8, 32.0, 22 + s * 1.05);
    builder.tube(mats.bronze, a, b, 0.05, 6);
  }
  builder.box(mats.stoneDark, 1.9, 0.24, 1.15, -20, 39.45, 22);

  /* ── floating stone platforms ──────────────────────────────────── */
  const platforms = [
    { x: -13, y: 27.4, z: -12, r: 3.4 },
    { x: 17, y: 30.2, z: 10, r: 2.9 },
    { x: -2, y: 33.4, z: 17, r: 2.6 },
  ];
  for (const p of platforms) {
    builder.cyl(mats.stoneDark, p.r, p.r * 0.92, 0.5, 6, p.x, p.y, p.z);
    builder.torus(mats.bronze, p.r * 0.97, 0.09, p.x, p.y + 0.2, p.z, -Math.PI / 2, 0, 0, Math.PI * 2, 48);
    builder.cyl(mats.stoneDeep, p.r * 0.25, p.r * 0.35, 0.3, 6, p.x, p.y + 0.4, p.z);
    builder.addAt(new THREE.SphereGeometry(0.3, 16, 12), mats.glowHot, p.x, p.y + 0.75, p.z);
    collision.addBoxC(p.x, p.y, p.z, p.r * 1.8, 0.7, p.r * 1.8);
  }
  // a door lying sideways on a platform - gravity out of joint
  addDoor(builder, mats, {
    x: -13, y: 27.68, z: -12, ry: 0, width: 2.2, height: 3.6, glow: true,
  });

  /* ── sconces & banners ────────────────────────────────────────── */
  const sconces = [
    [-26, 8, 31.40, Math.PI], [-10.5, 8, 31.40, Math.PI], [10.5, 8, 31.40, Math.PI], [26, 8, 31.40, Math.PI],
    [-26, 8, -31.40, 0], [26, 8, -31.40, 0],
    [31.40, 8, -26, -Math.PI / 2], [31.40, 8, 26, -Math.PI / 2],
    [-31.40, 8, -26, Math.PI / 2], [-31.40, 8, 26, Math.PI / 2],
  ];
  for (const [x, y, z, ry] of sconces) addWallLamp(builder, mats, { x, y, z, ry, height: 1.2 });

  // banners
  for (const [z, mat] of [[-17, mats.fabricRust], [17, mats.fabricBlue]]) {
    builder.box(mats.bronze, 0.08, 0.08, 3.4, 31.72, 22.2, z);
    builder.box(mat, 0.04, 12, 3.0, 31.78, 15.8, z);
    builder.box(mats.fabricRust, 0.05, 9, 2.55, 31.8, 15.4, z);
    builder.box(mats.bronze, 0.05, 0.1, 3.1, 31.79, 9.9, z);
    builder.box(mats.bronze, 0.04, 5.6, 0.09, 31.82, 15.6, z);
    builder.torus(mats.bronze, 0.45, 0.03, 31.80, 18.6, z, 0, Math.PI / 2, 0, Math.PI * 2, 32);
  }

  /* ── central orrery ───────────────────────────────────────────── */
  const orrery = createOrrery(mats);
  scene.add(orrery.group);
  collision.addSphere(new THREE.Vector3(0, 14, 0), 9.9);

  /* ── detached arch fragment (impossible geometry cue) ─────────── */
  builder.addAt(makeArchFrameGeometry(6, 3, 0.55, 0.7, 32), mats.stoneDark, 23.4, 22.5, -24.2, 0, 0.35, -0.22);
  builder.addAt(makeArchFrameGeometry(5, 2.5, 0.18, 0.78, 32), mats.bronze, 23.4, 22.5, -24.2, 0, 0.35, -0.22);

  /* ── lighting ─────────────────────────────────────────────────── */
  const lights = {};

  lights.hemi = new THREE.HemisphereLight(0x2c3d55, 0x140f0a, 0.22);
  scene.add(lights.hemi);

  lights.sun = new THREE.DirectionalLight(0xffd2a6, 1.9);
  lights.sun.position.set(22, 74, 20);
  lights.sun.target.position.set(0, 6, 0);
  lights.sun.castShadow = true;
  lights.sun.shadow.mapSize.set(1024, 1024);
  lights.sun.shadow.camera.left = -38;
  lights.sun.shadow.camera.right = 38;
  lights.sun.shadow.camera.top = 38;
  lights.sun.shadow.camera.bottom = -38;
  lights.sun.shadow.camera.near = 10;
  lights.sun.shadow.camera.far = 140;
  lights.sun.shadow.bias = -0.0008;
  lights.sun.shadow.normalBias = 0.035;
  scene.add(lights.sun);
  scene.add(lights.sun.target);

  lights.ember = new THREE.PointLight(0xff7b31, 420, 40, 2);
  lights.ember.position.set(0, 7.2, 0);
  scene.add(lights.ember);

  lights.coolFill = new THREE.PointLight(0x6d90bd, 190, 70, 2);
  lights.coolFill.position.set(-6, 34, -10);
  scene.add(lights.coolFill);

  /* ── collision: shell ─────────────────────────────────────────── */
  collision.addBox(-33, -1, -33, 33, 0.02, 33); // floor
  collision.addBox(-33, 40, -33, 33, 46, 33); // ceiling
  collision.addBox(-15.0, 0, -15.0, 15.0, 0.56, 15.0); // pool plinth

  // south wall
  collision.addBox(-33, 0, 32, -5, 40, 33.4);
  collision.addBox(5, 0, 32, 33, 40, 33.4);
  collision.addBox(-5, 14, 32, 5, 40, 33.4);
  // north wall
  collision.addBox(-33, 0, -33.4, -5, 40, -32);
  collision.addBox(5, 0, -33.4, 33, 40, -32);
  collision.addBox(-5, 11, -33.4, 5, 40, -32);
  // east wall
  collision.addBox(32, 0, -33, 33.4, 40, -7);
  collision.addBox(32, 0, 7, 33.4, 40, 33);
  collision.addBox(32, 24, -7, 33.4, 40, 7);
  // west wall
  collision.addBox(-33.4, 0, -33, -32, 40, -6);
  collision.addBox(-33.4, 0, 6, -32, 40, 33);
  collision.addBox(-33.4, 20, -6, -32, 40, 6);

  return {
    group,
    water,
    orrery,
    lights,
    update(t) {
      water.material.uniforms.uTime.value = t;
      orrery.update(t);
      lights.ember.intensity = 430 + Math.sin(t * 1.3) * 38 + Math.sin(t * 0.37 + 1.1) * 22;
      lights.coolFill.intensity = 185 + Math.sin(t * 0.23) * 18;
    },
  };
}
