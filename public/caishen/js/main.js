// Boots the temple, runs the loop, and moves the player between strolling, rites and the finale.
import * as THREE from '../vendor/three.module.min.js';
import { loadPack, fetchBytes } from './pack.js';
import { U, loadTextures } from './materials.js';
import { World } from './world.js';
import { Post } from './post.js';
import { FX, rnd } from './fx.js';
import { Hands } from './hands.js';
import { Stage } from './stage.js';
import { Player, clamp, ease } from './player.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { UI, $, starRow } from './ui.js';
import { MAIN } from './rites-main.js';
import { SIDE, FINALE } from './rites-side.js';
import { GREET, RANKS } from './content.js';

const V3 = THREE.Vector3, BASE = new URL('../assets/', import.meta.url).href, coarse = matchMedia('(pointer: coarse)').matches, calmPref = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k, d) { try { const v = localStorage.getItem('caishen.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('caishen.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const PRESET = {
  high: { shadow: 4096, reflect: 0.5, probe: 128, msaa: 4, shafts: 1, fx: 1, px: Math.min(devicePixelRatio || 1, 1.5) }, medium: { shadow: 2048, reflect: 0.35, probe: 64, msaa: 2, shafts: 1, fx: 0.7, px: Math.min(devicePixelRatio || 1, 1.15) }, low: { shadow: 1024, reflect: 0, probe: 64, msaa: 0, shafts: 0, fx: 0.45, px: Math.min(devicePixelRatio || 1, 0.85) },
};
MAIN.forEach((r) => (r.core = true)); const RITES = [...MAIN, ...SIDE], NIGHT = [0, 0.08, 0.2, 0.36, 0.5, 0.64, 0.8, 0.94], ui = new UI(), audio = new Audio(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), hitP = new V3();
let G, world, post, fx, hands, stage, player, input, cam, renderer, qName = store.get('quality', coarse ? 'medium' : 'high'), q = PRESET[qName] || PRESET.medium, scale = 1, mode = 'load', rite = null, gen = null, titleT = 0, T = 0, bowK = 0, bowT = 0, near = null, cut = null, mapT = 0;

const fresh = () => ({ score: {}, cash: 0, greeted: new Set(), wish: null, lot: null, caught: 0, bestCatch: 0, began: 0, over: false });
const coreN = () => MAIN.filter((r) => G.state.score[r.id] !== undefined).length, starsOf = (s) => (s >= 0.84 ? 3 : s >= 0.55 ? 2 : 1), nextCore = () => MAIN.find((r) => G.state.score[r.id] === undefined) || (G.state.score.finale === undefined ? FINALE : null);
const luck = () => clamp(Math.floor((RITES.reduce((a, r) => a + (G.state.score[r.id] !== undefined ? starsOf(G.state.score[r.id]) / 3 : 0), 0) / 14) * 5 + 0.36), 0, 5);

async function boot() {
  input = new Input($('view')); ui.touch(input.touch); let bytes = 0, total = 15e6; const add = (n) => { bytes += n; ui.load(Math.min(bytes, total), total, Math.min(bytes, total)); };
  try {
    renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance', alpha: false }); renderer.info.autoReset = true;
  } catch { ui.loadFail('This browser could not start WebGL 2. Try a current Chrome, Edge, Firefox or Safari with hardware acceleration on.'); return; }
  try {
    const sizes = JSON.parse(new TextDecoder().decode(await fetchBytes(BASE + 'sizes.json'))); total = Object.values(sizes).reduce((a, b) => a + b, 0);
    const [pack, hand] = await Promise.all([loadPack(BASE, add), fetchBytes(BASE + 'hand.json', add).then((b) => JSON.parse(new TextDecoder().decode(b))), loadTextures(BASE, coarse ? 4 : 8, (n) => add(sizes[n + '.jpg'] || 0)), document.fonts?.load('40px Brush', '拜').catch(() => {}), document.fonts?.load('600 20px Cond').catch(() => {})]);
    cam = new THREE.PerspectiveCamera(68, 1, 0.04, 900); world = new World(renderer, pack, q); world.scene.add(cam); fx = new FX(world, q.fx); hands = new Hands(hand, world, cam); stage = new Stage(world, fx); player = new Player(world, cam); player.calm = calmPref; player.sens = store.get('sens', 1); post = new Post(renderer, q);
  } catch (e) { console.error(e); ui.loadFail('Something did not load. Check the connection and reload the page.'); return; }
  buildG(); wire(); resize(); world.onReflect = (on) => { hands.root.visible = !on; stage.guide.visible = on ? false : stage.guideOn; }; world.captureProbes(); world.captureProbes(); renderer.shadowMap.needsUpdate = true;
  await renderer.compileAsync?.(world.scene, cam).catch(() => {}); mode = 'title'; frame(performance.now()); ui.loaded(); ui.title(true, store.get('best', 0)); $('start').focus({ preventScroll: true });
}

/** What every rite can reach. */
function buildG() {
  const planted = new THREE.Group(); world.scene.add(planted);
  G = window.__caishen = {
    dt: 0.016, t: 0, held: 0, g: input.g, state: fresh(), world, stage, fx, hands, audio, ui, player, input, cam, post, planted, plantedSmoke: [], carry: false, bunch: null, smokeT: 0,
    *wait(s) { for (let t = 0; t < s; t += G.dt) yield; }, *tween(s, fn) { for (let t = 0; t < s; ) { yield; t += G.dt; fn(ease(clamp(t / s, 0, 1))); } },
    ray(p, n) { ndc.set(input.g.x, input.g.y); ray.setFromCamera(ndc, cam); const h = ray.ray.intersectPlane(plane.setFromNormalAndCoplanarPoint(n, p), hitP); return h ? h.clone() : null; },
    hit(o) { ndc.set(input.g.x, input.g.y); ray.setFromCamera(ndc, cam); return ray.intersectObject(o, true)[0]?.point || null; },
    screen: (p) => p.clone().project(cam), local: (x, y, z) => new V3(x, y, z).applyMatrix4(cam.matrixWorld), dir: (x, y, z) => new V3(x, y, z).applyQuaternion(cam.quaternion).normalize(),
    *ask(html) { let v = null; hands.show(false); input.setMode('ui'); ui.card(html, (x) => { v = x; ui.closeCard(); input.setMode('ritual'); input.lock(); audio.coin(0.6); }); while (v === null) yield; hands.show(true); return v; },
    earn(n, quiet) { G.state.cash += n; ui.money(G.state.cash, n); if (!quiet) audio.coin(0.5); }, duck(on) { audio.setMusic(on ? 0 : musicLevel(), on ? 0 : 0.5); },
    smokeFrom(b) { G.smokeT -= G.dt; if (G.smokeT > 0) return; G.smokeT = 0.07; const p = b.tip((Math.random() * b.tips.length) | 0); fx.puff(p, { size: 0.007, grow: 0.13, life: 3, alpha: 0.17, rise: 0.26 }); }, smokeTips() { if (G.bunch) G.smokeFrom(G.bunch); },
  };
}
const musicLevel = () => { const n = coreN(); return n < 2 ? 0 : n < 5 ? 1 : 2; };

function wire() {
  $('start').addEventListener('click', begin); $('leave').addEventListener('click', leave); $('menuB').addEventListener('click', pause); $('prompt').addEventListener('click', interact); $('baiB').addEventListener('click', bai);
  Object.assign(input.on, { interact, bai, tap: () => near && interact(), leave: () => { if (ui.modal === 'pause') resume(); else if (mode === 'rite') leave(); else if (mode === 'walk') pause(); }, unlock: () => { if (mode === 'walk' && !ui.modal) pause(); }, mute: () => { audio.mute(); ui.say(audio.muted ? '已静音' : '声音已打开', audio.muted ? 'Muted' : 'Sound on', 1.5); }, hud: () => ($('ui').style.opacity = $('ui').style.opacity === '0' ? '' : '0') });
  addEventListener('resize', resize); addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !document.body.classList.contains('touch')) ui.touch(true); }, true); $('view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('load').hidden = false; $('load').classList.remove('out'); ui.loadFail('The graphics card dropped the picture. Reload to come back in.'); mode = 'dead'; });
  player.onStep = (s, inside) => audio.step(clamp(s / 3, 0.6, 1.4), inside); fx.onCoin = (c, hit) => { if (Math.random() < 0.5) audio.coin(clamp(hit / 5, 0.1, 0.5), clamp((c.p.x - cam.position.x) / 4, -1, 1)); }; fx.onBang = (p, c) => { audio.sky(0.8); world.flashAt(new V3(0, 16, 16), new THREE.Color(...c), 260); };
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(1); const s = q.px * scale; renderer.setSize(Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s)), false); post.setSize(Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s))); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.fov += 0.5; }
function setQuality(n) { qName = n; q = PRESET[n]; store.set('quality', n); world.q = q; scale = 1; const old = post, u = old.u; post = G.post = new Post(renderer, q); for (const k of ['exposure', 'gold']) post.u[k].value = u[k].value; [old.main, ...old.down, ...old.up, ...old.shaft].forEach((r) => r.dispose()); fx.scale = q.fx; const s = world.sun.shadow; if (s.mapSize.x !== q.shadow) { s.mapSize.set(q.shadow, q.shadow >> 1); s.map?.dispose(); s.map = null; } renderer.shadowMap.needsUpdate = true; resize(); }

