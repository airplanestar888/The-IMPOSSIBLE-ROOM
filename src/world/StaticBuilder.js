import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);

/**
 * Accumulates static geometry per material and merges it into one draw call per material.
 * World-space coordinates only — anything animated should be added directly to the scene.
 */
export class StaticBuilder {
  constructor() {
    this.buckets = new Map();
    this.count = 0;
  }

  add(geometry, material, matrix = null) {
    if (!geometry) return;
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    g.clearGroups();
    let arr = this.buckets.get(material);
    if (!arr) {
      arr = [];
      this.buckets.set(material, arr);
    }
    arr.push(g);
    this.count++;
  }

  /** Apply an arbitrary transform to a fresh geometry. */
  addAt(geometry, material, x, y, z, rx = 0, ry = 0, rz = 0, scale = null) {
    _e.set(rx, ry, rz);
    _q.setFromEuler(_e);
    _v.set(x, y, z);
    _s.set(scale?.x ?? 1, scale?.y ?? 1, scale?.z ?? 1);
    _m.compose(_v, _q, _s);
    this.add(geometry, material, _m);
  }

  box(material, w, h, d, x, y, z, ry = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    this.addAt(g, material, x, y, z, 0, ry, 0);
  }

  boxR(material, w, h, d, x, y, z, rx, ry, rz) {
    const g = new THREE.BoxGeometry(w, h, d);
    this.addAt(g, material, x, y, z, rx, ry, rz);
  }

  cyl(material, rTop, rBottom, h, seg, x, y, z, rx = 0, ry = 0, rz = 0, open = false) {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, open);
    this.addAt(g, material, x, y, z, rx, ry, rz);
  }

  torus(material, radius, tube, x, y, z, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2, tubularSegments = 48) {
    const g = new THREE.TorusGeometry(radius, tube, 8, tubularSegments, arc);
    this.addAt(g, material, x, y, z, rx, ry, rz);
  }

  ring(material, inner, outer, x, y, z, seg = 64) {
    const g = new THREE.RingGeometry(inner, outer, seg);
    this.addAt(g, material, x, y, z, -Math.PI / 2, 0, 0);
  }

  disc(material, radius, x, y, z, seg = 64) {
    const g = new THREE.CircleGeometry(radius, seg);
    this.addAt(g, material, x, y, z, -Math.PI / 2, 0, 0);
  }

  /** A cylinder between two points — great for rails and cables. */
  tube(material, a, b, radius, seg = 8) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const g = new THREE.CylinderGeometry(radius, radius, len, seg, 1, false);
    const m = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
    this.add(g, material, m);
  }

  finalize(scene) {
    const meshes = [];
    for (const [material, geometries] of this.buckets) {
      if (!geometries.length) continue;
      let merged;
      try {
        merged = mergeGeometries(geometries, false);
      } catch (err) {
        console.error('Merge failed for', material.name || material.uuid, err);
        merged = null;
      }
      if (!merged) {
        // Fallback: add pieces individually so nothing disappears.
        for (const g of geometries) {
          const mesh = new THREE.Mesh(g, material);
          mesh.castShadow = !material.userData.noShadow && !material.transparent;
          mesh.receiveShadow = true;
          mesh.matrixAutoUpdate = false;
          scene.add(mesh);
          meshes.push(mesh);
        }
        continue;
      }
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = !material.userData.noShadow && !material.transparent;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      meshes.push(mesh);
      for (const g of geometries) g.dispose();
    }
    this.buckets.clear();
    return meshes;
  }
}

/**
 * Adds a tiled stone floor made of slabs with tiny joints and subtle tone variation.
 * Geometry carries vertex colors so all slabs share a single material bucket.
 */
export function addTiledFloor(builder, material, {
  minX, maxX, minZ, maxZ, y = 0,
  tile = 4, gap = 0.045, height = 0.18,
  base = [0.22, 0.235, 0.26], variance = 0.02, warmChance = 0.06,
}) {
  const cols = Math.ceil((maxX - minX) / tile);
  const rows = Math.ceil((maxZ - minZ) / tile);
  const w = (maxX - minX) / cols;
  const d = (maxZ - minZ) / rows;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = minX + w * (i + 0.5);
      const z = minZ + d * (j + 0.5);
      const h = height + Math.random() * 0.022;
      const g = new THREE.BoxGeometry(w - gap, h, d - gap);
      const warm = Math.random() < warmChance;
      const v = 1 + (Math.random() - 0.5) * (variance / base[0] * 2);
      const r = (warm ? 0.25 : base[0]) * v;
      const gg = (warm ? 0.222 : base[1]) * v;
      const b = (warm ? 0.185 : base[2]) * v;
      const count = g.attributes.position.count;
      const colors = new Float32Array(count * 3);
      for (let k = 0; k < count; k++) {
        colors[k * 3] = r;
        colors[k * 3 + 1] = gg;
        colors[k * 3 + 2] = b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      g.translate(x, y - h / 2, z);
      builder.add(g, material);
    }
  }
}

/** Add a flat stone strip with vertex color (used for inlays and thresholds). */
export function addInlayStrip(builder, material, x, y, z, w, d, color, h = 0.02) {
  const g = new THREE.BoxGeometry(w, h, d);
  const count = g.attributes.position.count;
  const colors = new Float32Array(count * 3);
  for (let k = 0; k < count; k++) {
    colors[k * 3] = color[0];
    colors[k * 3 + 1] = color[1];
    colors[k * 3 + 2] = color[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.translate(x, y, z);
  builder.add(g, material);
}
