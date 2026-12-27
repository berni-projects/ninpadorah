/* ============================================================
   NINPHADORAH — trailer.js   (G.trailer)
   Tráiler épico. Se graba solo con  index.html#auto,trailer
   (script de lanzamiento: trailer_grabar.ps1; ver LEEME.md → «Tráiler»).
   Chrome codifica el MP4 en vivo (captura de pestaña + audio del juego).
   Motor: tomas con cámara libre (EVA en el espacio, o el cuerpo del
   jugador en mundos/interiores), títulos en DOM y música forzada.
   ============================================================ */
'use strict';
G.trailer = (function () {
  const T = { on: false, cam: null, hold: null, speed: 1, log: [] }, W = G.war, Pl = G.player, F = G.dbg.F, V = THREE.Vector3;
  const $ = id => document.getElementById(id);
  const sleep = ms => new Promise(r => setTimeout(r, ms * T.speed));
  const ease = x => x * x * (3 - 2 * x);
  const say = (...a) => { T.log.push(a.join(' ')); console.log('DBGTR', ...a); };

  // ---------- capa de títulos ----------
  function ui() {
    if ($('trUI')) return $('trUI');
    const st = document.createElement('style');
    st.textContent = `
#trUI{position:fixed;inset:0;z-index:9000;pointer-events:none;font-family:'Segoe UI',Arial,sans-serif;color:#fff}
#trUI .bar{position:absolute;left:0;right:0;height:11.5vh;background:#000}
#trUI .bt{top:0}#trUI .bb{bottom:0}
#trBlack{position:absolute;inset:0;background:#000;opacity:1;transition:opacity .9s}
#trUI .tt{position:absolute;left:0;right:0;text-align:center;opacity:0;transition:opacity .9s,letter-spacing 5s linear;text-shadow:0 0 22px rgba(0,0,0,.95),0 2px 4px #000}
#trUI .t1{top:66%;font-size:min(7vh,5.6vw);font-weight:800;letter-spacing:.3em;text-transform:uppercase}
#trUI .t2{top:calc(66% + 9.5vh);font-size:min(2.6vh,2.1vw);letter-spacing:.42em;text-transform:uppercase;color:#e3d3a2}
#trUI .tt.on{opacity:1;letter-spacing:.4em}
#trUI .t2.on{letter-spacing:.52em}
#trUI .logo{position:absolute;left:0;right:0;top:31%;text-align:center;font-weight:900;font-size:min(15vh,10vw);letter-spacing:.2em;opacity:0;transform:scale(1.14);transition:opacity 1.6s,transform 7s cubic-bezier(.1,.7,.2,1);background:linear-gradient(180deg,#fff 0%,#ffe9b0 45%,#c98c2b 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 28px rgba(255,190,90,.65)) drop-shadow(0 4px 6px #000)}
#trUI .logo.on{opacity:1;transform:scale(1)}
#trUI .sub{position:absolute;left:0;right:0;top:calc(31% + 19vh);text-align:center;font-size:min(2.8vh,2.2vw);letter-spacing:.55em;text-transform:uppercase;color:#f1e3bd;opacity:0;transition:opacity 1.6s;text-shadow:0 2px 6px #000}
#trUI .sub.on{opacity:1}
#trUI .flash{position:absolute;inset:0;background:#fff;opacity:0}
body.trailer #prompt,body.trailer #picker,body.trailer #hud,body.trailer #moneyHud,body.trailer #warHud,body.trailer #warRadar,body.trailer #chiefHud,body.trailer #warShipTag,body.trailer #clanWanted,body.trailer #cartHud,body.trailer #toasts,body.trailer #keys{visibility:hidden !important}
body.notext #trUI .tt,body.notext #trUI .logo,body.notext #trUI .sub,body.notext #cinCap,body.notext #cinSkip,body.notext #dialog,body.notext #topinfo,body.notext #fadeText,body.notext #cosmicBadge,body.notext #cosmicHint,body.notext #styleNote,body.notext #fpsBox,body.notext #warModal{display:none !important}
`;
    document.head.appendChild(st); if (/notext/.test(location.hash)) document.body.classList.add('notext');
    const d = document.createElement('div'); d.id = 'trUI';
    d.innerHTML = '<div id="trBlack"></div><div class="bar bt"></div><div class="bar bb"></div><div class="tt t1"></div><div class="tt t2"></div><div class="logo">NINPHADORAH</div><div class="sub"></div><div class="flash"></div>';
    document.body.appendChild(d); document.body.classList.add('trailer'); return d;
  }
  T.black = (on, ms) => { ui(); const b = $('trBlack'); b.style.transitionDuration = (ms || 900) + 'ms'; b.style.opacity = on ? 1 : 0; return sleep(ms || 900); };
  T.title = (a, b, ms) => { const u = ui(), t1 = u.querySelector('.t1'), t2 = u.querySelector('.t2'); t1.textContent = a || ''; t2.textContent = b || ''; t1.classList.add('on'); if (b) t2.classList.add('on'); setTimeout(() => { t1.classList.remove('on'); t2.classList.remove('on'); }, (ms || 3200) * T.speed); };
  T.flash = ms => { const f = ui().querySelector('.flash'); f.style.transition = 'none'; f.style.opacity = 0.9; requestAnimationFrame(() => { f.style.transition = 'opacity ' + (ms || 500) + 'ms'; f.style.opacity = 0; }); };
  T.logo = sub => { const u = ui(); u.querySelector('.sub').textContent = sub || ''; u.querySelector('.logo').classList.add('on'); setTimeout(() => u.querySelector('.sub').classList.add('on'), 1400 * T.speed); };
  T.music = (scene, vol) => { if (G.score) G.score.forced = scene; if (vol != null && G.audio && G.audio.music) G.audio.music.gain.setTargetAtTime(vol, G.audio.ctx.currentTime, 0.6); };

  // ---------- cámara libre ----------
  // mode 'eva' (espacio) o 'body' (mundos e interiores). Keyframes {p:[x,y,z], l:[x,y,z]} con Catmull-Rom.
  const cr = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  function samp(keys, u, f) {
    const n = keys.length - 1, x = Math.min(0.99999, Math.max(0, u)) * n, i = Math.floor(x), t = x - i, o = [0, 0, 0];
    for (let k = 0; k < 3; k++) o[k] = cr(keys[Math.max(0, i - 1)][f][k], keys[i][f][k], keys[i + 1][f][k], keys[Math.min(n, i + 2)][f][k], t);
    return o;
  }
  T.setCam = function (c, u) {
    const p = samp(c.keys, u, 'p'), l = samp(c.keys, u, 'l'), dx = l[0] - p[0], dy = l[1] - p[1], dz = l[2] - p[2], len = Math.hypot(dx, dy, dz) || 1;
    Pl.yaw = Math.atan2(-dx, -dz); Pl.pitch = Math.asin(dy / len);
    if (c.mode === 'eva') { Pl.spos.set(p[0], p[1], p[2]); Pl.svel.set(0, 0, 0); F.pos.set(p[0], p[1] + 9000, p[2]); }
    else { let py = p[1]; if (c.minH != null && G.world && G.world.groundY) py = Math.max(py, G.world.groundY(p[0], p[2]) + c.minH); Pl.worldPos.set(p[0], py - Pl.eyeH, p[2]); Pl.vy = 0; Pl.vel.set(0, 0, 0); Pl.onGround = true; }
  };
  // ejecuta una cámara durante secs segundos (tiempo real); con hold=true la deja fija al terminar
  T.run = function (c, secs) {
    return new Promise(res => {
      T.cam = c; const t0 = performance.now(), ms = secs * 1000 * T.speed;
      const tick = () => { const u = Math.min(1, (performance.now() - t0) / ms); T.setCam(c, c.ease ? ease(u) : u); if (u >= 1) { T.cam = null; res(); } else requestAnimationFrame(tick); };
      tick();
    });
  };
  T.bodyMode = () => { if (Pl.where !== 'outside' || Pl.eva) { Pl.eva = false; G.runCmds(['ctp=0/0/0/0']); } Pl.suit = true; };
  const rel = (base, a) => ({ p: [base.x + a[0], base.y + a[1], base.z + a[2]], l: [base.x + a[3], base.y + a[4], base.z + a[5]] });
  const cam = (mode, base, list, ez, minH) => ({ mode, ease: ez, minH, keys: list.map(a => rel(base, a)) });
  const ZERO = new V(0, 0, 0);

  // ---------- pasos del mundo ----------
  const cmd = async (...c) => { await G.runCmds(c); };
  async function toEva() {   // paseo espacial con cámara libre
    if (Pl.eva) return; Pl.where = 'inside'; Pl.seated = false; G.busy = false;
    await cmd('eva'); await sleep(300);
  }
  async function leaveShip() { if (G.world && (G.world.kind === 'council' || G.world.kind === 'clan')) { Pl.where = 'outside'; await G.leaveWorldToSpace(); await sleep(400); } }

  // ---------- tomas ----------
  const SHOTS = [];
  const shot = (name, fn) => SHOTS.push({ name, fn });

  // 1. el espacio
  shot('espacio', async () => {
    T.music('space'); await T.black(true, 10); await toEva();
    const p = PLANET_BY_ID.aurelia, R = p.R, d = new V(0.35, 0.14, 1).normalize();
    const a = p.pos.clone().addScaledVector(d, R * 5.6), b = p.pos.clone().addScaledVector(d, R * 2.7).add(new V(R * 0.5, R * 0.1, 0));
    const c = { mode: 'eva', ease: true, keys: [{ p: [a.x, a.y, a.z], l: [p.pos.x + R * 0.3, p.pos.y, p.pos.z] }, { p: [b.x, b.y, b.z], l: [p.pos.x - R * 0.1, p.pos.y, p.pos.z] }] };
    T.setCam(c, 0); await sleep(500); T.black(false, 1600); T.title('Una galaxia', '23 mundos · dos bandos', 4600);
    await T.run(c, 8.5);
  });
  // 2. nave del Consejo (exterior)
  shot('consejo-ext', async () => {
    const C = G.council.POS; T.music('space');
    const c = cam('eva', C, [[-3400, 420, -5200, -700, 60, 0], [-200, 520, -4300, 0, 120, 0], [3600, 300, -2600, 500, 0, 0]], false);
    T.setCam(c, 0); await T.black(false, 700); T.title('El Consejo Intergaláctico', 'La ley es su arma', 3800);
    await T.run(c, 8.5);
  });
  // 3. interior del Consejo
  shot('consejo-int', async () => {
    await T.black(true, 600); T.music('dark');
    Pl.eva = false; Pl.where = 'inside'; G.busy = false; await G.councilInt.enter(); await sleep(300);
    T.bodyMode();
    const c1 = cam('body', ZERO, [[0, 2.1, -14, 0, 3.4, -140], [0, 2.4, -120, 0, 4, -300], [0, 2.7, -230, 0, 4.4, -400]], false);
    T.setCam(c1, 0); await sleep(500); await T.black(false, 800); T.title('Su justicia no perdona', '', 3200);
    await T.run(c1, 4.6);
    const c2 = cam('body', ZERO, [[0, 2.4, -335, 0, 8, -470], [0, 3.0, -375, 0, 8, -470], [0, 4.2, -408, 0, 9, -470]], true);
    T.setCam(c2, 0); T.flash(400); await T.run(c2, 4.4);
  });
  // 4. nave del Clan (exterior)
  shot('clan-ext', async () => {
    await T.black(true, 600); T.music('dark'); T.title('Pero hay quien no obedece', '', 3600); await leaveShip(); await toEva();
    const K = G.clanShip.POS;
    const c = cam('eva', K, [[-3000, 520, -4600, -500, 40, 0], [-700, 360, -3500, 0, 60, 0], [2700, 220, -2400, 300, 0, 0]], false);
    T.setCam(c, 0); await sleep(300); await T.black(false, 700); T.title('El Clan Sertitniev', 'Fuego · acero · venganza', 3800);
    await T.run(c, 8.5);
  });
  // 5. interior del Clan
  shot('clan-int', async () => {
    await T.black(true, 600); T.music('dark');
    Pl.eva = false; Pl.where = 'inside'; G.busy = false; await G.clanInt.enter(); await sleep(300);
    T.bodyMode();
    const c1 = cam('body', ZERO, [[0, 2.8, -4, 0, 3.0, -100], [0, 3.2, -48, 0, 3.4, -140], [0, 3.4, -96, 0, 3.8, -200]], false);
    T.setCam(c1, 0); await sleep(500); await T.black(false, 800);
    await T.run(c1, 4.0);
    const c2 = cam('body', ZERO, [[0, 2.4, -200, 0, 4, -295], [0, 2.9, -235, 0, 5, -295], [0, 3.6, -262, 0, 6, -295]], true);
    T.setCam(c2, 0); T.flash(400); await T.run(c2, 4.0);
  });
  // 6. la guerra (batalla)
  shot('guerra', async () => {
    await T.black(true, 600); T.music('combat');
    Pl.eva = false; Pl.where = 'inside'; G.busy = false; await leaveShip();
    Pl.where = 'inside'; await cmd('planet=zefiria'); await sleep(900); T.grade();
    await cmd('battle=0/-40/0/0', 'sim=140'); await sleep(400);
    const b = G.world.life.battles.values().next().value; if (!b) { say('SIN BATALLA'); return; }
    const gy = b.gy != null ? b.gy : G.world.groundY(b.mid.x, b.mid.z), M = new V(b.mid.x, gy, b.mid.z);
    T.bodyMode(); Pl.weapon.drawn = false;
    const c1 = cam('body', M, [[-90, 70, 130, 0, 5, 0], [-30, 46, 80, 0, 4, 0], [40, 26, 46, 0, 3, 0]], false, 7);
    T.setCam(c1, 0); await sleep(500); await T.black(false, 700); T.title('La guerra ha comenzado', '', 3600);
    await T.run(c1, 6);
    await cmd('bclash=15/5'); T.flash(300);
    const q = Pl.worldPos.clone(), yw = Pl.yaw;
    const fw = new V(-Math.sin(yw), 0, -Math.cos(yw)), sd = new V(Math.cos(yw), 0, -Math.sin(yw));
    const at = f => [q.x + fw.x * f[0] + sd.x * f[1], q.y + f[2], q.z + fw.z * f[0] + sd.z * f[1]];
    const P0 = at([0, 0, 1.7]), P1 = at([2, 3.5, 2.1]), P2 = at([-3, 5, 1.9]), L = at([22, 0, 1.8]);
    const c2 = { mode: 'body', ease: false, keys: [{ p: P0, l: L }, { p: P1, l: L }, { p: P2, l: L }] };
    await T.run(c2, 4.5);
    await T.run(cam('body', M, [[10, 4, 20, 0, 5, 0], [0, 90, 60, 0, 5, 0], [-40, 190, 130, 0, 5, 0]], true, 4), 5);
  });
  // 7. resurrección del hipersoldado
  shot('hipersoldado', async () => {
    await T.black(true, 600); T.music('dark');
    T.bodyMode(); Pl.weapon.drawn = false;
    T.title('Muere', '', 2200); await T.black(false, 600);
    let go = true; const spam = () => { if (go) { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true })); setTimeout(spam, 650 * T.speed); } };
    setTimeout(spam, 1100 * T.speed);
    T.cam = null;
    const done = G.hs.resurrect('council', 'asado'); await sleep(200); T.black(false, 10);
    await done; go = false; await sleep(600);
  });
  // 8. el hipersoldado en combate
  shot('hs-combate', async () => {
    T.music('combat'); T.title('Y vuelve', 'como un hipersoldado', 3600); T.flash(500);
    await cmd('bclash=10/2'); Pl.weapon.drawn = true; T.cam = null;
    await sleep(900);
    for (let i = 0; i < 4; i++) { await cmd('hsfire=1'); await sleep(450); }
    await cmd('hsi'); await sleep(2800);
    await cmd('hswep=1'); for (let i = 0; i < 3; i++) { await cmd('hsfire=1'); await sleep(500); }
    // el otro traje
    T.flash(500); await cmd('hsset=clan', 'hswep=2', 'bclash=9/-2'); Pl.weapon.drawn = true; await sleep(700);
    for (let i = 0; i < 4; i++) { await cmd('hsfire=1'); await sleep(420); }
    await cmd('hsi'); await sleep(1800);
  });
  // 9. final
  shot('final', async () => {
    T.music('menu'); T.title('Elige tu bando', '', 3200);
    const M = Pl.worldPos.clone();
    const c = { mode: 'body', ease: true, keys: [{ p: [M.x, M.y + 2, M.z], l: [M.x - Math.sin(Pl.yaw) * 30, M.y + 12, M.z - Math.cos(Pl.yaw) * 30] }, { p: [M.x, M.y + 140, M.z + 30], l: [M.x, M.y + 60, M.z - 60] }] };
    Pl.weapon.drawn = false; await T.run(c, 5.5);
    await T.black(true, 1600); T.logo('La guerra por la galaxia'); await sleep(7500); await T.black(true, 1);
  });

  // ---------- versión corta (20 s): solo batalla, hipersoldado y logo; la carga ocurre antes de grabar ----------
  T.short = async function () {
    T.music('combat'); const sl = ms => new Promise(r => setTimeout(r, ms));
    const b = G.world.life.battles.values().next().value, gy = G.world.groundY(b.mid.x, b.mid.z), M = new V(b.mid.x, gy, b.mid.z);
    T.bodyMode(); Pl.weapon.drawn = false;
    const c1 = cam('body', M, [[-90, 70, 130, 0, 5, 0], [-30, 46, 80, 0, 4, 0], [40, 26, 46, 0, 3, 0]], false, 7);
    T.setCam(c1, 0); await sl(300); T.black(false, 500); T.title('La guerra ha comenzado', '', 3200);
    await T.run(c1, 4.4);
    await cmd('bclash=15/5'); T.flash(300);
    const q = Pl.worldPos.clone(), yw = Pl.yaw, fw = new V(-Math.sin(yw), 0, -Math.cos(yw)), sd = new V(Math.cos(yw), 0, -Math.sin(yw));
    const at = f => [q.x + fw.x * f[0] + sd.x * f[1], q.y + f[2], q.z + fw.z * f[0] + sd.z * f[1]], L = at([22, 0, 1.8]);
    await T.run({ mode: 'body', ease: false, keys: [{ p: at([0, 0, 1.7]), l: L }, { p: at([2, 3.5, 2.1]), l: L }, { p: at([-3, 5, 1.9]), l: L }] }, 2);
    T.flash(500); T.title('Muere. Y vuelve', 'como un hipersoldado', 3600); T.cam = null;
    await cmd('hsset=council', 'bclash=10/2'); Pl.weapon.drawn = true; await sl(500);
    for (let i = 0; i < 3; i++) { await cmd('hsfire=1'); await sl(380); }
    await cmd('hsi'); await sl(1700);
    T.flash(400); await cmd('hsset=clan', 'hswep=2', 'bclash=9/-2'); Pl.weapon.drawn = true; await sl(400);
    for (let i = 0; i < 3; i++) { await cmd('hsfire=1'); await sl(380); }
    await T.black(true, 700); T.logo('La guerra por la galaxia'); await sl(3300); await T.black(true, 1);
  };
  // ---------- versión "épica" (tronos, espacio, civilizaciones, guerra, robot, título) ----------
  const findVillage = w => { let best = null, bd = 1e12; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const v = w.villageAt(i, j); if (v) { const d = Math.hypot(v.cx, v.cz); if (d < bd) { bd = d; best = v; } } } return best; };
  async function toVillage(dx, dz) {
    const w = G.world, v = findVillage(w); if (!v) { say('SIN ALDEA'); return null; }
    T.bodyMode(); Pl.weapon.drawn = false; Pl.worldPos.set(v.cx + dx, v.h, v.cz + dz);
    w.setFocus(Pl.worldPos); w.requestChunks(v.cx, v.cz, 0); let g = 0; while (w.buildQueue.length && g++ < 400) w.processQueue(25);
    w.life.manage && w.life.manage(Pl.worldPos); await cmd('sim=40'); return v;
  }
  const spaceCam = (id, a, b, off) => { const p = PLANET_BY_ID[id], R = p.R, d = new V(0.5, 0.18, 1).normalize(), s = p.pos.clone().addScaledVector(d, R * a), e = p.pos.clone().addScaledVector(d, R * b).add(new V(R * (off || 0.4), R * 0.08, 0)); return { mode: 'eva', ease: true, keys: [{ p: [s.x, s.y, s.z], l: [p.pos.x + R * 0.25, p.pos.y, p.pos.z] }, { p: [e.x, e.y, e.z], l: [p.pos.x - R * 0.05, p.pos.y, p.pos.z] }] }; };
  W.dbg.trs = async function (v) { const [id, a, b] = String(v).split('/'); await cmd('eva'); ui(); $('trBlack').style.opacity = 0; T.hold = spaceCam(id, +a || 5, +b || 2.8); T.setCam(T.hold, 0.5); };
  W.dbg.trv = async function () { await cmd('sim=5'); ui(); $('trBlack').style.opacity = 0; const v = await toVillage(26, 30); const B = new V(v.cx, v.h, v.cz); T.hold = cam('body', B, [[10, 3, 12, -2, 3.5, -4], [10, 3, 12, -2, 3.5, -4]], false, 2.4); T.setCam(T.hold, 0); };
  W.dbg.trbot = async function () { ui(); $('trBlack').style.opacity = 0; T.bodyMode(); await T.botShot(true); };
  let botFrozen = false;
  T.botShot = async function (still) {
    if (!botFrozen) { Bot.update = () => { }; botFrozen = true; }
    const P0 = Pl.worldPos.clone(), yaw = Pl.yaw, fw = new V(-Math.sin(yaw), 0, -Math.cos(yaw)), gy = x => G.world.groundY(x[0], x[1]);
    const bx = P0.x + fw.x * 2.6, bz = P0.z + fw.z * 2.6, by = G.world.groundY(bx, bz) + 1.25;
    Bot.pos.set(bx, by, bz); Bot.obj.position.set(bx, by, bz); Bot.obj.visible = true; Bot.obj.lookAt(P0.x, by, P0.z); Bot.setEmotion('happy', 30);
    const eyeY = G.world.groundY(P0.x, P0.z) + 1.35;
    const c = { mode: 'body', ease: true, keys: [{ p: [P0.x, eyeY, P0.z], l: [bx, by + 0.15, bz] }, { p: [P0.x + fw.x * 0.9, eyeY - 0.05, P0.z + fw.z * 0.9], l: [bx, by + 0.12, bz] }] };
    if (still) { T.hold = c; T.setCam(c, 0.5); return; }
    T.setCam(c, 0); await sleep(300); T.black(false, 600); await T.run(c, 5.6);
  };
  T.epic = async function () {
    const rec = T.rec, S = (ms) => sleep(ms);
    ui(); G.tutOff = true; G.law.S.resident = true;
    // 1-2. espacio y planetas
    T.music('space'); await T.black(true, 10); await toEva();
    const c1 = spaceCam('thalassia', 5.5, 2.6, 0.5), c2 = spaceCam('aetheris', 4.6, 2.4, -0.5);
    T.setCam(c1, 0); await T.startRec(); await S(500); T.black(false, 1400); T.title('Veintitrés mundos', 'una sola galaxia', 4200); await T.run(c1, 5.6);
    T.setCam(c2, 0); T.flash(350); T.title('Dos poderes', 'se disputan su destino', 4000); await T.run(c2, 5);
    // 3. trono del Consejo
    await T.black(true, 500); T.music('dark'); T.title('El Consejo', 'la ley · el orden', 4200);
    Pl.eva = false; Pl.where = 'inside'; G.busy = false; await G.councilInt.enter(); await S(300); T.bodyMode();
    const t1 = cam('body', ZERO, [[0, 2.4, -335, 0, 8, -470], [0, 3.0, -375, 0, 8, -470], [0, 4.2, -408, 0, 9, -470]], true);
    T.setCam(t1, 0); await S(400); T.black(false, 700); await T.run(t1, 5);
    // 4. trono del Clan
    await T.black(true, 500); T.title('El Clan Sertitniev', 'el fuego · la venganza', 4200);
    Pl.eva = false; Pl.where = 'inside'; G.busy = false; await G.clanInt.enter(); await S(300); T.bodyMode();
    const t2 = cam('body', ZERO, [[0, 2.4, -200, 0, 4, -295], [0, 2.9, -235, 0, 5, -295], [0, 3.6, -262, 0, 6, -295]], true);
    T.setCam(t2, 0); await S(400); T.black(false, 700); await T.run(t2, 5);
    T.flash(500); T.title('Enemigos', 'desde el primer día', 3000);
    // 5. civilizaciones (dos planetas)
    await T.black(true, 700); T.music('explore'); T.title('Cada mundo, una cultura', '', 4200);
    Pl.eva = false; Pl.where = 'inside'; G.busy = false; await cmd('planet=kharak'); await S(700); T.grade();
    let v = await toVillage(26, 30); if (v) { const B = new V(v.cx, v.h, v.cz); const cv = cam('body', B, [[26, 4.5, 30, 0, 3.5, 0], [14, 3, 17, -2, 3.6, -3], [6, 2.6, 8, -5, 3.6, -8]], true, 2.4); T.setCam(cv, 0); await S(300); T.black(false, 700); await T.run(cv, 4.6); }
    await T.black(true, 500); T.title('Pueblos, guerreros, mercaderes', '', 4000);
    await cmd('planet=zefiria'); await S(700); T.grade();
    v = await toVillage(24, 28); if (v) { const B = new V(v.cx, v.h, v.cz); const cv = cam('body', B, [[24, 3, 28, 0, 3.4, 0], [12, 2.8, 14, 2, 3.6, -2], [3, 2.6, 7, 6, 3.6, -6]], true, 2.4); T.setCam(cv, 0); await S(300); T.black(false, 700); await T.run(cv, 4.4); }
    // 6. guerra (dos escenas)
    await T.black(true, 500); T.music('combat'); T.title('Y entre ambos…', 'la guerra', 4200);
    await cmd('battle=0/-40/0/0', 'sim=140'); await S(400);
    const b = G.world.life.battles.values().next().value, M = new V(b.mid.x, G.world.groundY(b.mid.x, b.mid.z), b.mid.z);
    T.bodyMode(); Pl.weapon.drawn = false;
    const w1 = cam('body', M, [[-90, 70, 130, 0, 5, 0], [-30, 46, 80, 0, 4, 0], [40, 26, 46, 0, 3, 0]], false, 7);
    T.setCam(w1, 0); await S(300); T.black(false, 600); await T.run(w1, 4.4);
    await cmd('bclash=15/5'); T.flash(300);
    const q = Pl.worldPos.clone(), yw = Pl.yaw, fw = new V(-Math.sin(yw), 0, -Math.cos(yw)), sd = new V(Math.cos(yw), 0, -Math.sin(yw));
    const at = f => [q.x + fw.x * f[0] + sd.x * f[1], q.y + f[2], q.z + fw.z * f[0] + sd.z * f[1]], L = at([22, 0, 1.8]);
    await T.run({ mode: 'body', ease: false, keys: [{ p: at([0, 0, 1.7]), l: L }, { p: at([2, 3.5, 2.1]), l: L }, { p: at([-3, 5, 1.9]), l: L }] }, 3.6);
    // 7. el robot y el título
    await T.black(true, 700); T.music('menu');
    await cmd('time=10'); const qq = Pl.worldPos.clone(); Pl.yaw = yw; await S(300);
    A_say(); setTimeout(() => T.title('“Tu viaje comienza.”', 'R0-BOT', 3600), 1100 * T.speed); await T.botShot(false);
    await T.black(true, 900); T.logo('La guerra por la galaxia'); await S(5200); await T.black(true, 1);
  };
  const A_say = () => { try { Bot.say('Tu viaje comienza.', 4200); } catch (e) { } };
  // ---------- grabación ----------
  T.mime = () => ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
  T.startRec = async function () {
    let video;
    try { video = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude' }); say('captura de pestaña OK'); }
    catch (e) { say('getDisplayMedia falló:', e.name, e.message); const cv = G.post.renderer.domElement; video = cv.captureStream(60); say('captura del lienzo (sin títulos)'); }
    const ctx = G.audio.ctx, dest = ctx.createMediaStreamDestination(); G.audio.master.connect(dest);
    const stream = new MediaStream([...video.getVideoTracks(), ...dest.stream.getAudioTracks()]);
    const mime = T.mime(); const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5e6, audioBitsPerSecond: 192e3 });
    const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.start(1000); T.rec = { rec, chunks, mime, video }; say('grabando', mime);
  };
  T.stopRec = function () {
    return new Promise(res => {
      const r = T.rec; if (!r) return res(null);
      r.rec.onstop = () => { r.video.getTracks().forEach(t => t.stop()); res(new Blob(r.chunks, { type: r.mime.split(';')[0] })); }; r.rec.stop();
    });
  };
  T.save = function (blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  };

  // ---------- reproducción ----------
  T.play = async function (only) {
    T.on = true; ui();
    for (const s of SHOTS) {
      if (only && !only.includes(s.name)) continue;
      say('toma', s.name, Math.round(performance.now() / 100) / 10);
      try { await s.fn(); } catch (e) { console.error('TRAILER', s.name, e); say('ERROR', s.name, e && e.message); }
    }
    T.on = false; say('fin');
  };
  W.dbg.trailer = async function (v) {
    if (v === 'epico') { await T.epic(); await sleep(400); const blob = await T.stopRec(); say('bytes', blob ? blob.size : 0); if (blob) { T.save(blob, 'NINPHADORAH_trailer.' + (/mp4/.test(blob.type) ? 'mp4' : 'webm')); say('guardado'); } return; }    if (v === 'corto') {
      ui(); $('trBlack').style.opacity = 1; G.tutOff = true; G.law.S.resident = true;
      await cmd('planet=zefiria'); await sleep(900); T.grade(); await cmd('battle=0/-40/0/0', 'sim=140'); await sleep(600);
      say('preparando'); await new Promise(r => setTimeout(r, 1500));
      await T.startRec(); await sleep(800); await T.short(); await sleep(500);
      const blob = await T.stopRec(); say('bytes', blob ? blob.size : 0);
      if (blob) { T.save(blob, 'NINPHADORAH_trailer.' + (/mp4/.test(blob.type) ? 'mp4' : 'webm')); say('guardado'); }
      return;
    }    const test = v === 'test' || /^test:/.test(v || ''); const only = (v || '').replace(/^test:?/, '').split('+').filter(Boolean);
    G.tutOff = true; G.law.S.resident = true; ui();
    if (test) { T.speed = 0.12; await T.play(only.length ? only : null); return; }
    $('trBlack').style.opacity = 1; say('preparando'); await new Promise(r => setTimeout(r, 1500));
    await T.startRec(); await sleep(1200);
    await T.play();
    await sleep(600); const blob = await T.stopRec(); say('bytes', blob ? blob.size : 0);
    if (blob) { const ext = /mp4/.test(blob.type) ? 'mp4' : 'webm'; T.save(blob, 'NINPHADORAH_trailer.' + ext); say('guardado', ext); }
    document.title = 'TRAILER-LISTO';
  };

  // ---------- utilidades de depuración ----------
  W.dbg.trgdm = async function () { try { const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' }); const st = s.getVideoTracks()[0].getSettings(); say('GDM OK', st.width, st.height, st.frameRate); s.getTracks().forEach(t => t.stop()); } catch (e) { say('GDM FALLO', e.name, e.message); } };
  const hold = () => { requestAnimationFrame(hold); if (T.hold && !T.cam) T.setCam(T.hold, 0); }; hold();
  W.dbg.trb = async function (v) {   // trb=x/y/z/lx/ly/lz relativos al centro de la batalla (para encuadrar tomas)
    const a = String(v).split('/').map(Number), b = G.world.life.battles.values().next().value, M = new V(b.mid.x, G.world.groundY(b.mid.x, b.mid.z), b.mid.z); ui(); document.getElementById('trBlack').style.opacity = 0; T.bodyMode(); T.hold = cam('body', M, [a, a]); T.setCam(T.hold, 0); console.log('DBGTRB', M.x.toFixed(0), M.y.toFixed(0), M.z.toFixed(0));
  };
  T.grade = () => { const u = G.post.u; u.tint.value.set(1.05, 0.98, 0.9); u.sat.value = 1.12; u.vig.value = 0.5; G.post.bloom.strength = 0.5; };
  W.dbg.trgrade = async function () { T.grade(); };
  W.dbg.uipause = async function () { G.ui.pause(); };   // prueba visual del menú de pausa
  W.dbg.ustyle = async function (v) { G.ui.setStyle(+v, true); };
  W.dbg.ukey = async function (v) { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit' + v, key: String(v) })); await new Promise(r => setTimeout(r, 700)); console.log('DBGSTYLE', G.settings.style, document.body.className); };
  W.dbg.cabprompt = async function (v) { G.ui.showPrompt(PLANET_BY_ID[v || 'aetheris']); G.cabin.page = +(G.cabin._pg || 0); };
  W.dbg.cablook = async function () { G.cabin.vDown = performance.now() - 5000; };
  W.dbg.hvnoboot = async function () { const h = document.getElementById('helmet'); if (h) h.classList.remove('booting'); };
  W.dbg.cabfov = async function () { console.log('DBGFOV', Ship.cam.fov, Ship.lookPitch, Ship.lookYaw, G.cabin.vDown, G.player.seated); };
  W.dbg.cabzoom = async function () { Ship.cam.fov = 40; Ship.cam.updateProjectionMatrix(); };
  W.dbg.cabpage = async function (v) { G.cabin.page = +v; };
  W.dbg.uihelp = async function () { document.getElementById('help').classList.remove('hidden'); };
  W.dbg.trrooms = async function () { G.world.rooms.forEach(R => console.log('DBGROOM', G.world.kind, R.id, R.name, [R.x0, R.z0, R.x1, R.z1].map(v => Math.round(v)).join(','))); };
  T.ui = ui; T.sleep = sleep; T.SHOTS = SHOTS;
  return T;
})();





