// Builds the site: baked geometry, sky, sea, palms, sun and its shadow, reflection probes, planar wet-ground reflection, time of day.
import * as THREE from '../vendor/three.module.min.js';
import { U, tex, makeMaterial, noiseTexture } from './materials.js';

const V3 = THREE.Vector3, C = (r, g, b) => new THREE.Color(r, g, b);
const SKY_FN = /* glsl */`
uniform sampler2D tDusk, tNight; uniform float uNight; uniform vec3 uSunDir;
vec3 skyColor(vec3 d) {
  float el = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.x, d.z); vec2 uv = vec2(fract(az / 6.2831853), clamp((degrees(el) + 6.0) / 96.0, 0.004, 0.998));
  vec3 a = pow(texture2D(tDusk, uv).rgb, vec3(2.2)) * 3.0, b = pow(texture2D(tNight, uv).rgb, vec3(2.2)) * 0.6; return mix(a, b, smoothstep(0.0, 1.0, uNight));
}`;

export class World {
  constructor(renderer, pack, quality) {
    this.r = renderer; this.pack = pack; this.q = quality; this.scene = new THREE.Scene(); this.anchors = pack.anchors; this.night = 0; this.targetNight = 0; this.colliders = pack.solids.map((s) => s.slice()).concat([[0.56, -7.36, 0.92, -6.96]]);
    this.sunDir = new V3().fromArray(pack.sun); U.uSunDir.value.copy(this.sunDir); U.uNoise.value = noiseTexture();
    this.pmrem = new THREE.PMREMGenerator(renderer); this.materials = {}; this.props = {};
    this.buildSky(); this.probes = { out: this.pmrem.fromScene(this.skyOnly, 0, 0.1, 100), in: this.pmrem.fromScene(this.skyOnly, 0, 0.1, 100) };
    this.buildSite(); this.buildSea(); this.buildSun(); this.buildReflection(); this.setNight(0, true);
  }
  skyUniforms() { return { tDusk: { value: tex.sky_dusk }, tNight: { value: tex.sky_night }, uNight: U.uNight, uSunDir: U.uSunDir, uTime: U.uTime }; }
  buildSky() {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: this.skyUniforms(),
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vD; ${SKY_FN} void main(){ vec3 d = normalize(vD); vec3 c = skyColor(d); float mu = dot(d, uSunDir); float day = 1.0 - smoothstep(0.0, 0.6, uNight);
        c += day * (vec3(60.0, 26.0, 8.0) * smoothstep(0.99972, 0.99988, mu) + vec3(1.6, 0.6, 0.18) * pow(max(mu, 0.0), 350.0)); gl_FragColor = vec4(c, 1.0); }`,
    });
    const g = new THREE.SphereGeometry(500, 48, 24); this.sky = new THREE.Mesh(g, m); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.skyOnly = new THREE.Scene(); this.skyOnly.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: this.skyUniforms(), vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vD; ${SKY_FN} void main(){ gl_FragColor = vec4(skyColor(normalize(vD)), 1.0); }` })));
  }
  mat(name, o = {}) { // cached per name and lighting mode
    const inside = o.inside ?? name.endsWith('_i'), key = name + (o.dynamic ? ':d' : '') + (inside ? ':i' : '') + (o.key || '');
    return (this.materials[key] ??= makeMaterial(name, { ...o, envMap: (inside ? this.probes.in : this.probes.out).texture }));
  }
  buildSite() {
    const glow = { lantern: 1.5, lamps: 5, neon: 3.4, bulb: 3, ember: 1.6, neon_sign: 3.0, signs: 0, facade: 1.1, city: 1.3, paper: 0.75, skin: 0 };
    this.site = {};
    for (const p of this.pack.site) {
      const k = p.name.replace(/_i$/, ''), m = new THREE.Mesh(p.geometry, this.mat(p.name, { a: p.a, b: p.b, glow: glow[k] ?? 1 }));
      m.castShadow = !/^(city|sand|pavers|neon|bulb|ember|facade|ash|paving|floor|leaf_i|paint_i|hair|eye|signs|neon_sign)/.test(p.name) || p.name === 'facade'; m.receiveShadow = !/^(neon|bulb|city)/.test(p.name);
      m.matrixAutoUpdate = false; m.name = p.name; this.scene.add(m); this.site[p.name] = m;
    }
    const pg = this.pack.props.palm, list = this.anchors.palms, M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0);
    for (const p of pg) {
      const im = new THREE.InstancedMesh(p.geometry, this.mat(p.name, { dynamic: true, a: p.a }), list.length);
      list.forEach(([x, y, r, s], i) => im.setMatrixAt(i, M.compose(new V3(x, 0, -y), q.setFromAxisAngle(up, (r * Math.PI) / 180), new V3(s, s, s)))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.scene.add(im);
    }
  }
  /** A loose object from the prop library. */
  prop(name, inside = false) { const smooth = /cash|ingot|minibell/.test(name);
    const g = new THREE.Group(); g.name = name;
    for (const p of this.pack.props[name]) { const m = new THREE.Mesh(p.geometry, this.mat(p.name, { dynamic: true, a: p.a, inside, glow: 0, key: smooth ? 'smooth' : '' })); if (smooth) m.material.userData.u.uBump.value = 0.18; m.receiveShadow = true; g.add(m); }
    return g;
  }
  propGeometry(name) { return this.pack.props[name][0].geometry; }
  buildSea() {
    const g = new THREE.PlaneGeometry(1600, 700, 1, 1); g.rotateX(-Math.PI / 2);
    this.sea = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...this.skyUniforms(), uNoise: U.uNoise, uHaze: U.uHaze, uHazeSun: U.uHazeSun },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vW; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uHaze, uHazeSun; ${SKY_FN}
        void main(){ vec3 v = normalize(vW - cameraPosition); float ds = length(vW - cameraPosition); vec2 p = vW.xz; float t = uTime;
          vec2 n = (texture2D(uNoise, p * vec2(0.012, 0.02) + t * vec2(0.004, 0.012)).rg - 0.5) * 1.1 + (texture2D(uNoise, p * vec2(0.045, 0.07) - t * vec2(0.012, -0.02)).rg - 0.5) * 0.8 + (texture2D(uNoise, p * 0.23 + t * vec2(0.05, 0.03)).gb - 0.5) * 0.35;
          vec3 N = normalize(vec3(n.x * 0.34, 1.0, n.y * 0.42)); vec3 r = reflect(v, N); r.y = abs(r.y) + 0.02; float f = 0.03 + 0.97 * pow(1.0 - max(dot(-v, N), 0.0), 5.0);
          float day = 1.0 - smoothstep(0.0, 0.7, uNight); vec3 deep = mix(vec3(0.010, 0.018, 0.045), vec3(0.030, 0.085, 0.12), day); vec3 c = mix(deep, skyColor(normalize(r)), clamp(f, 0.0, 1.0) * 0.9);
          c += day * vec3(9.0, 3.6, 1.0) * pow(max(dot(normalize(r), uSunDir), 0.0), 240.0); float sh = p.y - 60.0 + sin(p.x * 0.11 + t * 0.25) * 1.4 + sin(p.x * 0.31 - t * 0.4) * 0.6;
          float w1 = smoothstep(2.6, 0.0, abs(sh - 2.0 - 2.4 * sin(t * 0.45))) + 0.7 * smoothstep(1.2, 0.0, abs(sh - 9.0 - 2.0 * sin(t * 0.38 + 2.0))); c += w1 * smoothstep(0.42, 0.62, texture2D(uNoise, p * 0.12 + t * 0.01).g) * mix(vec3(0.10, 0.10, 0.18), vec3(0.75, 0.55, 0.52), day);
          vec3 h = uHaze + uHazeSun * pow(max(dot(v, uSunDir), 0.0), 5.0); c = mix(c, h, 1.0 - exp(-pow(ds * 0.0021, 1.35))); gl_FragColor = vec4(c, 1.0); }`,
    })); this.sea.position.set(0, -1.75, 60 + 348); this.scene.add(this.sea);
  }
  buildSun() {
    const s = (this.sun = new THREE.DirectionalLight(C(1, 0.55, 0.28), 13)); s.position.copy(this.sunDir).multiplyScalar(70).add(new V3(0, 3, 2)); s.target.position.set(0, 3, 2); s.castShadow = true;
    const c = s.shadow.camera; c.left = -24; c.right = 24; c.top = 13; c.bottom = -11; c.near = 5; c.far = 120; s.shadow.mapSize.set(this.q.shadow, this.q.shadow >> 1); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.035; s.shadow.radius = 2.2; s.shadow.intensity = 1;
    this.scene.add(s, s.target); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.shadowMap.autoUpdate = false; this.r.shadowMap.needsUpdate = true;
    this.flash = new THREE.PointLight(0xffaa66, 0, 26, 2); this.near = new THREE.PointLight(0xff8a3c, 0, 9, 2); this.scene.add(this.flash, this.near);
  }
  buildReflection() {
    this.reflCam = new THREE.PerspectiveCamera(); this.reflCam.matrixAutoUpdate = false; this.reflCam.matrixWorldAutoUpdate = false;
    this.reflRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 }); this.blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.blank.needsUpdate = true; U.uRefl.value = this.blank;
  }
  /** Render the mirrored view for whichever polished floor the player stands on. */
  renderReflection(cam, w, h) {
    if (!this.q.reflect) { U.uReflOut.value = U.uReflIn.value = 0; return; }
    const inside = cam.position.z < -3.4 && Math.abs(cam.position.x) < 8, y = inside ? 1 : 0, rc = this.reflCam, W = Math.max(2, (w * this.q.reflect) | 0), H = Math.max(2, (h * this.q.reflect) | 0);
    if (cam.position.y < y + 0.12) return; if (this.reflRT.width !== W || this.reflRT.height !== H) this.reflRT.setSize(W, H);
    const R = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1), F = new THREE.Matrix4().makeScale(-1, 1, 1);
    rc.matrixWorldInverse.copy(F).multiply(cam.matrixWorldInverse).multiply(R); rc.matrixWorld.copy(rc.matrixWorldInverse).invert(); rc.projectionMatrix.copy(cam.projectionMatrix); rc.projectionMatrix.elements[8] *= -1; rc.near = cam.near; rc.far = cam.far;
    const pl = new THREE.Plane(new V3(0, 1, 0), -(y + 0.015)).applyMatrix4(rc.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = rc.projectionMatrix.elements;
    const qv = new THREE.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(qv)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
    U.uReflOut.value = U.uReflIn.value = 0; U.uRefl.value = this.blank; this.onReflect?.(true); this.r.setRenderTarget(this.reflRT); this.r.clear(); this.r.render(this.scene, rc); this.r.setRenderTarget(null); this.onReflect?.(false); U.uRefl.value = this.reflRT.texture; U.uReflOut.value = inside ? 0 : 1; U.uReflIn.value = inside ? 1 : 0;
  }
  /** Re-capture what polished metal sees in the yard and in the hall. */
  captureProbes() {
    const size = this.q.probe; this.cubeRT ??= new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cube ??= new THREE.CubeCamera(0.1, 700, this.cubeRT);
    const ro = U.uReflOut.value, ri = U.uReflIn.value; U.uReflOut.value = U.uReflIn.value = 0; this.onReflect?.(true); this.cube.position; this.scene.add(this.cube);
    for (const [k, p] of [['out', [0, 2.6, 8.6]], ['in', [0, 2.7, -7.3]]]) { this.cube.position.set(...p); this.cube.updateMatrixWorld(true); this.cube.update(this.r, this.scene); const rt = this.pmrem.fromCubemap(this.cubeRT.texture); const old = this.probes[k]; this.probes[k] = rt; for (const m of Object.values(this.materials)) if (m.envMap === old.texture) m.envMap = rt.texture; old.dispose(); }
    this.scene.remove(this.cube); this.onReflect?.(false); U.uReflOut.value = ro; U.uReflIn.value = ri;
  }
  /** 0 = golden hour, 1 = neon night. */
  setNight(n, now = false) { this.targetNight = n; if (now) { this.night = n; this.applyNight(); } }
  applyNight() {
    const n = this.night, s = n * n * (3 - 2 * n), L = (a, b) => a + (b - a) * s; U.uNight.value = n; this.sun.intensity = 13 * Math.pow(1 - n, 1.8); this.sun.color.setRGB(1, L(0.55, 0.28), L(0.28, 0.13)); this.sun.visible = this.sun.intensity > 0.02;
    U.uSky.value.setRGB(L(2.9, 0.34), L(2.75, 0.38), L(2.95, 0.80)); U.uLamp.value = L(2.2, 12); U.uLampIn.value = L(13, 13); U.uNeon.value = L(0.8, 1.15); U.uHaze.value.setRGB(L(0.52, 0.055), L(0.27, 0.035), L(0.36, 0.085)); U.uHazeSun.value.setRGB(L(1.1, 0), L(0.42, 0), L(0.12, 0));
  }
  update(dt, t) {
    U.uTime.value = t; U.uFlicker.value = 0.94 + 0.05 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 23);
    if (Math.abs(this.targetNight - this.night) > 0.001) { this.night += Math.sign(this.targetNight - this.night) * Math.min(Math.abs(this.targetNight - this.night), dt * 0.05); this.applyNight(); this.probeAge = (this.probeAge || 0) + dt; if (this.probeAge > 2.5) { this.probeAge = 0; this.captureProbes(); } }
    this.flash.intensity *= Math.exp(-dt * 7);
  }
  flashAt(p, color, power) { this.flash.position.copy(p); this.flash.color.set(color); this.flash.intensity = Math.max(this.flash.intensity, power); }
  groundHeight(x, z) { // z: + towards the sea
    if (z <= -0.5 && z > -13.8 && Math.abs(x) < 9.6) return 1; if (Math.abs(x) < 3.6 && z > -0.5 && z < 1.55) return Math.min(1, Math.max(0, Math.ceil((1.42 - z) / 0.32 + 0.0001) / 6));
    for (const s of [-1, 1]) if (Math.abs(x - s * 9.6) < 1.75 && Math.abs(z - 4.4) < 1.75) return 0.28; return 0;
  }
}
