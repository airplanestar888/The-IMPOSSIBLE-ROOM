import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ──────────────────────────────────────────────────────────────────
   Architectural primitives
   ────────────────────────────────────────────────────────────────── */

export function makeArchShape(width, springHeight, cx = 0) {
  const r = width / 2;
  const s = new THREE.Shape();
  s.moveTo(cx - r, 0);
  s.lineTo(cx - r, springHeight);
  s.absarc(cx, springHeight, r, Math.PI, 0, true);
  s.lineTo(cx + r, 0);
  s.lineTo(cx - r, 0);
  return s;
}

/**
 * A wall panel in local XY space (0..height) extruded along +Z.
 * openings: [{ x, width, baseY, spring }] where the arch apex is baseY + spring + width/2.
 */
export function makeWallGeometry(width, height, thickness, openings = [], curveSegments = 28) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.lineTo(-width / 2, 0);

  for (const o of openings) {
    const r = o.width / 2;
    const cx = o.x ?? 0;
    const base = o.baseY ?? 0;
    const spring = o.spring ?? Math.max(1, o.height - r);
    const p = new THREE.Path();
    p.moveTo(cx - r, base);
    p.lineTo(cx - r, base + spring);
    p.absarc(cx, base + spring, r, Math.PI, 0, true);
    p.lineTo(cx + r, base);
    p.lineTo(cx - r, base);
    shape.holes.push(p);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments,
    steps: 1,
  });
  geo.computeVertexNormals();
  return geo;
}

/** A U-shaped arch surround. Local XY, extruded along +Z. */
export function makeArchFrameGeometry(width, springHeight, band = 0.5, depth = 0.6, curveSegments = 28) {
  const r = width / 2;
  const outer = new THREE.Shape();
  outer.moveTo(-(r + band), 0);
  outer.lineTo(-(r + band), springHeight);
  outer.absarc(0, springHeight, r + band, Math.PI, 0, true);
  outer.lineTo(r + band, 0);
  outer.lineTo(-(r + band), 0);

  const hole = new THREE.Path();
  hole.moveTo(-r, 0);
  hole.lineTo(-r, springHeight);
  hole.absarc(0, springHeight, r, Math.PI, 0, true);
  hole.lineTo(r, 0);
  hole.lineTo(-r, 0);
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: false,
    curveSegments,
    steps: 1,
  });
  geo.computeVertexNormals();
  return geo;
}

export function archApex(width, springHeight, baseY = 0) {
  return baseY + springHeight + width / 2;
}

/* ──────────────────────────────────────────────────────────────────
   Floor levels / moldings
   ────────────────────────────────────────────────────────────────── */

export function addWainscotWall(builder, mats, {
  x1, z1, x2, z2, height = 2.0, thickness = 0.12, inward = 1,
}) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const nx = (-dz / len) * inward;
  const nz = (dx / len) * inward;
  const yaw = Math.atan2(nx, nz);
  builder.box(mats.wainscot, len, height, thickness, (x1 + x2) / 2 + nx * thickness / 2, height / 2, (z1 + z2) / 2 + nz * thickness / 2, yaw);
  builder.box(mats.bronze, len - 0.1, 0.045, thickness + 0.05, (x1 + x2) / 2 + nx * thickness / 2, height, (z1 + z2) / 2 + nz * thickness / 2, yaw);
}

export function addBalustrade(builder, mats, {
  x1, z1, x2, z2, y, height = 1.15, spacing = 0.55, material = mats.stoneDark, railMaterial = mats.bronze,
  posts = true,
}) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;
  const yaw = Math.atan2(ux, uz);
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;

  builder.box(material, len, 0.14, 0.34, cx, y + 0.07, cz, yaw);
  builder.box(material, len, 0.09, 0.26, cx, y + height - 0.08, cz, yaw);
  builder.box(railMaterial, len, 0.04, 0.12, cx, y + height + 0.02, cz, yaw);

  const count = Math.max(2, Math.floor(len / spacing));
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const px = x1 + dx * t;
    const pz = z1 + dz * t;
    builder.cyl(material, 0.055, 0.075, height - 0.2, 8, px, y + height / 2, pz);
  }

  if (posts) {
    const postCount = Math.max(1, Math.round(len / 2.6));
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      const px = x1 + dx * t;
      const pz = z1 + dz * t;
      builder.box(railMaterial, 0.18, height + 0.12, 0.18, px, y + (height + 0.12) / 2, pz, yaw);
    }
  }
}

