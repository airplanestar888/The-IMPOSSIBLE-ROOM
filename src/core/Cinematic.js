import * as THREE from 'three';
import { damp, smootherstep } from './math.js';

/**
 * Optional autopilot camera. Enters an orbit or dolly suited to the current zone,
 * blends there from the pilot's current pose, then hands the camera back.
 */
export class CinematicCamera {
  constructor(camera, drone) {
    this.camera = camera;
    this.drone = drone;
    this.active = false;
    this.zoneId = 'chamber';
    this.elapsed = 0;
    this.blendTime = 2.6;
    this.angle = 0;
    this.startPos = new THREE.Vector3();
    this.startQuat = new THREE.Quaternion();
    this.pos = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.quat = new THREE.Quaternion();
    // Object3D.lookAt points +Z at the target; cameras point -Z. Marking the dummy as a
    // camera makes lookAt produce the orientation a camera actually needs.
    this.dummy = new THREE.Object3D();
    this.dummy.isCamera = true;
    this.dummy.up.set(0, 1, 0);
    this._dir = new THREE.Vector3();
  }

  get config() {
    switch (this.zoneId) {
      case 'staircase':
        return { cx: 66, cz: 0, r: 17.5, y: 14.5, look: [66, 15, 0], speed: 0.075 };
      case 'gravity':
        return { cx: -61, cz: 0, r: 12.5, y: 11.8, look: [-61, 11.4, 0], speed: 0.07 };
      case 'corridor':
        return { cx: 0, cz: -90, r: 0, y: 6.2, look: [0, 6.1, -200], speed: 0.06 };
      default:
        return { cx: 0, cz: 0, r: 25, y: 15, look: [0, 14, 0], speed: 0.055 };
    }
  }

  enter(zoneId) {
    if (this.active) return;
    this.active = true;
    this.zoneId = zoneId || 'chamber';
    this.elapsed = 0;
    this.startPos.copy(this.camera.position);
    this.startQuat.copy(this.camera.quaternion);
    const c = this.config;
    this.angle = Math.atan2(this.camera.position.z - c.cz, this.camera.position.x - c.cx);
    this.drone.mode = 'CINE';
    this.drone.velocity.set(0, 0, 0);
  }

  compute() {
    const c = this.config;
    if (this.zoneId === 'corridor') {
      const z = -46 - 82 * (0.5 - 0.5 * Math.cos(this.elapsed * 0.075));
      this.pos.set(0, c.y + Math.sin(this.elapsed * 0.23) * 0.25, z);
      this.look.set(0, c.y - 0.1, z - 55);
    } else {
      const a = this.angle + this.elapsed * c.speed;
      this.pos.set(
        c.cx + Math.cos(a) * c.r,
        c.y + Math.sin(this.elapsed * 0.26) * 0.55,
        c.cz + Math.sin(a) * c.r
      );
      this.look.set(c.look[0], c.look[1] + Math.sin(this.elapsed * 0.17) * 0.5, c.look[2]);
    }
    this.dummy.position.copy(this.pos);
    this.dummy.lookAt(this.look);
    this.quat.copy(this.dummy.quaternion);
  }

  update(dt) {
    if (!this.active) return;
    this.elapsed += dt;
    this.compute();
    const e = smootherstep(Math.min(1, this.elapsed / this.blendTime));
    if (e < 0.999) {
      this.camera.position.lerpVectors(this.startPos, this.pos, e);
      this.camera.quaternion.slerpQuaternions(this.startQuat, this.quat, e);
    } else {
      this.camera.position.copy(this.pos);
      this.camera.quaternion.copy(this.quat);
    }
    this.camera.fov = damp(this.camera.fov, 60, 2.2, dt);
    this.camera.updateProjectionMatrix();
  }

  exit() {
    if (!this.active) return;
    this.active = false;
    this.camera.getWorldDirection(this._dir);
    this.drone.setFromDirection(this.camera.position, this._dir);
    this.drone.mode = 'FPV';
    this.drone.fov = 68;
    this.camera.fov = 68;
    this.camera.updateProjectionMatrix();
  }
}