function begin() {
  audio.start(); audio.setMusic(0, 0.5); audio.gong(0.5); G.state = fresh(); G.state.began = T; ui.title(false); ui.hud(true); ui.money(0); ui.stars(0); player.p.set(0, 0, 20.5); player.yaw = 0; player.pitch = 0.05; player.y = 0; player.rig = { a: { e: cam.position.clone(), yaw: titlePose.yaw, pitch: titlePose.pitch, fov: cam.fov }, b: { e: new V3(0, 1.65, 20.5), yaw: 0, pitch: 0.05, fov: 68 }, t: 0, dur: 2.6, free: true }; mode = 'walk'; hands.show(true); input.setMode('walk'); input.lock(); goal(); ui.say('今天是个好日子。先去石盆那儿洗洗手。', 'A lucky day. Start at the stone basin and wash your hands.', 6);
}
function goal() { const r = nextCore(), n = coreN(); if (r) ui.goal(n, r.zh, r.en); else ui.goal(7, '随便逛逛', 'Stroll, and try the side rites'); stage.guideOn = !!r; if (r) { stage.guide.position.set(r.at[0], world.groundHeight(r.at[0], r.at[1]), r.at[1]); } audio.setMusic(musicLevel(), 0.5); }
function interact() {
  if (mode !== 'walk' || ui.modal || !near) return; const n = nextCore(); if (near.core && near !== n) return;
  rite = near; mode = 'rite'; gen = null; bowT = 0; bowK = 0; input.setMode('ritual'); if (!input.locked) input.lock(); ui.prompt(null); ui.hud(false); ui.rite(rite); ui.say(''); if (!G.carry) hands.rest(); player.stage(rite.eye, rite.look, 1.15, rite.fov); audio.fish(0.8); stage.guideOn = false; Object.assign(input.g, { x: 0, y: 0 });
}
function endRite() { ui.rite(null); ui.say(''); Object.assign(player.o, { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0, fov: 0 }); post.u.flash.value = 0; gen = null; }
function leave() { if (mode !== 'rite' || !rite) return; if (rite === FINALE && gen) return; const g = gen; gen = null; ui.closeCard(); g?.return(); endRite(); back(); goal(); }
function back() { player.release(rite.at[0], rite.at[1]); rite = null; mode = 'walk'; ui.hud(true); hands.show(true); input.setMode('walk'); if (!input.locked) input.lock(); }
function finish(score) {
  const r = rite, s = clamp(score || 0, 0, 1), n = starsOf(s), prev = G.state.score[r.id], gain = Math.max(0, Math.round((s * (r.core ? 1688 : 988)) / 8) * 8 - (prev !== undefined ? Math.round((prev * 988) / 8) * 8 : 0)); G.state.score[r.id] = Math.max(prev ?? 0, s); endRite(); mode = 'cut'; cut = bannerCut(r, n, gain);
}
function* bannerCut(r, n, gain) {
  ui.banner(r, n, gain); audio.good(n); for (let i = 0; i < n; i++) audio.ding(784 * 2 ** ([0, 4, 7][i] / 12), 0.2); if (gain) G.earn(gain); fx.goldShower(G.local(0, -1.4, -2), 10 + n * 10, 0.9, 2.2); yield* G.wait(2.3); ui.banner(null); world.setNight(Math.max(world.targetNight, r === FINALE ? 1 : NIGHT[coreN()])); if (r === FINALE) { cut = ending(); return; } back(); goal(); ui.stars(luck()); const x = nextCore();
  if (r.core && x === FINALE) ui.say('七礼已成。回到正殿蒲团前，财神在等你。', 'All seven rites are done. Go back to the cushion in the hall. He is waiting.', 7); else if (r.core && x) ui.say(`下一步：${x.zh}`, `Next: ${x.en}`, 4); else ui.say('财运 +1，心情 +10', 'Luck up. Mood up.', 3);
}
/** Out over the gate, fireworks, then the bill for all that luck. */
function* ending() {
  ui.stars(5); player.rig = null; hands.show(false); audio.setMusic(3, 0.6); audio.gliss(true, 0.3); player.goTo(new V3(0, 2.6, 4), 0, 0.12, 0.01, 60); yield; player.goTo(new V3(0.5, 2.5, 22.4), 0.02, 0.2, 7.5, 60); let t = 0, f = 0; const boom = () => { f -= G.dt; if (f < 0) { f = rnd(0.35, 0.95); fx.firework(new V3(rnd(-26, 26), 2, rnd(-55, -30))); audio.whoosh(0.4, 0.8); } }; while (t < 7.6) { yield; t += G.dt; boom(); }
  const S = G.state, all = [...RITES, FINALE], avg = all.reduce((a, r) => a + (S.score[r.id] ?? 0), 0) / 15 + (S.lot ? (S.lot.m - 0.7) * 0.08 : 0), rank = RANKS.find((r) => avg >= r[0]), total = Math.round((S.cash * (S.lot ? 0.9 + S.lot.m * 0.3 : 1)) / 8) * 8, best = store.get('best', 0); if (total > best) store.set('best', total); let pick = null;
  const min = Math.max(1, Math.round((T - S.began) / 60)); input.setMode('ui'); ui.hud(false); ui.card(`<h2>${rank[1]}</h2><p class="en">${rank[2]}</p><div class="tot">¥${total.toLocaleString('en-US')}</div><p>${total > best ? '新纪录 New best' : `最佳 Best ¥${best.toLocaleString('en-US')}`}　·　${S.wish ? S.wish.sub + '　·　' : ''}${min} 分钟 min　·　见面就拜 ${S.greeted.size}/${GREET.length}</p><div class="res">${all.map((r) => `<div><span${S.score[r.id] === undefined ? ' class="no"' : ''}>${r.zh}</span><span class="m">${S.score[r.id] === undefined ? '<span class="no">未拜</span>' : starRow(starsOf(S.score[r.id]))}</span></div>`).join('')}</div><button class="btn" data-v="stay">继续逛庙 <i>Keep exploring</i></button> <button class="btn alt" data-v="again">从头再拜 <i>Start over</i></button>`, (v) => { pick = v; ui.closeCard(); });
  while (!pick) { yield; boom(); } S.over = true; if (pick === 'again') restart(); else { rite = FINALE; player.rig = { a: player.pose(), b: player.pose(), t: 1, dur: 1 }; back(); goal(); }
}
function restart() { for (const r of [...G.planted.children]) G.planted.remove(r); G.plantedSmoke.forEach((e) => (e.on = false)); G.plantedSmoke.length = 0; stage.offerings.children.slice(3).forEach((o) => stage.offerings.remove(o)); stage.resetCrackers(); fx.papers.length = 0; G.carry = false; G.bunch = null; hands.hold('R', null); world.setNight(0, true); world.captureProbes(); renderer.shadowMap.needsUpdate = true; const f = world.materials.skin_i; if (f) f.userData.u.uGlow.value = 0; begin(); }

