/**
 * Keyboard + pointer-lock mouse input.
 * Owns raw key state and accumulates mouse deltas to be consumed by the drone.
 */
export class Input {
  constructor(domElement) {
    this.dom = domElement;
    this.keys = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.pointerLocked = false;
    this.enabled = false;
    this.dragging = false;
    this.keyListeners = new Set();
    this.lockListeners = new Set();
    this.sensitivity = 0.0022;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onPointerLockChange = this._onPointerLockChange.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onMouseDown = () => { this.dragging = true; };
    this._onMouseUp = () => { this.dragging = false; };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    window.addEventListener('blur', this._onBlur);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('contextmenu', (e) => {
      if (this.pointerLocked) e.preventDefault();
    });
  }

  requestPointerLock() {
    if (document.pointerLockElement === this.dom) return;
    const p = this.dom.requestPointerLock({ unadjustedMovement: false });
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }

  exitPointerLock() {
    if (document.pointerLockElement === this.dom) document.exitPointerLock();
  }

  _onPointerLockChange() {
    this.pointerLocked = document.pointerLockElement === this.dom;
    if (!this.pointerLocked) this.dragging = false;
    this.lockListeners.forEach((fn) => fn(this.pointerLocked));
  }

  _onKeyDown(e) {
    const code = e.code;
    if (code === 'Space' || code === 'Tab') e.preventDefault();
    if (!this.keys.has(code)) {
      this.keys.add(code);
      this.keyListeners.forEach((fn) => fn(code, e));
    }
    if (code === 'ControlLeft' || code === 'ControlRight') e.preventDefault();
  }

  _onKeyUp(e) {
    this.keys.delete(e.code);
  }

  _onBlur() {
    this.keys.clear();
  }

  _onMouseMove(e) {
    const locked = document.pointerLockElement === this.dom;
    if (!locked && !(this.dragging && this.enabled)) return;
    // Avoid absurd spikes when the pointer is re-locked.
    const dx = Math.max(-160, Math.min(160, e.movementX || 0));
    const dy = Math.max(-160, Math.min(160, e.movementY || 0));
    this.mouseDX += dx;
    this.mouseDY += dy;
  }

  consumeMouse() {
    const dx = this.mouseDX * this.sensitivity;
    const dy = this.mouseDY * this.sensitivity;
    this.mouseDX = 0;
    this.mouseDY = 0;
    return { dx, dy };
  }

  isDown(code) {
    return this.keys.has(code);
  }

  onKey(fn) {
    this.keyListeners.add(fn);
    return () => this.keyListeners.delete(fn);
  }

  onLockChange(fn) {
    this.lockListeners.add(fn);
    return () => this.lockListeners.delete(fn);
  }
}
