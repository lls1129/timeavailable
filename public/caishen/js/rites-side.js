// Seven optional rites that raise your luck, the finale, and bowing at whatever you happen to look at.
import * as THREE from '../vendor/three.module.min.js';
import { clamp } from './player.js';
import { rnd } from './fx.js';
import { bunch, paperTag } from './stage.js';
import { tex } from './materials.js';
import { HAZARDS } from './content.js';
const V3 = THREE.Vector3, v3 = (x, y, z) => new V3(x, y, z), pick = (a) => a[(Math.random() * a.length) | 0];

export const SIDE = [
  {
    id: 'bell', zh: '敲钟', en: 'Ring the great bell', at: [-6.85, 5.5], mark: [-8.6, 1.85, 4.4], eye: [-6.75, 1.86, 5.72], look: [-8.75, 1.52, 4.35], fov: 62,
    *run(G) {
      const { hands: H, audio, ui, fx, stage: S, player: P } = G; let score = 0; const say = [['钟声一响，黄金万两', 'One toll: gold by the ton'], ['钟声二响，事业兴旺', 'Two tolls: work that thrives'], ['钟声三响，福气满堂', 'Three tolls: a house full of luck']];
      const hold = (r = 22) => { const x = S.log.position.x + 0.42, y = S.log.position.y - 1.32; H.palm('R', v3(x + 0.12, y + 0.075, 4.45), [-0.55, -0.28, -0.8], [0.0, 0.94, -0.3], 'claw', r); H.palm('L', v3(x - 0.22, y + 0.06, 4.5), [-0.35, -0.2, -0.9], [-0.15, 0.95, -0.2], 'claw', r); };
      try {
        for (let i = 0; i < 3; i++) {
          let k = 0, dir = 1, on = false, go = false; const lo = 0.7 + i * 0.03, hi = 0.93 - i * 0.02; ui.say('按住往后拉，力道进绿格就松手', 'Hold to pull the log back. Let go while the bar is in the green', 99);
          while (!go) { yield; const g = G.g; if (g.down) { on = true; k += dir * G.dt * (0.62 + i * 0.14); if (k > 1) { k = 1; dir = -1; } if (k < 0) { k = 0; dir = 1; } } else if (on) go = true; S.logA = 0.62 * k + Math.sin(G.t * 1.5) * 0.008; P.o.z = 0.12 * k; hold(); ui.meter(k, { lo, hi, t: '力道 Power' }); }
          const good = k >= lo && k <= hi, pw = good ? 1 : k > hi ? 0.72 : clamp(k / lo, 0.15, 0.85) * 0.8; let v = 0; audio.whoosh(0.8, 0.3); while (S.logA > -0.125) { yield; v -= G.dt * (3.2 + 4 * k); S.logA += v * G.dt; P.o.z *= Math.exp(-G.dt * 8); hold(40); }
          audio.bell(0.45 + 0.65 * pw); S.bellSwing = 0.4 + pw; P.shake(0.25 + 0.5 * pw); const c = v3(-9.05, 1.66, 4.4); fx.ring(c, v3(1, 0, 0), { r: 3 + 6 * pw, k: 1.4 + pw }); fx.ring(c, v3(1, 0, 0), { r: 2 + 3 * pw, life: 1.8 }); fx.burst(c, 16 + 40 * pw, 2.2, { size: 0.009, c: [4, 2.2, 0.7], life: 0.9 }); G.world.flashAt(c, 0xffb060, 14 * pw); score += pw / 3; ui.pips(i + 1, 3); ui.pop(good ? '当——' : k > hi ? '用力过猛' : '轻了', good ? 'PERFECT TOLL' : k > hi ? 'TOO HARD' : 'TOO SOFT', good ? '' : 'miss'); ui.say(...say[i], 3); ui.meter(null);
          let back = v * -0.35; for (let t = 0; t < 1.5; t += G.dt) { yield; back -= S.logA * 9 * G.dt; back *= Math.exp(-G.dt * 1.6); S.logA += back * G.dt; hold(); }
        }
        return score;
      } finally { S.logA = 0; }
    },
  },
  {
    id: 'drum', zh: '击鼓', en: 'Beat the drum', at: [7.45, 4.4], mark: [8.9, 1.9, 4.4], eye: [7.86, 1.78, 4.4], look: [9.7, 1.42, 4.4], fov: 60,
    *run(G) {
      const { hands: H, audio, ui, fx, stage: S, player: P } = G, D = 0.29, chart = 'L.L.LRL.R.R.RLR.L.LRL.LRB...B...LRLRL.R.LRL.LRL.LLRRLLRRB.B.B...', notes = []; [...chart].forEach((c, i) => { if (c !== '.') notes.push({ t: 2.1 + i * D, k: c === 'L' ? -1 : c === 'R' ? 1 : 0, done: false, i }); }); const end = 2.1 + chart.length * D + 0.4, kick = { R: 0, L: 0 };
      const st = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0x6e3f1c, roughness: 0.45, envMap: G.world.probes.out.texture })); const g = new THREE.Group(); m.position.y = 0.12; g.add(m); g.rotation.z = Math.PI / 2; return g; }; H.hold('R', st()); H.hold('L', st()); let score = 0, combo = 0, best = 0, t = 0, step = -1, hl = 0, hr = 0;
      ui.say(G.input.touch ? '点屏幕左右两边，跟着鼓点敲' : '← / F / 左键 敲左，→ / J / 右键 敲右', G.input.touch ? 'Tap the left and right half of the screen on the beat' : 'Left arrow, F or left click: left. Right arrow, J or right click: right', 6); audio.music && G.duck(true);
      try {
        while (t < end) {
          yield; t += G.dt; const s = Math.floor((t - 2.1 + 4 * D) / D); if (s !== step && s >= 0 && s < chart.length + 4) { step = s; if (s < 4) { if (s % 1 === 0) audio.rim(0.8); } else { if (s % 2 === 0) audio.rim(0.35); if (s % 8 === 4) audio.tone(74, 0.3, 0.3, { to: 50 }); } }
          for (const side of G.g.taps) {
            const h = side < 0 ? 'L' : 'R'; kick[h] = 1; side < 0 ? (hl = 1) : (hr = 1); S.drumHit = 1; audio.drum(0.9); P.shake(0.16); fx.burst(v3(9.16, 1.55 + rnd(-0.1, 0.1), 4.4 + side * 0.2), 5, 0.9, { size: 0.007, c: [3, 1.6, 0.6], life: 0.5 }); let b = null; for (const n of notes) if (!n.done && Math.abs(n.t - t) < 0.19 && (n.k === 0 || n.k === side) && (!b || Math.abs(n.t - t) < Math.abs(b.t - t))) b = n;
            if (b) { b.done = true; const q = Math.abs(b.t - t) < 0.085; score += (q ? 1 : 0.65) / notes.length; combo++; best = Math.max(best, combo); ui.pop(q ? '好！' : '可', q ? `PERFECT ${combo > 4 ? 'x' + combo : ''}` : 'GOOD', q ? '' : 'jade'); if (b.k === 0) { audio.drum(1.2); audio.ding(740, 0.15); G.world.flashAt(v3(8.8, 1.8, 4.4), 0xff7a50, 8); fx.ring(v3(9.14, 1.55, 4.4), v3(-1, 0, 0), { r: 1.6 }); } }
          }
          for (const n of notes) if (!n.done && t - n.t > 0.19) { n.done = true; combo = 0; } hl *= Math.exp(-G.dt * 12); hr *= Math.exp(-G.dt * 12); ui.drumLane(notes, t, hl, hr); for (const h of ['R', 'L']) { kick[h] *= Math.exp(-G.dt * 13); const k = kick[h]; H.grip(h, G.local(h === 'R' ? 0.2 : -0.2, -0.2 - 0.03 * k, -0.42 - 0.2 * k), G.dir(h === 'R' ? -0.18 : 0.18, 0.75 - 1.0 * k, -0.62 - 0.4 * k), G.dir(h === 'R' ? -0.5 : 0.5, -0.1, -0.85), 'wrap', 34); }
        }
        ui.hideLane(); for (let i = 0; i < 3; i++) audio.drum(0.7 + i * 0.2, audio.now + i * 0.13); ui.say(`最高连击 ${best}`, `Best streak ${best}`, 2.4); yield* G.wait(0.8); return clamp(score * 1.06, 0.15, 1);
      } finally { H.hold('R', null); H.hold('L', null); ui.hideLane(); G.duck(false); }
    },
  },
  {
    id: 'coin', zh: '打金钱眼', en: 'Toss coins through the eye', at: [-6.75, 11.2], mark: [-9.2, 2.3, 11.2], eye: [-6.85, 1.72, 11.28], look: [-9.9, 1.95, 11.2], fov: 54,
    *run(G) {
      const { hands: H, audio, ui, fx, stage: S, world } = G, X = -9.9, N = 8, c = v3(X, 2.05, 11.2); let hits = 0, live = 0; const marks = [];
      const dot = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.045, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.2, 1.6), transparent: true, depthTest: false })); dot.rotation.y = Math.PI / 2; dot.renderOrder = 9; world.scene.add(dot);
      try {
        for (let i = 0; i < N; i++) {
          let k = 0, dir = 1, on = false, go = false; const held = world.prop('cash'); held.scale.setScalar(1.5); held.position.set(0, 0.014, -0.05); H.hold('R', held); H.away('L'); if (i === 0) ui.say('瞄准方孔，按住蓄力，进绿格松手', 'Aim at the square hole, hold for power, release in the green', 99); if (i === 4) ui.say('铜钱晃起来了，算好提前量', 'It is swaying now. Lead your shot', 99); let aim = c.clone();
          while (!go) { yield; const h = G.ray(c, v3(1, 0, 0)); S.ringX = i >= 4 ? Math.sin(G.t * 1.5) * 0.34 : 0; if (h) { aim.copy(h); aim.y += Math.sin(G.t * 1.9) * 0.02; aim.z += Math.sin(G.t * 1.37) * 0.02; } dot.position.copy(aim).x = X + 0.1; if (G.g.down) { on = true; k += dir * G.dt * 1.05; if (k > 1) { k = 1; dir = -1; } if (k < 0) { k = 0; dir = 1; } } else if (on) go = true; H.set('R', [0.16, -0.17 - 0.05 * k, -0.42 + 0.12 * k], [-0.25, 0.75 + 0.4 * k, -0.6 + 0.6 * k], [0.3, 0.55, 0.75], 'pinch', 20); ui.meter(on ? k : 0, { lo: 0.56, hi: 0.84, t: '力道 Power' }); }
          H.hold('R', null); H.set('R', [0.12, -0.08, -0.55], [-0.12, 0.1, -1], [0.3, 0.95, 0.1], 'open', 26); audio.whoosh(0.6, 0.2); audio.coin(0.5); const p0 = G.local(0.1, -0.06, -0.5), sp = 6.2 + 2.6 * (k - 0.7), tf = (X - p0.x) / -6.2, v = v3((X - p0.x) / tf, (aim.y - p0.y) / tf + 4.9 * tf, (aim.z - p0.z) / tf).multiplyScalar(sp / 6.2); let done = false; live++; const idx = i;
          fx.coin(p0, v, { s: 1.9, life: 6, floor: 0.36, r: 0.03, w: v3(rnd(-4, 4), rnd(8, 14), rnd(-4, 4)), tick: (b) => {
            if (done) return; if (b.p.x <= X + 0.05) { done = true; live--; const y = b.p.y - 2.05, z = b.p.z - c.z - S.ringX, r = Math.hypot(y, z); if (Math.abs(y) < 0.205 && Math.abs(z) < 0.205) { hits++; marks[idx] = false; S.miniSwing = 1.4; audio.ding(1318, 0.3); audio.tinkle(6, 0.1); audio.good(1); ui.pop('正中钱眼！', 'THROUGH THE EYE'); fx.burst(v3(X + 0.1, 2.05, c.z + S.ringX), 50, 2, { size: 0.011, c: [4, 2.5, 0.8], life: 1, twinkle: true }); fx.ring(v3(X + 0.1, 2.05, c.z + S.ringX), v3(1, 0, 0), { r: 1.6 }); b.v.multiplyScalar(0.35); G.earn(88); } else { marks[idx] = true; if (r < 0.76) { b.v.x *= -0.35; b.p.x = X + 0.07; b.v.y *= 0.4; audio.clang(0.8); S.miniSwing = Math.max(S.miniSwing, 0.3); ui.pop('当！', r < 0.34 ? 'SO CLOSE' : 'OFF THE RIM', 'miss'); } else ui.pop('飞过了', 'WIDE', 'miss'); } ui.pips(idx + 1, N, marks); }
          } }); yield* G.wait(0.55);
        }
        ui.meter(null); while (live > 0) { yield; } yield* G.wait(0.7); ui.say(`投中 ${hits} / ${N}`, `${hits} of ${N} through`, 2.5); return clamp(0.3 + (hits / N) * 0.95, 0.3, 1);
      } finally { world.scene.remove(dot); S.ringX = 0; H.hold('R', null); }
    },
  },
  {
    id: 'burn', zh: '折元宝', en: 'Fold and burn paper ingots', at: [7.0, 11.4], mark: [8.6, 1.5, 11.4], eye: [7.2, 1.62, 11.4], look: [9.2, 1.06, 11.4], fov: 60,
    *run(G) {
      const { hands: H, audio, ui, fx, stage: S, world } = G, fire = audio.loop('fire'), sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshStandardMaterial({ map: tex.signs_a, metalness: 0.35, roughness: 0.42, side: THREE.DoubleSide, envMap: world.probes.out.texture })), ing = world.prop('ingot'); let score = 0, slow = 0; { const [a, b, w, h] = world.pack.signs.paper, u = sheet.geometry.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (a + 5 + u.getX(i) * (w - 10)) / 2048, 1 - (b + h - 5 - u.getY(i) * (h - 10)) / 2048); } ing.visible = false; world.scene.add(sheet, ing); const DIR = { L: ['←', -1, 0], R: ['→', 1, 0], U: ['↑', 0, 1], D: ['↓', 0, -1] }, N = 5;
      try {
        fire(0.4);
        for (let i = 0; i < N; i++) {
          const seq = [pick('LR'), pick('UD'), pick('LR'), 'T']; let s = 0, ax = 0, ay = 0, t = 0, bad = 0, fold = 0; sheet.visible = true; ing.visible = false; audio.paper(1);
          while (s < 4) {
            yield; t += G.dt; const g = G.g, need = seq[s], c = G.local(0, -0.045, -0.42); ax = ax * Math.exp(-G.dt * 5) + g.dx; ay = ay * Math.exp(-G.dt * 5) + g.dy; fold += (s - fold) * (1 - Math.exp(-G.dt * 16)); sheet.position.copy(c); sheet.quaternion.copy(G.cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.7, 0, 0.785 * (fold > 0.5 ? 0 : 1)))); sheet.scale.set(1 - 0.24 * Math.min(fold, 2), 1 - 0.32 * Math.min(fold, 2), 1); if (s === 3) { sheet.visible = false; ing.visible = true; ing.position.copy(c); ing.quaternion.copy(G.cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.45, 0, 0))); ing.scale.setScalar(0.075); }
            const w = 0.1 - 0.018 * fold; H.both([w, -0.1 + Math.sin(fold * Math.PI) * 0.01, -0.36], [-0.55, 0.42, -0.72], [0.62, 0.1, 0.62], s === 3 ? 'cup' : 'pinch', 18); ui.say(need === 'T' ? '↑ 往前一送，丢进炉里' : `${DIR[need][0]} 朝箭头方向折`, need === 'T' ? 'Flick up to toss it in' : 'Fold the way the arrow points', 9); ui.meter(s / 4 + 0.02, { t: `第 ${i + 1} 只 / ${N}   Ingot ${i + 1}` });
            if (need === 'T') { if (ay > 0.3 || g.pressed) s++; } else { const d = DIR[need], along = ax * d[1] + ay * d[2], across = Math.abs(ax * d[2]) + Math.abs(ay * d[1]); if (along > 0.26) { s++; ax = ay = 0; audio.paper(1.3); fx.burst(c, 5, 0.4, { size: 0.005, c: [3, 2, 0.6], life: 0.5 }); } else if (along < -0.34 || across > 0.42) { bad++; ax = ay = 0; audio.bad(); ui.pop('折反了', 'WRONG WAY', 'miss'); } }
          }
          audio.whoosh(0.8); H.both([0.14, -0.06, -0.55], [-0.2, 0.25, -0.95], [0.35, 0.8, 0.5], 'open', 24); const a = ing.position.clone(), b = v3(9.0, 0.98, 11.4 + rnd(-0.15, 0.15)); yield* G.tween(0.42, (u) => { ing.position.lerpVectors(a, b, u); ing.position.y += Math.sin(u * Math.PI) * 0.22; ing.rotation.x += G.dt * 9; }); ing.visible = false; S.fire = Math.min(1, 0.35 + (i + 1) * 0.13); fire(0.4 + i * 0.1); audio.ignite(); world.flashAt(v3(8.5, 1.2, 11.4), 0xff7a28, 11); G.player.shake(0.12); for (let q = 0; q < 46; q++) fx.spark(b, v3(rnd(-1.1, 0.4), rnd(0.8, 3.2), rnd(-0.8, 0.8)), { size: rnd(0.006, 0.014), g: -0.3, life: rnd(0.6, 1.9), c: [4.5, 1.5, 0.3], twinkle: true }); const q = clamp(1.15 - bad * 0.22 - Math.max(0, t - 3.2) * 0.12, 0.2, 1); score += q / N; ui.pips(i + 1, N); ui.pop(['一帆风顺', '双喜临门', '三阳开泰', '四季发财', '五福临门'][i], ['SMOOTH SAILING', 'DOUBLE JOY', 'A FRESH START', 'RICH ALL YEAR', 'FIVE BLESSINGS'][i], q > 0.8 ? '' : 'jade'); G.earn(66); yield* G.wait(0.5);
        }
        ui.meter(null); audio.good(3); yield* G.wait(0.6); return score;
      } finally { world.scene.remove(sheet, ing); fire(0); S.fire = 0.4; }
    },
  },
  {
    id: 'crack', zh: '放鞭炮', en: 'Set off firecrackers', at: [5.6, 12.35], mark: [4.55, 1.5, 10.2], eye: [5.6, 1.6, 12.3], look: [4.55, 1.72, 9.9], fov: 64,
    *run(G) {
      const { hands: H, audio, ui, fx, stage: S, world, player: P } = G, B = bunch(world, 1), tip = v3(0, 0, 0), fuse = audio.loop('fuse'), E = S.fuseEnd; S.resetCrackers(); B.heat(1); H.holdSticks('R', B); H.away('L'); let heat = 0, score = 0; const x0 = P.pose();
      try {
        P.stage([4.62, 1.5, 11.05], [4.55, 1.0, 9.9], 0.8, 56); ui.say('用香头点着引线', 'Touch the glowing tip to the fuse', 99); const d = v3(-0.22, 0.05, -1).normalize(), at = v3(4.65, 1.0, 10.5), n = v3(0, 0, 1);
        while (heat < 1) { yield; const h = G.ray(E, n); if (h) { h.z += 0.02; at.lerp(h, 1 - Math.exp(-G.dt * 13)); } H.grip('R', at.clone().addScaledVector(d, -0.29), d, [-0.55, 0.05, -0.83], 'pinch', 20); B.tip(0, tip); G.smokeFrom(B); const near = tip.distanceTo(E) < 0.075; heat = clamp(heat + (near ? 1.5 : -0.5) * G.dt, 0, 1); ui.meter(heat, { t: '点引线 Light the fuse' }); if (near) fx.spark(E, v3(rnd(-0.6, 0.6), rnd(-0.2, 0.9), rnd(-0.6, 0.6)), { size: 0.007, life: 0.35, c: [5, 3, 1] }); }
        ui.meter(null); fuse(1); H.hold('R', null); audio.ignite(); P.stage([5.75, 1.62, 12.75], [4.6, 1.95, 9.9], 0.85, 66); ui.say('着了！快退后！', 'It is lit. Back up!', 2.2); const p = E.clone(); yield* G.tween(1.35, (u) => { p.y = E.y + 0.22 * u; for (let i = 0; i < 3; i++) fx.spark(p, v3(rnd(-1, 1), rnd(-0.4, 1.3), rnd(-1, 1)), { size: 0.009, life: 0.35, c: [5, 3.2, 1.2] }); H.both([0.24, -0.2, -0.4], [-0.3, 0.75, -0.55], [0.6, -0.2, 0.8], 'open', 8); }); fuse(0.35);
        ui.say('大炮仗快响时，按住捂耳朵', 'Hold to cover your ears right as each big one goes off', 99); const N = S.crackerN, dur = 8.4, big = S.big.map((b) => ({ b, t: (1 - b.userData.k) * dur })); let t = 0, left = N, covered = 0, nb = 0; const pos = v3(0, 0, 0);
        while (t < dur + 0.5) {
          yield; t += G.dt; const c = G.g.down; covered += ((c ? 1 : 0) - covered) * (1 - Math.exp(-G.dt * 15)); audio.muffle(covered > 0.6); H.both([0.33 - 0.10 * covered, -0.3 + 0.27 * covered, -0.42 + 0.17 * covered], [-0.12, 0.94, -0.3 + 0.2 * covered], [0.75, -0.1, 0.64], covered > 0.4 ? 'cup' : 'open', 20); const want = Math.max(0, Math.ceil(N * (1 - t / dur)));
          while (left > want) { left--; S.crackers.count = left; pos.copy(S.crackerPos[left]); if (left % 2 === 0) audio.crack(rnd(0.35, 0.85)); fx.burst(pos, 7, 3.4, { size: 0.022, c: [6, 3.2, 1.2], life: 0.22, drag: 4 }); fx.confetti(pos, 7, 2.6); if (left % 3 === 0) fx.puff(pos, { size: 0.1, grow: 0.75, life: 3.4, alpha: 0.13, rise: 0.4, vx: rnd(-0.3, 0.3), vz: rnd(-0.1, 0.5) }); if (rnd() < 0.5) world.flashAt(pos, 0xffc070, rnd(5, 13)); P.shake(0.045); }
          const nx = big[nb]; if (nx) { ui.beat(clamp((nx.t - t) / 1.25, -0.3, 1.01), 0, 0.12); if (t >= nx.t) { nb++; nx.b.visible = false; pos.copy(nx.b.position); const ok = covered > 0.55 && G.held < 1.1; audio.boom(1); audio.sky(0.6); world.flashAt(pos, 0xffe0a0, 46); P.shake(ok ? 0.35 : 0.9); G.post.u.flash.value = ok ? 0.25 : 1; fx.burst(pos, 90, 6, { size: 0.03, c: [6, 3.6, 1.2], life: 0.5, drag: 3 }); fx.confetti(pos, 110, 5.5); fx.ring(pos, v3(0, 0, 1), { r: 4, k: 2 }); score += ok ? 0.27 : covered > 0.55 ? 0.17 : 0.05; ui.pips(nb, 3); ui.pop(ok ? '痛快！' : covered > 0.55 ? '捂太早' : '耳朵嗡嗡的', ok ? 'WHAT A BANG' : covered > 0.55 ? 'COVERED TOO EARLY' : 'MY EARS', ok ? '' : 'miss'); if (!ok && covered < 0.55) audio.tone(3900, 2.2, 0.05, { wet: 0 }); } } else ui.beat(null);
        }
        audio.muffle(false); fuse(0); S.cord.visible = false; ui.beat(null); ui.say('开门红！满地红纸不要扫，扫掉的是财', 'A red carpet of luck. Do not sweep it: that is money', 3.5); H.salute(); audio.good(3); yield* G.wait(1.6); return clamp(score + 0.19, 0.3, 1);
      } finally { audio.muffle(false); fuse(0); H.hold('R', null); if (G.carry && G.bunch) H.holdSticks('R', G.bunch);  }
    },
  },
  {
    id: 'rub', zh: '摸元宝', en: 'Rub the wishing ingot', at: [2.75, -6.4], mark: [2.75, 2.3, -7.2], eye: [2.75, 2.5, -6.52], look: [2.75, 1.76, -7.35], fov: 52,
    *run(G) {
      const { hands: H, audio, ui, fx, stage: S } = G, c = S.wishIngot.position, rub = audio.loop('rub'), zones = [['摸摸左角，左右逢源', 'Rub the left horn', -0.27], ['摸摸右角，右手进财', 'Rub the right horn', 0.27], ['摸摸肚子，盆满钵满', 'Now the belly', 0]], p = v3(0, 0, 0), up = v3(0, 1, 0); let score = 0, t0 = G.t; H.away('L');
      try {
        for (let i = 0; i < 3; i++) {
          const [zh, en, zx] = zones[i]; let k = 0, coin = 0; ui.say(zh, en, 99);
          while (k < 1) { yield; const h = G.hit(S.wishIngot) || G.ray(v3(c.x, c.y + 0.24, c.z), up); if (h) p.lerp(v3(clamp(h.x - c.x, -0.36, 0.36), clamp(h.y - c.y, 0.1, 0.36), clamp(h.z - c.z, -0.12, 0.12)), 1 - Math.exp(-G.dt * 20)); const y = p.y, on = Math.abs(p.x - zx) < 0.13, v = Math.min(4, G.g.speed); if (on && v > 0.25) { k += v * G.dt * 0.24; coin += v * G.dt; if (rnd() < 0.5) fx.spark(v3(c.x + p.x + rnd(-0.05, 0.05), c.y + y + 0.03, c.z + p.z + rnd(-0.04, 0.04)), v3(rnd(-0.3, 0.3), rnd(0.3, 1), rnd(-0.2, 0.3)), { size: 0.007, c: [4, 2.6, 0.9], g: -1, life: 0.8, twinkle: true }); } rub(on ? clamp(v / 2.5, 0, 1) : 0.05); H.palm('R', v3(c.x + p.x, c.y + y + 0.022, c.z + p.z + 0.02), [-0.28, -0.12 - p.x * 0.5, -0.95], [p.x * -0.6, 1, 0.05], 'flat', 26); if (coin > 1.5) { coin = 0; audio.coin(0.8); fx.coin(v3(c.x + p.x, c.y + y + 0.1, c.z), v3(rnd(-0.7, 0.7), rnd(1.4, 2.4), rnd(0.1, 0.7)), { s: 1.5, life: 5 }); } ui.meter(k, { t: ['左 Left', '右 Right', '中 Belly'][i] }); }
          score += 1 / 3; audio.good(i); audio.ding([784, 988, 1175][i], 0.22); ui.pips(i + 1, 3); ui.pop(['左右逢源', '右手进财', '盆满钵满'][i], ['LUCK ON THE LEFT', 'MONEY ON THE RIGHT', 'POCKETS FULL'][i]);
        }
        ui.meter(null); rub(0); G.world.flashAt(v3(c.x, c.y + 0.7, c.z + 0.5), 0xffc060, 9); for (let i = 0; i < 26; i++) fx.coin(v3(c.x + rnd(-0.2, 0.2), c.y + 0.35, c.z), v3(rnd(-1.4, 1.4), rnd(1.6, 3.6), rnd(-0.3, 1.5)), { s: 1.6, life: 7, kind: i % 6 ? 'cash' : 'ingot' }); for (let i = 0; i < 8; i++) setTimeout(() => audio.coin(0.8), i * 90); yield* G.wait(1.2); return clamp(1.12 - (G.t - t0) * 0.009, 0.6, 1) * score;
      } finally { rub(0); }
    },
  },
  {
    id: 'cat', zh: '摸招财猫', en: 'Pet the fortune cat', at: [3.05, 3.85], mark: [3.05, 1.35, 2.9], eye: [3.0, 1.06, 3.4], look: [3.05, 0.69, 2.7], fov: 48,
    *run(G) {
      const { hands: H, audio, ui, fx, stage: S } = G, c = S.v('cat'), purr = audio.loop('purr'), p = v3(0, 0, 0); let k = 0, mad = 0, slaps = 0; H.away('L'); audio.meow(true); ui.say('慢慢地摸，太快它会不高兴', 'Stroke slowly. Too fast and it gets cross', 99);
      try {
        while (k < 1) {
          yield; const h = G.ray(v3(c.x, c.y + 0.35, c.z + 0.1), v3(0, 0, 1)); if (h) p.set(clamp(h.x - c.x, -0.16, 0.16), clamp(h.y - c.y, 0.12, 0.47), 0); const v = G.g.speed, ok = v > 0.18 && v < 2.2; const head = p.y > 0.3; if (ok) { k += G.dt * (head ? 0.16 : 0.12); S.cat.purr = Math.min(1, S.cat.purr + G.dt * 0.8); if (rnd() < 0.05) fx.spark(v3(c.x + rnd(-0.15, 0.15), c.y + 0.5, c.z + 0.12), v3(0, 0.25, 0), { size: 0.02, c: [3, 0.7, 1.3], g: 0.1, life: 1.3 }); } else S.cat.purr = Math.max(0, S.cat.purr - G.dt * 0.35); mad = v > 3.4 ? mad + G.dt * 2 : Math.max(0, mad - G.dt); purr(S.cat.purr * 0.8); S.cat.look = clamp(p.x * 2, -0.3, 0.3); H.palm('R', v3(c.x + p.x + 0.02, c.y + p.y + 0.045, c.z + 0.12 + (head ? 0.03 : 0.07)), [-0.35, head ? 0.1 : -0.25, -0.93], [0.25, 0.95, 0.25], 'cup', 18); ui.meter(k, { t: S.cat.purr > 0.6 ? '呼噜呼噜 Purring' : v > 2.2 ? '轻一点 Gently' : '顺毛摸 Stroke' });
          if (mad > 0.7) { mad = -0.5; slaps++; k = Math.max(0, k - 0.2); S.cat.purr = 0; audio.meow(false); G.player.shake(0.5); ui.pop('喵！！', 'IT SWATTED YOU', 'miss'); H.set('R', [0.3, -0.35, -0.3], [-0.2, 0.6, -0.7], [0.6, 0.5, 0.5], 'open', 30); yield* G.wait(0.7); }
        }
        S.cat.purr = 1; audio.meow(true); ui.meter(null); ui.pop('招财成功', 'LUCKY CAT ACTIVATED'); ui.say('橘猫从屁股底下推出一枚铜钱', 'The cat slides a coin out from under itself', 3); fx.coin(v3(c.x, c.y + 0.1, c.z + 0.2), v3(0, 0.9, 0.7), { s: 2.4, life: 8, floor: 0.0 }); audio.coin(1); yield* G.wait(1.6); return clamp(1 - slaps * 0.2, 0.4, 1);
      } finally { purr(0); S.cat.purr = 0; S.cat.look = 0; }
    },
  },
];

