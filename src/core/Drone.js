import * as THREE from 'three';
import { clamp, damp, dampAngle } from './math.js';

/**
 * Cinematic FPV drone flight model.
 * Velocity is smoothed toward a desired velocity, then integrated in substeps
 * and resolved against the architectural collision volumes.
 */
export class Drone {
  constructor(camera, input, collision, start) {
    this.camera = camera;
    this.input = input;
    this.collision = collision;

    this.startPose = { ...start };
    this.position = new THREE.Vector3(start.x, start.y, start.z);
    this.velocity = new THREE.Vector3();
    this.yaw = start.yaw ?? 0;
    this.pitch = start.pitch ?? 0;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.roll = 0;
    this.radius = 0.62;
    this.cruiseSpeed = 9.5;
    this.boostSpeed = 24;
    this.fov = 68;
    this.enabled = false;
    this.mode = 'FPV';
    this.time = 0;

    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._wish = new THREE.Vector3();
    this._desired = new THREE.Vector3();

    this.camera.rotation.order = 'YXZ';
    this.syncCamera();
  }

  setPose(position, yaw, pitch) {
    this.position.copy(position);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = clamp(pitch, -1.42, 1.42);
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.roll = 0;
    this.syncCamera();
  }

  setFromDirection(position, dir, roll = 0) {
    const yaw = Math.atan2(-dir.x, -dir.z);
    const pitch = Math.asin(clamp(dir.y, -1, 1));
    this.setPose(position, yaw, pitch);
  }

  reset() {
    this.setPose(
      new THREE.Vector3(this.startPose.x, this.startPose.y, this.startPose.z),
      this.startPose.yaw ?? 0,
      this.startPose.pitch ?? 0
    );
    this.fov = 68;
    this.camera.fov = 68;
    this.camera.updateProjectionMatrix();
  }

  getForward(out = new THREE.Vector3()) {
    const cp = Math.cos(this.pitch);
    return out.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp).normalize();
  }

  syncCamera() {
    this.camera.position.copy(this.position);
    this.camera.rotation.set(this.pitch, this.yaw, this.roll);
  }

  update(dt) {
    this.time += dt;
    if (!this.enabled) return;

    /* ── look ───────────────────────────────────────────────────── */
    const look = this.input.consumeMouse();
    if (look.dx !== 0 || look.dy !== 0) {
      this.targetYaw -= look.dx;
      this.targetPitch = clamp(this.targetPitch - look.dy, -1.42, 1.42);
    }
    const prevYaw = this.yaw;
    this.yaw = dampAngle(this.yaw, this.targetYaw, 13, dt);
    this.pitch = damp(this.pitch, this.targetPitch, 13, dt);
    const yawRate = (this.yaw - prevYaw) / Math.max(dt, 0.0001);

    /* ── throttle ───────────────────────────────────────────────── */
    const forwardInput = (this.input.isDown('KeyW') ? 1 : 0) - (this.input.isDown('KeyS') ? 1 : 0);
    const strafeInput = (this.input.isDown('KeyD') ? 1 : 0) - (this.input.isDown('KeyA') ? 1 : 0);
    const verticalInput =
      (this.input.isDown('Space') ? 1 : 0) -
      ((this.input.isDown('ControlLeft') || this.input.isDown('ControlRight') || this.input.isDown('KeyZ')) ? 1 : 0);
    const boosting = this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight');
    const maxSpeed = boosting ? this.boostSpeed : this.cruiseSpeed;
    const response = boosting ? 3.1 : 5.2;

    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);

    this._forward.set(-sy * cp, sp, -cy * cp);
    this._right.set(cy, 0, -sy);

    this._wish.set(0, 0, 0)
      .addScaledVector(this._forward, forwardInput)
      .addScaledVector(this._right, strafeInput);
    this._wish.y += verticalInput;
    if (this._wish.lengthSq() > 1) this._wish.normalize();

    this._desired.copy(this._wish).multiplyScalar(maxSpeed);
    const smooth = 1 - Math.exp(-response * dt);
    this.velocity.x += (this._desired.x - this.velocity.x) * smooth;
    this.velocity.y += (this._desired.y - this.velocity.y) * smooth;
    this.velocity.z += (this._desired.z - this.velocity.z) * smooth;

    const speed = this.velocity.length();
    if (speed > maxSpeed * 1.04) this.velocity.multiplyScalar((maxSpeed * 1.04) / speed);

    /* ── integrate with collision ───────────────────────────────── */
    const travel = this.velocity.length() * dt;
    const substeps = clamp(Math.ceil(travel / 0.35), 1, 6);
    for (let s = 0; s < substeps; s++) {
      this.position.addScaledVector(this.velocity, dt / substeps);
      this.collision.resolve(this.position, this.velocity, this.radius);
    }

    // absolute safety envelope
    this.position.x = clamp(this.position.x, -105, 109);
    this.position.y = clamp(this.position.y, 0.66, 52);
    this.position.z = clamp(this.position.z, -207, 60);

    /* ── camera response ────────────────────────────────────────── */
    const lateralSpeed = this.velocity.dot(this._right);
    const targetRoll = clamp(-(lateralSpeed / this.boostSpeed) * 0.09 - yawRate * 0.007, -0.1, 0.1);
    this.roll = damp(this.roll, targetRoll, 6, dt);

    const speedRatio = clamp(this.velocity.length() / this.cruiseSpeed, 0, 2.6);
    const targetFov = 68 + speedRatio * 2.2 + (boosting ? 4.5 : 0);
    this.fov = damp(this.fov, targetFov, 2.6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // barely-there hover drift — keeps the image alive
    const drift = 0.012 + speedRatio * 0.01;
    const bobX = Math.sin(this.time * 1.27) * drift;
    const bobY = Math.sin(this.time * 0.93 + 1.2) * drift * 0.8;

    this.camera.position.set(
      this.position.x + Math.cos(this.yaw) * bobX,
      this.position.y + bobY,
      this.position.z - Math.sin(this.yaw) * bobX
    );
    this.camera.rotation.set(
      this.pitch + Math.sin(this.time * 0.61) * drift * 0.012,
      this.yaw,
      this.roll
    );
  }
}
