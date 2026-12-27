/* ============================================================
   NINPHADORAH — social.js
   Convivencia con los habitantes: pueblos guerreros, relaciones,
   regalos, persuasión (seguirte / subir a la nave / atacar),
   encargos, seguidores, tripulación a bordo y combate de NPC.
   ============================================================ */
'use strict';

G.social = (function () {
  const S = { rel: {}, gone: {}, alert: {}, followers: [], crew: [], crewObjs: {}, gifts: 6, quests: {}, stub: {}, healT: {}, seenWar: {}, t: 0, warnT: 0, warnSay: -99, lastWorld: null };
  const MAXF = 3, MAXC = 4;
  // probabilidad de que una aldea de cada planeta sea guerrera
  const WARP = { ignis: 0.75, kharak: 0.7, ferrum: 0.6, pyros: 0.65, gravitas: 0.55, umbra7: 0.5, chronos9: 0.45, borealis: 0.4, nebula3: 0.4, aethelgard: 0.35, omega: 0.3, infierno: 0.9, g88: 0.2,
    harmonia: 0, lumina: 0.04, aurelia: 0.05, sylvaria: 0.1, thalassia: 0.1, mycelia: 0.05, vespera: 0.1, zefiria: 0.1, aetheris: 0.1, gemina: 0.15, crystallis: 0.15, chronos0: 0.15, cielo: 0, entidades: 0 };
  const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rnd = Math.random;
  const stylize = (t, n) => (G.dialogue && G.dialogue.stylize) ? G.dialogue.stylize(t, n.pers, n.w && n.w.def) : t;
  const relOf = n => S.rel[n.id] || 0;
  const addRel = (n, d) => { S.rel[n.id] = clamp(relOf(n) + d, -100, 100); };
  S.relOf = relOf; S.addRel = addRel;

  S.isWarrior = function (v, pid) {
    if (v._war != null) return v._war;
    const p = WARP[pid] != null ? WARP[pid] : 0.22;
    v._war = mulberry32(((v.seed | 0) ^ 0x5bd1e995) >>> 0)() < p; return v._war;
  };
  // estandarte rojo en el centro de las aldeas guerreras
  S.makeBanner = function (v, w) {
    const g = new THREE.Group(); const y = w.heightAt(v.cx + 4, v.cz + 4);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 9, 6), new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.9 }));
    pole.position.y = 4.5; g.add(pole);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3, 2), new THREE.MeshStandardMaterial({ color: 0xa81e1e, roughness: 0.8, emissive: 0x300505 }));
    cloth.position.set(0, 7.2, 1.1); g.add(cloth);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 5), new THREE.MeshStandardMaterial({ color: 0xd8dce8, metalness: 0.7, roughness: 0.3 }));
    tip.position.y = 9.4; g.add(tip);
    g.position.set(v.cx + 4, y, v.cz + 4); g.userData.banner = true; return g;
  };

  // ------------------------------------------------------------------
  // ALERTA DE ALDEA / COMBATE
  // ------------------------------------------------------------------
  S.alertVillage = function (v, why) {
    if (!v) return; const a = S.alert[v.id]; const war = S.isWarrior(v, G.world.def.id);
    if (a) { a.t = 30; return; }
    S.alert[v.id] = { t: 30, v, war };
    if (G.law) G.law.onAttackVillage(v, why);
    UI.toast(war ? '¡Los guerreros de la aldea han declarado la caza! Te perseguirán.' : '¡Los guardias de la aldea te persiguen!', 4800); A.play('error');
    if (G.player.where === 'outside') Bot.say(war ? 'Guerreros en pie de guerra. ¡Corre a la nave o lucha!' : 'Los guardias vienen hacia ti. Cuidado.', 4500);
  };
  const isCombatant = n => n.role === 'guerrero' || n.role === 'guardia';
  S.onHurt = function (n, by, byPlayer) {
    if (byPlayer) {
      addRel(n, -60);
      for (const m of (n.life.villages.get(n.v.id) || [])) if (m !== n && !m.dead && Math.hypot(m.pos.x - n.pos.x, m.pos.z - n.pos.z) < 45) addRel(m, -12);
      if (n.life.villages.has(n.v.id)) S.alertVillage(n.v, 'ataque');
    } else if (by && isCombatant(n) && !n.fol) { n.cmdTgt = by; n.cmdT = 20; }
    if (n.fol && !byPlayer && by) { n.cmdTgt = by; n.cmdT = 15; }
  };
  S.onDeath = function (n) {
    S.gone[n.id] = 1; delete S.quests[n.id];
    const i = S.followers.indexOf(n); if (i >= 0) S.followers.splice(i, 1);
    if (n.fol) UI.toast(n.name + ' ha caído a tu lado.', 3600);
  };
  S.onKill = function () {
    if (G.law) G.law.onCreatureKill();
    for (const id in S.quests) { const q = S.quests[id]; if (q.done) continue; q.got++; if (q.got >= q.need) { q.done = true; UI.toast('Encargo cumplido: vuelve con ' + q.who + ' para cobrar tu recompensa.', 4200); } else UI.toast(`Encargo de ${q.who}: ${q.got}/${q.need} criaturas`, 2000); }
  };

  const validTgt = t => t && (t.k === 'pl' ? (G.player.where === 'outside' && G.player.health > 0) : t.ref && !t.ref.dead);
  const tgtPos = t => t.k === 'pl' ? G.player.worldPos : t.ref.pos;
  const reachOf = t => t.k === 'cre' ? ((t.ref.info && t.ref.info.radius) || 0.6) + 1.3 : 1.75;
  function strike(n) {
    if (n.talking || !n.tgt || !validTgt(n.tgt)) return; const t = n.tgt, p = tgtPos(t);
    if (Math.hypot(p.x - n.pos.x, p.z - n.pos.z) > reachOf(t) + 1.0) return;
    if (t.k === 'pl') { if (UI.dialogOpen || G.busy) return; G.player.hurt(n.role === 'guerrero' ? 13 : n.role === 'guardia' ? 9 : 6, n.pos); }
    else if (t.k === 'cre') t.ref.hurt(16, n.pos);
    else t.ref.hurt(12, n.pos, n);
  }

  // decide movimiento/ataque de un NPC (devuelve null si sigue su rutina)
  S.override = function (n, dt, pp, dPl) {
    if (n.dead) return null;
    if (n.swing > 0) { n.swing -= dt; if (!n.swHit && n.swing < 0.2) { n.swHit = true; strike(n); } }
    n.atkCd = Math.max(0, (n.atkCd || 0) - dt);
    if (n.cmdT > 0) { n.cmdT -= dt; if (n.cmdT <= 0) n.cmdTgt = null; }
    const P = G.player, fol = n.fol, w = n.w;
    // --- elegir objetivo ---
    let tgt = null; n.chasing = false;
    if (n.cmdTgt && !n.cmdTgt.dead) tgt = { k: n.cmdTgt.def && n.cmdTgt.info ? 'cre' : 'npc', ref: n.cmdTgt };
    if (!tgt && !fol && isCombatant(n) && pp && P.where === 'outside' && P.health > 0) {
      const a = S.alert[n.v.id]; if (a && dPl < 130 && (a.war || n.role === 'guardia')) { tgt = { k: 'pl' }; n.chasing = true; }
    }
    if (!tgt && fol && pp && n.role !== 'niño' && n.role !== 'anciano') {
      n.scanT = (n.scanT || 0) - dt;
      if (n.scanT <= 0) {
        n.scanT = 0.45; let best = null, bd = 24;
        for (const c of w.life.creatures) { if (c.dead || !c.hostile) continue; const d = Math.hypot(c.pos.x - n.pos.x, c.pos.z - n.pos.z); if (d < bd && Math.hypot(c.pos.x - pp.x, c.pos.z - pp.z) < 28) { bd = d; best = { k: 'cre', ref: c }; } }
        for (const m of w.life.npcs) { if (m.dead || !m.chasing) continue; const d = Math.hypot(m.pos.x - n.pos.x, m.pos.z - n.pos.z); if (d < bd) { bd = d; best = { k: 'npc', ref: m }; } }
        n.autoTgt = best;
      }
      if (n.autoTgt && validTgt(n.autoTgt)) tgt = n.autoTgt;
    }
    n.tgt = tgt;
    if (tgt && validTgt(tgt)) {
      const p = tgtPos(tgt), dx = p.x - n.pos.x, dz = p.z - n.pos.z, d = Math.hypot(dx, dz), reach = reachOf(tgt);
      if (d <= reach) { if (n.atkCd <= 0 && !(n.swing > 0) && !n.talking) { n.swing = 0.45; n.swHit = false; n.atkCd = 1.1 + rnd() * 0.35; A.play('click'); } return { tx: n.pos.x, tz: n.pos.z, spd: 0, face: p, act: 'luchando' }; }
      return { tx: p.x, tz: p.z, spd: tgt.k === 'pl' ? 5.0 : 4.6, act: tgt.k === 'pl' ? 'persiguiéndote' : 'en combate' };
    }
    // --- seguidor ---
    if (fol) {
      if (fol.toShip) {
        const sh = w.landedShip;
        if (!sh) fol.toShip = false;
        else { if (Math.hypot(sh.x - n.pos.x, sh.z - n.pos.z) < 9) { S.board(n); return null; } return { tx: sh.x, tz: sh.z, spd: 4, act: 'yendo a la nave' }; }
      }
      if (fol.mode === 'hold') return { tx: fol.hx, tz: fol.hz, spd: 3, act: 'esperando tus órdenes' };
      if (!pp) return { tx: n.pos.x, tz: n.pos.z, spd: 0, act: 'esperándote' };
      if (dPl > 95) { const a = P.yaw + (rnd() - 0.5), r = 8 + rnd() * 4; n.pos.x = pp.x + Math.sin(a) * r; n.pos.z = pp.z + Math.cos(a) * r; return { tx: n.pos.x, tz: n.pos.z, spd: 0 }; }
      if (dPl < 3.8) return { tx: n.pos.x, tz: n.pos.z, spd: 0, face: null, act: 'a tu lado' };
      const i = Math.max(0, S.followers.indexOf(n)), ang = P.yaw + (i - 1) * 0.9, r = 2.6;
      return { tx: pp.x + Math.sin(ang) * r, tz: pp.z + Math.cos(ang) * r, spd: clamp(dPl * 1.15, 1.6, 6.5), act: 'siguiéndote' };
    }
    return null;
  };

  // ------------------------------------------------------------------
  // SEGUIDORES Y TRIPULACIÓN
  // ------------------------------------------------------------------
  function detach(n) {
    const life = n.life; const i = life.npcs.indexOf(n); const lst = life.villages.get(n.v.id); if (lst) { const j = lst.indexOf(n); if (j >= 0) lst.splice(j, 1); }
    return i;
  }
  S.addFollower = function (n) {
    if (G.law) G.law.good('followers');
    if (n.fol) return true; if (S.followers.length >= MAXF) return false;
    detach(n); n.fol = { mode: 'follow', hx: 0, hz: 0, toShip: false }; S.followers.push(n); return true;
  };
  S.dismiss = function (n) {
    n.fol = null; n.cmdTgt = null; const i = S.followers.indexOf(n); if (i >= 0) S.followers.splice(i, 1);
    const lst = n.life.villages.get(n.v.id); if (lst && !lst.includes(n)) lst.push(n);
  };
  S.board = function (n) {
    if (S.crew.length >= MAXC) { n.fol.toShip = false; UI.toast('La nave no tiene más literas.', 2400); return false; }
    const rec = { id: n.id, name: n.name, pers: n.pers, role: n.role, planet: n.w.def.id, seed: hashStr(n.id), goOut: false };
    S.gone[n.id] = 1; const life = n.life; const i = life.npcs.indexOf(n); if (i >= 0) life.npcs.splice(i, 1);
    const f = S.followers.indexOf(n); if (f >= 0) S.followers.splice(f, 1);
    n.dispose(); S.addCrew(rec); UI.toast(n.name + ' sube a bordo de la NINPHADORAH.', 3600); A.play('ok');
    return true;
  };
  S.onEnterShip = function () {
    // al volver a la nave suben los seguidores cercanos
    const w = G.world; if (!w) return; const sh = w.landedShip; const ref = sh ? { x: sh.x, z: sh.z } : G.player.worldPos;
    for (const n of S.followers.slice()) { if (Math.hypot(n.pos.x - ref.x, n.pos.z - ref.z) < 60) S.board(n); }
    if (S.gifts < 6) { S.gifts = 6; UI.toast('Repones los regalos de la despensa (6).', 2200); }
  };
  S.onExitShip = function () {
    const w = G.world; if (!w || !w.life) return; const P = G.player;
    for (const rec of S.crew.slice()) {
      if (!rec.goOut || S.followers.length >= MAXF) continue;
      const def = PLANETS.find(p => p.id === rec.planet) || w.def, spec = def.species || w.def.species; if (!spec) continue;
      const idx = { niño: 3, anciano: 5, guardia: 1, comerciante: 9 }[rec.role] || 0;
      const v = { id: 'crew#' + rec.id, cx: P.worldPos.x, cz: P.worldPos.z, seed: rec.seed, _war: rec.role === 'guerrero' };
      const n = new G.NPC(w.life, v, idx, null, mulberry32(rec.seed), spec); n.name = rec.name; n.pers = rec.pers; n.id = rec.id; n.role = rec.role; n.w = w;
      n.pos.set(P.worldPos.x + 1.5 + rnd(), 0, P.worldPos.z + 1.5 + rnd()); w.life.addNPC(n); n.fol = { mode: 'follow', hx: 0, hz: 0, toShip: false }; S.followers.push(n);
      S.removeCrew(rec); UI.toast(rec.name + ' te acompaña fuera de la nave.', 2800);
    }
  };

  // --- tripulantes a bordo (viven en el interior de la nave) ---
  const ANCHORS = [[-0.4, 1.2], [1.0, 2.2], [-1.0, -0.8], [0.3, -2.5], [0.6, 0.8], [-0.2, 3.0]];
  S.addCrew = function (rec) {
    if (G.law) G.law.good('crew');
    S.crew.push(rec); const def = PLANETS.find(p => p.id === rec.planet) || (typeof DIM_BY_ID !== 'undefined' && DIM_BY_ID[rec.planet]); const spec = def && def.species; if (!spec) return;
    const built = buildHumanoid(spec, mulberry32(rec.seed), { role: rec.role });
    const rs = rec.role === 'niño' ? 0.62 : rec.role === 'anciano' ? 0.93 : rec.role === 'guerrero' ? 1.1 : rec.role === 'guardia' ? 1.06 : 1; built.group.scale.setScalar(rs);
    const an = ANCHORS[(S.crew.length - 1) % ANCHORS.length];
    const o = { isCrew: true, id: rec.id, name: rec.name, pers: rec.pers, role: rec.role, spec, rng: mulberry32(rec.seed ^ 77), job: 'viajar a bordo', first: true, talking: false, dead: 0, inside: false, w: { def, cfg: def.cfg || {}, kind: 'crew' }, homeDef: def,
      sched: { a: 'viajando a bordo de la nave', k: 'crew' }, act: 'a bordo', mesh: built.group, B: built, H: built.H * rs, pos: new THREE.Vector3(an[0], 0, an[1]), yaw: rnd() * TAU, ph: rnd() * 6, mv: 0, dest: null, wait: 1 + rnd() * 3, rec };
    Ship.group.add(built.group); built.group.position.copy(o.pos); S.crewObjs[rec.id] = o;
  };
  S.removeCrew = function (rec) {
    const o = S.crewObjs[rec.id]; if (o) { Ship.group.remove(o.mesh); disposeObj(o.mesh); delete S.crewObjs[rec.id]; }
    const i = S.crew.indexOf(rec); if (i >= 0) S.crew.splice(i, 1);
  };
  S.clearCrew = function () { for (const rec of S.crew.slice()) S.removeCrew(rec); };
  S.crewTalkables = function () { return Object.values(S.crewObjs).map(o => ({ kind: 'npc', ref: o, name: o.name, pos: new THREE.Vector3(o.pos.x, 1.3, o.pos.z) })); };
  function updateCrew(dt) {
    const P = G.player, inside = P.where === 'inside';
    for (const id in S.crewObjs) {
      const o = S.crewObjs[id]; o.mesh.visible = inside; if (!inside) continue;
      const R = o.B.R; let spd = 0;
      if (o.talking) { const ty = Math.atan2(P.local.x - o.pos.x, P.local.z - o.pos.z); o.yaw += wrapAngle(ty - o.yaw) * Math.min(1, dt * 6); }
      else if (o.dest) { const dx = o.dest[0] - o.pos.x, dz = o.dest[1] - o.pos.z, d = Math.hypot(dx, dz); if (d < 0.15) { o.dest = null; o.wait = 3 + rnd() * 6; } else { spd = 0.95; o.pos.x += dx / d * spd * dt; o.pos.z += dz / d * spd * dt; o.yaw += wrapAngle(Math.atan2(dx, dz) - o.yaw) * Math.min(1, dt * 5); } }
      else { o.wait -= dt; if (o.wait <= 0) { const a = ANCHORS[(rnd() * ANCHORS.length) | 0]; if (!Object.values(S.crewObjs).some(q => q !== o && Math.hypot(q.pos.x - a[0], q.pos.z - a[1]) < 1.0)) o.dest = a.slice(); else o.wait = 1; } }
      o.mv += ((spd > 0 ? 1 : 0) - o.mv) * Math.min(1, dt * 6); o.ph += dt * (4 + o.mv * 3);
      o.mesh.position.set(o.pos.x, 0, o.pos.z); o.mesh.rotation.y = o.yaw;
      const want = Math.atan2(P.local.x - o.pos.x, P.local.z - o.pos.z) - o.yaw, near = Math.hypot(P.local.x - o.pos.x, P.local.z - o.pos.z) < 5;
      if (R.legs && R.hips) G.animHum(R, o.B.flags, { ph: o.ph, mv: o.mv, phase: o.ph * 0.37, talking: o.talking, headYaw: near ? clamp(wrapAngle(want), -1, 1) : 0, headPitch: 0 }, dt, S.t + o.ph);
    }
  }

  // ------------------------------------------------------------------
  // ACTUALIZACIÓN GLOBAL
  // ------------------------------------------------------------------
  S.update = function (dt) {
    S.t += dt; const w = G.world, P = G.player;
    if (S.lastWorld !== w) { S.lastWorld = w; S.alert = {}; S.followers = []; S.warnT = 0; }
    updateCrew(dt);
    if (!w || !w.life) return; const life = w.life, pp = P.where === 'outside' ? P.worldPos : null;
    S.followers = S.followers.filter(n => !n.dead && n.fol && life.npcs.includes(n));
    // alertas de aldea: se calman si te alejas o te escondes en la nave
    for (const id of Object.keys(S.alert)) {
      const a = S.alert[id], v = a.v, d = pp ? Math.hypot(pp.x - v.cx, pp.z - v.cz) : 999;
      if (pp && d < 150) a.t = 30; else a.t -= dt * (pp ? 1 : 1.5);
      if (a.t <= 0) { delete S.alert[id]; UI.toast('La aldea se ha calmado… por ahora.', 3000); if (G.law) G.law.onEscaped(v); }
    }
    if (!pp) { S.warnT = 0; return; }
    // aviso de pueblo guerrero + advertencia por arma desenfundada
    let near = false;
    for (const [id, v] of life.vpos) {
      if (!S.isWarrior(v, w.def.id)) continue; const d = Math.hypot(pp.x - v.cx, pp.z - v.cz);
      if (d < 170 && !S.seenWar[id]) { S.seenWar[id] = 1; Bot.say('Cuidado: ese pueblo es de guerreros (lanzas y estandartes rojos). No los provoques.', 7000); UI.toast('Pueblo guerrero a la vista', 3200); }
      if (d < 110 && !S.alert[id] && P.weapon.drawn) { for (const m of (life.villages.get(id) || [])) if (!m.dead && m.role === 'guerrero' && Math.hypot(m.pos.x - pp.x, m.pos.z - pp.z) < 30) { near = true; break; } }
    }
    if (near) {
      S.warnT += dt;
      if (S.warnT > 1 && S.t - S.warnSay > 10) { S.warnSay = S.t; UI.subtitle('Guerrero: «¡Guarda esa arma, forastero! No lo repetiré.»', 3000); A.talkBlip(0.9); }
      if (S.warnT > 8) { S.warnT = 0; for (const [id, v] of life.vpos) if (S.isWarrior(v, w.def.id) && Math.hypot(pp.x - v.cx, pp.z - v.cz) < 110) S.alertVillage(v, 'arma'); }
    } else S.warnT = Math.max(0, S.warnT - dt * 2);
  };

  // ------------------------------------------------------------------
  // ACCIONES DE DIÁLOGO
  // ------------------------------------------------------------------
  const PM = {
    follow: { curioso: 25, feliz: 15, soñador: 10, triste: 5, filósofo: 0, nervioso: -5, enojón: -5, sarcástico: -5, tímido: -10, arrogante: -15, perezoso: -20, paranoico: -25 },
    ship: { curioso: 30, soñador: 20, feliz: 10, triste: 10, filósofo: 5, sarcástico: 0, enojón: -5, nervioso: -10, tímido: -15, arrogante: -10, perezoso: -15, paranoico: -30 },
    attack: { enojón: 30, arrogante: 15, sarcástico: 5, nervioso: 0, curioso: 0, paranoico: 5, perezoso: -10, feliz: -10, filósofo: -15, soñador: -15, triste: -10, tímido: -25 }
  };
  function chance(n, kind) {
    const rel = relOf(n); let s = rel * 0.8 + (PM[kind][n.pers] || 0) + ({ follow: -10, ship: -25, attack: -15 })[kind];
    const rm = { guerrero: { follow: -5, ship: -10, attack: 30 }, guardia: { follow: -10, ship: -5, attack: 15 }, anciano: { follow: -25, ship: -15, attack: -40 }, niño: { follow: 10, ship: -10, attack: -60 }, comerciante: { follow: -5, ship: 5, attack: -15 } }[n.role];
    if (rm) s += rm[kind]; if (n.warrior && kind !== 'attack' && rel < 50) s -= kind === 'ship' ? 20 : 15;
    return clamp(0.5 + s / 100, 0.03, 0.97);
  }
  function tryPersuade(n, kind) {
    const k = n.id + kind; if (S.stub[k] && S.stub[k] > S.t) return 'stub';
    if (rnd() < chance(n, kind)) return 'ok';
    S.stub[k] = S.t + 25; addRel(n, -4); return 'fail';
  }
  const L = (n, arr) => stylize(pick(rnd, arr), n);
  const shipReady = () => G.fly.state === 'landed' && G.world && G.world.landedShip;
  const nearestCreature = n => { let b = null, bd = 45; for (const c of n.w.life.creatures) { if (c.dead) continue; const d = Math.hypot(c.pos.x - n.pos.x, c.pos.z - n.pos.z); if (d < bd) { bd = d; b = c; } } return b; };
  const nearestNPC = n => { let b = null, bd = 32; for (const m of n.w.life.npcs) { if (m === n || m.dead || m.fol || m.inside || !m.mesh.visible) continue; const d = Math.hypot(m.pos.x - n.pos.x, m.pos.z - n.pos.z); if (d < bd) { bd = d; b = m; } } return b; };

  // lista de acciones disponibles para el interlocutor
  S.actions = function (n) {
    const out = [];
    if (n.isCrew) {
      out.push({ id: 'crew_out', label: n.rec.goOut ? 'Mejor quédate a bordo' : 'Acompáñame afuera' });
      if (shipReady()) out.push({ id: 'crew_leave', label: 'Despedirte en este planeta' });
      return out;
    }
    const a = S.alert[n.v && n.v.id];
    if (a && isCombatant(n)) { out.push({ id: 'peace', label: 'Pedir perdón y la paz (2 regalos)' }); return out; }
    if (n.fol) {
      out.push({ id: n.fol.mode === 'hold' ? 'follow' : 'hold', label: n.fol.mode === 'hold' ? 'Sígueme' : 'Quédate aquí' });
      if (n.role !== 'niño' && n.role !== 'anciano') { out.push({ id: 'atk_cre', label: 'Ataca a esa criatura' }); out.push({ id: 'atk_npc', label: 'Ataca a ese vecino' }); }
      if (shipReady()) out.push({ id: 'ship', label: 'Ve a la nave' });
      out.push({ id: 'dismiss', label: 'Ya puedes volver a tu vida' });
    } else {
      if (G.cart && G.cart.canTrade(n)) out.push({ id: 'trade', label: 'Comerciar (carrito)' });
      if (S.gifts > 0) out.push({ id: 'gift', label: `Regalar algo (${S.gifts})` });
      out.push({ id: 'follow', label: 'Pedir que me siga' });
      if (shipReady()) out.push({ id: 'ship', label: 'Invitar a mi nave' });
      out.push({ id: 'atk_cre', label: 'Incitar: ataca a esa criatura' }); out.push({ id: 'atk_npc', label: 'Incitar: ataca a ese vecino' });
      out.push({ id: 'quest', label: S.quests[n.id] ? 'Informar del encargo' : 'Pedir un encargo' });
      out.push({ id: 'heal', label: 'Pedir ayuda médica' });
      out.push({ id: 'threat', label: 'Amenazar' });
    }
    return out;
  };

  // reconocer órdenes escritas
  S.textAction = function (n, t) {
    const h = (...ws) => ws.some(x => t.includes(x));
    if (n.isCrew) return h('afuera', 'acompan') ? 'crew_out' : null;
    if (h('te mato', 'te voy a matar', 'amenazo', 'dame todo', 'entrega tus')) return 'threat';
    if (h('comerci', 'trueque', 'vender', 'te vendo', 'comprar', 'mercancia', 'mi carrito', 'tienda')) return 'trade';
    if (h('perdon', 'lo siento', 'disculp', 'hagamos la paz', 'paz')) return S.alert[n.v && n.v.id] ? 'peace' : null;
    if (h('a mi nave', 'a la nave', 'tripulacion', 'sube conmigo', 'ven a bordo')) return n.fol ? 'ship' : 'ship';
    if (h('sigueme', 'ven conmigo', 'acompan', 'vente conmigo', 'sigame')) return 'follow';
    if (h('quedate', 'espera aqui', 'esperame')) return 'hold';
    if (h('ataca a la criatura', 'ataca a esa', 'mata a la bestia', 'ataca al monstruo')) return 'atk_cre';
    if (h('ataca', 'ataquen', 'lucha por', 'pelea por')) return 'atk_npc';
    if (h('te regalo', 'toma este regalo', 'un regalo', 'regalo')) return 'gift';
    if (h('curame', 'ayudame', 'estoy herido', 'necesito curar', 'medico')) return 'heal';
    if (h('encargo', 'mision', 'alguna tarea', 'trabajo para mi', 'necesitas algo')) return 'quest';
    return null;
  };

  S.act = function (n, id) {
    const P = G.player, r = relOf(n);
    const T = (arr, extra) => Object.assign({ text: L(n, arr) }, extra || {});
    switch (id) {
      case 'crew_out': n.rec.goOut = !n.rec.goOut; return T(n.rec.goOut ? ['¡Claro! Cuando salgas, voy contigo.', 'Me vendrá bien estirar las piernas. Cuenta conmigo.'] : ['Prefiero quedarme a bordo, mejor.', 'De acuerdo: me quedo cuidando la nave.']);
      case 'crew_leave': { const rec = n.rec; S.removeCrew(rec); UI.toast(rec.name + ' se despide y se queda en este planeta.', 3400); return { text: stylize('Gracias por el viaje. Este lugar será mi nuevo hogar. ¡Buena suerte!', n), end: true }; }
      case 'trade': {
        if (!G.cart || !G.cart.canTrade(n)) return T(['No tengo nada que cambiar contigo.']);
        const ts = G.cart.tradeStatus(n); if (!ts.ok) return { text: stylize(ts.text, n) };   // no todos quieren comerciar, o ya hiciste tu trato
        const near = G.cart.st === 'out' && Math.hypot(G.cart.pos.x - P.worldPos.x, G.cart.pos.z - P.worldPos.z) < 34;
        if (!near) return T(['¿Comerciar? Enséñame tu mercancía: trae tu carrito hasta aquí.', 'Sin carga no hay trato. Tráeme el carrito.']);
        setTimeout(() => { if (G.dialogue.cur) G.dialogue.close(); setTimeout(() => G.cart.openTrade(n), 90); }, 900);
        return { text: stylize(G.cart.tradeIntro(n), n) };
      }
      case 'gift': {
        if (S.gifts <= 0) return T(['No te quedan regalos. Se reponen en la despensa de la nave.']); S.gifts--;
        const bonus = n.role === 'niño' ? 28 : n.pers === 'arrogante' ? 14 : 22; addRel(n, bonus); A.play('ok'); if (G.law) G.law.good('gifts');
        return T(['¿Para mí? ¡Gracias, no me lo esperaba!', 'Qué detalle. Empiezo a confiar en ti, forastero.', 'Esto me alegra el día. Te lo agradezco de verdad.', 'Un regalo… Nadie hace eso por aquí. Gracias.']);
      }
      case 'follow': {
        if (n.fol) { n.fol.mode = 'follow'; n.fol.toShip = false; return T(['Voy contigo.', 'Te sigo de cerca.']); }
        if (S.followers.length >= MAXF) return T(['Ya vas con demasiada gente detrás. Despide a alguien antes.']);
        const o = tryPersuade(n, 'follow');
        if (o === 'stub') return T(['Ya te dije que no. No insistas.']);
        if (o === 'fail') return T(r > 25 ? ['Me caes bien, pero no puedo dejar mi vida así sin más.', 'Quizá más adelante. Hoy no.'] : ['¿Seguirte yo? Apenas te conozco. No.', 'Mi sitio está aquí. Prueba con un regalo, quizá cambie de idea.', 'No pienso ir contigo a ninguna parte.']);
        S.addFollower(n); addRel(n, 8); UI.toast(n.name + ' te sigue.', 2800); A.play('ok');
        return T(['De acuerdo, iré contigo. ¡Guíame!', 'Siempre quise ver qué hay más allá de la aldea. Vamos.', 'Está bien. Confío en ti.'], { end: true });
      }
      case 'hold': { if (!n.fol) return T(['No te estoy siguiendo.']); n.fol.mode = 'hold'; n.fol.hx = n.pos.x; n.fol.hz = n.pos.z; n.fol.toShip = false; return T(['Aquí me quedo, esperándote.', 'Entendido. No me muevo de aquí.'], { end: true }); }
      case 'dismiss': { S.dismiss(n); return T(['Gracias por todo. Volveré a lo mío.', 'Fue una gran aventura. Hasta pronto.'], { end: true }); }
      case 'ship': {
        if (!shipReady()) return T(['¿Qué nave? No veo ninguna por aquí.']);
        if (S.crew.length >= MAXC) return T(['Tu nave ya está llena, no caben más literas.']);
        if (n.fol) { n.fol.toShip = true; return T(['¡Voy a la nave ahora mismo!'], { end: true }); }
        if (S.followers.length >= MAXF) return T(['Ya vas con demasiada gente detrás. Despide a alguien antes.']);
        const o = tryPersuade(n, 'ship');
        if (o === 'stub') return T(['Ya te dije que no pienso subir a esa cosa.']);
        if (o === 'fail') return T(r > 40 ? ['Irme de mi mundo… me da vértigo. No puedo.', 'Quizá otro día, amigo.'] : ['¿Subir a esa nave? ¿Dejar mi hogar? Ni hablar.', 'No me fío de ti lo suficiente para dejar mi mundo.', 'Necesito más confianza antes de algo así.']);
        S.addFollower(n); n.fol.toShip = true; addRel(n, 10); UI.toast(n.name + ' irá a la nave.', 2800); A.play('ok');
        return T(['¡Quiero ver las estrellas! Voy a tu nave.', 'Está decidido: me uno a tu tripulación.', 'Has sido bueno conmigo. Iré contigo allá arriba.'], { end: true });
      }
      case 'atk_cre': case 'atk_npc': {
        const cre = id === 'atk_cre'; const tg = cre ? nearestCreature(n) : nearestNPC(n);
        if (!tg) return T([cre ? 'No veo ninguna criatura cerca que atacar.' : 'No hay nadie a quien atacar por aquí.']);
        if (n.role === 'niño' || n.role === 'anciano') return T(['¿Yo, pelear? No sirvo para eso.']);
        if (!n.fol) { const o = tryPersuade(n, 'attack'); if (o === 'stub') return T(['No pienso pelear por ti. Déjame en paz.']); if (o === 'fail') return T(r > 25 ? ['Violencia no. Ahora no.'] : ['¿Atacar yo? ¿Qué te has creído? No.', 'No soy tu soldado, forastero.']); }
        n.cmdTgt = tg; n.cmdT = 45; n.incited = !cre; addRel(n, -2); if (!cre && G.law) G.law.crime('incited', 3);
        if (!cre && n.life.villages.has(n.v.id)) { /* el pueblo sabrá quién lo incitó si hay heridos */ }
        return T(cre ? ['¡Esa bestia no durará mucho!', 'Vamos a darle una lección.'] : ['Muy bien… si insistes. Ese vecino me debía una.', '¡Que se prepare!'], { end: true });
      }
      case 'quest': {
        const q = S.quests[n.id];
        if (!q) { const need = 2 + ((rnd() * 2) | 0); S.quests[n.id] = { need, got: 0, who: n.name, done: false }; return T([`Las criaturas de por aquí nos dan problemas. Abate ${need} y te recompensaré.`, `Necesito ayuda: caza ${need} criaturas y vuelve a verme. Sabré agradecértelo.`]); }
        if (q.done) { delete S.quests[n.id]; S.gifts += 3; if (G.law) G.law.good('quests'); addRel(n, 28); Pl_heal(); A.play('ok'); UI.toast('Recompensa: +3 regalos y la amistad de ' + n.name, 3600); return T(['¡Lo lograste! Toma, te lo has ganado: unas provisiones para tus viajes.', 'Eres de fiar. Acepta esto como agradecimiento.']); }
        return T([`Aún te faltan ${q.need - q.got} criaturas por cazar. Ánimo.`]);
      }
      case 'heal': {
        if (r < 15) return T(['Apenas nos conocemos. Hazme un favor primero, o un regalo.']);
        if (S.healT[n.id] && S.healT[n.id] > S.t) return T(['Ya te ayudé hace poco. Dame un respiro.']);
        S.healT[n.id] = S.t + 120; P.heal(55); A.play('ok'); return T(['Ven, te vendaré las heridas. Con esto te sentirás mejor.', 'Toma un bálsamo de aquí. Descansa un momento.']);
      }
      case 'threat': {
        if (!P.weapon.drawn) return T(['¿Me amenazas con las manos vacías? Ja. Vete a molestar a otro.']);
        addRel(n, -40); P.wary = 60; if (G.law) G.law.crime('threats', 2);
        if (isCombatant(n) || n.role === 'guerrero') { if (n.life.villages.has(n.v.id)) S.alertVillage(n.v, 'amenaza'); return T(['¿Con que amenazas, eh? ¡Guardias!', '¡Has cometido un error!'], { end: true }); }
        if (rnd() < 0.7) { S.gifts += 1; n.scared = 10; n.scareFrom = P.worldPos.clone(); UI.toast('Consigues 1 regalo por la fuerza. La gente te teme.', 3200); return T(['¡N-no me hagas daño! Toma lo que quieras.', 'Está bien, está bien. Llévatelo y vete.'], { end: true }); }
        n.scared = 14; n.scareFrom = P.worldPos.clone(); if (n.life.villages.has(n.v.id)) S.alertVillage(n.v, 'amenaza'); return T(['¡Socorro! ¡Un bandido!'], { end: true });
      }
      case 'peace': {
        const a = S.alert[n.v.id]; if (!a) return T(['No hay ninguna disputa.']);
        if (S.gifts < 2) return T(['Con las manos vacías no hay perdón. Trae ofrendas.']);
        const k = n.id + 'peace'; if (S.stub[k] && S.stub[k] > S.t) return T(['Ya hablaste. Ahora, defiéndete.'], { end: true });
        S.gifts -= 2; const p = clamp(0.38 + r / 250 + (n.warrior ? -0.1 : 0.1) + (n.pers === 'filósofo' ? 0.1 : 0) + (n.pers === 'enojón' ? -0.12 : 0), 0.1, 0.85);
        if (rnd() < p) { delete S.alert[n.v.id]; P.wary = 0; addRel(n, 35); if (G.law) G.law.good('peace'); for (const m of (n.life.villages.get(n.v.id) || [])) { m.scared = 0; m.cmdTgt = null; } UI.toast('La aldea acepta la paz. No vuelvas a provocarla.', 4200); return T(['…Está bien. Esta vez, perdonado. No lo repitas.', 'Tu ofrenda te salva. La aldea te perdona.'], { end: true }); }
        S.stub[k] = S.t + 40; return T(['Palabras y regalos no devuelven lo que hiciste. ¡Defiéndete!', 'Es tarde para el perdón.'], { end: true });
      }
    }
    return T(['…']);
  };
  function Pl_heal() { G.player.heal(20); }

  // ------------------------------------------------------------------
  // GUARDADO
  // ------------------------------------------------------------------
  S.exportState = function () { return { rel: S.rel, gone: S.gone, gifts: S.gifts, quests: S.quests, crew: S.crew.map(r => ({ id: r.id, name: r.name, pers: r.pers, role: r.role, planet: r.planet, seed: r.seed, goOut: r.goOut })) }; };
  S.importState = function (d) {
    S.clearCrew(); S.followers = []; S.alert = {}; S.stub = {}; S.healT = {};
    S.rel = Object.assign({}, d && d.rel); S.gone = Object.assign({}, d && d.gone); S.gifts = d && d.gifts != null ? d.gifts : 6; S.quests = Object.assign({}, d && d.quests);
    S.crew = []; ((d && d.crew) || []).forEach(r => S.addCrew(Object.assign({}, r)));
  };
  return S;
})();
