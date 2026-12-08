import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { Input } from './core/Input.js';
import { Drone } from './core/Drone.js';
import { Hud } from './core/Hud.js';
import { Ambience } from './core/Audio.js';
import { CinematicCamera } from './core/Cinematic.js';
import { createWorld } from './world/index.js';
import { clamp, smootherstep, formatClock } from './core/math.js';

/* ══════════════════════════════════════════════════════════════════
   boot
   ══════════════════════════════════════════════════════════════════ */

const canvas = document.getElementById('scene');
const engine = new Engine(canvas);
const input = new Input(canvas);
const hud = new Hud();
const audio = new Ambience();

let world = null;
let drone = null;
let cinematic = null;

let state = 'loading'; // loading | idle | intro | play
let paused = false;
let wasLocked = false;
let introElapsed = 0;
let introTitleShown = false;
let introTitleHidden = false;
let elapsed = 0;
let elapsedPlay = 0;
let finaleAt = -1;
let finaleShown = false;
let qualityLevel = 0;
let lowFpsTimer = 0;
let lastFrame = performance.now();
const bootStart = performance.now();
let cineEnterKeys = new Set();

const INTRO_DURATION = 21;

const INTRO_POS = [
  [0, 3.6, 52.0],
  [0, 4.2, 45.5],
  [0, 5.1, 39.0],
  [0, 6.8, 34.0],
  [0.3, 8.9, 28.5],
  [2.6, 12.3, 23.2],
  [7.2, 15.6, 17.5],
  [11.2, 17.1, 10.0],
  [9.0, 16.2, 5.0],
  [11.0, 12.6, 10.0],
  [0, 9.4, 22.5],
];
const INTRO_LOOK = [
  [0, 6.6, 34.0],
  [0, 7.6, 32.0],
  [0, 9.2, 26.0],
  [0, 11.2, 18.0],
  [0, 13.2, 8.0],
  [0, 14.2, 2.0],
  [0, 16.0, 0.0],
  [0, 28.0, 0.0],
  [0, 38.0, 0.0],
  [0, 22.0, 0.0],
  [0, 13.4, 0.0],
];

const introPos = new THREE.CatmullRomCurve3(
  INTRO_POS.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5
);
const introLook = new THREE.CatmullRomCurve3(
  INTRO_LOOK.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5
);

const _dir = new THREE.Vector3();

/* ══════════════════════════════════════════════════════════════════
   helpers
   ══════════════════════════════════════════════════════════════════ */

function placeIntroCamera(t) {
  const e = smootherstep(clamp(t, 0, 1));
  const p = introPos.getPointAt(e);
  const l = introLook.getPointAt(e);
  engine.camera.position.copy(p);
  engine.camera.up.set(0, 1, 0);
  engine.camera.lookAt(l);
  engine.camera.fov = 63 + e * 5;
  engine.camera.updateProjectionMatrix();
}

function beginExperience() {
  if (state !== 'idle' && state !== 'loading') return;
  state = 'intro';
  paused = false;
  introElapsed = 0;
  introTitleShown = false;
  introTitleHidden = false;
  hud.hideLoading();
  hud.hidePause();
  input.enabled = true;
  placeIntroCamera(0);
  input.mouseDX = 0;
  input.mouseDY = 0;
  audio.start();
}

function finishIntro(skip = false) {
  if (state === 'play') return;
  state = 'play';
  hud.hideTitle();
  hud.showHud();
  hud.setZone(world.getAreaName(drone.position));
  if (skip) {
    // hand off from the end of the cinematic path for a clean pose
    engine.camera.position.copy(introPos.getPointAt(1));
    engine.camera.lookAt(introLook.getPointAt(1));
  }
  engine.camera.getWorldDirection(_dir);
  drone.setFromDirection(engine.camera.position, _dir);
  drone.enabled = true;
  drone.mode = 'FPV';
  drone.fov = 68;
  engine.camera.fov = 68;
  engine.camera.updateProjectionMatrix();
  input.consumeMouse();
  elapsedPlay = 0;
  finaleAt = -1;
  finaleShown = false;
  if (wasLocked && !input.pointerLocked) {
    paused = true;
    hud.showPause();
  }
}

