/* ============================================================
   NINPHADORAH — council_trial.js
   El JUICIO del Tribunal Supremo: dos criminales y, después, el jugador.
   Diálogo cinematográfico con cámara dirigida, votación del jurado
   (144 lámparas), defensa elegible y sentencia.
   ============================================================ */
'use strict';

G.court = (function () {
  const T = { on: false, auto: false, look: null, mv: null };
  const el = id => document.getElementById(id);
  let cur = null, typing = null, choiceRes = null;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const C = { her: '#ffe08a', fis: '#ff8a7a', emp: '#d9b0ff', jur: '#8ad0ff', bot: '#7af0ff', you: '#ffffff', lay: '#bfe8c0' };

  // ---------- interfaz ----------
  function show(on) { el('court').classList.toggle('hidden', !on); if (!on) { el('courtChoices').innerHTML = ''; el('courtVote').innerHTML = ''; } }
  T.say = function (who, text, o) {
    o = o || {};
    return new Promise(res => {
      show(true); const wh = el('courtWho'); wh.textContent = who; wh.style.color = o.color || C.her; el('courtChoices').innerHTML = ''; el('courtHint').style.visibility = 'visible';
      const box = el('courtText'); box.textContent = ''; let i = 0; cur = { res, full: text, done: false }; if (o.look) T.look = o.look;
      if (o.voice && A.voice) A.speak(text, o.voice, o.rate || 1);
      if (T.auto) { console.log('DBGCOURT', who, text.slice(0, 50)); box.textContent = text; cur.done = true; Promise.resolve().then(finish); return; }
      if (T.quick) { console.log('DBGCOURTQ', who, text.slice(0, 50)); box.textContent = text; cur.done = true; setTimeout(finish, 40); return; }
      clearInterval(typing); typing = setInterval(() => {
        i += 2; box.textContent = text.slice(0, i); if (i % 8 === 0) A.talkBlip(o.pitch || 1);
        if (i >= text.length) { clearInterval(typing); if (cur) cur.done = true; if (T.auto) setTimeout(finish, 20); else if (o.auto) setTimeout(finish, o.auto); }
      }, T.auto ? 1 : 24);
    });
  };
  function finish() { if (!cur) return; clearInterval(typing); const r = cur.res; cur = null; r(); }
  function advance() { if (!cur) return; if (!cur.done) { clearInterval(typing); el('courtText').textContent = cur.full; cur.done = true; return; } finish(); }
  window.addEventListener('keydown', e => { if (!T.on) return; if (choiceRes) { const n = parseInt(e.key, 10); if (n >= 1 && n <= choiceRes.n) { e.preventDefault(); pick(n - 1); } return; } if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); advance(); } });
  document.addEventListener('mousedown', e => { if (T.on && !choiceRes && e.target && (e.target.id === 'game' || e.target.tagName === 'CANVAS' || el('court').contains(e.target))) advance(); });
  function pick(i) { if (!choiceRes) return; const r = choiceRes.res; choiceRes = null; el('courtChoices').innerHTML = ''; r(i); }
  T.choose = function (who, text, options, o) {
    return new Promise(res => {
      show(true); const wh = el('courtWho'); wh.textContent = who; wh.style.color = (o && o.color) || C.you; el('courtText').textContent = text; el('courtHint').style.visibility = 'hidden';
      const box = el('courtChoices'); box.innerHTML = ''; options.forEach((t, i) => { const b = document.createElement('button'); b.className = 'cch'; b.innerHTML = `<span class="kbd">${i + 1}</span> ${t}`; b.onclick = () => pick(i); box.appendChild(b); });
      choiceRes = { res, n: options.length }; if (T.auto) setTimeout(() => pick(T.autoChoice || 0), 30);
    });
  };
  T.wait = ms => T.auto ? Promise.resolve() : sleep(ms);

  // ---------- cámara y movimientos ----------
  T.update = function (dt) {
    if (!T.on) return; const P = G.player;
    if (T.mv) { const m = T.mv; m.t = Math.min(1, m.t + dt / m.d); const k = m.t * m.t * (3 - 2 * m.t); P.worldPos.x = m.x0 + (m.x1 - m.x0) * k; P.worldPos.z = m.z0 + (m.z1 - m.z0) * k; P.worldPos.y = 0; if (m.t >= 1) { const r = m.res; T.mv = null; r(); } }
    if (T.look) { const dx = T.look.x - P.worldPos.x, dz = T.look.z - P.worldPos.z, dy = T.look.y - (P.worldPos.y + 1.65), ty = Math.atan2(-dx, -dz), tp = Math.atan2(dy, Math.hypot(dx, dz)); P.yaw += wrapAngle(ty - P.yaw) * Math.min(1, dt * 2.6); P.pitch += (clamp(tp, -1.1, 1.1) - P.pitch) * Math.min(1, dt * 2.6); }
  };
  T.movePlayer = function (x, z, d) { return new Promise(res => { const P = G.player; show(false); if (T.auto) { P.worldPos.set(x, 0, z); res(); return; } const mv = T.mv = { x0: P.worldPos.x, z0: P.worldPos.z, x1: x, z1: z, t: 0, d, res }; setTimeout(() => { if (T.mv === mv) { T.mv = null; P.worldPos.set(x, 0, z); res(); } }, d * 1000 + 4000); }); };
  // Camina por los puntos; nunca deja la sesión colgada: si se atasca o tarda demasiado, lo coloca en el destino.
  T.walk = function (n, pts, speed) {
    return new Promise(res => {
      let i = 0, last = { x: n.pos.x, z: n.pos.z, t: performance.now() }; const t0 = performance.now(), sp = speed || 6;
      let len = 0, px = n.pos.x, pz = n.pos.z; pts.forEach(p => { len += Math.hypot(p[0] - px, p[1] - pz); px = p[0]; pz = p[1]; });
      const limit = (len / sp) * 1000 * 2 + 4000;
      n.mode = 'escortWalk'; n.mspeed = sp; n.mtarget = { x: pts[0][0], z: pts[0][1] };
      const snap = () => { const e = pts[pts.length - 1]; n.pos.x = e[0]; n.pos.z = e[1]; n.mode = null; n.mtarget = null; };
      const iv = setInterval(() => {
        const now = performance.now();
        if (n.dead || !T.on) { clearInterval(iv); n.mode = null; n.mtarget = null; res(); return; }
        if (now - t0 > limit) { clearInterval(iv); snap(); res(); return; }
        if (now - last.t > 2500) { if (Math.hypot(n.pos.x - last.x, n.pos.z - last.z) < 0.5) { n.pos.x = pts[i][0]; n.pos.z = pts[i][1]; } last = { x: n.pos.x, z: n.pos.z, t: now }; }
        if (Math.hypot(n.pos.x - pts[i][0], n.pos.z - pts[i][1]) < 1.2) { i++; if (i >= pts.length) { clearInterval(iv); n.mode = null; n.mtarget = null; res(); return; } n.mtarget = { x: pts[i][0], z: pts[i][1] }; }
      }, 60);
      if (T.auto) { clearInterval(iv); snap(); res(); }
    });
  };
  T.hide = () => show(false);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------- generación de criminales ----------
  const CRIMES = [
    ['contrabando de cristales de Kharak', 'sacó 40 toneladas sin licencia en bodegas falsas'], ['sabotaje en los astilleros de Ferrum-X', 'apagó tres altos hornos «por diversión»'], ['piratería en el cinturón de Gravitas', 'abordó siete cargueros y se quedó con el café'],
    ['falsificación de salvoconductos', 'vendió 300 permisos de tránsito con el sello al revés'], ['robo de la corona de Aurelia', 'la cambió por una réplica de latón; nadie lo notó en cuatro años'], ['tráfico de especias prohibidas', 'su estofado dejó a un jurado entero riendo tres días'],
    ['desobediencia al Consejo', 'se negó a ceder el paso a una nave oficial… dos veces'], ['soborno de un funcionario', 'pagó con pasteles; el funcionario aceptó, y también está detenido'], ['usurpación de un planeta deshabitado', 'plantó una bandera y cobró entradas'], ['fuga de una cárcel de segundo grado', 'se disfrazó de guardia; era mejor guardia que los guardias']];
  const SPECIES = ['un Vaelen de Aurelia', 'un Kryon de Gravitas', 'un Pelágico de Thalassia', 'un Dendrita de Sylvaria', 'un Forjador de Ceniza', 'un Nómada del Reloj', 'un habitante de Umbra-7', 'un Zefirio de las nubes'];
  function makeCriminal(rng, forceGuilty) {
    const ci = []; while (ci.length < 3) { const k = (rng() * CRIMES.length) | 0; if (!ci.includes(k)) ci.push(k); }
    const guilty = forceGuilty != null ? forceGuilty : rng() < 0.62;
    return { name: G.cnpc.makeName(rng), sp: SPECIES[(rng() * SPECIES.length) | 0], crimes: ci.map(k => CRIMES[k]), guilty, years: 3 + ((rng() * 40) | 0), pct: guilty ? 0.72 + rng() * 0.22 : 0.1 + rng() * 0.2 };
  }

  // ---------- votación del jurado ----------
  const RED = new THREE.Color(3, 0.35, 0.3), GRN = new THREE.Color(0.4, 2.6, 0.8), DIM = new THREE.Color(0.2, 0.8, 1.6);
  T.vote = async function (pct) {
    const S = G.councilInt.spots, J = S.jury, n = J.list.length; J.all(DIM); const guilty = Math.round(n * clamp(pct, 0, 1)), idx = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [idx[i], idx[j]] = [idx[j], idx[i]]; }
    let g = 0, h = 0; const box = el('courtVote'); const steps = T.auto ? 1 : 18, per = Math.ceil(n / steps);
    for (let s = 0; s < steps; s++) { for (let k = 0; k < per; k++) { const i = idx[s * per + k]; if (i == null) break; const isG = (s * per + k) < guilty; J.set(i, isG ? RED : GRN); if (isG) g++; else h++; } box.innerHTML = `<span style="color:#ff8a7a">CULPABLE ${g}</span> &nbsp;·&nbsp; <span style="color:#7affc0">INOCENTE ${h}</span>`; A.tone(500 + s * 30, 0.06, 'triangle', 0.05); if (!T.auto) await sleep(140); }
    box.innerHTML = `<span style="color:#ff8a7a">CULPABLE ${guilty}</span> &nbsp;·&nbsp; <span style="color:#7affc0">INOCENTE ${n - guilty}</span>`; A.play('boom'); return { guilty, innocent: n - guilty };
  };
  T.gavel = function () { A.play('boom'); A.tone(160, 0.2, 'square', 0.14); };

  // ---------- caso de un criminal ----------
  async function criminalCase(w, idx, rng, forceGuilty) {
    const S = G.councilInt.spots, crim = makeCriminal(rng, forceGuilty), CN = G.cnpc;
    const spec = CN.alienSpec(rng, { h: 1.6, hv: 0.9, cloth: '#e8802a', four: 0.1 });
    const c = G.councilInt.npc(w, { kind: 'preso', role: 'adulto', x: 0, z: -326, yaw: 0, spec, name: crim.name, seed: (rng() * 1e9) | 0, untalkable: true, speed: 1.8, cloth: '#e8802a' });
    const g1 = G.councilInt.npc(w, { kind: 'soldado', role: 'soldado', x: -2.2, z: -324, yaw: 0, untalkable: true, seed: (rng() * 1e9) | 0 }), g2 = G.councilInt.npc(w, { kind: 'soldado', role: 'soldado', x: 2.2, z: -324, yaw: 0, untalkable: true, seed: (rng() * 1e9) | 0 });
    [c, g1, g2].forEach(n => n.untouchable = true);
    T.look = V(0, 3, -345); const entering = Promise.all([T.walk(c, [[0, -362], [0, -402]], 6.5), T.walk(g1, [[-2.4, -362], [-3.2, -400]], 6.5), T.walk(g2, [[2.4, -362], [3.2, -400]], 6.5)]);
    await T.say('HERALDO', `Caso ${idx}. Comparece ${crim.name}, ${crim.sp}.`, { color: C.her, look: V(-15, 3, -401), pitch: 0.8, voice: 0.8 }); T.hide(); T.look = V(0, 3, -380); await entering; T.look = V(0, 3, -405);
    await T.say('FISCAL', `Se le acusa de ${crim.crimes[0][0]}: ${crim.crimes[0][1]}.`, { color: C.fis, look: V(15, 3, -401), pitch: 0.9, voice: 0.9 });
    await T.say('FISCAL', `Además, ${crim.crimes[1][0]}: ${crim.crimes[1][1]}. Y por último, ${crim.crimes[2][0]}: ${crim.crimes[2][1]}.`, { color: C.fis, pitch: 0.9, voice: 0.9 });
    await T.say(crim.name.toUpperCase(), crim.guilty ? '«Yo… puedo explicarlo. Bueno, quizá no.»' : '«¡Es un malentendido! Yo solo pasaba por allí con tres toneladas de cristal.»', { color: C.lay, look: V(0, 3, -405), pitch: 1.4 });
    await T.say('GRAN EMPERADOR', 'Que el jurado emita su voto.', { color: C.emp, look: S.emperorHead, pitch: 0.4, voice: 0.45, rate: 0.85 });
    T.look = V(40, 7, -405); const v = await T.vote(crim.pct); await T.wait(500); T.look = S.emperorHead;
    const g = v.guilty > v.innocent;
    await T.say('GRAN EMPERADOR', g ? `Culpable. Por mayoría del jurado, queda condenado a ${crim.years} años en la Cárcel Gigante.` : 'Inocente. El Consejo no condena sin certeza. Queda en libertad… y con una advertencia.', { color: C.emp, pitch: 0.4, voice: 0.45, rate: 0.85 });
    T.gavel(); await T.wait(500);
const out = T.walk(c, [[0, -362], [0, -321]], 6.5), o1 = T.walk(g1, [[-2, -362], [-2, -321]], 6.5), o2 = T.walk(g2, [[2, -362], [2, -321]], 6.5); T.hide(); T.look = V(0, 3, -360);
    await Promise.all([out, o1, o2]); [c, g1, g2].forEach(n => { const i = G.councilInt.state().npcs.indexOf(n); if (i >= 0) G.councilInt.state().npcs.splice(i, 1); n.dispose(); });
    const iv = G.councilInt.state().interacts; for (let i = iv.length - 1; i >= 0; i--) if (iv[i].npc && iv[i].npc.dead === undefined && !G.councilInt.state().npcs.includes(iv[i].npc)) iv.splice(i, 1);
    S.jury.all(DIM); el('courtVote').innerHTML = '';
  }

  // ---------- puntuación y cargos del jugador ----------
  T.score = function (S) {
    const r = S.rec, atk = Object.values(r.atk).reduce((a, b) => a + b, 0), kill = r.killed, gl = S.good;
    const guilt = kill * 6 + atk * 3 + r.kills * 9 + r.hit * 3 + r.fled * 2 + r.threats * 2 + r.incited * 3 + r.base * 4 + Math.max(0, r.creatures - 15) * 0.4 + (r.poach || 0) * 2.5 + r.weapon * 4 + r.assaults * 1.2 + r.prov * 0.8 + r.breakout * 12;
    const mit = Math.min(guilt * 0.4, gl.gifts * 0.4 + gl.peace * 3 + gl.quests * 1.2 + gl.followers * 0.6 + gl.crew * 1.2);
    return { guilt, mit, net: Math.max(0, guilt - mit), atk, kill };
  };
  function planetsOf(map) { return Object.keys(map).map(id => { const p = PLANET_BY_ID[id]; return p ? p.name : id; }); }
  function joinList(a) { return a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }

  async function playerCase(w, rng, ctx) {
    const L = G.law, S = G.councilInt.spots, st = L.S, r = st.rec, sc = T.score(st), P = G.player;
    await T.say('HERALDO', (ctx.arrested ? 'Caso uno, y el único de hoy: el detenido. El viajero de la nave NINPHADORAH. Que se acerque al estrado.' : 'Caso tres. El viajero de la nave NINPHADORAH. Que se acerque al estrado.'), { color: C.her, look: V(-15, 3, -401), pitch: 0.8, voice: 0.8 });
    await T.movePlayer(0, -405, 3.2); T.look = V(15, 3, -401);
    await T.say('FISCAL', `Honorable Emperador, honorable jurado: el Consejo ha seguido los pasos de este viajero por ${Object.keys(G.visited).filter(k => PLANET_BY_ID[k]).length} mundos.`, { color: C.fis, look: V(15, 3, -401), pitch: 0.9, voice: 0.9 });
    const bad = [];
    const pa = planetsOf(r.atk); if (pa.length) bad.push(`Aldeas atacadas en ${joinList(pa)}: ${sc.atk} incidente${sc.atk === 1 ? '' : 's'} de violencia contra poblaciones pacíficas.`);
    if (r.killed) { const pk = planetsOf(r.killedPl); bad.push(`${r.killed} habitante${r.killed === 1 ? '' : 's'} asesinado${r.killed === 1 ? '' : 's'}${pk.length ? ' en ' + joinList(pk) : ''}. Sus nombres constan en el acta.`); }
    if (r.assaults) bad.push(`${r.assaults} agresión${r.assaults === 1 ? '' : 'es'} a civiles desarmados.`);
    if (r.fled) bad.push(`Huyó ${r.fled} vez${r.fled === 1 ? '' : 'ces'} de las fuerzas del orden. Quien huye, algo oculta.`);
    if (r.hit || r.kills) bad.push(`Atacó a soldados del Consejo: ${r.hit} herido${r.hit === 1 ? '' : 's'} y ${r.kills} abatido${r.kills === 1 ? '' : 's'}${r.base ? '; ' + r.base + ' ataque' + (r.base === 1 ? '' : 's') + ' a bases oficiales' : ''}.`);
    if (r.threats || r.incited) bad.push(`${r.threats} amenaza${r.threats === 1 ? '' : 's'} con arma y ${r.incited} incitación${r.incited === 1 ? '' : 'es'} a la violencia entre vecinos.`);
    if (r.weapon || r.prov) bad.push(`Desenfundó armas ante autoridades ${r.weapon + r.prov} vez${r.weapon + r.prov === 1 ? '' : 'ces'}, sin permiso.`);
    if (r.poach) bad.push(`Expolió ${r.poach} elemento${r.poach === 1 ? '' : 's'} de las reservas naturales protegidas del Consejo: flora y fauna que ningún mercado debería poseer.`);
    if (r.creatures > 15) bad.push(`Abatió ${r.creatures} criaturas: la caza furtiva está tipificada.`);
    if (r.breakout) bad.push('Y, para colmo, intentó fugarse de la custodia del Consejo.');
    if (!bad.length) await T.say('FISCAL', 'Debo reconocerlo, Majestad: este expediente está… limpio. No consta ni una sola falta.', { color: C.fis, pitch: 0.9, voice: 0.9 });
    for (const b of bad) await T.say('FISCAL', b, { color: C.fis, pitch: 0.9, voice: 0.9 });
    await T.say('R0-BOT', bad.length ? '(susurro) Viajero… yo te quiero igual, pero esto no pinta bien.' : '(susurro) ¡Mira qué orgulloso estoy! Sin faltas. Pocas veces se ve.', { color: C.bot, pitch: 1.5, look: null });
    // a su favor
    const gl = st.good, fav = [];
    if (gl.gifts) fav.push(`${gl.gifts} obsequio${gl.gifts === 1 ? '' : 's'} entregado${gl.gifts === 1 ? '' : 's'} a aldeanos`); if (gl.peace) fav.push(`${gl.peace} paz${gl.peace === 1 ? '' : 'es'} negociada${gl.peace === 1 ? '' : 's'}`); if (gl.quests) fav.push(`${gl.quests} encargo${gl.quests === 1 ? '' : 's'} cumplido${gl.quests === 1 ? '' : 's'}`); if (gl.followers) fav.push(`${gl.followers} aldeano${gl.followers === 1 ? '' : 's'} que le siguieron por voluntad propia`); if (gl.crew) fav.push(`${gl.crew} tripulante${gl.crew === 1 ? '' : 's'} acogido${gl.crew === 1 ? '' : 's'} a bordo`);
    if (fav.length) await T.say('HERALDO', `A su favor consta: ${joinList(fav)}.`, { color: C.her, look: V(-15, 3, -401), pitch: 0.8, voice: 0.8 });
    let net = sc.net, years = 0, note = '';
    if (sc.net > 2.5) {
      const ch = await T.choose('TU DEFENSA', 'El Emperador te concede la palabra. ¿Qué dices? (pulsa 1, 2 o 3)', ['«Todo fue defensa propia. Solo me defendí.»', '«Me arrepiento de lo que hice. Acataré el castigo.»', '«El Consejo no me da miedo.»']);
      if (ch === 0) { if (r.killed > 6 || Math.random() > 0.45) { net *= 1.1; note = 'Los jueces no se creen tu defensa. El jurado murmura con desconfianza.'; } else { net *= 0.7; note = 'Algunos jueces asienten: alguien te provocó primero.'; } }
      else if (ch === 1) { net *= 0.8; note = 'Tu arrepentimiento conmueve a parte del jurado.'; }
      else { net *= 1.35; note = '¡El desafío escandaliza a la sala! Los jurados dan golpes en sus pupitres.'; }
      await T.say('GRAN EMPERADOR', note, { color: C.emp, look: S.emperorHead, pitch: 0.4, voice: 0.45, rate: 0.85 });
    }
    await T.say('GRAN EMPERADOR', 'Que el jurado emita su voto.', { color: C.emp, look: S.emperorHead, pitch: 0.4, voice: 0.45, rate: 0.85 });
    const pct = net <= 2.5 ? 0.08 + Math.random() * 0.12 : clamp(0.3 + net / (net + 9) * 0.65 + (Math.random() - 0.5) * 0.06, 0.2, 0.97);
    T.look = V(-40, 7, -405); const v = await T.vote(pct); await T.wait(600); T.look = S.emperorHead;
    let verdict, resp, fine = 0;
    if (net <= 2.5) { verdict = 'innocent'; }
    else if (net < 12) { verdict = 'warning'; }
    else { verdict = 'guilty'; years = clamp(Math.round(net * 0.8), 3, 99); }
    if (v.guilty < v.innocent && verdict === 'guilty') verdict = 'warning';
    if (verdict === 'guilty' && net >= 40 && G.hs) verdict = 'death';   // crímenes de sangre: pena capital
    if (verdict === 'innocent') await T.say('GRAN EMPERADOR', 'Inocente. El Consejo reconoce a un viajero honrado. Se le concede la hospitalidad de esta nave: puede vivir a bordo el tiempo que desee. Su camarote de huésped, el número seis, está preparado.', { color: C.emp, pitch: 0.4, voice: 0.45, rate: 0.85 });
    else if (verdict === 'warning') { fine = Math.round((80 + net * 25) / 5) * 5; await T.say('GRAN EMPERADOR', `Hay faltas, pero no crímenes que merezcan una celda. Queda amonestado y en libertad vigilada, con una multa de ${fine} créditos: el Consejo no regala su clemencia. Reincida, y no habrá segunda audiencia.`, { color: C.emp, pitch: 0.4, voice: 0.45, rate: 0.85 }); }
    else if (verdict === 'death') await T.say('GRAN EMPERADOR', 'Culpable. Por sangre derramada sin medida, por desafiar al orden de las Veintitrés Estrellas… este Tribunal te condena a MUERTE. La sentencia se cumplirá de inmediato. Guardias.', { color: C.emp, pitch: 0.4, voice: 0.45, rate: 0.8 });
    else await T.say('GRAN EMPERADOR', `Culpable. Por violencia, por sangre derramada y por burlar al orden, queda condenado a ${years} años en la Cárcel Gigante del Consejo. Guardias: llévenselo.`, { color: C.emp, pitch: 0.4, voice: 0.45, rate: 0.85 });
    if (verdict === 'innocent' && G.councilChief) await G.councilChief.onTrialWon(T);   // ganar el juicio: el Emperador te nombra sucesor
    T.gavel(); await T.wait(400);
    return { verdict, years, net, fine };
  }

  // ---------- sesión completa ----------
  T.run = async function (ctx) {
    ctx = ctx || {}; if (T.on) return; const L = G.law, w = G.world; if (!w || w.kind !== 'council') return;
    T.on = true; L.trialOn = true; G.busy = true; const P = G.player, S = G.councilInt.spots, rng = mulberry32(((Date.now() & 0xffffff) ^ 0x5bd1e995) >>> 0);
    P.weapon.drawn = false; UI.hint(''); UI.talkHint(''); UI.hidePrompt(); if (G.dialogue && G.dialogue.close) try { G.dialogue.close(); } catch (e) { }
    if (!ctx.arrested && !T.auto) { try { await UI.fade(1, 350, ''); } catch (e) { } }
    if (P.where !== 'outside') { P.where = 'outside'; Bot.attach('world', w.scene); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null }); }
    P.worldPos.set(-9, 0, ctx.arrested ? -398 : (P.worldPos.z > -380 ? -372 : P.worldPos.z)); P.worldPos.z = Math.min(P.worldPos.z, -372); P.yaw = 0; P.pitch = 0; P.vel.set(0, 0, 0);
    T.look = V(-15, 4, -401); S.jury.all(DIM); A.setDrone([65.4, 98, 130.8], 0.06, 'sine'); if (!ctx.arrested && !T.auto) UI.fade(0, 600, '');
    try {
      await T.say('HERALDO', ctx.arrested ? '¡Silencio en la sala! El detenido ha sido traído ante el Tribunal Supremo. Se abre la sesión.' : '¡Silencio en la sala! Se abre la sesión del Tribunal Supremo del Consejo Intergaláctico. Hoy: tres casos.', { color: C.her, look: V(-15, 4, -401), pitch: 0.8, voice: 0.8 });
      T.gavel(); T.look = S.emperorHead; await T.say('GRAN EMPERADOR', 'Soy Xar\'Thul Séptimo, Emperador de las Veintitrés Estrellas. Aquí se juzga sin miedo y se condena sin prisa. ' + (ctx.arrested ? 'El detenido será juzgado primero: que se acerque.' : 'Que entre el primer acusado.'), { color: C.emp, look: S.emperorHead, pitch: 0.4, voice: 0.45, rate: 0.85 });
      if (!ctx.arrested) { await criminalCase(w, 1, rng, true); await criminalCase(w, 2, rng, rng() < 0.4); }
      const res = await playerCase(w, rng, ctx);
      T.end(); await L.onVerdict(res);
    } catch (e) { console.error('JUICIO', e); T.end(); }
  };
  T.end = function () { show(false); T.on = false; T.look = null; T.mv = null; choiceRes = null; cur = null; clearInterval(typing); G.busy = false; if (G.law) G.law.trialOn = false; const S = G.councilInt.spots; if (S.jury) S.jury.all(DIM); };
  return T;
})();
