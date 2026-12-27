/* ============================================================
   NINPHADORAH — clan_chief.js
   LA LEY DEL CLAN Y LA JEFATURA.
   · Matar a alguien del Clan en su fortaleza: alarma, te prohíben la
     entrada para siempre y, si te atrapan, te queman en el asado.
   · Matar al Jefe (Radomir): todos se arrodillan, te nombran Jefe.
   · Ser Jefe (tecla K / trono): audiencias con dos opciones, organizar
     las naves de la flota, la estrategia de la guerra y decretos.
   Estado persistente en G.war.S: clanBan y chief.
   ============================================================ */
'use strict';

G.chief = (function () {
  const C = {}, W = G.war, CI = G.councilInt, K = G.clan, Pl = G.player, V = THREE.Vector3;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/</g, '&lt;');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const isChief = () => !!(W.S.chief && W.S.chief.on);
  const ch = () => W.S.chief;
  const side = () => (W.S.chief && W.S.chief.side) || 'clan';        // 'clan' | 'council': la jefatura es la misma mecánica con distinto bando
  const isClanChief = () => isChief() && side() === 'clan';
  C.CFG = {};                                                           // configuración por bando (el Consejo la registra en council_chief.js)
  C.side = side; C.isClanChief = isClanChief; C.isCouncilChief = () => isChief() && side() === 'council';
  let SHIPS, ROLES, ROLE_IDS, STRATS, DECREES, POOL, CRISIS;
  const cfg = () => C.CFG[side()] || C.CFG.clan;
  function useCfg() { const g = cfg(); SHIPS = g.ships; ROLES = g.roles; ROLE_IDS = Object.keys(g.roles); STRATS = g.strats; DECREES = g.decrees; POOL = g.pool; CRISIS = g.crisis; return g; }
  const inClan = () => !!(G.world && G.world.kind === 'clan');
  const npcs = () => { const st = CI.state(); return st && st.npcs ? st.npcs : []; };
  const HZ = -228;                       // eje de la hoguera larga del Salón del Jefe
  C.isChief = isChief; C.alarmT = 0; C.grab = 0; C.honor = 0; C.capturing = false; C.crowning = false; C.burning = false; C.open = false; C.last = null;

  // ============================================================
  //  POSE DE RODILLAS (se aplica tras la animación normal)
  // ============================================================
  (function patchKneel() {
    const P = G.cnpc.CN.prototype, an = P.animate;
    P.animate = function (dt) {
      an.apply(this, arguments);
      if (this.kneelDelay > 0) { this.kneelDelay -= dt; }
      else if (this.kneelTo != null) this.kneel = (this.kneel || 0) + (this.kneelTo - (this.kneel || 0)) * Math.min(1, dt * 3);
      const k = this.kneel || 0; if (k < 0.01) return;
      const R = this.B.R, hy = this.B.flags.hipY; if (!R.shins) return;
      R.legs[0].rotation.x = 0; R.shins[0].rotation.x = 1.5 * k; R.feet[0].rotation.x = -0.4 * k;
      R.legs[1].rotation.x = -1.35 * k; R.shins[1].rotation.x = 1.35 * k; R.feet[1].rotation.x = 0;
      R.hips.position.y = hy * (1 - 0.5 * k); R.hips.rotation.z = 0; R.hips.rotation.y = 0; R.torso.rotation.x = 0.3 * k; if (R.head) R.head.rotation.x = 0.55 * k;
      if (R.arms[0]) R.arms[0].rotation.x = 0.15 * k; if (R.arms[1] && !this.armed) R.arms[1].rotation.x = -0.7 * k;
    };
  })();
  // gente de la corte arrodillable: clan (clanType) o ciudadanos/soldados del Consejo (no presos ni escoltas)
  const isFolk = n => n.clanType ? n.clanType !== 'preso' : (!!n.w && n.w.kind === 'council' && n.kind !== 'preso' && !n.captive && !n.escort && !n.squad && !n.isFighter);
  C.isFolk = isFolk;
  function kneelAll(on, stagger) { for (const n of npcs()) { if (!isFolk(n) || n.dead) continue; n.kneelTo = on ? 1 : 0; n.kneelDelay = on ? Math.random() * (stagger || 1.5) : 0; if (on) { n.hostile = false; n.armed = false; n.scared = 0; n.state = 'idle'; n.route = null; } } }

  // ============================================================
  //  ASESINATO EN LA FORTALEZA · ALARMA · CAPTURA
  // ============================================================
  const GUARD = { guerrero: [80, 9, 2.6], capitan: [110, 12, 2.6], jefe: [450, 20, 3.1] };
  function arm(n) {
    const g = GUARD[n.clanType]; if (!g) return;
    if (!n._ca) { n._ca = 1; n.hp = Math.max(n.hp, g[0]); n.o.dmg = g[1]; n.o.reach = g[2]; }
    n.armed = true; n.hostile = true; n.state = 'idle'; n.talking = false; n.kneelTo = 0; n.kneel = 0;
  }
  C.alarm = function (src) {
    const was = C.alarmT > 0; C.alarmT = Math.max(C.alarmT, 150); const p = src ? src.pos : Pl.worldPos;
    for (const n of npcs()) {
      if (!n.clanType || n.dead || n.clanType === 'preso') continue;
      if (GUARD[n.clanType] && (n === src || Math.hypot(n.pos.x - p.x, n.pos.z - p.z) < 70)) arm(n);
      else if (!GUARD[n.clanType]) n.scared = 10;
    }
    if (!was) { UI.warnBig('¡ALARMA! EL CLAN SE ALZA CONTRA TI'); setTimeout(() => UI.warnBig(''), 3200); A.play('error'); A.tone(200, 0.9, 'sawtooth', 0.12, null, 0, 420); Bot.say('¡Has atacado a uno del Clan! Todos los guerreros vienen a por nosotros. ¡Corre a la nave!', 5200); }
  };
  function calm() {
    C.alarmT = 0; C.grab = 0;
    for (const n of npcs()) if (n.clanType && !n.dead && n._ca) { n._ca = 0; n.hostile = false; n.armed = false; n.state = 'idle'; }
  }
  function installHurt(n) {
    const h0 = n.hurt;
    n.hurt = function (d, from, by) {
      if (this.dead) return;
      if (by !== 'player' || W.S.side === 'council') return h0.apply(this, arguments);
      if (isClanChief()) { W.friendlyFire(); return; }
      if (!this._hit) { this._hit = 1; C.alarm(this); }
      if (this.clanType === 'jefe') arm(this);
      this.hp -= d; this.alerted = 12; A.talkBlip(1.6);
      if (this.hp <= 0) { this.dead = 0.01; this.hostile = false; C.onKill(this); }
    };
  }
  C.onKill = function (n) {
    if (n.clanType === 'jefe') { C.onChiefKilled(n); return; }
    const S = W.S; if (!S.clanBan) { S.clanBan = true; S.log.push('Matas a ' + n.name + ' dentro de la fortaleza del Clan'); UI.toast('HAS MATADO A UNO DEL CLAN · Ya no te dejarán entrar en su fortaleza. Si te atrapan, te quemarán en el asado.', 8000); }
    C.alarm(n); UI.subtitle('«¡ASESINO! ¡Al asado con él!»', 2600);
  };
  // atrapado: contacto de un guerrero hostil durante un rato, o caer en combate
  function checkCapture(dt) {
    if (C.alarmT <= 0 || G.busy || C.capturing || C.crowning || Pl.where !== 'outside') return;
    let near = false; for (const n of npcs()) { if (!n.dead && n.hostile && n.armed && n.clanType && Math.hypot(n.pos.x - Pl.worldPos.x, n.pos.z - Pl.worldPos.z) < 1.9 && Math.abs(n.pos.y - Pl.worldPos.y) < 2.4) { near = true; break; } }
    C.grab = near ? C.grab + dt : Math.max(0, C.grab - dt * 0.5);
    if (C.grab > 1.4 || Pl.health <= 12) C.capture();
  }
  let fxEl = null;
  function burnFx(k) {
    if (!fxEl) {
      fxEl = document.createElement('div'); fxEl.id = 'burnFx'; fxEl.style.cssText = 'position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 112%,rgba(255,190,60,.8),rgba(255,100,20,.42) 32%,rgba(170,30,0,.16) 60%,rgba(50,0,0,.5) 100%)';
      document.body.appendChild(fxEl);
    }
    fxEl.style.opacity = k <= 0 ? 0 : String(cl(k * (0.72 + 0.28 * Math.sin(performance.now() * 0.021) * Math.sin(performance.now() * 0.0071)), 0, 1));
  }
  C.capture = async function () {
    if (C.capturing || C.crowning || G.busy || !inClan()) return; C.capturing = true; G.busy = true; UI.hidePrompt(); Pl.weapon.drawn = false; G.input.keys = {};
    try {
      A.play('error'); UI.warnBig('¡TE HAN ATRAPADO!'); await UI.fade(1, 1000, 'TE ATRAPAN…'); UI.warnBig('');
      // preparar la escena: tú sobre el asado, el Clan alrededor
      const list = npcs().filter(n => n.clanType && !n.dead && n.clanType !== 'preso' && n.clanType !== 'jefe').slice(0, 16);
      list.forEach((n, i) => { const a = -0.9 + (i / Math.max(1, list.length - 1)) * 1.8, rr = 7 + (i % 3) * 1.6; n.pos.set(Math.sin(a) * rr * 1.5, 0, HZ - 5.5 - Math.cos(a) * rr * 0.55); n.mesh.position.copy(n.pos); n.hostile = false; n.armed = false; n.state = 'idle'; n.route = null; n.cheer = true; n.talking = false; n.kneelTo = 0; n.yaw = Math.atan2(-n.pos.x * 0.3, HZ + 1.7 - n.pos.z); n.mesh.rotation.y = n.yaw; n.mesh.visible = true; });
      const rad = CI.spots.clanChief; if (rad && !rad.dead) { rad.pos.set(0, 0, HZ - 8.5); rad.mesh.position.copy(rad.pos); rad.yaw = 0; rad.mesh.rotation.y = 0; rad.hostile = false; rad.armed = false; }
      Pl.where = 'outside'; Pl.health = 100; C.burning = true; C.burnT = 0; C.alarmT = 0;
      await UI.fade(0, 900, '');
      const L = [
        [0, 'Te atan a la parrilla, sobre la hoguera de veinte metros. El humo huele a jabalí… y a otra cosa.', 4200],
        [4200, '«¡AL ASADO! ¡AL ASADO! ¡AL ASADO!» corea toda la fortaleza, golpeando los escudos.', 4200],
        [8400, 'Jefe Radomir: «Aquí el hambre se calma con carne. El respeto, con fuego. Nos has faltado a lo segundo.»', 4600],
        [13000, 'Las llamas te lamen las botas. Alguien trae pan para mojar.', 3600]
      ];
      let t0 = performance.now(), li = 0; A.tone(70, 5, 'sawtooth', 0.12, null, 0, 40);
      while (true) {
        const t = performance.now() - t0; C.burnT = t / 1000;
        while (li < L.length && t >= L[li][0]) { UI.subtitle(L[li][1], L[li][2]); if (li >= 1) A.talkBlip(0.8); li++; }
        Pl.health = Math.max(6, 100 - C.burnT * 6); if (Math.random() < 0.05) UI.damageFlash(); if (Math.random() < 0.08) A.noiseBurst(0.12, 0.08, 'bandpass', 900 + Math.random() * 1500, 300);
        if (t > 16200) break; await sleep(60);
      }
      await UI.fade(1, 1800, 'EL CLAN CENA ESTA NOCHE'); await sleep(900);
      // consecuencias
      const loss = G.cart ? Math.round(G.cart.coins * 0.4) : 0; if (G.cart) G.cart.coins -= loss;
      C.burning = false; burnFx(0); C.capturing = false; Pl.health = 100; calm(); list.forEach(n => { n.cheer = false; }); G.busy = false;
      W.S.log.push('El Clan te quemó en el asado');
      if (G.hs) { await G.hs.resurrect('council', 'asado'); return; }   // el Consejo te saca de la tumba
      await G.leaveWorldToSpace();
      UI.toast('Despiertas chamuscado en tu nave, flotando fuera de las Fauces. Te han rapado las cejas' + (loss ? ' y vaciado el 40 % de los bolsillos (-' + loss + ' ¢)' : '') + '. El Clan no te dejará volver a entrar.', 9000);
      Bot.say('Tú… hueles a barbacoa. Lo bueno: sobreviviste. Lo malo: las Fauces ya no se abrirán para ti.', 7000);
    } catch (e) { console.error('CAPTURA', e); C.burning = false; burnFx(0); C.capturing = false; G.busy = false; }
  };
  // morir dentro de la fortaleza durante la alarma = te atrapan
  (function patchDeath() {
    const L = G.law, opd = L.onPlayerDeath;
    L.onPlayerDeath = function () { if (inClan() && C.alarmT > 0 && W.S.side !== 'council' && !isClanChief()) { C.capture(); return true; } return opd.apply(this, arguments); };
  })();
  // no te dejan atracar
  (function patchDock() {
    const CL = G.clanShip, pt = CL.promptText, ac = CL.accept;
    CL.promptText = function () { if (W.S.clanBan && !isClanChief()) { $('prName').textContent = 'LAS FAUCES ESTÁN CERRADAS PARA TI, ASESINO'; $('prSub').textContent = 'Fortaleza del Clan Sertitniev · Quien mata a uno del Clan, no vuelve a entrar'; return; } pt.apply(this, arguments); };
    CL.accept = function () { if (W.S.clanBan && !isClanChief()) { UI.hidePrompt(); G.declined.clan = true; UI.warnBig('FAUCES SELLADAS'); setTimeout(() => UI.warnBig(''), 2600); A.play('error'); UI.toast('El Clan no deja entrar a los asesinos de sus hermanos.', 3600); return; } ac.apply(this, arguments); };
  })();

  // ============================================================
  //  EL JEFE CAE · TODOS SE ARRODILLAN · CORONACIÓN
  // ============================================================
  C.onChiefKilled = async function (n) {
    if (C.crowning || isChief()) return; C.crowning = true; const S = W.S; S.clanBan = false; calm(); C.honor = 14; S.log.push('Matas al Jefe Radomir Sertitniev');
    UI.warnBig('¡EL JEFE HA CAÍDO!'); A.tone(55, 3, 'sawtooth', 0.2, null, 0, 33); F_shake();
    kneelAll(false); for (const m of npcs()) if (m.clanType && !m.dead) { m.hostile = false; m.armed = false; m.scared = 0; m.state = 'idle'; m.route = null; }
    await sleep(2400); UI.warnBig(''); UI.subtitle('«¡Radomir ha muerto! ¡Quien derriba al Jefe… ES el Jefe!»', 4200); kneelAll(true, 2.0);
    await sleep(4800); UI.subtitle('Toda la fortaleza hinca la rodilla ante ti.', 3600); await sleep(3400);
    C.coronation();
  };
  function F_shake() { try { G.fly.shake = Math.max(G.fly.shake || 0, 0.8); } catch (e) { } }
  C.coronation = function () {
    const ok = W.modal({
      title: 'EL CLAN SE ARRODILLA', sub: 'Capitana Yelena Hacha Doble',
      html: `<p><b style="color:#ffcf8a">«Radomir ha caído y tú sigues en pie.»</b> En el Clan no se hereda el trono: se arranca. Cuatrocientos guerreros hincan la rodilla ante ti y nadie se atreve a levantar la vista.</p>
             <p>«Un Jefe necesita un nombre que el Clan pueda gritar. ¿Cómo quieres que te llamen?»</p>
             <p style="color:var(--dim)">Tu epíteto marca cómo empiezas: <b>el Cruel</b> (más respeto, menos moral), <b>el Justo</b> (más moral, menos respeto) o <b>el Glorioso</b> (mejor guerra y tesoro, pero provisiones justas).</p>`,
      buttons: [{ t: '«EL CRUEL»', cls: 'warn', f: () => crown('Cruel') }, { t: '«EL JUSTO»', cls: 'clan', f: () => crown('Justo') }, { t: '«EL GLORIOSO»', cls: 'clan', f: () => crown('Glorioso') }],
      onClose: () => { if (!isChief() && C.crowning) setTimeout(C.coronation, 350); }
    });
    if (!ok) setTimeout(C.coronation, 800);
  };
  const SHIPS_CLAN = [{ id: 'fauces', name: 'LAS FAUCES (fortaleza)', no: ['saqueo'] }, { id: 'colmillo', name: 'COLMILLO NEGRO (saqueador)' }, { id: 'ceniza', name: 'CENIZA (saqueador)' }, { id: 'alba', name: 'HACHA DEL ALBA (barcaza)' }, { id: 'rompe', name: 'ROMPEHUESOS (barcaza)' }];
  const ROLES_CLAN = { guerra: ['GUERRA', 'Artillería y guerreros embarcados: +4 % de fuerzas del Clan en las batallas (hasta 4 naves). Gasta hierro.'], cultivo: ['CULTIVO', 'Huertos de hongos y cría de jabalíes: +5 provisiones por jornada.'], forja: ['FORJA', 'Fundición a bordo: +4 hierro por jornada.'], saqueo: ['SAQUEO', 'Asalta rutas comerciales: +40-80 ¢, +1 de moral… y a veces la caza se tuerce.'], patrulla: ['PATRULLA', 'Vigila los pasillos y las aldeas: +respeto y +moral cada jornada.'] };
  const STRATS_CLAN = { muro: ['MURO DE ESCUDOS', 'Defensa férrea: +18 % de tickets del Clan en cada batalla.', { tix: 0.18, hp: 0 }], asalto: ['ASALTO FRONTAL', 'Cargar sin pensar: +5 % de tickets y +10 % de vida a tus guerreros.', { tix: 0.05, hp: 0.10 }], guerrilla: ['GUERRILLA', 'Emboscadas y rapiña: +8 % de tickets y +4 ¢ de botín por baja.', { tix: 0.08, hp: 0 }] };
  // corona a quien sea (bando 'clan' o 'council'); la configuración del bando decide estadísticas iniciales, tesoro y textos
  C.crownAs = function (sd, epi) {
    const g = C.CFG[sd]; C.crowning = false; W.closeModal(); const S = W.S, L = G.law, was = S.side;
    S.chief = { on: true, side: sd, epi, since: Math.floor(Date.now() / 1000), tickT: 90, audT: 40, q: [], seen: {}, st: Object.assign({}, g.base[epi]), ships: Object.assign({}, g.ships0[epi] || g.ships0.def), strat: g.strat0[epi] || g.strat0.def, levy: 0, offCd: 0, dcd: {}, lux: {}, log: [], done: 0, tab: 'aud' };
    g.enlist(S, L, was); S.pts = Math.max(S.pts, 120); S.log.push('Eres nombrado ' + g.title.toUpperCase() + ': ' + epi); const gold = g.gold[epi] || g.gold.def; if (G.cart) G.cart.coins += gold;
    C.honor = 4; kneelAll(false); W.applyGear(); W.refreshHunt(); if (sd === 'clan') C.dress(G.world); else if (C.dressCouncil) C.dressCouncil(G.world); C.refreshHud(); useCfg();
    UI.warnBig(g.title.toUpperCase() + ' ' + epi.toUpperCase() + (sd === 'clan' ? ' DEL CLAN SERTITNIEV' : ' DEL CONSEJO')); setTimeout(() => UI.warnBig(''), 4200); A.play('ok');
    UI.toast('ERES ' + (sd === 'clan' ? 'EL JEFE DEL CLAN' : 'EL EMPERADOR DEL CONSEJO') + ' · Pulsa K para gobernar (o siéntate en tu trono para disfrutar de la corte y sus lujos). Tesoro heredado: +' + gold + ' ¢.', 11000);
    Bot.say(sd === 'clan' ? 'Jefe ' + epi + '… suena bien. Y da miedo. Pulsa K cuando quieras gobernar: tus vasallos ya hacen cola.' : 'Emperador ' + epi + '… Majestad. Pulsa K para gobernar y siéntate en el trono: la corte te espera, y los lujos también.', 8000);
  };
  function crown(epi) { C.crownAs('clan', epi); }  C.crown = crown;

  // ============================================================
  //  LA FORTALEZA CAMBIA (se aplica al construirla y al coronarte)
  // ============================================================
  const RESP = ['A tus órdenes, Jefe.', 'El fuego arde por ti, Jefe.', 'Ordena, y el hierro obedece.', 'Larga vida al Jefe.', '¡Sangre y hierro, Jefe!', 'Ningún hacha se alza sin tu permiso.', 'Dicen que tienes ojos en la nuca. Yo les creo.'];
  C.dress = function (w) {
    if (!w || w.kind !== 'clan') return; const chief = CI.spots.clanChief, ST = CI.state();
    if (isClanChief()) {
      if (chief) { chief.dead = chief.dead || 30; chief.mesh.visible = false; chief.untouchable = true; chief.hostile = false; }
      for (const n of ST.npcs) {
        if (!n.clanType || n.clanType === 'preso' || n._respect || n === chief) continue; n._respect = 1; const t0 = n.talk.bind(n);
        n.talk = function () { if (this.hostile) return t0(); this.say(RESP[(Math.random() * RESP.length) | 0]); };
      }
      const yel = ST.npcs.find(n => /Yelena Hacha Doble/.test(n.name || '')); if (yel) yel.talk = function () { this.say('A tus órdenes, Jefe. ¿Qué hacemos hoy?'); C.openPanel('guerra'); };
      if (C.lux) C.lux.throne(w);
    } else if (chief) { chief.untouchable = false; chief.hp = 450; chief.o.reach = 3.1; chief.o.dmg = 20; }
    if (isClanChief() && C.court) C.court(w);
  };
  C.onBuilt = function (w) {
    if (!w || w.kind !== 'clan') return; C.alarmT = 0; C.grab = 0; C.capturing = false; C.burning = false; C.crowning = false; burnFx(0);
    for (const n of npcs()) if (n.clanType && n.clanType !== 'preso') installHurt(n);
    C.dress(w);
  };
  (function patchFinish() { const fin = CI.finish; CI.finish = function (w) { const r = fin.apply(this, arguments); try { C.onBuilt(w); } catch (e) { console.error('CHIEF onBuilt', e); } return r; }; })();

  // ============================================================
  //  GOBIERNO: AUDIENCIAS (dos opciones)
  // ============================================================
  // fx: m moral · r respeto · c provisiones · h hierro · $ monedas · lv (próxima batalla más fuerte)
  const POOL_CLAN = [
    { id: 'jabali', who: 'Cazador', q: 'Dos cazadores traen el mismo jabalí y cada uno jura haberlo abatido primero. La carne se enfría y los cuchillos se calientan.',
      a: { t: 'Partir la pieza a medias', res: 'Los dos gruñen, pero se sientan a comer. Nadie muere esta noche.', fx: { m: 4, r: -2, c: 3 } }, b: { t: 'Dárselo a quien tenga la cicatriz más fea', res: 'El ganador exhibe la herida; el perdedor jura venganza… para el año próximo.', fx: { r: 5, m: -4 } } },
    { id: 'olla', who: 'Cocinero', q: 'El cocinero acusa a un guerrero de robar de la olla común. El guerrero dice que solo «probaba». Llevaba tres cuencos.',
      a: { t: 'Azotes en la plaza', res: 'El guerrero aguanta mudo. La olla, desde hoy, tiene candado.', fx: { r: 6, m: -6 } }, b: { t: 'Que invite una ronda en la cantina', res: 'Gran ronda, gran canción, gran resaca. Nadie vuelve a robar… hasta mañana.', fx: { m: 5, c: -3, r: -1 } } },
    { id: 'preso', who: 'Capitán de guardia', q: 'Una patrulla capturó a un soldado del Consejo con los bolsillos llenos de credenciales. Los guerreros piden el asado; los mercaderes, un rescate.',
      a: { t: 'Al asado, como manda la tradición', res: 'La hoguera crepita y el Clan canta. El Consejo recibirá una carta… sin remitente.', fx: { r: 8, m: -6 } }, b: { t: 'Pedir rescate al Consejo', res: 'El Consejo paga sin rechistar. Los guerreros murmuran que el Jefe se ha vuelto comerciante.', fx: { $: 450, r: -5 } } },
    { id: 'traidor', who: 'Guardia', q: 'Un guerrero fue sorprendido tarareando el himno del Consejo. Jura que «se le pega». Los testigos juran que lo cantaba entero.',
      a: { t: 'Marcarle la oreja con un hierro', res: 'Aullidos, silencio y miradas al suelo. El himno del Consejo no vuelve a sonar.', fx: { r: 6, m: -6 } }, b: { t: 'Que cante el himno del Clan cien veces', res: 'A la vez cincuenta, el guerrero ya canta con rabia. A la ciento, con devoción.', fx: { m: 3, r: -1 } } },
    { id: 'desertor', who: 'Centinela', q: 'Un desertor del Consejo cruzó el hangar con las manos en alto. Pide asilo… y un plato de estofado.',
      a: { t: 'Acogerlo en la cantina', res: 'Cuenta secretos del Consejo a cambio de comida. Son malos secretos, pero la comida es buena.', fx: { m: 2, c: -3, r: -3, $: 120 } }, b: { t: 'Ejecutarlo: los espías no desertan', res: 'Se hace rápido y sin ceremonia. Los guerreros asienten.', fx: { r: 5, m: -5 } } },
    { id: 'abandono', who: 'Guerrero joven', q: 'Un joven guerrero pide marcharse del Clan para criar cabras en un planeta tranquilo. Dice que ya ha matado bastante por hoy.',
      a: { t: 'Dejarlo ir con su hacha', res: 'Se va entre vítores y envidias. Tres más preguntan por las cabras.', fx: { m: 5, r: -5 } }, b: { t: 'Marcarlo a fuego como desertor', res: 'Nadie más pregunta por las cabras.', fx: { r: 7, m: -8 } } },
    { id: 'herrero', who: 'Herrero', q: 'La Forja pide hierro para reparar escudos antes de la próxima batalla. El herrero amenaza con «forjar con lo que sobre»: sus propios dientes.',
      a: { t: 'Entregarle el hierro de la reserva', res: 'Los escudos brillan y el herrero canta a martillazos.', fx: { h: -8, r: 4, m: 2 } }, b: { t: 'Que se las arregle con chatarra', res: 'Los escudos salen torcidos, pero salen. Algunos guerreros miran al Jefe de reojo.', fx: { r: -4, m: -2 } } },
    { id: 'duelo', who: 'Capitana', q: 'Dos capitanes se disputan el mando de la guardia nocturna y ya han desenvainado. Uno tiene razón. El otro, más fuerza.',
      a: { t: 'Dejar que lo resuelvan en la Arena', res: 'La Arena se llena. Uno gana, otro cojea y toda la fortaleza apuesta.', fx: { r: 4, m: 6, c: -3 } }, b: { t: 'Imponer una guardia compartida', res: 'Se odian a turnos. La guardia, curiosamente, funciona mejor.', fx: { r: -3, m: 2 } } },
    { id: 'fuga', who: 'Maquinista', q: 'La Caldera pierde presión y el maquinista pide parar los motores un día entero. Los capitanes dicen que un día es una eternidad.',
      a: { t: 'Parar los motores y reparar', res: 'Un día de silencio raro. La fortaleza respira mejor… y se enfría un poco.', fx: { h: -4, m: 4, c: -2 } }, b: { t: 'Seguir: «el hierro aguanta»', res: 'El hierro aguanta. Las muñecas del maquinista, no tanto.', fx: { r: 4, m: -5 } } },
    { id: 'asilo', who: 'Exiliado', q: 'Un exiliado de otro mundo llama a las Fauces y pide techo. Dice que sabe reparar cualquier cosa que tenga cables. Lleva puesto un cable.',
      a: { t: 'Darle una litera', res: 'Arregla tres consolas y estropea una cuarta con orgullo.', fx: { m: 3, c: -4, h: 3 } }, b: { t: 'Devolverlo al espacio', res: 'La compuerta se cierra. Nadie lo menciona después.', fx: { r: 3, m: -3 } } },
    { id: 'cantina', who: 'Tabernero', q: 'En «El Colmillo» hay una pelea con diecisiete heridos y una mesa menos. El tabernero exige que alguien pague la mesa.',
      a: { t: 'Multar a los peleones', res: 'Pagan a regañadientes. La mesa vuelve… algo más corta.', fx: { $: 180, m: -3 } }, b: { t: 'Unirte a la pelea', res: 'Entras, repartes tres golpes, recibes dos y sales a hombros. La leyenda crece.', fx: { r: 7, m: 6, c: -2 } } },
    { id: 'saqueo', who: 'Capitana de saqueo', q: 'Los exploradores avistan una caravana neutral sin escolta, cargada de grano y herramientas. La capitana pide permiso con una sonrisa.',
      a: { t: 'Autorizar el saqueo', res: 'Vuelven con las bodegas llenas y la conciencia lijera.', fx: { c: 8, h: 6, $: 220, m: -4, r: 3 } }, b: { t: 'Prohibirlo: «no atacamos a quien no lleva armas»', res: 'La capitana escupe. Los mercaderes del Clan murmuran, pero el pueblo aplaude.', fx: { m: 6, r: -4 } } },
    { id: 'entierro', who: 'Anciana', q: 'Una anciana pide enterrar con honores a los caídos de la última escaramuza: pira, canciones y un banquete. Es caro, pero es sagrado.',
      a: { t: 'Concederlo: pira y banquete', res: 'El humo de la pira sube recto. El Clan canta hasta quedarse sin voz.', fx: { c: -8, m: 9, r: 3 } }, b: { t: 'Hacerlo sencillo: un brindis y a la tierra', res: 'Nadie protesta en voz alta. Bastantes lo recordarán.', fx: { m: -4, r: 1 } } },
    { id: 'embajador', who: 'Mercader negro', q: 'Un enviado del mercado negro ofrece un trato: armas del Consejo «caídas de un camión» a cambio de protección en las Fauces.',
      a: { t: 'Aceptar el trato', res: 'Las armas llegan a cajas, con sello oficial borrado a medias.', fx: { $: 320, h: 4, r: -3 } }, b: { t: 'Rechazarlo', res: 'El enviado se marcha ofendido. Los guerreros aprueban con un golpe de escudo.', fx: { r: 4 } } },
    { id: 'segunda', who: 'Capitán', q: 'Un capitán exige el mando de una segunda nave, argumentando que «una sola no basta para mi talento».',
      a: { t: 'Dárselo', res: 'Zarpa feliz. Tres días después ya pide una tercera.', fx: { r: 3, h: -3, m: -1 } }, b: { t: 'Negarlo', res: 'Se marcha rumiando. Los demás capitanes toman nota.', fx: { r: -5, m: 1 } } },
    { id: 'cachorra', who: 'Madre', q: 'Una niña ha robado un hacha de la armería y la ha escondido bajo su cama. Dice que algún día mandará una nave.',
      a: { t: 'Castigarla: el hacha se gana', res: 'Pierde el hacha y gana rencor. La niña promete volver.', fx: { r: 3, m: -3 } }, b: { t: 'Ofrecerle un puesto de aprendiz', res: 'La niña llora de alegría. El armero, de pánico.', fx: { m: 5, r: -2, h: -2 } } },
    { id: 'podrida', who: 'Despensero', q: 'Un cargamento de carne llegó con tres días de retraso y un olor particular. El despensero asegura que «se cura con especias».',
      a: { t: 'Servirla igual, con mucha especia', res: 'La fortaleza entera pasa una noche épica. Nadie se queja… al menos en voz alta.', fx: { c: 12, m: -8 } }, b: { t: 'Tirarla a la caldera', res: 'La caldera ruge de gusto y el almacén queda tristemente vacío.', fx: { c: -4, m: 4, r: 2 } } },
    { id: 'fuego', who: 'Anciano', q: 'Los viejos piden el asiento más cercano al fuego del Salón. Los jóvenes también. Se han tirado pan.',
      a: { t: 'Reservarlo para los veteranos', res: 'Los viejos sonríen con la barriga caliente. Los jóvenes, con envidia.', fx: { m: 3, r: 2 } }, b: { t: 'Que se lo disputen en lucha libre', res: 'Hay costillas rotas y una final emocionante.', fx: { r: 5, m: 2, c: -2 } } },
    { id: 'herido', who: 'Médica', q: 'Quedan medicinas para un solo paciente: un veterano herido de gravedad o un cachorro con fiebre. La médica te mira sin parpadear.',
      a: { t: 'Salvar al veterano', res: 'El veterano se levanta murmurando que lo hubiera aguantado. Los cachorros no olvidan.', fx: { r: 5, m: -4 } }, b: { t: 'Salvar al cachorro', res: 'El cachorro corre por los pasillos esa misma tarde. El veterano lo entiende… casi.', fx: { m: 8, r: -3 } } },
    { id: 'vidente', who: 'Vidente', q: 'Una vidente anuncia, a gritos y a la hora de la cena, que perderemos la próxima batalla. Todos han dejado de comer.',
      a: { t: 'Hacerla callar', res: 'Se hace el silencio. Hay quien sospecha que algo de verdad había.', fx: { r: 3, m: -4 } }, b: { t: 'Escucharla y reforzar el frente', res: 'La vidente demuestra ser una excelente estratega. O tener miedo.', fx: { h: -5, c: -2, m: 3, lv: 1 } } },
    { id: 'frente', who: 'Explorador', q: 'Un explorador trae noticias: el Consejo concentra tropas cerca de nuestras líneas. Aún pueden reforzar el frente… a costa de la despensa.',
      a: { t: 'Reforzar el frente (próxima batalla +10 %)', res: 'Los refuerzos marchan al amanecer cantando. Las ollas, medio vacías.', fx: { h: -5, c: -4, m: 2, lv: 1 } }, b: { t: 'Confiar en los muros', res: 'El Clan duerme tranquilo. Quizá demasiado.', fx: { r: -2, m: 1 } } },
    { id: 'rata', who: 'Despensero', q: 'Las ratas se han comido medio almacén de grano. Se propone quemar el almacén viejo o soltar tres docenas de gatos de caza.',
      a: { t: 'Quemar el almacén viejo', res: 'La limpieza es radical. El grano que quedaba, también.', fx: { c: -10, r: 2 } }, b: { t: 'Soltar los gatos', res: 'Los gatos ganan la guerra, pero se declaran dueños de la fortaleza.', fx: { m: 5, c: 2, h: -1 } } },
    { id: 'trofeo', who: 'Guerrera', q: 'Una guerrera trae el casco de un oficial del Consejo como trofeo y reclama un lugar de honor en el Salón. Otros dicen que lo compró.',
      a: { t: 'Colgarlo en el Salón y premiarla', res: 'El casco luce sobre el fuego. La guerrera se pone roja de orgullo.', fx: { r: 4, m: 5, $: -80 } }, b: { t: 'Exigirle que lo demuestre en la Arena', res: 'Lo demuestra. Y rompe tres costillas por el camino.', fx: { r: 6, m: 2 } } },
    { id: 'tributo', who: 'Cobrador', q: 'Una aldea cercana no ha entregado el tributo de la cosecha. Dicen que la helada se llevó los cultivos. El cobrador sospecha que se llevaron también la vergüenza.',
      a: { t: 'Perdonar la deuda este año', res: 'La aldea te bendice. El cobrador te mira con dolor profesional.', fx: { m: 6, r: -3, c: -2 } }, b: { t: 'Cobrar por la fuerza', res: 'Llegan sacos de grano y miradas torvas. La aldea no olvidará.', fx: { c: 9, m: -7, r: 4 } } },
    { id: 'himno', who: 'Bardo', q: 'El bardo del Clan ha compuesto una balada de ciento cuarenta versos sobre tus proezas. Pide que sea himno oficial. Suena a una mezcla de gaita y gato.',
      a: { t: 'Nombrarlo himno oficial', res: 'Las Fauces entonan los ciento cuarenta versos. Se oye hasta en los hangares.', fx: { m: 4, r: 3, c: -2 } }, b: { t: 'Pedirle que lo acorte a cuatro versos', res: 'El bardo llora en silencio. Cuatro versos, para desgracia suya, gustan mucho más.', fx: { r: 2, m: 2 } } }
  ];
  const CRISIS_CLAN = {
    hambre: { id: 'x_hambre', who: 'Despensero mayor', q: 'LAS DESPENSAS ESTÁN VACÍAS. Los guerreros mastican cuero y miran a las ollas con rencor. Hay que decidir ya.', a: { t: 'Racionar: todos pasan hambre por igual', res: 'El hambre es pareja y silenciosa. Dura, pero nadie se siente traicionado.', fx: { m: -8, r: 2, c: 12 } }, b: { t: 'Saquear la despensa de una aldea vecina', res: 'Los carros vuelven llenos. Nadie pregunta de dónde.', fx: { c: 25, r: 4, m: -7 } } },
    motin: { id: 'x_motin', who: 'Capitán de guardia', q: 'EL RESPETO ESTÁ POR LOS SUELOS. Un cabecilla agita a los guerreros en la cantina: «¡Este Jefe no es de los nuestros!»', a: { t: 'Retar al cabecilla a duelo en la Arena', res: 'Lo derrotas ante todo el Clan. Las miradas vuelven a bajarse.', fx: { r: 22, m: -3 } }, b: { t: 'Repartir ración doble de aguardiente', res: 'La cantina se llena. El motín se ahoga en cerveza.', fx: { r: 10, m: 8, c: -8 } } },
    moral: { id: 'x_moral', who: 'Anciana', q: 'LA MORAL SE HA HUNDIDO. Nadie canta, nadie ríe, los cachorros duermen sin mojar los cuencos. El Clan está apagado.', a: { t: 'Banquete y cantos hasta el amanecer', res: 'Las hogueras vuelven a arder y alguien rompe a cantar. Lo demás viene solo.', fx: { m: 24, c: -14 } }, b: { t: 'Toque de queda y trabajo duro', res: 'El trabajo entretiene, pero no abriga. Se acepta con los dientes apretados.', fx: { m: 10, r: 6, h: 4 } } },
    hierro: { id: 'x_hierro', who: 'Herrero mayor', q: 'SE ACABÓ EL HIERRO. La Forja está fría, los escudos agrietados y el herrero llora sobre el yunque.', a: { t: 'Fundir las estatuas de los antepasados', res: 'Salen cientos de escudos nuevos y una cola de espíritus inquietos.', fx: { h: 26, m: -7, r: -3 } }, b: { t: 'Desmontar blindajes de naves inactivas', res: 'Las naves quedan más ligeras y las bodegas, más pesadas.', fx: { h: 20, r: -5, m: 2 } } }
  };
  const aud = () => { const c = ch(); return c ? c.q : []; };
  function pushProblem(p, who) { const c = ch(); if (!c || !p || c.q.length >= 4) return false; useCfg(); c.q.push({ id: p.id, who: who || p.who + ' ' + cfg().name(), p: p.dyn ? p : undefined }); if (!p.id.startsWith('x_') && !p.dyn) c.seen[p.id] = 1; refreshHudSoon(); UI.toast(cfg().audToast(c.q[c.q.length - 1].who, !!p.dyn), 5200); A.play('ok'); return true; }
  C.pushProblem = pushProblem;
  C.nextProblem = function () {
    useCfg(); const c = ch(); if (!c) return null; const g = cfg(); if (g.gen && Math.random() < g.genP) return g.gen(); let pool = POOL.filter(p => !c.seen[p.id] && !c.q.some(q => q.id === p.id)); if (!pool.length) { c.seen = {}; pool = POOL.filter(p => !c.q.some(q => q.id === p.id)); } return pool[(Math.random() * pool.length) | 0];
  };
  const find = id => { useCfg(); return POOL.find(p => p.id === id) || Object.values(CRISIS).find(p => p.id === id); };
  C.find = find;
  const FXN = { get m() { return cfg().stats[0]; }, get r() { return cfg().stats[1]; }, get c() { return cfg().stats[2]; }, get h() { return cfg().stats[3]; }, $: '¢' };
  const canPay = fx => !fx.$ || fx.$ >= 0 || (G.cart && G.cart.coins >= -fx.$);
  function applyFx(fx) {
    const c = ch(), st = c.st, out = [];
    for (const k in fx) { if (k === 'lv') { c.levy = 1; out.push('Próxima batalla reforzada'); continue; } const v = fx[k]; if (k === '$') { if (G.cart) G.cart.coins = Math.max(0, G.cart.coins + v); } else st[{ m: 'moral', r: 'respeto', c: 'comida', h: 'hierro' }[k]] = cl(st[{ m: 'moral', r: 'respeto', c: 'comida', h: 'hierro' }[k]] + v, 0, 100); out.push(FXN[k] + ' ' + (v > 0 ? '+' : '') + v); }
    return out;
  }
  function decide(which) {
    const c = ch(), cur = c.q[0]; if (!cur || C.last) return; const p = cur.p || find(cur.id); if (!p) { c.q.shift(); return rerender(); }
    const o = which === 'a' ? p.a : p.b; if (!canPay(o.fx)) { UI.toast('No tienes monedas suficientes para eso.', 2400); A.play('error'); return; }
    const eff = applyFx(o.fx); c.q.shift(); c.done++; C.last = { who: cur.who, q: p.q, pick: o.t, res: o.res, eff }; c.log.unshift(cur.who + ' · ' + o.t); if (c.log.length > 10) c.log.length = 10; W.S.log.push('Audiencia: ' + o.t); A.play('ok'); C.refreshHud(); rerender();
  }

  // ============================================================
  //  GOBIERNO: jornadas (economía) y bonus de guerra
  // ============================================================
  function guerraShips() { const c = ch(); return c ? Math.min(4, Object.values(c.ships).filter(r => r === 'guerra').length) : 0; }
  W.chiefMods = function (sd, consume) {
    if (!isChief() || sd !== side()) return { tix: 1, hp: 1 }; useCfg(); const c = ch(), s = STRATS[c.strat] ? STRATS[c.strat][2] : { tix: 0, hp: 0 };
    const tix = cl(1 + 0.04 * guerraShips() + s.tix + (c.st.respeto - 50) / 400 + (c.levy ? 0.10 : 0), 0.85, 1.6), hp = cl(1 + s.hp + (c.st.moral - 50) / 500, 0.9, 1.4);
    if (consume && c.levy) c.levy = 0; return { tix, hp };
  };
  function tick() {
    const g = useCfg(), c = ch(), st = c.st, lines = [];
    for (const sh of SHIPS) {
      const r = c.ships[sh.id];
      if (r === 'cultivo') st.comida += 5; else if (r === 'forja') st.hierro += 4; else if (r === 'guerra') st.hierro -= 2;
      else if (r === 'saqueo') { const loot = 40 + ((Math.random() * 40) | 0); if (Math.random() < 0.12) { st.respeto -= 3; st.moral -= 2; lines.push(g.raidFail(sh.name.split(' ')[0])); } else { if (G.cart) G.cart.coins += loot; st.comida += 1; st.moral += 1; } }
      else if (r === 'patrulla') { st.respeto += 1.5; st.moral += 1; }
    }
    st.comida -= 3; st.hierro -= 1.5; st.respeto -= 0.5; st.moral += st.comida < 25 ? -4 : st.comida > 70 ? 1 : 0;
    if (G.cart) G.cart.coins += Math.round(10 + st.moral * 0.4);   // diezmo
    for (const k in st) st[k] = cl(st[k], 0, 100);
    // crisis cuando algo toca fondo
    for (const [k, key] of [['hambre', 'comida'], ['motin', 'respeto'], ['moral', 'moral'], ['hierro', 'hierro']]) if (st[key] <= 0 && !c.q.some(q => q.id === CRISIS[k].id)) { pushProblem(CRISIS[k], CRISIS[k].who); break; }
    if (lines.length) UI.toast(lines.join(' · '), 4200);
  }
  function govern(dt) {
    if (G.state !== 'play' || G.busy) return; const c = ch(); c.t = (c.t || 0) + dt;
    c.tickT -= dt; if (c.tickT <= 0) { c.tickT = 90; tick(); if (C.open) rerender(); }
    c.audT -= dt; if (c.audT <= 0) { c.audT = 110 + Math.random() * 90; if (c.q.length < 3) { const p = C.nextProblem(); if (p) pushProblem(p); } }
    if (c.offCd > 0) c.offCd -= dt; for (const k in c.dcd) if (c.dcd[k] > 0) c.dcd[k] -= dt;
    if (c.exp) { c.exp.t -= dt; if (c.exp.t <= 0) expEnd(); else if (C.open && c.tab === 'guerra' && (c.exp.rr = (c.exp.rr || 0) + dt) > 5) { c.exp.rr = 0; rerender(); } }
  }

  // ---------- IR A LA GUERRA: mandas a tus fuerzas a un frente abierto y, pasado el tiempo de una batalla, sabes si ganaste ----------
  const EXP_T = 150;
  function winChance() {
    const c = ch(), m = W.chiefMods(side()); const s = c.st;
    return cl(0.36 + (m.tix - 1) * 0.9 + (m.hp - 1) * 0.7 + (s.moral - 50) / 400 + (s.respeto - 50) / 500 + (s.hierro - 50) / 600 + (s.comida < 15 ? -0.1 : 0), 0.12, 0.88);
  }
  C.winChance = winChance;
  function warPlanets() { const S = W.S; return PLANETS.filter(p => W.statusOf(p.id) === 'war' && !(S.final && S.final.pid === p.id)); }
  function expEnd() {
    const c = ch(), e = c.exp; c.exp = null; if (!e) return; useCfg(); const S = W.S, nm = (PLANET_BY_ID[e.pid] || { name: e.pid }).name;
    if (W.statusOf(e.pid) !== 'war' || S.final) { c.log.unshift('Expedición a ' + nm + ': el frente ya estaba resuelto'); UI.toast('Tus fuerzas regresan de ' + nm + ': el frente ya se había resuelto sin ellas.', 4800); if (C.open) rerender(); return; }
    const win = Math.random() < e.p, sd = side(), m = W.chiefMods(sd, true);
    const fx = win ? { m: 4, r: 3, h: -3 } : { m: -6, r: -3, h: -8, c: -3 }; const eff = applyFx(fx); c.log.unshift('Guerra en ' + nm + ': ' + (win ? 'VICTORIA' : 'DERROTA')); if (c.log.length > 10) c.log.length = 10; W.S.log.push('Guerra en ' + nm + ': ' + (win ? 'victoria' : 'derrota'));
    W.onBattleEnd(e.pid, 'cmd', win ? sd : W.enemyOf(sd), { player: false });
    A.play(win ? 'ok' : 'error'); const f = S.front[e.pid], st = W.statusOf(e.pid);
    W.modal({ title: win ? 'VICTORIA EN ' + nm.toUpperCase() : 'DERROTA EN ' + nm.toUpperCase(), sub: 'Informe del frente · ' + Math.round(e.p * 100) + ' % de probabilidad de victoria', html: `<p>${win ? `<b style="color:#6adc7a">«¡Hemos vencido!»</b> Tus fuerzas ${cfg().us} barrieron las líneas enemigas en ${esc(nm)}. ${st === sd ? 'El planeta cae en vuestro poder.' : 'El frente avanza a vuestro favor.'}` : `<b style="color:#ff9a6a">«Hemos sido rechazados.»</b> El enemigo resistió en ${esc(nm)} y las bajas han sido graves. ${st === W.enemyOf(sd) ? 'El planeta ha caído en manos enemigas.' : 'El frente retrocede.'}`}</p><p><span class="tag">${eff.map(esc).join(' · ')}</span></p><p style="color:var(--dim)">Mejores naves de guerra, estrategia, moral y respeto aumentan las posibilidades en la próxima.</p>`, buttons: [{ t: 'ENTENDIDO', cls: 'clan', f: () => W.closeModal() }] });
    C.refreshHud();
  }
  C.expEnd = expEnd;

  // ============================================================
  //  PANEL DEL JEFE (K)
  // ============================================================
  const DECREES_CLAN = [
    { id: 'banquete', n: 'Banquete en el asado', d: 'Un jabalí entero para todos. Provisiones -18 · Moral +18 · Respeto +4', cd: 160, fx: { c: -18, m: 18, r: 4 } },
    { id: 'guardia', n: 'Doblar la guardia', d: 'Más hachas en los pasillos. Hierro -8 · Respeto +10 · Moral -3', cd: 160, fx: { h: -8, r: 10, m: -3 } },
    { id: 'leva', n: 'Leva de cachorros', d: 'Reclutas jóvenes al frente. Próxima batalla +10 % de fuerzas · Provisiones -6 · Moral -5', cd: 200, fx: { c: -6, m: -5, lv: 1 } },
    { id: 'botin', n: 'Repartir el botín', d: 'Monedas para todos. Cuesta 300 ¢ · Moral +15 · Respeto +5', cd: 150, fx: { $: -300, m: 15, r: 5 } },
    { id: 'tributo', n: 'Recaudar tributo', d: 'Pasar el cobrador por las aldeas. +220 ¢ · Moral -8 · Respeto -3', cd: 170, fx: { $: 220, m: -8, r: -3 } },
    { id: 'duelo', n: 'Duelos de honor en la Arena', d: 'Espectáculo de sangre. Respeto +8 · Moral +6 · Provisiones -4', cd: 150, fx: { r: 8, m: 6, c: -4 } }
  ];
  // ---------- configuración del Clan (el Consejo registra la suya en council_chief.js) ----------
  C.CFG.clan = {
    title: 'Jefe', of: 'del Jefe', of2: 'del Clan Sertitniev', us: 'del Clan', enemyWorld: 'del Consejo', panel: 'TRONO DEL JEFE', rank: 'Jefe del Clan', gear: 'Jefatura del Clan', audTab: 'AUDIENCIA', fleet: 'La flota del Clan',
    stats: ['MORAL', 'RESPETO', 'PROVISIONES', 'HIERRO'], ships: SHIPS_CLAN, roles: ROLES_CLAN, strats: STRATS_CLAN, decrees: DECREES_CLAN, pool: POOL_CLAN, crisis: CRISIS_CLAN,
    idle: 'Nadie reclama tu atención. Descansa, Jefe: tus vasallos volverán con sus problemas más pronto que tarde. Mientras, organiza las naves o la guerra.',
    name: () => K.makeName(Math.random), raidFail: n => n + ' vuelve con las bodegas vacías y tres heridos',
    audToast: (who) => 'AUDIENCIA: ' + who + ' pide justicia al Jefe. Pulsa K.',
    base: { Cruel: { moral: 38, respeto: 76, comida: 55, hierro: 55 }, Justo: { moral: 76, respeto: 42, comida: 58, hierro: 50 }, Glorioso: { moral: 55, respeto: 58, comida: 38, hierro: 60 } },
    ships0: { def: { fauces: 'cultivo', colmillo: 'saqueo', ceniza: 'guerra', alba: 'forja', rompe: 'patrulla' }, Glorioso: { fauces: 'cultivo', colmillo: 'saqueo', ceniza: 'guerra', alba: 'guerra', rompe: 'patrulla' } },
    strat0: { def: 'muro', Glorioso: 'asalto' }, gold: { def: 1500, Glorioso: 2400 },
    enlist(S, L, was) { S.clanBan = false; S.side = 'clan'; if (!was) { L.S.fugitive = true; L.S.heat = Math.max(L.S.heat, 200); L.lastCrime = L.t; L.crime('treason', 0); } else L.S.fugitive = true; }
  };
  function meter(lab, v, col) { return `<div style="flex:1 1 130px;min-width:120px"><div style="font:600 11px var(--f1);letter-spacing:.14em;color:var(--dim);display:flex;justify-content:space-between"><span>${lab}</span><b style="color:${col}">${Math.round(v)}</b></div><div style="height:7px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden;margin-top:3px"><div style="width:${cl(v, 0, 100)}%;height:100%;background:${col}"></div></div></div>`; }
  function head() {
    const c = ch(), st = c.st, g = cfg(), L = g.stats, col = v => v < 22 ? '#ff5a4a' : v < 45 ? '#ffc04a' : '#6adc7a';
    return `<div style="display:flex;gap:12px;flex-wrap:wrap;margin:2px 0 8px">${meter(L[0], st.moral, col(st.moral))}${meter(L[1], st.respeto, col(st.respeto))}${meter(L[2], st.comida, col(st.comida))}${meter(L[3], st.hierro, col(st.hierro))}</div>
      <div class="top"><span>${g.title.toUpperCase()} <b>${esc(c.epi.toUpperCase())}</b> · ${c.done} decisiones</span><span><b>${G.cart ? G.cart.coins : 0} ¢</b> · Audiencias en espera: <b>${c.q.length}</b></span></div>`;
  }
  function tabs() {
    const c = ch(), T = [['aud', cfg().audTab + (c.q.length ? ' (' + c.q.length + ')' : '')], ['naves', 'NAVES'], ['guerra', 'GUERRA'], ['decretos', 'DECRETOS'], ['crono', 'CRÓNICA']];
    return `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px">${T.map(([k, t]) => `<span class="btn2 ${c.tab === k ? 'clan' : ''}" data-t="${k}">${t}</span>`).join('')}</div>`;
  }
  function tabAud() {
    const c = ch();
    if (C.last) { const L = C.last; return `<h4>Veredicto</h4><div class="row"><span class="nm"><b>${esc(L.who)}</b><small>${esc(L.q)}</small></span></div><p>Decides: <b style="color:#ffcf8a">${esc(L.pick)}</b></p><p style="color:var(--dim);font-style:italic">${esc(L.res)}</p><p><span class="tag">${L.eff.map(esc).join(' · ')}</span></p><p><span class="btn2 clan" data-a="next">${c.q.length ? 'SIGUIENTE AUDIENCIA' : 'CERRAR AUDIENCIAS'}</span></p>`; }
    if (!c.q.length) return `<h4>Audiencias</h4><p>${cfg().idle}</p>`;
    const cur = c.q[0], p = cur.p || find(cur.id); if (!p) { c.q.shift(); return tabAud(); }
    const btn = (k, o) => `<div class="row"><span class="nm"><b>${k === 'a' ? 'A' : 'B'} · ${esc(o.t)}</b></span><span class="rt"><span class="btn2 ${canPay(o.fx) ? 'clan' : 'off'}" data-a="opt" data-v="${k}">ELEGIR</span></span></div>`;
    return `<h4>${esc(cur.who)} solicita audiencia</h4><p>${esc(p.q)}</p><p style="color:var(--dim)">Decide con cabeza: cada opción tiene su precio.</p>${btn('a', p.a)}${btn('b', p.b)}<p><span class="btn2" data-a="talk">ATENDER HABLANDO CON ÉL</span></p>`;
  }
  function tabNaves() {
    const c = ch(); let h = `<h4>${cfg().fleet}</h4><p style="color:var(--dim)">Asigna a cada nave su tarea; la jornada dura 90 s. La estrategia de guerra y las provisiones salen de aquí.</p>`;
    h += SHIPS.map(sh => { const r = c.ships[sh.id]; return `<div class="row"><span class="nm"><b>${sh.name}</b><small>${esc(ROLES[r][1])}</small></span><span class="rt"><span class="pr">${ROLES[r][0]}</span><span class="btn2" data-a="role" data-v="${sh.id}">CAMBIAR ▸</span></span></div>`; }).join('');
    return h + `<p style="color:var(--dim)">Naves en GUERRA: <b>${guerraShips()}</b> → +${guerraShips() * 4} % de fuerzas ${cfg().us} en cada batalla.</p>`;
  }
  function tabGuerra() {
    const c = ch(), mods = W.chiefMods(side()); let h = `<h4>Estrategia de guerra</h4><p style="color:var(--dim)">Fuerzas ${cfg().us} en batalla: <b>+${Math.round((mods.tix - 1) * 100)} %</b> tickets · <b>+${Math.round((mods.hp - 1) * 100)} %</b> vida${c.levy ? ' · <b style="color:#ffcf8a">leva lista</b>' : ''}.</p>`;
    h += Object.keys(STRATS).map(k => `<div class="row"><span class="nm"><b>${STRATS[k][0]}${c.strat === k ? ' ✓' : ''}</b><small>${esc(STRATS[k][1])}</small></span><span class="rt"><span class="btn2 ${c.strat === k ? 'off' : 'clan'}" data-a="strat" data-v="${k}">ADOPTAR</span></span></div>`).join('');
    const wp = warPlanets(), ch0 = Math.round(winChance() * 100);
    h += `<h4>Ir a la guerra</h4>` + (c.exp ? `<p>Tus fuerzas combaten en <b>${esc((PLANET_BY_ID[c.exp.pid] || { name: c.exp.pid }).name)}</b>. Volverán con noticias en <b>${Math.max(0, Math.ceil(c.exp.t))} s</b>.</p>` : wp.length ? `<p style="color:var(--dim)">Elige un frente abierto y envía a tus fuerzas. La batalla dura unos ${EXP_T} s y después sabrás si ganaste o perdiste. Hay azar, pero tus naves de GUERRA, la estrategia, la moral y el respeto suben las probabilidades: ahora <b style="color:#ffcf8a">${ch0} %</b>. Cuesta hierro 8 · provisiones 5.</p>` + wp.map(p => `<div class="row"><span class="nm"><b>${esc(p.name)}</b><small>Frente abierto${W.S.front[p.id] ? ' · ' + W.S.front[p.id].council + ' (Consejo) / ' + W.S.front[p.id].clan + ' (Clan)' : ''}</small></span><span class="rt"><span class="btn2 ${c.st.hierro >= 8 && c.st.comida >= 5 ? 'clan' : 'off'}" data-a="go" data-v="${p.id}">IR A LA GUERRA</span></span></div>`).join('') : `<p>No hay ninguna batalla abierta. Ordena una ofensiva aquí abajo o espera a que el enemigo ataque.</p>`);
    const prot = G.cart ? G.cart.PROTECTED : {}, S = W.S, nWar = PLANETS.filter(p => W.statusOf(p.id) === 'war').length, can = !S.final && !S.over && nWar < 5 && c.offCd <= 0;
    const tg = PLANETS.filter(p => W.statusOf(p.id) === W.enemyOf(side()) && !prot[p.id]).slice(0, 8);
    h += `<h4>Ordenar una ofensiva (hierro 12 · provisiones 6)</h4>` + (S.final || S.over ? `<p>La guerra ya está en su recta final.</p>` : tg.length ? `<p style="color:var(--dim)">${c.offCd > 0 ? 'Los guerreros aún se están reponiendo: ' + Math.ceil(c.offCd) + ' s.' : nWar >= 5 ? 'Ya hay ' + nWar + ' frentes abiertos: gana alguna batalla antes de abrir otro.' : 'Elige el mundo ' + cfg().enemyWorld + ' que atacará la flota. Se abrirá un frente allí.'}</p>` + tg.map(p => `<div class="row"><span class="nm"><b>${esc(p.name)}</b><small>Mundo ${cfg().enemyWorld}</small></span><span class="rt"><span class="btn2 ${can && c.st.hierro >= 12 && c.st.comida >= 6 ? 'clan' : 'off'}" data-a="atk" data-v="${p.id}">ATACAR</span></span></div>`).join('') : `<p>No quedan mundos atacables ${cfg().enemyWorld}.</p>`);
    return h;
  }
  function tabDecretos() {
    const c = ch(); return `<h4>Decretos ${cfg().of}</h4><p style="color:var(--dim)">Órdenes inmediatas con enfriamiento.</p>` + DECREES.map(d => { const cd = c.dcd[d.id] || 0, ok = cd <= 0 && canPay(d.fx); return `<div class="row"><span class="nm"><b>${d.n}</b><small>${esc(d.d)}</small></span><span class="rt">${cd > 0 ? `<span class="pr">${Math.ceil(cd)} s</span>` : ''}<span class="btn2 ${ok ? 'clan' : 'off'}" data-a="dec" data-v="${d.id}">DECRETAR</span></span></div>`; }).join('');
  }
  function tabCrono() {
    const c = ch(); return `<h4>Crónica de tu reinado</h4>` + (c.log.length ? c.log.map(l => `<div class="row"><span class="nm">${esc(l)}</span></div>`).join('') : `<p>Aún no has tomado ninguna decisión.</p>`) + `<p style="color:var(--dim)">${cfg().title} desde hace ${Math.round((c.t || 0) / 60)} min de juego.</p>`;
  }
  function body() { useCfg(); const c = ch(); return head() + tabs() + ({ aud: tabAud, naves: tabNaves, guerra: tabGuerra, decretos: tabDecretos, crono: tabCrono }[c.tab] || tabAud)(); }
  function rerender() { if (C.open && isChief()) W.setModalContent({ html: body() }); }
  function wire(m) {
    m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { ch().tab = b.dataset.t; C.last = null; A.play('click'); rerender(); });
    m.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a, v = b.dataset.v, c = ch(); useCfg(); if (b.classList.contains('off')) return;
      if (a === 'opt') decide(v);
      else if (a === 'next') { C.last = null; rerender(); }
      else if (a === 'talk') { W.closeModal(); setTimeout(() => C.talk && C.talk.start(false), 250); }
      else if (a === 'role') { const i = ROLE_IDS.indexOf(c.ships[v]), sh = SHIPS.find(s => s.id === v); let k = i; do { k = (k + 1) % ROLE_IDS.length; } while (sh.no && sh.no.includes(ROLE_IDS[k])); c.ships[v] = ROLE_IDS[k]; A.play('click'); rerender(); }
      else if (a === 'strat') { c.strat = v; c.log.unshift('Estrategia: ' + STRATS[v][0]); A.play('ok'); rerender(); }
      else if (a === 'go') { if (c.exp || c.st.hierro < 8 || c.st.comida < 5 || W.statusOf(v) !== 'war') return; c.st.hierro -= 8; c.st.comida -= 5; const p = winChance(); c.exp = { pid: v, t: EXP_T, p }; const nm = (PLANET_BY_ID[v] || { name: v }).name; c.log.unshift('Fuerzas enviadas a ' + nm); UI.toast('A LA GUERRA · Tus fuerzas marchan sobre ' + nm.toUpperCase() + '. Probabilidad de victoria: ' + Math.round(p * 100) + ' %.', 6000); A.play('warpend'); C.refreshHud(); rerender(); }
      else if (a === 'atk') { if (c.st.hierro < 12 || c.st.comida < 6 || c.offCd > 0) return; c.st.hierro -= 12; c.st.comida -= 6; c.offCd = 300; W.setStatus(v, 'war'); W.S.log.push('Ofensiva ordenada sobre ' + v); c.log.unshift('Ofensiva sobre ' + (PLANET_BY_ID[v] || { name: v }).name); UI.toast('OFENSIVA · La flota ' + cfg().us + ' ataca ' + (PLANET_BY_ID[v] || { name: v }).name.toUpperCase() + '. Hay batalla abierta.', 6500); A.play('warpend'); rerender(); }
      else if (a === 'dec') { const d = DECREES.find(x => x.id === v); if (!d || (c.dcd[v] || 0) > 0 || !canPay(d.fx)) return; applyFx(d.fx); c.dcd[v] = d.cd; c.log.unshift('Decreto: ' + d.n); UI.toast('DECRETO · ' + d.n, 2800); A.play('ok'); rerender(); }
    });
  }
  C.openPanel = function (tab) {
    if (!isChief() || G.busy || G.state !== 'play') return false; const c = ch(); C.last = null; c.tab = tab || (c.q.length ? 'aud' : (c.tab && c.tab !== 'aud' ? c.tab : 'naves'));
    const ok = W.modal({ title: cfg().panel, sub: cfg().title + ' ' + esc(c.epi) + ' ' + cfg().of2, html: body(), keys: ['KeyK'], foot: 'K / Esc: cerrar', onRender: wire, onClose: () => { C.open = false; C.last = null; } });
    if (ok) C.open = true; return ok;
  };
  window.addEventListener('keydown', e => {
    if (e.code !== 'KeyK' || e.repeat || !isChief() || G.state !== 'play' || G.busy || UI.mapOpen || UI.arcadeOn || UI.dialogOpen) return;
    if (C.talk && C.talk.onK()) return;   // con audiencias pendientes, K las atiende hablando
    C.openPanel();
  });

  // ============================================================
  //  HUD, rango, diario y guardado
  // ============================================================
  let hud = null, hudSoon = 0;
  function refreshHudSoon() { hudSoon = 0.05; }
  C.refreshHud = function () {
    if (!hud) { const st = document.createElement('style'); st.textContent = '#chiefHud{position:absolute;left:26px;top:100px;z-index:5;font-family:var(--f1);font-size:12px;letter-spacing:.18em;color:#ffd890;background:rgba(40,14,6,.78);border:1px solid #ffb04a;border-radius:5px;padding:5px 12px;text-shadow:0 0 8px #000;pointer-events:none}#chiefHud b{color:#ffcf8a}#chiefHud.hidden{display:none}#chiefHud.pulse{animation:chiefP 1.2s infinite}@keyframes chiefP{50%{box-shadow:0 0 14px #ffb04a}}'; document.head.appendChild(st); hud = document.createElement('div'); hud.id = 'chiefHud'; hud.className = 'hidden'; ($('hud') || document.body).appendChild(hud); }
    const on = isChief(); hud.classList.toggle('hidden', !on); if (!on) return; const c = ch(); hud.classList.toggle('pulse', c.q.length > 0);
    hud.innerHTML = cfg().title.toUpperCase() + ' ' + esc(c.epi.toUpperCase()) + ' · AUDIENCIAS <b>' + c.q.length + '</b> · <b>K</b>';
  };
  (function patchWar() {
    const rn = W.rankName; W.rankName = function () { return isChief() ? cfg().rank : rn.apply(this, arguments); };
    const gh = W.gearHTML; W.gearHTML = function () {
      let h = ''; const S = W.S;
      if (isChief()) { const c = ch(), g = cfg(); h += `<h4>${g.gear}</h4><div class="row"><span class="nm"><b style="color:#ffcf8a">${g.title} ${esc(c.epi)}</b><small>${g.stats[0]} ${Math.round(c.st.moral)} · ${g.stats[1]} ${Math.round(c.st.respeto)} · ${g.stats[2]} ${Math.round(c.st.comida)} · ${g.stats[3]} ${Math.round(c.st.hierro)}</small></span><span class="rt"><span class="pr">${c.q.length} audiencias · K</span></span></div>`; }
      else if (S.clanBan) h += `<h4>Proscrito del Clan</h4><div class="row"><span class="nm"><b style="color:#ff9a6a">Las Fauces están cerradas</b><small>Mataste a uno de los suyos. Solo derribando al Jefe se borra una deuda así… y no te dejarán acercarte.</small></span></div>`;
      return h + (gh ? gh.apply(this, arguments) : '');
    };
    const u0 = W.update; W.update = function (dt) { u0.apply(this, arguments); C.update(dt); };
    const im = W.importState; W.importState = function () { const r = im.apply(this, arguments); C.alarmT = 0; C.last = null; C.refreshHud(); return r; };
    const rs = W.reset; W.reset = function () { const r = rs.apply(this, arguments); C.alarmT = 0; C.last = null; C.refreshHud(); return r; };
  })();
  C.update = function (dt) {
    const S = W.S;
    if (hudSoon > 0) { hudSoon -= dt; if (hudSoon <= 0) C.refreshHud(); }
    if (!hud) C.refreshHud();
    if (isChief()) govern(dt);
    if (inClan()) {
      if (C.alarmT > 0 && !G.busy) { C.alarmT -= dt; if (C.alarmT <= 0) calm(); else checkCapture(dt); }
      if (C.burning) { Pl.worldPos.set(0, C.burnY != null ? C.burnY : 0.95, HZ + 1.7); Pl.vel.set(0, 0, 0); Pl.vy = 0; Pl.yaw = 0; Pl.pitch = C.burnPitch != null ? C.burnPitch : 0.05; burnFx(cl(C.burnT / 8, 0.1, C.fxMax != null ? C.fxMax : 0.5)); }
    } else { C.alarmT = 0; C.grab = 0; }
    if (C.honor > 0) C.honor -= dt;
    // la corte se arrodilla ante el Jefe / Emperador cuando pasa cerca (o durante la coronación)
    if (isChief() && !C.crowning && Pl.where === 'outside' && G.world && G.world.kind === side() && !C.seated) for (const n of npcs()) { if (!isFolk(n) || n.dead || n.hostile || n === (C.talk && C.talk.vassal) || n._counselor || n.talking) continue; const near = Math.hypot(n.pos.x - Pl.worldPos.x, n.pos.z - Pl.worldPos.z) < 4.5; const want = C.honor > 0 || near ? 1 : 0; if (n.kneelTo !== want) { n.kneelTo = want; if (want) n.kneelDelay = Math.random() * 0.6; } if (want && near) { const ty = Math.atan2(Pl.worldPos.x - n.pos.x, Pl.worldPos.z - n.pos.z); n.yaw += (((ty - n.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 4); } }
    if (C.lux) C.lux.update(dt); if (C.talk) C.talk.update(dt);
  };

  // ============================================================
  //  DEPURACIÓN
  // ============================================================
  if (W.dbg) Object.assign(W.dbg, {
    cchief: v => { W.S.clanBan = false; C.crowning = true; v = decodeURIComponent(v || 'Justo'); const sd = C.CFG.council && C.CFG.council.base[v] ? 'council' : 'clan'; C.crownAs(sd, v); console.log('DBGCCHIEF', isChief(), side(), JSON.stringify(ch().st)); },
    cunchief: () => { W.S.chief = null; C.refreshHud(); console.log('DBGCUNCHIEF'); },
    cban: v => { W.S.clanBan = v !== '0'; console.log('DBGCBAN', W.S.clanBan); },
    ckill: v => { const c = CI.spots.clanChief; if (!c) return console.log('DBGCKILL none'); c.untouchable = false; c.hurt(9999, Pl.worldPos, 'player'); console.log('DBGCKILL', c.dead, C.crowning); },
    cmurder: () => { const n = npcs().find(x => x.clanType === 'guerrero' && !x.dead); if (!n) return console.log('DBGCMURDER none'); n.hurt(9999, Pl.worldPos, 'player'); console.log('DBGCMURDER', n.name, W.S.clanBan, C.alarmT); },
    ccap: () => { C.capture(); console.log('DBGCCAP', C.capturing); },
    cpanel: v => { console.log('DBGCPANEL', C.openPanel(v || undefined)); },
    caud: v => { const p = v ? find(v) : C.nextProblem(); console.log('DBGCAUD', p && p.id, pushProblem(p)); },
    cgo: v => { const a = String(v || '').split('/'), id = a[0] || (PLANETS[0] && PLANETS[0].id); if (W.statusOf(id) !== 'war') W.setStatus(id, 'war'); ch().exp = { pid: id, t: +a[1] || 1, p: winChance() }; console.log('DBGCGO', id, ch().exp.p.toFixed(2)); },
    cdecide: v => { decide(v || 'a'); },
    ctick: () => { tick(); console.log('DBGCTICK', JSON.stringify(ch().st)); },
    cstate: () => console.log('DBGCSTATE', JSON.stringify({ ban: W.S.clanBan, chief: W.S.chief, alarm: C.alarmT, side: W.S.side, burning: C.burning, kneel: npcs().filter(n => n.kneel > 0.5).length, kto: npcs().filter(n => n.kneelTo).length, crowning: C.crowning, vis: npcs().filter(n => n.clanType && n.mesh.visible).length })),
    cknee: v => { kneelAll(v !== '0', 0.3); console.log('DBGCKNEE', npcs().filter(n => n.kneelTo).length); },
    cnear: () => { const n = npcs().filter(x => x.clanType === 'guerrero' && !x.dead); const o = n[0]; if (o) { Pl.worldPos.set(o.pos.x + 1.0, 0, o.pos.z + 1.0); } console.log('DBGCNEAR', o && o.name); },
    csleep: v => sleep(+v || 1000),
    cclick: v => { const a = String(v).split('/'); const e = document.querySelector('#warModal [' + (a[0] === 't' ? 'data-t="' + a[1] + '"' : 'data-a="' + a[0] + '"' + (a[1] ? '][data-v="' + a[1] + '"' : '')) + ']'); console.log('DBGCCLICK', v, !!e); e && e.click(); },
    cdbg: () => { const a = npcs().filter(n => n.clanType && n.mesh.visible).slice(0, 4); console.log('DBGCDBG', a.map(n => [n.name, n.kneelTo, n.kneelDelay && n.kneelDelay.toFixed(2), n.kneel, n.dead, typeof n.animate, n.animate === G.cnpc.CN.prototype.animate, !!(n.B && n.B.R && n.B.R.shins)].join('|')).join(' ;; ')); },
    cpitch: v => { C.burnPitch = +v; },
    cfx: v => { const a = String(v).split('/'); C.fxMax = +a[0]; if (a[1] != null) C.burnY = +a[1]; },
    carm: () => { C.alarm(null); console.log('DBGCARM', npcs().filter(n => n.armed && n.hostile).length); }
  });
  C.decide = decide;
  Object.assign(C, { applyFx, canPay, npcs, kneelAll, rerender, cl, useCfg, cfg, sleep, kneelOn: kneelAll });
  return C;
})();
