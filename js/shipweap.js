/* ============================================================
   NINPHADORAH — shipweap.js
   ARMAS DE LA NAVE: cañones láser gemelos (clic izquierdo) y bombas
   (clic derecho). En un planeta las bombas caen con gravedad, hacen
   estallar el terreno y dañan a todo lo que haya alrededor; en el
   espacio son torpedos que destruyen naves del Consejo.
   Solo funcionan con el piloto sentado y la nave en vuelo.
   ============================================================ */
'use strict';

G.shipWeap = (function () {
  const W = {}, F = G.fly, Pl = G.player, In = G.input;
  const MUZ = [new THREE.Vector3(-4.5, 1.3, -9.6), new THREE.Vector3(4.5, 1.3, -9.6)];
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
  let bolts = [], bombs = [], fx = [], decals = [], heat = 0, lock = 0, cdL = 0, cdB = 0, side = 0, prevRmb = false, told = false, sceneRef = null, T = 0;
  let boltGeo = null, boltMat = null, texFire = null, texSmoke = null, texFlash = null, bombProto = null, hud = null, sight = null, ringGeo = null, decalGeo = null;
  const rad = (ctx) => radialTex(ctx.size, ctx.stops);

  // ---------- utilidades ----------
  const inSpace = () => G.loc === 'space';
  const scn = () => inSpace() ? G.space.scene : (G.world && G.world.scene);
  const camr = () => inSpace() ? G.space.cam : (G.world && G.world.cam);
  function shipQuat() { _e.set(F.pitch, F.yaw, F.roll, 'YXZ'); return _q.setFromEuler(_e); }
  function muzzle(i, out) { return out.copy(MUZ[i]).applyQuaternion(shipQuat()).add(F.pos); }
  function active() {
    return F.state === 'flying' && Pl.seated && Pl.where === 'inside' && !G.busy && !G.hyper && G.state === 'play' && !UI.dialogOpen && !UI.mapOpen && !UI.arcadeOn
      && !(G.council && G.council.docking) && !(G.world && (G.world.kind === 'council' || G.world.kind === 'clan')) && !!scn();
  }
  function init() {
    if (boltGeo) return;
    boltGeo = new THREE.CylinderGeometry(1, 1, 1, 6); boltGeo.rotateX(Math.PI / 2);
    boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 2.4, 3.2), toneMapped: false });
    texFire = radialTex(96, [[0, 'rgba(255,255,230,1)'], [0.25, 'rgba(255,190,90,0.85)'], [0.6, 'rgba(255,90,20,0.45)'], [1, 'rgba(120,30,0,0)']]);
    texSmoke = radialTex(96, [[0, 'rgba(70,62,56,0.85)'], [0.6, 'rgba(46,42,40,0.45)'], [1, 'rgba(30,30,30,0)']]);
    texFlash = radialTex(64, [[0, 'rgba(210,245,255,1)'], [0.3, 'rgba(90,190,255,0.7)'], [1, 'rgba(30,100,255,0)']]);
    ringGeo = new THREE.RingGeometry(0.82, 1, 48); ringGeo.rotateX(-Math.PI / 2);
    decalGeo = new THREE.CircleGeometry(1, 28); decalGeo.rotateX(-Math.PI / 2);
    // modelo de la bomba: cuerpo, morro, aletas y banda roja
    const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0x4a505c, metalness: 0.7, roughness: 0.35 }), red = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff3a20, emissiveIntensity: 1.6 });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.8, 12), body); cyl.rotation.x = Math.PI / 2; g.add(cyl);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 12), body); nose.rotation.x = -Math.PI / 2; nose.position.z = -1.35; g.add(nose);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.435, 0.435, 0.16, 12), red); band.rotation.x = Math.PI / 2; band.position.z = -0.35; g.add(band);
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.6), body); f.position.z = 0.85; f.rotation.z = i * Math.PI / 2; f.position.set(0, 0, 0.85); const h = new THREE.Group(); h.rotation.z = i * Math.PI / 2; f.position.y = 0.45; h.add(f); h.position.z = 0; g.add(h); }
    bombProto = g;
    const st = document.createElement('style');
    st.textContent = '#shipWeap{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:9;pointer-events:none;font:600 12px "Rajdhani","Segoe UI",sans-serif;letter-spacing:.14em;color:#bfe8ff;text-align:center;text-shadow:0 0 8px #000}' +
      '#shipWeap .sw-row{display:flex;align-items:center;gap:8px;margin:3px 0;justify-content:center}#shipWeap .sw-row span{width:54px;text-align:right}#shipWeap .sw-row i{display:block;width:140px;height:7px;border:1px solid rgba(150,220,255,.6);background:rgba(0,10,20,.55)}' +
      '#shipWeap .sw-row b{display:block;height:100%;width:0;background:linear-gradient(90deg,#4af,#7ff)}#shipWeap .sw-hint{opacity:.7;margin-top:4px;font-size:11px}#shipWeap.hot #swHeat{background:linear-gradient(90deg,#f84,#f33)}' +
      '#bombSight{position:fixed;width:38px;height:38px;margin:-19px 0 0 -19px;border:2px solid rgba(255,120,60,.9);border-radius:50%;z-index:8;pointer-events:none;display:none;box-shadow:0 0 10px rgba(255,90,30,.6)}#bombSight:before,#bombSight:after{content:"";position:absolute;background:rgba(255,120,60,.9)}#bombSight:before{left:50%;top:-7px;bottom:-7px;width:2px;margin-left:-1px}#bombSight:after{top:50%;left:-7px;right:-7px;height:2px;margin-top:-1px}';
    document.head.appendChild(st);
    hud = document.createElement('div'); hud.id = 'shipWeap'; hud.style.display = 'none';
    hud.innerHTML = '<div class="sw-row"><span>LÁSER</span><i><b id="swHeat"></b></i></div><div class="sw-row"><span>BOMBA</span><i><b id="swBomb"></b></i></div><div class="sw-hint">CLIC IZQ · LÁSER &nbsp;&nbsp; CLIC DER · BOMBA</div>';
    document.body.appendChild(hud); sight = document.createElement('div'); sight.id = 'bombSight'; document.body.appendChild(sight);
  }
  function reset() {
    for (const o of bolts) if (o.m.parent) o.m.parent.remove(o.m);
    for (const o of bombs) if (o.m.parent) o.m.parent.remove(o.m);
    for (const o of fx) { if (o.m.parent) o.m.parent.remove(o.m); if (o.m.material) o.m.material.dispose(); }
    for (const o of decals) { if (o.m.parent) o.m.parent.remove(o.m); o.m.material.dispose(); }
    bolts = []; bombs = []; fx = []; decals = []; emitters = [];
  }

  // ---------- efectos visuales ----------
  function sprite(tex, pos, size, color, life, o) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: color || 0xffffff, transparent: true, depthWrite: false, blending: (o && o.normal) ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false }));
    m.position.copy(pos); m.scale.setScalar(size * 0.3); scn().add(m);
    fx.push({ m, t: 0, life, size, vel: (o && o.vel) || null, grow: (o && o.grow) || 1, a0: (o && o.a0) || 1, rise: (o && o.rise) || 0 }); return m;
  }
  function ring(pos, R, life) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.6, 0.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
    m.position.copy(pos); m.scale.setScalar(2); scn().add(m); fx.push({ m, t: 0, life, size: R, ring: true, a0: 0.9 });
  }
  function boom(pos, sc, ground) {
    // bola de fuego, destello, humo y chispas; sc = radio aproximado del estallido
    sprite(texFire, pos, sc * 2.6, 0xffffff, 0.7, { grow: 1, a0: 1 });
    sprite(texFlash, pos, sc * 3.6, 0xffffff, 0.25, { a0: 1 });
    const n = ground ? 9 : 5;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = sc * (0.25 + Math.random() * 0.5);
      _a.set(Math.cos(a) * sp, ground ? sc * (0.25 + Math.random() * 0.5) : (Math.random() - 0.5) * sp, Math.sin(a) * sp);
      sprite(texSmoke, _b.copy(pos).add(_c.set((Math.random() - 0.5) * sc * 0.6, ground ? 1 : 0, (Math.random() - 0.5) * sc * 0.6)), sc * (0.9 + Math.random() * 0.9), 0xffffff, 2.4 + Math.random() * 1.6, { normal: true, vel: _a.clone().multiplyScalar(0.5), grow: 2.4, a0: 0.8, rise: ground ? sc * 0.18 : 0 });
    }
    for (let i = 0; i < (ground ? 14 : 10); i++) {
      const a = Math.random() * 6.283, el = Math.random() * 1.2, sp = sc * (1.2 + Math.random() * 2.2);
      sprite(texFire, pos, sc * 0.28, new THREE.Color(1, 0.7 + Math.random() * 0.3, 0.3), 0.5 + Math.random() * 0.6, { vel: new THREE.Vector3(Math.cos(a) * Math.cos(el) * sp, Math.sin(el) * sp + (ground ? sc : 0), Math.sin(a) * Math.cos(el) * sp), grow: 0.6, a0: 1 });
    }
    if (ground) { ring(_b.copy(pos).setY(pos.y + 0.6), sc * 1.6, 0.8); const life = G.world && G.world.life; if (life && life.sparks) { for (let k = 0; k < 4; k++) life.sparks.burst(pos.clone().add(new THREE.Vector3(0, 1.2, 0)), k % 2 ? 0xffaa44 : 0xff6a2a, 40); } }
    A.play('boom'); A.noiseBurst(0.9, ground ? 0.5 : 0.35, 'lowpass', 700, 60);
  }
  function scorch(p, R) {
    const w = G.world; if (!w) return;
    const m = new THREE.Mesh(decalGeo, new THREE.MeshBasicMaterial({ color: 0x15100c, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const y0 = w.heightAt(p.x, p.z), hx = w.heightAt(p.x + 2, p.z) - w.heightAt(p.x - 2, p.z), hz = w.heightAt(p.x, p.z + 2) - w.heightAt(p.x, p.z - 2);
    m.position.set(p.x, y0 + 0.18, p.z); m.scale.setScalar(R); const n = _d.set(-hx / 4, 1, -hz / 4).normalize(); m.quaternion.setFromUnitVectors(_c.set(0, 1, 0), n);
    w.scene.add(m); decals.push({ m, t: 0 }); if (decals.length > 28) { const o = decals.shift(); if (o.m.parent) o.m.parent.remove(o.m); o.m.material.dispose(); }
  }

  // ---------- derrumbes ----------
  let emitters = [];
  function collapse(x, z, size) {
    const w = G.world, y = w.heightAt(x, z), pos = new THREE.Vector3(x, y + 1.5, z);
    sprite(texFire, pos, size * 3.2, 0xffffff, 0.6, { a0: 1 });
    for (let i = 0; i < 6; i++) { const a = Math.random() * 6.283, sp = size * (0.3 + Math.random() * 0.6); sprite(texSmoke, pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * size, 0, (Math.random() - 0.5) * size)), size * (1.3 + Math.random()), 0xffffff, 3 + Math.random() * 2, { normal: true, vel: new THREE.Vector3(Math.cos(a) * sp, size * 0.5, Math.sin(a) * sp), grow: 2.2, a0: 0.75, rise: size * 0.25 }); }
    if (w.life && w.life.sparks) w.life.sparks.burst(pos, 0xffaa44, 26);
    emitters.push({ x, z, y, t: 0, acc: 0, size });
  }
  // lo derribado por una explosión o por láseres: efectos, daño a los que estaban dentro y consecuencias
  function processDemolition(out, bases) {
    const w = G.world, life = w.life; let n = 0;
    if (out) {
      for (const h of out.houses) {
        collapse(h.b.x, h.b.z, h.b.radius * 0.9); n++;
        if (life) for (const c of life.npcs) { if (c.dead > 0 || !c.inside) continue; if (Math.hypot(c.home.x - h.b.door.x, c.home.z - h.b.door.z) < 4) life.damage(c, 400, 'npc'); }   // los que dormían dentro
      }
      for (const v of out.plaza) { collapse(v.cx, v.cz, 5); n++; }
      for (const v of out.villages) { if (G.law) G.law.onAttackVillage(v, 'ataque'); if (G.social && G.social.alertVillage && life && life.villages.has(v.id)) G.social.alertVillage(v, 'ataque'); }
    }
    for (const q of (bases || [])) { collapse(q.x, q.z, q.r * 0.9); n++; }
    if (n) { A.noiseBurst(1.2, 0.45, 'lowpass', 500, 50); F.shake = Math.max(F.shake, 0.35); if (!W._told2) { W._told2 = true; Bot.say('¡Los edificios se derrumban! Esto es… destrucción de verdad. El Consejo no lo olvidará.', 5000); } }
    return n;
  }

  // ---------- daño ----------
  function planetTargets() {
    const life = G.world && G.world.life; if (!life) return [];
    const out = [];
    for (const n of life.npcs) if (!(n.dead > 0) && !n.inside) out.push({ ref: n, kind: 'npc', p: n.pos, off: 1.0, r: 2.1 });
    for (const c of life.creatures) if (!(c.dead > 0)) out.push({ ref: c, kind: 'creature', p: c.pos, off: 0.6, r: Math.max(1.8, (c.info && c.info.radius ? c.info.radius : 1.2) * 1.3) });
    for (const s of (life.soldiers || [])) if (!(s.dead > 0)) out.push({ ref: s, kind: 'npc', p: s.pos, off: 1.0, r: 2.3 });
    for (const s of (life.fighters || [])) if (!(s.dead > 0)) out.push({ ref: s, kind: 'npc', p: s.pos, off: 1.0, r: 2.3 });      // combatientes de las batallas (war_battle.js)
    for (const s of (life.clanFolk || [])) if (!(s.dead > 0) && s.hostile) out.push({ ref: s, kind: 'npc', p: s.pos, off: 1.0, r: 2.3 });
    for (const s of (life.warShips || [])) if (!s.gone) out.push({ ref: s, kind: 'warship', p: s.pos, off: 0, r: s.rad });
    return out;
  }
  function areaDamage(pos, R, dmgMax) {
    const life = G.world && G.world.life; if (!life) return 0; let hit = 0;
    for (const t of planetTargets()) {
      const d = Math.hypot(t.p.x - pos.x, (t.p.y + t.off - pos.y) * 0.6, t.p.z - pos.z);
      if (d < R + t.r) { const f = clamp(1 - d / (R + t.r), 0, 1); life.damage(t.ref, dmgMax * (0.18 + 0.82 * f), t.kind); hit++; }
    }
    return hit;
  }
  // blancos del espacio: naves del Consejo (perseguidoras y flota de escolta)
  function spaceTargets() {
    const out = [], L = G.law, CE = G.council;
    if (L) for (const p of L.pursuers) out.push({ p, m: p.m, r: 95, hp: 'hp' });
    if (CE && CE.fleet) for (const f of CE.fleet) { if (f.dead || !f.m.visible) continue; if (f.hp == null) f.hp = f.kind === 'frigate' ? 600 : 60; out.push({ p: f, m: f.m, r: f.kind === 'frigate' ? 340 : 80, hp: 'hp', fleet: true }); }
    if (G.war) for (const p of G.war.hunters) out.push({ p, m: p.m, r: 95, hp: 'hp', hunter: true });   // saqueadores del Clan que persiguen al aliado del Consejo
    return out;
  }
  function damageShip(t, dmg) {
    if (t.hunter) {
      t.p.hp = (t.p.hp == null ? 90 : t.p.hp) - dmg;
      if (t.p.hp <= 0) { boom(t.m.position, t.r * 1.2, false); F.shake = Math.max(F.shake, 0.5); G.war.removeHunter(t.p); UI.toast('¡Saqueador del Clan destruido!', 1800); } else sprite(texFlash, t.m.position, t.r * 0.9, 0xffffff, 0.18);
      return;
    }
    const L = G.law; t.p.hp = (t.p.hp == null ? 100 : t.p.hp) - dmg;
    if (L && !t.p._hurt) { t.p._hurt = 1; L.crime('hit', 16); if (t.fleet) { /* la flota avisa al resto */ L.S.heat = Math.max(L.S.heat, 40); } }
    if (t.p.hp <= 0) {
      boom(t.m.position, t.r * 1.2, false); F.shake = Math.max(F.shake, 0.5);
      if (L) L.crime('kills', 30);
      if (t.fleet) { t.p.dead = T; t.m.visible = false; } else { const i = L.pursuers.indexOf(t.p); if (i >= 0) L.pursuers.splice(i, 1); if (t.m.parent) t.m.parent.remove(t.m); }
      UI.toast('¡Nave del Consejo destruida!', 1800);
    } else sprite(texFlash, t.m.position, t.r * 0.9, 0xffffff, 0.18);
  }

  // ---------- disparo láser ----------
  function fireLaser() {
    const sp = inSpace(), c = camr(); if (!c) return;
    const cd = _a.set(0, 0, -1).applyQuaternion(c.quaternion), tgt = _b.copy(c.position).addScaledVector(cd, sp ? 3500 : 520);
    const m = muzzle(side, new THREE.Vector3()); side ^= 1;
    const dir = tgt.sub(m).normalize(); dir.x += (Math.random() - 0.5) * 0.004; dir.y += (Math.random() - 0.5) * 0.004; dir.normalize();
    const mesh = new THREE.Mesh(boltGeo, boltMat), r = sp ? 2.2 : 0.3, len = sp ? 240 : 16;
    mesh.scale.set(r, r, len); mesh.position.copy(m); mesh.lookAt(_c.copy(m).add(dir)); scn().add(mesh);
    const speed = sp ? 7000 : 1100;
    bolts.push({ m: mesh, v: dir.clone().multiplyScalar(speed).addScaledVector(F.vel, 0.7), life: sp ? 1.5 : 2.2, sp, prev: m.clone() });
    sprite(texFlash, m, sp ? 70 : 1.4, 0xffffff, 0.07);
    A.noiseBurst(0.09, 0.16, 'bandpass', 2600, 700); A.tone(620, 0.09, 'sawtooth', 0.09, null, 0, 140);
    F.shake = Math.max(F.shake, 0.06);
  }
  function stepBolt(b, dt) {
    const a = b.prev.copy(b.m.position); b.m.position.addScaledVector(b.v, dt); const p = b.m.position; b.life -= dt;
    if (b.sp) {
      for (const t of spaceTargets()) {
        // distancia del punto al segmento
        _a.copy(p).sub(a); const l2 = _a.lengthSq() || 1, u = clamp(_b.copy(t.m.position).sub(a).dot(_a) / l2, 0, 1); _c.copy(a).addScaledVector(_a, u);
        if (_c.distanceTo(t.m.position) < t.r) { sprite(texFire, _c, 60, 0xffffff, 0.3); damageShip(t, 28); return true; }
      }
    } else {
      const w = G.world;
      for (const t of planetTargets()) {
        _a.copy(p).sub(a); const l2 = _a.lengthSq() || 1; _d.set(t.p.x, t.p.y + t.off, t.p.z); const u = clamp(_b.copy(_d).sub(a).dot(_a) / l2, 0, 1); _c.copy(a).addScaledVector(_a, u);
        if (_c.distanceTo(_d) < t.r) { w.life.damage(t.ref, 48 * (G.war ? G.war.fireMul() : 1), t.kind); if (w.life.sparks) w.life.sparks.burst(_c, 0xff8a4a, 22); sprite(texFire, _c, 6, 0xffffff, 0.3); A.play('hit'); return true; }
      }
      const nS = clamp(Math.ceil(a.distanceTo(p) / 4), 4, 40);   // un punto cada ~4 m, para no atravesar edificios
      for (let k = 1; k <= nS; k++) {
        _a.copy(a).lerp(p, k / nS);
        const hb = w.hitBuilding(_a, 1), bh = (!hb && G.base) ? G.base.hit(w, _a) : null;
        if (hb || bh) {
          if (w.life && w.life.sparks) w.life.sparks.burst(_a, 0xffaa55, 16); sprite(texFire, _a, 5, 0xffffff, 0.25); A.play('hit');
          if (hb && hb.houses) processDemolition(hb, []); else if (bh && bh.destroyed) processDemolition(null, [bh]);
          if (G.law && bh) { G.law.alertBases(_a, 110, 0); }
          return true;
        }
        const gh = Math.max(w.heightAt(_a.x, _a.z), w.waterLevel); if (_a.y < gh) { if (w.life && w.life.sparks) w.life.sparks.burst(_a, 0x9ae8ff, 14); sprite(texSmoke, _a, 5, 0xffffff, 0.9, { normal: true, a0: 0.5, grow: 2, rise: 2 }); sprite(texFire, _a, 4, 0xffffff, 0.25); if (w.life && w.life.alarm) w.life.alarm(_a, 40); return true; } }
    }
    return b.life <= 0;
  }

  // ---------- bombas ----------
  function bombVel(out) { return out.set(-Math.sin(F.yaw) * Math.cos(F.pitch), Math.sin(F.pitch), -Math.cos(F.yaw) * Math.cos(F.pitch)); }
  function dropBomb() {
    const sp = inSpace(); shipQuat();
    const pos = _a.set(0, -1.3, -3).applyQuaternion(_q).add(F.pos).clone(), fwd = bombVel(new THREE.Vector3());
    const m = bombProto.clone(); m.scale.setScalar(sp ? 14 : 1.4); m.position.copy(pos); scn().add(m);
    const vel = sp ? fwd.clone().multiplyScalar(2200).addScaledVector(F.vel, 0.3) : F.vel.clone().addScaledVector(fwd, 22).add(new THREE.Vector3(0, -3, 0));
    bombs.push({ m, v: vel, life: sp ? 3.2 : 14, sp }); cdB = sp ? 2.4 : 2.0;
    A.noiseBurst(0.35, 0.22, 'lowpass', 900, 200); A.tone(160, 0.3, 'sawtooth', 0.12, null, 0, 60);
    UI.toast(sp ? 'Torpedo lanzado' : 'Bomba lanzada', 900);
  }
  function stepBomb(b, dt) {
    const w = G.world; b.life -= dt; const p = b.m.position;
    if (b.sp) {
      p.addScaledVector(b.v, dt); b.m.lookAt(_a.copy(p).add(b.v)); sprite(texFlash, p, 40, 0xffffff, 0.2);
      for (const t of spaceTargets()) if (p.distanceTo(t.m.position) < t.r + 90) { spaceBlast(p); return true; }
      if (b.life <= 0) { spaceBlast(p); return true; }
      return false;
    }
    b.v.y -= 9.8 * Math.max(0.4, w.grav) * 2.4 * dt; p.addScaledVector(b.v, dt); b.m.lookAt(_a.copy(p).add(b.v));
    if (Math.random() < 0.6) sprite(texSmoke, p, 2.2, 0xffffff, 0.8, { normal: true, a0: 0.35, grow: 2 });
    const gh = Math.max(w.heightAt(p.x, p.z), w.waterLevel);
    if (p.y <= gh + 0.2 || b.life <= 0) { groundBlast(p.clone().setY(Math.max(gh, p.y))); return true; }
    return false;
  }
  function groundBlast(p) {
    const w = G.world, R = 34; boom(p, R * 0.8, true); scorch(p, R * 0.32);
    const n = areaDamage(p, R, 220);
    processDemolition(w.demolish(p.x, p.z, R), G.base ? G.base.demolish(w, p.x, p.z, R) : []);
    const d = Math.hypot(p.x - F.pos.x, p.z - F.pos.z); if (d < 400) { F.shake = Math.max(F.shake, 0.9 * (1 - d / 400) + 0.15); G.fx && G.fx.flash && G.fx.flash(1, 0.6, 0.25, 0.22 * (1 - d / 400)); }
    if (w.life && w.life.alarm) w.life.alarm(p, 110, true);
    const v = w.villageNear && w.villageNear(p.x, p.z, 70); if (v && G.social && G.social.alertVillage && w.life && w.life.villages.has(v.id)) G.social.alertVillage(v, 'ataque');
    if (G.law && G.law.alertBases) G.law.alertBases(p, 140, 0);
    if (n && !told) { told = true; Bot.say('¡Eso fue… muy contundente! Pero ten cuidado: el Consejo registra todo.', 4600); }
  }
  function spaceBlast(p) {
    boom(p, 260, false); F.shake = Math.max(F.shake, 0.4);
    for (const t of spaceTargets()) if (p.distanceTo(t.m.position) < 420 + t.r) damageShip(t, 320);
  }

  // ---------- mira de impacto de la bomba (solo en planetas) ----------
  function updateSight() {
    if (!sight) return; const w = G.world, c = camr();
    if (inSpace() || !w || !c || !active()) { sight.style.display = 'none'; return; }
    shipQuat(); const pos = _a.set(0, -1.3, -3).applyQuaternion(_q).add(F.pos).clone(), fwd = bombVel(new THREE.Vector3());
    const v = F.vel.clone().addScaledVector(fwd, 22); v.y -= 3; const g = 9.8 * Math.max(0.4, w.grav) * 2.4; let hit = null, dt = 0.2;
    for (let i = 0; i < 60; i++) { const n = pos.clone().addScaledVector(v, dt); n.y -= 0.5 * g * dt * dt; v.y -= g * dt; const gh = Math.max(w.heightAt(n.x, n.z), w.waterLevel); if (n.y <= gh) { const f = (pos.y - Math.max(w.heightAt(pos.x, pos.z), w.waterLevel)) / Math.max(1e-3, pos.y - n.y + (gh - Math.max(w.heightAt(pos.x, pos.z), w.waterLevel))); hit = n; hit.y = gh; break; } pos.copy(n); }
    if (!hit) { sight.style.display = 'none'; return; }
    const pr = hit.clone().project(c); if (pr.z > 1 || Math.abs(pr.x) > 1.05 || Math.abs(pr.y) > 1.05) { sight.style.display = 'none'; return; }
    sight.style.display = 'block'; sight.style.left = ((pr.x * 0.5 + 0.5) * window.innerWidth) + 'px'; sight.style.top = ((-pr.y * 0.5 + 0.5) * window.innerHeight) + 'px';
    sight.style.opacity = cdB > 0 ? 0.35 : 1;
  }

  // ---------- bucle ----------
  W.update = function (dt) {
    init(); T += dt;
    const s = scn(); if (sceneRef !== s) { reset(); sceneRef = s; }
    // efectos
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; f.t += dt; const k = f.t / f.life;
      if (k >= 1) { if (f.m.parent) f.m.parent.remove(f.m); if (f.m.material) f.m.material.dispose(); fx.splice(i, 1); continue; }
      if (f.ring) { f.m.scale.setScalar(2 + f.size * Math.sqrt(k)); f.m.material.opacity = f.a0 * (1 - k); continue; }
      if (f.vel) { f.m.position.addScaledVector(f.vel, dt); f.vel.multiplyScalar(Math.exp(-dt * 1.4)); }
      if (f.rise) f.m.position.y += f.rise * dt;
      f.m.scale.setScalar(f.size * (0.3 + 0.7 * Math.min(1, k * 3)) * (1 + (f.grow - 1) * k)); f.m.material.opacity = f.a0 * (1 - k) * (1 - k * 0.3);
    }
    for (let i = decals.length - 1; i >= 0; i--) { const d = decals[i]; d.t += dt; if (d.t > 80) d.m.material.opacity = Math.max(0, 0.8 * (1 - (d.t - 80) / 40)); if (d.t > 120) { if (d.m.parent) d.m.parent.remove(d.m); d.m.material.dispose(); decals.splice(i, 1); } }
    // columnas de humo de lo derribado (50 s)
    for (let i = emitters.length - 1; i >= 0; i--) { const e = emitters[i]; e.t += dt; e.acc += dt; if (e.t > 50) { emitters.splice(i, 1); continue; } if (e.acc > 0.5) { e.acc = 0; const k = 1 - e.t / 50; sprite(texSmoke, _a.set(e.x + (Math.random() - 0.5) * e.size * 0.6, e.y + 1.5, e.z + (Math.random() - 0.5) * e.size * 0.6), e.size * (0.7 + Math.random() * 0.4), 0xffffff, 4.5, { normal: true, a0: 0.55 * k + 0.1, grow: 2.4, rise: 3.2 }); } }
    for (let i = bolts.length - 1; i >= 0; i--) { if (stepBolt(bolts[i], dt)) { if (bolts[i].m.parent) bolts[i].m.parent.remove(bolts[i].m); bolts.splice(i, 1); } }
    for (let i = bombs.length - 1; i >= 0; i--) { if (stepBomb(bombs[i], dt)) { if (bombs[i].m.parent) bombs[i].m.parent.remove(bombs[i].m); bombs.splice(i, 1); } }
    // revivir naves de la flota destruidas tras un rato
    const CE = G.council; if (CE && CE.fleet) for (const f of CE.fleet) if (f.dead && T - f.dead > 150) { f.dead = 0; f.hp = null; f._hurt = 0; }
    // armas
    const on = active(); hud.style.display = on ? 'block' : 'none';
    if (!on) { sight.style.display = 'none'; prevRmb = In.rmb; return; }
    if (!told && !W._hint) { W._hint = true; UI.toast('ARMAS: clic izquierdo = cañones láser · clic derecho = ' + (inSpace() ? 'torpedo' : 'bomba (marca naranja = impacto)'), 6000); }
    cdL = Math.max(0, cdL - dt); cdB = Math.max(0, cdB - dt); lock = Math.max(0, lock - dt); heat = Math.max(0, heat - dt * (lock > 0 ? 0.35 : 0.55));
    if (In.lmb && cdL <= 0 && lock <= 0) { cdL = 0.11 / (G.war ? G.war.fireMul() : 1); heat += 0.055 / (G.war ? G.war.fireMul() : 1); fireLaser(); if (heat >= 1) { heat = 1; lock = 1.8; A.play('overheat'); UI.toast('¡Cañones sobrecalentados!', 1400); } }
    if (In.rmb && !prevRmb && cdB <= 0) dropBomb();
    prevRmb = In.rmb;
    document.getElementById('swHeat').style.width = Math.round(heat * 100) + '%'; hud.classList.toggle('hot', lock > 0 || heat > 0.75);
    document.getElementById('swBomb').style.width = Math.round((1 - cdB / (inSpace() ? 2.4 : 2.0)) * 100) + '%';
    updateSight();
  };
  // poder cósmico (Ephtor): hace estallar todas las naves a la vista, sin delito ni consecuencias
  W.annihilate = function (R) {
    init(); let n = 0;
    if (inSpace()) {
      for (const t of spaceTargets()) {
        if (t.m.position.distanceTo(F.pos) > R) continue; boom(t.m.position, t.r * 1.4, false); n++;
        if (t.hunter) G.war.removeHunter(t.p);
        else if (t.fleet) { t.p.dead = T; t.m.visible = false; }
        else { const L = G.law, i = L ? L.pursuers.indexOf(t.p) : -1; if (i >= 0) L.pursuers.splice(i, 1); if (t.m.parent) t.m.parent.remove(t.m); }
      }
    } else {
      const life = G.world && G.world.life;
      if (life && life.warShips) for (const s of life.warShips) if (!s.gone) { boom(s.pos, (s.rad || 20) * 1.2, false); life.damage(s, 99999, 'warship'); n++; }
    }
    return n;
  };
  W.reset = reset;
  return W;
})();

