/*
 * Plays the whole temple game (public/caishen) in a real browser with a bot, about a minute.
 *   PORT=3000 node server.js &   then   node test/caishen.js
 * BASE=https://… to test a deployment, SHOTS=dir to save a picture of every rite.
 * For each rite: walk up, check the prompt, press E, leave half way (nothing may stick), enter again and finish it.
 * Drawing is switched off between pictures and time is stepped by hand, so software rendering is fast enough.
 */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3000', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } }); page.setDefaultTimeout(20000);
  const problems = []; const check = (ok, what) => { if (!ok) { problems.push(what); console.log('  FAIL', what); } };
  page.on('console', (m) => { if (m.type() === 'error' || /THREE\..*(rror|deprecat)/.test(m.text())) check(false, 'console: ' + m.text().slice(0, 300)); });
  page.on('pageerror', (e) => check(false, 'pageerror: ' + e.message));
  await page.addInitScript(() => { localStorage.setItem('caishen.quality', '"low"'); window.requestAnimationFrame = () => 0; });
  await page.goto(BASE + '/caishen/');
  await page.waitForFunction(() => window.__caishen && !document.getElementById('title').hidden, null, { timeout: 60000, polling: 200 });
  await page.addStyleTag({ content: '*{transition:none!important;animation-duration:.01s!important;animation-delay:0s!important}' });

  await page.evaluate(async () => {
    const m = await import('./js/main.js'), { MAIN } = await import('./js/rites-main.js'), { SIDE, FINALE } = await import('./js/rites-side.js');
    const G = __caishen, V = G.cam.position.constructor, S = G.stage, g = G.g, DT = 1 / 30, a = () => G.input.acc;
    const st = (n = 1) => { const P = G.post; P.render = () => {}; for (let i = 0; i < n; i++) m.step(DT); delete P.render; };
    const aim = (v) => { const s = G.screen(v); g.x = s.x; g.y = s.y; }, press = () => { a().press = 1; }, rel = () => { a().rel = 1; };
    // One little player per rite. t = seconds since the rite began.
    const bots = () => ({
    wash: (t)=>{const w=t*7;a().x+=Math.cos(w)*.09;a().y+=Math.sin(w)*.09;g.x=Math.sin(w)*.3;g.y=-Math.cos(w)*.3},
    light: (()=>{let hot=0;return(t)=>{const m=document.getElementById('mFill').style.width,k=parseFloat(m)/100;const wave=document.getElementById('mTxt').textContent.includes('Wave');if(wave){a().x+=Math.sin(t*14)*.12;return}const f=S.flames.candle[7];if(k<.68&&!hot)aim(f.p.clone().add(new V(0,.035,0)));else{hot=1;g.x=.6;g.y=.5}if(k<.3)hot=0}})(),
    bow: (()=>{return(t)=>{const w=document.querySelector('#modal [data-v]');if(w){w.click();return}const z=parseFloat(document.getElementById('mFill').style.width)/100||0;if(!document.getElementById('meter').hidden&&z<.8)a().y-=.03}})(),
    plant: (()=>{let c=0;return(t)=>{const r=G.world.scene.children.filter(o=>o.geometry?.type==='RingGeometry'&&o.visible&&Math.abs(o.position.y-1.221)<.002)[0];if(!r)return;aim(r.position);if(r.position.k>.72&&++c>8){press();rel();c=0}}})(),
    offer: (()=>{let c=0,h=[];return(t)=>{c++;const off=S.offerings.children;const top=off.length>3?off[off.length-1].position.x:0;const it=G.world.scene.children.filter(o=>/orange|peach|milktea|ingot/.test(o.name)&&Math.abs(o.position.z-S.dishTop.z)<1e-6&&o.position.y>S.dishTop.y+.12).pop();if(it&&c>12&&Math.abs(it.position.x-top)<.02){press();rel();c=0}}})(),
    kowtow: (()=>{let was=false;return(t)=>{const hot=document.getElementById('beat').classList.contains('hot')&&!document.getElementById('beat').hidden,r=+document.getElementById('beatR').getAttribute('r');if(hot&&!was&&r<52){press();rel();was=true}if(!hot)was=false}})(),
    lots: (t)=>{const w=document.querySelector('#modal [data-v]');if(w){w.click();return}if(!document.getElementById('meter').hidden)a().y+=Math.sin(t*20)*.07;else a().y+=.06},
    bell: (()=>{let d=0;return()=>{const m=document.getElementById('meter');const k=parseFloat(document.getElementById('mFill').style.width)/100||0;if(m.hidden){return}if(!d&&k<.05){press();d=1}else if(d&&k>.79){rel();d=0}}})(),
    drum: (()=>{const D=.29;const ch='L.L.LRL.R.R.RLR.L.LRL.LRB...B...LRLRL.R.LRL.LRL.LLRRLLRRB.B.B...';const n=[...ch].map((c,i)=>[2.1+i*D,c]).filter(q=>q[1]!=='.');let i=0;return(t)=>{while(i<n.length&&n[i][0]<=t){a().taps.push(n[i][1]==='R'?1:-1);i++}}})(),
    coin: (()=>{let d=0;return()=>{const m=document.getElementById('meter');if(m.hidden)return;const k=parseFloat(document.getElementById('mFill').style.width)/100||0;aim(new V(-9.9,2.05,11.2+S.ringX));if(!d&&k<.05){press();d=1}else if(d&&k>.67){const f=Math.sin((G.t+.45)*1.5)*.34;if(S.ringX)aim(new V(-9.9,2.05,11.2+f));if(k>.7){rel();d=0}}}})(),
    burn: (()=>{return()=>{const s=document.querySelector('#sub p').textContent[0];if(s==='←')a().x-=.05;if(s==='→')a().x+=.05;if(s==='↑')a().y+=.05;if(s==='↓')a().y-=.05}})(),
    crack: (()=>{let d=0;return()=>{if(document.getElementById('mTxt').textContent.includes('fuse')&&!document.getElementById('meter').hidden)aim(S.fuseEnd);const bt=document.getElementById('beat'),r=+document.getElementById('beatR').getAttribute('r');if(!bt.hidden&&r<66&&!d){press();d=1}if(bt.hidden&&d||(d&&r>90)){rel();d=0}}})(),
    rub: (()=>{return(t)=>{const s=document.getElementById('mTxt').textContent;const x=s.includes('Left')?-.24:s.includes('Right')?.24:0;aim(S.wishIngot.position.clone().add(new V(x+Math.sin(t*9)*.05,.2,0)));a().x+=Math.sin(t*9)*.06}})(),
    cat: (t)=>{aim(S.v('cat').add(new V(Math.sin(t*2)*.06,.36,.1)));a().x+=Math.cos(t*2)*.035},
    finale: (()=>{return()=>{const it=G.cam.children.filter(o=>o!==G.hands.root&&o.position.y>-.3);const pap=o=>o.geometry?.type==='PlaneGeometry';const good=it.filter(o=>!(pap(o)&&o.scale.x>.15)).sort((p,q)=>p.position.y-q.position.y)[0];if(good)g.x=good.position.x/(.62*Math.min(1.15,G.cam.aspect*.8))}})(),
    });
    let BOT = bots();
    const RITES = [...MAIN, ...SIDE, FINALE];
    window.T = {
      st, status: m.status, draw: () => m.step(0.001),
      order: ['bell', 'wash', 'cat', 'light', 'bow', 'coin', 'plant', 'burn', 'offer', 'drum', 'kowtow', 'rub', 'lots', 'crack', 'finale'],
      stand(id) { BOT = bots(); const r = RITES.find((q) => q.id === id), P = G.player; P.p.set(r.at[0], 0, r.at[1]); P.yaw = Math.atan2(r.at[0] - r.mark[0], r.at[1] - r.mark[2]); P.pitch = 0; st(3); },
      visible: () => ['rite', 'meter', 'beat', 'lane', 'pips', 'leave', 'modal'].filter((i) => document.getElementById(i).checkVisibility()),
      run: 0,
      play(until) { while (T.run < until) { const s = m.status(); if (s.mode !== 'rite') return s; if (G.player.staged) { T.run += DT; BOT[s.rite](T.run); } else T.run += 1e-4; st(); } return m.status(); },
    };
  });
  const T = (fn, ...a) => page.evaluate(fn, ...a), status = () => T(() => window.T.status());
  await page.click('#start'); await T(() => window.T.st(120)); check((await status()).mode === 'walk', 'the start button leads into the temple');
  await T(() => window.T.stand('bow')); check((await status()).near !== 'bow', 'bowing with incense is not offered before the incense is lit');

  for (const id of await T(() => window.T.order)) {
    const enter = async () => { await T((i) => { window.T.run = 0; window.T.stand(i); }, id); check((await status()).near === id && await page.isVisible('#prompt'), id + ': prompt shows'); await page.keyboard.press('e'); await T(() => window.T.st(1)); check((await status()).mode === 'rite', id + ': E starts it'); };
    await enter();
    if (id !== 'finale') {
      await T(() => window.T.play(1.6)); await page.keyboard.press('q'); await T(() => window.T.st(45)); const s = await status(), left = await T(() => window.T.visible());
      check(s.mode === 'walk' && s.score[id] === undefined && !left.length, `${id}: leaving half way is clean (${s.mode} ${left})`); await enter();
    }
    await T(() => window.T.play(4)); if (SHOTS) { await T(() => window.T.draw()); await page.screenshot({ path: `${SHOTS}/${id}.png` }); }
    const s = await T(() => window.T.play(60)); check(s.mode === 'cut' && s.score[id] >= 0.5, `${id}: finishes with a fair score (${s.mode} ${s.score[id]})`);
    console.log(id.padEnd(7), 'score', (s.score[id] ?? 0).toFixed(2), ' ¥' + s.cash); if (id !== 'finale') await T(() => window.T.st(90));
  }
  for (let i = 0; i < 8 && !(await page.isVisible('#modal')); i++) await T(() => window.T.st(90));
  if (SHOTS) { await T(() => window.T.draw()); await page.screenshot({ path: `${SHOTS}/end.png` }); }
  check(/¥[\d,]+/.test(await page.innerText('#modal')), 'the result card shows a total'); console.log((await page.innerText('#modal')).split('\n').filter(Boolean).slice(0, 4).join(' | '));
  await page.click('#modal [data-v=again]'); await T(() => window.T.st(120)); const z = await status(); check(z.mode === 'walk' && z.cash === 0 && !Object.keys(z.score).length, 'start over resets everything');
  console.log(problems.length ? `${problems.length} problem(s)` : 'errors: none'); await browser.close(); process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
