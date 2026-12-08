import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/** Cinematic grade: subtle chromatic edge split, vignette, film grain, gentle warm bias. */
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.045 },
    uVignette: { value: 0.62 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec2 uv = vUv;
      float d = distance(uv, vec2(0.5));
      vec2 dir = normalize(uv - vec2(0.5) + 1e-5);
      float ca = smoothstep(0.32, 0.9, d) * 0.0014;
      vec3 c;
      c.r = texture2D(tDiffuse, uv - dir * ca).r;
      c.g = texture2D(tDiffuse, uv).g;
      c.b = texture2D(tDiffuse, uv + dir * ca).b;

      float vig = smoothstep(1.02, 0.28, d);
      c *= mix(1.0, vig, uVignette);

      float g = hash(uv * vec2(1365.0, 941.0) + fract(uTime * 7.13) * 91.7) - 0.5;
      c += g * uGrain * smoothstep(0.02, 0.35, 1.0 - d) * 0.6;

      // faint cool shadows / warm highlights
      float lum = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(c, c * vec3(0.93, 0.975, 1.07), (1.0 - smoothstep(0.0, 0.55, lum)) * 0.5);
      c *= vec3(1.012, 1.0, 0.982);

      gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
    }
  `,
};

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.6);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      stencil: false,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070a);

    this.camera = new THREE.PerspectiveCamera(68, this.width / this.height, 0.08, 900);
    this.camera.rotation.order = 'YXZ';

    const target = new THREE.WebGLRenderTarget(this.width * this.dpr, this.height * this.dpr, {
      type: THREE.HalfFloatType,
      samples: 2,
      depthBuffer: true,
    });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.setPixelRatio(this.dpr);
    this.composer.setSize(this.width, this.height);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(this.width, this.height), 0.4, 0.75, 0.95);
    this.gradePass = new ShaderPass(GradeShader);
    this.outputPass = new OutputPass();

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.gradePass);
    this.composer.addPass(this.outputPass);

    this.renderScale = 1;
    this.qualityLevel = 0;
    this.dprCap = 1.6;
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.fps = 60;
    this._fpsAccum = 0;
    this._fpsFrames = 0;

    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  _applySize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.composer.setPixelRatio(this.dpr);
    this.composer.setSize(this.width * this.renderScale, this.height * this.renderScale);
  }

  /**
   * Quality ladder:
   *  0 — full resolution, full bloom
   *  1 — pixel ratio capped at 1
   *  2 — internal render scale 0.85
   *  3 — internal render scale 0.75, softer bloom
   */
  setQuality(level) {
    this.qualityLevel = Math.max(0, Math.min(3, level));
    switch (this.qualityLevel) {
      case 0:
        this.dprCap = 1.6;
        this.renderScale = 1;
        this.bloomPass.strength = 0.4;
        this.bloomPass.enabled = true;
        break;
      case 1:
        this.dprCap = 1.0;
        this.renderScale = 1;
        this.bloomPass.strength = 0.36;
        this.bloomPass.enabled = true;
        break;
      case 2:
        this.dprCap = 1.0;
        this.renderScale = 0.85;
        this.bloomPass.strength = 0.32;
        this.bloomPass.enabled = true;
        break;
      default:
        this.dprCap = 1.0;
        this.renderScale = 0.75;
        this.bloomPass.strength = 0.26;
        this.bloomPass.enabled = false;
        break;
    }
    this._applySize();
    return this.qualityLevel;
  }

  _onResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this._applySize();
  }

  render(dt) {
    this.gradePass.uniforms.uTime.value = this.elapsed;
    this.composer.render(dt);
  }

  updateFPS(dt) {
    this._fpsAccum += dt;
    this._fpsFrames++;
    if (this._fpsAccum >= 0.4) {
      this.fps = this._fpsFrames / this._fpsAccum;
      this._fpsAccum = 0;
      this._fpsFrames = 0;
    }
    return this.fps;
  }
}
