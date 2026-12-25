// DOM overlay: goal, purse, minimap, prompts, ritual gauges, cards.
const $ = (s) => document.getElementById(s), STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>', esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const starRow = (n, of = 3) => Array.from({ length: of }, (_, i) => (i < n ? STAR.replace('<svg', '<svg class="on"') : STAR)).join('');

export class UI {
  constructor() { this.cash = 0; this.shown = 0; $('stars').innerHTML = starRow(0, 5); this.subT = 0; this.map = $('map').getContext('2d'); this.lane = $('lane').getContext('2d'); this.modal = null; }
  touch(v) { document.body.classList.toggle('touch', v); $('how').innerHTML = v ? '<span>左侧拖动行走 Drag left side to walk</span><span>右侧拖动转头 Drag right side to look</span><span>「拜」随时可拜 Bow at anything</span>' : '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 走 Walk</span><span><kbd>Shift</kbd> 跑 Run</span><span><kbd>E</kbd> 行礼 Start a rite</span><span><kbd>B</kbd> 见谁都能拜 Bow at anything</span>'; }
  load(done, total, bytes) { $('loadB').style.width = `${Math.min(100, (done / total) * 100)}%`; $('loadN').textContent = `${(bytes / 1e6).toFixed(1)} / ${(total / 1e6).toFixed(1)} MB`; }
  loadFail(msg) { $('loadT').innerHTML = `庙门没打开 <i>${esc(msg)}</i>`; $('loadN').textContent = ''; }
  loaded() { const l = $('load'); l.classList.add('out'); setTimeout(() => (l.hidden = true), 850); }
  title(v, best) { $('title').hidden = !v; $('vig').classList.toggle('on', v); if (best) $('best').textContent = `最佳 Best  ¥${best.toLocaleString('en-US')}`; }
  hud(v) { $('hud').hidden = !v; }
  goal(n, zh, en) { $('gN').textContent = n; $('gZh').textContent = zh; $('gEn').textContent = en; }
  dist(txt) { if (this._d !== txt) { this._d = txt; $('gEn').dataset.d = txt; } }
  money(v, gain) { this.cash = v; if (gain) { const g = $('gain'); g.textContent = `+${gain.toLocaleString('en-US')}`; g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); } }
  stars(n) { const s = $('stars').children; for (let i = 0; i < 5; i++) { const on = i < n; if (on && !s[i].classList.contains('on')) s[i].classList.add('new'); s[i].classList.toggle('on', on); } }
  prompt(r, next) { const p = $('prompt'); if (!r) { p.hidden = true; this._p = null; return; } if (this._p === r && !p.hidden) return; this._p = r; p.hidden = false; p.classList.toggle('next', !!next); p.querySelector('b').textContent = r.zh; p.querySelector('i').textContent = r.en; }
  say(zh, en = '', sec = 4) { const s = $('sub'); if (!zh) { s.classList.remove('on'); this.subT = 0; return; } s.classList.add('on'); s.firstElementChild.textContent = zh; s.lastElementChild.textContent = en; this.subT = sec; s.classList.toggle('walk', $('rite').hidden); }
  pop(zh, en = '', cls = '') { const b = document.createElement('b'); b.className = cls; b.innerHTML = `${esc(zh)}<i>${esc(en)}</i>`; const box = $('pops'); while (box.children.length > 1) box.firstChild.remove(); box.append(b); setTimeout(() => b.remove(), 980); }
  rite(r) { $('rite').hidden = !r; if (!r) { this.meter(null); this.beat(null); this.pips(0, 0); $('lane').hidden = true; this.cursor(false); return; } $('rZh').textContent = r.zh; $('rEn').textContent = r.en; $('leave').hidden = !!r.last; }
  pips(n, of, bad = []) { const k = `${n}/${of}/${bad.join()}`; if (k === this._k) return; this._k = k; $('pips').innerHTML = Array.from({ length: of }, (_, i) => `<i class="${bad[i] ? 'bad' : i < n ? 'on' : ''}"></i>`).join(''); }
  meter(v, o = {}) { const m = $('meter'); if (v === null) { m.hidden = true; return; } m.hidden = false; $('mFill').style.width = `${Math.max(0, Math.min(1, v)) * 100}%`; const z = $('mZone'); z.hidden = o.lo === undefined; if (o.lo !== undefined) { z.style.left = `${o.lo * 100}%`; z.style.width = `${(o.hi - o.lo) * 100}%`; } if (o.t !== this._mt) $('mTxt').textContent = this._mt = o.t || ''; }
  /** closing ring: k from 1 (far) to 0 (now) */
  beat(k, x = 0, y = 0.08) { const b = $('beat'); if (k === null) { b.hidden = true; return; } b.hidden = false; $('beatR').setAttribute('r', String(46 + Math.max(-0.4, k) * 54)); $('beatR').style.opacity = k > 1 ? 0 : 1; b.classList.toggle('hot', Math.abs(k) < 0.16); b.style.left = `${50 + x * 50}%`; b.style.top = `${50 - y * 50}%`; }
  cursor(v, g) { const c = $('cur'); c.classList.toggle('off', !v); if (v && g) { c.style.transform = `translate(${((g.x + 1) / 2) * innerWidth}px,${((1 - g.y) / 2) * innerHeight}px)`; c.classList.toggle('down', g.down); } }
  drumLane(notes, t, hitL, hitR) {
    const c = $('lane'), x = this.lane; c.hidden = false; const dpr = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); const y = H / 2, X0 = 74, sp = Math.min(330, W * 0.45), R = H * 0.27;
    x.fillStyle = '#170a1cd0'; x.beginPath(); x.roundRect(4, 8, W - 8, H - 16, H * 0.4); x.fill(); x.lineWidth = 4; x.strokeStyle = '#ffcd68'; x.beginPath(); x.arc(X0, y, R + 7, 0, 7); x.stroke(); for (const [h, col, a] of [[hitL, '#ff4d86', Math.PI / 2], [hitR, '#ffcd68', -Math.PI / 2]]) if (h > 0) { x.globalAlpha = h; x.fillStyle = col; x.beginPath(); x.arc(X0, y, R + 5, a, a + Math.PI); x.fill(); x.globalAlpha = 1; }
    for (let i = notes.length; i--;) { const n = notes[i], px = X0 + (n.t - t) * sp; if (n.done || px > W + 40 || px < -30) continue; const r = n.k ? R : R * 1.32; x.fillStyle = n.k === 0 ? '#42dcb6' : n.k < 0 ? '#ff4d86' : '#ffcd68'; x.beginPath(); x.arc(px, y, r, 0, 7); x.fill(); x.fillStyle = '#170a1c'; x.font = `600 ${r * 1.05}px Cond,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n.k === 0 ? '双' : n.k < 0 ? '左' : '右', px, y + 1); }
  }
  hideLane() { $('lane').hidden = true; }
  banner(r, n, gain) { const b = $('banner'); if (!r) { b.hidden = true; return; } b.hidden = false; b.querySelector('h2').textContent = r.zh; b.querySelector('em').textContent = r.en; b.querySelector('.st').innerHTML = starRow(n); b.querySelector('strong').textContent = `+¥${gain.toLocaleString('en-US')}`; }
  card(html, onPick) { const m = $('modal'); m.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; this.modal = true; m.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => onPick(b.dataset.v))); m.scrollTop = 0; m.querySelector('[data-v]')?.focus({ preventScroll: true }); return m; }
  closeCard() { $('modal').hidden = true; $('modal').innerHTML = ''; this.modal = null; }
  update(dt, input) {
    if (this.subT > 0) { this.subT -= dt; if (this.subT <= 0) $('sub').classList.remove('on'); } if (this.shown !== this.cash) { const d = this.cash - this.shown; this.shown = Math.abs(d) < 3 ? this.cash : this.shown + d * Math.min(1, dt * 5); $('cash').textContent = Math.round(this.shown).toLocaleString('en-US'); }
    const s = input.stick, el = $('stick'); el.style.display = s ? 'block' : 'none'; if (s) { el.style.left = `${s.x0}px`; el.style.top = `${s.y0}px`; const dx = s.x - s.x0, dy = s.y - s.y0, l = Math.hypot(dx, dy), k = l > 52 ? 52 / l : 1; el.firstElementChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; }
  }
  /** Round compass map; the world turns, the player stays put. */
  minimap(p, yaw, marks, next, solids) {
    const x = this.map, W = 320, s = 10.5, pt = (a, b) => { const dx = a - p.x, dz = b - p.z, c = Math.cos(yaw), q = Math.sin(yaw); return [W / 2 + (dx * c - dz * q) * s, W / 2 + (dx * q + dz * c) * s]; }; x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(W / 2, W / 2, W / 2, 0, 7); x.clip(); x.fillStyle = '#2b1230f0'; x.fillRect(0, 0, W, W);
    const poly = (r, col) => { x.fillStyle = col; x.beginPath(); [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].forEach((q, i) => { const [a, b] = pt(...q); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.fill(); }; poly([-60, 38, 60, 120], '#1f6f78'); poly([-13, -14, 13, 15], '#5c3150'); poly([-46, 15, 46, 37.4], '#4a2743'); poly([-9.6, -13.8, 9.6, -0.5], '#8c2a33'); poly([-8, -12.6, 8, -4.2], '#b8393c'); poly([-3.5, -0.5, 3.5, 1.5], '#8b6a78'); for (const r of solids) if (r[2] - r[0] < 9 || r[3] - r[1] < 1.2) poly(r, '#e7c39a55');
    for (const m of marks) { let [a, b] = pt(m.at[0], m.at[1]); const dx = a - W / 2, dy = b - W / 2, l = Math.hypot(dx, dy), nx = m === next, lim = W / 2 - 22; if (l > lim) { if (!nx) continue; a = W / 2 + (dx / l) * lim; b = W / 2 + (dy / l) * lim; } x.fillStyle = m.done ? '#42dcb6' : nx ? '#ffcd68' : m.core ? '#ff9440' : '#fff0da'; x.beginPath(); x.arc(a, b, nx ? 15 : 10, 0, 7); x.fill(); if (nx) { x.lineWidth = 5; x.strokeStyle = '#170a1c'; x.stroke(); } }
    x.translate(W / 2, W / 2); x.fillStyle = '#fff'; x.strokeStyle = '#170a1c'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, -17); x.lineTo(12, 13); x.lineTo(0, 6); x.lineTo(-12, 13); x.closePath(); x.stroke(); x.fill(); x.restore();
  }
}
export { $, esc };