export function addColumn(builder, mats, {
  x, z, baseY = 0, height = 36, radius = 0.85, mat = mats.stoneDark, accent = mats.bronze,
  plinth = 1.5,
}) {
  const baseH = 0.55;
  builder.box(mat, radius * 2.8, baseH, radius * 2.8, x, baseY + baseH / 2, z);
  builder.box(mat, radius * 2.2, 0.28, radius * 2.2, x, baseY + baseH + 0.14, z);
  builder.cyl(accent, radius * 1.03, radius * 1.03, 0.08, 24, x, baseY + baseH + 0.3, z);

  const shaftH = height - plinth * 2;
  builder.cyl(mat, radius * 0.86, radius, shaftH, 24, x, baseY + plinth + shaftH / 2, z);

  // subtle flutes
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.16;
    const fx = x + Math.cos(a) * radius * 0.92;
    const fz = z + Math.sin(a) * radius * 0.92;
    builder.box(mats.stoneDeep, 0.075, shaftH * 0.9, 0.075, fx, baseY + plinth + shaftH / 2, fz);
  }

  const capY = baseY + height - plinth * 0.72;
  builder.cyl(accent, radius * 1.05, radius * 0.98, 0.1, 24, x, capY - 0.32, z);
  builder.box(mat, radius * 2.5, 0.32, radius * 2.5, x, capY, z);
  builder.box(mat, radius * 3.0, 0.22, radius * 3.0, x, capY + 0.27, z);
}

/* ──────────────────────────────────────────────────────────────────
   Stairs
   ────────────────────────────────────────────────────────────────── */

/**
 * Build a straight flight of floating stone treads with bronze nosings, stringers and optional railing.
 * Returns step collision boxes [{x,y,z,w,h,d}] (axis-aligned only for axis-aligned directions).
 */
export function addStairFlight(builder, mats, {
  start, direction, steps = 12, rise = 0.34, tread = 1.1, width = 2.2, yawOffset = 0,
  material = mats.stoneDark, trim = mats.bronze, rail = true, thickness = 0.2,
  startY = null, noStringers = false,
}) {
  const dir = new THREE.Vector3(direction.x, 0, direction.z).normalize();
  const normal = new THREE.Vector3(-dir.z, 0, dir.x);
  const y0 = startY ?? start.y;
  const yaw = Math.atan2(dir.x, dir.z);
  const boxes = [];

  for (let i = 0; i < steps; i++) {
    const d0 = i * tread;
    const d1 = d0 + tread;
    const top = y0 + (i + 1) * rise;
    const cx = start.x + dir.x * (d0 + d1) * 0.5;
    const cz = start.z + dir.z * (d0 + d1) * 0.5;

    builder.box(material, width, thickness, tread + 0.06, cx, top - thickness / 2, cz, yaw);
    // nosing strip on the leading edge
    const nx = start.x + dir.x * d1;
    const nz = start.z + dir.z * d1;
    builder.box(trim, width * 0.96, 0.028, 0.055, nx - dir.x * 0.028, top + 0.014, nz - dir.z * 0.028, yaw);

    boxes.push({ x: cx, y: top - thickness / 2, z: cz, w: width, h: thickness, d: tread + 0.06, yaw });
  }

  const totalRun = steps * tread;
  const endY = y0 + steps * rise;
  const a = new THREE.Vector3(start.x, y0 - 0.16, start.z);
  const b = new THREE.Vector3(start.x + dir.x * totalRun, endY - 0.16, start.z + dir.z * totalRun);

  if (!noStringers) {
    const off = width / 2 - 0.16;
    for (const s of [-1, 1]) {
      const p0 = a.clone().addScaledVector(normal, off * s);
      const p1 = b.clone().addScaledVector(normal, off * s);
      builder.tube(trim, p0, p1, 0.085, 6);
    }
  }

  if (rail) {
    for (const s of [-1, 1]) {
      const h = 0.95;
      const r0 = new THREE.Vector3(start.x, y0 + h, start.z).addScaledVector(normal, (width / 2 - 0.1) * s);
      const r1 = new THREE.Vector3(start.x + dir.x * totalRun, endY + h, start.z + dir.z * totalRun).addScaledVector(normal, (width / 2 - 0.1) * s);
      builder.tube(trim, r0, r1, 0.035, 6);
      for (let i = 0; i <= steps; i += 3) {
        const p = new THREE.Vector3(
          start.x + dir.x * Math.min(totalRun, i * tread + tread * 0.5),
          y0 + (i + 1) * rise,
          start.z + dir.z * Math.min(totalRun, i * tread + tread * 0.5)
        ).addScaledVector(normal, (width / 2 - 0.1) * s);
        builder.tube(trim, p, p.clone().setY(p.y + h - 0.05), 0.022, 5);
      }
    }
  }

  return { boxes, endY, end: new THREE.Vector3(start.x + dir.x * totalRun, endY, start.z + dir.z * totalRun), yaw, yawOffset };
}

