/* ============================================================
   NINPHADORAH — war_market.js
   MERCADO NEGRO del Clan (en su fortaleza) y EQUIPO.
   · Baja el carrito de carga en el hangar de las Fauces, llévalo al
     mercado negro y habla con un mercader: el Clan compra de todo sin
     impuestos (la mercancía de reservas protegidas, a precio de oro).
   · Trueque: la mercancía robada de reservas protegidas ("reserva") se
     cambia por CASCOS ESPECIALES y objetos funcionales.
   · Equipo: un casco equipado a la vez; consumibles desde el diario (J).
   ============================================================ */
'use strict';

(function () {
  const W = G.war, Pl = G.player, $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/</g, '&lt;');
  const planetName = id => (PLANET_BY_ID[id] || { name: id }).name;

  // ---------- catálogo ----------
  const OFFERS = [
    { id: 'colmillo', kind: 'helmet', name: 'Casco Colmillo', res: 4, coins: 0, desc: 'Cráneo de oso con visera de hierro. Recibes un 30 % menos de daño.' },
    { id: 'ojo', kind: 'helmet', name: 'Casco Ojo de Cuervo', res: 5, coins: 0, desc: 'Visor robado a un explorador del Consejo: radar táctico con aliados, enemigos y criaturas a 110 m.' },
    { id: 'brasa', kind: 'helmet', name: 'Casco de Brasa', res: 6, coins: 0, desc: 'Forjado en las calderas de la fortaleza: inmune a la lava; las caídas duelen la mitad.' },
    { id: 'sombra', kind: 'helmet', name: 'Casco Sombra', res: 8, coins: 0, desc: 'Apaga tu rastro: la búsqueda del Consejo se enfría mucho más rápido y los perseguidores tardan el doble en aparecer.' },
    { id: 'jefe', kind: 'helmet', name: 'Casco del Jefe Sertitniev', res: 20, coins: 300, need: 25, desc: 'El casco de Radomir en persona: reúne los cuatro anteriores, recibes un 40 % menos de daño y cobras más por cada enemigo. Solo para rango «Rompehuesos» o superior (25 puntos de guerra).' },
    { id: 'bodega', kind: 'upgrade', name: 'Bodega reforzada', res: 3, coins: 180, max: 2, desc: '+40 de capacidad para el carrito de carga.' },
    { id: 'inhib', kind: 'item', name: 'Inhibidor de rastreo', res: 2, coins: 90, desc: 'Consumible: durante 4 minutos nadie te persigue (ni naves ni escuadras) y tu nivel de búsqueda se enfría.' },
    { id: 'horn', kind: 'item', name: 'Cuerno de guerra', res: 1, coins: 60, desc: 'Consumible: en plena batalla, cinco berserkers combaten a tu lado durante 95 s.' },
    { id: 'kit', kind: 'item', name: 'Botiquín de campaña', res: 1, coins: 40, desc: 'Consumible: recuperas 70 de salud.' }
  ];
  const BY_ID = {}; OFFERS.forEach(o => BY_ID[o.id] = o);
  const ITEM_NAME = { inhib: 'Inhibidor de rastreo', horn: 'Cuerno de guerra', kit: 'Botiquín de campaña' };
  W.OFFERS = OFFERS;

  // ---------- reserva ----------
  const C = () => G.cart;
  const reserveList = () => Object.values(C().items).filter(i => i.prot).sort((a, b) => a.base - b.base);
  const reserveCount = () => reserveList().reduce((a, i) => a + i.n, 0);
  function payReserve(n) { let rest = n; for (const it of reserveList()) { while (it.n > 0 && rest > 0) { it.n--; rest--; } if (it.n <= 0) delete C().items[it.k]; if (rest <= 0) break; } C().refresh(); }
  const sellPrice = it => Math.max(1, Math.round(it.base * (it.prot ? 1.15 : 0.9)));
  const owned = id => W.S.gear.owned[id] || 0;

  // ---------- equipo ----------
  W.equip = function (id) {
    const g = W.S.gear; if (id && !g.owned[id]) return; g.helmet = id || null; W.applyGear(); A.play('suit');
    UI.toast(id ? BY_ID[id].name + ' equipado.' : 'Te quitas el casco especial.', 2600);
  };
  W.useItem = function (id) {
    const g = W.S.gear; if (!g.items[id]) return false;
    if (id === 'kit') { if (Pl.health >= 100) { UI.toast('Ya estás sano.', 1600); return false; } Pl.heal(70); A.play('ok'); UI.toast('Botiquín de campaña: +70 de salud.', 2400); }
    else if (id === 'inhib') { W.S.cloakT = 240; G.law.clearPursuers(); W.clearHunters(); A.play('suit'); UI.toast('Inhibidor de rastreo activo: 4 minutos sin persecución.', 4200); Bot.say('Señal enmascarada. Nadie nos sigue… por cuatro minutos.', 4500); }
    else if (id === 'horn') { if (!G.warBattle.summon()) { UI.toast('El cuerno solo suena en plena batalla, junto al frente y alistado en un bando.', 3600); A.play('error'); return false; } }
    g.items[id]--; return true;
  };
  W.gearHTML = function () {
    const g = W.S.gear; let h = `<h4>Equipo</h4>`;
    const hel = OFFERS.filter(o => o.kind === 'helmet' && g.owned[o.id]);
    if (!hel.length) h += `<div class="row"><span class="nm">Sin cascos especiales<small>Se consiguen en el mercado negro del Clan a cambio de mercancía de reservas protegidas.</small></span></div>`;
    hel.forEach(o => { const on = g.helmet === o.id; h += `<div class="row"><span class="nm"><b>${esc(o.name)}</b>${on ? ' <span class="tag">EQUIPADO</span>' : ''}<small>${esc(o.desc)}</small></span><span class="rt"><span class="btn2" data-gear="${on ? 'unequip' : 'equip'}" data-id="${o.id}">${on ? 'QUITAR' : 'EQUIPAR'}</span></span></div>`; });
    const its = Object.keys(g.items).filter(k => g.items[k] > 0);
    its.forEach(k => { h += `<div class="row"><span class="nm"><b>${esc(ITEM_NAME[k])} ×${g.items[k]}</b><small>${esc(BY_ID[k].desc)}</small></span><span class="rt"><span class="btn2" data-gear="use" data-id="${k}">USAR</span></span></div>`; });
    if (W.S.cloakT > 0) h += `<div class="row"><span class="nm">Inhibidor activo<small>Quedan ${Math.ceil(W.S.cloakT)} s sin persecución.</small></span></div>`;
    if (g.cap) h += `<div class="row"><span class="nm">Bodega reforzada +${g.cap}<small>Capacidad del carrito: ${C() ? C().CAP : 60}.</small></span></div>`;
    return h;
  };
  W.wireGear = function (m) {
    m.querySelectorAll('[data-gear]').forEach(b => b.onclick = () => { const a = b.dataset.gear, id = b.dataset.id; if (a === 'equip') W.equip(id); else if (a === 'unequip') W.equip(null); else if (a === 'use') { W.closeModal(); setTimeout(() => W.useItem(id), 80); return; } W.openJournal(); setTimeout(W.openJournal, 30); });
  };

  // ---------- panel del mercado ----------
  let cur = null;
  W.openMarket = function (npc) {
    const w = G.world, c = C(); if (!w || w.kind !== 'clan') return;
    if (W.S.side === 'council') { if (npc) npc.say('¡Fuera de aquí, traidor!'); return; }
    if (c.st !== 'out' || !c.near(45)) {
      if (npc && npc.say) npc.say('¿Y la mercancía? Trae tu carrito: sácalo de la esclusa de tu nave, en el hangar, y empújalo hasta aquí.');
      UI.toast('Para comerciar necesitas tu CARRITO DE CARGA: en tu nave (esclusa) pulsa E junto a él, sal con el traje por la escotilla y llévalo hasta el mercado negro.', 7200); A.play('error'); return;
    }
    cur = { npc }; if (!renderMarket(true)) cur = null;
  };
  function renderMarket(first) {
    const c = C(), S = W.S, g = S.gear, res = reserveCount(), items = Object.values(c.items);
    let left = `<h4>Tu carga · ${c.totalW()}/${c.CAP} · reserva disponible: <b style="color:var(--or)">${res}</b></h4>`;
    if (!items.length) left += `<div class="row"><span class="nm">Vacío<small>Recoge plantas, minerales y criaturas con E. Lo de las reservas protegidas es lo que más vale aquí.</small></span></div>`;
    items.sort((a, b) => (b.prot ? 1 : 0) - (a.prot ? 1 : 0) || (a.cat < b.cat ? -1 : 1)).forEach(it => {
      left += `<div class="row"><span class="nm">${esc(it.name)} ×${it.n}<small>de ${esc(planetName(it.planet))}${it.prot ? ' · <span class="tag bad">RESERVA PROTEGIDA</span>' : ''}</small></span><span class="rt"><span class="pr">${sellPrice(it)} ¢</span><span class="btn2" data-m="sell1" data-k="${esc(it.k)}">VENDER 1</span>${it.n > 1 ? `<span class="btn2" data-m="sellall" data-k="${esc(it.k)}">TODO</span>` : ''}</span></div>`;
    });
    let right = `<h4>Trueques del Clan · ${c.coins} ¢</h4><p style="font-size:14px;color:var(--dim)">Los cascos no se pagan con monedas: <b>solo con mercancía de reservas protegidas</b> (cada pieza cuenta). El Clan paga lo robado con lo que no se compra.</p>`;
    OFFERS.forEach(o => {
      const have = owned(o.id), maxed = o.kind === 'helmet' ? have > 0 : o.kind === 'upgrade' ? have >= o.max : false, lacksPts = o.need && S.pts < o.need;
      const ok = !maxed && !lacksPts && res >= o.res && c.coins >= (o.coins || 0);
      const cost = `${o.res} pieza${o.res > 1 ? 's' : ''} de reserva${o.coins ? ' + ' + o.coins + ' ¢' : ''}`;
      right += `<div class="row"><span class="nm"><b>${esc(o.name)}</b>${have && o.kind !== 'item' ? ' <span class="tag">' + (o.kind === 'upgrade' ? have + '/' + o.max : 'TUYO') + '</span>' : ''}${o.kind === 'item' && g.items[o.id] ? ' <span class="tag">tienes ' + g.items[o.id] + '</span>' : ''}<small>${esc(o.desc)}</small></span><span class="rt"><span class="pr">${cost}</span><span class="btn2${ok ? '' : ' off'}" data-m="buy" data-id="${o.id}">${maxed ? 'YA LO TIENES' : lacksPts ? 'RANGO INSUFICIENTE' : 'TROCAR'}</span></span></div>`;
    });
    const html = `<div class="top"><span>CARGA <b>${c.totalW()}/${c.CAP}</b></span><span>CRÉDITOS <b>${c.coins} ¢</b></span><span>RESERVA <b>${res}</b></span></div><div class="cols"><div class="col">${left}</div><div class="col">${right}</div></div>`;
    const o = { title: 'MERCADO NEGRO · ' + (cur && cur.npc ? esc(cur.npc.name) : 'FORTALEZA SERTITNIEV'), sub: 'Sin preguntas, sin impuestos del Consejo. Lo robado se vende, y lo vendido se olvida.', html, foot: 'Esc: cerrar', onClose: () => { cur = null; }, onRender: m => m.querySelectorAll('[data-m]').forEach(b => b.onclick = () => marketAct(b.dataset)) };
    if (first) return W.modal(o);
    // re-render sin cerrar
    W.updateModal(o); return true;
  }
  W.updateModal = function (o) { W.setModalContent(o); };
  function marketAct(d) {
    const c = C(); if (!cur) return;
    if (d.m === 'sell1' || d.m === 'sellall') {
      const it = c.items[d.k]; if (!it) return; const n = d.m === 'sellall' ? it.n : 1, pr = sellPrice(it) * n; c.take(d.k, n); c.coins += pr; A.play('ok'); UI.toast('Vendes ' + n + ' × ' + it.name + ' por ' + pr + ' ¢.' + (it.prot ? ' «Esto no ha pasado por aquí.»' : ''), 3200);
      if (cur.npc && cur.npc.say && it.prot) cur.npc.say('Mercancía de reserva… no vi nada, no oí nada. Toma.');
    } else if (d.m === 'buy') {
      const o = BY_ID[d.id], g = W.S.gear; if (!o) return; const have = owned(o.id);
      if (reserveCount() < o.res || c.coins < (o.coins || 0) || (o.kind === 'helmet' && have) || (o.kind === 'upgrade' && have >= o.max) || (o.need && W.S.pts < o.need)) { A.play('error'); return; }
      payReserve(o.res); c.coins -= o.coins || 0;
      if (o.kind === 'helmet') { g.owned[o.id] = 1; if (!g.helmet) { g.helmet = o.id; } W.applyGear(); UI.toast('«' + o.name + '» es tuyo y ya lo llevas puesto. (Puedes cambiarlo en el diario, J.)', 5200); }
      else if (o.kind === 'upgrade') { g.owned[o.id] = have + 1; g.cap += 40; W.applyGear(); UI.toast('Bodega reforzada: capacidad del carrito ' + c.CAP + '.', 3600); }
      else { g.items[o.id] = (g.items[o.id] || 0) + 1; UI.toast(o.name + ' ×1. Úsalo desde el diario de guerra (J).', 3600); }
      A.play('ok'); if (cur.npc && cur.npc.say) cur.npc.say(o.kind === 'helmet' ? 'Buen casco, buen trato. Que no te lo abollen.' : 'Trato hecho. Y no me conoces.');
    }
    renderMarket(false);
  }
  // ---------- mercaderes de la fortaleza ----------
  W.onBuiltMarket = function (w) {
    if (w.kind !== 'clan') return; const npcs = G.councilInt.state().npcs;
    for (const re of [/Mercader Vrax/, /Chatarrero Ixx/, /Armero Pyotr/, /Domador Quill/, /Chatarrero Dmitri/]) { const n = npcs.find(x => re.test(x.name || '')); if (n) { n.talk = function () { W.openMarket(this); }; } }
    const fx = 81, fz = -94;
    G.councilInt.interact({ pos: new THREE.Vector3(fx, 1.0, fz + 5.5), r: 5.5, label: () => 'Mercado negro · comerciar (necesitas tu carrito)', enabled: () => W.S.side !== 'council', act: () => W.openMarket(null) });
  };
  W.dbg.wprot = v => { const c = C(); const mk = (k, name, planet, base, n, prot) => { c.items[k] = { k, name, cat: 'flower', planet, base, diff: prot ? 5 : 2, prot, w: 1, col: '#ff9ad0', n }; }; mk('glowFlower@sylvaria', 'Flor luminosa', 'sylvaria', 90, +v || 8, true); mk('kelp@thalassia', 'Alga luminosa', 'thalassia', 120, 4, true); mk('tree@ignis', 'Leña', 'ignis', 18, 5, false); c.coins = 500; c.refresh(); console.log('DBGWPROT', Object.keys(c.items).length, c.totalW()); };
  W.dbg.wmarket = () => { const n = G.councilInt.state().npcs.find(x => /Mercader Vrax/.test(x.name || '')); console.log('DBGWMARKET', !!n, G.cart.st, G.cart.near(45)); if (n) n.talk(); };
  W.dbg.wbuy = v => { const b = document.querySelector('#warModal [data-m=buy][data-id=' + v + ']'); console.log('DBGWBUY', !!b); b && b.click(); console.log('DBGWBUY2', JSON.stringify(W.S.gear), G.cart.coins, G.cart.CAP); };
  let seenRoom = null;
  W.updateMarket = function (dt) {
    const w = G.world; if (!w || w.kind !== 'clan') { seenRoom = null; return; } const r = G.councilInt.state().cur;
    if (r && r.id === 'mercado' && seenRoom !== 'mercado') { seenRoom = 'mercado'; if (!W._mkTold) { W._mkTold = 1; setTimeout(() => UI.toast('MERCADO NEGRO · Trae tu carrito de carga (nave → esclusa → E junto a él). Aquí se vende sin impuestos y la mercancía de reservas protegidas se cambia por cascos especiales.', 9000), 600); } }
    else if (!r || r.id !== 'mercado') seenRoom = r ? r.id : null;
  };
})();
