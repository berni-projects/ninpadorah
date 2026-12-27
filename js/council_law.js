/* ============================================================
   NINPHADORAH — council_law.js
   La LEY del Consejo: registro de delitos, nivel de búsqueda,
   arrestos, escolta a la cárcel (con fuga posible), condena,
   persecución con naves en el espacio y escuadras en los planetas.
   ============================================================ */
'use strict';

G.law = (function () {
  const L = {}, CE = G.council, CI = G.councilInt;
  const fresh = () => ({ rec: { killed: 0, killedPl: {}, atk: {}, assaults: 0, fled: 0, hit: 0, kills: 0, base: 0, threats: 0, incited: 0, creatures: 0, weapon: 0, prov: 0, breakout: 0, poach: 0 }, good: { gifts: 0, peace: 0, quests: 0, followers: 0, crew: 0 }, heat: 0, fugitive: false, priors: 0, resident: false, probation: false, sentence: null, jailed: false, verdicts: 0, hit: {} });
  L.S = fresh(); L.trialOn = false; L.lockMove = false; L.escort = null; L.pursuers = []; L.bolts = []; L.fx = []; L.lastCrime = -999; L.t = 0; L.searchT = 0; L.shipAlarm = false;
  const LS = () => L.S;
  const pid = () => (G.world && G.world.def && G.world.def.id) || '?';
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // ---------- nivel de búsqueda ----------
  L.wantedLevel = function () { const s = LS(); if (s.fugitive) return 5; const h = s.heat; return h < 12 ? 0 : h < 35 ? 1 : h < 70 ? 2 : h < 120 ? 3 : 4; };
  let lastLvl = 0;
  function addHeat(h) { const s = LS(); s.heat = Math.min(220, s.heat + h); L.lastCrime = L.t; refreshHud(); }
  function refreshHud() {
    const lv = L.wantedLevel(), box = document.getElementById('wanted'); if (!box) return;
    if (lv !== lastLvl) { if (lv > lastLvl && lv >= 1) { UI.toast(lv >= 5 ? '★★★★★ FUGITIVO DEL CONSEJO' : 'NIVEL DE BÚSQUEDA ' + '★'.repeat(lv) + ' — el Consejo tiene tu descripción', 3800); A.play('error'); } else if (lv < lastLvl && lv === 0) UI.toast('El Consejo ha perdido tu rastro… por ahora.', 3600); lastLvl = lv; }
    box.classList.toggle('hidden', lv === 0); box.innerHTML = lv ? `BUSCADO <b>${'★'.repeat(lv)}${'☆'.repeat(5 - lv)}</b>${LS().fugitive ? ' · FUGITIVO' : ''}` : '';
  }
  L.crime = function (kind, heat) { const s = LS(); s.rec[kind] = (s.rec[kind] || 0) + 1; addHeat(heat || 0); };
  L.good = function (kind) { LS().good[kind] = (LS().good[kind] || 0) + 1; };

  // ---------- ganchos de delitos ----------
  L.onAttackVillage = function (v, why) { const r = LS().rec; if (why === 'ataque') { r.atk[pid()] = (r.atk[pid()] || 0) + 1; addHeat(10); } else { r.prov++; addHeat(3); } };
  L.onVillagerHit = function (n, killed) {
    const s = LS(), r = s.rec; if (killed) { r.killed++; r.killedPl[pid()] = (r.killedPl[pid()] || 0) + 1; addHeat(25); } else if (!s.hit[n.id]) { s.hit[n.id] = 1; r.assaults++; addHeat(2); }
    L.alertBases(G.player.worldPos, 70, killed ? 2 : 0);
  };
  L.onEscaped = function () { LS().rec.fled++; addHeat(5); };
  L.onCreatureKill = function () { LS().rec.creatures++; };
  L.onCouncilHurt = function (n, by) {
    if (by !== 'player') return; const s = LS(); if (!n._hurt) { n._hurt = 1; s.rec.hit++; addHeat(14); if (n.w.kind === 'planet' || n.w.kind === 'dimension') s.rec.base++; }
    n.hostile = true; L.alarm(n.w, n.pos, 120);
  };
  L.onCouncilKill = function (n) { const s = LS(); s.rec.kills++; addHeat(30); L.alarm(n.w, n.pos, 160); };
  L.alarm = function (w, pos, r) {
    if (w && w.kind === 'council') { L.alarmShip(); return; }
    const life = w && w.life; if (!life || !life.soldiers) return; for (const n of life.soldiers) if (!n.dead && Math.hypot(n.pos.x - pos.x, n.pos.z - pos.z) < r) n.hostile = true;
  };
  L.alertBases = function (pos, r, lvl) { const life = G.world && G.world.life; if (!life || !life.soldiers) return; for (const n of life.soldiers) { if (n.dead) continue; if (Math.hypot(n.pos.x - pos.x, n.pos.z - pos.z) < r) { n.hostile = true; } } };
  L.alarmShip = function () {
    if (L.shipAlarm) return; L.shipAlarm = true; UI.warnBig('ALARMA · INTRUSO ARMADO EN LA NAVE'); A.play('error'); A.tone(220, 0.8, 'sawtooth', 0.12, null, 0, 440); setTimeout(() => A.tone(220, 0.8, 'sawtooth', 0.12, null, 0, 440), 900);
    for (const n of CI.state().npcs) if (n.armed && !n.dead && !n.captive) n.hostile = true; addHeat(20); Bot.say('¡Alarma! ¡Toda la nave nos persigue! ¡Corre al hangar!', 5000); setTimeout(() => UI.warnBig(''), 6000);
  };

  // ---------- sala actual ----------
  L.onRoom = function (room) {
    const w = G.world; if (!w || w.kind !== 'council') return;
    if (room.id === 'tribunal' && !L.trialOn && !L.escort && !LS().jailed && !G.busy && !L.arresting) { const s = LS(), dirty = T_score().net > 0; if (!s.resident || dirty) { setTimeout(() => { if (G.world === w && !L.trialOn && !G.busy && G.player.where === 'outside' && CI.roomAt(G.player.worldPos.x, G.player.worldPos.z) === room) G.court.run({ arrested: false }); }, 900); } }
  };
  const T_score = () => G.court.score(LS());

  // ---------- atraque / entrada en la nave ----------
  L.onApproach = function () { const lv = L.wantedLevel(); if (lv >= 3) Bot.say('Nos acercamos al Consejo y estamos buscados. Esto es mala idea, viajero.', 5500); else Bot.say('La nave del Consejo. Ahí se juzga a todos… incluidos nosotros. Con cuidado.', 5500); };
  L.onDocked = function (opts) {
    opts = opts || {}; L.shipAlarm = false; L.clearPursuers(); const lv = L.wantedLevel();
    if (opts.arrested) { G.court.run({ arrested: true, reason: opts.reason }); return; }
    UI.subtitle('[Altavoz] Nave NINPHADORAH: atraque concedido en el hangar principal.', 4800);
    if (LS().jailed) { CI.setCell(true); }
    if (lv >= 3) { L.lockdown = true; setTimeout(() => UI.subtitle('[Altavoz] Nave buscada por el Consejo: salga con las manos visibles o será detenida.', 5200), 3500); Bot.say('Nos han reconocido. Si no salimos, vendrán a por nosotros.', 5000); setTimeout(() => { if (G.world && G.world.kind === 'council' && L.lockdown && !G.busy && !L.trialOn) L.arrest('atraque de nave buscada'); }, 22000); }
    else { L.lockdown = false; const s = LS(); setTimeout(() => { if (G.world && G.world.kind === 'council') { if (!s.resident || T_score().net > 0) UI.toast('Preséntate en el TRIBUNAL (al fondo de la Gran Avenida) para tu audiencia. E en la escotilla para salir.', 7000); else UI.toast('Eres residente de honor del Consejo: tu camarote de invitado te espera.', 5000); } }, 2500); }
  };
  L.requestUndock = async function () {
    if (G.busy || L.trialOn) return;
    if (L.lockdown && !LS().fugitive) { UI.toast('El hangar está sellado por orden del Consejo.', 3200); A.play('error'); return; }
    if (LS().jailed) { UI.toast('Estás preso: resuelve el recurso lógico del terminal de la celda.', 3000); return; }
    const wanted = L.wantedLevel(); if (wanted >= 1 && !LS().fugitive && !LS().resident && T_score().net > 12) UI.toast('Sales sin haber sido juzgado: el Consejo tomará nota.', 3600);
    await G.leaveWorldToSpace(); L.onUndocked();
  };
  L.onUndocked = function () { L.lockdown = false; L.searchT = 0; if (L.wantedLevel() >= 3) { UI.toast('Las naves del Consejo te han visto salir. ¡Corre! Un hiperviaje te hará perder su rastro.', 5200); Bot.say('Tenemos caza detrás. Abre el mapa (M) y haz un hiperviaje.', 5500); } };

  // ---------- arresto ----------
  L.arrest = async function (reason) {
    if (L.arresting || (G.world && G.world.kind === 'council' && L.trialOn)) return; L.arresting = true; G.busy = true; const P = G.player; P.weapon.drawn = false; P.health = Math.max(P.health, 70); UI.warnBig(''); A.play('error'); L.clearPursuers();
    try {
      if (G.social) { G.social.followers.forEach(n => { if (n.fol) n.fol = null; }); G.social.followers.length = 0; }
      await UI.fade(1, 1000, 'DETENIDO POR EL CONSEJO'); L.escort = null; L.lockMove = false; L.shipAlarm = false;
      G.busy = false; await CI.enter({ arrested: true, reason }); L.lockdown = false;
    } catch (e) { console.error('ARRESTO', e); G.busy = false; }
    L.arresting = false;
  };
  L.onPlayerDeath = function () {
    if (L.arresting) return true; const w = G.world, lv = L.wantedLevel();
    if (w && w.kind === 'council') { if (L.trialOn) return true; if (LS().jailed) { G.player.health = 100; return true; } if (L.shipAlarm || LS().fugitive || L.escort) { L.arrest('muerte durante la fuga'); return true; } return false; }
    if (lv >= 2 || LS().fugitive) { L.arrest('abatido por las fuerzas del Consejo'); return true; }
    return false;
  };

  // ---------- veredicto ----------
  L.onVerdict = async function (res) {
    const s = LS(); s.verdicts++; const fresh0 = fresh();
    if (res.verdict === 'death' && G.hs) { s.rec = fresh0.rec; s.heat = 0; s.sentence = null; s.jailed = false; L.shipAlarm = false; await G.hs.resurrect('clan', 'sentencia'); return; }
    if (res.verdict === 'innocent' || res.verdict === 'warning') {
      s.rec = fresh0.rec; s.heat = 0; s.fugitive = false; s.resident = true; s.probation = res.verdict === 'warning'; if (res.verdict === 'warning') s.priors++; s.hit = {}; refreshHud(); L.lockdown = false; L.shipAlarm = false;
      if (res.verdict === 'warning' && res.fine > 0 && G.cart) { const p = G.cart.pay(res.fine); UI.toast('MULTA del Consejo: ' + p.paid + ' ¢ descontados' + (p.seized ? ' y mercancía embargada por valor de ' + p.seized + ' ¢ (no te alcanzaba el dinero)' : '') + '.', 7000); }
      A.setDrone([65.4, 98, 130.8], 0.045, 'sine'); UI.toast(res.verdict === 'innocent' ? 'Eres huésped honorario del Consejo: puedes vivir a bordo el tiempo que quieras (camarote 6).' : 'Amonestado y en libertad vigilada. Puedes quedarte a bordo… portándote bien.', 6200);
      Bot.say(res.verdict === 'innocent' ? '¡Somos libres y encima nos dan camarote! Te dije que éramos buena gente.' : 'Uf… Libres. Pero tomemos nota: el Consejo no perdona dos veces.', 6000);
    } else {
      s.sentence = { years: res.years }; L.startEscort();
    }
  };

  // ---------- escolta a prisión ----------
  const PATH = [[0, -380], [0, -326], [0, -300], [0, -209], [-12, -209], [-25.5, -209], [-25.5, -220.5], [-25.5, -229]];
  L.PATH = PATH;
  L.startEscort = function () {
    const P = G.player, w = G.world; L.shipAlarm = false; L.lockMove = true; G.busy = false; P.weapon.drawn = false;
    const guards = []; for (let i = 0; i < 4; i++) { const n = CI.npc(w, { kind: 'soldado', role: 'soldado', x: P.worldPos.x + (i % 2 ? 1.6 : -1.6), z: P.worldPos.z + (i < 2 ? -2 : 2), yaw: 0, seed: 7000 + i, name: 'Escolta ' + G.cnpc.makeName(), untalkable: true, acc: 0.55, dmg: 7 }); n.captive = false; n.escort = true; guards.push(n); }
    L.escort = { i: 0, guards, broke: false, t: 0 }; UI.toast('Los soldados te escoltan a la Cárcel Gigante. Si quieres escapar… tendrás que luchar (P para armar, clic para disparar).', 7000); Bot.say('Nos llevan a la cárcel. Tengo una idea terrible y ninguna mejor: ¿dispararles?', 6500);
  };
  function updateEscort(dt) {
    const E = L.escort, P = G.player; if (!E) return; E.t += dt; if (G.busy) return;
    if (!E.broke) {
      const dead = E.guards.filter(n => n.dead).length, hurt = E.guards.some(n => n._hurt);
      if ((P.weapon.drawn && G.input.lmb) || dead || hurt) { L.breakout(); return; }
      const wp = PATH[E.i]; const dx = wp[0] - P.worldPos.x, dz = wp[1] - P.worldPos.z, d = Math.hypot(dx, dz); const sp = 2.7;
      if (d < 0.8) { E.i++; if (E.i >= PATH.length) { L.jail(); return; } } else { P.worldPos.x += dx / d * sp * dt; P.worldPos.z += dz / d * sp * dt; const c = CI.collide(P.worldPos.x, P.worldPos.z, 0.4); P.worldPos.x = c.x; P.worldPos.z = c.z; P.bob += sp * dt * 2.2; P.stepD += sp * dt; if (P.stepD > 1.7) { P.stepD = 0; A.play('step', { vol: 0.9, f: 800 }); } }
      const dir = d > 0.01 ? { x: dx / d, z: dz / d } : { x: 0, z: -1 }; E.guards.forEach((n, i) => { const f = i < 2 ? 2.2 : -2.2, sd = (i % 2 ? 1 : -1) * 1.5; n.mode = 'escortWalk'; n.mspeed = 3.4; n.mtarget = { x: P.worldPos.x + dir.x * f - dir.z * sd, z: P.worldPos.z + dir.z * f + dir.x * sd }; n.face && 0; });
    }
  }
  L.breakout = function () {
    const E = L.escort; if (!E || E.broke) return; E.broke = true; L.lockMove = false; const s = LS(); s.fugitive = true; s.heat = Math.max(s.heat, 150); s.rec.breakout++; refreshHud();
    E.guards.forEach(n => { n.mode = null; n.mtarget = null; n.hostile = true; n.hp = Math.max(n.hp, 40); }); L.alarmShip(); UI.toast('¡Te resistes al arresto! Escapa al HANGAR y huye en tu nave.', 5600); Bot.say('¡Corre al hangar! ¡Está al sur de la Gran Avenida!', 5000);
    L.reinforceT = 12;
  };
  L.jail = function () {
    const E = L.escort, s = LS(); L.escort = null; L.lockMove = false; s.jailed = true; CI.setCell(true); E.guards.forEach(n => { n.mode = null; n.mtarget = null; n.hostile = false; n.state = 'idle'; });
    UI.toast('La celda se cierra tras de ti. Usa la lógica en el terminal de la celda (E) para presentar un recurso y salir.', 6200); A.play('door'); A.tone(120, 1.0, 'sawtooth', 0.1, null, 0, 60); Bot.say('Aquí estoy, encerrado como un hámster de lujo. El terminal de la celda tiene un recurso de revisión: pulsa E y razonemos la salida.', 6500);
    // los escoltas se retiran
    E.guards.forEach((n, i) => setTimeout(() => { n.state = 'patrol'; n.route = [[-25.5, -205, 1], [-9, -209, 1]]; }, 4000));
  };
  L.jailed = () => !!LS().jailed;
  // Salida por la lógica: el terminal de revisión de la celda solo acepta un recurso si demuestras
  // razonamiento sólido en tres pruebas. No existe la opción de "cumplir la condena".
  const PUZZLES = [
    { title: 'PRUEBA 1 · LAS DOS PUERTAS', text: 'Dos guardias custodian dos puertas: una lleva a la libertad y la otra a un pozo. Uno SIEMPRE dice la verdad y el otro SIEMPRE miente (no sabes cuál es cuál). Solo puedes hacer UNA pregunta a UNO de ellos. ¿Cuál haces?',
      opts: ['«¿Cuál es la puerta de la libertad?»', '«Si le preguntara al otro guardia cuál es la puerta de la libertad, ¿qué señalaría?» (y tomo la contraria)', '«¿Eres el guardia que dice la verdad?»'], ok: 1,
      yes: 'Correcto: el veraz señala la puerta falsa (porque el otro mentiría) y el mentiroso también (miente sobre lo que diría el veraz). Siempre eliges la contraria.', no: ['Si el guardia es el mentiroso, te lleva al pozo: así no distingues nada. Piensa en una pregunta que ambos respondan igual.', 'Los dos responderían «sí»: el mentiroso mentiría y diría que es veraz. No te da información. Combina a los dos guardias en una pregunta.'] },
    { title: 'PRUEBA 2 · EL CERRAJERO', text: 'Entre tres presos, uno es el cerrajero. A dice: «B es el cerrajero». B dice: «Yo no soy el cerrajero». C dice: «A miente». Solo UNO de los tres dice la verdad. ¿Quién es el cerrajero?',
      opts: ['A', 'B', 'C'], ok: 1,
      yes: 'Correcto. Si fuera A: B y C dirían verdad (2 verdades). Si fuera C: B y C dirían verdad (2 verdades). Solo con B hay exactamente una verdad (la de A).', no: ['Pruébalo: supón que es ese preso y cuenta cuántos dicen la verdad. Debe salir exactamente UNA.', 'Cuenta las frases verdaderas en cada hipótesis. Con la tuya salen dos. Debe haber solo una.'] },
    { title: 'PRUEBA 3 · LA CLAVE DE LA CELDA', text: 'La cerradura muestra la serie: 2 · 3 · 5 · 8 · 13 · ?  Cada término depende de los anteriores. ¿Cuál es el siguiente número?',
      opts: ['18', '21', '26'], ok: 1,
      yes: 'Correcto: cada número es la suma de los dos anteriores (8 + 13 = 21).', no: ['Mira las diferencias entre términos: 1, 2, 3, 5… ¿qué patrón siguen?', 'Cada término es la suma de los dos anteriores: 5 + 8 = 13, así que 8 + 13 = ?'] }
  ];
  L.appeal = async function () {
    const s = LS(); if (!s.jailed || G.busy) return; const T = G.court, P = G.player; G.busy = true; T.on = true; T.auto = !!T.auto; let out = false;
    try {
      await T.say('TERMINAL DE REVISIÓN', `Recluso ${P.name || 'NINPHADORAH'}: condena de ${(s.sentence && s.sentence.years) || 5} años. El reglamento del Consejo solo admite un recurso de revisión a quien demuestre razonamiento sólido: tres pruebas lógicas. Si fallas, puedes reintentar. Nadie sale de aquí por fuerza… ni por paciencia.`, { color: '#7affc0' });
      for (let i = 0; i < PUZZLES.length && !out; i++) {
        const z = PUZZLES[i]; let tries = 0;
        for (;;) {
          T.autoChoice = z.ok;
          const k = await T.choose(z.title, z.text, z.opts.concat(['Apartarme del terminal']), { color: '#7affc0' });
          if (k === z.opts.length) { out = true; break; }
          if (k === z.ok) { A.play('ok'); await T.say('TERMINAL', z.yes, { color: '#7affc0' }); break; }
          A.play('error'); await T.say('TERMINAL', 'Respuesta incorrecta. ' + z.no[Math.min(tries++, z.no.length - 1)], { color: '#ff8a7a' });
        }
      }
      if (!out) {
        await T.say('TERMINAL DE REVISIÓN', 'Tres pruebas superadas. El razonamiento del recluso es impecable y la sentencia contiene un error de forma: se dictó sin comprobar la lógica de los cargos. Recurso ACEPTADO. Condena anulada.', { color: '#7affc0' });
        Bot.say('¡Lo conseguimos con el cerebro, no con los puños!', 4500);
      }
    } catch (e) { console.error('APELACION', e); out = true; }
    T.end(); if (out) { G.busy = false; return; }
    G.busy = true; await UI.fade(1, 1200, 'RECURSO ACEPTADO · CONDENA ANULADA'); await sleep(1400);
    const f = fresh(); s.rec = f.rec; s.heat = 0; s.fugitive = false; s.jailed = false; s.sentence = null; s.probation = true; s.resident = true; s.hit = {}; CI.setCell(false); L.shipAlarm = false; refreshHud();
    P.worldPos.set(-25.5, 0, -212); P.yaw = Math.PI / 2; P.pitch = 0; P.health = 100;
    await UI.fade(0, 1200, ''); G.busy = false; UI.toast('Quedas en libertad: la lógica te sacó de la celda. Tu expediente está limpio; tu nave espera en el hangar.', 6500);
  };
  L.serveSentence = L.appeal;

  // ---------- hablar con soldados / civiles ----------
  L.talk = function () {
    const w = G.world, P = G.player; if (!w || P.where !== 'outside') return false; const lv = L.wantedLevel();
    let list = []; if (w.kind === 'council') list = CI.state().npcs; else if (w.life && w.life.soldiers) list = w.life.soldiers; else return false;
    let best = null, bd = 6; for (const n of list) { if (n.dead || !n.mesh.visible || n.untalkable) continue; const d = Math.hypot(n.pos.x - P.worldPos.x, n.pos.z - P.worldPos.z); if (d < bd) { bd = d; best = n; } }
    if (!best) return false;
    if (best.armed && lv >= 2) best.say(['El Consejo te busca. Entrégate y todo será más fácil.', 'Tienes una orden de búsqueda. No me lo pongas difícil.', 'Se acabó el viaje, forastero.'][(Math.random() * 3) | 0]); else if (best.armed && lv === 1) best.say('Tengo tu descripción en la lista de vigilancia. Pórtate bien.'); else best.talk();
    return true;
  };
  L.showRecord = function () {
    const s = LS(), r = s.rec, sc = G.court.score(s); const planets = Object.keys(r.atk).map(id => (PLANET_BY_ID[id] || { name: id }).name + ' ×' + r.atk[id]);
    UI.toast('EXPEDIENTE · Búsqueda: ' + (L.wantedLevel() ? '★'.repeat(L.wantedLevel()) : 'ninguna') + (s.fugitive ? ' (FUGITIVO)' : '') + ' · Antecedentes: ' + s.priors + (s.resident ? ' · RESIDENTE' : ''), 7000);
    setTimeout(() => UI.toast('Muertes: ' + r.killed + ' · Aldeas atacadas: ' + (planets.join(', ') || 'ninguna') + ' · Huidas: ' + r.fled + ' · Soldados heridos/abatidos: ' + r.hit + '/' + r.kills, 8000), 600);
    setTimeout(() => UI.toast('A tu favor: regalos ' + s.good.gifts + ' · paces ' + s.good.peace + ' · encargos ' + s.good.quests + ' · seguidores ' + s.good.followers + ' · tripulantes ' + s.good.crew + '  →  Gravedad neta: ' + sc.net.toFixed(1), 8000), 1200);
  };
  L.statusReport = function (bridge) {
    const lv = L.wantedLevel(), s = LS(); let t;
    if (s.fugitive) t = 'Eres un fugitivo del Consejo. Hay patrullas en tu busca por el espacio y los planetas. Un hiperviaje te hace perder a las naves, pero no deja de buscarte.';
    else if (lv >= 3) t = 'Estás en la lista de búsqueda de nivel ' + lv + '. Las patrullas te perseguirán. Entrégate en una base del Consejo o abre un hiperviaje.';
    else if (lv >= 1) t = 'Hay sospechas sobre ti (nivel ' + lv + '). Mantén las manos quietas y el arma enfundada.';
    else if (s.resident) t = 'Eres residente honorario. Todo en orden. Disfruta de la nave.';
    else t = 'Sin cargos pendientes. Preséntate en el Tribunal para tu audiencia de rutina.';
    UI.subtitle((bridge ? 'Capitana: ' : 'Mesa de guerra: ') + t, 7500); A.play('ok');
  };
  L.onSleep = function () { if (LS().jailed) return; UI.sleep(); };

  // ---------- persistencia ----------
  L.exportState = function () { return JSON.parse(JSON.stringify(LS())); };
  L.importState = function (d) { L.S = d ? Object.assign(fresh(), JSON.parse(JSON.stringify(d))) : fresh(); L.S.rec = Object.assign(fresh().rec, L.S.rec); L.S.good = Object.assign(fresh().good, L.S.good); L.lockMove = false; L.escort = null; L.shipAlarm = false; L.clearPursuers(); lastLvl = -1; refreshHud(); };

  // =====================================================================
  //  PERSECUCIÓN EN EL ESPACIO
  // =====================================================================
  let boltGeo = null, boltMat = null;
  function bolt(from, to) {
    if (!boltGeo) { boltGeo = new THREE.CylinderGeometry(3, 3, 1, 5); boltGeo.rotateX(Math.PI / 2); boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.8, 0.5), toneMapped: false }); }
    const m = new THREE.Mesh(boltGeo, boltMat); m.scale.set(1, 1, 260); m.position.copy(from); m.lookAt(to); S_scene().add(m); const v = to.clone().sub(from).normalize().multiplyScalar(5200 + F.vel.length() * 0.3); L.bolts.push({ m, v, life: 2.6 });
  }
  const S_scene = () => G.space.scene;
  L.spawnPursuer = function () {
    const a = Math.random() * TAU, d = 5000 + Math.random() * 2500, back = new THREE.Vector3(Math.cos(a), (Math.random() - 0.5) * 0.4, Math.sin(a)).normalize();
    const m = CE.buildFighter(2.4, 'fighter'); m.position.copy(F.pos).addScaledVector(back, d); S_scene().add(m);
    const p = { m, vel: new THREE.Vector3(), cd: 2 + Math.random() * 2, hp: 100 }; L.pursuers.push(p); return p;
  };
  L.clearPursuers = function () { for (const p of L.pursuers) { if (p.m.parent) p.m.parent.remove(p.m); } L.pursuers.length = 0; for (const b of L.bolts) { if (b.m.parent) b.m.parent.remove(b.m); } L.bolts.length = 0; for (const f of CE.fleet || []) { f.chase = false; } };
  L.onHyperStart = function () { if (L.pursuers.length) { UI.toast('Has perdido de vista a las naves del Consejo… pero te seguirán buscando.', 5200); Bot.say('Los hemos despistado. Por ahora. Siguen buscándonos por los planetas.', 5200); } L.clearPursuers(); L.searchT = 90; };
  function updateSpace(dt) {
    const lv = L.wantedLevel(), want = lv >= 5 ? 4 : lv >= 3 ? lv - 1 : 0, hyp = !!G.hyper, dock = !!CE.docking;
    if (hyp || dock || G.busy) { return; }
    if (L.searchT > 0) L.searchT -= dt;
    if (want > 0 && L.searchT <= 0) { L.spawnT = (L.spawnT || 0) - dt; if (L.pursuers.length < want && L.spawnT <= 0) { L.spawnT = 7; L.spawnPursuer(); if (L.pursuers.length === 1) { UI.toast('¡Naves del Consejo en persecución! Haz un HIPERVIAJE (M) para perderlas de vista.', 5600); A.play('error'); } } }
    else if (want === 0 && L.pursuers.length) L.clearPursuers();
    const myV = F.vel.length();
    for (const p of L.pursuers) {
      const to = _w1.subVectors(F.pos, p.m.position), d = to.length(), dir = to.multiplyScalar(1 / (d || 1));
      const maxS = clamp(900 + myV * 1.15, 900, 5200), want = d > 900 ? maxS : d < 500 ? 300 : Math.max(120, myV * 0.95); const cur = p.vel.length(); const target = dir.clone().multiplyScalar(want);
      if (d < 450) target.copy(dir).multiplyScalar(-200); p.vel.lerp(target, Math.min(1, dt * 1.4)); p.m.position.addScaledVector(p.vel, dt);
      const yaw = Math.atan2(-dir.x, -dir.z), pit = Math.asin(clamp(dir.y, -1, 1)); p.m.rotation.set(pit, yaw, 0, 'YXZ');
      p.cd -= dt; if (d < 2600 && p.cd <= 0) { p.cd = 0.7 + Math.random() * 0.9; const aim = F.pos.clone().addScaledVector(F.vel, d / 5200).add(new THREE.Vector3((Math.random() - 0.5) * 140, (Math.random() - 0.5) * 100, (Math.random() - 0.5) * 140)); bolt(p.m.position.clone().addScaledVector(dir, 40), aim); A.noiseBurst(0.08, 0.04, 'bandpass', 2600, 500); }
      if (d > 12000) { p.m.position.copy(F.pos).addScaledVector(dir, -6000); p.vel.set(0, 0, 0); }
    }
    for (let i = L.bolts.length - 1; i >= 0; i--) {
      const b = L.bolts[i]; b.life -= dt; b.m.position.addScaledVector(b.v, dt); const hit = b.m.position.distanceTo(F.pos) < 60;
      if (hit) { F.shake = Math.max(F.shake, 0.9); G.player.hurt(5, b.m.position); A.play('hit'); UI.damageFlash(); if (b.m.parent) b.m.parent.remove(b.m); L.bolts.splice(i, 1); continue; }
      if (b.life <= 0) { if (b.m.parent) b.m.parent.remove(b.m); L.bolts.splice(i, 1); }
    }
  }
  const _w1 = new THREE.Vector3();

  // =====================================================================
  //  PLANETAS: escuadras, arrestos en bases
  // =====================================================================
  function updatePlanet(dt) {
    const w = G.world, P = G.player, life = w.life; if (!life) return; const lv = L.wantedLevel(); L.squadT = (L.squadT || 0) - dt;
    if (P.where !== 'outside') { return; }
    // escuadras de caza
    if (lv >= 3 && L.squadT <= 0 && (life.soldiers || []).filter(n => !n.dead && n.squad).length < 8) { L.squadT = 40 + Math.random() * 20; L.dropSquad(w, Math.min(4, lv - 1)); }
    if (lv < 3) for (const n of (life.soldiers || [])) if (n.squad && !n.dead && Math.hypot(n.pos.x - P.worldPos.x, n.pos.z - P.worldPos.z) > 200) n.hostile = false;
    // arrestos y hostilidad de bases
    const sol = life.soldiers || []; let near = null, nd = 1e9;
    for (const n of sol) { if (n.dead) continue; const d = Math.hypot(n.pos.x - P.worldPos.x, n.pos.z - P.worldPos.z); if (d < nd) { nd = d; near = n; } }
    if (!near) { L.arrestT = 0; return; }
    // arma desenfundada ante soldados del Consejo
    const armed = P.weapon.drawn && sol.some(n => !n.dead && Math.hypot(n.pos.x - P.worldPos.x, n.pos.z - P.worldPos.z) < 45);
    if (armed) { L.wT = (L.wT || 0) + dt; if (L.wT > 1.2 && !L.wWarn) { L.wWarn = true; UI.subtitle('Soldado del Consejo: «¡Enfunde el arma, ciudadano!»', 3000); A.talkBlip(0.8); } if (L.wT > 6) { L.wT = 0; L.wWarn = false; L.crime('weapon', 12); sol.forEach(n => { if (!n.dead && Math.hypot(n.pos.x - P.worldPos.x, n.pos.z - P.worldPos.z) < 80) n.hostile = true; }); UI.toast('Los soldados del Consejo abren fuego.', 3200); } } else { L.wT = Math.max(0, (L.wT || 0) - dt * 2); L.wWarn = L.wT > 1.2; }
    if (lv >= 4) { for (const n of sol) if (!n.dead && Math.hypot(n.pos.x - P.worldPos.x, n.pos.z - P.worldPos.z) < 110) n.hostile = true; return; }
    if (lv >= 2) {
      const react = sol.filter(n => !n.dead && !n.hostile && Math.hypot(n.pos.x - P.worldPos.x, n.pos.z - P.worldPos.z) < 85);
      if (react.length && !L.shotRecent()) {
        react.forEach((n, i) => { const dx = P.worldPos.x - n.pos.x, dz = P.worldPos.z - n.pos.z, d = Math.hypot(dx, dz) || 1; n.mode = 'escortWalk'; n.mspeed = 3.2; n.mtarget = { x: P.worldPos.x - dx / d * 5 + (i - 1) * 1.6, z: P.worldPos.z - dz / d * 5 }; });
        if (!L.stopWarn || L.t - L.stopWarn > 10) { L.stopWarn = L.t; UI.subtitle('Soldado del Consejo: «¡Alto en nombre del Consejo! Quedas detenido: no te muevas.»', 3600); A.play('error'); }
        if (nd < 10) { L.arrestT = (L.arrestT || 0) + dt; if (L.arrestT > 4.5 && !L.arresting) { L.arrest('detenido en una base del Consejo'); } } else L.arrestT = Math.max(0, (L.arrestT || 0) - dt);
      } else { react.forEach(n => { n.mode = null; }); }
    } else for (const n of sol) if (n.mode === 'escortWalk' && !n.squad) n.mode = null;
  }
  L.shotRecent = () => L.t - L.lastShot < 5;
  L.lastShot = -99;
  L.dropSquad = function (w, n) {
    const P = G.player, a = Math.random() * TAU, r = 85 + Math.random() * 30, x = P.worldPos.x + Math.cos(a) * r, z = P.worldPos.z + Math.sin(a) * r;
    const ship = CE.buildFighter(2.4, 'fighter'); w.scene.add(ship); const gy = w.groundY(x, z); ship.position.set(x - 160, gy + 140, z - 160); ship.rotation.y = Math.atan2(-160, 160) + Math.PI; L.fx.push({ k: 'drop', ship, x, z, gy, t: 0, n, w, done: false });
    UI.toast('¡Un transporte del Consejo desciende cerca de ti!', 3600); Bot.say('Refuerzos del Consejo. Escóndete o dispara… o vuela.', 4200); A.play('warpend');
  };
  function updateFx(dt) {
    for (let i = L.fx.length - 1; i >= 0; i--) {
      const f = L.fx[i]; f.t += dt; if (f.k === 'drop') {
        const k = clamp(f.t / 4, 0, 1); f.ship.position.set(f.x - 160 * (1 - k), f.gy + 140 * (1 - k) + 8, f.z - 160 * (1 - k)); f.ship.rotation.y += dt * 0.15;
        if (f.t > 4 && !f.done) { f.done = true; const life = f.w.life; if (!life) { f.t = 99; continue; } life.soldiers = life.soldiers || []; for (let s = 0; s < f.n; s++) { const n = new G.cnpc.CN(f.w, { kind: 'soldado', role: s === 0 && f.n > 2 ? 'oficial' : 'soldado', x: f.x + (s - 1.5) * 3, y: f.gy, z: f.z, yaw: Math.random() * TAU, seed: (Math.random() * 1e9) | 0, name: 'Patrulla ' + G.cnpc.makeName(), range: 14 + s * 3, acc: 0.45 }); n.hostile = true; n.squad = true; n.untalkable = false; life.soldiers.push(n); } }
        if (f.t > 7) { f.ship.position.y += (f.t - 7) * 90 * dt * 4; }
        if (f.t > 10) { f.w.scene.remove(f.ship); L.fx.splice(i, 1); }
      }
    }
  }

  // =====================================================================
  //  ACTUALIZACIÓN GLOBAL
  // =====================================================================
  L.update = function (dt) {
    L.t += dt; const s = LS(), w = G.world;
    // la búsqueda se enfría lentamente si no cometes más delitos
    if (!s.fugitive && s.heat > 0 && L.t - L.lastCrime > 25 && !(w && w.kind === 'council')) { s.heat = Math.max(0, s.heat - dt * 0.18); if ((L.t | 0) % 3 === 0) refreshHud(); }
    if (G.court) G.court.update(dt);
    if (w && w.kind === 'council') updateCouncil(dt); else if (G.loc === 'world' && w && w.kind !== 'clan') updatePlanet(dt); else if (G.loc === 'space') updateSpace(dt);
    updateFx(dt); G.cnpc.updateTracers(dt);
    if (G.loc !== 'space' && L.pursuers.length) { for (const p of L.pursuers) p.m.visible = false; }
    // detectar disparos del jugador
    if (G.input.lmb && G.player.weapon.drawn && G.player.where === 'outside') L.lastShot = L.t;
  };
  function updateCouncil(dt) {
    const P = G.player; if (L.trialOn) return; if (L.escort) updateEscort(dt);
    // arma desenfundada a bordo
    const near = P.where === 'outside' && P.weapon.drawn && CI.state().npcs.some(n => n.armed && !n.dead && !n.hostile && Math.hypot(n.pos.x - P.worldPos.x, n.pos.z - P.worldPos.z) < 30 && n.mesh.visible);
    if (near && !L.escort) { L.wT = (L.wT || 0) + dt; if (L.wT > 2.5 && !L.wWarn) { L.wWarn = true; UI.subtitle('Soldado: «¡Enfunde el arma! Aquí no se desenfunda.»', 3200); A.talkBlip(0.8); } if (L.wT > 7) { L.wT = 0; L.wWarn = false; L.crime('weapon', 15); L.alarmShip(); } } else if (!L.escort) { L.wT = Math.max(0, (L.wT || 0) - dt * 2); if (L.wT < 1) L.wWarn = false; }
    if (LS().fugitive && L.shipAlarm && P.where === 'outside') { L.reinforceT = (L.reinforceT || 15) - dt; if (L.reinforceT <= 0 && CI.state().npcs.filter(n => n.armed && !n.dead && n.hostile).length < 14) { L.reinforceT = 14; const r = CI.roomAt(P.worldPos.x, P.worldPos.z); const x = P.worldPos.x + (Math.random() - 0.5) * 6, z = P.worldPos.z - 26 * (Math.random() > 0.5 ? 1 : -1); const c = CI.collide(x, z, 0.5); for (let i = 0; i < 2; i++) { const n = CI.npc(G.world, { kind: 'soldado', role: 'soldado', x: c.x + i * 2, z: c.z, yaw: 0, seed: (Math.random() * 1e9) | 0, untalkable: true, name: 'Refuerzo ' + G.cnpc.makeName(), range: 14, acc: 0.42 }); n.hostile = true; } } }
    // una vez a salvo en el espacio / lejos de los soldados, la alarma se apaga
    if (L.shipAlarm && !LS().fugitive) { L.alarmT = (L.alarmT || 0) + dt; if (L.alarmT > 70) { L.alarmT = 0; L.shipAlarm = false; for (const n of CI.state().npcs) if (n.hostile && !n.dead) n.hostile = false; } }
  }
  L.reset = function () { L.S = fresh(); L.clearPursuers(); lastLvl = -1; refreshHud(); };
  return L;
})();