/* ──────────────────────────────────────────────────────────────────
   Decor
   ────────────────────────────────────────────────────────────────── */

export function addWallLamp(builder, mats, { x, y, z, ry = 0, height = 1.3 }) {
  const dx = Math.sin(ry);
  const dz = Math.cos(ry);
  builder.box(mats.bronze, 0.28, height, 0.08, x, y, z, ry);
  builder.box(mats.glowHot, 0.055, height * 0.72, 0.05, x + dx * 0.09, y, z + dz * 0.09, ry);
  builder.box(mats.bronze, 0.42, 0.07, 0.2, x + dx * 0.08, y + height / 2, z + dz * 0.08, ry);
  builder.box(mats.bronze, 0.42, 0.07, 0.2, x + dx * 0.08, y - height / 2, z + dz * 0.08, ry);
  builder.box(mats.glow, 0.14, height * 0.9, 0.01, x + dx * 0.04, y, z + dz * 0.04, ry);
}

export function addDoor(builder, mats, {
  x, y, z, ry = 0, width = 2.4, height = 4.2, glow = true, frameDepth = 0.6,
}) {
  const nx = Math.sin(ry);
  const nz = Math.cos(ry);
  const tx = Math.cos(ry);
  const tz = -Math.sin(ry);
  const frame = makeArchFrameGeometry(width, height - width / 2, 0.28, frameDepth);
  builder.addAt(frame, mats.bronze, x, y, z, 0, ry, 0);
  builder.box(mats.blackMatte, width * 0.94, height * 0.9, 0.1, x + nx * 0.04, y + height * 0.46, z + nz * 0.04, ry);

  // twin bronze leaves
  const leafW = width * 0.41;
  for (const s of [-1, 1]) {
    const cx = x + tx * s * width * 0.235 + nx * 0.09;
    const cz = z + tz * s * width * 0.235 + nz * 0.09;
    builder.box(mats.bronze, leafW, height * 0.74, 0.06, cx, y + height * 0.41, cz, ry);
    builder.box(mats.bronzeBright, leafW * 0.72, height * 0.3, 0.02, cx + nx * 0.045, y + height * 0.62, cz + nz * 0.045, ry);
    builder.box(mats.bronzeBright, leafW * 0.72, height * 0.3, 0.02, cx + nx * 0.045, y + height * 0.24, cz + nz * 0.045, ry);
    builder.box(mats.bronzeBright, leafW * 0.9, 0.03, 0.03, cx + nx * 0.045, y + height * 0.435, cz + nz * 0.045, ry);
  }
  if (glow) {
    builder.box(mats.glowHot, 0.035, height * 0.52, 0.02, x + nx * 0.14, y + height * 0.4, z + nz * 0.14, ry);
    builder.box(mats.glow, width * 0.86, 0.025, 0.02, x + nx * 0.105, y + height * 0.06, z + nz * 0.105, ry);
  }
}