function pause() {
  if (mode !== 'walk' || ui.modal) return; input.setMode('ui'); ui.card(`<h2>歇会儿</h2><p class="en">Paused</p><div class="set"><label>画质 Quality<select id="sQ"><option value="high">高 High</option><option value="medium">中 Medium</option><option value="low">低 Low</option></select></label><label>视角灵敏度 Look speed<input id="sS" type="range" min="0.3" max="2.2" step="0.1"></label><label>声音 Sound<input id="sA" type="checkbox"></label><label>减少晃动 Less camera shake<input id="sC" type="checkbox"></label></div><button class="btn" data-v="go">继续拜 <i>Resume</i></button>`, resume); ui.modal = 'pause';
  $('sQ').value = qName; $('sQ').onchange = (e) => setQuality(e.target.value); $('sS').value = player.sens; $('sS').oninput = (e) => { player.sens = +e.target.value; store.set('sens', player.sens); }; $('sA').checked = !audio.muted; $('sA').onchange = (e) => audio.mute(!e.target.checked); $('sC').checked = player.calm; $('sC').onchange = (e) => (player.calm = e.target.checked);
}
function resume() { if (!ui.modal) return; ui.closeCard(); input.setMode('walk'); input.lock(); }

/** Bow to whatever is in front of you. */
function bai() {
  if (mode !== 'walk' || bowT > 0 || ui.modal) return; bowT = 1.25; audio.fish(0.7); const f = cam.getWorldDirection(new V3()); let best = null, bd = 0.80; for (const g of GREET) { const d = new V3(...g.at).sub(cam.position), l = d.length(); if (l > g.r) continue; const c = d.normalize().dot(f); if (c > bd) { bd = c; best = g; } }
  if (!best) { ui.say(['拜了个寂寞，但心意到了。', '空气收到了你的祝福。', '礼多人不怪。'][(Math.random() * 3) | 0], 'You bow at nothing in particular. The thought counts.', 2.6); return; }
  const isNew = !G.state.greeted.has(best.id); G.state.greeted.add(best.id); setTimeout(() => { audio.ding(isNew ? 988 : 740, 0.18); ui.say(best.line[0], best.line[1] + (isNew ? `  (${G.state.greeted.size}/${GREET.length})` : ''), 4); if (isNew) G.earn(G.state.greeted.size === GREET.length ? 1888 : 88); if (best.id === 'cat') audio.meow(true); if (best.id === 'bell') { audio.bell(0.16); stage.bellSwing = 0.3; } if (best.id === 'god') fx.goldShower(new V3(0, 1, -6.4), 14, 0.8, 2.4); }, 620);
}

