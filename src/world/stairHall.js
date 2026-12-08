import * as THREE from 'three';
import { L } from './layout.js';
import {
  makeWallGeometry,
  makeArchFrameGeometry,
  addStairFlight,
  addColumn,
  addBalustrade,
  addWallLamp,
} from './geom.js';
import { addTiledFloor } from './StaticBuilder.js';

const HALL = L.hall;
const WALL_H = 48;

export function buildStairHall({ scene, builder, collision, mats }) {
  /* ── floor ─────────────────────────────────────────────────────── */
  addTiledFloor(builder, mats.floorHall, {
    minX: 32, maxX: 92, minZ: -28, maxZ: 28, y: 0, tile: 4.2, gap: 0.05,
    base: [0.125, 0.132, 0.15], variance: 0.013, warmChance: 0.09,
  });

  // grand medallion under the stair sculpture
  for (const [inner, outer] of [[16.4, 16.55], [22.4, 22.56], [27.9, 28.02]]) {
    builder.ring(mats.bronze, inner, outer, 66, 0.013, 0, 96);
  }
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const r = 23.2;
    builder.box(mats.bronze, 0.05, 0.012, 8.7, 66 + Math.cos(a) * r, 0.013, Math.sin(a) * r, Math.PI / 2 - a);
  }
  // procession line from the entrance arch
  builder.box(mats.bronze, 0.16, 0.012, 32, 45, 0.012, 0);

  /* ── hall-facing west wall (covers the back of the shared wall) ── */
  const westFace = makeWallGeometry(56, WALL_H, 0.25, [{ x: 0, width: 14, spring: 17 }]);
  builder.addAt(westFace, mats.ivory, 33.4, 0, 0, 0, Math.PI / 2, 0);
  builder.addAt(makeArchFrameGeometry(14, 17, 0.85, 0.7, 40), mats.stoneDark, 33.7, 0, 0, 0, Math.PI / 2, 0);
  builder.addAt(makeArchFrameGeometry(14, 17, 0.13, 0.82, 40), mats.bronze, 33.72, 0, 0, 0, Math.PI / 2, 0);

  /* ── enclosing walls ───────────────────────────────────────────── */
  const windowHole = { x: 0, width: 18, baseY: 20, spring: 10 };
  const southWall = makeWallGeometry(60, WALL_H, L.hall.wallT, [windowHole], 40);
  builder.addAt(southWall, mats.ivory, 62, 0, 28, 0, 0, 0);
  const northWall = makeWallGeometry(60, WALL_H, L.hall.wallT, [windowHole], 40);
  builder.addAt(northWall, mats.ivory, 62, 0, -28, 0, Math.PI, 0);
  const eastWall = makeWallGeometry(56, WALL_H, L.hall.wallT, [], 8);
  builder.addAt(eastWall, mats.ivory, 92, 0, 0, 0, Math.PI / 2, 0);

  // window assemblies
  for (const side of [-1, 1]) {
    const z = side * 28;
    const ry = side > 0 ? 0 : Math.PI;
    builder.addAt(makeArchFrameGeometry(18, 10, 0.55, 0.8, 40), mats.stoneDark, 62, 20, side * 27.9, 0, ry, 0);
    builder.addAt(makeArchFrameGeometry(18, 10, 0.12, 0.9, 40), mats.bronze, 62, 20, side * 27.86, 0, ry, 0);
    builder.box(mats.stoneDark, 19.4, 0.5, 1.7, 62, 19.85, side * 27.5);
    builder.box(mats.bronze, 19.6, 0.06, 1.8, 62, 20.03, side * 27.5);
    // stone mullions
    for (const mx of [56.5, 62, 67.5]) {
      builder.box(mats.stoneDark, 0.38, 19.7, 0.55, mx, 30.1, side * 27.7);
      builder.box(mats.bronze, 0.44, 0.08, 0.6, mx, 20.1, side * 27.7);
    }
    for (const my of [27, 33.5]) {
      builder.box(mats.stoneDark, 18, 0.3, 0.5, 62, my, side * 27.7);
    }
    // thin glass sheen
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(17.6, 18.8), mats.glass);
    pane.position.set(62, 30.2, side * 27.66);
    pane.rotation.y = side > 0 ? Math.PI : 0;
    scene.add(pane);
  }

  /* ── wall dressing ─────────────────────────────────────────────── */
  // wainscot bands
  for (const side of [-1, 1]) {
    builder.box(mats.wainscot, 60, 4.2, 0.18, 62, 2.1, side * 27.88);
    builder.box(mats.bronze, 60, 0.05, 0.24, 62, 4.22, side * 27.88);
    for (let i = 0; i < 12; i++) {
      builder.box(mats.stoneDeep, 0.04, 4.0, 0.03, 36 + i * 4.8, 2.05, side * 27.78);
    }
  }
  builder.box(mats.wainscot, 0.18, 4.2, 56, 91.88, 2.1, 0);
  builder.box(mats.bronze, 0.24, 0.05, 56, 91.88, 4.22, 0);
  builder.box(mats.wainscot, 0.18, 4.2, 56, 33.68, 2.1, 0);
  builder.box(mats.bronze, 0.24, 0.05, 56, 33.68, 4.22, 0);

  const addHallPilaster = (x, z, ry) => {
    const dx = Math.sin(ry);
    const dz = Math.cos(ry);
    builder.box(mats.ivory, 1.4, 36, 0.5, x + dx * 0.25, 18, z + dz * 0.25, ry);
    builder.box(mats.stoneDark, 1.8, 0.6, 0.8, x + dx * 0.3, 0.3, z + dz * 0.3, ry);
    builder.box(mats.bronze, 1.85, 0.06, 0.85, x + dx * 0.3, 0.6, z + dz * 0.3, ry);
    builder.box(mats.stoneDark, 1.9, 0.4, 0.9, x + dx * 0.3, 36.1, z + dz * 0.3, ry);
    builder.box(mats.bronze, 1.95, 0.06, 0.95, x + dx * 0.3, 35.88, z + dz * 0.3, ry);
    for (const s of [-0.3, 0, 0.3]) {
      const ox = Math.cos(ry) * s;
      const oz = -Math.sin(ry) * s;
      builder.box(mats.stoneDeep, 0.035, 30, 0.02, x + dx * 0.51 + ox, 18, z + dz * 0.51 + oz, ry);
    }
  };
  for (const px of [38, 46, 78, 86]) {
    addHallPilaster(px, 27.7, Math.PI);
    addHallPilaster(px, -27.7, 0);
  }
  for (const pz of [-22, -10, 10, 22]) addHallPilaster(91.7, pz, -Math.PI / 2);
  for (const pz of [-24, 24]) addHallPilaster(33.72, pz, Math.PI / 2);

  // cornice
  const corniceY = 40.4;
  builder.box(mats.ivory, 60, 1.4, 0.6, 62, corniceY, 27.66);
  builder.box(mats.ivory, 60, 1.4, 0.6, 62, corniceY, -27.66);
  builder.box(mats.ivory, 0.6, 1.4, 56, 91.66, corniceY, 0);
  builder.box(mats.ivory, 0.6, 1.4, 56, 33.7, corniceY, 0);
  builder.box(mats.bronze, 60.2, 0.06, 0.7, 62, corniceY - 0.74, 27.66);
  builder.box(mats.bronze, 60.2, 0.06, 0.7, 62, corniceY - 0.74, -27.66);
  builder.box(mats.bronze, 0.7, 0.06, 56.2, 91.66, corniceY - 0.74, 0);
  builder.box(mats.bronze, 0.7, 0.06, 56.2, 33.7, corniceY - 0.74, 0);
  for (let i = 0; i < 30; i++) {
    const p = 36 + i * 1.8;
    builder.box(mats.stoneDark, 0.2, 0.22, 0.72, p, corniceY - 0.9, 27.66);
    builder.box(mats.stoneDark, 0.2, 0.22, 0.72, p, corniceY - 0.9, -27.66);
  }

  /* ── ceiling with three oculi ──────────────────────────────────── */
  const ceilingShape = new THREE.Shape();
  ceilingShape.moveTo(32, -28);
  ceilingShape.lineTo(92, -28);
  ceilingShape.lineTo(92, 28);
  ceilingShape.lineTo(32, 28);
  ceilingShape.lineTo(32, -28);
  for (const ox of [52, 66, 80]) {
    const hole = new THREE.Path();
    hole.absarc(ox, 0, 4.4, 0, Math.PI * 2, true);
    ceilingShape.holes.push(hole);
  }
  builder.addAt(new THREE.ShapeGeometry(ceilingShape, 80), mats.ceiling, 0, 48, 0, -Math.PI / 2, 0, 0);
  for (const ox of [52, 66, 80]) {
    builder.torus(mats.bronze, 4.42, 0.16, ox, 48.05, 0, -Math.PI / 2, 0, 0, Math.PI * 2, 64);
    builder.cyl(mats.ivory, 4.45, 4.45, 3.6, 64, ox, 49.8, 0, 0, 0, 0, true);
    builder.torus(mats.bronzeBright, 4.15, 0.06, ox, 47.9, 0, -Math.PI / 2, 0, 0, Math.PI * 2, 64);
  }

  // ceiling beams
  for (const bz of [-20, -9, 9, 20]) {
    builder.box(mats.stoneMid, 58, 0.95, 0.72, 62, 47.4, bz);
    builder.box(mats.bronze, 58, 0.06, 0.78, 62, 46.9, bz);
  }
  for (const bx of [38, 46, 58, 72, 86]) {
    builder.box(mats.stoneMid, 0.72, 0.95, 54, bx, 47.4, 0);
    builder.box(mats.bronze, 0.78, 0.06, 54, bx, 46.9, 0);
  }

  /* ── suspended observation deck ────────────────────────────────── */
  const balY = 22.0;
  builder.box(mats.stoneMatte, 7.0, 0.6, 18, 87.1, balY - 0.3, 0);
  for (const [bx, bz, bw, bd] of [[83.68, 0, 0.16, 18.06], [90.52, 0, 0.16, 18.06], [87.1, -8.95, 7.06, 0.16], [87.1, 8.95, 7.06, 0.16]]) {
    builder.box(mats.bronze, bw, 0.05, bd, bx, balY + 0.01, bz);
  }
  builder.box(mats.stoneDeep, 6.5, 0.45, 17.6, 87.1, balY - 0.78, 0);
  for (const bz of [-6, 0, 6]) {
    builder.box(mats.stoneDeep, 0.4, 0.5, 17.2, 87.1, balY - 1.02, bz);
  }
  // hanging bronze tendons — decorative, they do not reach the floor
  for (const [dx, dz] of [[-3, -8], [-3, 8], [3, -8], [3, 8]]) {
    builder.tube(mats.iron, new THREE.Vector3(87.1 + dx, balY - 1.2, dz), new THREE.Vector3(87.1 + dx, 42, dz), 0.028, 5);
  }
  collision.addBox(83.6, balY - 0.65, -9, 90.6, balY, 9);
  addBalustrade(builder, mats, {
    x1: 83.7, z1: -8.9, x2: 83.7, z2: -2.4, y: balY,
    height: 1.1, spacing: 0.56, material: mats.stoneDark, railMaterial: mats.bronze,
  });
  addBalustrade(builder, mats, {
    x1: 83.7, z1: 2.4, x2: 83.7, z2: 8.9, y: balY,
    height: 1.1, spacing: 0.56, material: mats.stoneDark, railMaterial: mats.bronze,
  });
  // low sill across the viewing aperture so the sightline stays clear
  builder.box(mats.stoneDark, 0.42, 0.3, 4.8, 83.7, balY + 0.15, 0);
  builder.box(mats.bronze, 0.5, 0.05, 4.9, 83.7, balY + 0.32, 0);
  builder.box(mats.bronze, 0.16, 1.05, 0.16, 83.7, balY + 0.52, -2.4);
  builder.box(mats.bronze, 0.16, 1.05, 0.16, 83.7, balY + 0.52, 2.4);
  addBalustrade(builder, mats, {
    x1: 83.7, z1: -8.9, x2: 90.6, z2: -8.9, y: balY,
    height: 1.1, spacing: 0.6, material: mats.stoneDark, railMaterial: mats.bronze,
  });
  addBalustrade(builder, mats, {
    x1: 83.7, z1: 8.9, x2: 90.6, z2: 8.9, y: balY,
    height: 1.1, spacing: 0.6, material: mats.stoneDark, railMaterial: mats.bronze,
  });
  collision.addBox(83.58, balY, -9, 83.82, balY + 1.12, 9);
  // small suspended steps approaching the deck
  for (const side of [-1, 1]) {
    const lower = addStairFlight(builder, mats, {
      start: new THREE.Vector3(87.1, 0.1, side * 27.4),
      direction: { x: 0, z: -side },
      steps: 10, rise: 0.99, tread: 1.05, width: 2.4,
      material: mats.stoneMid, trim: mats.bronze, rail: false, thickness: 0.24,
    });
    const upper = addStairFlight(builder, mats, {
      start: new THREE.Vector3(87.1, 12.6, side * 18.4),
      direction: { x: 0, z: -side },
      steps: 10, rise: 0.94, tread: 0.94, width: 2.4,
      material: mats.stoneMid, trim: mats.bronze, rail: false, thickness: 0.24,
    });
    for (const f of [lower, upper]) {
      for (const b of f.boxes) collision.addBoxC(b.x, b.y, b.z, b.w, b.h, b.d);
    }
  }

  // brass survey marker
  const sx = 86.6;
  const sz = -4.0;
  builder.ring(mats.bronze, 0.85, 0.95, sx, balY + 0.035, sz, 48);
  builder.ring(mats.bronze, 0.35, 0.42, sx, balY + 0.037, sz, 32);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    builder.box(mats.bronze, 0.05, 0.01, 0.58, sx + Math.cos(a) * 0.61, balY + 0.036, sz + Math.sin(a) * 0.61, Math.PI / 2 - a);
  }
  builder.cyl(mats.glowDim, 0.06, 0.06, 0.012, 16, sx, balY + 0.042, sz);
  builder.box(mats.bronze, 0.05, 0.012, 3.6, sx, balY + 0.03, sz - 2.1);

  // plaque
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 512;
  plaqueCanvas.height = 256;
  const pctx = plaqueCanvas.getContext('2d');
  pctx.fillStyle = 'rgba(9,10,12,0.92)';
  pctx.fillRect(0, 0, 512, 256);
  pctx.strokeStyle = 'rgba(190,140,84,0.9)';
  pctx.lineWidth = 3;
  pctx.strokeRect(14, 14, 484, 228);
  pctx.fillStyle = 'rgba(255,150,80,0.9)';
  pctx.font = '20px monospace';
  pctx.textAlign = 'center';
  pctx.fillText('OBSERVATION  I', 256, 92);
  pctx.fillStyle = 'rgba(236,226,209,0.72)';
  pctx.font = '15px monospace';
  pctx.fillText('THE ASCENT IS CONTINUOUS', 256, 130);
  pctx.fillText('DO NOT FOLLOW IT', 256, 160);
  pctx.fillStyle = 'rgba(236,226,209,0.3)';
  pctx.font = '11px monospace';
  pctx.fillText('SURVEY STATION 01 / OPTICAL ALIGNMENT', 256, 204);
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.8),
    new THREE.MeshBasicMaterial({ map: plaqueTex, transparent: true })
  );
  plaque.position.set(83.62, balY + 1.42, 0);
  plaque.rotation.y = Math.PI / 2;
  scene.add(plaque);
  builder.box(mats.bronze, 0.06, 1.1, 0.06, 83.72, balY + 0.55, 0.83);
  builder.box(mats.bronze, 0.06, 1.1, 0.06, 83.72, balY + 0.55, -0.83);

  // angular bench at the back of the deck
  builder.box(mats.stoneDark, 0.7, 0.5, 3.4, 90.2, balY + 0.25, 0);
  builder.box(mats.bronze, 0.74, 0.05, 3.44, 90.2, balY + 0.52, 0);

  /* ── east wall astrolabe ──────────────────────────────────────── */
  builder.addAt(new THREE.CircleGeometry(7.2, 96), mats.stoneDeep, 91.72, 35.5, 0, 0, -Math.PI / 2, 0);
  for (const r of [2.4, 4.6, 7.0]) {
    builder.torus(mats.bronze, r, r > 6 ? 0.16 : 0.08, 91.66, 35.5, 0, 0, -Math.PI / 2, 0, Math.PI * 2, 96);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    builder.boxR(mats.bronze, 0.05, 4.7, 0.05, 91.62, 35.5 + Math.sin(a) * 2.35, Math.cos(a) * 2.35, Math.PI / 2 - a, 0, 0);
    builder.box(mats.bronzeBright, 0.08, 0.3, 0.08, 91.6, 35.5 + Math.sin(a) * 7.0, Math.cos(a) * 7.0, 0);
  }
  builder.addAt(new THREE.CylinderGeometry(0.55, 0.55, 0.25, 32), mats.glowDim, 91.58, 35.5, 0, 0, 0, Math.PI / 2);

  /* ── the impossible staircase ──────────────────────────────────── */
  const startY = 0.8;
  const rise = 0.35;
  const steps = 16;
  const run = 19.52;
  const tread = run / steps;
  const width = 2.2;
  const flights = [
    { start: new THREE.Vector3(56, startY, -10), dir: { x: 0, z: 1 } },
    { start: new THREE.Vector3(56, startY + 5.6, 10), dir: { x: 1, z: 0 } },
    { start: new THREE.Vector3(76, startY + 11.2, 10), dir: { x: 0, z: -1 } },
    { start: new THREE.Vector3(76, startY + 16.8, -10), dir: { x: -1, z: 0 } },
  ];
  for (const f of flights) {
    const res = addStairFlight(builder, mats, {
      start: f.start,
      direction: f.dir,
      steps, rise, tread, width,
      material: mats.stoneMid,
      trim: mats.bronze,
      rail: false,
      thickness: 0.18,
    });
    for (const b of res.boxes) collision.addBoxC(b.x, b.y, b.z, b.w, b.h, b.d);
    // faint under-tread light every fourth step
    for (let i = 0; i < steps; i += 4) {
      const d = (i + 0.5) * tread;
      builder.box(
        mats.glowDim,
        0.03, 0.02, width * 0.55,
        f.start.x + f.dir.x * d, f.start.y + (i + 1) * rise - 0.22, f.start.z + f.dir.z * d,
        Math.atan2(f.dir.x, f.dir.z) + Math.PI / 2
      );
    }
  }

  // corner landings
  const landings = [
    { x: 56, z: -10, y: 0.8 }, { x: 56, z: 10, y: 6.4 },
    { x: 76, z: 10, y: 12.0 }, { x: 76, z: -10, y: 17.6 },
    { x: 56, z: -10, y: 23.2 }, // the impossible arrival — 22.4m above its own beginning
  ];
  for (const land of landings) {
    builder.box(mats.stoneMid, 2.7, 0.2, 2.7, land.x, land.y - 0.1, land.z);
    builder.box(mats.bronze, 2.74, 0.03, 2.74, land.x, land.y + 0.01, land.z);
    builder.box(mats.stoneDeep, 2.4, 0.16, 2.4, land.x, land.y - 0.24, land.z);
    collision.addBoxC(land.x, land.y - 0.1, land.z, 2.7, 0.2, 2.7);
  }

  // bronze tension cables that terminate in empty air
  for (const [x, z] of [[56, 0], [76, 0]]) {
    builder.tube(mats.iron, new THREE.Vector3(x, 48, z), new THREE.Vector3(x, 31, z), 0.012, 4);
  }

  /* ── the monolith that hides the join ──────────────────────────── */
  builder.box(mats.stoneMid, 1.6, 32, 16.8, 64, 16, 0);
  builder.box(mats.stoneDeep, 2.1, 1.2, 17.6, 64, 0.6, 0);
  builder.box(mats.bronze, 1.7, 0.18, 16.9, 64, 32.05, 0);
  builder.box(mats.bronze, 1.7, 0.08, 16.9, 64, 12.2, 0);
  builder.box(mats.bronze, 1.7, 0.08, 16.9, 64, 21.4, 0);
  builder.box(mats.glow, 0.04, 26, 0.05, 63.18, 15.4, 0);
  builder.box(mats.glow, 0.04, 26, 0.05, 64.82, 15.4, 0);
  // astrolabe relief on the east face (seen from the observation balcony)
  builder.addAt(new THREE.CircleGeometry(4.3, 64), mats.stoneMid, 64.82, 20.6, 0, 0, Math.PI / 2, 0);
  builder.torus(mats.bronze, 4.3, 0.1, 64.78, 20.6, 0, 0, Math.PI / 2, 0, Math.PI * 2, 64);
  builder.torus(mats.bronze, 2.9, 0.05, 64.76, 20.6, 0, 0, Math.PI / 2, 0, Math.PI * 2, 64);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    builder.box(mats.bronze, 0.04, 0.04, 3.3, 64.75, 20.6 + Math.sin(a) * 2.1, Math.cos(a) * 2.1, 0);
  }
  builder.cyl(mats.glowDim, 0.16, 0.16, 0.03, 20, 64.74, 20.6, 0, 0, 0, Math.PI / 2);
  collision.addBox(63.2, 0, -8.4, 64.8, 32, 8.4);
  for (const bz of [-6.6, -3.3, 3.3, 6.6]) {
    builder.box(mats.bronze, 0.1, 30, 0.22, 64.85, 16, bz);
    builder.box(mats.bronze, 0.1, 30, 0.22, 63.15, 16, bz);
  }

  // tiny observation light at the base of the monolith
  builder.addAt(new THREE.SphereGeometry(0.18, 16, 12), mats.glowHot, 63.1, 1.2, 0);

  /* ── floating debris and broken stair fragments ───────────────── */
  const floating = [
    { x: 40, y: 27, z: -18, s: 4.2, ry: 0.4 },
    { x: 82, y: 34, z: 15, s: 3.2, ry: -0.6 },
    { x: 50, y: 38, z: 6, s: 2.6, ry: 0.2 },
  ];
  for (const f of floating) {
    builder.cyl(mats.stoneDark, f.s, f.s * 0.7, 0.55, 6, f.x, f.y, f.z, 0.05, f.ry, 0.03);
    builder.torus(mats.bronze, f.s * 0.92, 0.06, f.x, f.y + 0.24, f.z, -Math.PI / 2, 0, 0, Math.PI * 2, 48);
    builder.addAt(new THREE.SphereGeometry(0.2, 12, 10), mats.glowHot, f.x, f.y + 0.55, f.z);
    collision.addBoxC(f.x, f.y, f.z, f.s * 1.7, 0.6, f.s * 1.7);
  }

  // broken flight drifting away from the north wall
  {
    const res = addStairFlight(builder, mats, {
      start: new THREE.Vector3(72, 21, -24),
      direction: { x: 1, z: 0 },
      steps: 9, rise: 0.36, tread: 0.9, width: 2.0,
      material: mats.stoneDark, trim: mats.bronze, rail: false,
    });
    for (const b of res.boxes) collision.addBoxC(b.x, b.y, b.z, b.w, b.h, b.d);
  }

  // sconces flanking the hall
  for (const [x, z, ry] of [
    [38, 27.4, Math.PI], [86, 27.4, Math.PI], [38, -27.4, 0], [86, -27.4, 0],
    [33.9, -22, Math.PI / 2], [33.9, 22, Math.PI / 2],
  ]) {
    addWallLamp(builder, mats, { x, y: 7, z, ry, height: 1.5 });
  }

  /* ── collision: shell ──────────────────────────────────────────── */
  collision.addBox(32, -1, -28, 92, 0.02, 28);
  collision.addBox(32, 48, -28, 92, 54, 28);
  collision.addBox(32, 0, 28, 92, 48, 29.4);
  collision.addBox(32, 0, -29.4, 92, 48, -28);
  collision.addBox(92, 0, -29.4, 93.4, 48, 29.4);
  collision.addBox(32, 24, -28, 33.6, 48, 28);

  /* ── lighting ──────────────────────────────────────────────────── */
  const lights = {};
  lights.skylight = new THREE.SpotLight(0xffcf9e, 8600, 90, 0.44, 0.55, 1.7);
  lights.skylight.position.set(66, 47.4, 0);
  lights.skylight.target.position.set(66, 4, 0);
  lights.skylight.castShadow = true;
  lights.skylight.shadow.mapSize.set(768, 768);
  lights.skylight.shadow.camera.near = 2;
  lights.skylight.shadow.camera.far = 70;
  lights.skylight.shadow.bias = -0.001;
  lights.skylight.shadow.normalBias = 0.03;
  scene.add(lights.skylight);
  scene.add(lights.skylight.target);

  lights.windowCool = new THREE.PointLight(0x7fa6d4, 520, 44, 2);
  lights.windowCool.position.set(62, 32, -20);
  scene.add(lights.windowCool);

  lights.monolithGlow = new THREE.PointLight(0xff7a2f, 620, 28, 2);
  lights.monolithGlow.position.set(64, 2.4, 0);
  scene.add(lights.monolithGlow);

  return {
    lights,
    update(t) {
      lights.monolithGlow.intensity = 600 + Math.sin(t * 0.9) * 55 + Math.sin(t * 2.7) * 18;
    },
  };
}