export function addFrieze(builder, mats, {
  x1, z1, x2, z2, y, height = 1.1, depth = 0.35, material = mats.ivory,
}) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  builder.box(material, len, height, depth, (x1 + x2) / 2, y, (z1 + z2) / 2, yaw);
  builder.box(mats.bronze, len, 0.045, depth + 0.08, (x1 + x2) / 2, y - height / 2, (z1 + z2) / 2, yaw);
  builder.box(mats.bronze, len, 0.045, depth + 0.08, (x1 + x2) / 2, y + height / 2, (z1 + z2) / 2, yaw);
}

/** Transformable local frame for building furniture at arbitrary orientations. */
export class Frame {
  constructor(builder, matrix = new THREE.Matrix4()) {
    this.builder = builder;
    this.matrix = matrix;
  }

  child(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scale = 1) {
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(scale, scale, scale)
    );
    return new Frame(this.builder, this.matrix.clone().multiply(local));
  }

  _matrix(x, y, z, rx, ry, rz, sx, sy, sz) {
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz)
    );
    return this.matrix.clone().multiply(local);
  }

  add(geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    this.builder.add(geo, material, this._matrix(x, y, z, rx, ry, rz, 1, 1, 1));
  }

  box(material, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    this.add(new THREE.BoxGeometry(w, h, d), material, x, y, z, rx, ry, rz);
  }

  rbox(material, w, h, d, r, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    this.add(new RoundedBoxGeometry(w, h, d, 3, r), material, x, y, z, rx, ry, rz);
  }

  cyl(material, rt, rb, h, seg, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    this.add(new THREE.CylinderGeometry(rt, rb, h, seg), material, x, y, z, rx, ry, rz);
  }

  globe(material, radius, x = 0, y = 0, z = 0, seg = 16) {
    this.add(new THREE.SphereGeometry(radius, seg, seg), material, x, y, z);
  }
}

/* ──────────────────────────────────────────────────────────────────
   Furniture sets (all local Y-up, origin on the floor)
   ────────────────────────────────────────────────────────────────── */

export function addChair(builder, mats, frame, { fabric = mats.fabricBlue, x = 0, y = 0, z = 0, ry = 0, scale = 1 } = {}) {
  const f = frame.child(x, y, z, 0, ry, 0);
  f.rbox(mats.wood, 0.5 * scale, 0.08 * scale, 0.5 * scale, 0.03, 0, 0.46 * scale, 0);
  f.rbox(fabric, 0.46 * scale, 0.05 * scale, 0.45 * scale, 0.02, 0, 0.51 * scale, 0);
  f.rbox(fabric, 0.46 * scale, 0.55 * scale, 0.07 * scale, 0.035, 0, 0.85 * scale, -0.235 * scale, -0.12, 0, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      f.box(mats.wood, 0.045 * scale, 0.44 * scale, 0.045 * scale, sx * 0.2 * scale, 0.22 * scale, sz * 0.2 * scale);
    }
  }
  f.box(mats.wood, 0.5 * scale, 0.045 * scale, 0.045 * scale, 0, 0.3 * scale, 0.2 * scale);
}

export function addTable(builder, mats, frame, { x = 0, y = 0, z = 0, w = 0.9, d = 0.9, h = 0.72, scale = 1 } = {}) {
  const f = frame.child(x, y, z);
  f.rbox(mats.wood, w * scale, 0.06 * scale, d * scale, 0.02, 0, h * scale, 0);
  f.box(mats.bronze, w * scale - 0.04, 0.02, d * scale - 0.04, 0, h * scale + 0.03, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      f.box(mats.iron, 0.05 * scale, h * scale, 0.05 * scale, sx * (w / 2 - 0.07) * scale, h * scale / 2, sz * (d / 2 - 0.07) * scale);
    }
  }
}