/** 财神显灵: the statue wakes, then half a minute of catching what falls. */
export const FINALE = { last: true,
  id: 'finale', zh: '接财神', en: 'Receive the God of Wealth', at: [0, -5.35], mark: [0, 1.7, -6.0], eye: [0, 2.62, -5.55], look: [0, 3.35, -10.7], fov: 62, core: true,
  *run(G) {
    const { hands: H, audio, ui, fx, stage: S, world, player: P, post } = G, face = world.materials.skin_i, glow = (v) => { if (face) face.userData.u.uGlow.value = v; }; world.setNight(1); H.pray(); audio.setMusic(0, 0.15); ui.say('香火直上，大殿忽然安静下来', 'The smoke rises straight up. The hall goes quiet', 3.2); yield* G.wait(2.4); P.stage([0, 3.0, -7.0], [0, 3.95, -10.6], 2.6, 46); audio.gong(1); P.shake(0.5);
    yield* G.tween(2.6, (u) => { glow(u * 0.85); post.u.gold.value = u * 0.28; if (rnd() < 0.7) fx.spark(v3(rnd(-1.4, 1.4), rnd(2.2, 5), -10.2 + rnd(-0.2, 0.6)), v3(0, rnd(0.1, 0.5), 0.2), { size: 0.012, c: [4, 2.5, 0.8], g: 0.1, life: 1.6, twinkle: true }); }); audio.gliss(true, 0.34); ui.say('财神：诚意收到。伸手，接好！', 'The God of Wealth: "Received. Now hold out your hands!"', 3.2); world.flashAt(v3(0, 4, -9.4), 0xffd080, 30); post.u.flash.value = 0.7; fx.ring(v3(0, 4, -10), v3(0, 0, 1), { r: 7, k: 2, life: 2 }); yield* G.wait(1.9);
    // the catch
    P.stage([0, 2.62, -5.55], [0, 3.05, -10.7], 1.0, 62); audio.setMusic(3, 0.62); const Z = -0.95, items = [], pool = { cash: () => { const g = world.prop('cash', true); g.scale.setScalar(2.6); return g; }, ingot: () => { const g = world.prop('ingot', true); g.scale.setScalar(0.085); return g; }, env: () => paperTag(['福', 'LUCKY'], { bg: '#c4141c', fg: '#ffd267', line: '#ffd267', w: 160, h: 220, size: 96, k: 1.1 }), tax: () => paperTag(pick(HAZARDS), { size: 74, k: 0.75 }) }; let t = 0, next = 0, x = 0, sum = 0, combo = 0, best = 0, got = 0, bad = 0; const T = 26; ui.say('左右移动接元宝，躲开账单', 'Move left and right to catch gold. Dodge the bills', 5); const wide = () => 0.62 * Math.min(1.15, G.cam.aspect * 0.8);
    try {
      while (t < T || items.length) {
        yield; t += G.dt; const W = wide(); x += (G.g.x * W - x) * (1 - Math.exp(-G.dt * 16)); const lift = Math.sin(G.t * 9) * 0.004; H.set('R', [x + 0.05, -0.31 + lift, Z + 0.2], [-0.42, 0.2, -0.88], [0.32, -0.93, 0.15], 'cup', 40, false); H.set('L', [x - 0.05, -0.31 + lift, Z + 0.2], [0.42, 0.2, -0.88], [-0.32, -0.93, 0.15], 'cup', 40, false); next -= G.dt;
        if (next < 0 && t < T) { next = 0.46 - 0.2 * (t / T); const r = Math.random(), k = r < 0.2 ? 'tax' : r < 0.36 ? 'env' : r < 0.6 ? 'ingot' : 'cash', o = pool[k](); if (k === 'env') o.scale.setScalar(0.1); if (k === 'tax') o.scale.setScalar(0.19); G.cam.add(o); items.push({ o, k, x: clamp(x * 0.35 + rnd(-W, W), -W, W), y: 0.78, v: rnd(0.62, 0.8) + 0.42 * (t / T), s: rnd(-3, 3), a: rnd(6) }); }
        for (let i = items.length; i--;) { const q = items[i]; q.y -= q.v * G.dt; q.a += q.s * G.dt; q.o.position.set(q.x + (q.k === 'tax' ? Math.sin(q.y * 7 + q.s) * 0.05 : 0), q.y, Z); q.o.rotation.set(q.k === 'tax' || q.k === 'env' ? 0.15 : 0.5 + q.a * 0.5, q.k === 'cash' ? q.a : 0.3 * Math.sin(q.a), q.k === 'tax' || q.k === 'env' ? 0.25 * Math.sin(q.a) : 0.4); const dx = Math.abs(q.o.position.x - x), near = q.y < -0.17 && q.y > -0.34 && dx < 0.135;
          if (near) { G.cam.remove(q.o); items.splice(i, 1); const wp = G.local(q.x, -0.2, Z); if (q.k === 'tax') { bad++; combo = 0; sum = Math.max(0, sum - 200); audio.bad(); P.shake(0.4); ui.pop('接到账单', 'YOU CAUGHT A BILL', 'miss'); } else { got++; combo++; best = Math.max(best, combo); const m = 1 + Math.min(4, (combo / 6) | 0), val = { cash: 88, ingot: 288, env: 168 }[q.k] * m; sum += val; G.earn(val, true); audio.coin(1, clamp(x, -1, 1)); if (q.k === 'ingot') audio.ding(1046 * 2 ** ((combo % 6) / 12), 0.13); if (combo % 6 === 0) { ui.pop(`连击 ${combo}`, `STREAK x${m}`); audio.good(2); } fx.burst(wp, 12, 0.9, { size: 0.009, c: [4, 2.5, 0.8], life: 0.6, twinkle: true }); } } else if (q.y < -0.75) { G.cam.remove(q.o); items.splice(i, 1); if (q.k !== 'tax') combo = 0; } }
        if (rnd() < 0.35 * fx.scale) fx.coin(v3(rnd(-2.6, 2.6), 5.0, rnd(-9.6, -7)), v3(0, -0.4, 0), { s: rnd() < 0.12 ? 1 : 1.6, kind: rnd() < 0.12 ? 'ingot' : 'cash', life: 6 }); glow(0.7 + 0.2 * Math.sin(G.t * 2)); post.u.gold.value = 0.13; ui.meter(1 - t / T, { t: combo > 5 ? `连击 ${combo} · x${1 + Math.min(4, (combo / 6) | 0)}` : '接住财运 Catch your fortune' });
      }
    } finally { items.forEach((q) => G.cam.remove(q.o)); glow(0.35); post.u.gold.value = 0; ui.meter(null); }
    G.state.caught = got; G.state.bestCatch = best; return clamp(got / 26 - bad * 0.05, 0.35, 1);
  },
};
