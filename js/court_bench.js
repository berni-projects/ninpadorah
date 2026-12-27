/* ============================================================
   NINPHADORAH — court_bench.js
   EL TRIBUNAL DESDE EL TRONO DEL EMPERADOR.
   · El escenario y el estrado del Tribunal Supremo se pueden pisar: subes
     por la escalinata hasta el gran trono, te sientas y lo ves todo desde
     arriba (jurado, heraldo, fiscal, podio).
   · Las audiencias del Consejo se celebran como el juicio que vive el
     jugador corriente (heraldo, fiscal, acusado, jurado), pero desde tu
     trono: tú decides el veredicto o la resolución.
   ============================================================ */
'use strict';

(function () {
  const C = G.chief, W = G.war, CI = G.councilInt, Pl = G.player, CN = G.cnpc, LX = C.lux, V = THREE.Vector3;
  const CB = C.bench = {};
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const pick = a => a[(Math.random() * a.length) | 0];
  const col = { her: '#ffe08a', fis: '#ff8a7a', emp: '#ffffff', lay: '#bfe8c0', jur: '#8ad0ff', cro: '#d9b0ff', tes: '#ffcf8a' };
  const DIM = new THREE.Color(0.2, 0.8, 1.6);

  CB.seated = () => !!(LX && LX.seated && LX.key === 'tribunal');
  CB.pending = () => !!(C.isCouncilChief() && W.S.chief && W.S.chief.q.length);

  // ---------- si ya eres Emperador al construir la nave, el trono del Tribunal está vacío (no hay un Emperador pintado ahí) ----------
  (function patchSeat() {
    const s0 = CN.seat;
    CN.seat = function (batch, spec) { if (spec && spec.name === 'Emperador' && C.isCouncilChief()) { if (CI.spots) CI.spots.noEmperor = true; return {}; } return s0.apply(this, arguments); };
  })();

  // ---------- escenario y estrado transitables ----------
  const H_STAGE = 7.1, H_DAIS = 10.05;
  function tH(x, z) {
    let h = 0; const ax = Math.abs(x);
    if (ax <= 38 && z >= -476 && z <= -436) h = H_STAGE;
    else if (ax <= 15 && z > -436 && z <= -431) h = H_STAGE * (-431 - z) / 5;                    // escalinata de entrada
    if (ax <= 13 && z >= -473 && z <= -453) h = H_DAIS;                                          // estrado del trono
    else if (ax <= 7 && z > -453 && z <= -448) h = Math.max(h, H_STAGE + (H_DAIS - H_STAGE) * (-448 - z) / 5);   // rampa al estrado
    return h;
  }
  CB.height = tH;
  function openTribunal(w) {
    if (!w || w.kind !== 'council' || w._bench) return; w._bench = 1;
    const h0 = w.heightAt, fn = (x, z) => Math.max(h0.call(w, x, z), tH(x, z)); w.heightAt = fn; w.groundY = fn;
    for (const c of CI.state().colliders) {
      if (c.x0 === -38 && c.z0 === -476 && c.x1 === 38 && c.z1 === -435.5) c.off = true;          // el escenario ya no es un bloque
      else if (c.x0 === -15 && c.z0 === -436 && c.x1 === 15 && c.z1 === -430) c.off = true;       // ni la escalinata
    }
    CI.coll(-38.8, -476, -38, -436); CI.coll(38, -476, 38.8, -436);                               // bordes del escenario
    CI.coll(-38, -436.5, -15.5, -436); CI.coll(15.5, -436.5, 38, -436);
    const tri = CI.state().rooms.find(r => r.id === 'tribunal');
    if (tri && tri.extra) {   // rampa visible hasta el estrado, con alfombra
      const len = Math.hypot(5, H_DAIS - H_STAGE), ang = Math.atan2(H_DAIS - H_STAGE, 5), grp = new THREE.Group(); grp.position.set(0, (H_STAGE + H_DAIS) / 2 - 0.2, -450.5); grp.rotation.x = -ang;
      const base = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.4, len), new THREE.MeshStandardMaterial({ color: 0x2a2e44, roughness: 0.8 })), rug = new THREE.Mesh(new THREE.BoxGeometry(7, 0.06, len), new THREE.MeshStandardMaterial({ color: 0x7a1426, roughness: 0.9 })); rug.position.y = 0.23;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.1, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 0.5), toneMapped: false })); rail.position.set(0, 0.25, -len / 2 + 0.1);
      grp.add(base, rug, rail); tri.extra.add(grp);
    }
  }
  (function patchFinish() { const fin = CI.finish; CI.finish = function (w) { const r = fin.apply(this, arguments); try { openTribunal(w); } catch (e) { console.error('BENCH', e); } return r; }; })();

  // ---------- sesión: las audiencias como el juicio del jugador, desde tu trono ----------
  const look = (x, y, z) => new V(x, y, z);
  const POD = () => look(0, 2.4, -405);
  async function oneCase(T, rng) {
    const c = W.S.chief, cur = c.q[0]; if (!cur) return false;
    C.useCfg(); const p = cur.p || C.find(cur.id); if (!p) { c.q.shift(); return true; }
    const w = G.world, S = CI.spots, st = CI.state(), tr = p.tr, trial = !!tr, name = trial ? tr.name : cur.who, actors = [];
    const mk = o => { const n = CI.npc(w, Object.assign({ yaw: 0, z: -326, untalkable: true, seed: (rng() * 1e9) | 0 }, o)); n.untouchable = true; actors.push(n); return n; };
    const cloth = trial ? '#e8802a' : pick(['#2a5a7a', '#7a3a2a', '#3a6a4a', '#5a3a7a', '#7a6a2a']);
    const spec = CN.alienSpec(rng, { h: 1.6, hv: 0.9, cloth, four: 0.1 });
    const main = mk({ kind: trial ? 'preso' : 'civ', role: 'adulto', x: 0, spec, name, speed: 1.8, cloth });
    const walkers = [T.walk(main, [[0, -362], [0, -402]], 6.5)];
    if (trial) { const g1 = mk({ kind: 'soldado', role: 'soldado', x: -2.2, z: -324 }), g2 = mk({ kind: 'soldado', role: 'soldado', x: 2.2, z: -324 }); walkers.push(T.walk(g1, [[-2.4, -362], [-3.2, -400]], 6.5), T.walk(g2, [[2.4, -362], [3.2, -400]], 6.5)); }
    const her = { color: col.her, look: look(-15, 3, -401), pitch: 0.8, voice: 0.8 }, fis = { color: col.fis, look: look(15, 3, -401), pitch: 0.9, voice: 0.9 };
    await T.say('HERALDO', trial ? `Audiencia ante Su Majestad, el Emperador. Comparece ${name}, ${tr.sp}.` : `Su Majestad el Emperador recibe en audiencia a: ${name}.`, her);
    T.hide(); T.look = look(0, 3, -380); await Promise.all(walkers); T.look = POD();
    let head, ask;
    if (trial) {
      await T.say('FISCAL', `Se le acusa de ${tr.crime[0]}: ${tr.crime[1]}.`, fis);
      await T.say('FISCAL', 'Fiscalía: ' + tr.fis.join(' '), { color: col.fis, pitch: 0.9, voice: 0.9 });
      await T.say(name.toUpperCase(), tr.guilty ? '«Yo… puedo explicarlo. Bueno, quizá no.»' : '«¡Es un malentendido, Majestad! Yo solo pasaba por allí.»', { color: col.lay, look: POD(), pitch: 1.4 });
      await T.say('DEFENSA', 'Defensa: ' + tr.def.join(' '), { color: col.lay, pitch: 1.1 });
      await T.say('HERALDO', 'Que el jurado emita su voto. Después, la última palabra es de Su Majestad.', her);
      T.look = look(-40, 7, -405); const v = await T.vote(tr.jg / 144); await T.wait(600); T.look = POD();
      head = 'TU VEREDICTO · EMPERADOR'; ask = `El jurado vota ${v.guilty} CULPABLE · ${v.innocent} INOCENTE. Tú tienes la última palabra. (pulsa 1 o 2)`;
    } else {
      await T.say(name.toUpperCase(), p.q, { color: col.lay, look: POD(), pitch: 1.1 });
      head = 'TU DECISIÓN · EMPERADOR'; ask = 'Majestad, el Tribunal espera vuestra resolución. (pulsa 1 o 2)';
    }
    let k = null;
    for (; ;) {
      const i = await T.choose(head, ask, [p.a, p.b].map((o, j) => (j ? 'B · ' : 'A · ') + o.t + (C.canPay(o.fx) ? '' : '  (sin monedas)')), { color: col.emp });
      const o = i ? p.b : p.a; if (C.canPay(o.fx)) { k = i ? 'b' : 'a'; break; }
      await T.say('TESORERO', 'Majestad, las arcas no alcanzan para eso. Escoged otra cosa.', { color: col.tes, pitch: 1.0 });
    }
    const o = k === 'a' ? p.a : p.b; C.last = null; C.decide(k); const Lr = C.last; C.last = null;
    await T.say('EMPERADOR · TÚ', '«' + o.t + '.»', { color: col.emp, look: POD() });
    T.gavel();
    if (Lr) { await T.say('CRÓNICA DEL TRIBUNAL', Lr.res, { color: col.cro, look: POD() }); await T.say('CRÓNICA DEL TRIBUNAL', '(' + Lr.eff.join(' · ') + ')', { color: col.cro }); }
    // salida de los comparecientes
    T.hide(); T.look = look(0, 3, -360);
    const outs = [T.walk(main, [[0, -362], [0, -321]], 6.5)]; if (trial) { outs.push(T.walk(actors[1], [[-2, -362], [-2, -321]], 6.5), T.walk(actors[2], [[2, -362], [2, -321]], 6.5)); }
    await Promise.all(outs);
    actors.forEach(n => { const i = st.npcs.indexOf(n); if (i >= 0) st.npcs.splice(i, 1); n.dispose(); });
    const iv = st.interacts; for (let i = iv.length - 1; i >= 0; i--) if (iv[i].npc && iv[i].npc.dead === undefined && !st.npcs.includes(iv[i].npc)) iv.splice(i, 1);
    if (S.jury) S.jury.all(DIM); const vb = document.getElementById('courtVote'); if (vb) vb.innerHTML = '';
    return true;
  }
  CB.busy = false; CB.wait = 2.5;
  CB.session = async function () {
    const T = G.court, L = G.law; if (!T || T.on || CB.busy || G.busy || UI.dialogOpen || !CB.seated() || !CB.pending()) return false;
    if (!G.world || G.world.kind !== 'council' || Pl.where !== 'outside') return false;
    CB.busy = true; T.on = true; L.trialOn = true; G.busy = true; Pl.weapon.drawn = false; UI.hint(''); UI.talkHint(''); UI.hidePrompt(); try { if (W.closeModal) W.closeModal(); } catch (e) { }
    const rng = mulberry32(((Date.now() & 0xffffff) ^ 0x2c1b3c6d) >>> 0), c = W.S.chief; let n = 0;
    try {
      await T.say('HERALDO', 'Se abre la sesión. Preside Su Majestad el Emperador, desde el Gran Trono del Tribunal Supremo.', { color: col.her, look: look(-15, 4, -401), pitch: 0.8, voice: 0.8 });
      while (c.q.length && n < 3) { if (n) await T.say('HERALDO', 'Se admite el siguiente asunto.', { color: col.her, look: look(-15, 3, -401), pitch: 0.8, voice: 0.8 }); await oneCase(T, rng); n++; }
      await T.say('HERALDO', c.q.length ? 'Se suspende la sesión. Quedan asuntos para la próxima audiencia.' : 'No quedan más asuntos. Se levanta la sesión.', { color: col.her, look: look(-15, 3, -401), pitch: 0.8, voice: 0.8 });
    } catch (e) { console.error('SESION', e); }
    T.end(); CB.busy = false; CB.wait = 6; Pl.yaw = Math.PI; Pl.pitch = -0.05; if (C.refreshHud) C.refreshHud();
    return true;
  };
  // sube al trono (con fundido) y abre la sesión
  CB.preside = async function () {
    if (!C.isCouncilChief() || G.busy || UI.dialogOpen || !G.world || G.world.kind !== 'council' || Pl.where !== 'outside') return false;
    if (!CB.seated()) {
      const quick = G.court && (G.court.auto || G.court.quick); if (!quick) { G.busy = true; try { await UI.fade(1, 450, ''); } catch (e) { } G.busy = false; }
      if (LX.seated) LX.stand(); LX.sit('tribunal'); if (!quick) { try { await UI.fade(0, 650, ''); } catch (e) { } }
    }
    return CB.session();
  };
  // con el trono ocupado y una audiencia pendiente, el Heraldo abre la sesión solo
  CB.update = function (dt) {
    if (!CB.seated()) { CB.wait = 2.5; return; }
    if (CB.busy) return; CB.wait -= dt;
    if (CB.wait <= 0 && CB.pending() && !G.busy && !UI.dialogOpen && G.state === 'play' && !C.open && !C.crowning) CB.session();
  };

  W.dbg && Object.assign(W.dbg, {
    cbsit: () => { LX.sit('tribunal'); console.log('DBGCBSIT', CB.seated(), Pl.worldPos.x.toFixed(1), Pl.worldPos.y.toFixed(2), Pl.worldPos.z.toFixed(1)); },
    cbtp: v => { const a = String(v).split('/').map(Number); Pl.worldPos.set(a[0], G.world.heightAt(a[0], a[1]), a[1]); Pl.yaw = a[2] || 0; Pl.pitch = a[3] || 0; Pl.onGround = true; console.log('DBGCBTP', Pl.worldPos.y.toFixed(2)); },
    cbh: () => { const pts = [[0, -425], [0, -432], [0, -434], [0, -437], [0, -447], [0, -450.5], [0, -454], [0, -462], [20, -440], [-39, -450]]; console.log('DBGCBH', pts.map(p => p.join(',') + ':' + G.world.heightAt(p[0], p[1]).toFixed(2) + (G.world.collide(p[0], p[1], 0.45).z === p[1] && G.world.collide(p[0], p[1], 0.45).x === p[0] ? '' : '*')).join(' ')); },
    cbench: () => { CB.preside().then(r => console.log('DBGCBENCH', r)); },
    cbpick: v => { const n = String(+v || 1); window.dispatchEvent(new KeyboardEvent('keydown', { key: n, code: 'Digit' + n })); console.log('DBGCBPICK', n, G.court.on); },
    cbstate: () => console.log('DBGCBSTATE', CB.seated(), CB.pending(), CB.busy, W.S.chief && W.S.chief.q.length)
  });
})();