function updateIntro(dt) {
  introElapsed += dt;
  placeIntroCamera(introElapsed / INTRO_DURATION);

  if (!introTitleShown && introElapsed > 7.0) {
    hud.showTitle();
    introTitleShown = true;
    audio.swell();
  }
  if (!introTitleHidden && introElapsed > 17.2) {
    hud.hideTitle();
    introTitleHidden = true;
  }
  if (introElapsed >= INTRO_DURATION) finishIntro();
}

function checkZones(dt) {
  if (state !== 'play' || paused) return;
  elapsedPlay += dt;

  const zone = world.getZone(drone.position);
  if (zone && !hud.discovered.has(zone.id)) {
    const indices = { staircase: 1, gravity: 2, corridor: 3 };
    if (hud.discover(zone.id, zone.name, indices[zone.id] ?? 1)) {
      audio.chime();
      if (hud.count >= 3 && !finaleShown) finaleAt = elapsedPlay + 3.4;
    }
  }

  if (finaleAt > 0 && elapsedPlay >= finaleAt && !finaleShown) {
    finaleShown = true;
    finaleAt = -1;
    hud.showFinale(formatClock(elapsedPlay));
    audio.swell();
  }

  hud.setZone(world.getAreaName(drone.position));
}

function updateHud() {
  if (!drone) return;
  engine.camera.getWorldDirection(_dir);
  const heading = (Math.atan2(_dir.x, -_dir.z) * 180) / Math.PI;
  const speed = cinematic && cinematic.active ? 0 : drone.velocity.length();
  hud.setTelemetry({
    altitude: Math.max(0, engine.camera.position.y),
    speed,
    heading,
    mode: cinematic && cinematic.active ? 'CINE' : 'FPV',
    fps: engine.fps,
  });
  audio.setSpeed(speed);
}

function toggleCinematic() {
  if (state !== 'play' || paused) return;
  if (cinematic.active) {
    cinematic.exit();
    drone.enabled = true;
    input.consumeMouse();
  } else {
    const z = world.getZone(drone.position);
    cinematic.enter(z ? z.id : 'chamber');
    drone.enabled = false;
    cineEnterKeys = new Set(
      ['KeyW','KeyS','KeyA','KeyD','Space','ControlLeft','ControlRight','KeyZ','ShiftLeft','ShiftRight'].filter((c) => input.isDown(c))
    );
    input.consumeMouse();
  }
}

function shouldExitCinematic() {
  const codes = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'ControlLeft', 'ControlRight', 'KeyZ', 'ShiftLeft', 'ShiftRight'];
  return cinematic.active && cinematic.elapsed > 0.9 && codes.some((c) => input.isDown(c) && !cineEnterKeys.has(c));
}

/* ══════════════════════════════════════════════════════════════════
   input / UI wiring
   ══════════════════════════════════════════════════════════════════ */

input.onKey((code) => {
  if (state === 'intro') {
    if ((code === 'Space' || code === 'Enter') && introElapsed > 1.0) finishIntro(true);
    return;
  }
  if (state !== 'play') return;

  switch (code) {
    case 'KeyC':
      toggleCinematic();
      break;
    case 'KeyR':
      if (cinematic.active) {
        cinematic.exit();
        drone.enabled = true;
      }
      drone.reset();
      elapsedPlay = 0;
      hud.setZone(world.getAreaName(drone.position));
      break;
    case 'KeyG':
      hud.toggleGuide();
      break;
    case 'KeyM': {
      const muted = audio.toggleMute();
      hud.setAudioMuted(muted);
      break;
    }
    default:
      break;
  }
});

input.onLockChange((locked) => {
  if (locked) {
    wasLocked = true;
    paused = false;
    hud.hidePause();
  } else if (state === 'play') {
    paused = true;
    hud.showPause();
  }
});

window.addEventListener('click', () => {
  if (state === 'intro' && introElapsed > 1.2) finishIntro(true);
});

document.getElementById('pause').addEventListener('click', (e) => {
  e.stopPropagation();
  paused = false;
  hud.hidePause();
  if (wasLocked) input.requestPointerLock();
});

document.getElementById('enter').addEventListener('click', (e) => {
  e.stopPropagation();
  if (state !== 'idle') return;
  input.requestPointerLock();
  audio.start();
  beginExperience();
});

