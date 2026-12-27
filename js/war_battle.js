/* ============================================================
   NINPHADORAH — war_battle.js
   LAS BATALLAS. En los planetas en guerra, entre la base del Consejo y
   el campamento del Clan de una aldea, se libra una batalla a cielo
   abierto: dos ejércitos que avanzan, chocan y se relevan con refuerzos;
   cazas y raiders que se persiguen y bombardean; una fragata del Consejo
   y un drakkar del Clan que machacan el campo con obuses; transportes
   que descargan tropas; estandartes, cuernos de guerra, explosiones.
   Se gana por bajas (tickets) o tomando la puerta enemiga. El jugador
   (alistado en un bando) combate, cobra por cada enemigo y puede decidir
   el resultado. Las unidades viven en life.fighters / life.warShips,
   así que el arma, el láser de la nave y las bombas ya las alcanzan.
   ============================================================ */
'use strict';

G.warBattle = (function () {
  const BT = {}, W = G.war, CN = G.cnpc, CE = G.council, CL = G.clanShip, K = G.clan, V = THREE.Vector3;
  const F = G.fly, Pl = G.player;
  const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const listener = () => Pl.where === 'outside' ? Pl.worldPos : F.pos;
  const SIDEC = { council: 0x5aa8ff, clan: 0xff7a3a };

  // ---------- ejércitos ----------
  const STATS = {
    council: {
      lancero: { role: 'soldado', hp: 90, spd: 3.7, dmg: 9, reach: 2.7, cd: 1.5, acc: 0.42, name: 'Lancero', w: 0.58 },
      jabalinero: { role: 'soldado', hp: 70, spd: 3.5, dmg: 15, range: 30, ranged: true, cd: 3.0, acc: 0.55, name: 'Jabalinero', w: 0.32 },
      coloso: { role: 'oficial', hp: 460, spd: 3.1, dmg: 30, reach: 3.6, cd: 1.4, acc: 0.6, scale: 1.75, name: 'Coloso acorazado', w: 0, tix: 5 },
      centurion: { role: 'oficial', hp: 190, spd: 3.5, dmg: 14, reach: 2.9, cd: 1.2, acc: 0.55, scale: 1.12, name: 'Centurión', w: 0.1, banner: true, tix: 3 },
      // batalla final: el jefe y su guardia (w: 0 → nunca salen del reparto normal)
      guardia: { role: 'oficial', hp: 230, spd: 3.9, dmg: 17, reach: 2.9, cd: 1.2, acc: 0.6, scale: 1.18, name: 'Guardia imperial', w: 0, guard: true, tix: 2 },
      titan: { role: 'oficial', hp: 2400, spd: 2.8, dmg: 70, reach: 5.6, cd: 1.5, acc: 0.7, scale: 3.4, name: 'Titán del Consejo', w: 0, tix: 20 },
      jefe: { role: 'oficial', hp: 1500, spd: 3.3, dmg: 44, reach: 4.2, cd: 1.1, acc: 0.72, scale: 2.2, name: W.BOSS.council, w: 0, banner: true, boss: true, tix: 40 }
    },
    clan: {
      guerrero: { role: 'clanguerrero', hp: 105, spd: 4.0, dmg: 12, reach: 2.4, cd: 1.5, acc: 0.42, name: 'Guerrero', w: 0.42 },
      lanzahachas: { role: 'clanguerrero', hp: 80, spd: 3.8, dmg: 17, range: 28, ranged: true, cd: 3.2, acc: 0.5, name: 'Lanzahachas', w: 0.25 },
      coloso: { role: 'clanguerrero', hp: 520, spd: 3.3, dmg: 34, reach: 3.6, cd: 1.4, acc: 0.6, scale: 1.95, name: 'Ogro de guerra', w: 0, rage: true, tix: 5 },
      berserker: { role: 'clanguerrero', hp: 90, spd: 5.0, dmg: 16, reach: 2.4, cd: 1.15, acc: 0.38, scale: 1.1, name: 'Berserker', w: 0.28, rage: true },
      capitan: { role: 'clancapitan', hp: 210, spd: 3.9, dmg: 17, reach: 2.7, cd: 1.2, acc: 0.55, scale: 1.1, name: 'Capitán', w: 0.05, banner: true, tix: 3 },
      huscarl: { role: 'clanguerrero', hp: 250, spd: 4.1, dmg: 20, reach: 2.6, cd: 1.1, acc: 0.55, scale: 1.18, name: 'Huscarl', w: 0, guard: true, rage: true, tix: 2 },
      titan: { role: 'clanguerrero', hp: 2600, spd: 3.0, dmg: 76, reach: 5.8, cd: 1.5, acc: 0.7, scale: 3.6, name: 'Titán de guerra', w: 0, rage: true, tix: 20 },
      jefe: { role: 'clancapitan', hp: 1700, spd: 3.7, dmg: 48, reach: 4.2, cd: 1.0, acc: 0.72, scale: 2.3, name: W.BOSS.clan, w: 0, banner: true, boss: true, rage: true, tix: 40 }
    }
  };
  const CRIES = {
    council: ['¡Por el Emperador!', '¡Mantened la formación!', '¡Escudos arriba, lanzas al frente!', '¡Que no pase ni uno!', '¡Por la justicia del Consejo!', '¡A ellos, soldados!'],
    clan: ['¡POR SERTITNIEV!', '¡Hachas arriba, hermanos!', '¡Que caiga el Consejo!', '¡Sangre y hierro!', '¡Hoy cenamos en su nave!', '¡AAAARRGH!']
  };
  const CAP = 34, TIX = { council: 155, clan: 145 };
  const hm = side => (W.S.side && side !== W.S.side) ? 1.25 : 1;   // dificultad: el bando enemigo del jugador es un 25 % más duro (vida, tickets) y un 20 % más dañino
  const cmod = (side, consume) => W.chiefMods ? W.chiefMods(side, consume) : { tix: 1, hp: 1 };   // bonus del Jefe del Clan (estrategia, naves, moral)
  const MIN_T = 300;   // ninguna batalla se decide antes de los 5 minutos
  const hashStr = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

  // ---------- texturas y efectos propios ----------
  let TX = null;
  const tx = () => TX || (TX = {
    fire: radialTex(96, [[0, 'rgba(255,255,230,1)'], [0.25, 'rgba(255,190,90,0.85)'], [0.6, 'rgba(255,90,20,0.45)'], [1, 'rgba(120,30,0,0)']]),
    smoke: radialTex(96, [[0, 'rgba(70,62,56,0.85)'], [0.6, 'rgba(46,42,40,0.45)'], [1, 'rgba(30,30,30,0)']]),
    flash: radialTex(64, [[0, 'rgba(255,245,220,1)'], [0.3, 'rgba(255,200,120,0.7)'], [1, 'rgba(255,120,30,0)']]),
    blue: radialTex(64, [[0, 'rgba(210,245,255,1)'], [0.3, 'rgba(90,190,255,0.7)'], [1, 'rgba(30,100,255,0)']])
  });
  const fxs = [];
  function spr(scene, tex, pos, size, color, life, o) {
    if (fxs.length > 340 && !(o && o.force)) return null;
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: color || 0xffffff, transparent: true, depthWrite: false, blending: (o && o.normal) ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false }));
    m.position.copy(pos); m.scale.setScalar(size * 0.3); scene.add(m);
    fxs.push({ m, scene, t: 0, life, size, vel: (o && o.vel) || null, grow: (o && o.grow) || 1, a0: (o && o.a0) || 1, rise: (o && o.rise) || 0 }); return m;
  }
  function updateFx(dt) {
    for (let i = fxs.length - 1; i >= 0; i--) {
      const f = fxs[i]; f.t += dt; const k = f.t / f.life;
      if (k >= 1) { if (f.m.parent) f.m.parent.remove(f.m); f.m.material.dispose(); fxs.splice(i, 1); continue; }
      if (f.vel) { f.m.position.addScaledVector(f.vel, dt); f.vel.multiplyScalar(Math.exp(-dt * 1.4)); }
      if (f.rise) f.m.position.y += f.rise * dt;
      f.m.scale.setScalar(f.size * (0.3 + 0.7 * Math.min(1, k * 3)) * (1 + (f.grow - 1) * k)); f.m.material.opacity = f.a0 * (1 - k) * (1 - k * 0.3);
    }
  }
  const _a = new V(), _b = new V(), _c = new V();
  let sndN = 0;
  function snd(pos, kind, gain) {
    if (sndN > 7) return; const d = d3(pos, listener()), g = (gain || 1) / (1 + d / 45); if (g < 0.02) return; sndN++;
    if (kind === 'boom') { A.noiseBurst(0.8, 0.5 * g, 'lowpass', 720, 60); A.tone(70, 0.55, 'sine', 0.3 * g, null, 0, 34); }
    else if (kind === 'clang') { A.noiseBurst(0.07, 0.22 * g, 'bandpass', 2800 + Math.random() * 1800, 700); A.tone(1500 + Math.random() * 900, 0.05, 'square', 0.03 * g); }
    else if (kind === 'thud') A.noiseBurst(0.1, 0.28 * g, 'lowpass', 420, 100);
    else if (kind === 'zap') { A.noiseBurst(0.08, 0.12 * g, 'bandpass', 2600, 500); A.tone(620, 0.09, 'sawtooth', 0.07 * g, null, 0, 140); }
    else if (kind === 'whoosh') A.noiseBurst(0.22, 0.12 * g, 'bandpass', 900, 300);
  }
  function boom(w, pos, sc, ground) {
    const T = tx(), s = w.scene;
    spr(s, T.fire, pos, sc * 2.6, 0xffffff, 0.7, {}); spr(s, T.flash, pos, sc * 3.4, 0xffffff, 0.25, {});
    for (let i = 0; i < (ground ? 7 : 4); i++) { const a = Math.random() * 6.283, sp = sc * (0.25 + Math.random() * 0.5); spr(s, T.smoke, _a.copy(pos).add(_b.set((Math.random() - 0.5) * sc * 0.6, ground ? 1 : 0, (Math.random() - 0.5) * sc * 0.6)), sc * (0.9 + Math.random() * 0.9), 0xffffff, 2.4 + Math.random() * 1.6, { normal: true, vel: new V(Math.cos(a) * sp * 0.5, ground ? sc * (0.12 + Math.random() * 0.25) : (Math.random() - 0.5) * sp * 0.4, Math.sin(a) * sp * 0.5), grow: 2.4, a0: 0.8, rise: ground ? sc * 0.16 : 0 }); }
    for (let i = 0; i < (ground ? 7 : 4); i++) { const a = Math.random() * 6.283, el = Math.random() * 1.2, sp = sc * (1.0 + Math.random() * 1.8); spr(s, T.fire, pos, sc * 0.26, new THREE.Color(1, 0.7 + Math.random() * 0.3, 0.3), 0.45 + Math.random() * 0.5, { vel: new V(Math.cos(a) * Math.cos(el) * sp, Math.sin(el) * sp + (ground ? sc : 0), Math.sin(a) * Math.cos(el) * sp), grow: 0.6 }); }
    const life = w.life; if (life && life.sparks) life.sparks.burst(pos, 0xffaa44, ground ? 26 : 14);
    const d = d3(pos, listener()); if (d < 220) F.shake = Math.max(F.shake, Math.min(0.9, 0.2 * sc / 8) * (1 - d / 220));
    snd(pos, 'boom', Math.min(1.5, sc / 8));
  }
  let decalGeo = null; const decals = [];
  function scorch(w, p, R) {
    if (!decalGeo) { decalGeo = new THREE.CircleGeometry(1, 24); decalGeo.rotateX(-Math.PI / 2); }
    const m = new THREE.Mesh(decalGeo, new THREE.MeshBasicMaterial({ color: 0x15100c, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const y0 = w.heightAt(p.x, p.z), hx = w.heightAt(p.x + 2, p.z) - w.heightAt(p.x - 2, p.z), hz = w.heightAt(p.x, p.z + 2) - w.heightAt(p.x, p.z - 2);
    m.position.set(p.x, y0 + 0.18, p.z); m.scale.setScalar(R); m.quaternion.setFromUnitVectors(_c.set(0, 1, 0), _b.set(-hx / 4, 1, -hz / 4).normalize()); w.scene.add(m); decals.push({ m, scene: w.scene, t: 0 });
    if (decals.length > 40) { const o = decals.shift(); if (o.m.parent) o.m.parent.remove(o.m); o.m.material.dispose(); }
  }
  const smokers = [];   // columnas de humo (restos ardiendo)
  function smoker(w, x, z, y, size, secs) { smokers.push({ w, scene: w.scene, x, y, z, size, t: 0, secs, acc: 0 }); }
  function updateSmokers(dt) {
    for (let i = smokers.length - 1; i >= 0; i--) { const e = smokers[i]; e.t += dt; e.acc += dt; if (e.t > e.secs || e.scene !== (G.world && G.world.scene)) { smokers.splice(i, 1); continue; } if (e.acc > 0.45) { e.acc = 0; const k = 1 - e.t / e.secs; spr(e.scene, tx().smoke, _a.set(e.x + (Math.random() - 0.5) * e.size * 0.5, e.y + 1.5, e.z + (Math.random() - 0.5) * e.size * 0.5), e.size * (0.8 + Math.random() * 0.4), 0xffffff, 4.5, { normal: true, a0: 0.5 * k + 0.1, grow: 2.4, rise: 3.4 }); if (Math.random() < 0.5) spr(e.scene, tx().fire, _a.set(e.x + (Math.random() - 0.5) * e.size * 0.4, e.y + 0.8, e.z + (Math.random() - 0.5) * e.size * 0.4), e.size * 0.5, 0xffffff, 0.6, { a0: 0.8 * k }); } }
  }

  // ---------- proyectiles de la infantería (hachas y jabalinas) ----------
  let AXE_G = null, JAV_G = null, AXE_M = null, JAV_M = [null, null];
  function missileMesh(side) {
    if (!AXE_G) { AXE_G = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 5), new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 })); const hd = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.07), new THREE.MeshStandardMaterial({ color: 0x9a9890, metalness: 0.8, roughness: 0.35 })); hd.position.set(0.2, 0.36, 0); AXE_G.add(h, hd); JAV_G = new THREE.CylinderGeometry(0.03, 0.03, 2.1, 5); JAV_G.rotateX(Math.PI / 2); JAV_M = [null, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 2.6, 3.4), toneMapped: false })]; }
    if (side === 'clan') { const g = AXE_G.clone(); g.scale.setScalar(1.15); return g; }
    return new THREE.Mesh(JAV_G, JAV_M[1]);
  }

  // ---------- combatiente ----------
  class Fighter extends CN.CN {
    constructor(B, side, cls, x, z, o) {
      o = o || {}; const S = STATS[side][cls], seed = (Math.random() * 1e9) | 0, rng = mulberry32(seed);
      const spec = side === 'council' ? CN.soldierSpec(rng, { cloth: cls === 'centurion' ? '#2c4ca8' : '#3f62b4' }) : (cls === 'capitan' ? K.captainSpec(rng, { cloth: '#9a2a1c' }) : K.warriorSpec(rng, { cloth: cls === 'berserker' ? '#8a3a20' : '#7a4a2a' }));
      const name = S.boss ? S.name : S.name + ' ' + (side === 'council' ? CN.makeName(rng) : K.makeName(rng));
      super(B.w, { kind: 'soldado', role: S.role, spec, x, y: B.w.heightAt(x, z), z, yaw: o.yaw || 0, seed, name, speed: S.spd, scale: S.scale || 1, hp: S.hp, lines: ['…'] });
      this.battle = B; this.side = side; this.cls = cls; this.S = S; this.armed = true; this.hp = this.hpMax = S.hp * hm(side) * cmod(side).hp; this.dm = hm(side) > 1 ? 1.2 : 1; this.isFighter = true; this.target = null; this.thinkT = Math.random() * 0.4;
      this.mode = o.mode || 'charge'; this.tlife = o.tlife || 0; this.spdMul = 0.9 + Math.random() * 0.25; this.lane = (Math.random() - 0.5) * 16; this.fireCd = Math.random() * S.cd; this.rage = 0; this.flagPhase = Math.random() * 6; this.untalkable = true;
      B.life.fighters.push(this); B.units.push(this); if (S.banner) this.addBanner();
      if (S.boss) { const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.07, 6, 40), new THREE.MeshBasicMaterial({ color: side === 'council' ? new THREE.Color(0.5, 1.6, 2.6) : new THREE.Color(2.6, 0.9, 0.3), toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.12; this.mesh.add(ring); }
    }
    addBanner() {
      const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.6, 6), new THREE.MeshStandardMaterial({ color: this.side === 'clan' ? 0x3a2a1c : 0xc9b27a, roughness: 0.7, metalness: 0.3 }));
      pole.position.y = 1.8; g.add(pole); const flag = new THREE.Group(); flag.position.set(0, 3.05, 0);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), new THREE.MeshBasicMaterial({ color: this.side === 'clan' ? 0x8a1810 : 0x2a52b0, side: THREE.DoubleSide })); cloth.position.set(0.78, 0, 0); flag.add(cloth);
      if (this.side === 'clan') { const e = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), G.clanInt.emblemMat()); e.position.set(0.78, 0, 0.01); flag.add(e); const e2 = e.clone(); e2.position.z = -0.01; e2.rotation.y = Math.PI; flag.add(e2); }
      else { const e = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.14), new THREE.MeshBasicMaterial({ color: 0xe6c060, side: THREE.DoubleSide })); e.position.set(0.78, -0.3, 0.01); flag.add(e); const e3 = new THREE.Mesh(new THREE.CircleGeometry(0.28, 14), new THREE.MeshBasicMaterial({ color: 0xe6c060, side: THREE.DoubleSide })); e3.position.set(0.78, 0.08, 0.012); flag.add(e3); }
      g.add(flag); g.position.set(0.5, 0, 0.2); this.mesh.add(g); this.flag = flag;
    }
    dispose() {   // el estandarte usa el material compartido del emblema: no se debe liberar con el resto
      if (this.flag) { const g = this.flag.parent, shared = G.clanInt.emblemMat(); if (g) { g.traverse(o => { if (o.isMesh) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== shared) o.material.dispose(); } }); if (g.parent) g.parent.remove(g); } this.flag = null; }
      super.dispose();
    }
    // ---- golpes recibidos ----
    takeHit(d, by) {
      if (this.dead > 0) return; this.hp -= d; const life = this.battle.life;
      if (life.sparks && Math.random() < 0.5) life.sparks.burst(_a.set(this.pos.x, this.pos.y + this.H * 0.6, this.pos.z), this.side === 'clan' ? 0xff5a3a : 0x8ac8ff, 5);
      if (this.hp <= 0) this.die(by); else if (this.S.rage && !this.rage && this.hp < this.hpMax * 0.4) { this.rage = 1; this.spdMul *= 1.25; }
    }
    die(by) {
      if (this.dead > 0) return; this.dead = 0.01; this.hostile = false; this.battle.onDeath(this, by);
      const life = this.battle.life; if (life.sparks) life.sparks.burst(_a.set(this.pos.x, this.pos.y + 1, this.pos.z), 0xff5a3a, 12); snd(this.pos, 'thud', 0.8);
    }
    hurt(d, from, by) {   // el arma del jugador / su nave llegan por aquí
      if (this.dead > 0) return;
      if (by === 'player') { const S = W.S; if (S.side === this.side) { W.friendlyFire(); return; } if (!S.side) { W.grudge(this.side, 80); if (this.side === 'council') G.law.crime('hit', 5); } this.takeHit(d * 0.6, 'player'); }
      else this.takeHit(d, by);
    }
    // ---- cuerpo a cuerpo ----
    strike() {
      const t = this.target, S = this.S, B = this.battle; if (!t || t.dead > 0) return; const d = d2(this.pos, t.pos); if (d > S.reach + 1.0) return;
      const hit = Math.random() < S.acc * (this.rage ? 1.3 : 1);
      if (!hit) { B.clash(_a.set((this.pos.x + t.pos.x) / 2, this.pos.y + this.H * 0.65, (this.pos.z + t.pos.z) / 2)); return; }
      const dmg = S.dmg * this.dm * (0.8 + Math.random() * 0.5) * (S.ranged ? 0.6 : 1);
      if (t.isPlayer) { if (Pl.where === 'outside' && Pl.health > 0 && !G.busy) { Pl.hurt(dmg * 0.9, this.pos); A.play('hit'); } }
      else { t.takeHit(dmg, this); snd(this.pos, 'thud', 0.7); }
    }
    update(dt, t, pp, dPl) {
      const w = this.w, B = this.battle, S = this.S;
      if (this.dead > 0) { this.dead += dt; this.mesh.rotation.x = Math.min(1.5, this.dead * 3); if (this.dead > 14 && this.dead < 15) this.mesh.visible = false; return; }
      this.fireCd -= dt; this.stun = Math.max(0, this.stun - dt);
      if (this.tlife > 0) { this.tlife -= dt; if (this.tlife <= 0) { this.mode = 'vanish'; } }
      if (this.mode === 'vanish') { this.dead = 14.2; this.mesh.visible = false; const ui = B.units.indexOf(this); if (ui >= 0) B.units.splice(ui, 1); return; }
      if (this.atkT > 0) { this.atkT -= dt; if (this.stun > 0) this.atkT = 0; if (!this.atkHit && this.atkT < 0.3) { this.atkHit = true; if (this.atkKind === 'throw') B.throwAt(this, this.target); else this.strike(); } }
      this.thinkT -= dt; if (this.thinkT <= 0) { this.thinkT = 0.35 + Math.random() * 0.3; this.target = B.pickTarget(this); }
      let tgt = this.target; if (tgt && (tgt.dead > 0 || (tgt.isPlayer && (Pl.where !== 'outside' || Pl.health <= 0 || G.loc !== 'world')))) tgt = this.target = null;
      let tx = null, tz = null, spd = S.spd * this.spdMul, face = null; this.cheer = 0;
      if (this.stun > 0 || this.talking) spd = 0;
      else if (this.mode === 'hold') { spd = 0; face = B.mid; this.aim = Math.max(0, this.aim - dt * 3); }
      else if (this.mode === 'rout') { const r = B.rear[this.side]; tx = r.x + this.lane * 0.3; tz = r.z; spd = S.spd * 1.25; this.aim = 0; }
      else if (this.mode === 'cheer') { spd = 0; this.cheer = 1; this.aim = 0; }
      else if (S.guard && B.boss && B.boss[this.side] && B.boss[this.side].dead <= 0 && (!tgt || d2(tgt.pos, B.boss[this.side].pos) > 22)) {   // la guardia no se separa de su jefe
        const bs = B.boss[this.side], a = this.slot * 0.785 + t * 0.04; tx = bs.pos.x + Math.cos(a) * 4.8; tz = bs.pos.z + Math.sin(a) * 4.8; face = tgt ? tgt.pos : null; this.hostile = false;
        if (Math.hypot(tx - this.pos.x, tz - this.pos.z) < 1.2) spd = 0; else spd = S.spd * 1.4 * this.spdMul; this.aim = Math.min(1, this.aim + dt * 4);
      }
      else if (tgt) {
        const dx = tgt.pos.x - this.pos.x, dz = tgt.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1; face = tgt.pos; this.hostile = !!tgt.isPlayer;
        if (S.ranged) {
          if (d > S.range - 5) { tx = tgt.pos.x; tz = tgt.pos.z; } else if (d < 8) { tx = this.pos.x - dx / d * 6; tz = this.pos.z - dz / d * 6; spd *= 0.8; } else spd = 0;
          if (this.atkT <= 0 && this.fireCd <= 0 && d < S.range && d > 6) { this.atkT = 0.7; this.atkHit = false; this.atkKind = 'throw'; this.fireCd = S.cd * (0.85 + Math.random() * 0.5); }
          else if (d <= 6 && this.atkT <= 0 && this.fireCd <= 0) { this.atkT = 0.6; this.atkHit = false; this.atkKind = 'melee'; this.fireCd = S.cd * 0.7; }
        } else {
          if (d > S.reach - 0.3) { tx = tgt.pos.x; tz = tgt.pos.z; if (d < 5) spd *= 0.7; } else spd = 0;
          if (d < S.reach + 0.5 && this.atkT <= 0 && this.fireCd <= 0) { this.atkT = 0.6; this.atkHit = false; this.atkKind = 'melee'; this.fireCd = S.cd * (0.85 + Math.random() * 0.5); A.noiseBurst(0.06, 0.04 / (1 + dPl / 30), 'bandpass', 1800, 400); }
        }
        this.aim = Math.min(1, this.aim + dt * 4);
      } else {
        this.hostile = false; const g = B.gate[W.enemyOf(this.side)], u = B.axis[this.side]; tx = g.x - u.z * this.lane; tz = g.z + u.x * this.lane; this.aim = Math.max(0, this.aim - dt * 3);
        if (d2(this.pos, g) < 10) spd = 0;
      }
      if (this.atkT > 0 && this.atkKind === 'melee') spd = Math.min(spd, 0.5);
      let dx = 0, dz = 0, dd = 0; if (tx != null) { dx = tx - this.pos.x; dz = tz - this.pos.z; dd = Math.hypot(dx, dz); }
      this.moving += ((dd > 0.9 && spd > 0 ? 1 : 0) - this.moving) * Math.min(1, dt * 6);
      // separación con los compañeros
      let sx = 0, sz = 0; const us = B.units; for (let i = 0; i < us.length; i++) { const o = us[i]; if (o === this || o.dead > 0) continue; const ex = this.pos.x - o.pos.x, ez = this.pos.z - o.pos.z, e2 = ex * ex + ez * ez; if (e2 < 1.5 && e2 > 1e-4) { const e = Math.sqrt(e2); sx += ex / e * (1.2 - e) ; sz += ez / e * (1.2 - e); } }
      if ((dd > 0.9 && spd > 0) || sx || sz) {
        const step = dd > 0.9 && spd > 0 ? spd * dt : 0; if (step) { this.pos.x += dx / dd * step; this.pos.z += dz / dd * step; } this.pos.x += sx * dt * 2.2; this.pos.z += sz * dt * 2.2;
        const c = w.collide(this.pos.x, this.pos.z, 0.5); this.pos.x = c.x; this.pos.z = c.z;
        if (!face && step) this.yaw += wrapAngle(Math.atan2(dx, dz) - this.yaw) * Math.min(1, dt * 7);
      }
      if (face) this.face(face.x, face.z, 9, dt);
      const gh = w.heightAt(this.pos.x, this.pos.z); this.pos.y += (gh - this.pos.y) * Math.min(1, dt * 10);
      const vis = dPl < 260; this.mesh.visible = vis; if (!vis) return;
      this.mesh.position.copy(this.pos); this.mesh.rotation.y = this.yaw;
      if (this.atkT > 0 && this.atkKind === 'melee') { const k = Math.sin(clamp(1 - this.atkT / 0.6, 0, 1) * Math.PI) * 0.7; this.mesh.position.x += Math.sin(this.yaw) * k; this.mesh.position.z += Math.cos(this.yaw) * k; }
      if (this.flag) this.flag.rotation.y = Math.sin(t * 3.2 + this.flagPhase) * 0.35;
      this.animate(dt, t, pp, dPl);
    }
  }

  // ---------- naves de la batalla ----------
  function freeModel(m) { m.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isSprite && o.material) o.material.dispose(); }); if (m.parent) m.parent.remove(m); }
  const BOLT_G = (() => { const g = new THREE.CylinderGeometry(0.09, 0.09, 1, 5); g.rotateX(Math.PI / 2); return g; })();
  const BOLT_M = { council: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 2.6, 3.4), toneMapped: false }), clan: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.5, 0.45), toneMapped: false }) };
  const SHELL_G = new THREE.SphereGeometry(1, 10, 8);
  // ---------- vehículos nuevos: tanque (Aegis / mamut de guerra) y bombardero ----------
  const VNAME = { tank: { council: 'Tanque Aegis', clan: 'Mamut de guerra' }, bomber: { council: 'Bombardero Halcón', clan: 'Quebrantacielos' } };
  function buildTank(side) {
    const g = new THREE.Group(), cn = side === 'council', M = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    const hull = M(cn ? 0x3a5ca8 : 0x7a2a1c, 0.5, 0.55), dark = M(0x1c1f26, 0.6, 0.7), trim = M(cn ? 0xe6c060 : 0x9a9890, 0.4, 0.8);
    const glow = new THREE.MeshBasicMaterial({ color: cn ? new THREE.Color(0.5, 1.8, 3) : new THREE.Color(3, 1.1, 0.3), toneMapped: false });
    const box = (w, h, d, m, x, y, z, p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; (p || g).add(o); return o; };
    box(6.2, 1.6, 10, hull, 0, 1.6, 0); box(5.2, 0.5, 3.2, hull, 0, 1.1, -5.4).rotation.x = 0.5;
    for (const s of [-1, 1]) { box(1.4, 1.7, 10.8, dark, s * 3.4, 0.9, 0); box(0.14, 0.3, 8, glow, s * 3.12, 1.9, 0); for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.5, 10), trim); w.rotation.z = Math.PI / 2; w.position.set(s * 3.4, 0.7, -3.6 + k * 2.4); g.add(w); } }
    const tur = new THREE.Group(); tur.position.y = 2.9; g.add(tur); box(3.6, 1.3, 4.2, hull, 0, 0.1, 0.4, tur); box(2.2, 0.5, 2.2, trim, 0, 0.9, 0.6, tur);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 7.4, 8), dark); bar.rotation.x = Math.PI / 2; bar.position.set(0, 0.15, -4.4); tur.add(bar); const mz = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.9, 8), trim); mz.rotation.x = Math.PI / 2; mz.position.set(0, 0.15, -7.9); tur.add(mz);
    if (cn) { box(0.3, 0.3, 3.4, glow, 0, 0.8, -1.2, tur); const an = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 5), dark); an.position.set(1.4, 2, 1.4); tur.add(an); }
    else { for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.5, 4.4, 7), trim); t.rotation.x = -Math.PI / 2 - 0.2; t.position.set(s * 2.1, 1.7, -6.4); g.add(t); } for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.2, 5), dark); sp.position.set(-2.2 + k * 1.1, 2.7, 3.8); g.add(sp); } box(2.6, 0.2, 0.2, glow, 0, 1.5, -5.2); }
    g.userData.tur = tur; g.scale.setScalar(0.95); return g;
  }
  function buildBomber(side) {
    const g = new THREE.Group(), cn = side === 'council', m = cn ? CE.buildFighter(1.0, 'fighter') : CL.buildRaider(1.45, 'raider'); g.add(m);
    const dark = new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: 0.5, metalness: 0.7 });
    for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 3, 8), dark); b.rotation.x = Math.PI / 2; b.position.set(((k % 3) - 1) * 2.8, -2.6, -2 + (k >> 2) * 4.4 + ((k >> 1) % 2) * 2); g.add(b); }
    return g;
  }
  class WarShip {
    constructor(B, side, kind, x, y, z) {
      this.B = B; this.side = side; this.kind = kind; this.isShip = true; this.t = 0; this.cd = rnd(0.5, 2); this.retarget = Math.random(); this.tgt = null; this.phase = 'run'; this.phaseT = 0; this.gone = false; this.dying = null; this.hd = new V(0, 0, -1); this._dd = new V(); this.roll = 0;
      const cap = kind === 'capital', lan = kind === 'lander', tank = kind === 'tank', bmb = kind === 'bomber';
      if (tank) this.m = buildTank(side); else if (bmb) this.m = buildBomber(side);
      else if (side === 'council') { this.m = cap ? CE.buildFighter(0.38, 'frigate') : CE.buildFighter(lan ? 0.85 : 0.5, 'fighter'); }
      else { this.m = cap ? CL.buildRaider(0.95, 'barge') : CL.buildRaider(lan ? 1.25 : 0.7, 'raider'); }
      this.pos = this.m.position; this.pos.set(x, y, z); B.w.scene.add(this.m);
      this.rad = cap ? 40 : lan ? 15 : tank ? 6 : bmb ? 16 : 9; this.hp = this.hpMax = hm(side) * (cap ? (side === 'council' ? 700 : 640) : lan ? 160 : tank ? (side === 'council' ? 560 : 640) : bmb ? 260 : 95); this.spd = cap ? 0 : lan ? 55 : tank ? 6.5 : bmb ? 48 : rnd(58, 74); this.turn = lan ? 1.4 : tank ? 1.3 : bmb ? 1.1 : 2.2;
      B.life.warShips.push(this); B.ships.push(this);
    }
    face(h) { this.m.rotation.set(Math.asin(clamp(h.y, -1, 1)), Math.atan2(-h.x, -h.z), this.roll, 'YXZ'); }
    // ---- daño ----
    hurt(d, from) {   // jugador (su arma / nave / bombas)
      if (this.gone || this.dying) return; const S = W.S;
      if (S.side === this.side) { W.friendlyFire(); return; } if (!S.side) { W.grudge(this.side, 80); if (this.side === 'council') G.law.crime('hit', 8); }
      this.hit(d * (this.kind === 'capital' ? 0.55 : 1), 'player');
    }
    hit(d, by) {
      if (this.gone || this.dying) return; this.hp -= d; const B = this.B; spr(B.w.scene, tx().flash, this.pos, this.rad * 0.7, 0xffffff, 0.16, {}); if (B.w.life.sparks) B.w.life.sparks.burst(this.pos, 0xffaa44, 6);
      if (this.hp <= 0) this.die(by);
    }
    die(by) {
      const B = this.B, cap = this.kind === 'capital', tank = this.kind === 'tank', bmb = this.kind === 'bomber'; this.dying = { t: 0, v: tank ? new V() : this.hd.clone().multiplyScalar(cap ? 8 : this.spd * 0.7), spin: rnd(-1.5, 1.5), acc: 0, tank }; B.tickets[this.side] -= cap ? 25 : tank ? 8 : bmb ? 6 : this.kind === 'lander' ? 6 : 4;
      boom(B.w, this.pos, this.rad * 0.9 + (tank ? 4 : 0), tank);
      if (tank) { scorch(B.w, this.pos, 9); B.splash(this.pos, 9, 90, null, true); smoker(B.w, this.pos.x, this.pos.z, this.pos.y, 6, 40); }
      if (by === 'player') { const pay = cap ? 220 : tank ? 70 : bmb ? 50 : 30; if (G.cart) G.cart.coins += pay; W.addPts(cap ? 15 : tank ? 5 : 3); UI.toast((cap ? '¡' + (this.side === 'council' ? 'FRAGATA' : 'DRAKKAR') + ' DERRIBADO!' : VNAME[this.kind] ? '¡' + VNAME[this.kind][this.side] + ' destruido!' : (this.side === 'council' ? '¡Caza del Consejo' : '¡Saqueador del Clan') + ' derribado!') + ' +' + pay + ' ¢', 2600); A.play('ok'); B.contrib += cap ? 6 : tank ? 3 : 2; }
      else if (cap) UI.toast('¡' + (this.side === 'council' ? 'La fragata del Consejo' : 'El drakkar del Clan') + ' ha caído!', 3600);
    }
    dispose() { if (this.gone) return; this.gone = true; freeModel(this.m); const L = this.B.life; let i = L.warShips.indexOf(this); if (i >= 0) L.warShips.splice(i, 1); i = this.B.ships.indexOf(this); if (i >= 0) this.B.ships.splice(i, 1); }
    // ---- caída y estallido ----
    updDying(dt) {
      const D = this.dying, B = this.B, w = B.w, p = this.pos, cap = this.kind === 'capital';
      if (D.tank) {   // el tanque queda ardiendo unos segundos y desaparece
        D.t += dt; D.acc += dt; if (D.acc > 0.2) { D.acc = 0; spr(w.scene, tx().smoke, _a.set(p.x, p.y + 2, p.z), 7, 0xffffff, 2.6, { normal: true, a0: 0.6, grow: 2, rise: 4 }); spr(w.scene, tx().fire, _a.set(p.x + rnd(-2, 2), p.y + 1.5, p.z + rnd(-2, 2)), 4, 0xffffff, 0.5, { a0: 0.9 }); }
        if (D.t > 7) this.dispose(); return;
      }
      D.t += dt; D.v.y -= (cap ? 22 : 38) * dt; p.addScaledVector(D.v, dt); this.m.rotation.z += D.spin * dt; this.m.rotation.x += dt * (cap ? 0.25 : 0.7); D.acc += dt;
      if (D.acc > 0.08) { D.acc = 0; spr(w.scene, tx().smoke, p, this.rad * 0.7, 0xffffff, 2.8, { normal: true, a0: 0.7, grow: 2.2, rise: 2 }); spr(w.scene, tx().fire, p, this.rad * 0.6, 0xffffff, 0.45, { a0: 0.9 }); }
      const gy = w.heightAt(p.x, p.z);
      if (p.y <= gy + this.rad * 0.25) {
        const R = cap ? 26 : 9; boom(w, _a.set(p.x, gy + 1, p.z), cap ? 30 : 11, true); scorch(w, p, cap ? 20 : 8); smoker(w, p.x, p.z, gy, cap ? 18 : 7, cap ? 60 : 24);
        B.splash(p, R, cap ? 200 : 70, null, true); if (cap) { F.shake = Math.max(F.shake, 0.9 * (1 - Math.min(1, d3(p, listener()) / 300))); for (let k = 0; k < 5; k++) setTimeout(() => { if (w === G.world) boom(w, new V(p.x + rnd(-18, 18), gy + 2, p.z + rnd(-18, 18)), rnd(8, 14), true); }, 180 * (k + 1)); }
        this.dispose();
      }
    }
    update(dt) {
      if (this.gone) return; this.t += dt; if (this.dying) return this.updDying(dt);
      if (this.kind === 'capital') this.updCapital(dt); else if (this.kind === 'lander') this.updLander(dt); else if (this.kind === 'tank') this.updTank(dt); else if (this.kind === 'bomber') this.updBomber(dt); else this.updFighter(dt);
    }
    // ---- tanque Aegis / mamut de guerra: avanza por el suelo, cañonea y ametralla ----
    updTank(dt) {
      const B = this.B, w = B.w, p = this.pos, S = this.side, hd = this.hd; this.cd -= dt; this.cd2 = (this.cd2 == null ? 0.5 : this.cd2) - dt; this.retarget -= dt;
      const gy = w.heightAt(p.x, p.z); if (B.state === 'pre') { p.y = gy + 1.1; hd.y = 0; this.face(hd); return; }
      if (this.retarget <= 0) {
        this.retarget = rnd(0.7, 1.4); let best = null, bd = 1e9; for (const u of B.units) { if (u.side === S || u.dead > 0) continue; const d = d2(u.pos, p); if (d < bd) { bd = d; best = u; } } this.foe = best; this.foeD = bd;
        let tk = null, td = 320; for (const s of B.ships) { if (s.kind !== 'tank' || s.side === S || s.gone || s.dying) continue; const d = d2(s.pos, p); if (d < td) { td = d; tk = s; } } this.tk = tk;
      }
      const gate = B.gate[W.enemyOf(S)]; let gx, gz, move = true, foe = this.foe && this.foe.dead <= 0 ? this.foe : null;
      if (foe && this.foeD < 420) { gx = foe.pos.x; gz = foe.pos.z; if (this.foeD < 55) move = false; } else { gx = gate.x; gz = gate.z; if (d2(p, gate) < 40) move = false; }
      if (this.tk && !this.tk.dying && !this.tk.gone && d2(this.tk.pos, p) < 90) move = false;
      const dx = gx - p.x, dz = gz - p.z, dd = Math.hypot(dx, dz) || 1, k = Math.min(1, dt * this.turn); hd.x += (dx / dd - hd.x) * k; hd.z += (dz / dd - hd.z) * k; hd.y = 0; hd.normalize();
      if (move) { p.x += hd.x * this.spd * dt; p.z += hd.z * this.spd * dt; const c = w.collide(p.x, p.z, 3); p.x = c.x; p.z = c.z; this.trk = (this.trk || 0) - dt; if (this.trk <= 0) { this.trk = 0.22; if (d3(p, listener()) < 300) spr(w.scene, tx().smoke, _a.set(p.x - hd.x * 4.5, p.y - 0.6, p.z - hd.z * 4.5), 4.5, 0xd8c8a0, 1.5, { normal: true, a0: 0.3, grow: 2 }); } }
      const g2 = w.heightAt(p.x, p.z); p.y += (g2 + 1.1 - p.y) * Math.min(1, dt * 6); const hf = w.heightAt(p.x + hd.x * 4, p.z + hd.z * 4), hb = w.heightAt(p.x - hd.x * 4, p.z - hd.z * 4), yaw = Math.atan2(-hd.x, -hd.z);
      this.m.rotation.set(clamp(Math.atan2(hf - hb, 8), -0.5, 0.5), yaw, 0, 'YXZ');
      // torreta hacia el objetivo
      const aim = this.tk && !this.tk.dying ? this.tk.pos : foe ? foe.pos : null, tur = this.m.userData.tur;
      if (aim && tur) { const ty = Math.atan2(-(aim.x - p.x), -(aim.z - p.z)); tur.rotation.y += wrapAngle(ty - yaw - tur.rotation.y) * Math.min(1, dt * 3.5); } else if (tur) tur.rotation.y *= 0.97;
      if (B.state !== 'fight') return;
      if (this.cd <= 0 && aim) { const dist = d2(aim, p); if (dist > 22 && dist < 330) { this.cd = rnd(3.0, 4.4) * (B.final ? 0.7 : 1); B.shell(this, aim, { R: 6.5, dmg: 75, up: 3.4 }); spr(w.scene, tx().flash, _a.copy(p).addScaledVector(hd, 6).setY(p.y + 3.2), 9, 0xffffff, 0.2, {}); } else this.cd = 0.6; }
      if (this.cd2 <= 0) {   // ametralladora coaxial: el enemigo más cercano (o tú, si eres su enemigo)
        this.cd2 = rnd(0.45, 0.8); let tg = null, tp = null;
        if (foe && this.foeD < 48) { tg = foe; tp = foe.pos; }
        if (B.hostilePlayer(S) && d2(Pl.worldPos, p) < 48) { tg = B.ptarget = B.ptarget || { isPlayer: true, pos: Pl.worldPos, dead: 0 }; tp = Pl.worldPos; }
        if (tg) B.fireShip(this, tg, tp, 1.0, 0.55);
      }
    }
    // ---- bombardero Halcón / Quebrantacielos: pasadas de bombardeo sobre el grueso enemigo ----
    updBomber(dt) {
      const B = this.B, w = B.w, p = this.pos, S = this.side, hd = this.hd, dd = this._dd; this.cd -= dt; const R = this.br || (this.br = { st: 'approach', t: 0, n: 0, cen: new V() }); R.t += dt;
      if (B.state === 'pre') { const a = this.t * 0.15; dd.set(Math.cos(a), 0, Math.sin(a)); }
      else if (R.st === 'approach') {
        R.ct = (R.ct || 0) - dt; if (R.ct <= 0) { R.ct = 1; let n = 0, cx = 0, cz = 0; for (const u of B.units) if (u.side !== S && u.dead <= 0) { cx += u.pos.x; cz += u.pos.z; n++; } R.cen.set(n ? cx / n : B.mid.x, 0, n ? cz / n : B.mid.z); }
        dd.set(R.cen.x - p.x, (B.gy + 95 - p.y) * 0.02, R.cen.z - p.z); if (Math.hypot(dd.x, dd.z) < 80) { R.st = 'drop'; R.t = 0; R.n = 0; R.dir = new V(hd.x, 0, hd.z).normalize(); if (d3(p, listener()) < 600) UI.subtitle(S === 'council' ? '¡Bombardero Halcón del Consejo en pasada!' : '¡Un Quebrantacielos del Clan suelta su carga!', 2400); }
      } else if (R.st === 'drop') {
        dd.copy(R.dir); dd.y = (B.gy + 95 - p.y) * 0.02;
        if (this.cd <= 0 && R.n < 9) { this.cd = 0.3; R.n++; const q = new V(p.x + R.dir.x * 30 + rnd(-7, 7), 0, p.z + R.dir.z * 30 + rnd(-7, 7)); q.y = w.heightAt(q.x, q.z) + 1; B.shell(this, q, { R: 7.5, dmg: 85, up: -3, flat: true, T: 0.95 }); }
        if (R.n >= 9) { R.st = 'leave'; R.t = 0; }
      } else { dd.copy(R.dir); dd.y = 0.16; if (R.t > 9) { R.st = 'approach'; R.t = 0; } }
      const gy = w.heightAt(p.x, p.z), alt = p.y - gy; if (alt < 55) dd.y = Math.max(dd.y, 0.5); else if (alt > 190) dd.y = Math.min(dd.y, -0.2);
      const hx = hd.x, hz = hd.z; hd.lerp(dd.normalize(), 1 - Math.exp(-dt * this.turn)).normalize(); p.addScaledVector(hd, this.spd * dt);
      const yr = Math.atan2(-hd.x, -hd.z) - Math.atan2(-hx, -hz); this.roll += (clamp(-wrapAngle(yr) / Math.max(dt, 0.01) * 0.4, -0.7, 0.7) - this.roll) * Math.min(1, dt * 4); this.face(hd);
    }
    // ---- caza / saqueador ----
    pickTarget() {
      const B = this.B, p = this.pos; let best = null, bd = 520;
      for (const s of B.ships) { if (s.side === this.side || s.gone || s.dying || s.kind === 'lander' && Math.random() < 0.5) continue; const d = d3(p, s.pos); if (d < bd * (s.kind === 'capital' ? 1.4 : 1)) { bd = d; best = s; } }
      if (B.shipHostile(this.side)) { const d = d3(p, F.pos); if (d < 420 && d < bd) { bd = d; best = 'pship'; } }
      if (!best || (best.isShip && best.kind === 'capital' && Math.random() < 0.6)) { let gb = null, gd = 1e9; for (const u of B.units) { if (u.side === this.side || u.dead > 0) continue; const d = d3(p, u.pos); if (d < gd && Math.random() < 0.9) { gd = d; gb = u; } } if (gb && gd < 520) best = gb; }
      this.tgt = best; this.phase = 'run';
    }
    updFighter(dt) {
      const B = this.B, w = B.w, p = this.pos, dd = this._dd; this.cd -= dt; this.retarget -= dt;
      if (this.retarget <= 0 && this.phase !== 'leave') { this.retarget = rnd(1.4, 3); this.pickTarget(); }
      let tg = this.tgt; if (tg && (tg.gone || tg.dying || tg.dead > 0)) tg = this.tgt = null;
      if (this.phase === 'leave') { this.phaseT -= dt; dd.copy(this.hd); dd.y = 0.22; if (this.phaseT <= 0) { this.phase = 'run'; this.retarget = 0; } }
      else if (tg) {
        const tp = tg === 'pship' ? F.pos : tg.pos, ay = tg.isShip || tg === 'pship' ? 0 : 1.0; dd.set(tp.x - p.x, tp.y + ay - p.y, tp.z - p.z); const dist = dd.length(); dd.multiplyScalar(1 / (dist || 1));
        if (dist < 300 && this.hd.dot(dd) > 0.93 && this.cd <= 0) { this.cd = tg.isShip || tg === 'pship' ? 0.34 : 0.28; B.fireShip(this, tg, tp, ay); }
        if (!(tg.isShip || tg === 'pship') && (dist < 45 || (dist < 150 && this.hd.dot(dd) < 0.15))) { this.phase = 'leave'; this.phaseT = rnd(2.6, 4.4); }
        else if ((tg.isShip || tg === 'pship') && dist < 60) { this.phase = 'leave'; this.phaseT = rnd(1.6, 2.6); dd.cross(_b.set(0, 1, 0)); }
      } else { const mx = B.mid.x - p.x, mz = B.mid.z - p.z, a = Math.atan2(mz, mx) + 1.2; dd.set(Math.cos(a), (80 + B.gy - p.y) * 0.01, Math.sin(a)); }
      const gy = w.heightAt(p.x, p.z), alt = p.y - gy; if (alt < 42) dd.y = Math.max(dd.y, 0.6); else if (alt > 180) dd.y = Math.min(dd.y, -0.3);
      const hx = this.hd.x, hz = this.hd.z; this.hd.lerp(dd.normalize(), 1 - Math.exp(-dt * this.turn)).normalize();
      p.addScaledVector(this.hd, this.spd * dt); this.trT = (this.trT || 0) - dt; if (this.trT <= 0 && this.B.state !== 'pre' && d3(p, listener()) < 400) { this.trT = 0.14; spr(this.B.w.scene, tx().smoke, p, 5, 0xffffff, 1.6, { normal: true, a0: 0.28, grow: 2.2 }); } const yr = (Math.atan2(-this.hd.x, -this.hd.z) - Math.atan2(-hx, -hz)); this.roll += (clamp(-wrapAngle(yr) / Math.max(dt, 0.01) * 0.5, -0.9, 0.9) - this.roll) * Math.min(1, dt * 4); this.face(this.hd);
    }
    // ---- fragata / drakkar: artillería pesada ----
    updCapital(dt) {
      const B = this.B, w = B.w, p = this.pos, an = this.anchor; this.cd -= dt; this.cd2 = (this.cd2 || 1) - dt;
      p.set(an.x + Math.sin(this.t * 0.2) * 5, an.y + Math.sin(this.t * 0.35) * 2.2, an.z + Math.cos(this.t * 0.17) * 5);
      this.hd.set(B.mid.x - p.x, 0, B.mid.z - p.z).normalize(); this.roll = Math.sin(this.t * 0.3) * 0.03; this.face(this.hd);
      if (B.state !== 'fight') return;
      if (this.cd <= 0) {   // obús: apunta a la mayor concentración enemiga (o a ti, si eres su enemigo y estás a tiro)
        this.cd = rnd(3.6, 5.2) * (this.rageCd || 1); let tp = null, best = 0;
        const foes = B.units.filter(u => u.side !== this.side && u.dead <= 0 && d2(u.pos, p) < 560);
        for (const u of foes.slice().sort(() => Math.random() - 0.5).slice(0, 9)) { let n = 0; for (const o of foes) if (d2(o.pos, u.pos) < 9) n++; if (n > best) { best = n; tp = u.pos; } }
        if (B.shipHostile(this.side) === false && B.hostilePlayer(this.side) && Math.random() < 0.4) { const d = d2(Pl.worldPos, p); if (d < 420) { tp = Pl.worldPos; best = 9; } }
        const foeShip = B.ships.find(s => s.kind === 'capital' && s.side !== this.side && !s.dying && !s.gone); if (foeShip && d3(foeShip.pos, p) < 640 && Math.random() < 0.3) { tp = foeShip.pos; best = 9; }
        if (tp && best) B.shell(this, tp);
      }
      if (this.cd2 <= 0) {   // torretas antiaéreas
        this.cd2 = rnd(0.7, 1.2); let tgt = null, bd = 380; for (const s of B.ships) { if (s.side === this.side || s.gone || s.dying) continue; const d = d3(p, s.pos); if (d < bd) { bd = d; tgt = s; } }
        if (tgt) B.fireShip(this, tgt, tgt.pos, 0, 0.22); else if (B.shipHostile(this.side) && d3(p, F.pos) < 380) B.fireShip(this, 'pship', F.pos, 0, 0.15);
      }
    }
    // ---- transporte: llega, aterriza, descarga y se marcha ----
    updLander(dt) {
      const B = this.B, w = B.w, p = this.pos, L = this.lan; if (!L) return; L.t += dt; const gy = w.heightAt(L.x, L.z);
      if (L.stage === 'in') { const k = clamp(L.t / 7, 0, 1), e = 1 - (1 - k) * (1 - k); p.set(lerp(L.sx, L.x, e), lerp(L.sy, gy + 55, e), lerp(L.sz, L.z, e)); this.hd.set(L.x - L.sx, 0, L.z - L.sz).normalize(); if (k >= 1) { L.stage = 'down'; L.t = 0; } }
      else if (L.stage === 'down') { const k = clamp(L.t / 3.4, 0, 1); p.set(L.x, lerp(gy + 55, gy + this.rad * 0.5, k * k * (3 - 2 * k)), L.z); if (k >= 1) { L.stage = 'drop'; L.t = 0; L.n = 0; spr(w.scene, tx().smoke, _a.set(L.x, gy + 1, L.z), 30, 0xffffff, 3, { normal: true, a0: 0.6, grow: 2 }); } }
      else if (L.stage === 'drop') { L.acc = (L.acc || 0) + dt; if (L.n < L.count && L.acc > 0.35) { L.acc = 0; const a = (L.n / L.count - 0.5) * 2.4; B.spawnUnit(this.side, B.pickClass(this.side), L.x + Math.cos(L.yaw0) * 0 + Math.sin(a) * 7, L.z + (L.n % 2) * 4 + 6, { mode: 'charge', yaw: L.yaw0 }); L.n++; } if (L.n >= L.count && L.t > 3.2) { L.stage = 'up'; L.t = 0; } }
      else { const k = clamp(L.t / 6, 0, 1); p.set(lerp(L.x, L.ex, k * k), gy + this.rad * 0.5 + 220 * k * k, lerp(L.z, L.ez, k * k)); this.hd.set(L.ex - L.x, 0.3, L.ez - L.z).normalize(); if (k >= 1) { this.dispose(); return; } }
      this.face(this.hd);
    }
  }

  // ---------- la batalla ----------
  class Battle {
    constructor(life, anchor) {   // la batalla se libra donde apareces: anchor = {x, z}
      this.life = life; this.w = life.w; this.pid = this.w.def.id; this.vid = 'b'; const w = this.w;
      let ang = (hashStr(this.pid) % 628) / 100; for (let k = 0; k < 8; k++) { const a = ang + k * 0.785, ux = Math.cos(a), uz = Math.sin(a); const ok = [[-150, 0], [0, 0], [150, 0], [-210, 0], [210, 0]].every(([o]) => w.heightAt(anchor.x + ux * o, anchor.z + uz * o) > w.waterLevel + 0.6 && w.heightAt(anchor.x + ux * o, anchor.z + uz * o) > w.lavaLevel + 1.5); if (ok) { ang = a; break; } }
      const ux = Math.cos(ang), uz = Math.sin(ang), H = 135;
      this.gate = { council: { x: anchor.x - ux * H, z: anchor.z - uz * H }, clan: { x: anchor.x + ux * H, z: anchor.z + uz * H } }; this.rear = { council: { x: anchor.x - ux * (H + 60), z: anchor.z - uz * (H + 60) }, clan: { x: anchor.x + ux * (H + 60), z: anchor.z + uz * (H + 60) } };
      this.mid = { x: anchor.x, z: anchor.z }; this.dist = 2 * H; this.axis = { council: { x: ux, z: uz }, clan: { x: -ux, z: -uz } }; this.fightT = 0; this.maxT = 360; this.posts = [];
      this.gy = this.w.heightAt(this.mid.x, this.mid.z); const fin = W.S.final; this.final = !!(fin && !fin.done && fin.pid === this.pid);   // BATALLA FINAL: doble de soldados, naves y tickets, cuatro colosos por bando y los dos jefes
      const tm = this.final ? 2 : 1; this.tickets = { council: TIX.council * tm, clan: TIX.clan * tm }; this.tmax = Object.assign({}, this.tickets); this.cap = this.final ? CAP * 2 : CAP; this.boss = {}; this.threat = {}; this.threatT = 0; this.tankT = { council: 8, clan: 10 }; this.bmbT = { council: 26, clan: 32 }; this.drumT = 0; this.fph = 0; if (this.final) this.maxT = 420;
      this.units = []; this.ships = []; this.shots = []; this.bolts = []; this.queue = []; this.state = 'pre'; this.t = 0; this.spawnT = { council: 2, clan: 2 }; this.landT = { council: 22, clan: 30 }; this.shipT = { council: 14, clan: 18 };
      this.kills = { council: 0, clan: 0 }; this.contrib = 0; this.endT = 0; this.winner = null; this.cryT = 8; this.recr = {}; this.name = (this.w.def.name || '').toUpperCase(); this.announced = false; this.hornT = 0;
      this.initFormation(); this.spawnCapitals(); this.makeRecruiters(); this.makePosts();
    }
    board(side) { const s = this.postShip && this.postShip[side]; if (!s || s.m._gone || W.warshipOn) return; s.m._gone = true; s.m.visible = false; W.boardWarship(side, s.pos, s.yaw); }
    // al empezar, el aliado elige qué manejar: a pie o la nave de guerra
    askControl() {
      if (this.chosen) return; const side = W.S.side;
      if (!side || Pl.where !== 'outside' || W.warshipOn) { this.chosen = true; return; }
      if (G.busy || UI.dialogOpen || !this.inRange(300)) return;
      const ok = W.modal({
        title: 'EL FRENTE ESPERA · ¿QUÉ VAS A MANEJAR?', sub: 'Batalla de ' + this.name + ' · ' + W.SIDE[side].name,
        html: '<div class="cols"><div class="col"><h4>A pie · infantería</h4><p>Combates en el suelo, codo con codo con tus soldados: arma de mano, cuerno de guerra y el estruendo del acero. Puedes abordar la nave de guerra más tarde desde el puesto de mando.</p></div><div class="col"><h4>Nave de guerra</h4><p>Despegas ya con el ' + (side === 'council' ? 'caza de asalto del Consejo' : 'saqueador del Clan') + ': más rápido, cañones y bombas más potentes, casco reforzado. Domina el cielo y arrasa el campo enemigo.</p></div></div>',
        buttons: [{ t: 'A PIE', cls: side, f: () => { this.chosen = true; W.closeModal(); } }, { t: 'NAVE DE GUERRA', cls: side, f: () => { this.chosen = true; W.closeModal(); setTimeout(() => this.board(side), 250); } }], onClose: () => { this.chosen = true; }
      });
      if (ok) this.asking = true;
    }
    // puesto de mando de cada bando: asta con bandera y una nave de guerra prestada a los alistados
    makePosts() {
      const w = this.w;
      for (const side of ['council', 'clan']) {
        const g = this.gate[side], u = this.axis[side], gy = w.heightAt(g.x, g.z), grp = new THREE.Group(); grp.position.set(g.x, gy, g.z);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 9, 6), new THREE.MeshStandardMaterial({ color: side === 'clan' ? 0x3a2a1c : 0xc9b27a, roughness: 0.7 })); pole.position.y = 4.5; grp.add(pole);
        const cloth = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.6), new THREE.MeshBasicMaterial({ color: side === 'clan' ? 0x8a1810 : 0x2a52b0, side: THREE.DoubleSide })); cloth.position.set(2.1, 7.6, 0); grp.add(cloth);
        if (side === 'clan') { const e = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), G.clanInt.emblemMat()); e.position.set(2.1, 7.6, 0.02); grp.add(e); }
        grp.isGroup = true; w.scene.add(grp); this.posts.push(grp);
        const sx = g.x - u.x * 14 - u.z * 12, sz = g.z - u.z * 14 + u.x * 12, sy = w.heightAt(sx, sz), m = side === 'council' ? CE.buildFighter(0.8, 'fighter') : CL.buildRaider(1.1, 'raider');
        m.position.set(sx, sy + 2.2, sz); m.rotation.y = Math.atan2(-u.x, -u.z); w.scene.add(m); this.posts.push(m);
        const it = { pos: new V(sx, sy + 2, sz), r: 11, enabled: () => W.S.side === side && this.state !== 'end' && !W.warshipOn && Pl.where === 'outside' && !m._gone, label: () => 'Abordar ' + (side === 'council' ? 'caza de asalto del Consejo' : 'saqueador del Clan') + ' (nave de guerra)', act: () => this.board(side) };
        (this.postShip = this.postShip || {})[side] = { m, pos: new V(sx, sy + 8, sz), yaw: Math.atan2(-u.x, -u.z) };
        (w.interacts = w.interacts || []).push(it); this.posts.push({ isIt: it });
      }
    }
    inRange(r) { return d2(Pl.worldPos, this.mid) < this.dist / 2 + r; }
    shipHostile(side) { return W.hostileTo(side) && G.loc === 'world' && F.state === 'flying' && Pl.where === 'inside'; }
    hostilePlayer(side) { return W.hostileTo(side) && Pl.where === 'outside' && Pl.health > 0 && !G.busy && G.loc === 'world'; }
    alive(side) { let n = 0; for (const u of this.units) if (u.side === side && u.dead <= 0) n++; return n; }
    pickClass(side) {
      const S = STATS[side], ks = Object.keys(S).filter(k => S[k].w > 0); let r = Math.random(), tot = 0; for (const k of ks) tot += S[k].w; r *= tot;
      for (const k of ks) { r -= S[k].w; if (r <= 0) { if (S[k].banner && this.units.filter(u => u.side === side && u.cls === k && u.dead <= 0).length >= 3) continue; return k; } }
      return ks[0];
    }
    spawnUnit(side, cls, x, z, o) {
      const c = this.w.collide(x, z, 0.6), f = new Fighter(this, side, cls, c.x, c.z, o); if (o && o.slot != null) f.slot = o.slot; if (f.S.boss) this.boss[side] = f; return f;
    }
    initFormation() {
      const special = [];
      for (const side of ['council', 'clan']) {
        const g = this.gate[side], u = this.axis[side], n = { x: -u.z, z: u.x }, ofs = Math.min(66, this.dist * 0.3), cx = g.x + u.x * ofs, cz = g.z + u.z * ofs, yaw = Math.atan2(u.x, u.z);
        if (this.final) { const bx = g.x + u.x * (ofs - 40), bz = g.z + u.z * (ofs - 40); special.push({ side, cls: 'jefe', x: bx, z: bz, yaw }); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; special.push({ side, cls: side === 'council' ? 'guardia' : 'huscarl', x: bx + Math.cos(a) * 5, z: bz + Math.sin(a) * 5, yaw, slot: k }); } }
        for (let r = 0; r < (this.final ? 6 : 3); r++) for (let c = 0; c < 10; c++) { if (Math.random() < 0.08) continue; this.queue.push({ side, cls: this.pickClass(side), x: cx + n.x * (c - 4.5) * 2.9 - u.x * r * 3.3 + rnd(-0.4, 0.4), z: cz + n.z * (c - 4.5) * 2.9 - u.z * r * 3.3 + rnd(-0.4, 0.4), yaw }); }
      }
      this.queue.sort(() => Math.random() - 0.5); this.queue.unshift(...special); this.initN = this.queue.length;
    }
    spawnCapitals() {
      for (const side of ['council', 'clan']) {
        const r = this.rear[side], g = this.gate[side], u = this.axis[side], n = this.final ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const lat = (i - (n - 1) / 2) * 300, x = (r.x + g.x) / 2 - u.z * lat, z = (r.z + g.z) / 2 + u.x * lat, y = this.w.heightAt(x, z) + 150;
          const s = new WarShip(this, side, 'capital', x, y, z); s.anchor = new V(x, y, z); s.hd.set(this.mid.x - x, 0, this.mid.z - z).normalize();
        }
      }
      for (const side of ['council', 'clan']) for (let i = 0; i < (this.final ? 4 : 2); i++) this.spawnFighterShip(side, true);
    }
    spawnFighterShip(side, near) {
      const r = this.rear[side], u = this.axis[side], a = Math.random() * 6.28, d = near ? rnd(40, 120) : 650, x = (near ? this.gate[side].x : r.x) + Math.cos(a) * d - (near ? 0 : u.x * 300), z = (near ? this.gate[side].z : r.z) + Math.sin(a) * d - (near ? 0 : u.z * 300);
      const s = new WarShip(this, side, 'fighter', x, this.w.heightAt(x, z) + (near ? rnd(70, 120) : 140), z); s.hd.set(u.x, 0, u.z); return s;
    }
    spawnTank(side) {
      const g = this.gate[side], u = this.axis[side], lat = rnd(-16, 16), x = g.x + u.x * 8 - u.z * lat, z = g.z + u.z * 8 + u.x * lat, s = new WarShip(this, side, 'tank', x, this.w.heightAt(x, z) + 1.1, z); s.hd.set(u.x, 0, u.z);
      if (this.inRange(300)) UI.subtitle(side === 'council' ? 'Un tanque Aegis del Consejo entra en combate.' : 'Un mamut de guerra del Clan avanza entre los suyos.', 2600); return s;
    }
    spawnBomber(side) {
      const r = this.rear[side], u = this.axis[side], a = Math.random() * 6.28, x = r.x + Math.cos(a) * 200 - u.x * 200, z = r.z + Math.sin(a) * 200 - u.z * 200, s = new WarShip(this, side, 'bomber', x, this.w.heightAt(x, z) + 140, z); s.hd.set(u.x, 0, u.z); return s;
    }
    sendLander(side) {
      const g = this.gate[side], u = this.axis[side], lx = g.x + u.x * 34, lz = g.z + u.z * 34, a = Math.random() * 6.28, sx = g.x - u.x * 560 + Math.cos(a) * 80, sz = g.z - u.z * 560 + Math.sin(a) * 80;
      const s = new WarShip(this, side, 'lander', sx, this.w.heightAt(sx, sz) + 260, sz); s.lan = { stage: 'in', t: 0, sx, sy: s.pos.y, sz, x: lx, z: lz, ex: sx + 200, ez: sz + 100, yaw0: Math.atan2(u.x, u.z), count: this.final ? 14 : 7 };
      if (this.inRange(500)) { UI.subtitle(side === 'council' ? 'Un transporte del Consejo trae refuerzos.' : 'Una nave del Clan descarga guerreros.', 2600); snd(s.pos, 'whoosh', 2); }
    }
    makeRecruiters() {
      const w = this.w, CNc = CN.CN;
      for (const side of ['council', 'clan']) {
        const g = this.gate[side], u = this.axis[side], x = g.x - u.x * 6 + (-u.z) * 5, z = g.z - u.z * 6 + u.x * 5, spec = side === 'council' ? CN.soldierSpec(mulberry32(77 + this.vid.length), { cloth: '#1c2c5e' }) : K.captainSpec(mulberry32(91 + this.vid.length));
        const n = new CNc(w, { kind: 'civ', role: side === 'council' ? 'oficial' : 'clancapitan', spec, x, y: w.heightAt(x, z), z, yaw: Math.atan2(u.x, u.z), seed: 4242, name: (side === 'council' ? 'Comandante Vael' : 'Capitán Bogdan') + ' (reclutamiento)', state: 'idle', lines: ['…'] });
        n.armed = false; n.recruiter = side; const it = { pos: new V(), r: 4.6, track: n, enabled: () => !n.dead, label: () => W.S.side === side ? 'Informe del mando · ' + n.name : 'Hablar con ' + n.name, act: () => W.offer(side, n) }; n._it = it; n.talk = () => W.offer(side, n); (w.interacts = w.interacts || []).push(it); this.recr[side] = n;
      }
    }
    // ---- objetivos ----
    pickTarget(u) {
      let best = null, bd = 1e9; const us = this.units;
      for (let i = 0; i < us.length; i++) { const e = us[i]; if (e.side === u.side || e.dead > 0) continue; const d = d2(u.pos, e.pos); if (d < bd) { bd = d; best = e; } }
      if (this.hostilePlayer(u.side)) { const dp = d2(u.pos, Pl.worldPos); if (dp < 55 && (!best || dp < bd + 6)) { this.ptarget = this.ptarget || { isPlayer: true, pos: Pl.worldPos, dead: 0 }; return this.ptarget; } }
      if (this.final) {   // los jefes se buscan entre sí; el resto acude a defender al suyo «a toda costa»
        if (u.cls === 'jefe') { const bs = this.boss[W.enemyOf(u.side)]; if (bs && bs.dead <= 0 && d2(u.pos, bs.pos) < 220) return bs; }
        else { const th = this.threat[u.side]; if (th && th.dead <= 0 && !(best && bd < 7) && d2(u.pos, th.pos) < 150) return th; }
      }
      return best && bd < 120 ? best : null;
    }
    // quién amenaza a cada jefe (unidades o el jugador a menos de 38 m)
    updateThreat(dt) {
      if (!this.final) return; this.threatT -= dt; if (this.threatT > 0) return; this.threatT = 0.5;
      for (const side of ['council', 'clan']) {
        const b = this.boss[side]; this.threat[side] = null; if (!b || b.dead > 0) continue; let best = null, bd = 38;
        for (const e of this.units) { if (e.side === side || e.dead > 0) continue; const d = d2(e.pos, b.pos); if (d < bd) { bd = d; best = e; } }
        if (this.hostilePlayer(side)) { const d = d2(Pl.worldPos, b.pos); if (d < bd) { this.ptarget = this.ptarget || { isPlayer: true, pos: Pl.worldPos, dead: 0 }; best = this.ptarget; } }
        this.threat[side] = best;
      }
    }
    bossDown(f) {
      if (this.state !== 'fight') return;
      if (this.fightT < MIN_T) {   // el jefe cae, pero la batalla sigue hasta los 5 min
        this.bossDead = f.side; this.tickets[f.side] = Math.max(20, this.tickets[f.side] - 60); boom(this.w, _a.set(f.pos.x, f.pos.y + 2, f.pos.z), 14, true); F.shake = Math.max(F.shake, 0.9); A.tone(55, 2.6, 'sawtooth', 0.22, null, 0, 33);
        UI.warnBig('¡' + f.name.toUpperCase() + ' HA CAÍDO!'); setTimeout(() => UI.warnBig(''), 4200); UI.toast('El ejército de ' + W.SIDE[f.side].short + ' lucha sin su jefe. La batalla se decide a los 5:00 de combate.', 5200); return;
      }
      this.winner = W.enemyOf(f.side); this.tickets[f.side] = 0;
      boom(this.w, _a.set(f.pos.x, f.pos.y + 2, f.pos.z), 14, true); F.shake = Math.max(F.shake, 0.9); A.tone(55, 2.6, 'sawtooth', 0.22, null, 0, 33); UI.warnBig('¡' + f.name.toUpperCase() + ' HA CAÍDO!'); setTimeout(() => UI.warnBig(''), 4200);
      this.endBattle();
    }
    // ---- combate ----
    clash(pos) { if (this.life.sparks) this.life.sparks.burst(pos, 0xffe6a0, 6); snd(pos, 'clang', 0.9); }
    onDeath(f, by) {
      const cost = f.S.tix || 1; this.tickets[f.side] -= cost; this.kills[W.enemyOf(f.side)]++;
      if (by === 'player') { this.contrib += f.S.boss ? 12 : 1; W.onPlayerKill(f, f.side); }
      if (f.S.boss) this.bossDown(f);
    }
    splash(pos, R, dmg, side, hurtPlayer) {   // daño en área (side = bando que dispara: sus aliados no sufren; null = a todos)
      for (const u of this.units) { if (u.dead > 0 || (side && u.side === side)) continue; const d = d2(u.pos, pos); if (d < R) u.takeHit(dmg * (1 - d / R * 0.7), side ? 'ai' : null); }
      if (hurtPlayer !== false && Pl.where === 'outside' && Pl.health > 0 && !G.busy && (!side || W.hostileTo(side))) { const d = d2(Pl.worldPos, pos); if (d < R * 0.8) { Pl.hurt(dmg * 0.4 * (1 - d / (R * 0.8)), pos); UI.damageFlash(); } }
    }
    throwAt(u, t) {
      if (!t || t.dead > 0) return; const w = this.w, S = u.S, from = _a.set(u.pos.x + Math.sin(u.yaw) * 0.6, u.pos.y + u.H * 0.75, u.pos.z + Math.cos(u.yaw) * 0.6).clone(), T = clamp(d2(from, t.pos) / 24, 0.45, 1.5);
      const to = new V(t.pos.x + (Math.random() - 0.5) * 1.6, t.pos.y + (t.isPlayer ? 1.2 : t.H ? t.H * 0.5 : 1), t.pos.z + (Math.random() - 0.5) * 1.6), g = 14, v = new V((to.x - from.x) / T, (to.y - from.y + 0.5 * g * T * T) / T, (to.z - from.z) / T);
      const m = missileMesh(u.side); m.position.copy(from); w.scene.add(m); this.shots.push({ m, p: from, v, g, t: 0, T, side: u.side, dmg: S.dmg * u.dm, to, tgt: t, kind: u.side === 'clan' ? 'axe' : 'jav' }); snd(from, 'whoosh', 0.6);
    }
    stepShots(dt) {
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const s = this.shots[i]; s.t += dt; s.v.y -= s.g * dt; s.p.addScaledVector(s.v, dt); s.m.position.copy(s.p);
        if (s.kind === 'axe') s.m.rotation.x += dt * 16; else s.m.lookAt(_a.copy(s.p).add(s.v));
        const gy = this.w.heightAt(s.p.x, s.p.z);
        if (s.t >= s.T * 0.97 || s.p.y < gy + 0.1) {   // impacto
          let hit = null; for (const u of this.units) { if (u.dead > 0 || u.side === s.side) continue; if (Math.abs(u.pos.x - s.p.x) < 1.3 && Math.abs(u.pos.z - s.p.z) < 1.3) { hit = u; break; } }
          if (hit) { if (Math.random() < 0.8) { hit.takeHit(s.dmg * (0.85 + Math.random() * 0.4), 'ai'); snd(s.p, 'thud', 0.8); } else this.clash(s.p); }
          else if (this.hostilePlayer(s.side) && Pl.where === 'outside' && Math.abs(Pl.worldPos.x - s.p.x) < 1.3 && Math.abs(Pl.worldPos.z - s.p.z) < 1.3 && Math.abs(Pl.worldPos.y + 0.9 - s.p.y) < 2.2) { Pl.hurt(s.dmg * 0.7, s.p); A.play('hit'); }
          if (s.m.parent) s.m.parent.remove(s.m); if (s.kind === 'jav') {} this.shots.splice(i, 1);
        }
      }
    }
    // ---- fuego de las naves ----
    fireShip(ship, tg, tp, ay, acc) {
      if (this.state !== 'fight') return;
      const w = this.w, from = _a.copy(ship.pos).addScaledVector(ship.hd, ship.kind === 'capital' ? 30 : 8).clone(), isS = tg.isShip || tg === 'pship';
      const hit = Math.random() < (acc || (isS ? 0.2 : 0.5)), to = new V(tp.x, tp.y + (ay || 0), tp.z); if (!hit) { to.x += rnd(-5, 5); to.y += isS ? rnd(-10, 10) : 0; to.z += rnd(-5, 5); }
      if (tg === 'pship') to.copy(F.pos).add(_b.set(rnd(-4, 4), rnd(-3, 3), rnd(-4, 4)));
      const m = new THREE.Mesh(BOLT_G, BOLT_M[ship.side]); m.scale.set(1, 1, 7); m.position.copy(from); m.lookAt(to); w.scene.add(m);
      const sp = ship.kind === 'capital' ? 240 : 320, dist = from.distanceTo(to); this.bolts.push({ m, from, to, t: 0, T: dist / sp, hit, tg, side: ship.side, dmg: isS ? (ship.kind === 'capital' ? 16 : 12) : 24, isS });
      snd(from, 'zap', ship.kind === 'capital' ? 1.2 : 0.7);
    }
    stepBolts(dt) {
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const b = this.bolts[i]; b.t += dt; const k = Math.min(1, b.t / b.T); b.m.position.lerpVectors(b.from, b.to, k);
        if (k >= 1) {
          const w = this.w;
          if (b.tg === 'pship') { if (b.hit && this.shipHostile(b.side)) { F.shake = Math.max(F.shake, 0.8); Pl.hurt(4 * (W.warshipOn ? 0.5 : 1), b.to); A.play('hit'); UI.damageFlash(); } spr(w.scene, tx().flash, b.to, 7, 0xffffff, 0.2, {}); }
          else if (b.isS) { if (b.hit && b.tg && !b.tg.gone && !b.tg.dying && b.tg.hit) b.tg.hit(b.dmg, 'ai'); else spr(w.scene, tx().flash, b.to, 5, 0xffffff, 0.15, {}); }
          else { spr(w.scene, tx().fire, b.to, 5, 0xffffff, 0.4, {}); if (w.life.sparks) w.life.sparks.burst(b.to, 0xffaa44, 9); snd(b.to, 'thud', 0.6); if (b.hit) this.splash(b.to, 3, b.dmg, b.side); }
          if (b.m.parent) b.m.parent.remove(b.m); this.bolts.splice(i, 1);
        }
      }
    }
    shell(ship, tp, o) {   // obús pesado en parábola (o = { R, dmg, up, flat, T }: tanques y bombas usan los suyos)
      o = o || {}; const w = this.w, from = _a.copy(ship.pos).add(_b.set(0, o.up != null ? o.up : -6, 0)).clone(), sc = o.R ? 2.2 : 5, to = new V(tp.x + rnd(-sc, sc), w.heightAt(tp.x, tp.z), tp.z + rnd(-sc, sc)), T = o.T || clamp(d3(from, to) / 150, 1.2, 3.4), m = new THREE.Mesh(SHELL_G, BOLT_M[ship.side]); m.scale.setScalar(o.R ? 0.7 : 1.3); m.position.copy(from); w.scene.add(m);
      this.shells = this.shells || []; this.shells.push({ m, from, to, t: 0, T, side: ship.side, last: 0, R: o.R || 8.5, dmg: o.dmg || 95, flat: !!o.flat }); snd(from, 'boom', o.R ? 0.6 : 0.9); if (!o.R && Pl.where === 'outside' && d3(from, Pl.worldPos) < 500) UI.subtitle(ship.side === 'council' ? '¡La fragata del Consejo abre fuego!' : '¡El drakkar del Clan dispara!', 1800);
    }
    stepShells(dt) {
      if (!this.shells) return; const w = this.w;
      for (let i = this.shells.length - 1; i >= 0; i--) {
        const s = this.shells[i]; s.t += dt; const k = Math.min(1, s.t / s.T); s.m.position.lerpVectors(s.from, s.to, k); if (!s.flat) s.m.position.y += Math.sin(k * Math.PI) * s.T * 11; s.last -= dt; if (s.last <= 0) { s.last = 0.07; spr(w.scene, tx().fire, s.m.position, 2.4, 0xffffff, 0.35, { a0: 0.8 }); if (Math.random() < 0.5) spr(w.scene, tx().smoke, s.m.position, 3, 0xffffff, 1.6, { normal: true, a0: 0.4, grow: 2 }); }
        if (k >= 1) { boom(w, s.to.clone().setY(s.to.y + 1), s.R + 1.5, true); scorch(w, s.to, s.R * 0.6); if (Math.random() < 0.5) smoker(w, s.to.x, s.to.z, s.to.y, s.R * 0.6, 14); this.splash(s.to, s.R, s.dmg, s.side); if (s.m.parent) s.m.parent.remove(s.m); this.shells.splice(i, 1); }
      }
    }
    // ---- flujo ----
    update(dt) {
      this.t += dt; const pd = d2(Pl.worldPos, this.mid), near = pd < this.dist / 2 + 420;
      for (let k = 0; k < 2 && this.queue.length; k++) { const q = this.queue.shift(); this.spawnUnit(q.side, q.cls, q.x, q.z, { mode: this.state === 'pre' ? 'hold' : 'charge', yaw: q.yaw, slot: q.slot }); }
      if (this.state === 'pre') {
        if (this.cining) return;
        if (this.final && !W.S.final.cine && near && this.t > 2 && !G.busy && G.state === 'play' && G.warCine && G.warCine.playFinal) {   // cinemática épica de la batalla final
          this.cining = true; W.S.final.cine = true; Promise.resolve(G.warCine.playFinal(this.w.def, { restore: true })).catch(e => console.error('WAR final cine', e)).then(() => { this.cining = false; }); return;
        }
        if (!this.announced && near) { this.announced = true; UI.toast('BATALLA DE ' + this.name + ' · El Consejo y el Clan se enfrentan. ' + (W.S.side ? 'Combate por tu bando.' : 'Alístate con un capitán para unirte.'), 7500); Bot.say('Están formando filas. Esto va a ser una carnicería… y yo sin casco.', 6000); }
        if (near && this.t > 3) this.askControl(); else if (!near && this.t > 12) this.chosen = true;
        if (!this.queue.length && this.units.length >= this.initN * 0.9 && (this.t > 7 || near) && (near || this.t > 12) && (this.chosen || (!W.S.side && this.t > 9))) { this.start(); }
        return;
      }
      if (this.state === 'fight') this.fight(dt); else this.finish(dt);
      this.stepShots(dt); this.stepBolts(dt); this.stepShells(dt);
    }
    start() {
      this.state = 'fight'; for (const s of ['council', 'clan']) if (hm(s) > 1) { this.tickets[s] = Math.round(this.tickets[s] * 1.25); this.tmax[s] = this.tickets[s]; } for (const s of ['council', 'clan']) { const cm = cmod(s, true); if (cm.tix !== 1) { this.tickets[s] = Math.round(this.tickets[s] * cm.tix); this.tmax[s] = this.tickets[s]; } } for (const u of this.units) if (u.mode === 'hold') u.mode = 'charge';
      A.tone(110, 2.0, 'sawtooth', 0.14, null, 0, 96); A.tone(165, 1.8, 'sawtooth', 0.09, null, 0.1, 148); A.tone(98, 2.2, 'sawtooth', 0.12, null, 0.6, 82); A.tone(220, 1.6, 'sawtooth', 0.07, null, 0.9, 200);
      UI.warnBig(this.final ? '¡LA BATALLA FINAL COMIENZA!' : '¡A LA CARGA!'); setTimeout(() => UI.warnBig(''), 2200); for (const s of ['council', 'clan']) for (let i = 0; i < (this.final ? 2 : 1); i++) this.spawnTank(s);
      for (const u of this.units) if (Math.random() < 0.6) spr(this.w.scene, tx().smoke, _a.set(u.pos.x, u.pos.y + 0.5, u.pos.z), 5, 0xd8c8a0, 1.8, { normal: true, a0: 0.45, grow: 2.4, rise: 1.2 });
      for (let i = 0; i < 4; i++) { const k = (i + 0.5) / 4, x = lerp(this.gate.council.x, this.gate.clan.x, k) + rnd(-18, 18), z = lerp(this.gate.council.z, this.gate.clan.z, k) + rnd(-18, 18); smoker(this.w, x, z, this.w.heightAt(x, z), rnd(5, 8), 150); }
    }
    fight(dt) {
      // refuerzos
      for (const side of ['council', 'clan']) {
        this.spawnT[side] -= dt; const alive = this.alive(side);
        if (this.spawnT[side] <= 0) { this.spawnT[side] = rnd(1.6, 2.6) / hm(side); if (alive < this.cap && this.tickets[side] - alive > 1) { const g = this.gate[side], u = this.axis[side]; for (let i = 0; i < 2; i++) this.spawnUnit(side, this.pickClass(side), g.x + u.x * 2 - u.z * rnd(-6, 6), g.z + u.z * 2 + u.x * rnd(-6, 6), { yaw: Math.atan2(u.x, u.z) }); } }
        this.landT[side] -= dt; if (this.landT[side] <= 0) { this.landT[side] = this.final ? rnd(24, 32) : rnd(46, 62); if (this.tickets[side] - alive > 10) this.sendLander(side); }
        this.tankT[side] -= dt; if (this.tankT[side] <= 0) { this.tankT[side] = this.final ? 20 : 38; if (this.ships.filter(s => s.side === side && s.kind === 'tank' && !s.dying).length < (this.final ? 5 : 2) + (hm(side) > 1 ? 1 : 0) && this.tickets[side] > 25) this.spawnTank(side); }
        this.bmbT[side] -= dt; if (this.bmbT[side] <= 0) { this.bmbT[side] = this.final ? 24 : 42; if (this.ships.filter(s => s.side === side && s.kind === 'bomber' && !s.dying).length < (this.final ? 3 : 1) + (hm(side) > 1 ? 1 : 0) && this.tickets[side] > 25) this.spawnBomber(side); }
        this.shipT[side] -= dt; if (this.shipT[side] <= 0) { this.shipT[side] = this.final ? 11 : 20; const n = this.ships.filter(s => s.side === side && s.kind === 'fighter' && !s.dying).length; if (n < (this.ph >= 1 ? 5 : 3) * (this.final ? 2 : 1) &&this.tickets[side] > 30) this.spawnFighterShip(side, false); }
      }
      // captura de la puerta enemiga
      for (const side of ['council', 'clan']) {
        const eg = this.gate[W.enemyOf(side)]; let mine = 0, theirs = 0; for (const u of this.units) { if (u.dead > 0) continue; const d = d2(u.pos, eg); if (d < 26 && u.side === side) mine++; else if (d < 30 && u.side !== side) theirs++; }
        if (mine >= 3 && theirs === 0) { this.tickets[W.enemyOf(side)] -= dt * Math.min(4, mine / 2); this.capT = (this.capT || 0) - dt; if (this.capT <= 0) { this.capT = 8; UI.subtitle('¡' + W.SIDE[side].short + ' toma la puerta de ' + W.SIDE[W.enemyOf(side)].short + '!', 2400); } }
      }
      // gritos de guerra
      this.cryT -= dt; if (this.cryT <= 0) { this.cryT = rnd(7, 13); const cand = this.units.filter(u => u.dead <= 0 && d2(u.pos, Pl.worldPos) < 45); if (cand.length) { const u = cand[(Math.random() * cand.length) | 0]; UI.subtitle(u.name + ': «' + CRIES[u.side][(Math.random() * 6) | 0] + '»', 2600); A.talkBlip(u.side === 'clan' ? 0.6 : 1.1); } }
      this.ambT = (this.ambT || 0) - dt; if (this.ambT <= 0 && this.units.length) { this.ambT = rnd(0.25, 0.5); const u = this.units[(Math.random() * this.units.length) | 0]; if (u && u.dead <= 0) snd(u.pos, Math.random() < 0.75 ? 'clang' : 'thud', 0.8); }
      this.updateThreat(dt); this.phases(dt); this.fightT += dt;
      if (this.fightT < MIN_T) { for (const s of ['council', 'clan']) if (this.tickets[s] < 20) this.tickets[s] = 20; }   // hasta los 5 min no se decide por tickets
      if (this.bossDead && this.fightT >= MIN_T && this.state === 'fight') { this.winner = W.enemyOf(this.bossDead); this.endBattle(); return; } if (this.fightT >= this.maxT && this.tickets.council > 0 && this.tickets.clan > 0) { const rc = this.tickets.council / this.tmax.council, rk = this.tickets.clan / this.tmax.clan; this.winner = rc >= rk ? 'council' : 'clan'; UI.toast('¡Se agota el tiempo! Gana quien conserva más fuerzas.', 3600); this.endBattle(); return; }
      if (this.tickets.council <= 0 || this.tickets.clan <= 0) { this.winner = this.tickets.council <= 0 ? 'clan' : 'council'; this.endBattle(); }
    }
    // ---- fases: la batalla escala cada minuto ----
    phases(dt) {
      const t = this.fightT, ph = this.ph || 0, K = this.final ? 1.5 : 1; this.strikeT = (this.strikeT == null ? 28 : this.strikeT) - dt;
      if (ph === 0 && t > 50 * K) { this.ph = 1; UI.warnBig('¡OLEADA AÉREA!'); setTimeout(() => UI.warnBig(''), 2400); for (const s of ['council', 'clan']) for (let i = 0; i < (this.final ? 4 : 2); i++) this.spawnFighterShip(s, false); A.tone(330, 1.2, 'sawtooth', 0.08, null, 0, 150); }
      else if (ph === 1 && t > 100 * K) { this.ph = 2; UI.warnBig('¡LOS COLOSOS ENTRAN EN EL CAMPO!'); setTimeout(() => UI.warnBig(''), 2800); for (const s of ['council', 'clan']) { const g = this.gate[s], u = this.axis[s], n = this.final ? 4 : 1; for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2) * 9; this.spawnUnit(s, 'coloso', g.x + u.x * 4 - u.z * off, g.z + u.z * 4 + u.x * off, { yaw: Math.atan2(u.x, u.z) }); } this.tickets[s] += 5 * n; } F.shake = Math.max(F.shake, 0.3); A.tone(55, 2.4, 'sawtooth', 0.2, null, 0, 40); }
      else if (ph === 2 && t > 170 * K) { this.ph = 3; if (this.final) this.lastCharge(); UI.warnBig(this.final ? '¡LA ÚLTIMA CARGA!' : '¡CARGA FINAL!'); setTimeout(() => UI.warnBig(''), 2600); for (const u of this.units) if (u.dead <= 0) { u.spdMul *= 1.15; u.mode = u.mode === 'hold' ? 'charge' : u.mode; } for (const s of this.ships) if (s.kind === 'capital') s.rageCd = 0.6; A.tone(110, 2, 'sawtooth', 0.16, null, 0, 92); A.tone(147, 2, 'sawtooth', 0.1, null, 0.1, 130); }
      if (this.strikeT <= 0) { this.strikeT = this.final ? rnd(13, 20) : rnd(30, 44); this.airstrike(this.nextStrike = this.nextStrike === 'clan' ? 'council' : 'clan'); if (this.final) setTimeout(() => { if (this.state === 'fight' && this.w === G.world) this.airstrike(this.nextStrike === 'clan' ? 'council' : 'clan'); }, 1800); }
      if (this.final) this.finalPhases(dt);
    }
    // ---- extras exclusivos de la batalla final: bombarderos, titanes, últimas cargas, tambores, furia de los jefes ----
    finalPhases(dt) {
      const t = this.fightT, near = this.inRange(420);
      this.drumT -= dt; if (this.drumT <= 0) { this.drumT = 0.62; if (near) { A.tone(52, 0.3, 'sine', 0.17, null, 0, 33); if (Math.random() < 0.35) A.noiseBurst(0.12, 0.06, 'lowpass', 220, 60); } }
      this.lightT = (this.lightT || 14) - dt; if (this.lightT <= 0) { this.lightT = rnd(9, 17); if (G.fx && G.fx.flash) G.fx.flash(1, 0.75, 0.5, 0.14); F.shake = Math.max(F.shake, 0.25); if (near) A.noiseBurst(1.2, 0.3, 'lowpass', 500, 50); }
      this.hornT2 = (this.hornT2 || 6) - dt; if (this.hornT2 <= 0) { this.hornT2 = rnd(22, 30); if (near) { A.tone(98, 2.4, 'sawtooth', 0.14, null, 0, 88); A.tone(147, 2.2, 'sawtooth', 0.09, null, 0.1, 132); A.tone(196, 2.0, 'sawtooth', 0.07, null, 0.2, 176); } }
      if (this.fph === 0 && t > 120) { this.fph = 1; UI.warnBig('¡OLEADA DE BOMBARDEROS!'); setTimeout(() => UI.warnBig(''), 2600); for (const s of ['council', 'clan']) for (let i = 0; i < 2; i++) this.spawnBomber(s); A.tone(165, 1.6, 'sawtooth', 0.1, null, 0, 120); }
      else if (this.fph === 1 && t > 190) {
        this.fph = 2; UI.warnBig('¡LOS TITANES DESPIERTAN!'); setTimeout(() => UI.warnBig(''), 3000); F.shake = Math.max(F.shake, 0.5); A.tone(40, 3, 'sawtooth', 0.24, null, 0, 28);
        for (const s of ['council', 'clan']) { const g = this.gate[s], u = this.axis[s]; this.spawnUnit(s, 'titan', g.x + u.x * 6, g.z + u.z * 6, { yaw: Math.atan2(u.x, u.z) }); this.tickets[s] += 20; }
      }
      if (!this.enr) this.enr = {};
      for (const s of ['council', 'clan']) { const b = this.boss[s]; if (b && b.dead <= 0 && !this.enr[s] && b.hp < b.hpMax * 0.35) { this.enr[s] = 1; for (const u of this.units) if (u.side === s && u.dead <= 0) u.spdMul *= 1.2; UI.warnBig('¡' + b.name.toUpperCase() + ' ENFURECE!'); setTimeout(() => UI.warnBig(''), 2600); F.shake = Math.max(F.shake, 0.6); A.tone(70, 1.8, 'sawtooth', 0.2, null, 0, 55); boom(this.w, _a.set(b.pos.x, b.pos.y + 2, b.pos.z), 12, true); } }
      if (this.fightT < 300) { for (const s of ['council', 'clan']) if (this.tickets[s] < 25) this.tickets[s] = 25; }   // la final no se decide por tickets antes de los 5 min: solo cae un jefe o se agota el tiempo
    }
    lastCharge() {
      for (const s of ['council', 'clan']) { const g = this.gate[s], u = this.axis[s]; for (let i = 0; i < 14; i++) this.spawnUnit(s, this.pickClass(s), g.x + u.x * 3 - u.z * rnd(-12, 12), g.z + u.z * 3 + u.x * rnd(-12, 12), { yaw: Math.atan2(u.x, u.z) }); this.landT[s] = 0; this.tickets[s] += 30; this.tankT[s] = 0; }
    }
    // bombardeo en alfombra: una pasada de cazas deja una línea de explosiones sobre el enemigo
    airstrike(side) {
      const foes = this.units.filter(u => u.side !== side && u.dead <= 0); if (foes.length < 4) return; const w = this.w; let cx = 0, cz = 0; for (const u of foes) { cx += u.pos.x; cz += u.pos.z; } cx /= foes.length; cz /= foes.length;
      const ax = this.axis[side], px = -ax.z, pz = ax.x, len = 48, off = rnd(-10, 10);
      if (Pl.where !== 'outside' || d2(Pl.worldPos, { x: cx, z: cz }) < 400) UI.subtitle(side === 'council' ? '¡Pasada de bombarderos del Consejo!' : '¡Los saqueadores del Clan bombardean en alfombra!', 2600);
      snd(_a.set(cx, 80, cz), 'whoosh', 2);
      for (let i = 0; i < 8; i++) setTimeout(() => { if (this.state !== 'fight' || this.w !== G.world) return; const t = (i / 7 - 0.5) * 2, x = cx + px * (t * len * 0.5) + ax.x * off, z = cz + pz * (t * len * 0.5) + ax.z * off + 0; const q = new V(x - ax.x * 0 + ax.x * t * len, w.heightAt(x, z) + 1, z + ax.z * t * len); boom(w, q, 8, true); scorch(w, q, 4.5); this.splash(q, 7, 85, side); }, 160 * i);
    }
    endBattle() {
      if (this.state === 'end') return; this.state = 'end'; this.endT = 0; const win = this.winner, lose = W.enemyOf(win), S = W.S;
      for (const u of this.units) { if (u.dead > 0) continue; u.mode = u.side === win ? 'cheer' : 'rout'; u.target = null; }
      A.tone(147, 2.4, 'sawtooth', 0.12, null, 0, 140); A.tone(220, 2.2, 'sawtooth', 0.08, null, 0.15, 210);
      const mine = S.side === win, took = S.side && this.contrib > 0;
      UI.warnBig('VICTORIA DEL ' + W.SIDE[win].short); setTimeout(() => UI.warnBig(''), 4200);
      if (S.side) {
        if (mine) { const pay = 120 + W.rank() * 40 + this.contrib * 6; if (took && G.cart && !this.final) { G.cart.coins += pay; UI.toast('VICTORIA · Botín y paga de guerra: +' + pay + ' ¢', 5600); A.play('ok'); } else UI.toast('Tu bando ha ganado la batalla.', 4200); }
        else UI.toast('DERROTA · Tu bando pierde esta batalla. La guerra continúa.', 5200);
      }
      W.onBattleEnd(this.pid, this.vid, win, { player: mine && took, final: this.final });
      for (const s of this.ships) if (s.side === lose && s.kind === 'fighter' && !s.dying) { s.tgt = null; s.phase = 'leave'; s.phaseT = 99; }
    }
    finish(dt) {
      this.endT += dt; if (this.endT > 30) { this.over = true; return; }
      for (const u of this.units) { if (u.mode === 'rout' && u.dead <= 0 && d2(u.pos, this.rear[u.side]) < 6) { u.mode = 'vanish'; } }
    }
    dispose() {
      const L = this.life, w = this.w;
      for (const u of this.units.slice()) { const i = L.fighters.indexOf(u); if (i >= 0) L.fighters.splice(i, 1); u.dispose(); }
      this.units.length = 0; for (const s of this.ships.slice()) s.dispose(); for (const s of this.shots) if (s.m.parent) s.m.parent.remove(s.m); for (const b of this.bolts) if (b.m.parent) b.m.parent.remove(b.m); for (const s of (this.shells || [])) if (s.m.parent) s.m.parent.remove(s.m);
      for (const p of this.posts) { if (p.isIt) { const i = (w.interacts || []).indexOf(p.isIt); if (i >= 0) w.interacts.splice(i, 1); } else if (p.isGroup) { w.scene.remove(p); disposeObj(p); } else freeModel(p); } this.posts.length = 0;
      for (const side in this.recr) { const n = this.recr[side]; n.dispose(); const i = (w.interacts || []).indexOf(n._it); if (i >= 0) w.interacts.splice(i, 1); }
    }
  }

  // ---------- HUD y radar ----------
  let hud = null, radar = null, rg = null;
  function ensureHud() {
    if (hud) return; const st = document.createElement('style');
    st.textContent = `#warHud{position:absolute;left:50%;top:96px;transform:translateX(-50%);z-index:6;min-width:420px;font-family:var(--f1);letter-spacing:.14em;text-align:center;pointer-events:none;text-shadow:0 0 8px #000}
#warHud .ttl{font-size:12px;color:#ffe9b0;margin-bottom:5px;letter-spacing:.3em}#warHud .bars{display:flex;gap:10px;align-items:center;justify-content:center}
#warHud .bar{position:relative;flex:1;height:14px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.55);overflow:hidden}#warHud .bar i{position:absolute;top:0;bottom:0;display:block}
#warHud .bosses{display:flex;gap:16px;margin-top:7px}#warHud .bb{flex:1;font-size:11px;text-align:left}#warHud .bb .bar{height:9px;margin-top:2px;flex:none}
#warHud .lab{font-size:11px;min-width:84px}#warHud .num{font-size:15px;margin-top:3px;color:#fff}#warHud .you{outline:1px solid #ffe9b0}
#warRadar{position:fixed;left:18px;bottom:96px;z-index:6;width:170px;height:170px;border-radius:50%;border:1px solid rgba(160,255,200,.5);background:rgba(0,16,10,.55);pointer-events:none;display:none}`;
    document.head.appendChild(st); hud = document.createElement('div'); hud.id = 'warHud'; hud.style.display = 'none'; ($('hud') || document.body).appendChild(hud);
    radar = document.createElement('canvas'); radar.id = 'warRadar'; radar.width = 170; radar.height = 170; document.body.appendChild(radar); rg = radar.getContext('2d');
  }
  const $ = id => document.getElementById(id);
  let hudT = 0;
  function updateHud(life, dt) {
    ensureHud(); hudT -= dt; if (hudT > 0) return; hudT = 0.2;
    let bt = null; for (const b of life.battles.values()) if (b.inRange(160) && b.state !== 'pre') { bt = b; break; }
    if ((!bt || G.loc !== 'world' || G.state !== 'play') && life.warNear && G.loc === 'world' && G.state === 'play' && Pl.where === 'outside' && !G.busy) {
      const n = life.warNear, dx = n.x - Pl.worldPos.x, dz = n.z - Pl.worldPos.z, fx = -Math.sin(Pl.yaw), fz = -Math.cos(Pl.yaw), lf = dx * fx + dz * fz, lr = dx * Math.cos(Pl.yaw) + dz * -Math.sin(Pl.yaw), a = Math.atan2(lr, lf), arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
      hud.style.display = ''; hud.innerHTML = `<div class="ttl">⚔ FRENTE DE GUERRA · BATALLA A ${Math.round(Math.hypot(dx, dz))} m ${arrow}</div>`;
    } else if (!bt || G.loc !== 'world' || G.state !== 'play') { hud.style.display = 'none'; } else {
      const S = W.S, row = s => { const k = clamp(bt.tickets[s] / bt.tmax[s], 0, 1); return `<div class="lab" style="color:${W.SIDE[s].col}">${W.SIDE[s].short}${S.side === s ? ' ★' : ''}</div><div class="bar${S.side === s ? ' you' : ''}"><i style="${s === 'council' ? 'left' : 'right'}:0;width:${(k * 100).toFixed(0)}%;background:${W.SIDE[s].col}"></i></div>`; };
      hud.style.display = ''; hud.innerHTML = `<div class="ttl">${bt.final ? 'BATALLA FINAL · ' : 'BATALLA DE '}${bt.name}${bt.state === 'end' ? ' · ' + W.SIDE[bt.winner].short + ' VENCE' : ''}</div><div class="bars">${row('council')}<div class="lab" style="color:#fff">⚔</div>${row('clan')}</div><div class="num">${Math.max(0, Math.round(bt.tickets.council))} &nbsp;·&nbsp; ${Math.max(0, Math.round(bt.tickets.clan))}${bt.state === 'fight' ? ' &nbsp;&nbsp; <span style="color:#ffe9b0;font-size:12px">TIEMPO ' + Math.floor(Math.max(0, bt.maxT - bt.fightT) / 60) + ':' + String(Math.floor(Math.max(0, bt.maxT - bt.fightT) % 60)).padStart(2, '0') + '</span>' : ''}${S.side ? ' &nbsp;&nbsp; <span style="color:#ffe9b0;font-size:11px">ABATIDOS: ' + S.kills + '</span>' : ''}</div>${bt.final ? '<div class="bosses">' + ['council', 'clan'].map(s => { const b = bt.boss[s], k = b ? clamp(b.hp / b.hpMax, 0, 1) : 0; return `<div class="bb"><span style="color:${W.SIDE[s].col}">${W.BOSS[s].toUpperCase()}${b && b.dead > 0 ? ' ✝' : ''}</span><div class="bar"><i style="${s === 'council' ? 'left' : 'right'}:0;width:${(k * 100).toFixed(0)}%;background:${W.SIDE[s].col}"></i></div></div>`; }).join('') + '</div>' : ''}`;
    }
    // radar táctico (casco Ojo de Cuervo)
    const h = W.S.gear.helmet, on = (h === 'ojo' || h === 'jefe') && Pl.where === 'outside' && G.loc === 'world' && !G.busy;
    radar.style.display = on ? 'block' : 'none'; if (!on) return;
    rg.clearRect(0, 0, 170, 170); rg.strokeStyle = 'rgba(160,255,200,.3)'; for (let i = 1; i <= 3; i++) { rg.beginPath(); rg.arc(85, 85, i * 27, 0, TAU); rg.stroke(); } rg.beginPath(); rg.moveTo(85, 0); rg.lineTo(85, 170); rg.moveTo(0, 85); rg.lineTo(170, 85); rg.stroke();
    const R = 110, sc = 80 / R, ca = Math.cos(Pl.yaw), sa = Math.sin(Pl.yaw), P = Pl.worldPos;
    const dot = (x, z, col, r) => { const dx = x - P.x, dz = z - P.z, lx = dx * ca - dz * sa, lz = dx * sa + dz * ca, px = 85 + lx * sc, pz = 85 + lz * sc; if (Math.hypot(px - 85, pz - 85) > 82) return; rg.fillStyle = col; rg.beginPath(); rg.arc(px, pz, r, 0, TAU); rg.fill(); };
    for (const u of life.fighters) if (u.dead <= 0) dot(u.pos.x, u.pos.z, W.hostileTo(u.side) ? '#ff5a4a' : (W.friendly(u.side) ? '#5aff9a' : '#ffd24a'), 2.4);
    for (const s of life.warShips) if (!s.gone) dot(s.pos.x, s.pos.z, W.hostileTo(s.side) ? '#ff9a4a' : '#9affd0', s.kind === 'capital' ? 5 : 3.2);
    for (const c of life.creatures) if (!(c.dead > 0) && c.mesh.visible) dot(c.pos.x, c.pos.z, '#c8d86a', 1.6);
    rg.fillStyle = '#fff'; rg.beginPath(); rg.moveTo(85, 79); rg.lineTo(90, 91); rg.lineTo(80, 91); rg.fill();
  }

  // ---------- gestión por mundo ----------
  BT.ensure = function (life, f) {
    const w = life.w; if (W.statusOf(w.def.id) !== 'war' || W.S.resolved[w.def.id + '|b']) return null; life.battles = life.battles || new Map(); life.fighters = life.fighters || []; life.warShips = life.warShips || [];
    if (life.battles.size === 0) { const b = new Battle(life, life.warAnchor || (life.warAnchor = { x: f.x, z: f.z })); life.battles.set('b', b); return b; } return life.battles.values().next().value;
  };
  BT.manage = function (life, f) {
    const w = life.w; if (w.kind !== 'planet' || w.cfg.noVillage || !w.def || !w.def.species) return; life.battles = life.battles || new Map(); life.fighters = life.fighters || []; life.warShips = life.warShips || [];
    const ci = Math.floor(f.x / VC), cj = Math.floor(f.z / VC);
    // la batalla se libra donde apareces: se ancla en el primer punto de la partida en este planeta
    BT.ensure(life, f);
    if (life.battles) for (const [id, b] of life.battles) { if (b.over) { b.dispose(); life.battles.delete(id); } }
    // oficiales y capitanes de bases/campamentos normales: reclutan
    if (life.soldiers) for (const n of life.soldiers) if (!n._rc && n.o && n.o.role === 'oficial' && n.base) { n._rc = 1; n.name = 'Capitán de la base'; const it = { pos: new V(), r: 4.4, track: n, enabled: () => !n.dead && !n.hostile && W.S.side !== 'clan', label: () => 'Hablar con el oficial del Consejo', act: () => W.offer('council', n) }; n._it = it; n.talk = () => W.offer('council', n); (w.interacts = w.interacts || []).push(it); }
    if (life.clanFolk) for (const n of life.clanFolk) if (!n._rc && n.clanType === 'capitan') { n._rc = 1; const t0 = n.talk.bind(n); n.talk = () => { if (n.hostile) return; if (W.S.side === null) W.offer('clan', n); else if (W.S.side === 'clan') { W.offer('clan', n); } else t0(); }; }
  };
  BT.update = function (life, dt) {
    if (!life.battles) return; dt = Math.min(dt, 0.05); sndN = 0;
    for (const b of life.battles.values()) { try { b.update(dt); } catch (e) { if (!b._err) { b._err = 1; console.error('WAR battle', e); } } }
    for (let i = life.warShips.length - 1; i >= 0; i--) { try { life.warShips[i].update(dt); } catch (e) { if (!life._serr) { life._serr = 1; console.error('WAR ship', e); } } }
    const P = Pl, pp = P.where === 'outside' ? P.worldPos : null, t = life.t;
    for (let i = life.fighters.length - 1; i >= 0; i--) {
      const n = life.fighters[i]; try { n.update(dt, t, pp, pp ? Math.hypot(pp.x - n.pos.x, pp.z - n.pos.z) : (F.pos ? Math.hypot(F.pos.x - n.pos.x, F.pos.z - n.pos.z) : 999)); } catch (e) { if (!life._ferr) { life._ferr = 1; console.error('WAR fighter', e); } }
      if (n.dead > 14) { n.dispose(); life.fighters.splice(i, 1); for (const b of life.battles.values()) { const k = b.units.indexOf(n); if (k >= 0) b.units.splice(k, 1); } }
    }
    for (const b of life.battles.values()) for (const side in b.recr) { const n = b.recr[side]; n.update(dt, t, pp, pp ? Math.hypot(pp.x - n.pos.x, pp.z - n.pos.z) : 999); n._it.pos.set(n.pos.x, n.pos.y + n.H * 0.6, n.pos.z); }
    if (life.soldiers) for (const n of life.soldiers) if (n._it) n._it.pos.set(n.pos.x, n.pos.y + n.H * 0.6, n.pos.z);
    updateFx(dt); updateSmokers(dt); updateHud(life, dt);
    for (let i = decals.length - 1; i >= 0; i--) { const d = decals[i]; d.t += dt; if (d.t > 110) { if (d.m.parent) d.m.parent.remove(d.m); d.m.material.dispose(); decals.splice(i, 1); } }
  };
  BT.inWar = function () { const life = G.world && G.world.life; if (!life || !life.battles) return false; for (const b of life.battles.values()) if (b.state !== 'pre' && b.inRange(300)) return true; return false; };
  BT.hideHud = function () { if (hud) hud.style.display = 'none'; if (radar) radar.style.display = 'none'; };
  // cuerno de guerra: refuerzos para el jugador aliado
  BT.summon = function () {
    const life = G.world && G.world.life, S = W.S; if (!life || !life.battles || !S.side) return false;
    let bt = null; for (const b of life.battles.values()) if (b.state === 'fight' && b.inRange(120)) { bt = b; break; } if (!bt) return false;
    const side = S.side, u = bt.axis[side], P = Pl.worldPos;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 2.2 - 1.1, x = P.x - u.x * 7 + Math.cos(a) * 5 - u.z * (i - 2) * 2, z = P.z - u.z * 7 + Math.sin(a) * 2 + u.x * (i - 2) * 2; bt.spawnUnit(side, side === 'clan' ? 'berserker' : 'lancero', x, z, { tlife: 95, yaw: Math.atan2(u.x, u.z) }); }
    if (side === 'clan') { A.tone(98, 1.8, 'sawtooth', 0.16, null, 0, 90); A.tone(147, 1.6, 'sawtooth', 0.1, null, 0.1, 135); } else { A.tone(196, 1.5, 'sawtooth', 0.14, null, 0, 174); A.tone(294, 1.4, 'sawtooth', 0.09, null, 0.05, 262); }
    UI.toast('¡CUERNO DE GUERRA! Cinco guerreros acuden a tu lado durante 95 s.', 4200); return true;
  };

  // ---------- truco: teclear 2014 gana automáticamente la batalla en curso (tu bando, o el Consejo si no tienes) ----------
  BT.cheatWin = function () {
    const life = G.world && G.world.life; if (!life || !life.battles || G.loc !== 'world') return false;
    for (const b of life.battles.values()) {
      if (b.state === 'end') continue; if (b.state === 'pre') { b.chosen = true; b.start(); }
      b.winner = W.S.side || 'council'; b.contrib = Math.max(b.contrib, 1); b.tickets[W.enemyOf(b.winner)] = 0; b.endBattle(); UI.toast('¡VICTORIA AUTOMÁTICA! (2014)', 3000); return true;
    }
    return false;
  };
  (function () { let buf = ''; window.addEventListener('keydown', e => { if (e.repeat || G.state !== 'play' || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return; if (!/^(Digit|Numpad)\d$/.test(e.code)) return; buf = (buf + e.code.slice(-1)).slice(-4); if (buf === '2014') { buf = ''; BT.cheatWin(); } else if (buf === '1999') { buf = ''; W.cheatFinal().catch(err => console.error('WAR cheat final', err)); } }); })();

  // ---------- parches a life.js ----------
  BT.install = function () {
    const L = G.Life.prototype;
    const mg = L.manage; L.manage = function (f) { mg.call(this, f); BT.manage(this, f); };
    const up = L.update; L.update = function (dt) { up.call(this, dt); BT.update(this, dt); };
    const rc = L.raycast; L.raycast = function (o, d, maxD) {
      let best = rc.call(this, o, d, maxD);
      const test = (c, r, ref, kind) => { const oc = _a.subVectors(o, c), bb = oc.dot(d), cc = oc.dot(oc) - r * r, disc = bb * bb - cc; if (disc < 0) return; const t = -bb - Math.sqrt(disc); if (t > 0.2 && t < (best ? best.t : maxD)) best = { t, ref, kind }; };
      if (this.fighters) for (const n of this.fighters) { if (!n.mesh.visible || n.dead > 0) continue; test(_b.set(n.pos.x, n.pos.y + n.H * 0.55, n.pos.z), n.H * 0.32, n, 'csoldier'); test(_b.set(n.pos.x, n.pos.y + n.H * 0.22, n.pos.z), n.H * 0.22, n, 'csoldier'); }
      if (this.clanFolk) for (const n of this.clanFolk) { if (!n._wa || !n.mesh.visible || n.dead > 0) continue; test(_b.set(n.pos.x, n.pos.y + n.H * 0.55, n.pos.z), n.H * 0.32, n, 'csoldier'); test(_b.set(n.pos.x, n.pos.y + n.H * 0.22, n.pos.z), n.H * 0.22, n, 'csoldier'); }
      if (this.warShips) for (const s of this.warShips) { if (s.gone || s.dying) continue; test(s.pos, s.rad * 0.8, s, 'warship'); }
      return best;
    };
  };
  BT.install();

  // ---------- depuración ----------
  W.dbg.battle = async v => {   // crea la batalla en el punto de aparición y te coloca respecto al punto medio (v = dx/dz/_/yaw)
    const w = G.world, life = w.life, b = BT.ensure(life, F.pos); console.log('DBGBATTLE', b ? Math.round(b.mid.x) + ',' + Math.round(b.mid.z) : 'ninguna'); if (!b) return; const a = String(v || '0/0/0/0').split('/').map(Number);
    Pl.where = 'outside'; Pl.suit = true; Pl.onGround = true; Pl.worldPos.set(b.mid.x + (a[0] || 0), w.groundY(b.mid.x, b.mid.z), b.mid.z + (a[1] || 0)); Pl.yaw = a[3] || 0; Pl.pitch = 0.05; F.pos.set(b.mid.x, w.groundY(b.mid.x, b.mid.z) + 60, b.mid.z);
    Bot.attach('world', w.scene); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null }); w.setFocus(Pl.worldPos); w.requestChunks(b.mid.x, b.mid.z, 0); let g = 0; while (w.buildQueue.length && g++ < 300) w.processQueue(25);
  };
  W.dbg.bstat = () => { const life = G.world && G.world.life; if (!life || !life.battles) return console.log('DBGBSTAT sin batallas'); for (const b of life.battles.values()) console.log('DBGBSTAT', b.state, 't', b.t.toFixed(0), 'tix', Math.round(b.tickets.council), Math.round(b.tickets.clan), 'units', b.alive('council'), b.alive('clan'), 'ships', b.ships.map(s => s.side[0] + s.kind[0] + (s.dying ? 'x' : '')).join(','), 'fx', fxs.length, 'kills', b.kills.council, b.kills.clan, 'contrib', b.contrib, 'mid', Math.round(b.mid.x), Math.round(b.mid.z), 'gate', Math.round(b.dist)); };
  W.dbg.bfast = v => { const life = G.world.life; for (const b of life.battles.values()) { b.tickets[v === 'council' ? 'clan' : 'council'] = 0; } };
  W.dbg.bview = v => {   // cámara de nave sobre la batalla: v = x/alto/z (relativo al punto medio) y objetivo opcional tx/ty/tz
    const life = G.world.life, b = life.battles.values().next().value; if (!b) return; const a = String(v || '0/90/120').split('/').map(Number); F.pos.set(b.mid.x + (a[0] || 0), b.gy + (a[1] || 90), b.mid.z + (a[2] || 120)); const d = new V(b.mid.x + (a[3] || 0) - F.pos.x, b.gy + (a[4] != null && !isNaN(a[4]) ? a[4] : 8) - F.pos.y, b.mid.z + (a[5] || 0) - F.pos.z); F.yaw = F.tyaw = Math.atan2(-d.x, -d.z); F.pitch = F.tpitch = Math.asin(d.y / d.length()); F.vel.set(0, 0, 0); F.state = 'flying';
    Pl.where = 'inside'; Pl.seated = true; Pl.local.set(Ship.seat.x, 0, Ship.seat.z + 0.05); Pl.yaw = 0; Pl.pitch = 0; Pl.eva = false; G.dbgHold = F.pos.clone();
  };
  W.dbg.bclash = v => {   // se coloca detrás de un combate cuerpo a cuerpo mirándolo (v = distancia/lado)
    const life = G.world.life, us = life.fighters.filter(u => u.dead <= 0); let best = null, bd = 1e9; for (const a of us) for (const c of us) { if (a.side === c.side) continue; const d = d2(a.pos, c.pos); if (d < bd) { bd = d; best = [a, c]; } }
    if (!best) return console.log('DBGBCLASH none'); const [a, c] = best, ar = String(v || '14/0').split('/').map(Number), dx = c.pos.x - a.pos.x, dz = c.pos.z - a.pos.z, dl = Math.hypot(dx, dz) || 1, back = ar[0], side = ar[1];
    const px = a.pos.x - dx / dl * back - dz / dl * side, pz = a.pos.z - dz / dl * back + dx / dl * side; Pl.where = 'outside'; Pl.suit = true; Pl.onGround = true; Pl.worldPos.set(px, G.world.groundY(px, pz), pz); Pl.yaw = Math.atan2(-(c.pos.x - px), -(c.pos.z - pz)); Pl.pitch = 0.04; console.log('DBGBCLASH', a.name, c.name, bd.toFixed(1));
  };
  W.dbg.blander = v => { const life = G.world.life, b = life.battles.values().next().value; if (b) { b.sendLander(v || 'council'); console.log('DBGBLANDER', b.ships.length); } };
  W.dbg.bboss = () => { const b = G.world.life.battles.values().next().value; if (!b) return console.log('DBGBOSS none'); const o = {}; for (const s of ['council', 'clan']) { const x = b.boss[s]; if (!x) { o[s] = null; continue; } const gd = b.units.filter(u => u.side === s && u.S.guard && u.dead <= 0), near = gd.filter(u => d2(u.pos, x.pos) < 9).length; o[s] = { hp: Math.round(x.hp), dead: x.dead > 0, guards: gd.length, near, x: Math.round(x.pos.x), z: Math.round(x.pos.z), tgt: x.target ? x.target.name : null }; } console.log('DBGBOSS', b.state, b.final, JSON.stringify(o), 'colosos', b.units.filter(u => u.cls === 'coloso' && u.dead <= 0).length); };
  W.dbg.bcode = v => { for (const k of (v === '1999' ? ['Digit1', 'Digit9', 'Digit9', 'Digit9'] : ['Digit2', 'Digit0', 'Digit1', 'Digit4'])) window.dispatchEvent(new KeyboardEvent('keydown', { code: k })); };
  W.dbg.bveh = () => { const b = G.world.life.battles.values().next().value; if (!b) return; const f = k => ['council', 'clan'].map(s => b.ships.filter(x => x.side === s && x.kind === k && !x.dying).length).join('/'); console.log('DBGBVEH t', b.fightT.toFixed(0), 'tanks', f('tank'), 'bombers', f('bomber'), 'titans', b.units.filter(u => u.cls === 'titan' && u.dead <= 0).length, 'units', b.units.length, 'fph', b.fph, 'ph', b.ph); };
  W.dbg.bt = v => { const b = G.world.life.battles.values().next().value; if (b) b.fightT = +v; };
  W.dbg.btank = v => { const b = G.world.life.battles.values().next().value; const t = b.ships.find(s => s.kind === 'tank'); if (!t) return console.log('DBGBTANK none'); Pl.where = 'outside'; Pl.suit = true; const u = b.axis[t.side]; Pl.worldPos.set(t.pos.x - Math.sin(t.m.rotation.y) * -(+v || 22) , 0, t.pos.z - Math.cos(t.m.rotation.y) * -(+v || 22)); Pl.worldPos.y = G.world.groundY(Pl.worldPos.x, Pl.worldPos.z); Pl.yaw = Math.atan2(-(t.pos.x - Pl.worldPos.x), -(t.pos.z - Pl.worldPos.z)); Pl.pitch = 0.1; console.log('DBGBTANK', t.side, Math.round(t.hp)); };
  W.dbg.bbomb = () => { const b = G.world.life.battles.values().next().value; let t = b.ships.find(s => s.kind === 'bomber'); if (!t) t = b.spawnBomber('clan'); Pl.where = 'outside'; Pl.suit = true; Pl.onGround = true; const h = t.hd; Pl.worldPos.set(t.pos.x + h.x * 120 + 40, 0, t.pos.z + h.z * 120); Pl.worldPos.y = G.world.groundY(Pl.worldPos.x, Pl.worldPos.z); Pl.yaw = Math.atan2(-(t.pos.x - Pl.worldPos.x), -(t.pos.z - Pl.worldPos.z)); Pl.pitch = 0.22; console.log('DBGBBOMB', t.side, Math.round(t.pos.y)); };
  W.dbg.bkillboss = v => { const b = G.world.life.battles.values().next().value; if (b && b.boss[v]) b.boss[v].takeHit(1e5, 'ai'); };
  W.dbg.bsum =() => console.log('DBGBSUM', BT.summon());
  return BT;
})();
