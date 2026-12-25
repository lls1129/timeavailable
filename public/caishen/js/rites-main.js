// The seven main rites. Each run() is a generator advanced once per frame; it returns sincerity from 0 to 1.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, ease } from './player.js';
import { rnd } from './fx.js';
import { bunch } from './stage.js';
import { WISHES, LOTS } from './content.js';
const V3 = THREE.Vector3, v3 = (x, y, z) => new V3(x, y, z), pick = (a) => a[(Math.random() * a.length) | 0], WATER = [0.55, 0.62, 0.8];

export const MAIN = [
  {
    id: 'wash', zh: '净手', en: 'Wash your hands', at: [-4.7, 12.85], mark: [-4.7, 1.1, 11.6], eye: [-4.72, 1.56, 12.42], look: [-4.76, 0.86, 11.4], fov: 58,
    *run(G) {
      const { hands: H, stage: S, fx, audio, ui } = G, sp = S.spout, water = audio.loop('water'), c = v3(0, 0, 0); let p = 0, ph = 0, foam = 0, t0 = G.t; water(0.8);
      try {
        ui.say('把手伸到泉水下，画圈搓一搓', 'Hold your hands under the spout and rub in circles', 99);
        while (p < 1) {
          yield; const g = G.g, sp2 = Math.min(5, g.speed); p += sp2 * G.dt * 0.085; ph += sp2 * G.dt * 5; foam += sp2 * G.dt; c.set(sp.x + g.x * 0.05, 0.972 + g.y * 0.02, sp.z + 0.04);
          H.palm('R', v3(c.x + Math.cos(ph) * 0.02, c.y + 0.022, c.z + Math.sin(ph) * 0.028), [-0.62, -0.08, -0.78], [0.1, 0.98, -0.08], 'flat'); H.palm('L', v3(c.x - Math.cos(ph) * 0.02, c.y - 0.018, c.z - Math.sin(ph) * 0.028), [0.62, -0.1, -0.78], [0.1, -0.98, 0.1], 'cup');
          for (let i = 0; i < 2; i++) fx.spark(v3(c.x + rnd(-0.05, 0.05), c.y + 0.035, c.z + rnd(-0.05, 0.05)), v3(rnd(-0.5, 0.5), rnd(0.1, 0.7), rnd(-0.4, 0.5)), { size: 0.0045, c: WATER, g: -7, life: 0.45, floor: 0.8, stretch: 0.02 });
          if (foam > 1.1) { foam = 0; audio.splash(0.8); if (S.stir) S.stir.value = Math.min(1, S.stir.value + 0.4); } ui.meter(p, { t: '洁净 Clean' });
        }
        ui.meter(null); ui.say('往下甩两下，甩干', 'Flick down twice to shake them dry', 99); audio.good(0); let n = 0, acc = 0, kick = 0;
        while (n < 2) { yield; acc = Math.min(0, acc * Math.exp(-G.dt * 3) + G.g.dy); kick *= Math.exp(-G.dt * 7); if (acc < -0.42 || G.g.pressed) { acc = 0.1; n++; kick = 1; audio.whoosh(1.2, 0.2); audio.splash(1); for (let i = 0; i < 34; i++) fx.spark(G.local(rnd(-0.12, 0.12), -0.12, -0.5), v3(rnd(-1.2, 1.2), rnd(-1.4, 0.8), rnd(-1.6, 0)), { size: 0.006, c: WATER, g: -8, life: 0.7, floor: 0.01 }); } H.both([0.1, -0.13 - kick * 0.14, -0.42], [-0.12, 0.35 - kick * 1.1, -0.9], [0.15, 0.95, 0.3], 'relaxed', 20); ui.pips(n, 2); }
        audio.tinkle(8, 0.1); for (let i = 0; i < 26; i++) fx.spark(G.local(rnd(-0.16, 0.16), rnd(-0.2, -0.05), -0.45), v3(rnd(-0.1, 0.1), rnd(0.1, 0.5), 0), { size: 0.01, c: [3, 2.2, 0.9], g: 0.1, life: 1.2, twinkle: true }); ui.pop('洁净', 'SPOTLESS', 'jade'); yield* G.wait(0.8); return clamp(1.15 - (G.t - t0) * 0.012, 0.6, 1);
      } finally { water(0); }
    },
  },
  {
    id: 'light', zh: '点香', en: 'Light the incense', at: [3.12, 8.75], mark: [2.75, 1.5, 7.55], eye: [3.0, 1.56, 8.36], look: [2.74, 1.17, 7.5], fov: 54,
    *run(G) {
      const { hands: H, stage: S, fx, audio, ui, world } = G, B = (G.bunch = bunch(world, 3)), n = v3(0, 0, 0), tip = v3(0, 0, 0), flames = [], fire = audio.loop('fire'); let heat = 0, over = 0, out = 0, blow = 0, lit = false; H.holdSticks('R', B); H.away('L');
      const place = (x, d, rate = 16) => H.grip('R', x.clone().addScaledVector(d, -0.29), d, [-0.55, 0.1, -0.83], 'pinch', rate), d = v3(-0.36, 0.16, -0.92).normalize(), P = v3(2.95, 1.3, 7.75);
      try {
        ui.say('把香头伸进烛火里，变红就移开', 'Hold the tips in a flame. Pull away while the bar is in the green', 99);
        while (!lit) {
          yield; G.cam.getWorldDirection(n); let best = null, bd = 9; for (const f of S.flames.candle) { const s = G.screen(f.p.clone().add(v3(0, 0.035, 0))), q = Math.hypot((s.x - G.g.x) * G.cam.aspect, s.y - G.g.y); if (q < bd) { bd = q; best = f; } }
          const hit = G.ray(best.p.clone().add(v3(0, 0.03, 0)), n); if (hit) P.lerp(hit, 1 - Math.exp(-G.dt * 15)); place(P, d); B.tip(1, tip); const near = tip.distanceTo(best.p.clone().add(v3(0, 0.03, 0))) < 0.055; heat = clamp(heat + (near ? 0.36 : heat > 0.6 ? 0 : -0.1) * G.dt, 0, 1.1); fire(near ? 0.7 : 0.15); B.heat(clamp(heat * 1.1, 0, 1)); if (near && rnd() < 0.3) fx.spark(tip, v3(rnd(-0.2, 0.2), rnd(0.1, 0.6), rnd(-0.2, 0.2)), { size: 0.005, life: 0.4 }); if (near && rnd() < 0.2) fx.puff(tip, { size: 0.01, grow: 0.07, life: 1.6, alpha: 0.18 });
          ui.meter(heat / 1.05, { lo: 0.6, hi: 0.86, t: near ? '着火中 Heating' : heat > 0.58 ? '好了，收！ Now!' : '找一朵火苗 Find a flame' }); if (heat > 1.04) { over++; heat = 0.42; audio.ignite(); G.player.shake(0.3); fx.burst(tip, 26, 1.3, { size: 0.02, life: 0.6 }); ui.pop('烧过头了', 'TOO HOT', 'miss'); }
          if (!near && heat > 0.6) { out += G.dt; if (out > 0.12) lit = true; } else out = 0;
        }
        audio.ignite(); ui.meter(null); B.heat(1); B.tips.forEach((_, i) => { const f = fx.flame(B.tip(i), 0.02); flames.push(f); }); if (heat < 0.9) ui.pop('香火正旺', 'WELL LIT'); let wave = 0, dir = 0, x = 0; ui.say('左右挥一挥，把明火挥灭。千万别用嘴吹！', 'Wave it out from side to side. Never blow on it!', 99);
        while (wave < 1) {
          yield; const g = G.g; x = clamp(x + g.dx * 0.32, -0.2, 0.2); x *= Math.exp(-G.dt * 2.5); const s = Math.sign(g.dx); if (Math.abs(g.dx) > 0.012 && s !== dir) { dir = s; wave += 0.1; audio.whoosh(0.7, 0.16); } wave += Math.abs(g.dx) * 0.07; const o = G.local(0.05 + x, -0.06, -0.52); place(o.addScaledVector(d, 0.1), v3(-0.1 - x * 1.6, 0.92, -0.35).normalize(), 22); B.tips.forEach((_, i) => { B.tip(i, flames[i].p); flames[i].on = 1 - wave * 0.8; }); fire(0.4 * (1 - wave)); ui.meter(wave, { t: '挥灭明火 Wave' });
          if (g.pressed && !G.input.touch && blow < 2) { blow++; audio.whoosh(1.4, 0.5); ui.pop('不能吹！', 'NO BLOWING', 'miss'); ui.say('香要用手挥灭，用嘴吹是不敬。财神假装没看见。', 'Blowing is rude. The God of Wealth pretends not to notice.', 4); }
        }
        flames.forEach((f) => fx.removeFlame(f)); flames.length = 0; for (let i = 0; i < 12; i++) fx.puff(B.tip(i % 3), { size: 0.015, grow: 0.12, life: 2.4, alpha: 0.25 }); audio.good(1); ui.meter(null); G.carry = true; yield* G.wait(0.7); return clamp(1 - over * 0.25 - blow * 0.18, 0.3, 1);
      } finally { flames.forEach((f) => fx.removeFlame(f)); fire(0); if (!G.carry) { H.hold('R', null); G.bunch = null; } }
    },
  },
  {
    id: 'bow', zh: '三拜', en: 'Three bows', at: [0, 8.65], mark: [0, 1.75, 7.6], eye: [0, 1.66, 8.55], look: [0, 2.35, -4], fov: 64,
    *run(G) {
      const { hands: H, audio, ui, fx, player: P } = G; H.prayer(-0.02); const w = WISHES[+(yield* G.ask(`<h2>许个愿</h2><p class="en">Make a wish. What kind of luck do you want?</p><div class="wish">${WISHES.map((q, i) => `<button data-v="${i}"><b>${q.zh}</b><span>${q.sub}</span><i>${q.en}</i></button>`).join('')}</div>`))]; G.state.wish = w; let score = 0, d = 0;
      const CAP = [['一拜天地', 'First bow: heaven and earth'], ['二拜财神', 'Second bow: the God of Wealth'], ['三拜' + w.sub, 'Third bow: ' + w.en.split(':')[1].trim()]]; let gate = 0;
      const pose = (rate) => { const e = d; P.o.pitch = -0.8 * e; P.o.y = -0.4 * e; P.o.z = -0.24 * e; H.prayer(0.02 + 0.05 * e, rate); };
      for (let i = 0; i < 3; i++) {
        ui.say(CAP[i][0] + '：向下弯腰，停住', CAP[i][1] + '. Pull down, then hold still', 99); let hold = 0, wob = 0, deep = 0;
        while (hold < 1) {
          yield; const g = G.g, idle = G.input.touch && !g.down && !G.input.keys.size; d = clamp(d - g.dy * 0.72, 0, 1); if (idle) d = Math.max(0, d - G.dt * 1.4); const ok = d > 0.68 && d < 0.94; if (d >= 0.94) deep += G.dt; if (ok) { hold += G.dt / 1.15; wob += Math.abs(g.dy); if (hold > gate) { gate += 0.34; audio.tone(392 * [1, 1.189, 1.498][(gate * 3 - 1) | 0 % 3] || 392, 0.7, 0.07, { wet: 0.6 }); } } else hold = Math.max(0, hold - G.dt * 0.8); pose(16); G.smokeTips(); ui.meter(d, { lo: 0.68, hi: 0.94, t: ok ? '停住 Hold' : d >= 0.94 ? '太低了 Too low' : '向下 Down' }); ui.beat(ok || hold > 0 ? 1 - hold : null, 0, 0.1);
        }
        gate = 0; const s = clamp(1.05 - wob * 1.4 - deep * 0.35, 0.35, 1); score += s / 3; ui.beat(null); ui.meter(null); ui.pips(i + 1, 3); ui.pop(s > 0.85 ? '至诚' : s > 0.6 ? '心诚' : '还行', s > 0.85 ? 'DEVOUT' : s > 0.6 ? 'SINCERE' : 'NOT BAD', s > 0.85 ? '' : 'jade'); audio.fish(1); audio.ding([523, 659, 784][i], 0.26); fx.ring(v3(0, 1.3, 6.4), v3(0, 1, 0), { r: 3.4, k: 1.5 }); for (let k = 0; k < 16; k++) fx.puff(v3(rnd(-0.4, 0.4), 1.5, 6.4 + rnd(-0.3, 0.3)), { size: 0.05, grow: 0.3, life: 3, alpha: 0.14, rise: 0.6 });
        while (d > 0.04) { yield; d = Math.max(0, d - G.dt * 1.5 - Math.max(0, G.g.dy) * 0.5); pose(16); G.smokeTips(); }
      }
      d = 0; pose(9); audio.gliss(true); yield* G.wait(0.9); return score;
    },
  },
  {
    id: 'plant', zh: '插香', en: 'Plant the incense', at: [0, 7.95], mark: [0, 1.75, 6.9], eye: [0, 1.93, 7.36], look: [0, 1.24, 6.45], fov: 52,
    *run(G) {
      const { hands: H, audio, ui, fx, stage: S, world } = G, y = 1.215, rings = [], placed = G.planted, up = v3(0, 1, 0); placed.clear(); G.plantedSmoke.forEach((e) => (e.on = false)); G.plantedSmoke.length = 0; H.hold('R', null); H.away('L'); let score = 0; const pos = v3(0.1, y + 0.25, 6.6);
      for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.017, 0.023, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1.9, 1.4), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set((i - 1) * 0.105, y + 0.006, 6.6); world.scene.add(m); rings.push(m); }
      try {
        for (let i = 0; i < 3; i++) {
          const one = bunch(world, 1), T = rings[i].position; one.heat(1); H.holdSticks('R', one, 0.19); ui.say(['对准小圈，按下插香：第一炷，平安', '第二炷，健康', '第三炷，发财！'][i], ['Line up with the ring and press to plant. One for peace', 'Two for health', 'Three for money!'][i], 99); let done = false, last = pos.clone(), vx = 0;
          while (!done) { yield; const hit = G.ray(T, up), a = 0.02 + i * 0.009, w = 1.5 + i * 0.5; if (hit) { hit.x = clamp(hit.x, -0.32, 0.32) + Math.sin(G.t * w * 1.7) * a; hit.z = clamp(hit.z, 6.35, 6.85) + Math.cos(G.t * w * 1.13) * a; pos.x += (hit.x - pos.x) * (1 - Math.exp(-G.dt * 10)); pos.z += (hit.z - pos.z) * (1 - Math.exp(-G.dt * 10)); } vx = (pos.x - last.x) / Math.max(G.dt, 0.001); last.copy(pos); const k = 1 - clamp(Math.hypot(pos.x - T.x, pos.z - T.z) / 0.1, 0, 1); rings.forEach((r, j) => { r.visible = j >= i; r.material.opacity = j === i ? 0.95 : 0.3; const s = j === i ? 1 + 0.25 * Math.sin(G.t * 7) : 1; r.scale.set(s, s, 1); }); T.k = k; H.grip('R', v3(pos.x, y + 0.24, pos.z), v3(clamp(-vx * 0.25, -0.3, 0.3), 1, 0.02).normalize(), [-0.5, -0.25, -0.83], 'pinch', 22); G.smokeFrom(one); if (G.g.pressed) done = true; }
          const dist = Math.hypot(pos.x - T.x, pos.z - T.z), lean = clamp(-vx * 0.9, -0.5, 0.5), s = clamp(1.15 - dist / 0.075 - Math.abs(lean) * 0.7, 0, 1); score += s / 3; yield* G.tween(0.26, (k) => H.grip('R', v3(pos.x, y + 0.24 - 0.09 * k, pos.z), v3(lean * 0.4, 1, 0).normalize(), [-0.5, -0.25, -0.83], 'pinch', 40)); audio.thud(0.35); audio.noise(0.12, 0.12, { f: 1800 });
          H.hold('R', null); one.position.set(pos.x, y - 0.045, pos.z); one.rotation.set(0, 0, -lean * 0.4); placed.add(one); one.updateMatrixWorld(true); G.plantedSmoke.push(fx.emitter(one.tip(0), 11, { life: 5, grow: 0.15, alpha: 0.2 })); for (let q = 0; q < 14; q++) fx.puff(v3(pos.x, y + 0.01, pos.z), { size: 0.012, grow: 0.06, life: 0.9, alpha: 0.25, rise: 0.12, vx: rnd(-0.1, 0.1), vz: rnd(-0.1, 0.1) }); rings[i].visible = false; ui.pips(i + 1, 3); audio.ding([587, 740, 880][i], 0.2); ui.pop(s > 0.8 ? '笔直' : s > 0.45 ? '稳了' : '歪了点', s > 0.8 ? 'DEAD STRAIGHT' : s > 0.45 ? 'STEADY' : 'A BIT CROOKED', s > 0.8 ? '' : s > 0.45 ? 'jade' : 'miss'); yield* G.tween(0.35, (k) => H.grip('R', v3(pos.x + 0.12 * k, y + 0.2 + 0.1 * k, pos.z + 0.15 * k), up, [-0.5, -0.25, -0.83], 'open', 14));
        }
        G.carry = false; G.bunch = null; H.pray(0.02); audio.gliss(true, 0.18); yield* G.wait(0.9); return score;
      } finally { rings.forEach((r) => { world.scene.remove(r); r.geometry.dispose(); }); if (G.carry && G.bunch) H.holdSticks('R', G.bunch); else H.hold('R', null); }
    },
  },
  {
    id: 'offer', zh: '供桔', en: 'Stack the offerings', at: [0, -7.35], mark: [0, 2.5, -8.0], eye: [0, 2.56, -7.36], look: [0, 2.37, -8.35], fov: 54,
    *run(G) {
      const { hands: H, audio, ui, fx, stage: S, world, player: P } = G, list = [['orange', 1, '大吉大利', 'Tangerine for luck'], ['peach', 1.05, '福寿双全', 'Peach for long life'], ['orange', 1, '再来一个桔', 'Another tangerine'], ['milktea', 1, '财神也爱喝奶茶', 'Even gods love bubble tea'], ['orange', 1, '好事成双还多一个', 'One more for good measure'], ['ingot', 0.085, '元宝压顶', 'A gold ingot to top it off']];
      const base = S.dishTop, off = S.offerings; while (off.children.length > 3) off.remove(off.children[3]); let top = 0.105, tx = 0, fails = 0, perfect = 0, wob = 0; const size = (o) => { const b = new THREE.Box3().setFromObject(o); return { h: b.max.y - b.min.y, lo: b.min.y - o.position.y, r: (b.max.x - b.min.x) / 2 }; };
      ui.say('看准了再按，把供品叠成一座塔', 'Press to drop. Build the offerings into a tower', 99);
      for (let i = 0; i < list.length; i++) {
        const [n, s, zh, en] = list[i], o = world.prop(n, true); o.scale.setScalar(s); if (n === 'ingot') o.rotation.y = 0; world.scene.add(o); const z = size(o), rr = Math.min(z.r, 0.075); let dropped = false, x = 0; const ph = rnd(6), hy = () => base.y + top + 0.2;
        try {
          while (!dropped) { yield; const sp = 1.7 + i * 0.32; x = Math.sin(G.t * sp + ph) * 0.27 + Math.sin(G.t * sp * 2.3) * 0.02 + G.g.x * 0.05; o.position.set(x, hy() - z.lo, base.z); P.o.y = Math.min(0.42, top * 0.62); P.o.pitch = Math.max(0, top - 0.2) * 0.12; const c = v3(x, hy() + z.h * 0.45, base.z + 0.01); H.palm('R', c.clone().add(v3(0.012, z.h * 0.55 + 0.018, 0.02)), [-0.3, -0.42, -0.85], [0.1, 0.9, -0.42], 'claw', 30); H.set('L', [0.2, -0.27, -0.42], [-0.35, 0.35, -0.85], [0.3, -0.9, 0.3], 'cup', 8); wob *= Math.exp(-G.dt * 1.8); S.leanTower(Math.sin(G.t * 8) * wob * 0.05); if (G.g.pressed) dropped = true; }
          H.palm('R', v3(x + 0.05, hy() + z.h + 0.1, base.z + 0.08), [-0.2, 0.1, -0.95], [0.1, 0.95, 0.1], 'open', 16); const y1 = base.y + top - z.lo; let vy = 0; while (o.position.y > y1) { yield; vy -= 7 * G.dt; o.position.y = Math.max(y1, o.position.y + vy * G.dt); }
          const dx = x - tx; if (Math.abs(dx) < rr * 0.85) { const good = Math.abs(dx) < rr * 0.24; if (good) { perfect++; o.position.x = tx + dx * 0.3; } world.scene.remove(o); off.add(o); tx = o.position.x; top += z.h * (n === 'orange' || n === 'peach' ? 0.94 : 0.98); wob = Math.abs(dx) / rr; audio.thud(0.5); audio.ding(660 * 2 ** ([0, 2, 4, 7, 9, 12][i] / 12), 0.17); ui.pips(i + 1, 6); ui.pop(good ? '正中' : '稳住', good ? 'CENTRED' : 'IT HOLDS', good ? '' : 'jade'); ui.say(zh, en, 2.6); fx.burst(v3(tx, base.y + top, base.z), good ? 22 : 8, 0.8, { size: 0.007, c: [3, 1.9, 0.6], life: 0.7, twinkle: true }); }
          else { fails++; audio.bad(); ui.pop('滚下去了', 'IT ROLLED OFF', 'miss'); const sd = Math.sign(dx); let vx = sd * 0.75, v = 0.5, tt = 0; const lim = Math.abs(dx) < 0.3 ? 1.985 : 1; while (tt < 0.85) { yield; tt += G.dt; v -= 7 * G.dt; o.position.x += vx * G.dt; o.position.y += v * G.dt; o.rotation.z -= vx * G.dt * 9; if (o.position.y < lim - z.lo && v < 0) { o.position.y = lim - z.lo; v *= -0.35; audio.thud(0.3); } } world.scene.remove(o); i--; if (fails === 2) ui.say('不急，等它晃到正中间', 'No rush. Wait until it swings over the middle', 4); }
        } finally { if (o.parent === world.scene) world.scene.remove(o); }
      }
      S.leanTower(0); audio.good(3); fx.ring(v3(0, base.y + top * 0.6, base.z), v3(0, 0, 1), { r: 1.4 }); fx.burst(v3(tx, base.y + top, base.z), 60, 1.4, { size: 0.01, c: [4, 2.4, 0.7], life: 1.2, twinkle: true }); H.pray(0); yield* G.wait(1.2); return clamp(0.62 + perfect * 0.09 - fails * 0.13, 0.25, 1);
    },
  },
  {
    id: 'kowtow', zh: '跪拜', en: 'Kowtow to the beat', at: [0, -5.35], mark: [0, 1.6, -6.15], eye: [0, 2.02, -5.72], look: [0, 2.95, -10.6], fov: 66,
    *run(G) {
      const { hands: H, audio, ui, fx, stage: S, player: P } = G; let score = 0, n = 0, down = 0, goal = 0, acc = 0; H.pray(); yield* G.wait(0.4); const marks = [];
      const move = () => { down += (goal - down) * (1 - Math.exp(-G.dt * (goal ? 17 : 6.5))); P.o.pitch = -1.22 * down; P.o.y = -0.66 * down; P.o.z = -0.42 * down; if (down > 0.35) H.both([0.2, -0.16 - 0.05 * down, -0.42], [-0.12, 0.72, -0.6], [0.05, 0.55, 0.83], 'flat', 20); else H.pray(0, 12); };
      for (let set = 0; set < 3; set++) {
        const T = [0.64, 0.56, 0.48][set]; ui.say(['一叩首：听木鱼，响钟时拜下去', '再叩首，快一点', '三叩首，再快一点！'][set], ['Listen: three knocks, then bow on the bell (press or pull down)', 'Again, a little faster', 'And faster still!'][set], 99); let t = -T * 0.5, beat = -1; const len = T * 4;
        for (let k = 0; k < 3; k++) {
          let hit = null, thud = false, up = false; t -= k ? len : 0; beat = -1;
          while (t < len) {
            yield; t += G.dt; const b = Math.floor(t / T); if (b !== beat && b >= 0) { beat = b; if (b < 3) { audio.fish(0.95, undefined, 415 - b * 18); S.mallet.userData.k = 1; } else audio.ding(587 + set * 80, 0.3); }
            S.knock(G.dt); const e = t - 3 * T; ui.beat(e > -2.2 * T && hit === null ? clamp(-e / (2 * T), -0.3, 1.01) : null, 0, 0.12); acc = Math.min(0, acc * Math.exp(-G.dt * 5) + G.g.dy); const go = G.g.pressed || acc < -0.3;
            if (go && hit === null && e > -0.9 * T) { acc = 0.15; hit = Math.abs(e); goal = 1; up = false; const s = hit < 0.12 ? 1 : hit < 0.24 ? 0.7 : 0.3; score += s / 9; marks[n] = s < 0.5; n++; ui.pips(n, 9, marks); ui.pop(s === 1 ? '正合拍' : s > 0.5 ? '不错' : e < 0 ? '太急' : '太慢', s === 1 ? 'PERFECT' : s > 0.5 ? 'GOOD' : e < 0 ? 'EARLY' : 'LATE', s === 1 ? '' : s > 0.5 ? 'jade' : 'miss'); H.hitK = s; }
            else if (go) acc = 0; if (goal && down > 0.93 && !thud) { thud = true; audio.thud(1); P.shake(0.25); if (H.hitK === 1) { audio.coin(1); audio.coin(0.8); for (let q = 0; q < 6; q++) fx.coin(v3(rnd(-0.5, 0.5), 1.05, -6.75 + rnd(-0.2, 0.2)), v3(rnd(-0.6, 0.6), rnd(1.6, 2.8), rnd(-0.5, 0.1)), { s: 1.5, floor: 1, life: 5 }); } fx.burst(v3(0, 1.03, -6.6), 14, 0.7, { up: 0.6, size: 0.012, c: [0.6, 0.45, 0.3], life: 0.7 }); }
            if (goal && t > 3 * T + 0.34 && down > 0.9) goal = 0; move();
          }
          if (hit === null) { marks[n] = true; n++; ui.pips(n, 9, marks); ui.pop('错过', 'MISSED', 'miss'); } goal = 0;
        }
        for (let q = 0; q < 0.5; q += G.dt) { yield; move(); S.knock(G.dt); }
      }
      ui.beat(null); goal = 0; for (let q = 0; q < 0.6; q += G.dt) { yield; move(); } audio.gliss(true); return score;
    },
  },
  {
    id: 'lots', zh: '求签掷杯', en: 'Draw your fortune', at: [-2.75, -6.35], mark: [-2.75, 2.35, -7.2], eye: [-2.75, 2.58, -6.42], look: [-2.75, 2.06, -7.35], fov: 58,
    *run(G) {
      const { hands: H, audio, ui, fx, stage: S, world, player: P } = G, home = S.v('sticks'), cup = S.cup, reset = () => S.lots.forEach((l) => { l.visible = true; l.position.copy(l.userData.home); l.rotation.copy(l.userData.rot); }); reset(); let e = 0, p = 0, hot = 0, spills = 0, tick = 0, jy = 0; const k = (Math.random() * S.lots.length) | 0, lot = pick(LOTS), stick = S.lots[k];
      const hold = (rate = 26) => { const q = G.local(0, -0.15 + jy, -0.68); cup.position.copy(q).add(v3(0, -0.06, 0)); cup.rotation.set(0.42 + jy * 1.5, 0, Math.sin(G.t * 31) * 0.04 * e); const c = cup.position.clone().add(v3(0, 0.095, 0.03)); H.palm('R', c.clone().add(v3(0.062, 0, 0.012)), [-0.45, 0.35, -0.82], [0.88, 0.12, 0.45], 'claw', rate); H.palm('L', c.clone().add(v3(-0.062, -0.01, 0.012)), [0.45, 0.35, -0.82], [-0.88, 0.12, 0.45], 'claw', rate); };
      try {
        yield* G.tween(0.6, (u) => { hold(12); cup.position.lerp(home, 1 - u); }); ui.say('上下摇签筒，别太猛，让一支签自己跳出来', 'Shake the cup up and down. Gently: let one stick climb out', 99);
        while (p < 1) {
          yield; const v = Math.abs(G.g.dy) / Math.max(G.dt, 0.004); e += (clamp(v / 3.4, 0, 1.15) - e) * (1 - Math.exp(-G.dt * 5)); jy = clamp(jy + G.g.dy * 0.14, -0.06, 0.06) * Math.exp(-G.dt * 9) + (G.input.keys.size ? Math.sin(G.t * 26) * 0.012 * e : 0); hold(); const ok = e > 0.32 && e < 0.86; p += ok ? G.dt * 0.27 : e <= 0.32 ? -G.dt * 0.05 : 0; p = Math.max(0, p); hot = e >= 0.86 ? hot + G.dt : Math.max(0, hot - G.dt); tick -= G.dt * (2 + e * 26); if (tick < 0 && e > 0.12) { tick = 1; audio.clack(0.25 + e * 0.35); } S.lots.forEach((l, i) => { l.position.y = l.userData.home.y + (i === k ? p * 0.15 : 0) + Math.abs(Math.sin(G.t * 23 + i * 1.7)) * 0.016 * e; }); ui.meter(clamp(e, 0, 1), { lo: 0.32, hi: 0.86, t: e >= 0.86 ? '太猛了！ Too wild!' : ok ? '出来了… It is climbing' : '摇一摇 Shake' });
          if (hot > 0.55) { spills++; hot = 0; e = 0; p *= 0.3; audio.bad(); for (let i = 0; i < 9; i++) audio.clack(0.7); P.shake(0.3); ui.pop('撒了一地', 'THEY ALL FELL OUT', 'miss'); ui.say('财神：不急，慢慢来。', 'The God of Wealth: "Easy. Take your time."', 3); S.lots.forEach((l, i) => (l.visible = i % 4 === 0)); yield* G.wait(0.9); reset(); ui.say('再摇一次，轻一点', 'Once more, softer', 99); }
        }
        ui.meter(null); audio.clack(1); audio.ding(880, 0.24); const w0 = stick.getWorldPosition(v3(0, 0, 0)), q0 = stick.getWorldQuaternion(new THREE.Quaternion()), fly = stick.clone(); stick.visible = false; world.scene.add(fly); fly.position.copy(w0); fly.quaternion.copy(q0); ui.say(`第 ${lot.n} 签`, `Stick no. ${lot.n}`, 3); const q1 = G.cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0.2, 0.35)));
        yield* G.tween(0.75, (u) => { e *= 0.9; hold(); const to = G.local(0, 0.02, -0.36); fly.position.lerpVectors(w0, to, u); fly.position.y += Math.sin(u * Math.PI) * 0.12; fly.quaternion.slerpQuaternions(q0, q1, u); }); yield* G.wait(0.9); world.scene.remove(fly);
        yield* G.tween(0.45, (u) => { hold(16); cup.position.lerp(home, u); }); cup.position.copy(home); cup.rotation.set(0, 0, 0); reset();
        // two crescent blocks decide whether the stick counts
        P.stage([-2.5, 2.55, -4.98], [-2.5, 1.0, -6.02], 0.9, 56); let tries = 0, yes = false; const F = [v3(-2.62, 1, -6.0), v3(-2.36, 1, -5.92)];
        while (!yes) {
          tries++; ui.say(tries > 1 ? '再掷一次' : '往上一抛，问问财神准不准', tries > 1 ? 'Throw again' : 'Toss the moon blocks upward to ask if the answer is true', 99); let acc = 0, go = false; const at = (i) => G.local((i ? 0.035 : -0.035), -0.17, -0.42);
          while (!go) { yield; S.blocks.forEach((b, i) => { b.position.copy(at(i)); b.quaternion.copy(G.cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, i ? -1.4 : 1.4, 0))); }); H.both([0.05, -0.235, -0.36], [-0.42, 0.28, -0.86], [0.35, -0.9, 0.25], 'cup', 18); acc = Math.max(0, acc * Math.exp(-G.dt * 4) + G.g.dy); go = G.g.released || acc > 0.35 || (G.g.pressed && G.input.keys.size > 0); }
          const r = Math.random(), out = tries >= 3 || r < 0.55 ? 1 : r < 0.78 ? 2 : 0; audio.whoosh(0.8); H.both([0.14, -0.1, -0.4], [-0.2, 0.75, -0.6], [0.4, -0.5, 0.75], 'open', 16); const B = S.blocks.map((b, i) => { const flat = out === 2 || (out === 1 && i === 0), end = new THREE.Quaternion().setFromEuler(new THREE.Euler(flat ? Math.PI : 0, rnd(6), 0, 'YXZ')); return { b, p0: b.position.clone(), q0: b.quaternion.clone(), end, y: flat ? 0.0433 : 0.002, ax: v3(rnd(-1, 1), 0.2, rnd(-1, 1)).normalize(), sp: rnd(12, 17), done: false }; }); const T1 = 0.82; let t = 0, hits = [0, 0];
          while (t < 1.75) { yield; t += G.dt; B.forEach((o, i) => { const to = F[i], u = clamp(t / T1, 0, 1); if (t < T1) { o.b.position.lerpVectors(o.p0, to, u); o.b.position.y = o.p0.y + (to.y - o.p0.y) * u + 4 * u * (1 - u) * 0.62; o.b.quaternion.setFromAxisAngle(o.ax, t * o.sp).multiply(o.q0); } else { const s = t - T1, h = Math.abs(Math.sin(s * 9 + i)) * Math.exp(-s * 5) * 0.12, k2 = ease(clamp(s / 0.6, 0, 1)); if (hits[i] < Math.floor((s * 9 + i) / Math.PI) + 1 && s < 0.7) { hits[i]++; audio.clack(1 - s); } o.b.position.set(to.x + s * 0.02, to.y + o.y + h, to.z); o.q1 ??= o.b.quaternion.clone(); o.b.quaternion.slerpQuaternions(o.q1, o.end, k2); } }); }
          if (out === 1) { yes = true; audio.good(2); ui.pop('圣杯！', 'YES: ONE UP, ONE DOWN'); fx.burst(F[0].clone().setY(1.1), 40, 1.2, { up: 1, size: 0.01, c: [4, 2.4, 0.7], life: 1, twinkle: true }); fx.ring(v3(-2.5, 1.02, -5.96), v3(0, 1, 0), { r: 1.2 }); } else { audio.bad(); ui.pop(out === 2 ? '笑杯' : '阴杯', out === 2 ? 'HE IS LAUGHING. AGAIN' : 'NOT YET. AGAIN', 'miss'); } yield* G.wait(1.15);
        }
        const w = G.state.wish || WISHES[0]; G.state.lot = lot; audio.gliss(true); yield* G.ask(`<div class="lot"><div class="slip"><small>第 ${lot.n} 签</small><span class="rk">${lot.rank}</span><div class="vs">${lot.v.join('<br>')}</div></div><div class="r"><h2>${lot.name}</h2><p>${lot.en}</p><p class="a">${w.zh}：${w.tip[0]}<br>${w.tip[1]}</p><button class="btn" data-v="ok">收好这支签 <i>Keep it</i></button></div></div>`);
        return clamp(1 - spills * 0.2 - (tries - 1) * 0.08, 0.3, 1);
      } finally { cup.position.copy(home); cup.rotation.set(0, 0, 0); reset(); S.blocks.forEach((b, i) => { b.position.copy(home).add(v3(0.2 + i * 0.02, 0, 0.12 - i * 0.1)); b.rotation.set(0, i ? 2.6 : -0.6, 0); }); }
    },
  },
];
