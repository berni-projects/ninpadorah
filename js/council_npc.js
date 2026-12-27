/* ============================================================
   NINPHADORAH — council_npc.js
   Aliens del Consejo: generador de especies, aliens sentados estáticos
   (jurado, comensales…) fusionados en lotes, y la clase CN
   (soldados, oficiales, civiles, presos) que camina, patrulla, dispara.
   La usan tanto la nave del Consejo como las bases de los planetas.
   ============================================================ */
'use strict';

G.cnpc = (function () {
  const N = {}, CM = G.cm;
  N.SKINS = [['#7fa0c0', '#46688a'], ['#8cc07a', '#4d7f45'], ['#b07ac0', '#6c3e86'], ['#d8a06a', '#8f5b34'], ['#9aa2ae', '#5a6270'], ['#c0504a', '#7a2a28'], ['#4fb7a8', '#27786f'], ['#e0d6a0', '#a8985a'], ['#46507a', '#222a48'], ['#d9e4f0', '#8aa0b8'], ['#e0789a', '#963a5a'], ['#a0d85a', '#5a8a2a']];
  N.EYES = ['#ffe27a', '#7ff6ff', '#ff6a8a', '#b6ff7a', '#ffffff', '#ffa84a', '#c89aff'];
  N.CLOTH = ['#7a1f3a', '#1f3a7a', '#3a1f7a', '#7a5a1f', '#1f6a5a', '#5a1f6a', '#8a2a2a', '#2a4a6a', '#4a4a58', '#6a3a1a'];
  const EXS = [['bigEyes', 'bigEars'], ['eyeGlow', 'scales'], ['gills', 'fins'], ['fur', 'bigEars'], ['bark', 'moss'], ['membranes', 'bigEyes'], ['cyber', 'eyeGlow'], ['glowFace'], ['translucent'], ['bigEyes', 'neon'], ['scales', 'bandana'], ['bigEars', 'beard'], ['webbed', 'gills'], ['bicolor', 'bigEyes'], ['tattoo', 'bigEars'], ['rockHands', 'heavy']];
  const SYL1 = ['Zor', 'Kael', 'Vyx', 'Thal', 'Mur', 'Quil', 'Ssa', 'Ghor', 'Ilu', 'Nex', 'Ur', 'Dra', 'Vel', 'Xan', 'Oru', 'Pyr', 'Hiv', 'Ombr', 'Ka', 'Teb'], SYL2 = ['ak', 'os', 'ith', 'ar', 'un', 'eth', 'ix', 'ul', 'en', 'oz', 'ia', 'ek'];
  N.makeName = function (rng) { rng = rng || Math.random; return pick(rng, SYL1) + pick(rng, SYL2) + (rng() < 0.3 ? '-' + (1 + Math.floor(rng() * 99)) : ''); };
  N.alienSpec = function (rng, o) {
    o = o || {}; const sk = pick(rng, N.SKINS), ex = pick(rng, EXS).slice();
    const spec = { name: 'alien', h: (o.h || 1.55) + rng() * (o.hv != null ? o.hv : 1.0), w: 0.85 + rng() * 0.6, skin: sk[0], skin2: sk[1], eye: pick(rng, N.EYES), ex, cloth: o.cloth || pick(rng, N.CLOTH), arms: rng() < (o.four != null ? o.four : 0.16) ? 4 : 2, pitch: 1 };
    if (o.robe) { ex.push(o.robe); if (rng() < 0.45) ex.push('hood'); }
    if (o.ex) o.ex.forEach(e => ex.push(e));
    return spec;
  };
  N.soldierSpec = function (rng, o) { o = o || {}; const sk = pick(rng, N.SKINS); return { name: 'soldado', h: 1.85 + rng() * 0.45, w: 1.0 + rng() * 0.25, skin: sk[0], skin2: sk[1], eye: pick(rng, N.EYES), ex: ['heavy', rng() < 0.4 ? 'cyber' : 'bigEars'].slice(0, rng() < 0.35 ? 1 : 2), cloth: o.cloth || '#2b3556', arms: 2, pitch: 0.9 }; };

  // ---- alien sentado estático dentro de un Batch ----
  const _t = new THREE.Matrix4(), _r = new THREE.Matrix4(), _b = new THREE.Matrix4(), _j = new THREE.Matrix4(), _f = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const Tm = (x, y, z) => _t.makeTranslation(x, y, z).clone();
  const Rx = a => _r.makeRotationX(a).clone();
  N.seat = function (batch, spec, rng, x, y, z, yaw, o) {
    o = o || {}; const sc = o.scale || 1;
    const r = G.buildHumanoid(spec, rng, { parts: true, role: o.role }), seatY = o.seatY != null ? o.seatY : 0.55;
    _e.set(0, yaw || 0, 0, 'YXZ'); _q.setFromEuler(_e); _b.compose(_p.set(x, y, z), _q, _s.set(sc, sc, sc));
    const J0 = Tm(0, seatY - r.hipY, 0), put = (list, joint) => { if (!list) return; const m = _b.clone().multiply(joint); for (const p of list) batch.add(p.glow > 0 ? 'glow' : 'deco', p.geo, m.clone().multiply(p.m), p.color, p.glow > 0 ? 1 + p.glow * 1.3 : 1, 0.02); };
    put(r.B.root, J0); put(r.B.torso, J0.clone().multiply(Tm(0, r.hipY, 0)));
    put(r.B.head, J0.clone().multiply(Tm(0, r.hipY + r.tH + 0.01 * r.H, 0)).multiply(Rx(o.tilt || 0)));
    for (let i = 0; i < 2; i++) put(r.B.legs[i], J0.clone().multiply(Tm((i ? 1 : -1) * 0.055 * r.H * r.W, r.hipY, 0)).multiply(Rx(-1.42)));
    for (let i = 0; i < r.nArms; i++) { const side = i % 2 ? 1 : -1, row = i >> 1; put(r.B.arms[i], J0.clone().multiply(Tm(side * (r.bodyR * 1.15 + 0.03 * r.H * r.W), r.hipY + r.tH * (0.93 - row * 0.28), 0)).multiply(Rx(o.arm != null ? o.arm : -0.8))); }
    return r;
  };

  // ---- alien de pie (estatua / guardia de honor) ----
  N.stand = function (batch, spec, rng, x, y, z, yaw, o) {
    o = o || {}; const sc = o.scale || 1;
    const r = G.buildHumanoid(spec, rng, { parts: true, role: o.role });
    _e.set(0, yaw || 0, 0, 'YXZ'); _q.setFromEuler(_e); _b.compose(_p.set(x, y, z), _q, _s.set(sc, sc, sc));
    const put = (list, joint) => { if (!list) return; const m = _b.clone().multiply(joint); for (const p of list) batch.add(p.glow > 0 ? 'glow' : 'deco', p.geo, m.clone().multiply(p.m), p.color, p.glow > 0 ? 1 + p.glow * 1.3 : 1, 0.02); };
    put(r.B.root, Tm(0, 0, 0)); put(r.B.torso, Tm(0, r.hipY, 0)); put(r.B.head, Tm(0, r.hipY + r.tH + 0.01 * r.H, 0));
    for (let i = 0; i < 2; i++) put(r.B.legs[i], Tm((i ? 1 : -1) * 0.055 * r.H * r.W, r.hipY, 0));
    for (let i = 0; i < r.nArms; i++) { const side = i % 2 ? 1 : -1, row = i >> 1; put(r.B.arms[i], Tm(side * (r.bodyR * 1.15 + 0.03 * r.H * r.W), r.hipY + r.tH * (0.93 - row * 0.28), 0).multiply(Rx(i === 1 ? (o.rifle ? -1.05 : -0.2) : (o.rifle && i === 0 ? -0.9 : 0)))); }
    return r;
  };

  // ---- trazadores de disparo ----
  N.tracers = [];
  N.tracer = function (w, a, b, col) {
    const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    const m = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: col || new THREE.Color(4, 0.9, 0.5), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
    w.scene.add(m); N.tracers.push({ m, life: 0.12, scene: w.scene });
  };
  N.updateTracers = function (dt) { for (let i = N.tracers.length - 1; i >= 0; i--) { const t = N.tracers[i]; t.life -= dt; t.m.material.opacity = Math.max(0, t.life / 0.12); if (t.life <= 0) { t.scene.remove(t.m); t.m.geometry.dispose(); t.m.material.dispose(); N.tracers.splice(i, 1); } } };

  const LINES = {
    soldado: ['El Consejo vigila. Circule, ciudadano.', 'Prohibido desenfundar armas a bordo.', '¿Papeles? Ah, usted es el viajero de la NINPHADORAH. Siga sus asuntos.', 'La justicia del Emperador es lenta, pero no falla.', 'Mi turno acaba en nueve horas. Siempre.', 'Aquí los criminales no duran mucho sin juicio.'],
    oficial: ['Mantenga el orden y obtendrá hospitalidad.', 'La Sala del Tribunal está al fondo de la Gran Avenida.', 'Los fugitivos no atracan en esta nave. Los atrapamos.', 'El Emperador escucha a todos. Y recuerda a todos.'],
    civ: ['Dicen que hoy hay juicio doble. No me lo pierdo.', '¿Has probado el estofado de nebulosa del comedor? Pica.', 'El Emperador tiene cuatro brazos y ninguna paciencia.', 'Llevo tres ciclos viviendo aquí. Es seguro… si no robas.', 'Cuidado con los guardias: no tienen sentido del humor.'],
    preso: ['No hice nada… bueno, casi nada.', 'Aquí no entra ni la luz. Ni la justicia.', '¿Tienes algo de comer? Los guardias olvidan la cena.', 'El Emperador condenó a mi hermano a la Luna Gris. No volvió.'],
    mercader: ['¡Cristales de Kharak, recién importados! Precio de amigo.', '¿Un regalo para algún aldeano? Tengo de sobra.', 'Todo legal. Más o menos. Bueno, casi todo.'],
    cocinero: ['El estofado de hoy lleva tres especias prohibidas.', 'Come, come. Los jueces juzgan mejor con el estómago lleno.'],
    medico: ['Respira hondo. Ya está: como nuevo.', 'No te acerques a la cámara de criostasis. Está… ocupada.']
  };
  N.LINES = LINES;

  class CN {
    constructor(w, o) {
      this.w = w; this.o = o; this.kind = o.kind || 'civ'; this.name = o.name || N.makeName(); this.isCN = true;
      const rng = mulberry32(o.seed != null ? o.seed : ((Math.random() * 1e9) | 0)); this.rng = rng;
      const spec = o.spec || (o.role === 'soldado' || o.role === 'oficial' ? N.soldierSpec(rng, o) : N.alienSpec(rng, o));
      const built = G.buildHumanoid(spec, rng, { role: o.role }); this.mesh = built.group; this.B = built; this.mesh.scale.setScalar(o.scale || 1); this.H = built.H * (o.scale || 1);
      this.pos = new THREE.Vector3(o.x, o.y || 0, o.z); this.yaw = o.yaw || 0; this.phase = rng() * 6; this.moving = 0; this.hp = o.hp || (this.armed ? 60 : 40); this.dead = 0; this.scared = 0;
      this.armed = o.role === 'soldado' || o.role === 'oficial'; if (this.armed && !o.hp) this.hp = o.role === 'oficial' ? 90 : 65;
      this.route = o.route || null; this.ri = 0; this.wait = rng() * 2; this.state = o.state || (this.route ? 'patrol' : 'idle'); this.hostile = false; this.alerted = 0; this.fireCd = 0.6 + rng(); this.aim = 0; this.speed = o.speed || 1.35; this.lines = o.lines || LINES[this.kind] || LINES.civ; this.li = (rng() * 9) | 0;
      this.inRoom = null; this.radius = 0.55; this.talking = false; this.escort = false; this.target = null; this.stun = 0; this.idleLook = rng() * 6; this.seatY = null;
      (w.npcGroup || w.group || w.scene).add(this.mesh); this.mesh.position.copy(this.pos); this.mesh.rotation.y = this.yaw;
      if (o.pose) this.applyPose(o.pose);
    }
    applyPose(p) { this.pose = p; }
    dispose() { if (this.mesh.parent) this.mesh.parent.remove(this.mesh); disposeObj(this.mesh); }
    say(txt) { UI.subtitle(this.name + ': ' + txt, 3200); A.talkBlip(this.armed ? 0.8 : 1.2); }
    talk() { const l = this.lines; this.say(l[this.li++ % l.length]); }
    face(x, z, k, dt) { const ty = Math.atan2(x - this.pos.x, z - this.pos.z); this.yaw += wrapAngle(ty - this.yaw) * Math.min(1, dt * (k || 6)); }
    update(dt, t, pp, dPl) {
      const w = this.w; if (this.dead > 0) { this.dead += dt; this.mesh.rotation.x = Math.min(1.5, this.dead * 3); if (this.dead > 14 && this.dead < 15) this.mesh.visible = false; return; }
      this.stun = Math.max(0, this.stun - dt); this.fireCd -= dt;
      if (this.atkT > 0) {   // estocada con la lanza: el daño llega a mitad del golpe si sigues al alcance
        this.atkT -= dt; if (this.stun > 0) this.atkT = 0;
        if (!this.atkHit && this.atkT < 0.3) { this.atkHit = true; const P = G.player, pq = pp; if (pq && Math.hypot(pq.x - this.pos.x, pq.z - this.pos.z) < (this.o.reach || 2.5) + 0.9 && P.where === 'outside' && P.health > 0 && !G.busy) { P.hurt(this.o.dmg || 8, this.pos); A.play('hit'); } }
      } this.alerted = Math.max(0, this.alerted - dt);
      const dist = dPl == null ? 999 : dPl; if (this.hostile && !this.squad && w.kind !== 'council' && dist > 170) this.hostile = false;
      const hostileNow = this.hostile && this.armed && pp;
      let tx = null, tz = null, spd = this.speed, face = null;
      if (this.stun > 0 || this.talking) { spd = 0; }
      else if (this.mode === 'escortWalk' && this.mtarget) { tx = this.mtarget.x; tz = this.mtarget.z; spd = this.mspeed || 2.4; }
      else if (hostileNow && pp) {
        const hop = w.nextHop ? w.nextHop(this.pos, pp) : pp; const direct = !w.nextHop || hop === pp;
        // lanceros: solo hacen daño de cerca, así que corren hacia ti y atacan a corta distancia
        const reach = this.o.reach || 2.5;
        if (dist > reach - 0.7 || !direct) { tx = hop.x; tz = hop.z; spd = this.speed * 2.4; }
        face = pp; this.aim = Math.min(1, this.aim + dt * 4);
        if (this.atkT > 0) { spd = 0; }
        else if (dist < reach && direct && this.fireCd <= 0 && !(UI.dialogOpen) && Math.abs(pp.y - this.pos.y) < 2.4) { this.atkT = 0.6; this.atkHit = false; this.fireCd = 1.2 + this.rng() * 0.7; A.noiseBurst(0.08, 0.1, 'bandpass', 1800, 400); }
      } else {
        this.aim = Math.max(0, this.aim - dt * 3);
        if (this.state === 'patrol' && this.route && this.route.length) {
          const wp = this.route[this.ri % this.route.length];
          const dx = wp[0] - this.pos.x, dz = wp[1] - this.pos.z;
          if (Math.hypot(dx, dz) < 1.0) { this.wait -= dt; spd = 0; if (this.wait <= 0) { this.ri++; this.wait = (wp[2] != null ? wp[2] : 1) * (0.6 + this.rng() * 0.8); } } else { tx = wp[0]; tz = wp[1]; }
        } else if (this.state === 'wander' && this.o.area) { this.wait -= dt; if (!this.wtgt || this.wait <= 0) { const a = this.o.area; this.wtgt = { x: a[0] + this.rng() * (a[2] - a[0]), z: a[1] + this.rng() * (a[3] - a[1]) }; this.wait = 3 + this.rng() * 6; } if (Math.hypot(this.wtgt.x - this.pos.x, this.wtgt.z - this.pos.z) > 1) { tx = this.wtgt.x; tz = this.wtgt.z; } }
        else { spd = 0; this.idleLook -= dt; if (this.idleLook < 0) { this.idleLook = 3 + this.rng() * 5; this.o.yaw0 = (this.o.yaw0 != null ? this.o.yaw0 : this.yaw) ; } }
        if (pp && dist < 7 && !this.talking && this.state !== 'patrol') face = pp;
      }
      let dx = 0, dz = 0, d = 0; if (tx != null) { dx = tx - this.pos.x; dz = tz - this.pos.z; d = Math.hypot(dx, dz); }
      this.moving += ((d > 0.9 && spd > 0 ? 1 : 0) - this.moving) * Math.min(1, dt * 6);
      if (d > 0.9 && spd > 0) {
        this.pos.x += dx / d * spd * dt; this.pos.z += dz / d * spd * dt; const c = w.collide(this.pos.x, this.pos.z, 0.5); this.pos.x = c.x; this.pos.z = c.z;
        if (!face) { const ty = Math.atan2(dx, dz); this.yaw += wrapAngle(ty - this.yaw) * Math.min(1, dt * 7); }
      }
      if (face) this.face(face.x, face.z, 9, dt);
      const gh = w.heightAt(this.pos.x, this.pos.z); this.pos.y += (gh - this.pos.y) * Math.min(1, dt * 10);
      const room = w.roomAt ? w.roomAt(this.pos.x, this.pos.z) : null; this.inRoom = room;
      const vis = (room ? room.visible : true) && dist < 230 && !this.hidden; this.mesh.visible = vis; if (!vis) return;
      this.mesh.position.copy(this.pos); this.mesh.rotation.y = this.yaw;
      if (this.atkT > 0) { const k = Math.sin(clamp(1 - this.atkT / 0.6, 0, 1) * Math.PI) * 0.7; this.mesh.position.x += Math.sin(this.yaw) * k; this.mesh.position.z += Math.cos(this.yaw) * k; }   // el cuerpo se lanza hacia delante
      this.animate(dt, t, pp, dist);
    }
    animate(dt, t, pp, dist) {
      const R = this.B.R, F0 = this.B.flags, mv = this.moving, ph = this.phase + t * (4.4 + mv * 3.2), sw = Math.sin(ph) * 0.7 * mv;
      let headYaw = null; if (pp && dist < 10 && !this.hostile) headYaw = clamp(wrapAngle(Math.atan2(pp.x - this.pos.x, pp.z - this.pos.z) - this.yaw), -1.0, 1.0); else if (this.hostile && pp) headYaw = clamp(wrapAngle(Math.atan2(pp.x - this.pos.x, pp.z - this.pos.z) - this.yaw), -1.0, 1.0);
      G.animHum(R, F0, { ph, mv, phase: this.phase, talking: this.talking, scared: this.scared > 0 ? 1 : 0, aim: this.armed ? this.aim : 0, cheer: this.cheer, headYaw, headPitch: headYaw != null ? 0.04 : 0 }, dt, t);
      if (this.armed && this.aim >= 0.05 && R.arms[1]) {   // lanza nivelada al frente (carga); en la estocada el brazo se estira
        const th = this.atkT > 0 ? Math.sin(clamp(1 - this.atkT / 0.6, 0, 1) * Math.PI) : 0, k = Math.min(1, this.aim);
        R.arms[1].rotation.set(-0.5 * k + th * 0.45, 0, 0); if (R.fore && R.fore[1]) R.fore[1].rotation.set(0.45 * k, 0, 0); if (R.arms[0]) R.arms[0].rotation.set(-0.9 * k - th * 0.3, 0, 0.1 * k);
      }
      if (this.armed && this.aim < 0.05 && R.arms[1]) { R.arms[1].rotation.x = -0.35 - sw * 0.2; if (R.fore) R.fore[1].rotation.x = -0.5; }   // arma baja y sujeta
    }
    shoot(pp) {
      const w = this.w, P = G.player; const eye = new THREE.Vector3(pp.x, pp.y + 1.2, pp.z), from = new THREE.Vector3(this.pos.x + Math.sin(this.yaw) * 0.8, this.pos.y + this.H * 0.68, this.pos.z + Math.cos(this.yaw) * 0.8);
      const hit = Math.random() < (this.o.acc != null ? this.o.acc : 0.4) * (P.sprinting ? 0.6 : 1);
      const to = eye.clone(); if (!hit) { to.x += (Math.random() - 0.5) * 3.2; to.y += (Math.random() - 0.5) * 1.6; to.z += (Math.random() - 0.5) * 3.2; }
      N.tracer(w, from, to); A.noiseBurst(0.1, Math.max(0.03, 0.22 - dist2(this.pos, pp) * 0.003), 'bandpass', 2400, 500); A.tone(520, 0.1, 'sawtooth', 0.05, null, 0, 160);
      if (hit && P.where === 'outside' && P.health > 0 && !G.busy) P.hurt(this.o.dmg || 6, this.pos);
    }
    hurt(d, from, by) {
      if (this.dead) return; this.hp -= d; this.alerted = 12; A.talkBlip(1.6);
      if (G.law) G.law.onCouncilHurt(this, by);
      if (this.hp <= 0) { this.dead = 0.01; this.hostile = false; if (G.law) G.law.onCouncilKill(this); }
    }
  }
  const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  N.CN = CN;
  return N;
})();
