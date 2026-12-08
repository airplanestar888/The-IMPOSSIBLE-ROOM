import * as THREE from 'three';
import { createMaterials } from './materials.js';
import { StaticBuilder } from './StaticBuilder.js';
import { CollisionWorld } from '../core/Collision.js';
import { buildSky } from './sky.js';
import { buildChamber } from './chamber.js';
import { buildStairHall } from './stairHall.js';
import { buildGravityChamber } from './gravityChamber.js';
import { buildCorridor } from './corridor.js';
import { buildVestibule } from './vestibule.js';
import { buildExterior } from './exterior.js';
import { buildEffects } from './effects.js';
import { L } from './layout.js';

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

export async function createWorld({ scene, renderer, onProgress = () => {} }) {
  const report = (p, label) => onProgress(p, label);

  report(0.06, 'MIXING PIGMENTS');
  const { mats, envMap } = createMaterials(renderer);
  scene.environment = envMap;
  scene.environmentIntensity = 0.22;
  scene.fog = new THREE.Fog(0x080e16, 30, 240);
  await nextFrame();

  report(0.14, 'RAISING THE FIRMAMENT');
  const sky = buildSky(scene);
  await nextFrame();

  const builder = new StaticBuilder();
  const collision = new CollisionWorld();
  const ctx = { scene, builder, collision, mats };

  report(0.24, 'BUILDING THE GRAND CHAMBER');
  const chamber = buildChamber(ctx);
  await nextFrame();

  report(0.38, 'CONSTRUCTING THE IMPOSSIBLE STAIRCASE');
  const stairHall = buildStairHall(ctx);
  await nextFrame();

  report(0.52, 'INVERTING GRAVITY');
  const gravity = buildGravityChamber(ctx);
  await nextFrame();

  report(0.64, 'EXTENDING THE ENDLESS CORRIDOR');
  const corridor = buildCorridor(ctx);
  await nextFrame();

  report(0.72, 'LIGHTING THE ENTRY GALLERY');
  const vestibule = buildVestibule(ctx);
  const exterior = buildExterior(scene, builder, mats);
  await nextFrame();

  report(0.82, 'SUSPENDING THE EXTERIOR');
  const effects = buildEffects(scene);
  await nextFrame();

  report(0.9, 'MERGING GEOMETRY');
  const meshes = builder.finalize(scene);
  await nextFrame();

  const zones = Object.entries(L.zones).map(([id, z]) => ({
    id,
    name: z.name,
    box: new THREE.Box3(
      new THREE.Vector3(z.x0, z.y0, z.z0),
      new THREE.Vector3(z.x1, z.y1, z.z1)
    ),
  }));

  const areaNames = [
    { name: 'GRAND CHAMBER', x0: -32, x1: 32, z0: -32, z1: 32 },
    { name: 'ENTRANCE GALLERY', x0: -8, x1: 8, z0: 33.4, z1: 56 },
  ];

  function getZone(pos) {
    for (const z of zones) if (z.box.containsPoint(pos)) return z;
    return null;
  }

  function getAreaName(pos) {
    const z = getZone(pos);
    if (z) return z.name;
    for (const a of areaNames) {
      if (pos.x >= a.x0 && pos.x <= a.x1 && pos.z >= a.z0 && pos.z <= a.z1) return a.name;
    }
    return 'GRAND CHAMBER';
  }

  report(0.94, 'CALIBRATING THE DRONE');

  return {
    mats,
    envMap,
    collision,
    meshes,
    zones,
    getZone,
    getAreaName,
    start: L.start,
    sky,
    update(t, dt) {
      sky.update(t);
      chamber.update(t);
      stairHall.update(t);
      gravity.update(t);
      corridor.update(t);
      vestibule.update(t);
      effects.update(t);
    },
  };
}
