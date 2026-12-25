// First-person hands: one skinned right hand and its mirror, finger poses, silk sleeves, and springy placement in camera space.
import * as THREE from '../vendor/three.module.min.js';
const V3 = THREE.Vector3, FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'], b64 = (s, T) => { const r = atob(s), a = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return new T(a.buffer); };
//  curls 0..1 per finger [thumb, index, middle, ring, pinky], spread, thumb opposition
export const POSES = {
  relaxed: { c: [0.15, 0.22, 0.3, 0.36, 0.42], s: 0.06, o: 0.15 }, open: { c: [0, 0.02, 0, 0.03, 0.06], s: 0.32, o: -0.15 }, pray: { c: [0.1, 0.02, 0.02, 0.02, 0.03], s: 0.02, o: 0.55 }, flat: { c: [0.05, 0.02, 0.02, 0.02, 0.02], s: -0.12, o: -0.12 }, cup: { c: [0.2, 0.3, 0.32, 0.34, 0.38], s: -0.1, o: 0.35 },
  grip: { c: [0.55, 0.74, 0.78, 0.8, 0.84], s: -0.05, o: 0.7 }, fist: { c: [0.75, 0.98, 1, 1, 1], s: -0.05, o: 0.75 }, pinch: { c: [0.42, 0.55, 0.62, 0.72, 0.8], s: 0, o: 0.85 }, wrap: { c: [0.5, 0.86, 0.88, 0.9, 0.92], s: -0.08, o: 0.6 }, claw: { c: [0.3, 0.42, 0.44, 0.46, 0.5], s: 0.18, o: 0.35 },
};

