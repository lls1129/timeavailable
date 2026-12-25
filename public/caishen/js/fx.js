// Flames, incense smoke, sparks, coins with real bounces, paper confetti, fireworks and shock rings.
import * as THREE from '../vendor/three.module.min.js';
import { U } from './materials.js';
const V3 = THREE.Vector3, rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export { rnd };

class Billboards { // instanced camera-facing quads, rewritten every frame
  constructor(max, frag, additive, uniforms = {}) {
    const g = new THREE.InstancedBufferGeometry(); g.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.pos = A('iPos', 4); this.col = A('iCol', 4); this.vel = A('iVel', 4); g.instanceCount = 0; this.max = max; this.n = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, uniforms: { ...uniforms, uTime: U.uTime, uNoise: U.uNoise },
      vertexShader: `attribute vec4 iPos, iCol, iVel; varying vec2 vQ; varying vec4 vC; varying float vS; void main(){ vQ = position.xy; vC = iCol; vS = iVel.w; vec4 c = viewMatrix * vec4(iPos.xyz, 1.0); vec2 o = position.xy * iPos.w; vec3 v = mat3(viewMatrix) * iVel.xyz; float l = length(v.xy);
        if (l > 0.0001) { vec2 d = v.xy / l; o = d * position.y * (iPos.w + l * 0.5) + vec2(-d.y, d.x) * position.x * iPos.w; } c.xy += o; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vS; uniform float uTime; uniform sampler2D uNoise; void main(){ ${frag} }`,
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 6 : 5;
  }
  begin() { this.n = 0; }
  put(x, y, z, size, r, g, b, a, vx = 0, vy = 0, vz = 0, seed = 0) { if (this.n >= this.max) return; const i = this.n++ * 4; this.pos.array.set([x, y, z, size], i); this.col.array.set([r, g, b, a], i); this.vel.array.set([vx, vy, vz, seed], i); }
  end() { const g = this.mesh.geometry; g.instanceCount = this.n; for (const a of [this.pos, this.col, this.vel]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
}

export class FX {
  constructor(world, scale = 1) {
    this.w = world; this.scale = scale; this.flames = []; this.sparks = []; this.puffs = []; this.rings = []; this.shells = []; this.papers = []; this.emitters = []; this.coins = [];
    this.bFlame = new Billboards(80, `vec2 q = vQ; q.y = q.y * 0.5 + 0.5; float n = texture2D(uNoise, vec2(vS, vS * 1.7) + vec2(q.x * 0.05, q.y * 0.10 - uTime * 0.55)).r - 0.5; q.x += n * q.y * 1.5; float w = 0.34 * sqrt(max(0.0, q.y + 0.03)) * pow(max(0.0, 1.0 - q.y), 0.75) * 2.0;
      float d = abs(q.x) / max(w, 0.001); float b = smoothstep(1.0, 0.15, d) * step(0.0, 1.0 - q.y); vec3 c = mix(vec3(1.0, 0.26, 0.03), vec3(1.0, 0.80, 0.42), smoothstep(0.25, 0.95, b)); c = mix(c, vec3(0.12, 0.25, 1.0), smoothstep(0.16, 0.0, q.y) * 0.7); gl_FragColor = vec4(c * b * vC.a * 7.0 * vC.rgb, 0.0);`, true);
    this.bSpark = new Billboards(Math.round(2600 * scale), 'float d = length(vQ); float a = smoothstep(1.0, 0.0, d); gl_FragColor = vec4(vC.rgb * a * a * vC.a, 0.0);', true);
    this.bSmoke = new Billboards(Math.round(420 * scale), 'float d = length(vQ); float n = texture2D(uNoise, vQ * 0.16 + vS * 3.1 + vec2(0.0, uTime * 0.02)).r; float a = smoothstep(1.0, 0.1, d + (n - 0.5) * 1.1) * vC.a; gl_FragColor = vec4(vC.rgb * a, a);', false);
    this.group = new THREE.Group(); this.group.add(this.bSmoke.mesh, this.bFlame.mesh, this.bSpark.mesh); world.scene.add(this.group);
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); world.scene.add(m); return m; };
    const m = (n, i) => world.mat(n, { dynamic: true, inside: i, a: 1, glow: 0 }); this.maxCoins = Math.round(420 * scale);
    this.iCash = inst(world.propGeometry('cash'), m('gold', true), this.maxCoins); this.iIngot = inst(world.propGeometry('ingot'), m('gold', true), 90);
    const pg = new THREE.PlaneGeometry(1, 1), n = 4; for (const k of ['tint', 'bakeA', 'bakeB']) pg.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(n * 4).fill(k === 'bakeB' ? 0 : 255), 4, true));
    this.maxPaper = Math.round(900 * scale); this.iPaper = inst(pg, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.7, envMap: world.probes.out.texture, envMapIntensity: 0.8 }), this.maxPaper); this.iPaper.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.maxPaper * 3), 3); world.materials.paperbits = this.iPaper.material;
    this.motes = Array.from({ length: Math.round(110 * scale) }, () => ({ o: new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), s: rnd(10) }));
  }
  flame(p, size = 0.05, color = [1, 1, 1]) { const f = { p: p.clone(), size, on: 1, seed: rnd(1), color }; this.flames.push(f); return f; }
  removeFlame(f) { const i = this.flames.indexOf(f); if (i >= 0) this.flames.splice(i, 1); }
  /** rate = puffs per second */
  emitter(p, rate, o = {}) { const e = { p: p.clone(), rate, acc: rnd(1), size: 0.03, grow: 0.16, life: 5, rise: 0.32, alpha: 0.16, on: true, ...o }; this.emitters.push(e); return e; }
  puff(p, o = {}) { if (this.puffs.length < this.bSmoke.max) this.puffs.push({ x: p.x, y: p.y, z: p.z, vx: rnd(-0.03, 0.03) + (o.vx || 0), vy: (o.rise ?? 0.32) * rnd(0.8, 1.2), vz: rnd(-0.03, 0.03) + (o.vz || 0), age: 0, life: (o.life ?? 5) * rnd(0.8, 1.2), size: o.size ?? 0.03, grow: o.grow ?? 0.16, a: o.alpha ?? 0.16, seed: rnd(10), c: o.color }); }
  spark(p, v, o = {}) { if (this.sparks.length < this.bSpark.max) this.sparks.push({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, age: 0, life: 1, size: 0.012, g: -4, drag: 0.6, c: [4, 1.8, 0.5], floor: -9, ...o }); }
  burst(p, n, speed, o = {}) { const v = new V3(); for (let i = 0; i < n * this.scale; i++) { v.randomDirection().multiplyScalar(speed * rnd(0.3, 1)); if (o.up) v.y = Math.abs(v.y) * o.up; this.spark(p, v, { ...o, life: (o.life || 1) * rnd(0.5, 1.2) }); } }
  ring(p, normal, o = {}) { const m = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 72), new THREE.MeshBasicMaterial({ color: o.color || 0xffc774, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.copy(p); m.quaternion.setFromUnitVectors(new V3(0, 0, 1), normal); m.scale.setScalar(0.01); this.w.scene.add(m); this.rings.push({ m, age: 0, life: o.life || 1.3, r: o.r || 5, k: o.k || 1.6 }); }
  /** Toss gold: kind 'cash' | 'ingot'. Returns the body so a ritual can follow it. */
  coin(p, v, o = {}) {
    if (this.coins.length >= this.maxCoins) { const i = this.coins.findIndex((c) => c.rest > 1 && !c.keep); if (i < 0) return null; this.coins.splice(i, 1); }
    const c = { p: p.clone(), v: v.clone(), q: new THREE.Quaternion().random(), w: new V3(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)), kind: 'cash', s: 1, r: 0.02, age: 0, life: 12, rest: 0, floor: null, bounce: 0.42, ...o }; this.coins.push(c); return c;
  }
  goldShower(c, n, spread = 1.2, h = 2.6) { for (let i = 0; i < n * this.scale; i++) this.coin(new V3(c.x + rnd(-spread, spread), c.y + rnd(h, h * 1.7), c.z + rnd(-spread, spread)), new V3(rnd(-0.4, 0.4), rnd(-1, 0.3), rnd(-0.4, 0.4)), { kind: Math.random() < 0.1 ? 'ingot' : 'cash', s: Math.random() < 0.1 ? 1 : 1.5, life: 7 }); }
  confetti(p, n, speed, o = {}) { const v = new V3(); for (let i = 0; i < n * this.scale; i++) { if (this.papers.length >= this.maxPaper) this.papers.shift(); v.randomDirection().multiplyScalar(speed * rnd(0.25, 1)); this.papers.push({ p: p.clone(), v: v.clone().add(new V3(0, o.lift ?? speed * 0.35, 0)), e: new THREE.Euler(rnd(6), rnd(6), rnd(6)), w: new V3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), s: rnd(0.012, 0.032), c: o.colors ? o.colors[(Math.random() * o.colors.length) | 0] : [0.62 + rnd(0.2), 0.02, 0.02], age: 0, rest: false, life: rnd(14, 26) }); } }
  firework(p, color) { this.shells.push({ p: p.clone(), v: new V3(rnd(-3, 3), rnd(34, 44), rnd(-3, 3)), t: rnd(1.1, 1.5), c: color || [[5, 1.0, 2.6], [5.2, 2.6, 0.6], [1.0, 3.6, 5], [4.6, 0.5, 0.4], [2.6, 1.2, 5.5]][(Math.random() * 5) | 0] }); }
  update(dt, cam, T) {
    const w = this.w, night = w.night, day = 1 - night, B = this.bFlame, S = this.bSpark, K = this.bSmoke; B.begin(); S.begin(); K.begin();
    for (const f of this.flames) if (f.on > 0.01) B.put(f.p.x, f.p.y + f.size * 0.8, f.p.z, f.size, f.color[0], f.color[1], f.color[2], f.on * (0.9 + 0.2 * Math.sin(T * 17 + f.seed * 40)), 0, 0.0002, 0, f.seed), S.put(f.p.x, f.p.y + f.size * 0.9, f.p.z, f.size * 4.6, 0.55 * f.color[0], 0.2 * f.color[1], 0.05 * f.color[2], f.on * (0.35 + 0.3 * night));
    for (const e of this.emitters) if (e.on) { const d2 = e.p.distanceToSquared(cam.position); if (d2 > 900) continue; e.acc += dt * e.rate * this.scale; while (e.acc > 1) { e.acc -= 1; this.puff(e.p, e); } }
    let k = 0; const lit = [0.62 * day + 0.12, 0.47 * day + 0.10, 0.44 * day + 0.13];
    for (const p of this.puffs) { p.age += dt; if (p.age > p.life) continue; const u = p.age / p.life, sw = p.age * 0.9 + p.seed; p.x += (p.vx + Math.sin(sw * 1.7 + p.y * 2.2) * 0.075 * u + 0.05 * u) * dt; p.z += (p.vz + Math.cos(sw * 1.3 + p.y * 1.9) * 0.07 * u) * dt; p.y += p.vy * dt * (1 - u * 0.45); const a = p.a * Math.min(1, u * 9) * (1 - u) * (1 - u), c = p.c || lit; K.put(p.x, p.y, p.z, p.size + p.grow * Math.pow(u, 0.8), c[0], c[1], c[2], a, 0, 0, 0, p.seed); this.puffs[k++] = p; } this.puffs.length = k;
    k = 0; for (const s of this.sparks) { s.age += dt; if (s.age > s.life) continue; const dr = Math.exp(-s.drag * dt); s.vx *= dr; s.vz *= dr; s.vy = s.vy * dr + s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.y < s.floor) { s.y = s.floor; s.vy *= -0.35; s.vx *= 0.6; s.vz *= 0.6; } const u = s.age / s.life, a = (1 - u) * (s.twinkle ? 0.55 + 0.45 * Math.sin(s.age * 40 + s.x * 90) : 1), st = s.stretch ?? 0.03; S.put(s.x, s.y, s.z, s.size * (1 - 0.4 * u), s.c[0], s.c[1], s.c[2], a, s.vx * st, s.vy * st, s.vz * st); this.sparks[k++] = s; } this.sparks.length = k;
    for (const m of this.motes) { const c = cam.position, R = 5, wrap = (o, q, v) => q + ((((o * R + v - q) % (2 * R)) + 3 * R) % (2 * R)) - R, x = wrap(m.o.x, c.x, T * 0.07 + Math.sin(T * 0.3 + m.s) * 0.3), y = wrap(m.o.y, c.y, Math.sin(T * 0.23 + m.s * 2) * 0.4), z = wrap(m.o.z, c.z, Math.cos(T * 0.27 + m.s) * 0.3), i = z < -3.4 ? 1 : 0, f = (0.03 + 0.05 * day) * (0.6 + 0.4 * Math.sin(T + m.s)); S.put(x, y, z, 0.006, 3 * f + i * 0.1, 1.9 * f + i * 0.06, 1.1 * f + i * 0.02, 1.2); }
    S.end(); B.end(); K.end();
    for (let i = this.rings.length; i--;) { const r = this.rings[i]; r.age += dt; const u = r.age / r.life; if (u >= 1) { w.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.rings.splice(i, 1); continue; } r.m.scale.setScalar(0.3 + r.r * (1 - Math.pow(1 - u, 2.4))); r.m.material.opacity = (1 - u) * (1 - u) * r.k * 0.5; }
    for (let i = this.shells.length; i--;) { const s = this.shells[i]; s.t -= dt; s.v.y -= 9 * dt; s.p.addScaledVector(s.v, dt); this.spark(s.p, new V3(rnd(-1, 1), -3, rnd(-1, 1)), { size: 0.12, c: [3, 1.6, 0.6], life: 0.5, g: -2 }); if (s.t <= 0) { this.shells.splice(i, 1); const two = Math.random() < 0.4; this.burst(s.p, 130, 21, { size: 0.24, c: s.c, life: 2.1, g: -5, drag: 1.25, twinkle: true, stretch: 0.055 }); if (two) this.burst(s.p, 50, 10, { size: 0.22, c: [5, 4, 2], life: 1.6, g: -4, drag: 1.2, twinkle: true, stretch: 0.05 }); this.onBang?.(s.p, s.c); } }
    this.updateCoins(dt); this.updatePaper(dt, T);
  }
  updateCoins(dt) {
    const M = (this._m ??= new THREE.Matrix4()), S = (this._s ??= new V3()), dq = (this._q ??= new THREE.Quaternion()); let nc = 0, ni = 0, k = 0;
    for (const c of this.coins) {
      c.age += dt; if (c.age > c.life || c.dead) continue;
      if (c.rest < 0.4 && !c.held) {
        c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); const f = (c.floor ?? this.w.groundHeight(c.p.x, c.p.z)) + c.r; const a = c.w.length(); if (a > 0.01) c.q.premultiply(dq.setFromAxisAngle(S.copy(c.w).divideScalar(a), a * dt)); c.tick?.(c, dt);
        if (c.p.y < f && c.v.y < 0) { const hit = -c.v.y; c.p.y = f; c.v.y = hit * c.bounce; c.v.x *= 0.66; c.v.z *= 0.66; c.w.multiplyScalar(0.55); if (hit > 0.7) this.onCoin?.(c, hit); if (hit < 0.55) { c.rest += 0.2; c.v.set(0, 0, 0); c.w.set(0, 0, 0); if (c.kind === 'cash') c.q.setFromEuler(new THREE.Euler(Math.PI * 0, rnd(6), 0)); } }
      } else c.rest += dt;
      const fade = Math.min(1, (c.life - c.age) * 2), m = c.kind === 'ingot' ? this.iIngot : this.iCash; if (c.kind === 'ingot' ? ni < 90 : nc < this.maxCoins) { M.compose(c.p, c.q, S.setScalar((c.kind === 'ingot' ? 0.07 : 1) * c.s * fade)); m.setMatrixAt(c.kind === 'ingot' ? ni++ : nc++, M); } this.coins[k++] = c;
    } this.coins.length = k; this.iCash.count = nc; this.iIngot.count = ni; this.iCash.instanceMatrix.needsUpdate = this.iIngot.instanceMatrix.needsUpdate = true;
  }
  updatePaper(dt, T) {
    const M = (this._m2 ??= new THREE.Matrix4()), S = (this._s2 ??= new V3()), q = (this._q2 ??= new THREE.Quaternion()), col = this.iPaper.instanceColor.array; let n = 0, k = 0;
    for (const p of this.papers) { p.age += dt; if (p.age > p.life) continue; if (!p.rest) { const d = Math.exp(-2.6 * dt); p.v.multiplyScalar(d); p.v.y -= 2.6 * dt; p.v.x += Math.sin(T * 3 + p.w.x) * 0.9 * dt; p.v.z += Math.cos(T * 2.6 + p.w.y) * 0.9 * dt; p.p.addScaledVector(p.v, dt); p.e.x += p.w.x * dt; p.e.y += p.w.y * dt; const f = this.w.groundHeight(p.p.x, p.p.z) + 0.006 + (p.s % 0.004); if (p.p.y < f) { p.p.y = f; p.rest = true; p.e.set(-Math.PI / 2 + rnd(-0.12, 0.12), 0, rnd(6)); } } M.compose(p.p, q.setFromEuler(p.e), S.set(p.s, p.s * 1.7, 1).multiplyScalar(Math.min(1, p.life - p.age))); this.iPaper.setMatrixAt(n, M); col.set(p.c, n * 3); n++; this.papers[k++] = p; } this.papers.length = k;
    this.iPaper.count = n; if (n || this._hadPaper) { this.iPaper.instanceMatrix.needsUpdate = this.iPaper.instanceColor.needsUpdate = true; } this._hadPaper = n;
  }
}
