import * as THREE from 'three';

/**
 * Lightweight sphere-vs-AABB / sphere-vs-sphere collision world.
 * Colliders are static AABBs that approximate the architectural mass.
 */
export class CollisionWorld {
  constructor() {
    this.boxes = [];
    this.spheres = [];
  }

  addBox(minX, minY, minZ, maxX, maxY, maxZ) {
    const box = new THREE.Box3(
      new THREE.Vector3(Math.min(minX, maxX), Math.min(minY, maxY), Math.min(minZ, maxZ)),
      new THREE.Vector3(Math.max(minX, maxX), Math.max(minY, maxY), Math.max(minZ, maxZ))
    );
    const center = box.getCenter(new THREE.Vector3());
    const radius = box.getSize(new THREE.Vector3()).length() * 0.5;
    this.boxes.push({ box, center, radius });
  }

  /** Add a box from center + size. */
  addBoxC(cx, cy, cz, sx, sy, sz) {
    this.addBox(cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2);
  }

  addSphere(center, radius) {
    this.spheres.push({ center: new THREE.Vector3(center.x, center.y, center.z), radius });
  }

  /**
   * Push a sphere out of all colliders and remove the velocity component into each surface.
   * Mutates pos / vel. Returns true if a contact occurred.
   */
  resolve(pos, vel, radius) {
    let hit = false;
    for (let iter = 0; iter < 2; iter++) {
      let touched = false;
      const r2 = radius * radius;

      for (let i = 0; i < this.boxes.length; i++) {
        const c = this.boxes[i];
        const dx0 = pos.x - c.center.x;
        const dy0 = pos.y - c.center.y;
        const dz0 = pos.z - c.center.z;
        const reach = c.radius + radius;
        if (dx0 * dx0 + dy0 * dy0 + dz0 * dz0 > reach * reach) continue;

        const b = c.box;
        const cx = Math.max(b.min.x, Math.min(pos.x, b.max.x));
        const cy = Math.max(b.min.y, Math.min(pos.y, b.max.y));
        const cz = Math.max(b.min.z, Math.min(pos.z, b.max.z));

        let nx = pos.x - cx;
        let ny = pos.y - cy;
        let nz = pos.z - cz;
        const d2 = nx * nx + ny * ny + nz * nz;
        if (d2 >= r2) continue;

        let push;
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2);
          nx /= d; ny /= d; nz /= d;
          push = radius - d;
        } else {
          // Center inside the box: exit through the nearest face.
          const ex0 = pos.x - b.min.x, ex1 = b.max.x - pos.x;
          const ey0 = pos.y - b.min.y, ey1 = b.max.y - pos.y;
          const ez0 = pos.z - b.min.z, ez1 = b.max.z - pos.z;
          const m = Math.min(ex0, ex1, ey0, ey1, ez0, ez1);
          nx = 0; ny = 0; nz = 0;
          if (m === ex0) nx = -1; else if (m === ex1) nx = 1;
          else if (m === ey0) ny = -1; else if (m === ey1) ny = 1;
          else if (m === ez0) nz = -1; else nz = 1;
          push = m + radius;
        }

        pos.x += nx * push;
        pos.y += ny * push;
        pos.z += nz * push;

        const vn = vel.x * nx + vel.y * ny + vel.z * nz;
        if (vn < 0) {
          vel.x -= nx * vn;
          vel.y -= ny * vn;
          vel.z -= nz * vn;
          // A little energy loss for a soft flight-assist feel.
          vel.multiplyScalar(0.985);
        }
        touched = true;
        hit = true;
      }

      for (let i = 0; i < this.spheres.length; i++) {
        const s = this.spheres[i];
        const nx = pos.x - s.center.x;
        const ny = pos.y - s.center.y;
        const nz = pos.z - s.center.z;
        const min = s.radius + radius;
        const d2 = nx * nx + ny * ny + nz * nz;
        if (d2 >= min * min || d2 < 1e-9) continue;
        const d = Math.sqrt(d2);
        const inv = 1 / d;
        const ux = nx * inv, uy = ny * inv, uz = nz * inv;
        const push = min - d;
        pos.x += ux * push; pos.y += uy * push; pos.z += uz * push;
        const vn = vel.x * ux + vel.y * uy + vel.z * uz;
        if (vn < 0) {
          vel.x -= ux * vn; vel.y -= uy * vn; vel.z -= uz * vn;
          vel.multiplyScalar(0.985);
        }
        touched = true;
        hit = true;
      }

      if (!touched) break;
    }
    return hit;
  }
}
