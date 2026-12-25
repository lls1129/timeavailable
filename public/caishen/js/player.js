// Walking body and the camera rig that glides between walking and each ritual's staging.
import * as THREE from '../vendor/three.module.min.js';
const V3 = THREE.Vector3, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (t) => t * t * t * (t * (t * 6 - 15) + 10), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export { clamp, ease, wrap };

export class Player {
  constructor(world, cam) { this.w = world; this.cam = cam; this.p = new V3(0, 0, 20.5); this.yaw = 0; this.pitch = 0.06; this.v = new V3(); this.y = 0; this.phase = 0; this.eye = 1.65; this.trauma = 0; this.o = { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0, fov: 0 }; this.rig = null; this.fov = 68; this.sens = 1; this.onStep = null; }
  walk(dt, input) {
    this.yaw -= input.look.x * this.sens; this.pitch = clamp(this.pitch - input.look.y * this.sens, -1.35, 1.3); input.look.x = input.look.y = 0;
    const sp = input.run ? 5.0 : 2.9, s = Math.sin(this.yaw), c = Math.cos(this.yaw), mx = input.move.x, my = input.move.y, tx = (mx * c - my * s) * sp, tz = (-mx * s - my * c) * sp, k = 1 - Math.exp(-dt * 9); this.v.x += (tx - this.v.x) * k; this.v.z += (tz - this.v.z) * k;
    const n = Math.max(1, Math.ceil((Math.hypot(this.v.x, this.v.z) * dt) / 0.12)); for (let i = 0; i < n; i++) { this.p.x += (this.v.x * dt) / n; this.p.z += (this.v.z * dt) / n; this.collide(); }
    const g = this.w.groundHeight(this.p.x, this.p.z); this.y += (g - this.y) * (1 - Math.exp(-dt * 14)); const speed = Math.hypot(this.v.x, this.v.z), was = this.phase; this.phase += speed * dt * 2.1; this.speed = speed; if (Math.floor(this.phase / Math.PI) !== Math.floor(was / Math.PI) && speed > 0.6) this.onStep?.(speed, this.p.z < -3.4);
  }
  collide() {
    const R = 0.34, p = this.p; p.x = clamp(p.x, -24, 24); p.z = clamp(p.z, -8.9, 36.6);
    for (const [x0, z0, x1, z1] of this.w.colliders) { const qx = clamp(p.x, x0, x1), qz = clamp(p.z, z0, z1), dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz; if (d2 > R * R) continue; if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (R - d) / d; p.x += dx * k; p.z += dz * k; } else { const a = [p.x - x0 + R, x1 - p.x + R, p.z - z0 + R, z1 - p.z + R], m = a.indexOf(Math.min(...a)); if (m === 0) p.x = x0 - R; else if (m === 1) p.x = x1 + R; else if (m === 2) p.z = z0 - R; else p.z = z1 + R; } }
    // steps up to the hall are only open in the middle
    if (p.z < 1.6 && p.z > -1.0 && Math.abs(p.x) < 3.6) p.x = clamp(p.x, -3.2, 3.2);
  }
  /** Glide to a staged view: eye and look are world positions. */
  stage(eye, look, dur = 1.1, fov = 62) { const e = new V3(...eye), d = new V3(...look).sub(e).normalize(); this.goTo(e, Math.atan2(-d.x, -d.z), Math.asin(clamp(d.y, -1, 1)), dur, fov); }
  goTo(e, yaw, pitch, dur, fov) { const c = this.pose(); this.rig = { a: c, b: { e, yaw: c.yaw + wrap(yaw - c.yaw), pitch, fov }, t: 0, dur: Math.max(dur, 0.001) }; }
  pose() { const r = this.rig; if (!r) return { e: new V3(this.p.x, this.y + this.eye, this.p.z), yaw: this.yaw, pitch: this.pitch, fov: this.fov }; const k = ease(clamp(r.t / r.dur, 0, 1)); return { e: r.a.e.clone().lerp(r.b.e, k), yaw: r.a.yaw + (r.b.yaw - r.a.yaw) * k, pitch: r.a.pitch + (r.b.pitch - r.a.pitch) * k, fov: r.a.fov + (r.b.fov - r.a.fov) * k }; }
  get staged() { return this.rig && this.rig.t >= this.rig.dur; }
  /** Back to walking, standing at x,z and keeping the heading. */
  release(x, z, dur = 0.8) { if (!this.rig) return; const c = this.pose(); if (x !== undefined) { this.p.x = x; this.p.z = z; this.collide(); } this.y = this.w.groundHeight(this.p.x, this.p.z); this.v.set(0, 0, 0); this.yaw = c.yaw; this.pitch = clamp(c.pitch, -0.25, 0.3); this.rig = { a: c, b: { e: new V3(this.p.x, this.y + this.eye, this.p.z), yaw: this.yaw, pitch: this.pitch, fov: this.fov }, t: 0, dur, free: true }; }
  shake(k) { this.trauma = Math.min(1, this.trauma + k); }
  update(dt, t) {
    if (this.rig) { this.rig.t += dt; if (this.rig.free && this.rig.t >= this.rig.dur) this.rig = null; }
    const c = this.pose(), o = this.o, cam = this.cam, bob = this.rig ? 0 : Math.min(1, (this.speed || 0) / 3) * (this.calm ? 0 : 1), sh = this.calm ? 0 : this.trauma * this.trauma; this.trauma = Math.max(0, this.trauma - dt * 1.6);
    cam.rotation.set(clamp(c.pitch + o.pitch + sh * 0.03 * Math.sin(t * 61), -1.55, 1.55), c.yaw + o.yaw + sh * 0.025 * Math.sin(t * 53 + 1), o.roll + sh * 0.03 * Math.sin(t * 47 + 2) + Math.sin(this.phase) * 0.0025 * bob, 'YXZ'); const s = Math.sin(c.yaw), k = Math.cos(c.yaw);
    cam.position.set(c.e.x + o.x * k + o.z * s, c.e.y + o.y + Math.abs(Math.sin(this.phase)) * 0.035 * bob + Math.sin(t * 1.3) * 0.004, c.e.z - o.x * s + o.z * k); const asp = cam.aspect, base = c.fov + o.fov, f = asp < 1.25 ? (2 * Math.atan(Math.tan((base * Math.PI) / 360) * Math.min(1.55, 1.25 / asp)) * 180) / Math.PI : base; if (Math.abs(f - cam.fov) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  }
  heading() { return new V3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
}
