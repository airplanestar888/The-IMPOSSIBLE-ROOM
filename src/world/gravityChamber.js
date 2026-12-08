import * as THREE from 'three';
import { L } from './layout.js';
import {
  makeWallGeometry,
  makeArchFrameGeometry,
  addChair,
  addTable,
  addSofa,
  addBookshelf,
  addLampObject,
  addRug,
  addPicture,
  addWallLamp,
  addDoor,
  Frame,
} from './geom.js';
import { addTiledFloor } from './StaticBuilder.js';

export function buildGravityChamber({ scene, builder, collision, mats }) {
  const X0 = -90, X1 = -32, Z0 = -20, Z1 = 20, H = 26;
  const CX = (X0 + X1) / 2;

  /* ── floor ─────────────────────────────────────────────────────── */
  addTiledFloor(builder, mats.floor, {
    minX: X0, maxX: X1, minZ: Z0, maxZ: Z1, y: 0, tile: 3.6, gap: 0.06,
    base: [0.12, 0.128, 0.148], variance: 0.016, warmChance: 0.12,
  });

  // inlaid ring beneath the floating relic
  builder.disc(mats.fabricRust, 7.2, -61, 0.012, 0, 64);
  builder.ring(mats.fabricBlue, 5.2, 5.5, -61, 0.02, 0, 80);
  builder.ring(mats.bronze, 7.2, 7.4, -61, 0.022, 0, 80);
  builder.ring(mats.bronze, 4.1, 4.2, -61, 0.021, 0, 64);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    builder.box(mats.bronze, 0.04, 0.012, 2.2, -61 + Math.cos(a) * 5.8, 0.02, Math.sin(a) * 5.8, Math.PI / 2 - a);
  }

  /* ── walls ─────────────────────────────────────────────────────── */
  const south = makeWallGeometry(58, H, L.gravity.wallT, [], 8);
  builder.addAt(south, mats.ivory, CX, 0, Z1, 0, 0, 0);
  const north = makeWallGeometry(58, H, L.gravity.wallT, [
    { x: 18, width: 7, baseY: 12, spring: 2.4 },
  ], 12);
  builder.addAt(north, mats.ivory, CX, 0, Z0, 0, Math.PI, 0);
  const west = makeWallGeometry(40, H, L.gravity.wallT, [
    { x: 0, width: 11, baseY: 14, spring: 2.6 },
  ], 30);
  builder.addAt(west, mats.ivory, X0, 0, 0, 0, -Math.PI / 2, 0);
  const eastFace = makeWallGeometry(40, H, 0.22, [{ x: 0, width: 12, spring: 14 }], 30);
  builder.addAt(eastFace, mats.ivoryShade, X1 - 1.4, 0, 0, 0, -Math.PI / 2, 0);

  // west window assembly
  builder.addAt(makeArchFrameGeometry(11, 2.6, 0.4, 0.7, 30), mats.stoneDark, X0 + 0.12, 14, 0, 0, Math.PI / 2, 0);
  builder.addAt(makeArchFrameGeometry(11, 2.6, 0.1, 0.8, 30), mats.bronze, X0 + 0.15, 14, 0, 0, Math.PI / 2, 0);
  for (const off of [-2.8, 0, 2.8]) builder.box(mats.stoneDark, 0.24, 7.3, 0.4, X0 + 0.3, 17.6, off + 0);
  builder.box(mats.stoneDark, 0.4, 0.25, 11, X0 + 0.3, 20.9, 0);
  builder.box(mats.bronze, 0.5, 0.05, 11.2, X0 + 0.26, 14.02, 0);
  builder.box(mats.stoneDark, 0.5, 0.45, 11.8, X0 + 0.45, 13.85, 0);

  // north window
  builder.addAt(makeArchFrameGeometry(7, 2.4, 0.32, 0.6, 26), mats.stoneDark, -79, 12, Z0 + 0.1, 0, 0, 0);
  builder.addAt(makeArchFrameGeometry(7, 2.4, 0.08, 0.68, 26), mats.bronze, -79, 12, Z0 + 0.12, 0, 0, 0);
  for (const off of [-1.6, 1.6]) builder.box(mats.bronze, 0.06, 5.5, 0.15, -79 + off, 15.1, Z0 + 0.16);
  builder.box(mats.bronze, 0.06, 5.5, 0.15, -79, 15.1, Z0 + 0.16);
  builder.box(mats.bronze, 6.6, 0.06, 0.15, -79, 15.6, Z0 + 0.16);
  builder.box(mats.stoneDark, 7.6, 0.34, 1.0, -79, 11.9, Z0 + 0.4);

  /* ── wainscot + pilasters + cornice ────────────────────────────── */
  builder.box(mats.wainscot, 58, 3.2, 0.16, CX, 1.6, Z1 - 0.08);
  builder.box(mats.bronze, 58, 0.05, 0.2, CX, 3.22, Z1 - 0.08);
  builder.box(mats.wainscot, 58, 3.2, 0.16, CX, 1.6, Z0 + 0.08);
  builder.box(mats.bronze, 58, 0.05, 0.2, CX, 3.22, Z0 + 0.08);
  builder.box(mats.wainscot, 0.16, 3.2, 40, X0 + 0.08, 1.6, 0);
  builder.box(mats.bronze, 0.2, 0.05, 40, X0 + 0.08, 3.22, 0);
  builder.box(mats.wainscot, 0.16, 3.2, 40, X1 - 1.5, 1.6, 0);
  builder.box(mats.bronze, 0.2, 0.05, 40, X1 - 1.5, 3.22, 0);

  const pilX = [-84, -73, -61, -49, -39];
  for (const x of pilX) {
    for (const z of [Z0 + 0.25, Z1 - 0.25]) {
      builder.box(mats.ivory, 1.1, 22, 0.45, x, 11, z);
      builder.box(mats.stoneDark, 1.5, 0.5, 0.7, x, 0.25, z);
      builder.box(mats.stoneDark, 1.55, 0.35, 0.75, x, 22.1, z);
      builder.box(mats.bronze, 1.6, 0.06, 0.8, x, 21.9, z);
    }
  }
  for (const z of [-13, -4, 4, 13]) {
    builder.box(mats.ivory, 0.45, 22, 1.1, X0 + 0.25, 11, z);
    builder.box(mats.stoneDark, 0.7, 0.5, 1.5, X0 + 0.25, 0.25, z);
    builder.box(mats.stoneDark, 0.75, 0.35, 1.55, X0 + 0.25, 22.1, z);
  }

  // cornice
  builder.box(mats.ivory, 58, 1.1, 0.45, CX, 22.7, Z1 - 0.25);
  builder.box(mats.ivory, 58, 1.1, 0.45, CX, 22.7, Z0 + 0.25);
  builder.box(mats.ivory, 0.45, 1.1, 40, X0 + 0.25, 22.7, 0);
  builder.box(mats.ivory, 0.45, 1.1, 40, X1 - 1.5, 22.7, 0);
  builder.box(mats.bronze, 58, 0.05, 0.55, CX, 22.18, Z1 - 0.25);
  builder.box(mats.bronze, 58, 0.05, 0.55, CX, 22.18, Z0 + 0.25);
  builder.box(mats.bronze, 0.55, 0.05, 40, X0 + 0.25, 22.18, 0);

  // ceiling & coffers
  builder.box(mats.ceiling, 58, 0.2, 40, CX, H, 0);
  for (const z of [-13, -6.5, 6.5, 13]) {
    builder.box(mats.ivory, 58, 0.6, 0.42, CX, H - 0.45, z);
  }
  for (const x of [-80, -68, -54, -42]) {
    builder.box(mats.ivory, 0.42, 0.6, 40, x, H - 0.45, 0);
  }
  // central oculus drum
  builder.cyl(mats.stoneDeep, 4.0, 4.0, 0.7, 48, -61, H - 0.3, 0, 0, 0, 0, false);
  builder.torus(mats.bronze, 4.05, 0.12, -61, H - 0.7, 0, -Math.PI / 2, 0, 0, Math.PI * 2, 64);
  builder.disc(mats.glowDim, 3.75, -61, H - 0.68, 0, 48);
  builder.ring(mats.bronze, 1.1, 1.35, -61, H - 0.7, 0, 48);

  /* ── doors ─────────────────────────────────────────────────────── */
  addDoor(builder, mats, { x: -75, y: 9.2, z: Z1 - 0.15, ry: Math.PI, width: 3.1, height: 5.2, glow: true });
  addDoor(builder, mats, { x: -47, y: 0, z: Z0 + 0.18, ry: 0, width: 3.4, height: 5.6, glow: true });
  addDoor(builder, mats, { x: -33.62, y: 6.5, z: 11, ry: -Math.PI / 2, width: 2.4, height: 4.2, glow: true });

  // ceiling hatch
  builder.box(mats.stoneDark, 3.6, 0.24, 5.2, -45, H - 0.16, 6);
  builder.box(mats.blackMatte, 3.0, 0.22, 4.6, -45, H - 0.27, 6);
  builder.box(mats.glow, 2.5, 0.02, 0.04, -45, H - 0.4, 6);
  builder.box(mats.bronze, 3.7, 0.08, 0.1, -45, H - 0.42, 3.45);
  builder.box(mats.bronze, 3.7, 0.08, 0.1, -45, H - 0.42, 8.55);

  // wall sconces
  for (const [x, z, ry] of [[-84, Z1 - 0.4, Math.PI], [-73, Z1 - 0.4, Math.PI], [-49, Z1 - 0.4, Math.PI], [-39, Z1 - 0.4, Math.PI], [-84, Z0 + 0.4, 0], [-73, Z0 + 0.4, 0], [-39, Z0 + 0.4, 0]]) {
    addWallLamp(builder, mats, { x, y: 7.2, z, ry, height: 1.1 });
  }

  /* ── normal-gravity sitting room ──────────────────────────────── */
  const floorFrame = new Frame(builder);
  addRug(builder, mats, floorFrame.child(-49, 0, 0, 0, Math.PI / 2, 0), { w: 8.6, d: 6.4, material: mats.fabricBlue });
  addSofa(builder, mats, floorFrame, { x: -46.6, z: 0, ry: -Math.PI / 2 });
  addTable(builder, mats, floorFrame, { x: -50, z: 0, w: 1.7, d: 1.1, h: 0.66 });
  addChair(builder, mats, floorFrame, { x: -50.2, z: -2.4, ry: 0.25, fabric: mats.fabricRust });
  addChair(builder, mats, floorFrame, { x: -50.2, z: 2.4, ry: Math.PI - 0.25, fabric: mats.fabricRust });
  addLampObject(builder, mats, floorFrame, { x: -44.8, z: 2.8, h: 2.1 });
  addBookshelf(builder, mats, floorFrame, { x: -43.2, z: -3.4, ry: -Math.PI / 2, w: 1.5, h: 2.3 });
  addTable(builder, mats, floorFrame, { x: -54.5, z: -3.8, w: 0.8, d: 0.8, h: 0.5 });

  // potted plants
  for (const [px, pz] of [[-44.6, 5.8], [-55.5, 5.6], [-42.5, -6.3]]) {
    builder.cyl(mats.wainscot, 0.42, 0.3, 0.75, 16, px, 0.375, pz);
    builder.cyl(mats.bronze, 0.45, 0.45, 0.06, 16, px, 0.74, pz);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      builder.addAt(new THREE.IcosahedronGeometry(0.42 + Math.random() * 0.16, 0), mats.ivoryShade, px + Math.cos(a) * 0.28, 1.1 + Math.random() * 0.5, pz + Math.sin(a) * 0.28);
    }
  }

  // chandelier
  {
    const cy = 15.4;
    builder.torus(mats.bronze, 1.5, 0.05, -49, cy, 0, -Math.PI / 2, 0, 0, Math.PI * 2, 48);
    builder.cyl(mats.bronze, 0.05, 0.05, H - cy, 6, -49, (cy + H) / 2, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      builder.cyl(mats.ivoryShade, 0.06, 0.08, 0.3, 8, -49 + Math.cos(a) * 1.5, cy + 0.18, Math.sin(a) * 1.5);
      builder.addAt(new THREE.SphereGeometry(0.055, 10, 8), mats.glowHot, -49 + Math.cos(a) * 1.5, cy + 0.35, Math.sin(a) * 1.5);
    }
  }

  /* ── side-mounted parlour on the west wall ─────────────────────── */
  const wallFrame = new Frame(builder);
  const parlorRoot = wallFrame.child(-89.94, 7.4, -2.5, 0, 0, -Math.PI / 2, 2.0);
  addRug(builder, mats, parlorRoot, { w: 7.6, d: 6.2, material: mats.fabricRust });
  addSofa(builder, mats, parlorRoot, { x: 0, z: -2.1, fabric: mats.fabricBlue });
  addTable(builder, mats, parlorRoot, { x: 0, z: -0.7, w: 1.5, d: 1.0, h: 0.62 });
  addChair(builder, mats, parlorRoot, { x: -2.0, z: 0.4, ry: 2.4, fabric: mats.fabricRust });
  addChair(builder, mats, parlorRoot, { x: 2.0, z: 0.4, ry: -2.4, fabric: mats.fabricRust });
  addLampObject(builder, mats, parlorRoot, { x: -2.9, z: -2.3, h: 1.7 });
  addBookshelf(builder, mats, parlorRoot, { x: 2.9, z: -2.2, ry: 0.7, w: 1.2, h: 1.9 });
  // pictures hung on the physical wall
  addPicture(builder, mats, wallFrame.child(-89.9, 12.6, -2.4, 0, Math.PI / 2, 0), { w: 3.0, h: 2.2 });
  addPicture(builder, mats, wallFrame.child(-89.9, 11.4, 2.6, 0, Math.PI / 2, 0), { w: 1.9, h: 2.6 });
  // curtains framing the window above
  for (const s of [-1, 1]) {
    builder.box(mats.fabricBlue, 0.34, 7.6, 1.1, X0 + 0.34, 18.2, s * 7.6);
    builder.box(mats.fabricBlue, 0.3, 6.4, 0.9, X0 + 0.32, 17.6, s * 9.2);
    builder.box(mats.bronze, 0.5, 0.07, 1.3, X0 + 0.4, 22.1, s * 8.4);
  }
  builder.box(mats.bronze, 0.07, 0.07, 18.6, X0 + 0.4, 22.2, 0);

  // gravity-defying pendant lamp hanging sideways out of the wall parlour
  builder.cyl(mats.bronze, 0.02, 0.02, 2.6, 6, -86.7, 14.8, 2.6, 0, 0, Math.PI / 2);
  builder.cyl(mats.ivoryShade, 0.34, 0.2, 0.34, 16, -85.4, 14.8, 2.6, 0, 0, Math.PI / 2);
  builder.addAt(new THREE.SphereGeometry(0.11, 12, 10), mats.glowHot, -85.32, 14.8, 2.6);

  /* ── upside-down dining room on the ceiling ────────────────────── */
  const ceilFrame = new Frame(builder);
  const diningRoot = ceilFrame.child(-57.5, H - 0.02, 0, Math.PI, 0, 0, 1.9);
  addRug(builder, mats, diningRoot, { w: 7, d: 5.2, material: mats.fabricBlue });
  addTable(builder, mats, diningRoot, { x: 0, z: 0, w: 2.2, d: 1.2, h: 0.74 });
  for (const [cx, cz, ry] of [[-1.2, -0.9, 0.4], [0.3, -1.0, 0], [1.3, 0.8, Math.PI + 0.3], [-0.7, 1.0, Math.PI - 0.2]]) {
    addChair(builder, mats, diningRoot, { x: cx, z: cz, ry, fabric: mats.fabricRust });
  }
  addLampObject(builder, mats, diningRoot, { x: -2.6, z: -1.7, h: 1.8 });
  // pendant under the table, pointing the wrong way
  builder.cyl(mats.bronze, 0.02, 0.02, 1.8, 6, -57.5, H - 2.1, 0);
  builder.cyl(mats.ivoryShade, 0.42, 0.26, 0.36, 16, -57.5, H - 3.0, 0);
  builder.addAt(new THREE.SphereGeometry(0.12, 12, 10), mats.glowHot, -57.5, H - 3.14, 0);

  // a second parlour pinned to the north wall, close to the entry arch
  const northFrame = new Frame(builder);
  const northRoot = northFrame.child(-44, 8.0, Z0 + 0.15, Math.PI / 2, 0, 0, 1.8);
  addRug(builder, mats, northRoot, { w: 6.4, d: 5.2, material: mats.fabricBlue });
  addChair(builder, mats, northRoot, { x: 0, z: 0, ry: 0.2, fabric: mats.fabricRust });
  addTable(builder, mats, northRoot, { x: -1.5, z: -0.4, w: 0.8, d: 0.8, h: 0.52 });
  addLampObject(builder, mats, northRoot, { x: 2.2, z: -1.4, h: 1.7 });
  addBookshelf(builder, mats, northRoot, { x: -2.6, z: -1.6, ry: 0.4, w: 1.1, h: 1.7 });
  addPicture(builder, mats, northFrame.child(-41, 9.6, Z0 + 0.14, 0, 0, 0), { w: 1.2, h: 0.9 });
  builder.box(mats.bronze, 0.06, 0.06, 6.6, -44, 13.4, Z0 + 0.2);
  builder.box(mats.fabricRust, 0.05, 7.4, 6.0, -44, 9.6, Z0 + 0.22);

  // side-mounted chairs on the south wall
  const southFrame = new Frame(builder);
  const southRoot = southFrame.child(-73, 12, Z1 - 0.15, -Math.PI / 2, 0, 0);
  addChair(builder, mats, southRoot, { x: 0, z: 0, ry: 0.3, fabric: mats.fabricRust });
  addTable(builder, mats, southRoot, { x: 0, z: -1.4, w: 0.7, d: 0.7, h: 0.5 });

  /* ── floating relic, chair and books ──────────────────────────── */
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0xdae4ec,
    metalness: 1,
    roughness: 0.05,
    envMapIntensity: 3.4,
  });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1.65, 64, 48), orbMat);
  orb.position.set(-61, 11.4, 0);
  orb.castShadow = true;
  scene.add(orb);
  collision.addSphere(new THREE.Vector3(-61, 11.4, 0), 2.2);

  // a halo ring of water around the orb
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.035, 8, 128),
    new THREE.MeshPhysicalMaterial({
      color: 0x9fc4e0, metalness: 0.4, roughness: 0.1, transparent: true, opacity: 0.55, envMapIntensity: 2,
    })
  );
  halo.rotation.x = Math.PI / 2.3;
  halo.position.copy(orb.position);
  scene.add(halo);

  // floating armchair
  const chairGroup = new THREE.Group();
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.6), mats.fabricRust);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.1), mats.fabricRust);
  chairBack.position.set(0, 0.4, -0.26);
  chairBack.rotation.x = -0.12;
  const chairBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.56), mats.wood);
  chairBase.position.y = -0.09;
  const legs = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.05), mats.wood);
    leg.position.set(sx * 0.24, -0.32, sz * 0.23);
    legs.push(leg);
  }
  chairGroup.add(chairSeat, chairBack, chairBase, ...legs);
  chairGroup.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(chairGroup);

  // floating books
  const bookMats = [mats.fabricRust, mats.fabricBlue, mats.ivoryShade, mats.bronze, mats.wood];
  const books = [];
  for (let i = 0; i < 9; i++) {
    const w = 0.16 + Math.random() * 0.2;
    const h = 0.035 + Math.random() * 0.03;
    const d = 0.24 + Math.random() * 0.12;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bookMats[i % bookMats.length]);
    m.castShadow = true;
    scene.add(m);
    books.push({ mesh: m, radius: 3.6 + Math.random() * 2.4, speed: 0.05 + Math.random() * 0.07, phase: Math.random() * 6.28, yOff: (Math.random() - 0.5) * 4 });
  }

  // suspended droplets
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: 0xcfe6f5, metalness: 0.2, roughness: 0.03, transparent: true, opacity: 0.6, envMapIntensity: 2.4,
  });
  const drops = [];
  for (let i = 0; i < 16; i++) {
    const r = 0.04 + Math.random() * 0.07;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), dropMat);
    scene.add(m);
    drops.push({ mesh: m, angle: Math.random() * Math.PI * 2, radius: 1.4 + Math.random() * 3.4, speed: 0.05 + Math.random() * 0.1, phase: Math.random() * 5, rise: 0.4 + Math.random() * 0.7 });
  }

  // floating miniature plinth fragments
  for (const [fx, fy, fz, s] of [[-70, 16, -9, 1.3], [-51, 19.5, 9, 1.0], [-76, 23, 11, 0.8]]) {
    builder.cyl(mats.stoneDark, s, s * 0.8, 0.28, 5, fx, fy, fz, 0.1, fx * 0.1, 0.06);
    builder.addAt(new THREE.SphereGeometry(0.12, 10, 8), mats.glowHot, fx, fy + 0.25, fz);
    collision.addBoxC(fx, fy, fz, s * 1.8, 0.35, s * 1.8);
  }

  /* ── collision shell ──────────────────────────────────────────── */
  collision.addBox(X0 - 1, -1, Z0, X1, 0.02, Z1);
  collision.addBox(X0, H, Z0, X1, H + 3, Z1);
  collision.addBox(X0, 0, Z1, X1, H, Z1 + 1.4);
  collision.addBox(X0, 0, Z0 - 1.4, X1, H, Z0);
  collision.addBox(X0 - 1.4, 0, Z0, X0, H, Z1);
  // shared east wall, minus the entry arch
  collision.addBox(X1 - 1.4, 0, -20, X1, 26, -6);
  collision.addBox(X1 - 1.4, 0, 6, X1, 26, 20);
  collision.addBox(X1 - 1.4, 20, -6, X1, 26, 6);

  // ceiling dining table
  collision.addBox(-58.8, 24.7, -1.4, -56.2, 25.4, 1.4);

  /* ── lighting ──────────────────────────────────────────────────── */
  const lights = {};
  lights.parlor = new THREE.PointLight(0xffa96f, 800, 20, 2);
  lights.parlor.position.set(-85.6, 10.6, 0);
  scene.add(lights.parlor);


  lights.coolWindow = new THREE.PointLight(0x7fa8d6, 460, 22, 2);
  lights.coolWindow.position.set(-86.5, 17.5, 0);
  scene.add(lights.coolWindow);

  lights.oculus = new THREE.PointLight(0xffd0a0, 1250, 30, 2);
  lights.oculus.position.set(-61, 24.6, 0);
  scene.add(lights.oculus);

  return {
    lights,
    update(t) {
      orb.position.y = 11.4 + Math.sin(t * 0.6) * 0.28;
      orb.rotation.y = t * 0.1;
      halo.position.copy(orb.position);
      halo.rotation.z = t * 0.12;
      halo.rotation.x = Math.PI / 2.3 + Math.sin(t * 0.3) * 0.05;

      const a = t * 0.13;
      chairGroup.position.set(-61 + Math.cos(a) * 4.2, 11.2 + Math.sin(t * 0.5) * 0.5, Math.sin(a) * 4.2);
      chairGroup.rotation.set(Math.sin(t * 0.21) * 0.35, -a + 0.8, Math.cos(t * 0.17) * 0.28);

      for (const b of books) {
        const ang = t * b.speed + b.phase;
        b.mesh.position.set(
          -61 + Math.cos(ang) * b.radius,
          11.4 + b.yOff + Math.sin(ang * 1.3) * 0.5,
          Math.sin(ang) * b.radius
        );
        b.mesh.rotation.x += 0.003;
        b.mesh.rotation.y += 0.002;
        b.mesh.rotation.z += 0.001;
      }
      for (const d of drops) {
        const ang = t * d.speed + d.phase;
        const rise = ((t * d.rise + d.phase) % 7);
        d.mesh.position.set(
          -61 + Math.cos(ang) * d.radius,
          2.4 + rise,
          Math.sin(ang) * d.radius
        );
      }
      lights.parlor.intensity = 760 + Math.sin(t * 1.4) * 60;
      lights.oculus.intensity = 1100 + Math.sin(t * 0.8) * 70;
    },
  };
}