export function addSofa(builder, mats, frame, { x = 0, y = 0, z = 0, ry = 0, fabric = mats.fabricRust } = {}) {
  const f = frame.child(x, y, z, 0, ry, 0);
  f.rbox(fabric, 1.9, 0.5, 0.85, 0.06, 0, 0.28, 0);
  f.rbox(fabric, 1.9, 0.55, 0.22, 0.05, 0, 0.66, -0.32, -0.1, 0, 0);
  f.rbox(mats.wood, 0.22, 0.5, 0.85, 0.05, 0.94, 0.3, 0);
  f.rbox(mats.wood, 0.22, 0.5, 0.85, 0.05, -0.94, 0.3, 0);
  for (const sx of [-1, 1]) {
    f.rbox(mats.fabricBlue, 0.34, 0.28, 0.62, 0.04, sx * 0.32, 0.66, 0.03);
  }
}

export function addBookshelf(builder, mats, frame, { x = 0, y = 0, z = 0, ry = 0, w = 1.2, h = 2.2 } = {}) {
  const f = frame.child(x, y, z, 0, ry, 0);
  f.box(mats.wood, w, h, 0.32, 0, h / 2, 0);
  const shelves = 5;
  for (let i = 0; i < shelves; i++) {
    const sy = 0.18 + (i / (shelves - 1)) * (h - 0.4);
    f.box(mats.blackMatte, w - 0.16, 0.035, 0.26, 0, sy - 0.02, 0.06);
    let bx = -w / 2 + 0.14;
    while (bx < w / 2 - 0.16) {
      const bw = 0.045 + Math.random() * 0.04;
      const bh = 0.18 + Math.random() * 0.12;
      if (bx + bw > w / 2 - 0.1) break;
      const colors = [mats.fabricRust, mats.fabricBlue, mats.ivoryShade, mats.bronze];
      f.box(colors[Math.floor(Math.random() * colors.length)], bw, bh, 0.19, bx + bw / 2, sy + bh / 2, 0.07);
      bx += bw + 0.012;
    }
  }
}

export function addLampObject(builder, mats, frame, { x = 0, y = 0, z = 0, h = 1.6 } = {}) {
  const f = frame.child(x, y, z);
  f.cyl(mats.bronze, 0.24, 0.28, 0.045, 20, 0, 0.02, 0);
  f.cyl(mats.bronze, 0.025, 0.03, h, 8, 0, h / 2, 0);
  f.cyl(mats.ivoryShade, 0.26, 0.34, 0.32, 20, 0, h, 0);
  f.globe(mats.glowHot, 0.13, 0, h - 0.03, 0, 12);
}

export function addRug(builder, mats, frame, { x = 0, y = 0, z = 0, w = 4, d = 3, material = mats.fabricBlue, color = null } = {}) {
  const f = frame.child(x, y, z);
  f.box(material, w, 0.02, d, 0, 0.012, 0);
  f.box(mats.bronze, w - 0.16, 0.006, 0.04, 0, 0.026, d / 2 - 0.12);
  f.box(mats.bronze, w - 0.16, 0.006, 0.04, 0, 0.026, -d / 2 + 0.12);
}

export function addPicture(builder, mats, frame, { x = 0, y = 0, z = 0, ry = 0, w = 1.2, h = 0.9 } = {}) {
  const f = frame.child(x, y, z, 0, ry, 0);
  f.box(mats.bronze, w, h, 0.06, 0, 0, 0);
  f.box(mats.fabricRust, w - 0.12, h - 0.12, 0.02, 0, 0, 0.045);
  f.box(mats.ivory, w - 0.3, h - 0.3, 0.01, 0, 0.02, 0.06);
  f.box(mats.stoneDeep, w - 0.42, h - 0.42, 0.01, -0.03, -0.02, 0.066);
}

export function addCeilingRose(builder, mats, x, y, z, radius = 0.9) {
  builder.ring(mats.bronze, radius * 0.7, radius, x, y, z, 48);
  builder.ring(mats.bronze, radius * 0.3, radius * 0.36, x, y - 0.01, z, 40);
  builder.disc(mats.ceiling, radius * 0.7, x, y + 0.01, z, 40);
}
