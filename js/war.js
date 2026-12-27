/* ============================================================
   NINPHADORAH — war.js
   LA GUERRA ENTRE EL CONSEJO Y EL CLAN SERTITNIEV.
   · Qué planetas controla cada bando (y cuáles están en guerra).
   · Alistarse en un bando (Consejo o Clan): quien se alista queda como
     FUGITIVO del otro (el Consejo te busca con la ley de siempre; el
     Clan te persigue con saqueadores y sus campamentos te atacan).
   · Rango, bajas, victorias; el frente de cada planeta en guerra.
   · Diario de guerra (tecla J): bando, rango, equipo, mapa de frentes.
   Las batallas en sí están en war_battle.js; el mercado negro y los
   cascos especiales en war_market.js.
   ============================================================ */
'use strict';

G.war = (function () {
  const W = {}, F = G.fly, Pl = G.player, V = THREE.Vector3;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/</g, '&lt;');
  const planetName = id => (PLANET_BY_ID[id] || { name: id }).name;

  // ---------- reparto inicial de planetas ----------
  // Todo lo que no figura aquí es del Consejo (incluidas las reservas protegidas).
  W.DEFAULT = { ignis: 'clan', ferrum: 'clan', pyros: 'clan', gravitas: 'clan', umbra7: 'clan', kharak: 'clan', aurelia: 'war', crystallis: 'war', vespera: 'war', gemina: 'war', zefiria: 'war', harmonia: 'war' };
  W.INITIAL = Object.keys(W.DEFAULT).filter(id => W.DEFAULT[id] === 'war');   // los frentes que hay que resolver antes de la batalla final
  W.BOSS = { council: 'Emperador Valerius', clan: 'Yelena Hacha Doble' };
  W.NEED_WINS = 1;     // batallas ganadas seguidas en un planeta para tomarlo
  const fresh = () => ({
    side: null, kills: 0, wins: 0, pts: 0, stat: {}, front: {}, resolved: {},
    gear: { owned: {}, helmet: null, cap: 0, items: { inhib: 0, horn: 0, kit: 0 } },
    cloakT: 0, grudge: { council: 0, clan: 0 }, offT: 540, log: [], fought: {}, final: null, over: null, clanBan: false, chief: null, hs: null
  });
  W.S = fresh();
  W.reset = function () { W.warshipOn = false; W.S = fresh(); W.clearHunters(); if (W.huntBox) W.huntBox.classList.add('hidden'); applyGear(); };
  W.statusOf = id => (W.S.stat[id] || W.DEFAULT[id] || 'council');
  W.worldStatus = w => (w && w.kind === 'planet' && w.def) ? W.statusOf(w.def.id) : null;
  W.enemyOf = s => s === 'council' ? 'clan' : 'council';
  W.SIDE = { council: { name: 'Consejo Intergaláctico', short: 'CONSEJO', col: '#5aa8ff', col2: '#ffe08a' }, clan: { name: 'Clan Sertitniev', short: 'CLAN', col: '#ff7a3a', col2: '#ffcf8a' } };

  // ---------- rangos ----------
  const RANKS = { council: ['Recluta', 'Soldado', 'Sargento', 'Capitán', 'Comandante'], clan: ['Cachorro', 'Guerrero', 'Rompehuesos', 'Capitán de Hacha', 'Jarl de Guerra'] };
  const RANK_AT = [0, 8, 25, 60, 120];
  W.rank = function () { let r = 0; for (let i = 0; i < RANK_AT.length; i++) if (W.S.pts >= RANK_AT[i]) r = i; return r; };
  W.rankName = function () { const s = W.S.side; return s ? RANKS[s][W.rank()] : 'Sin bando'; };
  W.addPts = function (n) {
    const r0 = W.rank(); W.S.pts += n; const r1 = W.rank();
    if (r1 > r0 && W.S.side) { UI.toast('ASCENSO · ' + RANKS[W.S.side][r1].toUpperCase() + '. El mando reconoce tus servicios.', 5200); A.play('ok'); Bot.say('¡Te han ascendido a ' + RANKS[W.S.side][r1] + '! Más paga, más enemigos… como todo en esta vida.', 5200); }
  };
  W.bounty = () => Math.round((10 + W.rank() * 4) * (W.S.gear.helmet === 'jefe' ? 1.25 : 1));

  // ---------- reacciones del bando ----------
  W.grudge = function (side, secs) { W.S.grudge[side] = Math.max(W.S.grudge[side], secs); };
  W.hostileTo = function (unitSide) { const S = W.S; return (!!S.side && S.side !== unitSide) || S.grudge[unitSide] > 0; };
  W.friendly = unitSide => W.S.side === unitSide;
  let ffT = 0;
  W.friendlyFire = function () { if (G.law && G.law.t - ffT > 6) { ffT = G.law.t; UI.toast('¡Fuego amigo! Son de tu bando.', 2200); A.play('error'); } };

  // ---------- alistarse ----------
  W.join = function (side) {
    const S = W.S, L = G.law; if (S.side) return false;
    S.side = side; S.pts = Math.max(S.pts, 0); S.log.push('Te alistas en ' + W.SIDE[side].name);
    if (side === 'clan') {
      // traidor para el Consejo: fugitivo de por vida (ley existente: nivel 5, persecución, escuadras y alarma en la nave)
      L.S.fugitive = true; L.S.heat = Math.max(L.S.heat, 200); L.lastCrime = L.t; L.crime('treason', 0);
      UI.toast('TE ALISTAS EN EL CLAN SERTITNIEV · Eres FUGITIVO del Consejo', 7000); A.play('error');
      Bot.say('Juraste por el Clan… y el Consejo acaba de ponerte precio. Sus naves nos buscarán. Aunque los planetas del Clan serán refugio.', 8000);
    } else {
      // amnistía del Consejo; el Clan te declara traidor
      L.S.fugitive = false; L.S.heat = 0; L.S.resident = true; L.S.probation = false; L.clearPursuers(); L.crime('enlist', 0);
      UI.toast('TE ALISTAS EN EL CONSEJO · Eres BUSCADO por el Clan Sertitniev', 7000); A.play('ok');
      Bot.say('Ahora eres soldado del Consejo. Y para el Clan Sertitniev, un traidor. Sus saqueadores nos perseguirán en el espacio.', 8000);
    }
    W.huntT = 4; applyGear(); W.refreshHunt(); setTimeout(() => W.deploy(), 1500); return true;
  };
  W.hunted = () => W.S.side === 'council' && W.S.over !== 'council';   // buscado por el Clan

  // ---------- a la guerra: te embarcan en un transporte con otros soldados y desembarcas en el frente ----------
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  W.deploy = async function (planetId) {
    const S = W.S, side = S.side; if (!side || G.busy) { if (G.busy && side) setTimeout(() => W.deploy(planetId), 1500); return; }
    const cw = G.world; if (cw && cw.kind === 'planet' && W.statusOf(cw.def.id) === 'war' && !planetId && (!W.finalActive() || cw.def.id === S.final.pid)) { UI.toast('Te incorporas a las filas en pleno frente.', 3600); return; }
    const war = W.finalActive() ? [PLANET_BY_ID[S.final.pid]] : PLANETS.filter(p => W.statusOf(p.id) === 'war'), p = planetId ? PLANET_BY_ID[planetId] : war[(Math.random() * war.length) | 0];
    if (!p) { UI.toast('No hay frentes abiertos ahora mismo: el mando te avisará cuando haya batalla.', 5000); return; }
    W.closeModal(); if (G.loc === 'world' && G.world && G.world.kind !== 'planet') { await G.leaveWorldToSpace(); } else if (G.loc === 'world') { await G.leaveWorldToSpace(); }
    G.busy = true; UI.hidePrompt(); Pl.weapon.drawn = false;
    const N = 30 + ((Math.random() * 20) | 0), me = W.SIDE[side];
    const lines = side === 'council'
      ? ['El intendente te entrega armadura azul y una lanza reglamentaria.', 'Subes a un transporte del Consejo junto a ' + N + ' soldados. Nadie habla.', 'Los motores rugen: rumbo al frente de ' + p.name.toUpperCase() + '.', '«¡Escudos arriba! ¡Por el Emperador!» grita el sargento.']
      : ['Te entregan un hacha, una piel de oso y un cuenco de estofado.', 'Subes al vientre de un saqueador junto a ' + N + ' guerreros que cantan y golpean los escudos.', 'El hierro tiembla: rumbo al frente de ' + p.name.toUpperCase() + '.', '«¡Sangre y hierro, hermanos!» ruge el capitán.'];
    if (W.finalActive() && p.id === S.final.pid) { S.final.cine = true; await G.warCine.playFinal(p); } else await G.warCine.play(side, p);
    G.busy = false; W.warshipOn = false;
    await enterWorld(p, 'planet', { quiet: true, alt: 0, then: w => W.arrive(w, side) });
  };
  W.arrive = async function (w, side) {
    const life = w.life, B = G.warBattle, b = B.ensure(life, F.pos); if (!b) return;
    const g = b.gate[side], u = b.axis[side], px = g.x + u.x * 34, pz = g.z + u.z * 34, gy = w.groundY(px, pz), sx = px - u.z * 12, sz = pz + u.x * 12;
    F.pos.set(sx, w.groundY(sx, sz) + 1.9, sz); F.vel.set(0, 0, 0); F.yaw = F.tyaw = Math.atan2(-u.x, -u.z); F.pitch = F.tpitch = 0; F.state = 'landed'; w.addLandedShip(F.pos.clone(), F.yaw); w.interacts = w.interacts || [];
    Pl.where = 'outside'; Pl.suit = true; Pl.eva = false; Pl.seated = false; Pl.worldPos.set(px, gy, pz); Pl.yaw = Math.atan2(-u.x, -u.z); Pl.pitch = 0; Pl.onGround = true; Pl.vel.set(0, 0, 0); Pl.weapon.drawn = true;
    Bot.attach('world', w.scene); Bot.placeNear(px + 1.2, gy + 1.2, pz + 1); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null }); w.setFocus(Pl.worldPos); w.requestChunks(px, pz, 0); let k = 0; while (w.buildQueue.length && k++ < 300) w.processQueue(25);
    b.sendLander(side); UI.toast('DESEMBARCO EN ' + w.def.name.toUpperCase() + ' · Tu bando forma delante. En el puesto de mando hay una NAVE DE GUERRA que puedes abordar (E). La batalla dura 4 minutos.', 9000); Bot.say('Estoy en tu mochila, por si acaso. ¡Cuidado ahí delante!', 5000);
  };
  // ---------- nave de guerra prestada por tu bando ----------
  W.warshipOn = false; let warWorld = null;
  W.shipMul = () => W.warshipOn ? 1.6 : 1;
  W.fireMul = () => W.warshipOn ? 1.7 : 1;
  W.boardWarship = async function (side, pos, yaw) {
    const w = G.world; if (!w || G.busy) return; G.busy = true; UI.hidePrompt(); await UI.fade(1, 500, side === 'council' ? 'CAZA DE ASALTO DEL CONSEJO' : 'SAQUEADOR DE GUERRA DEL CLAN');
    w.removeLandedShip(); F.pos.copy(pos); F.yaw = F.tyaw = yaw; F.pitch = F.tpitch = 0.05; F.roll = 0; F.vel.set(-Math.sin(yaw) * 40, 6, -Math.cos(yaw) * 40); F.state = 'flying'; F.visible = true;
    Pl.where = 'inside'; Pl.eva = false; Pl.seated = true; Pl.local.set(Ship.seat.x, 0, Ship.seat.z + 0.05); Pl.yaw = 0; Pl.pitch = 0; Pl.weapon.drawn = false;
    Bot.attach('ship', Ship.group); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: Ship.scene, shipCam: Ship.cam }); W.warshipOn = side; warWorld = w;
    UI.toast('NAVE DE GUERRA: más rápida (×1.6), cañones más potentes y casco reforzado. Clic izq. láser · clic der. bomba. Al aterrizar sigue siendo tuya mientras dure la batalla.', 8000); A.play('ok'); await UI.fade(0, 600, ''); G.busy = false;
  };

  // ---------- ventanas ----------
  let modalEl = null, modalKey = null, modalOnClose = null;
  function ensureUI() {
    if ($('warModal')) return;
    const st = document.createElement('style');
    st.textContent = `
#warModal{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(900px,96vw);max-height:90vh;overflow-y:auto;overflow-x:hidden;z-index:39;padding:18px 22px 14px;background:rgba(8,12,22,.95);border:1px solid var(--line);border-radius:8px;box-shadow:0 0 50px rgba(0,0,0,.8);color:var(--ink)}
#warModal h3{font-family:var(--f1);font-size:15px;letter-spacing:.3em;color:var(--or);margin:0 0 4px;font-weight:400}
#warModal .sub{color:var(--dim);margin-bottom:10px;font-size:15px}
#warModal .cols{display:flex;gap:16px;flex-wrap:wrap}#warModal .col{flex:1 1 380px;min-width:300px}
#warModal h4{font-family:var(--f1);font-size:11px;letter-spacing:.25em;color:var(--cy);margin:8px 0 6px;font-weight:400;text-transform:uppercase}
#warModal p{margin:6px 0;line-height:1.35;font-size:16px}
#warModal .row{display:flex;align-items:center;gap:8px;padding:6px 8px;margin:3px 0;border:1px solid var(--line);background:rgba(20,40,80,.32);border-radius:4px;flex-wrap:wrap}
#warModal .row .nm{flex:1 1 170px;line-height:1.15;min-width:140px}#warModal .row .nm small{display:block;color:var(--dim);font-size:13px}
#warModal .row .rt{display:flex;align-items:center;gap:8px;flex:none;margin-left:auto}#warModal .row .pr{color:var(--or);font-family:var(--f1);font-size:12px;white-space:nowrap}
#warModal .tag{font-size:12px;color:var(--ok)}#warModal .tag.bad{color:var(--bad)}
#warModal .btn2{flex:none;white-space:nowrap;cursor:pointer;padding:5px 13px;border:1px solid var(--cy);border-radius:4px;background:rgba(40,110,180,.35);color:var(--ink);font-family:var(--f1);font-size:11px;letter-spacing:.12em;user-select:none}
#warModal .btn2:hover{background:rgba(90,200,255,.45)}#warModal .btn2.off{opacity:.35;pointer-events:none}
#warModal .btn2.council{border-color:#5aa8ff;background:rgba(40,100,200,.45)}#warModal .btn2.clan{border-color:#ff7a3a;background:rgba(190,70,20,.45)}#warModal .btn2.warn{border-color:var(--bad);background:rgba(160,30,40,.4)}
#warModal .top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;font-family:var(--f1);font-size:12px;letter-spacing:.12em}#warModal .top b{color:var(--or)}
#warModal .foot{margin-top:10px;color:var(--dim);font-size:14px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#warModal .chip{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:6px;vertical-align:middle}
#warModal table{width:100%;border-collapse:collapse;font-size:14px}#warModal td{padding:3px 6px;border-bottom:1px solid rgba(120,160,220,.15)}
#clanWanted{position:absolute;left:26px;top:64px;z-index:5;font-family:var(--f1);font-size:12px;letter-spacing:.2em;color:#ffb070;background:rgba(40,14,6,.78);border:1px solid #ff7a3a;border-radius:5px;padding:5px 12px;text-shadow:0 0 8px #000;pointer-events:none}#clanWanted b{color:#ff8a4a}
#clanWanted.hidden{display:none}`;
    document.head.appendChild(st);
    const m = document.createElement('div'); m.id = 'warModal'; m.style.display = 'none'; document.body.appendChild(m);
    const stg = document.createElement('div'); stg.id = 'warShipTag'; stg.style.cssText = 'position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:9;font:600 12px Rajdhani,sans-serif;letter-spacing:.3em;color:#ffd9a0;text-shadow:0 0 8px #000;display:none;pointer-events:none'; stg.textContent = 'NAVE DE GUERRA DE TU BANDO · CASCO REFORZADO'; document.body.appendChild(stg); W.shipTag = stg;
    const hb = document.createElement('div'); hb.id = 'clanWanted'; hb.className = 'hidden'; ($('hud') || document.body).appendChild(hb); W.huntBox = hb;
  }
  W.closeModal = function () {
    if (!modalEl) return; modalEl = null; window.removeEventListener('keydown', modalKey, true); const m = $('warModal'); m.style.display = 'none'; m.innerHTML = '';
    UI.dialogOpen = false; G.dialogOpenLook = false; setTimeout(() => G.requestLock && G.requestLock(), 30); if (modalOnClose) { const f = modalOnClose; modalOnClose = null; f(); }
  };
  // o = { title, sub, html (cuerpo), buttons:[{t, cls, f(close), off}], foot, keys:[codes que cierran], onClose, onRender }
  W.modal = function (o) {
    ensureUI(); if (modalEl) W.closeModal(); if (UI.dialogOpen || G.busy) return false;
    modalEl = o; modalOnClose = o.onClose || null; UI.dialogOpen = true; G.dialogOpenLook = true; G.input.keys = {}; document.exitPointerLock && document.exitPointerLock();
    const closeKeys = ['Escape'].concat(o.keys || []);
    modalKey = e => { if (!modalEl) return; if (closeKeys.includes(e.code)) { W.closeModal(); e.preventDefault(); e.stopImmediatePropagation(); } };
    window.addEventListener('keydown', modalKey, true); W.renderModal(); A.play('click'); return true;
  };
  W.renderModal = function () {
    const o = modalEl, m = $('warModal'); if (!o || !m) return;
    let h = `<h3>${o.title || ''}</h3>` + (o.sub ? `<div class="sub">${o.sub}</div>` : '') + (o.html || '');
    h += `<div class="foot">${(o.buttons || []).map((b, i) => `<span class="btn2 ${b.cls || ''}${b.off ? ' off' : ''}" data-i="${i}">${b.t}</span>`).join('')}<span class="btn2" data-i="x">CERRAR (Esc)</span>${o.foot ? '<span>' + o.foot + '</span>' : ''}</div>`;
    m.innerHTML = h; m.style.display = '';
    m.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const i = b.dataset.i; if (i === 'x') return W.closeModal(); const bt = o.buttons[+i]; if (bt && bt.f) bt.f(); });
    if (o.onRender) o.onRender(m);
  };

  W.setModalContent = function (o2) { if (!modalEl) return; const keep = modalEl.onClose; Object.assign(modalEl, o2, { onClose: keep }); W.renderModal(); };

  // ---------- oferta de reclutamiento ----------
  W.offer = function (side, npc) {
    const S = W.S, me = W.SIDE[side], ot = W.SIDE[W.enemyOf(side)];
    if (side === 'clan' && S.clanBan && !(S.chief && S.chief.on)) { UI.subtitle((npc ? npc.name + ': ' : '') + '«¡Asesino! Aquí no hay sitio para quien mata a sus hermanos.»', 3600); A.play('error'); return; }
    if (S.side === side) return W.briefing(side, npc);
    if (S.side && S.side !== side) { UI.subtitle((npc ? npc.name + ': ' : '') + '«¡Traidor! ¡Fuera de aquí o te cuelgo de la torre!»', 3600); A.play('error'); return; }
    const txt = side === 'council'
      ? `<p><b style="color:#ffe08a">«Soldado: el Consejo necesita brazos.»</b> El Clan Sertitniev arrasa mundos enteros. Si juras por el Emperador luchas bajo la bandera azul, cobras por cada enemigo abatido y se te concede <b>amnistía</b> por tu historial.</p>
         <p>Pero ten claro lo que implica: <b style="color:#ff9a6a">el Clan te declarará traidor.</b> Sus saqueadores te perseguirán en el espacio, sus fortalezas cerrarán sus fauces ante ti, y en sus campamentos y planetas te recibirán con hachas.</p>`
      : `<p><b style="color:#ffcf8a">«Aquí no se pregunta de dónde vienes, sino si sabes sostener un hacha.»</b> El Clan Sertitniev lucha contra el Consejo que encarcela, tasa y juzga. Si juras por el Clan, combates bajo el estandarte rojo, cobras por cada enemigo abatido y los planetas del Clan serán tu refugio.</p>
         <p>Pero ten claro lo que implica: <b style="color:#ff9a6a">el Consejo te declarará FUGITIVO</b> (búsqueda máxima). Sus cazas te perseguirán, sus escuadras caerán del cielo, y en su nave y en sus bases serás un criminal buscado.</p>`;
    const quote = npc && npc.lines && npc.lines.length ? '<p style="color:var(--dim);font-style:italic">«' + esc(npc.lines[(npc.li = (npc.li || 0) + 1) % npc.lines.length]) + '»</p>' : '';
    W.modal({
      title: 'ALISTARSE · ' + me.name.toUpperCase(), sub: npc ? esc(npc.name) : '',
      html: quote + txt + `<p style="color:var(--dim)">Es una decisión <b>definitiva</b>: no podrás cambiar de bando. Nada más jurar te embarcarán con otros soldados rumbo a un frente. Podrás ayudar en las batallas de los planetas en guerra y, con el Clan, comerciar en el mercado negro de su fortaleza.</p>`,
      buttons: [{ t: 'JURAR POR ' + me.short, cls: side, f: () => { W.closeModal(); W.join(side); } }, { t: 'AHORA NO', f: W.closeModal }]
    });
  };

  // informe del mando (ya estás en el bando)
  W.briefing = function (side, npc) {
    const S = W.S, me = W.SIDE[side], war = Object.keys(PLANET_BY_ID).filter(id => W.statusOf(id) === 'war'), own = Object.keys(PLANET_BY_ID).filter(id => W.statusOf(id) === side).length;
    let h = `<p>${side === 'council' ? '«Soldado, el Emperador te saluda.»' : '«Hermano de hacha, el fuego te recibe.»'} Rango: <b style="color:var(--or)">${W.rankName()}</b> · Abatidos: <b>${S.kills}</b> · Batallas ganadas: <b>${S.wins}</b>.</p>`;
    h += `<h4>Frentes abiertos</h4>` + (war.length ? war.map(id => { const f = S.front[id] || { council: 0, clan: 0 }; return `<div class="row"><span class="nm"><b>${esc(planetName(id))}</b><small>Frente: Consejo ${f.council}/${W.NEED_WINS} · Clan ${f.clan}/${W.NEED_WINS}</small></span></div>`; }).join('') : `<p>No hay frentes abiertos ahora mismo. Pronto habrá más.</p>`);
    h += `<p style="color:var(--dim)">Tu bando controla <b>${own}</b> planetas. Gana batallas en los mundos en guerra para tomarlos. Pulsa <b>J</b> para ver el diario de guerra.</p>`;
    W.modal({ title: me.name.toUpperCase(), sub: npc ? esc(npc.name) : '', html: h, buttons: [{ t: 'DIARIO DE GUERRA', f: () => { W.closeModal(); setTimeout(W.openJournal, 60); } }] });
  };

  // ---------- diario de guerra (J) ----------
  W.openJournal = function () {
    const S = W.S; if (modalEl) return W.closeModal();
    const planets = PLANETS.slice().sort((a, b) => a.n - b.n);
    const cnt = { council: 0, clan: 0, war: 0 }; planets.forEach(p => cnt[W.statusOf(p.id)]++);
    const lab = { council: 'Consejo', clan: 'Clan', war: '⚔ EN GUERRA' }, col = { council: '#5aa8ff', clan: '#ff7a3a', war: '#ffd24a' };
    let right = `<h4>Mapa de la guerra · Consejo ${cnt.council} · Clan ${cnt.clan} · Guerra ${cnt.war}</h4><table>`;
    planets.forEach(p => { const st = W.statusOf(p.id), f = S.front[p.id]; right += `<tr><td><span class="chip" style="background:${col[st]}"></span>${esc(p.name)}</td><td style="color:${col[st]}">${lab[st]}</td><td style="color:var(--dim)">${st === 'war' && f ? 'Consejo ' + f.council + ' · Clan ' + f.clan : ''}</td></tr>`; });
    right += `</table>`;
    let left = '';
    if (S.side) { const me = W.SIDE[S.side]; left += `<h4>Tu servicio</h4><div class="row"><span class="nm"><b style="color:${me.col}">${me.name}</b><small>Rango ${W.rankName()} · ${S.pts} puntos de guerra</small></span><span class="rt"><span class="pr">${S.kills} abatidos · ${S.wins} victorias</span></span></div>`; left += `<div class="row"><span class="nm">${S.side === 'council' ? 'Buscado por el CLAN' : 'Fugitivo del CONSEJO'}<small>${S.side === 'council' ? 'Sus saqueadores te persiguen y sus fauces están cerradas para ti.' : 'Los planetas del Clan son seguros: allí el Consejo no despliega tropas.'}</small></span></div>`; }
    else left += `<h4>Sin bando</h4><p>Todavía no has jurado lealtad. Habla con el sargento del Consejo (cuartel de su nave), con el Jefe del Clan (su fortaleza) o con un capitán en un campamento.</p>`;
    if (S.over) left += `<h4>Guerra terminada</h4><div class="row"><span class="nm"><b style="color:${W.SIDE[S.over].col}">${W.SIDE[S.over].name} vence</b><small>La batalla final decidió la guerra.</small></span></div>`;
    else if (S.final) left += `<h4>BATALLA FINAL</h4><div class="row"><span class="nm"><b style="color:#ffd24a">⚔ ${esc(planetName(S.final.pid))}</b><small>Todos los frentes están resueltos. Los jefes (${W.BOSS.council} y ${W.BOSS.clan}) luchan en persona; el doble de soldados, naves y cuatro colosos por bando.</small></span></div>`;
    else { const n = W.INITIAL.filter(W.wasFought).length, falta = W.INITIAL.filter(id => !W.wasFought(id)).map(planetName).join(', '); left += `<h4>Camino a la batalla final</h4><div class="row"><span class="nm">Frentes resueltos: <b>${n}/${W.INITIAL.length}</b><small>Cuando todos los frentes iniciales estén resueltos, ambos bandos se jugarán la guerra en una batalla final.</small></span></div>`; }
    left += W.gearHTML ? W.gearHTML() : '';
    W.modal({ title: 'DIARIO DE GUERRA', sub: 'El Consejo contra el Clan Sertitniev', html: `<div class="cols"><div class="col">${left}</div><div class="col">${right}</div></div>`, keys: ['KeyJ'], foot: 'J / Esc: cerrar', onRender: m => { if (W.wireGear) W.wireGear(m); } });
  };
  window.addEventListener('keydown', e => {
    if (e.code !== 'KeyJ' || e.repeat || G.state !== 'play' || G.busy || UI.mapOpen || UI.arcadeOn || (UI.dialogOpen && !modalEl)) return;
    if (!modalEl) W.openJournal();
  });

  // ---------- victoria / derrota en un frente ----------
  W.onBattleEnd = function (pid, vid, winner, info) {
    const S = W.S; if (info && info.final) return W.onFinalEnd(pid, winner, info);
    S.resolved[pid + '|' + vid] = winner; S.fought[pid] = true; const f = S.front[pid] || (S.front[pid] = { council: 0, clan: 0 }); f[winner]++;
    const me = W.SIDE[winner]; UI.toast('VICTORIA DE ' + me.short + ' EN ' + planetName(pid).toUpperCase() + ' · Frente ' + f[winner] + '/' + W.NEED_WINS, 6000);
    if (info && info.player) { S.wins++; W.addPts(12); }
    if (f[winner] >= W.NEED_WINS) { W.setStatus(pid, winner); }
    S.log.push(me.name + ' gana una batalla en ' + planetName(pid));
    W.checkFinal(pid);
  };
  // ---------- la batalla final ----------
  // al resolver todos los frentes iniciales se abre la batalla final en uno de ellos
  W.startFinal = function (pid) {
    const S = W.S; S.final = { pid, done: false, cine: false }; W.setStatus(pid, 'war'); S.log.push('Comienza la BATALLA FINAL en ' + planetName(pid));
    setTimeout(() => { UI.warnBig('LA BATALLA FINAL'); setTimeout(() => UI.warnBig(''), 4200); A.tone(55, 3, 'sawtooth', 0.2, null, 0, 38); UI.toast('TODOS LOS FRENTES ESTÁN RESUELTOS · El Consejo y el Clan han concentrado TODAS sus fuerzas en ' + planetName(pid).toUpperCase() + '. Sus dos jefes lucharán en persona. Quien gane esta batalla gana la guerra.', 11000); Bot.say('Han reunido hasta el último soldado en ' + planetName(pid) + '. Sus jefes bajarán al campo. Esto lo decide todo.', 8000); }, 5200);
  };
  // un frente cuenta como resuelto si se libró (también en partidas antiguas: queda su rastro en resolved o el planeta cambió de dueño)
  W.wasFought = id => !!(W.S.fought[id] || (W.S.stat[id] && W.S.stat[id] !== 'war') || Object.keys(W.S.resolved).some(k => k.startsWith(id + '|')));
  W.checkFinal = function (lastPid) {
    const S = W.S; if (S.final || S.over || !W.INITIAL.length || !W.INITIAL.every(W.wasFought)) return;
    const pool0 = W.INITIAL.filter(id => id !== lastPid), pool = pool0.length ? pool0 : W.INITIAL; W.startFinal(pool[(Math.random() * pool.length) | 0]);
  };
  // truco (1999): abre la batalla final si aún no está abierta y te lleva a ella con su cinemática
  W.cheatFinal = async function () {
    const S = W.S; if (G.busy || G.state !== 'play') return false;
    if (!W.INITIAL.length) { UI.toast('Ya no queda ningún frente donde librar la batalla final: Ephtor los borró del universo.', 4200); return false; }
    if (S.over || !S.final) { W.INITIAL.forEach(id => S.fought[id] = true); S.over = null; S.final = null; const pid = W.INITIAL[(Math.random() * W.INITIAL.length) | 0]; S.stat[pid] = 'war'; delete S.front[pid]; Object.keys(S.resolved).forEach(k => { if (k.startsWith(pid + '|')) delete S.resolved[k]; }); S.final = { pid, done: false, cine: false }; S.log.push('Comienza la BATALLA FINAL en ' + planetName(pid)); }
    S.final.cine = false; const p = PLANET_BY_ID[S.final.pid]; UI.toast('TRUCO 1999 · Rumbo a la BATALLA FINAL de ' + planetName(p.id).toUpperCase(), 3600);
    if (S.side) { await W.deploy(p.id); return true; }
    W.closeModal(); if (G.loc === 'world') await G.leaveWorldToSpace(); G.busy = true; UI.hidePrompt(); Pl.weapon.drawn = false;
    S.final.cine = true; await G.warCine.playFinal(p); G.busy = false; W.warshipOn = false; await enterWorld(p, 'planet', { quiet: true, alt: 0, then: w => W.arrive(w, 'council') }); return true;
  };
  W.finalActive = () => !!(W.S.final && !W.S.final.done);
  W.onFinalEnd = function (pid, winner, info) {
    const S = W.S, me = W.SIDE[winner], f = S.final || (S.final = { pid }); f.done = true; f.winner = winner; S.over = winner; S.resolved[pid + '|b'] = winner;
    const prot = G.cart ? G.cart.PROTECTED : {}; for (const p of PLANETS) if (!prot[p.id] || p.id === pid) S.stat[p.id] = winner; S.front = {};
    S.log.push(me.name + ' gana la BATALLA FINAL y la guerra'); let h;
    if (S.side === winner) { const pay = info && info.player ? 2500 : 600; if (G.cart) G.cart.coins += pay; W.addPts(info && info.player ? 60 : 15); h = '<p><b style="color:' + me.col2 + '">«¡HEMOS VENCIDO!»</b> Los jefes enemigos han caído y el ' + me.name + ' domina la galaxia. Tu nombre se cantará durante generaciones.</p><p>Botín de la victoria final: <b>+' + pay + ' ¢</b>.</p>'; }
    else if (S.side) h = '<p><b style="color:#ff9a6a">DERROTA TOTAL.</b> Tu jefe ha caído y el ' + me.name + ' se proclama vencedor de la guerra. Sus banderas ondean sobre todos los mundos.</p>';
    else h = '<p>Los dos ejércitos se han destrozado y el <b style="color:' + me.col2 + '">' + me.name + '</b> se proclama vencedor de la guerra. Todos los mundos cambian de bandera.</p>';
    setTimeout(() => { W.modal({ title: 'FIN DE LA GUERRA', sub: 'Batalla final de ' + planetName(pid), html: h + '<p style="color:var(--dim)">Los mundos no protegidos pasan a manos del vencedor. Al volver a entrar verás sus nuevas sedes.</p>' }); A.play(S.side === winner ? 'ok' : 'error'); }, 7000);
  };
  W.setStatus = function (pid, st) {
    const S = W.S; S.stat[pid] = st;
    if (st !== 'war') { delete S.front[pid]; } else { delete S.front[pid]; Object.keys(S.resolved).forEach(k => { if (k.startsWith(pid + '|')) delete S.resolved[k]; }); }
    if (st === 'clan' || st === 'council') {
      const me = W.SIDE[st]; UI.toast(planetName(pid).toUpperCase() + ' HA CAÍDO EN MANOS DEL ' + me.short + '. Al volver a entrar verás sus nuevas sedes.', 8000); A.play(S.side === st ? 'ok' : 'error');
      Bot.say(planetName(pid) + ' ya es territorio del ' + me.name + '. Cuando volvamos, sus sedes habrán cambiado.', 6500);
    }
  };
  // nueva ofensiva: el bando con menos planetas ataca un mundo del otro
  function offensive() {
    if (W.S.final || W.S.over) return; const S = W.S, ids = PLANETS.map(p => p.id), by = s => ids.filter(id => W.statusOf(id) === s), nw = by('war').length;
    if (nw >= 4) return; const c = by('council'), k = by('clan'), prot = G.cart ? G.cart.PROTECTED : {};
    const atk = k.length <= c.length ? 'clan' : 'council', pool = (atk === 'clan' ? c : k).filter(id => !prot[id]); if (!pool.length) return;
    const pid = pool[(Math.random() * pool.length) | 0]; W.setStatus(pid, 'war');
    UI.toast('NUEVA OFENSIVA · El ' + W.SIDE[atk].name + ' ataca ' + planetName(pid).toUpperCase() + '. Hay batallas abiertas.', 7000); A.play('warpend');
  }

  // ---------- búsqueda por el Clan: saqueadores en el espacio ----------
  W.hunters = []; const hbolts = []; let hbGeo = null, hbMat = null; W.huntT = 4; W.huntCool = 0;
  const _w1 = new V();
  W.removeHunter = function (p) { const i = W.hunters.indexOf(p); if (i >= 0) W.hunters.splice(i, 1); if (p.m.parent) p.m.parent.remove(p.m); };
  W.clearHunters = function () { for (const p of W.hunters.slice()) W.removeHunter(p); for (const b of hbolts) if (b.m.parent) b.m.parent.remove(b.m); hbolts.length = 0; };
  function spawnHunter() {
    const a = Math.random() * TAU, d = 5000 + Math.random() * 2500, dir = new V(Math.cos(a), (Math.random() - 0.5) * 0.4, Math.sin(a)).normalize();
    const m = G.clanShip.buildRaider(2.4, 'raider'); m.position.copy(F.pos).addScaledVector(dir, d); G.space.scene.add(m);
    W.hunters.push({ m, vel: new V(), cd: 2 + Math.random() * 2, hp: 90 });
  }
  function hunterBolt(from, to) {
    if (!hbGeo) { hbGeo = new THREE.CylinderGeometry(3, 3, 1, 5); hbGeo.rotateX(Math.PI / 2); hbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.5, 0.4), toneMapped: false }); }
    const m = new THREE.Mesh(hbGeo, hbMat); m.scale.set(1, 1, 260); m.position.copy(from); m.lookAt(to); G.space.scene.add(m);
    hbolts.push({ m, v: to.clone().sub(from).normalize().multiplyScalar(5200 + F.vel.length() * 0.3), life: 2.6 });
  }
  function updateHunters(dt) {
    const want = (W.S.side === 'council' && W.S.over !== 'council' && W.S.cloakT <= 0 && !(G.clanShip && G.clanShip.docking)) ? 3 : 0, hyp = !!G.hyper;
    if (G.loc !== 'space') { if (W.hunters.length) { for (const p of W.hunters) p.m.visible = false; } return; }
    for (const p of W.hunters) p.m.visible = true;
    if (hyp || G.busy || (G.council && G.council.docking)) return;
    if (W.huntCool > 0) W.huntCool -= dt;
    if (want > 0 && W.huntCool <= 0) { W.huntT -= dt * (W.S.gear.helmet === 'sombra' || W.S.gear.helmet === 'jefe' ? 0.5 : 1); if (W.hunters.length < want && W.huntT <= 0) { W.huntT = 9; spawnHunter(); if (W.hunters.length === 1) { UI.toast('¡Saqueadores del Clan te persiguen, traidor! Haz un HIPERVIAJE (M) para perderlos.', 5600); A.play('error'); } } }
    else if (want === 0 && W.hunters.length) W.clearHunters();
    const myV = F.vel.length();
    for (const p of W.hunters) {
      const to = _w1.subVectors(F.pos, p.m.position), d = to.length(), dir = to.multiplyScalar(1 / (d || 1));
      const maxS = clamp(900 + myV * 1.15, 900, 5200), sp = d > 900 ? maxS : d < 500 ? 300 : Math.max(120, myV * 0.95); const target = dir.clone().multiplyScalar(sp);
      if (d < 450) target.copy(dir).multiplyScalar(-200); p.vel.lerp(target, Math.min(1, dt * 1.4)); p.m.position.addScaledVector(p.vel, dt);
      p.m.rotation.set(Math.asin(clamp(dir.y, -1, 1)), Math.atan2(-dir.x, -dir.z), 0, 'YXZ');
      p.cd -= dt; if (d < 2600 && p.cd <= 0) { p.cd = 0.7 + Math.random() * 0.9; const aim = F.pos.clone().addScaledVector(F.vel, d / 5200).add(new V((Math.random() - 0.5) * 140, (Math.random() - 0.5) * 100, (Math.random() - 0.5) * 140)); hunterBolt(p.m.position.clone().addScaledVector(dir, 40), aim); A.noiseBurst(0.08, 0.04, 'bandpass', 2600, 500); }
      if (d > 12000) { p.m.position.copy(F.pos).addScaledVector(dir, -6000); p.vel.set(0, 0, 0); }
    }
    for (let i = hbolts.length - 1; i >= 0; i--) {
      const b = hbolts[i]; b.life -= dt; b.m.position.addScaledVector(b.v, dt);
      if (b.m.position.distanceTo(F.pos) < 60) { F.shake = Math.max(F.shake, 0.9); Pl.hurt(5, b.m.position); A.play('hit'); UI.damageFlash(); if (b.m.parent) b.m.parent.remove(b.m); hbolts.splice(i, 1); continue; }
      if (b.life <= 0) { if (b.m.parent) b.m.parent.remove(b.m); hbolts.splice(i, 1); }
    }
  }
  W.refreshHunt = function () {
    ensureUI(); const b = W.huntBox; if (!b) return; const on = W.hunted(); b.classList.toggle('hidden', !on);
    if (on) b.innerHTML = 'BUSCADO POR EL CLAN <b>★★★★★</b> · TRAIDOR';
  };

  // ---------- Clan hostil para el aliado del Consejo ----------
  function updateClanHostility(dt) {
    const w = G.world, P = Pl, wantHot = W.S.side === 'council' || W.S.grudge.clan > 0 || (W.S.clanBan && !(W.S.chief && W.S.chief.on));
    if (w && w.life && w.life.clanFolk) {
      for (const n of w.life.clanFolk) {
        if (n.dead || !(n.clanType === 'guerrero' || n.clanType === 'capitan')) continue;
        if (wantHot) { if (!n._wa) { n._wa = 1; n.armed = true; n.hp = n.clanType === 'capitan' ? 110 : 80; n.o.reach = 2.6; n.o.dmg = n.clanType === 'capitan' ? 12 : 9; n._ihurt = n.hurt; n.hurt = function (d, from, by) { clanFolkHurt(n, d, by); }; }
          if (P.where === 'outside' && Math.hypot(P.worldPos.x - n.pos.x, P.worldPos.z - n.pos.z) < 70) n.hostile = true; }
        else if (n._wa) { n.armed = false; n.hostile = false; }
      }
    }
    if (w && w.kind === 'clan' && W.S.side === 'council') {   // no debería estar aquí: la fortaleza le ataca
      for (const n of G.councilInt.state().npcs) { if (n.dead) continue; const t = n.clanType; if (t === 'guerrero' || t === 'capitan' || t === 'jefe') { n.armed = true; n.hostile = true; if (!n._wa) { n._wa = 1; n.hp = 90; n.o.reach = 2.7; n.o.dmg = 10; } } }
    }
  }
  function clanFolkHurt(n, d, by) {
    if (n.dead) return;
    if (by === 'player') { if (W.S.side === 'clan') { W.friendlyFire(); return; } W.grudge('clan', 90); n.hostile = true; }
    n.hp -= d; A.talkBlip(1.6);
    if (n.hp <= 0) { n.dead = 0.01; n.hostile = false; if (by === 'player') W.onPlayerKill(n, 'clan'); }
  }
  W.onPlayerKill = function (unit, side) {
    const S = W.S; if (!S.side || S.side === side) return; S.kills++; const b = W.bounty(); if (G.cart) G.cart.coins += b; W.addPts(1);
    if (G.cart) { const m = $('moneyHud'); }
    if (unit && unit.pos) UI.subtitle('+' + b + ' ¢ · abatido ' + (side === 'clan' ? 'un guerrero del Clan' : 'un soldado del Consejo'), 1600);
  };

  // ---------- reclutadores en las naves ----------
  function findNpc(re, w) { const ST = G.councilInt.state(); return ST.npcs.find(n => re.test(n.name || '')); }
  W.onBuilt = function (w) {
    if (!w) return; const CI = G.councilInt;
    if (w.kind === 'council') {
      const sgt = findNpc(/^Sargento /); if (sgt) { const t0 = sgt.talk.bind(sgt); sgt.talk = function () { if (W.S.side === 'clan') { this.say('¡Traidor! ¡Atrapad a ese…!'); return; } W.offer('council', this); }; sgt.name = 'Sargento ' + sgt.name.replace(/^Sargento /, '') + ' (reclutamiento)'; }
      CI.interact({ pos: new V(-26, 1.0, -29), r: 5, label: () => W.S.side === 'council' ? 'Mesa de mando del cuartel' : 'Oficina de reclutamiento del Consejo', enabled: () => W.S.side !== 'clan', act: () => W.offer('council', null) });
    } else if (w.kind === 'clan') {
      const chief = CI.spots && CI.spots.clanChief; if (chief) { chief.talk = function () { if (W.S.side === 'council') { this.say('Traidor… tu cabeza ya tiene precio en mi mesa.'); return; } W.offer('clan', this); }; }
      const yel = findNpc(/Yelena Hacha Doble/); if (yel) yel.talk = function () { if (W.S.side === 'council') { this.say('El Consejo no es bienvenido en esta sala.'); return; } W.offer('clan', this); };
      CI.interact({ pos: new V(-90, 1.0, -240), r: 6, label: () => W.S.side === 'clan' ? 'Mesa de guerra del Clan' : 'Mesa de guerra · alistarse en el Clan', enabled: () => W.S.side !== 'council', act: () => W.offer('clan', null) });
    }
    if (W.onBuiltMarket) W.onBuiltMarket(w);
  };
  (function patchFinish() { const CI = G.councilInt, fin = CI.finish; CI.finish = function (w) { const r = fin.apply(this, arguments); try { W.onBuilt(w); } catch (e) { console.error('WAR onBuilt', e); } return r; }; })();

  // ---------- planetas: sedes según el dueño ----------
  (function patchWorld() {
    const Wp = G.World.prototype, mv = Wp.makeVillage;
    Wp.makeVillage = function () {
      const v = mv.apply(this, arguments); if (this.cfg.noVillage || this.kind !== 'planet') return v; const st = W.statusOf(this.def.id), CB = G.clanBase;
      if (st === 'council') v.clan = null;
      else if (st === 'clan') { v.base = null; v.clan = CB.site(this, v, { force: true }) || null; }
      else if (st === 'war') {
        v.clan = v.base ? (CB.site(this, v, { force: true, minDist: 230 }) || null) : null;
      }
      return v;
    };
  })();

  // ---------- planetas: aviso al llegar y refugio del Clan ----------
  let noticeW = null;
  function planetNotice(w) {
    const st = W.worldStatus(w); if (!st) return; const S = W.S, nm = planetName(w.def.id).toUpperCase();
    setTimeout(() => {
      if (G.world !== w) return;
      if (st === 'war') { UI.toast('ZONA DE GUERRA · ' + nm + '. La batalla se libra donde aterrizas (dura 4 minutos). ' + (S.side ? 'Ayuda a tu bando.' : 'En los puestos de mando hay capitanes para alistarte.'), 7000); Bot.say('Esto es un frente: hay batallas a cielo abierto entre el Consejo y el Clan. Se oye desde aquí.', 6500); }
      else if (st === 'clan') { UI.toast(nm + ' · TERRITORIO DEL CLAN SERTITNIEV. ' + (S.side === 'clan' ? 'Aquí estás a salvo del Consejo.' : S.side === 'council' ? 'Eres su enemigo: pisas suelo hostil.' : ''), 6200); }
      else if (st === 'council') { UI.toast(nm + ' · TERRITORIO DEL CONSEJO. ' + (S.side === 'clan' ? 'Eres fugitivo: sus bases te atacarán.' : ''), 5200); }
    }, 3600);
  }
  (function patchLaw() {
    const L = G.law, ds = L.dropSquad; L.dropSquad = function (w, n) { if (W.worldStatus(w) === 'clan') return; return ds.apply(this, arguments); };   // el Consejo no despliega tropas en planetas del Clan
    const hs = L.onHyperStart; L.onHyperStart = function () { hs.apply(this, arguments); if (W.hunters.length) { UI.toast('Has perdido de vista a los saqueadores del Clan… por ahora.', 4200); } W.clearHunters(); W.huntCool = 90; };
    // morir en pleno frente no te lleva a la cárcel: los tuyos te recogen (pierdes el 10 % del dinero)
    const opd = L.onPlayerDeath; L.onPlayerDeath = function () { if (W.S.side && G.warBattle && G.warBattle.inWar()) { if (G.cart) { const loss = Math.round(G.cart.coins * 0.1); G.cart.coins -= loss; if (loss) UI.toast('Caes en combate. Los tuyos te recogen, pero el botín se pierde: -' + loss + ' ¢.', 4200); } return false; } return opd.apply(this, arguments); };
    // un aliado del Consejo no comete delito por llevar el arma en una zona de guerra
    const cr = L.crime; L.crime = function (kind, heat) { if (kind === 'weapon' && W.S.side === 'council') { L._wSkip = L.t; return; } return cr.apply(this, arguments); };
    const als = L.alarmShip; L.alarmShip = function () { if (L._wSkip != null && L._wSkip === L.t) return; return als.apply(this, arguments); };   // (la alarma de «arma desenfundada» tampoco salta para el aliado)
  })();
  (function patchClanDock() {
    const CL = G.clanShip, pt = CL.promptText, ac = CL.accept;
    CL.promptText = function () { if (W.S.side === 'council') { $('prName').textContent = 'LAS FAUCES ESTÁN CERRADAS PARA TI, TRAIDOR'; $('prSub').textContent = 'Fortaleza del Clan Sertitniev · Su flota abrirá fuego'; return; } pt.apply(this, arguments); };
    CL.accept = function () { if (W.S.side === 'council') { UI.hidePrompt(); G.declined.clan = true; UI.warnBig('FAUCES SELLADAS'); setTimeout(() => UI.warnBig(''), 2600); A.play('error'); UI.toast('El Clan no deja entrar a los traidores del Consejo.', 3600); return; } ac.apply(this, arguments); };
  })();
  (function patchHurt() {
    const h0 = Pl.hurt; Pl.hurt = function (n, src) { return h0.call(Pl, n * W.dmgMul(), src); };
  })();

  // ---------- ganchos de equipo (el mercado los rellena) ----------
  W.dmgMul = function () { const h = W.S.gear.helmet; return h === 'colmillo' ? 0.7 : h === 'jefe' ? 0.6 : 1; };
  W.lavaMul = function () { const h = W.S.gear.helmet; return h === 'brasa' || h === 'jefe' ? 0 : 1; };
  W.fallMul = function () { const h = W.S.gear.helmet; return h === 'brasa' || h === 'jefe' ? 0.5 : 1; };
  function applyGear() { if (G.cart) G.cart.CAP = 60 + (W.S.gear.cap || 0); }
  W.applyGear = applyGear;

  // ---------- bucle ----------
  let hudT = 0;
  W.update = function (dt) {
    const S = W.S, L = G.law; ensureUI();
    for (const k in S.grudge) if (S.grudge[k] > 0) S.grudge[k] -= dt;
    if (S.cloakT > 0) { S.cloakT -= dt; if (L.S.heat > 0 && !L.S.fugitive) L.S.heat = Math.max(0, L.S.heat - dt * 1.5); if (L.pursuers.length) L.clearPursuers(); L.searchT = Math.max(L.searchT, 5); if (S.cloakT <= 0) UI.toast('El inhibidor de rastreo se agota: vuelven a localizarte.', 4200); }
    const hh = S.gear.helmet;
    if (hh === 'sombra' || hh === 'jefe') { if (L.S.heat > 0 && !L.S.fugitive && L.t - L.lastCrime > 8) L.S.heat = Math.max(0, L.S.heat - dt * 0.5); L.spawnT = (L.spawnT || 0) + dt * 0.5; }
    // planeta nuevo
    if (G.world !== noticeW) { noticeW = G.world; if (G.world && G.world.kind === 'planet') planetNotice(G.world); if (G.loc !== 'space') W.clearHunters(); }
    // ofensivas del frente
    if (G.state === 'play' && !G.busy) { S.offT -= dt; if (S.offT <= 0) { S.offT = 240 + Math.random() * 120; offensive(); } }
    S.chkT = (S.chkT || 0) - dt; if (S.chkT <= 0) { S.chkT = 5; if (S.side || S.fought) W.checkFinal(null); }
    if (G.warBattle && !(G.world && G.world.life && G.world.life.battles)) G.warBattle.hideHud();
    if (W.warshipOn && (G.world !== warWorld || G.loc !== 'world')) W.warshipOn = false; if (W.shipTag) W.shipTag.style.display = W.warshipOn && Pl.where === 'inside' ? '' : 'none';
    updateHunters(dt); updateClanHostility(dt);
    hudT -= dt; if (hudT <= 0) { hudT = 0.5; W.refreshHunt(); }
    if (W.updateMarket) W.updateMarket(dt);
  };

  // ---------- guardado ----------
  W.exportState = function () { return JSON.parse(JSON.stringify(W.S)); };
  W.importState = function (d) {
    W.S = Object.assign(fresh(), d ? JSON.parse(JSON.stringify(d)) : {}); const f = fresh(); W.S.gear = Object.assign(f.gear, W.S.gear); W.S.gear.items = Object.assign(f.gear.items, W.S.gear.items); W.S.grudge = Object.assign(f.grudge, W.S.grudge);
    W.clearHunters(); applyGear(); W.refreshHunt(); if (W.S.side === 'clan' && G.law) { G.law.S.fugitive = true; }
  };

  // ---------- depuración ----------
  W.dbg = {
    war: v => { W.S = fresh(); applyGear(); if (v === 'council' || v === 'clan') W.join(v); console.log('DBGWAR', W.S.side, G.law.wantedLevel(), W.hunted()); },
    wclick: v => { const e = document.querySelector('#warModal [data-i="' + v + '"]'); console.log('DBGWCLICK', !!e); e && e.click(); },
    wfcine: v => { const a = String(v || '').split('/'); G.warCine.freeze = a[0] !== '' ? +a[0] : null; G.warCine.step = a[1] ? +a[1] : 0; G.warCine.playFinal(PLANET_BY_ID.aurelia).then(() => console.log('DBGWFCINE done')).catch(e => console.error('WFCINE', e)); },
    wcine: v => { const a = String(v || 'council/aurelia').split('/'); (G.warCine.freeze = a[3] != null ? +a[3] : null, G.warCine.play(a[0], PLANET_BY_ID[a[1]], +a[2] || 0)).then(() => console.log('DBGWCINE done')).catch(e => console.error('WCINE', e)); },
    wside: v => { W.S.side = v; if (v === 'clan') G.law.S.fugitive = true; W.refreshHunt(); },
    wfinal: v => { const a = String(v || '').split('/'); W.INITIAL.forEach(id => W.S.fought[id] = true); W.S.final = null; W.S.over = null; W.startFinal(a[0] || W.INITIAL[0]); if (a[1]) W.S.final.cine = true; console.log('DBGWFINAL', JSON.stringify(W.S.final)); },
    werr: () => { window.addEventListener('error', e => console.log('DBGERR', String(e.error && e.error.stack).replace(/\\n/g, ' | '))); },
    wfreeze: v => { G.warCine.freeze = +v; },
    wfought: v => { W.INITIAL.forEach(id => { if (id !== v) W.S.fought[id] = true; }); console.log('DBGWFOUGHT', Object.keys(W.S.fought).length); },
    wdeploy: async v => { await W.deploy(v || undefined); console.log('DBGWDEPLOY', G.world && G.world.def && G.world.def.id, Pl.where, F.state, G.busy); },
    wboard: async () => { const l = G.world.life, b = l.battles.values().next().value; const side = W.S.side, u = b.axis[side], g = b.gate[side]; await W.boardWarship(side, new V(g.x, G.world.groundY(g.x, g.z) + 8, g.z), 0); console.log('DBGWBOARD', W.warshipOn, Pl.where, F.state); },
    wstat: v => { const a = String(v).split('/'); W.setStatus(a[0], a[1]); console.log('DBGWSTAT', a[0], W.statusOf(a[0])); },
    wlist: () => console.log('DBGWLIST', PLANETS.map(p => p.id + ':' + W.statusOf(p.id)).join(' ')),
    wpts: v => { W.addPts(+v || 10); console.log('DBGWPTS', W.S.pts, W.rankName()); },
    wmodal: v => { if (v === 'journal') W.openJournal(); else W.offer(v === 'clan' ? 'clan' : 'council', null); },
    wclose: () => W.closeModal(),
    wcoins: v => { G.cart.coins = +v || 1000; },
    wtalk: v => { const n = G.councilInt.state().npcs.find(x => new RegExp(v).test(x.name || '')); console.log('DBGWTALK', n ? n.name : 'nadie'); if (n) n.talk(); },
    wshow: () => console.log('DBGWSHOW', JSON.stringify({ side: W.S.side, pts: W.S.pts, kills: W.S.kills, stat: W.S.stat, front: W.S.front, helmet: W.S.gear.helmet, cap: W.S.gear.cap, fug: G.law.S.fugitive, hunted: W.hunted(), CAP: G.cart.CAP })),
    wgear: v => { const g = W.S.gear; String(v).split('/').forEach(id => { if (id === 'items') { g.items.inhib = 1; g.items.horn = 2; g.items.kit = 1; } else { g.owned[id] = 1; g.helmet = id; } }); W.applyGear(); console.log('DBGWGEAR', g.helmet, JSON.stringify(g.items)); },
    whlog: () => console.log('DBGWHLOG', W.hunters.length, W.hunters.map(p => Math.round(p.m.position.distanceTo(F.pos)) + ':' + Math.round(p.hp)).join(' '), 'loc', G.loc, 'cool', W.huntCool.toFixed(0)),
    whnear: v => { const fw = new V(-Math.sin(F.yaw), 0, -Math.cos(F.yaw)); W.hunters.forEach((p, i) => { p.m.position.copy(F.pos).addScaledVector(fw, (+v || 900) + i * 200); p.vel.set(0, 0, 0); }); },
    wdock: () => { G.clanShip.accept(); console.log('DBGWDOCK', G.declined.clan, G.clanShip.docking ? 'docking' : 'no'); },
    whunt: v => { for (let i = 0; i < (+v || 2); i++) spawnHunter(); console.log('DBGWHUNT', W.hunters.length); }
  };
  return W;
})();
