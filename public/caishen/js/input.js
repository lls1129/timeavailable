// One gesture stream from mouse (locked or not), touch and keyboard. Walking uses move/look, rituals use the g object.
const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');

export class Input {
  constructor(el) {
    this.el = el; this.mode = 'ui'; this.keys = new Set(); this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.on = {}; this.touch = matchMedia('(pointer: coarse)').matches; this.locked = false; this.canLock = !!el.requestPointerLock; this.ptr = new Map();
    // g: cursor x,y in -1..1 (y up), dx,dy this frame in half-screens, down / pressed / released, side = which half was pressed
    this.g = { x: 0, y: 0, dx: 0, dy: 0, down: false, pressed: false, released: false, side: 0, speed: 0, taps: [] }; this.acc = { x: 0, y: 0, press: 0, rel: 0, side: 0, taps: [] }; this.stick = null;
    const o = { passive: false };
    el.addEventListener('pointerdown', (e) => this.pdown(e), o); addEventListener('pointermove', (e) => this.pmove(e), o); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => this.pup(e), o);
    el.addEventListener('contextmenu', (e) => e.preventDefault()); el.addEventListener('touchstart', (e) => e.preventDefault(), o);
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; const own = this.ownUnlock; this.ownUnlock = false; if (was && !this.locked && !own && this.mode === 'walk') this.fire('unlock'); }); document.addEventListener('pointerlockerror', () => { this.canLock = false; });
    addEventListener('keydown', (e) => this.key(e, true)); addEventListener('keyup', (e) => this.key(e, false)); addEventListener('blur', () => { this.keys.clear(); this.ptr.clear(); this.stick = null; if (this.g.down) this.acc.rel++; });
  }
  fire(n, ...a) { this.on[n]?.(...a); }
  setMode(m) { this.mode = m; this.look.x = this.look.y = 0; this.stick = null; this.g.x = this.g.y = 0; this.acc = { x: 0, y: 0, press: 0, rel: 0, side: 0, taps: [] }; this.g.down = false; if (m === 'ui') this.unlock(); this.el.classList.toggle('walk', m === 'walk'); this.el.classList.toggle('ritual', m === 'ritual'); }
  lock() { if (this.touch || !this.canLock || this.locked) return; try { const p = this.el.requestPointerLock({ unadjustedMovement: false }); p?.catch?.(() => { this.lockFails = (this.lockFails || 0) + 1; if (this.lockFails > 1) this.canLock = false; }); } catch { this.canLock = false; } }
  unlock() { if (document.pointerLockElement) { this.ownUnlock = true; document.exitPointerLock(); } }
  key(e, d) {
    if (typing(e)) return; const c = e.code;
    if (d && !e.repeat) { if (c === 'Escape' || c === 'KeyQ') this.fire('leave'); if (this.mode === 'walk') { if (c === 'KeyE' || c === 'Enter') this.fire('interact'); if (c === 'KeyB' || c === 'Space') this.fire('bai'); } if (c === 'KeyM') this.fire('mute'); if (c === 'KeyH') this.fire('hud'); }
    if (this.mode !== 'ui' && /^(Arrow|Space|Tab)/.test(c)) e.preventDefault(); if (this.mode === 'ui') { this.keys.clear(); return; }
    if (d === this.keys.has(c)) return; d ? this.keys.add(c) : this.keys.delete(c);
    if (this.mode === 'ritual') { if (c === 'Space' || c === 'Enter' || c === 'KeyE') d ? this.press(0) : this.acc.rel++; if (d && (c === 'KeyF' || c === 'KeyD' || c === 'ArrowLeft')) this.acc.taps.push(-1); if (d && (c === 'KeyJ' || c === 'KeyK' || c === 'ArrowRight')) this.acc.taps.push(1); }
  }
  press(side) { this.acc.press++; this.acc.side = side; }
  pdown(e) {
    e.preventDefault(); const t = e.pointerType !== 'mouse', nx = (e.clientX / innerWidth) * 2 - 1, ny = 1 - (e.clientY / innerHeight) * 2; if (t) this.touch = true; try { this.el.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
    const p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t, at: performance.now(), role: 'look' }; this.ptr.set(e.pointerId, p);
    if (this.mode === 'walk') { if (t && nx < -0.1 && ny < 0.5 && !this.stick) { p.role = 'stick'; this.stick = p; } if (!t) { if (!this.locked && this.canLock) this.lock(); else if (this.locked && e.button === 0) this.fire('interact'); } }
    if (this.mode === 'ritual') { if (t || !this.locked) { this.g.x = nx; this.g.y = ny; } const side = this.locked || !t ? (e.button === 2 ? 1 : -1) : nx < 0 ? -1 : 1; this.press(side); this.acc.taps.push(side); }
  }
  pmove(e) {
    const p = this.ptr.get(e.pointerId), t = e.pointerType !== 'mouse'; let dx, dy; if (this.locked && !t) { dx = e.movementX; dy = e.movementY; if (Math.abs(dx) + Math.abs(dy) > 700) return; } else { dx = p ? e.clientX - p.x : this.last ? e.clientX - this.last.x : 0; dy = p ? e.clientY - p.y : this.last ? e.clientY - this.last.y : 0; }
    if (!t) this.last = { x: e.clientX, y: e.clientY }; if (p) { p.x = e.clientX; p.y = e.clientY; }
    if (this.mode === 'walk') { if (p?.role === 'stick') return; if (this.locked || p) { const k = t ? 0.0052 : 0.0022; this.look.x += dx * k; this.look.y += dy * k; } }
    else if (this.mode === 'ritual') { if (t && !p) return; const k = 2 / innerHeight; this.acc.x += dx * k; this.acc.y -= dy * k; if (!this.locked || t) { this.g.x = (e.clientX / innerWidth) * 2 - 1; this.g.y = 1 - (e.clientY / innerHeight) * 2; } }
  }
  pup(e) { const p = this.ptr.get(e.pointerId); this.ptr.delete(e.pointerId); if (p && p === this.stick) this.stick = null; if (this.mode === 'ritual' && p) this.acc.rel++; if (this.mode === 'walk' && p?.t && p.role === 'look' && performance.now() - p.at < 220 && Math.hypot(p.x - p.x0, p.y - p.y0) < 12) this.fire('tap'); }
  update(dt) {
    const k = this.keys, h = (a, b) => (k.has(a) || k.has(b) ? 1 : 0), ax = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'), ay = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown');
    if (this.mode === 'walk') { let x = h('KeyD') - h('KeyA'), y = ay; this.look.x += (h('ArrowRight') - h('ArrowLeft')) * dt * 1.9; if (this.stick) { const R = 52; x = (this.stick.x - this.stick.x0) / R; y = -(this.stick.y - this.stick.y0) / R; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.move.x = x; this.move.y = y; this.run = h('ShiftLeft', 'ShiftRight') || (this.stick && l > 1.5); }
    const g = this.g, a = this.acc; g.dx = a.x + ax * dt * 1.9; g.dy = a.y + ay * dt * 1.9; if (this.mode === 'ritual' && (this.locked || ax || ay)) { const asp = innerWidth / innerHeight; g.x = Math.max(-1, Math.min(1, g.x + ((this.locked ? a.x : 0) + ax * dt * 1.5) / asp)); g.y = Math.max(-1, Math.min(1, g.y + (this.locked ? a.y : 0) + ay * dt * 1.5)); }
    g.pressed = a.press > 0; g.released = a.rel > 0; if (g.pressed) { g.down = true; g.side = a.side; } if (g.released && !(g.pressed && a.press > a.rel)) g.down = false; g.taps = a.taps; const sp = Math.hypot(g.dx, g.dy) / Math.max(dt, 0.004); g.speed += (sp - g.speed) * Math.min(1, dt * 12); this.acc = { x: 0, y: 0, press: 0, rel: 0, side: g.side, taps: [] };
  }
}
