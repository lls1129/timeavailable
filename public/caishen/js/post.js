// HDR pipeline: multisampled scene -> bloom chain + light shafts -> filmic tone map with a sunset / neon grade.
import * as THREE from '../vendor/three.module.min.js';
import { U } from './materials.js';
const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export class Post {
  constructor(renderer, q) {
    this.r = renderer; this.q = q; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh);
    const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.main = rt({ depthBuffer: true, samples: q.msaa }); this.down = [0, 1, 2, 3, 4, 5].map(() => rt()); this.up = [0, 1, 2, 3, 4].map(() => rt()); this.shaft = [rt(), rt()];
    const M = (f, u) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: 'varying vec2 vUv;\n' + f, uniforms: u, depthTest: false, depthWrite: false });
    this.mDown = M(`uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(40.0)); return first > 0.5 ? c / (1.0 + max(c.r, max(c.g, c.b)) * 0.08) : c; }
      void main(){ vec3 c = s(vec2(0.0)) * 0.125 + (s(vec2(-2,-2)) + s(vec2(2,-2)) + s(vec2(-2,2)) + s(vec2(2,2))) * 0.03125 + (s(vec2(0,-2)) + s(vec2(-2,0)) + s(vec2(2,0)) + s(vec2(0,2))) * 0.0625 + (s(vec2(-1,-1)) + s(vec2(1,-1)) + s(vec2(-1,1)) + s(vec2(1,1))) * 0.125;
        if (first > 0.5) { float b = max(c.r, max(c.g, c.b)); c *= smoothstep(0.75, 2.4, b); } gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.mUp = M(`uniform sampler2D t, base; uniform vec2 px; uniform float k; void main(){ vec3 c = vec3(0.0); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) c += texture2D(t, vUv + vec2(i, j) * px * 1.3).rgb * float((2 - abs(i)) * (2 - abs(j))) / 16.0; gl_FragColor = vec4(texture2D(base, vUv).rgb + c * k, 1.0); }`, { t: { value: null }, base: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0.85 } });
    this.mShaft = M(`uniform sampler2D t; uniform vec2 sun; uniform float len; void main(){ vec2 d = (sun - vUv) * len / 10.0; vec2 p = vUv; vec3 c = vec3(0.0); float w = 1.0; for (int i = 0; i < 10; i++) { c += texture2D(t, clamp(p, 0.001, 0.999)).rgb * w; w *= 0.9; p += d; } gl_FragColor = vec4(c / 6.5, 1.0); }`, { t: { value: null }, sun: { value: new THREE.Vector2() }, len: { value: 1 } });
    this.mFinal = M(`uniform sampler2D t, bloom, shaft; uniform float exposure, shaftK, time, night, flash, fade, blurK, gold; uniform vec2 res;
      vec3 aces(vec3 c){ const mat3 a = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777); const mat3 b = mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602); c = a * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(b * c, 0.0, 1.0); }
      void main(){ vec2 q = vUv - 0.5; float r2 = dot(q, q); vec2 ca = q * r2 * (0.010 + 0.02 * flash); vec3 c = vec3(texture2D(t, vUv + ca).r, texture2D(t, vUv).g, texture2D(t, vUv - ca).b);
        if (blurK > 0.01) { vec3 s = c; for (int i = 0; i < 12; i++) { float a = float(i) * 2.399, d = sqrt(float(i) + 0.5) / 3.46; s += texture2D(t, vUv + vec2(cos(a), sin(a) * res.x / res.y) * d * 0.012 * blurK).rgb; } c = mix(c, s / 13.0, smoothstep(0.0, 0.3, blurK)); }
        c += texture2D(bloom, vUv).rgb * 0.115 + texture2D(shaft, vUv).rgb * shaftK; c *= exposure * (1.0 - 0.9 * r2); c += vec3(1.0, 0.72, 0.3) * gold * (0.10 + r2 * 0.9);
        c = aces(c); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); vec3 sh = mix(vec3(0.94, 0.95, 1.10), vec3(0.88, 0.98, 1.16), night), hi = mix(vec3(1.05, 0.985, 0.95), vec3(1.05, 0.97, 1.02), night); c *= mix(sh, hi, smoothstep(0.02, 0.6, l)); c = mix(vec3(l), c, 1.10);
        c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.16); float g = fract(sin(dot(gl_FragCoord.xy + fract(time) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; c += g * 0.022; c = mix(c, vec3(1.0, 0.93, 0.78), flash * 0.8); gl_FragColor = vec4(c * fade, 1.0); }`,
      { t: { value: null }, bloom: { value: null }, shaft: { value: null }, exposure: { value: 0.78 }, shaftK: { value: 0 }, time: { value: 0 }, night: U.uNight, flash: { value: 0 }, fade: { value: 1 }, blurK: { value: 0 }, gold: { value: 0 }, res: { value: new THREE.Vector2() } });
    this.u = this.mFinal.uniforms;
  }
  setSize(w, h) { this.w = w; this.h = h; this.main.setSize(w, h); let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.down[i].setSize(a, b); if (i < 5) this.up[i].setSize(a, b); if (i === 1) this.shaft.forEach((s) => s.setSize(a, b)); } this.u.res.value.set(w, h); U.uRes.value.set(w, h); }
  pass(m, target) { this.mesh.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(world, cam, t) {
    const R = this.r; world.renderReflection(cam, this.w, this.h); R.setRenderTarget(this.main); R.clear(); R.render(world.scene, cam);
    const D = this.mDown.uniforms; let src = this.main; this.down.forEach((d, i) => { D.t.value = src.texture; D.px.value.set(1 / src.width, 1 / src.height); D.first.value = i ? 0 : 1; this.pass(this.mDown, d); src = d; });
    const Q = this.mUp.uniforms; for (let i = 4; i >= 0; i--) { Q.t.value = src.texture; Q.base.value = this.down[i].texture; Q.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.up[i]); src = this.up[i]; }
    const s = world.sunDir.clone().multiplyScalar(300).add(cam.position).project(cam), front = world.sunDir.dot(cam.getWorldDirection(new THREE.Vector3())), k = this.q.shafts && front > 0.1 ? Math.min(1, (front - 0.1) * 2.2) * Math.pow(1 - world.night, 2) * 0.55 : 0; this.u.shaftK.value = k;
    if (k > 0.01) { const S = this.mShaft.uniforms; S.sun.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5); S.t.value = this.down[1].texture; S.len.value = 0.55; this.pass(this.mShaft, this.shaft[0]); S.t.value = this.shaft[0].texture; S.len.value = 0.12; this.pass(this.mShaft, this.shaft[1]); }
    this.u.t.value = this.main.texture; this.u.bloom.value = this.up[0].texture; this.u.shaft.value = this.shaft[1].texture; this.u.time.value = t; this.pass(this.mFinal, null);
  }
}
