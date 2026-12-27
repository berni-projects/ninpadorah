/* ============================================================
   NINPHADORAH — chief_talk.js
   LAS AUDIENCIAS EN FORMA DE CHARLA.
   Cuando eres Jefe o Emperador, tus vasallos (o el consejero) te traen
   los problemas hablando, con la misma caja de diálogo que los aldeanos:
   · Un cortesano se acerca andando, te saluda y te cuenta el asunto.
   · Las dos opciones aparecen como respuestas que puedes dar.
   · Reacciona a tu decisión y te dice qué cambia.
   · Si estás lejos (en el espacio, en otro mundo) te llama el consejero
     por el comunicador (tecla K).
   ============================================================ */
'use strict';

(function () {
  const C = G.chief, W = G.war, CI = G.councilInt, D = G.dialogue, Pl = G.player;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/</g, '&lt;');
  const T = C.talk = { on: false, tgt: null, callT: 8, vassal: null, walkT: 0 };
  const pick = a => a[(Math.random() * a.length) | 0];

  const GREET = {
    clan: ['Jefe… perdona que te robe un rato del fuego. Hay un asunto que no puedo resolver yo solo.', 'Jefe, el Clan te necesita. Y yo, de paso, que alguien decida por mí.', '¡Jefe! No es nada grave. Bueno, sí. Bastante. Escucha.', 'Con permiso, Jefe. Te traigo un problema. Gratis, por una vez.'],
    council: ['Majestad, perdonad la interrupción. Hay un asunto que reclama vuestro juicio.', 'Alteza, con vuestro permiso: se ha presentado un caso que solo vos podéis resolver.', 'Majestad, el Consejo os necesita. Y el protocolo exige que lo diga con una reverencia.', 'Excelencia, un asunto delicado. Los ministros se lavan las manos, como siempre.']
  };
  const CALL = { clan: 'Por el comunicador de la fortaleza, la Capitana Yelena te llama: «Jefe, tenemos un asunto que atender.»', council: 'Por el comunicador imperial, el Chambelán te llama: «Majestad, el Consejo requiere vuestra presencia… en espíritu, al menos.»' };
  const ROLE = { clan: 'vasallo del Clan · pide audiencia al Jefe', council: 'súbdito del Consejo · pide audiencia al Emperador' };
  const OPENER_COMM = { clan: 'Consejero Bjorn el Cano', council: 'Chambelán Lord Vexil' };   // el consejero que está junto al trono (court_luxury.js)

  // ---------- caja de diálogo ----------
  function box() { return $('dialog'); }
  function sayLine(text, tgt) {
    return new Promise(res => { if (D.cur !== tgt) return res(false); D.say(text, tgt); const iv = setInterval(() => { if (D.cur !== tgt) { clearInterval(iv); res(false); } else if (!D.busy) { clearInterval(iv); res(true); } }, 60); });
  }
  function setChips(list, tgt) {
    const b = $('dChips'); b.innerHTML = '';
    list.forEach(([label, f, act]) => { const s = document.createElement('span'); s.className = 'chip' + (act ? ' act' : ''); s.textContent = label; s.onclick = () => { if (D.busy || D.cur !== tgt) return; b.innerHTML = ''; f(); }; b.appendChild(s); });
  }
  function open(who, role, npc) {
    if (D.cur || G.busy || UI.dialogOpen) return null;
    const tgt = { kind: 'chief', name: who, ref: {}, hist: [] }; D.cur = tgt; T.on = true; T.tgt = tgt; T.npc = npc || null;
    UI.dialogOpen = true; G.dialogOpenLook = true; document.exitPointerLock && document.exitPointerLock(); if (G.input) G.input.keys = {};
    box().classList.remove('hidden', 'entity'); $('dText').textContent = ''; $('dName').innerHTML = esc(who) + '<span>' + esc(role) + '</span>'; $('dForm').style.display = 'none'; $('dChips').innerHTML = '';
    if (npc) { npc.talking = true; npc._name0 = npc.name; npc.name = who; npc.kneelTo = 0; npc.kneel = 0; }
    return tgt;
  }
  (function patchClose() {
    const c0 = D.close;
    D.close = function () {
      if (!D.cur) return; const t = D.cur; if (t.kind === 'chief') { $('dForm').style.display = ''; T.on = false; T.tgt = null; const n = T.npc; if (n) { n.talking = false; n.mode = null; n.mtarget = null; if (n._name0) n.name = n._name0; n._name0 = null; n.kneelTo = undefined; if (n._counselor && n._home) { T.home = n; n.mode = 'escortWalk'; n.mspeed = 2.4; n.mtarget = { x: n._home.x, z: n._home.z }; } } T.npc = null; T.vassal = null; T.callT = 45; }
      return c0.apply(this, arguments);
    };
  })();

  // ---------- la charla ----------
  async function run(npc) {
    const c = W.S.chief; if (!c || !c.q.length) return; const sd = C.side(); C.useCfg(); let cur = c.q[0], p = cur.p || C.find(cur.id); if (!p) { c.q.shift(); return; }
    const comm = !npc, isC = !!(npc && npc._counselor), who = comm ? OPENER_COMM[sd] : isC ? npc.name : cur.who, tgt = open(who, comm ? 'consejero · por el comunicador' : isC ? 'consejero del trono · te trae un asunto' : ROLE[sd], npc); if (!tgt) return;
    if (comm) UI.subtitle(CALL[sd], 5200);
    // 1) saludo y planteamiento
    if (!await sayLine(pick(GREET[sd]), tgt)) return;
    if (sd === 'council' && ownWorld() && C.bench) {   // en tu nave, las audiencias del Consejo se celebran en el Tribunal, desde el trono
      if (!await sayLine('Pide audiencia ' + cur.who + '. El Tribunal está reunido y el jurado en sus bancos. ¿Presidís la sesión desde el trono, Majestad?', tgt)) return;
      setChips([['Subir al trono y presidir', () => { D.close(); setTimeout(() => C.bench.preside(), 350); }, 1], ['Más tarde…', () => D.close()]], tgt); return;
    }
    if (comm || isC) { if (!await sayLine('Pide audiencia ' + cur.who + '. ' + p.q, tgt)) return; } else if (!await sayLine(p.q, tgt)) return;
    // 2) tus respuestas (las dos opciones)
    await new Promise(done => {
      const opt = (k, o) => [(k === 'a' ? 'A · ' : 'B · ') + o.t + (C.canPay(o.fx) ? '' : '  (sin monedas)'), async () => {
        if (!C.canPay(o.fx)) { UI.toast('No tienes monedas suficientes para eso.', 2400); A.play('error'); return setChips([opt('a', p.a), opt('b', p.b), later], tgt); }
        $('dText').innerHTML = '<span style="color:#7fb4d8">▸ ' + esc(o.t) + '</span>'; C.last = null; C.decide(k); const L = C.last; C.last = null; if (!L) return done();
        // 3) reacción y consecuencias
        if (!await sayLine(L.res, tgt)) return done();
        if (!await sayLine('(' + L.eff.join(' · ') + ')', tgt)) return done();
        const more = c.q.length > 0;
        setChips([...(more ? [['Que pase el siguiente', () => { D.close(); setTimeout(() => T.start(false), 300); }]] : []), ['Gracias, puedes retirarte', () => D.close()], ['Abrir el panel de gobierno', () => { D.close(); setTimeout(() => C.openPanel(), 200); }, 1]], tgt); done();
      }, 0];
      const later = ['Déjame pensarlo… volved más tarde', () => D.close(), 1];
      setChips([opt('a', p.a), opt('b', p.b), later], tgt);
    });
  }

  // ---------- iniciar: con un cortesano que se acerca o por comunicador ----------
  const ownWorld = () => G.world && G.world.kind === C.side() && Pl.where === 'outside';
  T.counselor = () => { const n = C.counselor; return n && !n.dead && n.w === G.world ? n : null; };
  function candidate() {
    if (T.counselor() && !T.counselor().talking) return T.counselor();
    let best = null, bd = 1e9; for (const n of C.npcs()) { if (!C.isFolk(n) || n.dead || n.hostile || n.talking || !n.mesh.visible || n.untalkable || n.captive) continue; const d = Math.hypot(n.pos.x - Pl.worldPos.x, n.pos.z - Pl.worldPos.z); if (d < bd && d < 70) { bd = d; best = n; } } return best;
  }
  T.run = run;
  T.start = function (physical) {
    const c = W.S.chief; if (!c || !c.q.length || T.on || G.busy || UI.dialogOpen) return false;
    if (physical === false && C.side() === 'council' && ownWorld() && C.bench) { C.bench.preside(); return true; }   // K: subes al trono y se abre la sesión
    if (physical !== false && ownWorld() && !C.seated) { const n = candidate(); if (n) { T.vassal = n; T.walkT = 0; n.kneelTo = 0; n.kneel = 0; n.kneelDelay = 0; n.state = 'idle'; n.mode = 'escortWalk'; n.mspeed = 2.7; n.mtarget = { x: Pl.worldPos.x, z: Pl.worldPos.z }; UI.toast('Un vasallo se acerca para hablar contigo…', 3000); return true; } }
    run(null); return true;
  };
  T.update = function (dt) {
    if (!C.isChief()) return; const c = W.S.chief;
    if (C.bench) C.bench.update(dt);
    if (T.callT > 0) T.callT -= dt;
    if (T.home) { const h = T.home; if (!h.mesh || h.dead || h.w !== G.world) T.home = null; else if (Math.hypot(h.pos.x - h._home.x, h.pos.z - h._home.z) < 0.7 || h.talking) { h.mode = null; h.mtarget = null; h.yaw = 0; T.home = null; } }
    const n = T.vassal;
    if (n && !T.on) {   // el vasallo camina hasta ti
      T.walkT += dt; n.mtarget = { x: Pl.worldPos.x, z: Pl.worldPos.z }; const d = Math.hypot(n.pos.x - Pl.worldPos.x, n.pos.z - Pl.worldPos.z);
      if (d < 2.6 || T.walkT > 25 || n.dead || n.hostile || G.busy) { n.mode = null; n.mtarget = null; T.vassal = null; if (!n.dead && !n.hostile && !G.busy && c.q.length) run(d < 4 ? n : null); }
    } else if (!T.on && !n && T.callT <= 0 && c.q.length && ownWorld() && !C.seated && !G.busy && !UI.dialogOpen && G.state === 'play') { T.callT = 45; T.start(true); }
    if (T.on && T.npc) { const m = T.npc; const ty = Math.atan2(Pl.worldPos.x - m.pos.x, Pl.worldPos.z - m.pos.z); m.yaw += (((ty - m.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 5); }
  };
  // K: si hay audiencias pendientes, se atienden hablando; si no, abre el panel de gobierno
  T.onK = function () {
    const c = W.S.chief; if (!c || !c.q.length || T.on) return false; return T.start(false) !== false;
  };
  W.dbg && Object.assign(W.dbg, {
    ctalk: v => { console.log('DBGCTALK', T.start(v === '1')); },
    cchoose: v => { const chips = [...document.querySelectorAll('#dChips .chip')]; const i = +v || 0; console.log('DBGCCHOOSE', chips.length, chips[i] && chips[i].textContent.slice(0, 40)); chips[i] && chips[i].click(); }
  });
})();