document.addEventListener('pointerlockerror', () => {
  // Pointer lock can be unavailable in embedded/automated contexts.
  // The drone still supports click-drag look as a graceful fallback.
});

/* ══════════════════════════════════════════════════════════════════
   loop
   ══════════════════════════════════════════════════════════════════ */

function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = (now - lastFrame) / 1000;
  lastFrame = now;
  const dt = Math.min(Math.max(rawDt, 0.0001), 0.05);
  elapsed += dt;

  if (state === 'intro') {
    updateIntro(dt);
  } else if (state === 'play' && !paused) {
    if (cinematic.active) {
      if (shouldExitCinematic()) {
        cinematic.exit();
        drone.enabled = true;
        input.consumeMouse();
      } else {
        cinematic.update(dt);
      }
    } else {
      drone.update(dt);
    }
    checkZones(dt);
  }

  if (world) {
    world.update(elapsed, dt);
    updateHud();
  }

  engine.elapsed = elapsed;
  engine.render(dt);
  engine.updateFPS(dt);

  if (state === 'play' && !paused) {
    if (engine.fps < 46) lowFpsTimer += dt;
    else lowFpsTimer = Math.max(0, lowFpsTimer - dt * 0.8);
    if (lowFpsTimer > 3.5 && qualityLevel < 3) {
      qualityLevel++;
      lowFpsTimer = 0;
      engine.setQuality(qualityLevel);
    }
  }
}

/* ══════════════════════════════════════════════════════════════════
   boot
   ══════════════════════════════════════════════════════════════════ */

async function boot() {
  try {
    world = await createWorld({
      scene: engine.scene,
      renderer: engine.renderer,
      onProgress: (p, label) => hud.setLoading(p * 0.92, label),
    });

    drone = new Drone(engine.camera, input, world.collision, world.start);
    cinematic = new CinematicCamera(engine.camera, drone);
    placeIntroCamera(0);

    hud.setLoading(94, 'COMPILING LIGHT AND STONE');
    try {
      if (engine.renderer.compileAsync) {
        await engine.renderer.compileAsync(engine.scene, engine.camera);
      } else {
        engine.renderer.compile(engine.scene, engine.camera);
      }
    } catch (err) {
      console.warn('Shader precompile skipped:', err);
    }

    // render one frame behind the loading veil
    world.update(0, 0.016);
    engine.render(0.016);

    const minLoad = 2400;
    const wait = Math.max(0, minLoad - (performance.now() - bootStart));
    await new Promise((r) => setTimeout(r, wait));
    hud.setLoading(100, 'FLIGHT SYSTEMS READY');
    hud.enableEnter();
    state = 'idle';
    lastFrame = performance.now();
    requestAnimationFrame(loop);

    window.__IR = {
      engine,
      world,
      drone,
      hud,
      audio,
      cinematic,
      start: () => beginExperience(),
      finishIntro: () => finishIntro(true),
      teleport(x, y, z, yaw = 0, pitch = 0) {
        if (cinematic.active) {
          cinematic.active = false;
          drone.enabled = true;
        }
        paused = false;
        hud.hidePause();
        drone.setPose(new THREE.Vector3(x, y, z), yaw, pitch);
        if (state !== 'play') {
          state = 'play';
          hud.hideLoading();
          hud.hideTitle();
          hud.showHud();
          drone.enabled = true;
        }
        hud.setZone(world.getAreaName(drone.position));
      },
      lookAt(x, y, z) {
        const dir = new THREE.Vector3(x, y, z).sub(engine.camera.position).normalize();
        drone.setFromDirection(drone.position, dir);
      },
      state: () => state,
      zones: () => world.zones.map((z) => ({ id: z.id, name: z.name })),
    };
  } catch (err) {
    console.error(err);
    window.__BUILD_ERROR = err?.stack || String(err);
    if (window.__ERRORS) window.__ERRORS.push(window.__BUILD_ERROR);
    hud.setLoading(100, `BUILD FAILED — ${err?.message || err}`);
    const bar = document.getElementById('load-bar');
    if (bar) bar.style.background = '#ff5a2f';
  }
}

boot();
