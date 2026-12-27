/* ============================================================
   NINPHADORAH — robot_ai.js
   R0-BOT, compañero de armas (tecla B: órdenes del robot).
   · LLÉVAME A LA NAVE: el robot te agarra y te vuela hasta la
     escotilla de la nave aterrizada (invulnerable durante el vuelo).
   · FUEGO DE APOYO: el robot dispara contigo. Elige el enemigo que
     más cerca está de tu mira (o del jugador) y lo abate con su
     cañón de pulso. En las batallas solo dispara al bando enemigo.
   ============================================================ */
'use strict';

G.botAI = (function () {
  const R = {}, F = G.fly, Pl = G.player, V = THREE.Vector3;
  R.support = true; R.fireT = 0; R.target = null; R.aim = 0; R.carry = null; R.kills = 0; R._lines = 0;
  const _o = new V(), _d = new V(), _t = new V();
  const RANGE = 62, DMG = 15, RATE = 0.5;

  // ---------- enemigos ----------
  function foes() {
    const w = G.world, life = w && w.life, out = []; if (!life || Bot.frame !== 'world') return out;
    const W = G.war, side = W && W.S.side;
    for (const c of life.creatures) if (!(c.dead > 0) && c.hostile) out.push({ ref: c, kind: 'creature', p: c.pos, off: 0.6 });
    for (const n of life.npcs) if (!(n.dead > 0) && !n.inside && n.hostile && !n.recruiter) out.push({ ref: n, kind: 'npc', p: n.pos, off: 1.0 });
    for (const s of (life.soldiers || [])) if (!(s.dead > 0) && s.hostile) out.push({ ref: s, kind: 'npc', p: s.pos, off: 1.0 });
    for (const s of (life.clanFolk || [])) if (!(s.dead > 0) && s.hostile) out.push({ ref: s, kind: 'npc', p: s.pos, off: 1.0 });
    for (const f of (life.fighters || [])) {
      if (f.dead > 0) continue;
      if (side ? f.side !== side : f.hostile) out.push({ ref: f, kind: 'fighter', p: f.pos, off: 1.0 });
    }
    return out;
  }
  function pick() {
    const list = foes(); if (!list.length) return null;
    const pp = Pl.worldPos, aiming = Pl.weapon.drawn && (G.input.lmb || Pl.weapon.ads > 0.3);
    const cam = G.world.cam, fw = aiming ? _d.set(0, 0, -1).applyQuaternion(cam.quaternion) : null;
    let best = null, bs = 1e9;
    for (const t of list) {
      const dp = Math.hypot(t.p.x - pp.x, t.p.z - pp.z), db = Math.hypot(t.p.x - Bot.pos.x, t.p.z - Bot.pos.z);
      if (db > RANGE || dp > RANGE + 25) continue;
      let sc = dp;
      if (fw) { _t.set(t.p.x - cam.position.x, t.p.y + t.off - cam.position.y, t.p.z - cam.position.z); const L = _t.length() || 1; const dot = _t.multiplyScalar(1 / L).dot(fw); if (dot < 0.55) sc += 40; sc -= dot * 30; }
      if (t.kind === 'creature' && t.ref.aggro) sc -= 14;
      if (sc < bs) { bs = sc; best = t; }
    }
    return best;
  }

  // ---------- disparo ----------
  const tr = [];
  function bolt(a, b) {
    const w = G.world; const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    const m = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(0.5, 2.6, 3.4), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
    w.scene.add(m); tr.push({ m, t: 0.11, scene: w.scene });
  }
  function shoot(t) {
    const w = G.world, life = w.life; if (!life) return;
    _o.set(Bot.pos.x, Bot.pos.y + 0.12, Bot.pos.z).addScaledVector(_d.set(Math.sin(Bot.yaw), 0, Math.cos(Bot.yaw)), 0.34);
    const dest = new V(t.p.x + (Math.random() - 0.5) * 0.4, t.p.y + t.off + (Math.random() - 0.5) * 0.4, t.p.z + (Math.random() - 0.5) * 0.4);
    bolt(_o.clone(), dest); A.play('shot', { vol: 0.45, f: 1.5 });
    if (life.sparks) life.sparks.burst(dest, 0x7ae8ff, 10);
    const was = t.ref.dead > 0;
    if (t.kind === 'fighter') t.ref.takeHit(DMG * 1.1, 'ai'); else life.damage(t.ref, DMG, t.kind);
    if (!was && t.ref.dead > 0) { R.kills++; if (G.war && t.kind === 'fighter' && G.war.S.side) G.war.S.kills++; }
    Bot.setEmotion('angry', 0.5);
  }

  // ---------- llevarte a la nave ----------
  R.shipPoint = function () {
    const w = G.world, s = w && w.landedShip; if (!s) return null;
    const c = Math.cos(s.yaw), sn = Math.sin(s.yaw), lx = -14.8, lz = 0;
    const x = s.x + lx * c + lz * sn, z = s.z - lx * sn + lz * c;
    return new V(x, w.groundY(x, z), z);
  };
  R.canCarry = function () {
    const w = G.world; if (!w || G.loc !== 'world' || Pl.where !== 'outside' || Pl.eva || G.busy || R.carry || Pl.health <= 0) return 'No puedo hacerlo ahora.';
    if (w.kind === 'council' || w.kind === 'clan') return 'Estamos a bordo de otra nave: no puedo llevarte a Ninphadorah desde aquí.';
    if (!w.landedShip) return 'Tu nave no está en este mundo: no tengo adónde llevarte.';
    if (G.war && G.war.warshipOn) return 'Estás a bordo de una nave de guerra.';
    return null;
  };
  R.carryToShip = function () {
    const bad = R.canCarry(); if (bad) { UI.toast(bad, 2600); A.play('error'); Bot.setEmotion('sad', 2); return false; }
    const w = G.world, to = R.shipPoint(), from = Pl.worldPos.clone(), dist = Math.hypot(to.x - from.x, to.z - from.z);
    Pl.weapon.drawn = false; Pl.sprinting = false; Pl.vel.set(0, 0, 0); Pl.vy = 0; Pl.onGround = false; G.busy = true;
    const T = clamp(dist / 26, 2.6, 10), top = clamp(dist * 0.12, 7, 26);
    R.carry = { t: 0, T, from, to, top, hp: Pl.health, yaw0: Pl.yaw, w };
    Bot.setEmotion('surprised', 2); Bot.say(dist < 25 ? '¡Agárrate! Son solo unos pasos.' : '¡Agárrate fuerte! Ruta directa a la nave.', 3200); A.play('warpend');
    return true;
  };
  function carryStep(dt) {
    const c = R.carry; if (!c) return; if (G.world !== c.w) { R.carry = null; G.busy = false; return; }
    c.t += dt; const u = Math.min(1, c.t / c.T), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const x = lerp(c.from.x, c.to.x, e), z = lerp(c.from.z, c.to.z, e), gy = c.w.groundY(x, z);
    const arc = Math.sin(Math.min(1, u * 1.08) * Math.PI) * c.top;
    const y = lerp(c.from.y, c.to.y, e) + arc + 0.2; Pl.worldPos.set(x, Math.max(y, gy + 0.2), z);
    const dyaw = Math.atan2(-(c.to.x - x), -(c.to.z - z)); Pl.yaw += wrapAngle(dyaw - Pl.yaw) * Math.min(1, dt * 2.2); Pl.pitch += (-0.22 - Pl.pitch) * Math.min(1, dt * 2);
    Pl.health = Math.max(Pl.health, c.hp); Pl.vy = 0; Pl.vel.set(0, 0, 0);
    if (u >= 1) {
      R.carry = null; Pl.onGround = true; Pl.pitch = 0; Pl.worldPos.set(c.to.x, c.to.y, c.to.z); Pl.yaw = Math.atan2(-(c.w.landedShip.x - c.to.x), -(c.w.landedShip.z - c.to.z));
      G.busy = false; Bot.setEmotion('happy', 3); Bot.say('¡Aterrizaje perfecto! Entra con E, o dime si quieres volver al combate.', 4200); A.play('door');
      if (R.autoEnter) { R.autoEnter = false; if (typeof enterShip === 'function') enterShip(); }
    }
  }
  // el robot sostiene al jugador (brazos arriba, sobre su cabeza)
  function carryPose(dt, t) {
    const c = R.carry; if (!c) return;
    Bot.pos.set(Pl.worldPos.x - Math.sin(Pl.yaw) * 0.05, Pl.worldPos.y + 2.55, Pl.worldPos.z - Math.cos(Pl.yaw) * 0.05); Bot.vel.set(0, 0, 0);
    Bot.obj.position.copy(Bot.pos); Bot.obj.rotation.set(-0.12, Bot.yaw = Pl.yaw + Math.PI, 0);
    Bot.arms[0].rotation.z = -0.25 - 0.9; Bot.arms[1].rotation.z = 0.25 + 0.9; Bot.arms[0].rotation.x = Bot.arms[1].rotation.x = -0.15;
    if (Bot.jet) Bot.jet.scale.set(1.8, 2.4 + Math.sin(t * 50) * 0.3, 1.8);
    if (Bot.sideJets) Bot.sideJets.forEach(j => j.scale.set(1.6, 2 + Math.sin(t * 40) * 0.3, 1.6));
    if (Bot.glow) Bot.glow.intensity = 2.2;
  }

  // ---------- por fotograma ----------
  const baseUpdate = Bot.update;
  Bot.update = function (dt, t) {
    if (R.carry) { carryStep(dt); baseUpdate.call(Bot, dt, t); carryPose(dt, t); return; }
    baseUpdate.call(Bot, dt, t);
    // trazas
    for (let i = tr.length - 1; i >= 0; i--) { const q = tr[i]; q.t -= dt; q.m.material.opacity = Math.max(0, q.t / 0.11); if (q.t <= 0) { q.scene.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); tr.splice(i, 1); } }
    if (Bot.glow && Bot.glow.intensity > 0.95) Bot.glow.intensity += (0.9 - Bot.glow.intensity) * Math.min(1, dt * 4);
    // apoyo de fuego
    R.fireT -= dt; R.aim = Math.max(0, R.aim - dt);
    if (!R.support || Bot.frame !== 'world' || Pl.where !== 'outside' || Pl.eva || G.busy || G.state !== 'play' || UI.dialogOpen || !G.world || !G.world.life) { R.target = null; return; }
    if (!R.target || R.target.ref.dead > 0 || R.retarget <= 0) { R.target = pick(); R.retarget = 0.35; } else R.retarget -= dt;
    const tg = R.target; if (!tg) return;
    // girar hacia el enemigo y apuntar con la pinza
    const dx = tg.p.x - Bot.pos.x, dz = tg.p.z - Bot.pos.z; if (Math.hypot(dx, dz) > 1) { Bot.yaw += wrapAngle(Math.atan2(dx, dz) - Bot.yaw) * Math.min(1, dt * 10); Bot.obj.rotation.y = Bot.yaw; }
    Bot.arms[1].rotation.z = 1.2; Bot.arms[1].rotation.x = -1.35; Bot.fore[1].rotation.x = -0.1;
    if (R.fireT <= 0) { R.fireT = RATE * (0.8 + Math.random() * 0.5); R.aim = 0.6; shoot(tg); }
  };
  // un grito de ánimo cuando abate a alguien
  setInterval(() => { if (R.kills > R._lines + 2 && G.state === 'play' && !UI.dialogOpen) { R._lines = R.kills; Bot.say(pick(Math.random, ['¡Uno menos!', '¡Blanco abatido! Yo también sirvo para algo.', '¡Fuego de apoyo efectivo!', 'Cubriendo tu flanco.']), 2600); } }, 4000);

  // ---------- panel (tecla B) ----------
  R.open = function () {
    const W = G.war; if (!W || !W.modal) return;
    const bad = R.canCarry(), on = R.support;
    const h = `<p><b style="color:#7ae8ff">R0-BOT</b> · «Dime qué hacemos, viajero.»</p>
      <div class="row"><span class="nm"><b>Fuego de apoyo: ${on ? 'ACTIVADO' : 'DESACTIVADO'}</b><small>El robot dispara a los enemigos que te atacan; si apuntas con el arma, tira al que tienes en la mira. En las batallas solo al bando enemigo. Abatidos por él: ${R.kills}.</small></span></div>
      <div class="row"><span class="nm"><b>Llévame a la nave</b><small>${bad ? '<span style="color:#ff9a6a">' + bad + '</span>' : 'Te agarra y te vuela hasta la escotilla de la nave. Eres invulnerable durante el vuelo.'}</small></span></div>`;
    W.modal({
      title: 'ÓRDENES DEL ROBOT', sub: 'R0-BOT · compañero de armas', html: h, keys: ['KeyB'], foot: 'B / Esc: cerrar',
      buttons: [
        { t: on ? 'APAGAR FUEGO DE APOYO' : 'ACTIVAR FUEGO DE APOYO', f: () => { R.support = !R.support; if (!R.support) R.target = null; W.closeModal(); Bot.setEmotion(R.support ? 'angry' : 'happy', 2); Bot.say(R.support ? 'Cañón de pulso listo. Yo cubro, tú avanza.' : 'Cañón en reposo. Me portaré bien.', 3200); } },
        { t: 'LLÉVAME A LA NAVE', cls: bad ? '' : 'council', off: !!bad, f: () => { if (bad) { UI.toast(bad, 2400); return; } W.closeModal(); setTimeout(() => R.carryToShip(), 120); } },
        { t: 'LLÉVAME Y ENTRA', off: !!bad, f: () => { if (bad) { UI.toast(bad, 2400); return; } W.closeModal(); R.autoEnter = true; setTimeout(() => R.carryToShip(), 120); } }
      ]
    });
  };
  window.addEventListener('keydown', e => {
    if (e.code !== 'KeyB' || e.repeat || (G.cosmic && G.cosmic.on) || G.state !== 'play' || G.busy || UI.mapOpen || UI.arcadeOn || R.carry) return;
    if (UI.dialogOpen) return;
    R.open();
  });
  R.reset = function () { R.carry = null; R.target = null; R.autoEnter = false; };

  if (G.war && G.war.dbg) Object.assign(G.war.dbg, {
    rcarry: async () => { R.carryToShip(); },
    rcarryin: async () => { R.autoEnter = true; R.carryToShip(); },
    rpanel: async () => R.open(),
    rland: async () => { const w = G.world, sp = w.findSpawn(0, 0); F.pos.set(sp.x, w.groundY(sp.x, sp.z) + 1.9, sp.z); F.vel.set(0, 0, 0); F.yaw = F.tyaw = 0; F.pitch = F.tpitch = 0; F.state = 'landed'; w.addLandedShip(F.pos.clone(), F.yaw); w.interacts = w.interacts || []; console.log('DBGROBOT landed'); },
    rfar: async v => { const w = G.world, s = w.landedShip, d = +v || 80; Pl.worldPos.set(s.x + d, 0, s.z + d * 0.4); Pl.worldPos.y = w.groundY(Pl.worldPos.x, Pl.worldPos.z); Bot.placeNear(Pl.worldPos.x + 1, Pl.worldPos.y + 1.2, Pl.worldPos.z + 1); Pl.yaw = 1.2; console.log('DBGROBOT far', d); },
    rsupport: async v => { R.support = v === undefined || v === '' ? !R.support : +v > 0; console.log('DBGROBOT support', R.support); },
    rstat: async () => console.log('DBGROBOT', JSON.stringify({ support: R.support, kills: R.kills, tgt: R.target && R.target.kind, carry: !!R.carry, foes: foes().length, busy: G.busy, hp: Pl.health, where: Pl.where, dShip: (() => { const p = R.shipPoint(); return p ? Math.round(Math.hypot(p.x - Pl.worldPos.x, p.z - Pl.worldPos.z) * 10) / 10 : null; })() }))
  });
  return R;
})();