const titlePose = { yaw: 0, pitch: 0 };
function titleCam(dt) { titleT += dt; const a = titleT * 0.05, x = Math.sin(a) * 4.6 - 1.2, z = 22.6 - Math.cos(a * 0.8) * 3.2, y = 1.35 + 0.5 * Math.sin(a * 0.7 + 0.6), d = new V3(1.4 + Math.sin(a * 0.6) * 0.7, 4.1, 2).sub(new V3(x, y, z)).normalize(); titlePose.yaw = Math.atan2(-d.x, -d.z); titlePose.pitch = Math.asin(d.y); cam.position.set(x, y, z); cam.rotation.set(titlePose.pitch, titlePose.yaw, 0, 'YXZ'); const f = cam.aspect < 0.9 ? 76 : 58; if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }

function walkTick(dt) {
  if (!ui.modal) player.walk(dt, input); const bob = Math.sin(player.phase * 1) * 0.008 * Math.min(1, player.speed / 3); bowT = Math.max(0, bowT - dt); const want = bowT > 0.42 ? 1 : 0; bowK += (want - bowK) * (1 - Math.exp(-dt * 7)); player.o.pitch = -0.42 * bowK; player.o.y = -0.14 * bowK;
  if (bowT > 0) { if (G.carry) hands.prayer(0.02); else hands.salute(0.02 - 0.03 * bowK, 13); } else if (G.carry) { hands.set('R', [0.17, -0.27 + bob, -0.44], [-0.5, 0.15, -0.85], [0.86, 0.12, -0.5], 'grip', 9); hands.set('L', [0.27, -0.36 - bob, -0.42], [-0.32, 0.30, -0.9], [0.72, 0.62, 0.1], 'relaxed', 7); G.smokeTips(); } else hands.rest(bob);
  const n = nextCore(); let bd = 1.75; near = null; const h = player.heading(); for (const r of n === FINALE ? [...SIDE, FINALE] : RITES) { const dx = r.at[0] - player.p.x, dz = r.at[1] - player.p.z, mx = r.mark[0] - player.p.x, mz = r.mark[2] - player.p.z, d = Math.hypot(dx, dz), facing = (mx * h.x + mz * h.z) / (Math.hypot(mx, mz) || 1), done = G.state.score[r.id] !== undefined; if (r.core && r !== n) continue; if (facing < 0.1) continue; const s = d - (r === n ? 0.35 : 0) + (done ? 0.3 : 0); if (s < bd) { bd = s; near = r; } }
  ui.prompt(ui.modal ? null : near, near === n); mapT -= dt; if (mapT < 0) { mapT = 0.066; ui.minimap(player.p, player.yaw, RITES.concat(n === FINALE ? [FINALE] : []).map((r) => Object.assign(r, { done: G.state.score[r.id] !== undefined })), n, world.colliders); }
}