export class Hands {
  constructor(data, world, camera) {
    this.world = world; this.root = new THREE.Group(); camera.add(this.root); const pos16 = b64(data.v, Int16Array), n = pos16.length / 3, pos = Float32Array.from(pos16, (v) => v / 1e5), nr = b64(data.n, Int8Array), g = new THREE.BufferGeometry(), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { uv[i * 2] = pos[i * 3 + 2] * 9; uv[i * 2 + 1] = pos[i * 3 + 1] * 9; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(b64(data.si, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(b64(data.sw, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(b64(data.f, Uint16Array), 1)); flat(g);
    this.R = this.make(g, data, 1); this.L = this.make(g, data, -1); this.show(false, true);
  }
  make(g, data, sign) {
    const w = this.world, inv = data.ibm.map((m) => new THREE.Matrix4().fromArray(m)), rest = inv.map((m) => m.clone().invert()), bones = data.names.map((n) => { const b = new THREE.Bone(); b.name = n; return b; }), at = (n) => data.names.indexOf(n), holder = new THREE.Group(), frame = new THREE.Group();
    holder.scale.x = sign; frame.matrixAutoUpdate = false; frame.matrix.copy(inv[at('wrist')]); holder.add(frame);
    const link = (c, p) => { const m = p < 0 ? rest[c].clone() : inv[p].clone().multiply(rest[c]); m.decompose(bones[c].position, bones[c].quaternion, bones[c].scale); bones[c].userData.q0 = bones[c].quaternion.clone(); (p < 0 ? frame : bones[p]).add(bones[c]); }; link(at('wrist'), -1);
    const chain = {}; for (const f of FINGERS) { const parts = f === 'thumb' ? ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'] : ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map((s) => `${f}-finger-${s}`); let p = at('wrist'); chain[f] = parts.map((s) => { const c = at(s); link(c, p); p = c; return bones[c]; }); }
    const mesh = new THREE.SkinnedMesh(g, w.mat('hand', { dynamic: true, key: 'hand', glow: 1 })); mesh.frustumCulled = false; mesh.receiveShadow = true; frame.add(mesh); frame.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
    const nailG = flat(new THREE.SphereGeometry(1, 12, 8)), nailM = w.mat('nail', { dynamic: true }); for (const f of FINGERS) { const nl = new THREE.Mesh(nailG, nailM), t = f === 'thumb' ? 1.25 : f === 'pinky' ? 0.8 : 1; nl.scale.set(0.0049 * t, 0.0016, 0.0062 * t); nl.position.set(0, 0.0053 * t, 0.0075 * t); nl.rotation.x = 0.16; chain[f].at(-1).add(nl); }
    const prof = [[0.034, 0.012], [0.041, 0.006], [0.0455, 0.012], [0.047, 0.05], [0.0465, 0.09], [0.053, 0.19], [0.066, 0.34], [0.078, 0.55]], sg = flat(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 28)); { const p = sg.attributes.position, u = sg.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), f = 1 + 0.05 * Math.sin(a * 5 + y * 34) * Math.min(1, y * 8) + 0.03 * Math.sin(y * 90 + a * 2) * Math.min(1, y * 5); p.setXYZ(i, x * f * 0.94, y, z * f * 0.8); u.setXY(i, a * 0.075, y * 1.3); } sg.computeVertexNormals(); }
    const sleeve = new THREE.Mesh(sg, w.mat('brocade', { dynamic: true })), cuff = new THREE.Mesh(flat(new THREE.TorusGeometry(0.0462, 0.0036, 8, 36)), w.mat('gold', { dynamic: true, glow: 0 })), cuff2 = cuff.clone(), arm = new THREE.Group(); cuff.scale.set(0.95, 0.82, 1); cuff2.scale.set(1, 0.84, 1); cuff.position.z = 0.012; cuff2.position.z = 0.056; sleeve.rotation.x = Math.PI / 2; arm.add(sleeve, cuff, cuff2); arm.position.set(0, 0.0, 0.022); for (const m of arm.children) m.receiveShadow = true; holder.add(arm);
    const grip = new THREE.Group(); grip.position.set(0, -0.03, -0.085); holder.add(grip); this.root.add(holder);
    return { holder, chain, sign, grip, arm, mesh, pose: { c: [0, 0, 0, 0, 0], s: 0, o: 0 }, goal: POSES.relaxed, p: new V3(0.2 * sign, -0.5, -0.3), tp: new V3(0.2 * sign, -0.5, -0.3), q: new THREE.Quaternion(), tq: new THREE.Quaternion(), rate: 9 };
  }
  /** Target placement in camera space, written for the right hand and mirrored for the left. f = where the fingers point, b = where the back of the hand faces. */
  set(side, pos, f, b, pose, rate = 9, mirror = true) { const h = this[side], s = mirror ? h.sign : 1; h.tp.set(pos[0] * s, pos[1], pos[2]); if (f) h.tq.copy(basis(f[0] * s, f[1], f[2], b[0] * s, b[1], b[2])); if (pose) h.goal = POSES[pose]; h.rate = rate; }
  both(pos, f, b, pose, rate) { this.set('R', pos, f, b, pose, rate); this.set('L', pos, f, b, pose, rate); }
  /** Same, but in world space (no mirroring). */
  setW(side, p, f, b, pose, rate = 14) { const h = this[side], cam = this.root.parent, q = cam.quaternion.clone().invert(), l = p.clone().sub(cam.position).applyQuaternion(q); h.tp.copy(l); if (f) { h.tq.copy(basis(f[0], f[1], f[2], b[0], b[1], b[2])).premultiply(q); } if (pose) h.goal = POSES[pose]; h.rate = rate; }
  /** Palm (not wrist) at world point p. */
  palm(side, p, f, b, pose, rate) { const l = Math.hypot(...f); this.setW(side, new V3(p.x - (f[0] / l) * 0.095, p.y - (f[1] / l) * 0.095, p.z - (f[2] / l) * 0.095), f, b, pose, rate); }
  /** Wrap the hand round a rod through p along d (thumb side towards d); f = rough finger direction. */
  grip(side, p, d, f, pose, rate) { const F = Array.isArray(f) ? new V3(...f) : f.clone(); F.addScaledVector(d, -F.dot(d)).normalize(); const b = side === 'R' ? new V3().crossVectors(F, d) : new V3().crossVectors(d, F); this.setW(side, p.clone().addScaledVector(b, 0.03).addScaledVector(F, -0.085), [F.x, F.y, F.z], [b.x, b.y, b.z], pose, rate); }
  /** Rods that grow along +y sit in the fist pointing out past the thumb. */
  holdSticks(side, obj, at = 0.045) { obj.rotation.set(0, 0, Math.PI / 2); obj.position.set(at, 0, 0); this.hold(side, obj); }
  rest(bob = 0) { this.set('R', [0.25, -0.30 + bob, -0.40], [-0.32, 0.30, -0.9], [0.72, 0.62, 0.1], 'relaxed', 7); this.set('L', [0.26, -0.32 - bob, -0.40], [-0.32, 0.30, -0.9], [0.72, 0.62, 0.1], 'relaxed', 7); }
  /** Palms together, turned a little so the fingers read instead of one edge-on shape. */
  pray(lift = 0, rate = 9) { const f = [-0.05, 0.93, -0.35], k = 0.0127; this.set('R', [k - 0.02, -0.2 + lift, k - 0.43], f, [0.706, 0.05, 0.706], 'pray', rate, false); this.set('L', [-k - 0.02, -0.2 + lift, -k - 0.43], f, [-0.706, -0.05, -0.706], 'pray', rate, false); }
  salute(lift = 0, rate = 9) { this.set('R', [0.075, -0.15 + lift, -0.42], [-0.86, 0.12, -0.5], [0.42, 0.25, -0.86], 'fist', rate); this.set('L', [0.045, -0.17 + lift, -0.44], [-0.22, 0.86, -0.45], [0.35, 0.36, -0.86], 'flat', rate); }
  prayer(lift = 0, rate = 9) { this.set('R', [0.032, -0.19 + lift, -0.36], [-0.5, 0.2, -0.84], [0.85, 0.1, -0.5], 'grip', rate); this.set('L', [0.05, -0.23 + lift, -0.37], [-0.5, 0.2, -0.84], [0.85, 0.05, -0.5], 'grip', rate); }
  away(side) { const h = this[side]; h.tp.set(0.26 * h.sign, -0.62, -0.25); h.rate = 7; }
  show(v, now) { this.visible = v; if (!v) { this.away('R'); this.away('L'); if (now) for (const h of [this.R, this.L]) h.p.copy(h.tp); } }
  hold(side, obj) { const g = this[side].grip; g.clear(); if (obj) g.add(obj); }
  useProbe(inside) { if (this.inside === inside) return; this.inside = inside; const e = (inside ? this.world.probes.in : this.world.probes.out).texture; this.root.traverse((o) => { if (o.material?.envMap) o.material.envMap = e; const u = o.material?.userData.u; if (u && o.isSkinnedMesh) u.uIn.value = inside ? 1 : 0; }); }
  update(dt) {
    for (const h of [this.R, this.L]) {
      const k = 1 - Math.exp(-dt * h.rate), P = h.pose, G = h.goal; h.p.lerp(h.tp, k); h.q.slerp(h.tq, k); h.holder.position.copy(h.p); h.holder.quaternion.copy(h.q); h.holder.visible = h.p.y > -0.6;
      // forearm: point the sleeve at an elbow that stays just out of view
      const e = bx.set(0.27 * h.sign, -0.62, 0.10).sub(h.p), len = e.length(); e.divideScalar(len).applyQuaternion(bq.copy(h.q).invert()); e.x *= h.sign; if (e.z < 0.25) { e.z = 0.25; e.normalize(); } h.arm.quaternion.setFromUnitVectors(ZP, e); h.arm.scale.set(1, 1, Math.max(1, len / 0.5));
      const j = 1 - Math.exp(-dt * 13); for (let i = 0; i < 5; i++) P.c[i] += (G.c[i] - P.c[i]) * j; P.s += (G.s - P.s) * j; P.o += (G.o - P.o) * j;
      FINGERS.forEach((f, i) => { const b = h.chain[f], c = P.c[i]; if (f === 'thumb') { turn(b[0], -0.35 * P.o, 0.5 * P.o, 0.1); turn(b[1], -0.75 * c - 0.15 * P.o, 0, 0); turn(b[2], -0.95 * c, 0, 0); } else { turn(b[1], -1.45 * c, (i - 2.4) * -0.42 * P.s, 0); turn(b[2], -1.75 * c, 0, 0); turn(b[3], -1.05 * c, 0, 0); if (i > 2) turn(b[0], -0.12 * c, 0, 0); } });
    }
  }
}
const ZP = new V3(0, 0, 1), bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), bx = new V3(), by = new V3(), bz = new V3();
function basis(fx, fy, fz, x, y, z) { bz.set(-fx, -fy, -fz).normalize(); by.set(x, y, z).addScaledVector(bz, -(x * bz.x + y * bz.y + z * bz.z)).normalize(); bx.crossVectors(by, bz); return bq.setFromRotationMatrix(bm.makeBasis(bx, by, bz)); }
const E = new THREE.Euler(), Q = new THREE.Quaternion();
function turn(b, x, y, z) { b.quaternion.copy(b.userData.q0).multiply(Q.setFromEuler(E.set(x, y, z))); }
/** Give plain geometry the vertex streams the site materials expect. */
export function flat(g, tint = [255, 255, 255]) { const n = g.attributes.position.count; for (const k of ['tint', 'bakeA', 'bakeB']) { const a = new Uint8Array(n * 4).fill(255); if (k === 'tint') for (let i = 0; i < n; i++) a.set(tint, i * 4); if (k === 'bakeB') a.fill(0); g.setAttribute(k, new THREE.BufferAttribute(a, 4, true)); } return g; }
