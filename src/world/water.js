import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

/**
 * Reflecting pool built on Three's Reflector with an animated ripple distortion,
 * a dark water tint and a subtle breathing glow.
 */
export function createWater(radius = 11, y = 0.36) {
  const geometry = new THREE.CircleGeometry(radius, 96);
  const water = new Reflector(geometry, {
    clipBias: 0.0035,
    textureWidth: 512,
    textureHeight: 512,
    color: 0x59636d,
  });

  water.material.uniforms.uTime = { value: 0 };
  water.material.vertexShader = /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }
  `;

  water.material.fragmentShader = /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float uTime;
    varying vec4 vUv;
    #include <logdepthbuf_pars_fragment>

    float blendOverlay(float base, float blend) {
      return (base < 0.5) ? (2.0 * base * blend) : (1.0 - 2.0 * (1.0 - base) * (1.0 - blend));
    }
    vec3 blendOverlay(vec3 base, vec3 blend) {
      return vec3(blendOverlay(base.r, blend.r), blendOverlay(base.g, blend.g), blendOverlay(base.b, blend.b));
    }

    void main() {
      #include <logdepthbuf_fragment>
      vec4 uv = vUv;
      vec2 p = uv.xy / max(uv.w, 0.0001);
      float t = uTime;
      vec2 ripple = vec2(
        sin(p.y * 41.0 + t * 0.85) * 0.0013 + sin(p.y * 17.0 - t * 0.31) * 0.0007,
        cos(p.x * 37.0 - t * 0.61) * 0.0013 + cos(p.x * 13.0 + t * 0.27) * 0.0007
      );
      uv.xy += ripple * uv.w;
      vec4 base = texture2DProj(tDiffuse, uv);
      vec3 c = blendOverlay(base.rgb, color);
      c *= mix(vec3(0.9, 0.97, 1.03), vec3(1.0), 0.5);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;
  water.material.needsUpdate = true;
  water.rotation.x = -Math.PI / 2;
  water.position.y = y;
  water.name = 'pool';

  // Reflections update on alternate frames — invisible on rippling water, half the cost.
  const original = water.onBeforeRender;
  let frame = 0;
  water.onBeforeRender = function (renderer, scene, camera) {
    frame++;
    if (frame % 2 === 0) original.call(this, renderer, scene, camera);
  };
  return water;
}
