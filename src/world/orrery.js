import * as THREE from 'three';

/**
 * The floating relic at the heart of the chamber: a faceted stone polyhedron
 * ringed by slowly turning bronze armillaries, shards and a captive ember.
 */
export function createOrrery(mats) {
  const group = new THREE.Group();
  group.name = 'orrery';
  group.position.set(0, 14.0, 0);

  const stone = new THREE.MeshStandardMaterial({
    color: 0x565b66,
    roughness: 0.42,
    metalness: 0.55,
    flatShading: true,
    envMapIntensity: 1.15,
  });

  const core = new THREE.Mesh(new THREE.DodecahedronGeometry(3.35, 0), stone);
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(core.geometry),
    new THREE.LineBasicMaterial({ color: new THREE.Color(0xd08a4e).multiplyScalar(0.62) })
  );
  edges.scale.setScalar(1.002);
  group.add(edges);

  // inner ember glimpsed through the fault lines
  const ember = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.3, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff9a4a).multiplyScalar(2.2) })
  );
  ember.scale.setScalar(0.6);
  ember.visible = false;
  group.add(ember);

  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xb08148,
    metalness: 1,
    roughness: 0.24,
    envMapIntensity: 1.7,
  });

  const rings = [];
  const ringDefs = [
    { r: 5.3, tube: 0.15, rot: [0.45, 0.2, 0.1], speed: 0.16, nodes: 8 },
    { r: 6.9, tube: 0.1, rot: [1.25, -0.4, 0.6], speed: -0.11, nodes: 12 },
    { r: 8.4, tube: 0.065, rot: [0.2, 0.9, -0.5], speed: 0.07, nodes: 0 },
  ];
  for (const d of ringDefs) {
    const holder = new THREE.Group();
    holder.rotation.set(...d.rot);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(d.r, d.tube, 8, 160), bandMat);
    ring.castShadow = true;
    holder.add(ring);
    for (let i = 0; i < d.nodes; i++) {
      const a = (i / d.nodes) * Math.PI * 2;
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), bandMat);
      node.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r, 0);
      holder.add(node);
    }
    group.add(holder);
    rings.push({ holder, speed: d.speed });
  }

  // ember seam
  const seam = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.05, 8, 128), bandMat);
  seam.rotation.x = Math.PI / 2.25;
  group.add(seam);

  const emberGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 20, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffa055).multiplyScalar(0.85) })
  );
  emberGlow.position.y = -3.4;
  group.add(emberGlow);

  // orbital shards
  const shards = [];
  const shardMats = [stone, mats.bronzeBright, mats.stoneMid];
  for (let i = 0; i < 9; i++) {
    const geo = i % 3 === 0
      ? new THREE.TetrahedronGeometry(0.3 + Math.random() * 0.42, 0)
      : new THREE.OctahedronGeometry(0.22 + Math.random() * 0.36, 0);
    const mesh = new THREE.Mesh(geo, shardMats[i % shardMats.length]);
    mesh.castShadow = true;
    group.add(mesh);
    shards.push({
      mesh,
      radius: 9.5 + Math.random() * 5.5,
      speed: (0.04 + Math.random() * 0.05) * (i % 2 ? 1 : -1),
      phase: Math.random() * Math.PI * 2,
      yAmp: 1.5 + Math.random() * 3.5,
      spin: 0.2 + Math.random() * 0.5,
    });
  }

  // small captive moon
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 20, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffcfa8).multiplyScalar(2.6) })
  );
  group.add(moon);

  const shardGroup = new THREE.Group();
  group.add(shardGroup);

  return {
    group,
    core,
    update(t) {
      group.rotation.y = t * 0.045;
      core.rotation.y = t * 0.09;
      core.rotation.x = Math.sin(t * 0.21) * 0.06;
      edges.rotation.copy(core.rotation);
      seam.rotation.z = t * 0.12;
      rings[0].holder.rotation.y += 0.0016;
      rings[1].holder.rotation.x += 0.0012;
      rings[2].holder.rotation.z -= 0.0008;
      moon.position.set(Math.cos(t * 0.5) * 5.1, Math.sin(t * 0.5) * 1.4, Math.sin(t * 0.5) * 5.1);
      for (const s of shards) {
        const a = t * s.speed + s.phase;
        s.mesh.position.set(
          Math.cos(a) * s.radius,
          Math.sin(a * 0.7 + s.phase) * s.yAmp,
          Math.sin(a) * s.radius
        );
        s.mesh.rotation.x += 0.004;
        s.mesh.rotation.y += 0.005;
      }
    },
    light: null,
  };
}