const eyeDir = new V3(); let last = 0, slow = 0, count = 0, grace = 0;
function frame(now) {
  if (mode === 'dead') return; requestAnimationFrame(frame); let dt = (now - last) / 1000; last = now; const real = dt; dt = clamp(dt, 0.001, 0.05); step(dt); adapt(real);
}
function step(dt) {
  T += dt; G.dt = dt; G.t = T; if (mode === 'title') titleCam(dt); else input.update(dt); G.held = input.g.down ? G.held + dt : 0;
  if (mode === 'walk') walkTick(dt); else if (mode === 'rite') { if (!gen && player.staged) { gen = rite.run(G); gen.next(); } else if (gen) { const r = gen.next(); if (r.done && gen) finish(r.value); } ui.cursor(mode === 'rite' && !ui.modal && !input.touch, input.g); } else if (mode === 'cut' && cut) { const c = cut; if (c.next().done && cut === c) cut = null; }
  if (mode !== 'title') player.update(dt, T); const inside = cam.position.z < -3.4 && Math.abs(cam.position.x) < 8.2; hands.useProbe(inside); hands.update(dt); cam.updateMatrixWorld(true); world.update(dt, T); stage.guide.visible = stage.guideOn && mode === 'walk'; stage.update(dt, T, cam); fx.update(dt, cam, T); audio.update(world.night, !inside); ui.update(dt, input);
  // eye adaptation: open up facing the shade, stop down facing the sun
  const toSun = clamp((cam.getWorldDirection(eyeDir).dot(world.sunDir) + 0.15) / 0.9, 0, 1), e = inside ? 1.3 : 1.22 + (0.8 - 1.22) * toSun * (1 - world.night); post.u.exposure.value += (e - post.u.exposure.value) * (1 - Math.exp(-dt * 2)); post.u.flash.value *= Math.exp(-dt * 4); post.render(world, cam, T);
}
/** Trade resolution for frame rate, slowly and only when it matters. */
function adapt(dt) { if (dt > 0.5 || document.hidden || grace++ < 40) return; slow += dt; if (++count < 40) return; const avg = slow / count; slow = count = 0; const s = scale; if (avg > 1 / 40 && scale > 0.5) scale = Math.max(0.5, scale * (avg > 1 / 24 ? 0.78 : 0.88)); else if (avg > 1 / 26 && world.q.reflect) world.q = { ...world.q, reflect: 0 }; else if (avg < 1 / 57 && scale < 1) scale = Math.min(1, scale * 1.06); if (Math.abs(s - scale) > 0.01) { resize(); grace = 0; } }
boot();
export { step, begin, interact, U };
/** State snapshot for test/caishen.js. */
export const status = () => ({ mode, rite: rite?.id, near: near?.id, score: G.state.score, cash: G.state.cash, core: coreN() });
