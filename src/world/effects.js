import * as THREE from 'three';

/* ── floating dust ────────────────────────────────────────────────── */

const dustVert = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.11 + aPhase * 1.7) * 0.9;
    p.y += sin(uTime * 0.08 + aPhase * 2.3) * 0.55;
    p.z += cos(uTime * 0.09 + aPhase * 1.3) * 0.9;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(aSize * uScale / max(0.4, -mv.z), 0.6, 5.0);
    vAlpha = 0.18 + 0.42 * (0.5 + 0.5 * sin(uTime * 0.5 + aPhase * 3.1));
    vColor = aColor;
    gl_Position = projectionMatrix * mv;
  }
`;

const dustFrag = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.08, d) * vAlpha;
    gl_FragColor = vec4(vColor, a);
  }
`;

function makeDust(bounds, count, material, colorA, colorB) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const ca = new THREE.Color(colorA);
  const cb = new THREE.Color(colorB);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = bounds.minX + Math.random() * (bounds.maxX - bounds.minX);
    positions[i * 3 + 1] = bounds.minY + Math.random() * (bounds.maxY - bounds.minY);
    positions[i * 3 + 2] = bounds.minZ + Math.random() * (bounds.maxZ - bounds.minZ);
    sizes[i] = 0.012 + Math.random() * 0.045;
    phases[i] = Math.random() * 50;
    const mix = Math.random();
    const c = ca.clone().lerp(cb, mix);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  g.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(g, material);
  points.frustumCulled = false;
  points.renderOrder = 3;
  return points;
}

/* ── volumetric shafts ────────────────────────────────────────────── */

const shaftVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const shaftFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vView))), 0.85);
    float noise = 0.72 + 0.28 * sin(vUv.x * 31.0 + uTime * 0.25) * sin(vUv.y * 9.0 - uTime * 0.4);
    float top = 0.35 + 0.65 * smoothstep(0.0, 1.0, vUv.y);
    float alpha = uOpacity * (0.45 + 0.55 * fres) * noise * top;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

function addShaft(scene, { from, to, topRadius, bottomRadius, color, opacity }) {
  const dir = from.clone().sub(to);
  const height = dir.length();
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 64, 1, true);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: shaftVert,
    fragmentShader: shaftFrag,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mat;
}

export function buildEffects(scene) {
  const dustMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 640 } },
    vertexShader: dustVert,
    fragmentShader: dustFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });

  const dust = [];
  dust.push(makeDust({ minX: -31, maxX: 31, minY: 1, maxY: 39, minZ: -31, maxZ: 31 }, 480, dustMaterial, 0xffd0a0, 0x93b6d8));
  dust.push(makeDust({ minX: 34, maxX: 90, minY: 2, maxY: 46, minZ: -26, maxZ: 26 }, 360, dustMaterial, 0xffc998, 0x8fb0d4));
  dust.push(makeDust({ minX: -5, maxX: 5, minY: 0.6, maxY: 12, minZ: -150, maxZ: -34 }, 320, dustMaterial, 0xffc08a, 0x88a9cd));
  dust.push(makeDust({ minX: -88, maxX: -34, minY: 1, maxY: 24, minZ: -19, maxZ: 19 }, 240, dustMaterial, 0xffc7a0, 0x8fb3da));
  dust.push(makeDust({ minX: -7, maxX: 7, minY: 1, maxY: 15, minZ: 34, maxZ: 55 }, 110, dustMaterial, 0xffc7a0, 0x8fb3da));
  for (const d of dust) scene.add(d);

  const shaftMats = [];
  // chamber oculus
  shaftMats.push(addShaft(scene, {
    from: new THREE.Vector3(0, 39.4, 0), to: new THREE.Vector3(-9.5, 0.4, -7.4),
    topRadius: 5.0, bottomRadius: 8.6, color: 0xffd1a1, opacity: 0.013,
  }));
  shaftMats.push(addShaft(scene, {
    from: new THREE.Vector3(0, 39.4, 0), to: new THREE.Vector3(-8.4, 6.5, -6.6),
    topRadius: 3.4, bottomRadius: 5.0, color: 0xffe4c6, opacity: 0.008,
  }));
  // hall oculi
  for (const x of [52, 66, 80]) {
    shaftMats.push(addShaft(scene, {
      from: new THREE.Vector3(x, 47.2, 0), to: new THREE.Vector3(x, 0.5, 0),
      topRadius: 4.3, bottomRadius: 6.2, color: 0xffd2a3, opacity: 0.014,
    }));
  }
  // hall window shafts
  shaftMats.push(addShaft(scene, {
    from: new THREE.Vector3(62, 30, -26.8), to: new THREE.Vector3(50, 4, -2),
    topRadius: 8.2, bottomRadius: 11, color: 0x9ec6ee, opacity: 0.02,
  }));
  shaftMats.push(addShaft(scene, {
    from: new THREE.Vector3(62, 30, 26.8), to: new THREE.Vector3(48, 5, 4),
    topRadius: 8.2, bottomRadius: 11, color: 0xffc292, opacity: 0.02,
  }));
  // corridor slots
  for (const z of [-60, -108, -144]) {
    shaftMats.push(addShaft(scene, {
      from: new THREE.Vector3(0, 12.8, z), to: new THREE.Vector3(0, 0.3, z),
      topRadius: 0.9, bottomRadius: 2.6, color: 0xffc08a, opacity: 0.026,
    }));
  }
  // gravity oculus + window beam
  shaftMats.push(addShaft(scene, {
    from: new THREE.Vector3(-61, 25.2, 0), to: new THREE.Vector3(-61, 11.2, 0),
    topRadius: 3.6, bottomRadius: 2.3, color: 0xffd2a4, opacity: 0.035,
  }));
  shaftMats.push(addShaft(scene, {
    from: new THREE.Vector3(-89.5, 18.5, 0), to: new THREE.Vector3(-69, 3, 0),
    topRadius: 6.4, bottomRadius: 9.4, color: 0x9dc4ec, opacity: 0.034,
  }));
  // vestibule
  shaftMats.push(addShaft(scene, {
    from: new THREE.Vector3(0, 15.4, 44.5), to: new THREE.Vector3(0, 0.4, 44.5),
    topRadius: 2.2, bottomRadius: 4.2, color: 0xffc392, opacity: 0.04,
  }));

  return {
    dust,
    update(t) {
      dustMaterial.uniforms.uTime.value = t;
      for (const m of shaftMats) m.uniforms.uTime.value = t;
    },
  };
}
