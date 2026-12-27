/* ============================================================
   NINPHADORAH — cosmic.js
   EPHTOR: si le pides a una entidad cósmica ser una de ellas y
   respondes bien tres preguntas, te conviertes en una entidad.
   Tu forma mide tres planetas de diámetro y puedes:
     · hacer explotar planetas y naves
     · elegir un profeta que esparza la religión de Ephtor
     · fulminar o aniquilar a quien quieras
     · crear planetas y dimensiones y personalizarlos
   (menú y forja: js/cosmic_ui.js · tecla O)
   ============================================================ */
'use strict';

G.cosmic = (function () {
  const K = {}, F = G.fly, Pl = G.player, In = G.input;
  const EPHTOR = { id: 'ephtor', name: 'EPHTOR', title: 'El Que Crea y Destruye', color: '#ffd873', ringSpeed: [0.7, -0.55, 0.95], tone: 'solemne' };
  K.EPHTOR = EPHTOR;
  const fresh = () => ({ ascended: false, faith: {}, destroyed: {}, depop: {}, planets: [], dims: [], seq: 0, inc: null });
  K.S = fresh(); K.on = false; K.quiz = null; K.fx = []; K.grave = {}; K.smiteMode = false; K.prophetMode = false; K.cine = null;
  const EYE_R = 19500;           // radio del ojo de Ephtor (un planeta típico mide ~6500): tres veces su diámetro
  const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
  const slug = s => String(s || 'x').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'x';
  K.depopulated = id => !!K.S.depop[id];

  // ---------------------------------------------------------------
  // 1 · EL PERMISO: tres preguntas
  // ---------------------------------------------------------------
  const QUIZ = [
    { q: '¿Cuántas entidades cósmicas supremas custodiamos las dimensiones?', ok: /\b(cuatro|4)\b/ },
    { q: '¿Cómo se llama la nave en la que viajas?', ok: /ninphadorah/ },
    { q: '¿Cuántos planetas conocidos hay en el espacio?', ok: /\b(23|veintitres)\b/ },
    { q: '¿Cómo se llama este lugar completamente blanco, el borde del universo conocido?', ok: /liminal/ },
    { q: 'Nombra una de las cuatro dimensiones que custodiamos.', ok: /cielo|infierno|g-?\s?88|entidades/ },
    { q: '¿Cómo se llama el robot que te acompaña?', ok: /r0|robot/ },
    { q: '¿Cuántos anillos rodean mi ojo?', ok: /\b(tres|3)\b/ },
    { q: '¿Cuál de nosotros es «El Que Ve»?', ok: /atheron/ },
    { q: '¿Quién es «La Que Susurra»?', ok: /zephyra/ },
    { q: '¿Quién es «El Que Sabe»?', ok: /omnis/ },
    { q: '¿Quién es «El Que Recuerda»?', ok: /khaelith/ }
  ];
  const INTRO = { solemne: 'Ser una entidad es cargar con todo lo que existe.', melancólico: 'Quien se vuelve eterno recuerda incluso lo que no vivió.', juguetón: 'Jijiji… ¿quieres jugar a ser un dios?', severo: 'Pides lo imposible. Demuéstrame que lo mereces.' };
  const asksAscend = n => has(n, 'ser una entidad', 'ser entidad', 'convertirme', 'convertir en entidad', 'ser un dios', 'ser como ustedes', 'ser una de ustedes', 'ser cosmico', 'ascender', 'ser una entidad cosmica') || (has(n, 'permiso') && has(n, 'ser') && has(n, 'entidad'));
  K.entityHook = function (E, text, n) {
    if (K.on) {
      if (has(n, 'quien soy', 'ephtor', 'ser una entidad', 'convertirme', 'ascender')) return { text: `Eres EPHTOR, ${EPHTOR.title}. Tu forma mide tres planetas de diámetro. Pulsa O para usar tus poderes: explotar mundos y naves, elegir profetas, fulminar a quien quieras y crear planetas y dimensiones. ${INTRO[E.tone]}` };
      return null;
    }
    const Q = K.quiz;
    if (Q && Q.entity === E.id) {
      if (has(n, 'adios', 'cancel', 'no quiero', 'olvidalo')) { K.quiz = null; return { text: 'Como quieras. Cuando estés listo, vuelve a pedírmelo.' }; }
      const cur = Q.qs[Q.i];
      if (cur.ok.test(n)) {
        Q.i++; Q.ok++;
        if (Q.i >= 3) { K.quiz = null; return { text: `Tres verdades. Entonces ya no eres un viajero: eres uno de los nuestros. Tu nombre cósmico será ${EPHTOR.name}. Mira cómo el universo se hace pequeño…`, end: false, after: () => K.ascend(E), delay: 2600 }; }
        return { text: `Correcto. Pregunta ${Q.i + 1}/3: ${Q.qs[Q.i].q}` };
      }
      K.quiz = null; A.play('error');
      return { text: `Incorrecto. Aún no estás preparado: quien aspira a ser entidad no puede equivocarse. Aprende del universo y vuelve a pedírmelo; las preguntas serán otras.` };
    }
    if (asksAscend(n)) {
      const qs = QUIZ.slice().sort(() => Math.random() - 0.5).slice(0, 3);
      K.quiz = { entity: E.id, qs, i: 0, ok: 0 };
      return { text: `${INTRO[E.tone]} Responde bien tres preguntas, sin un solo error, y te concederé ser una entidad cósmica. Pregunta 1/3: ${qs[0].q}` };
    }
    return null;
  };

  // ---------------------------------------------------------------
  // 2 · LA ASCENSIÓN
  // ---------------------------------------------------------------
  K.ascend = async function (E) {
    if (K.on) return; K.S.ascended = true; K.on = true; K.quiz = null;
    ENTITIES.forEach(e => { G.perm[e.id] = true; });
    if (G.dialogue && G.dialogue.cur) G.dialogue.close();
    G.busy = true; A.play('portal');
    await UI.fade(1, 1400, '. . .');
    document.body.classList.add('cosmic'); K.badge();
    G.fx.flash(1, 0.92, 0.6, 0.9); A.play('ok');
    await sleepMs(600);
    G.busy = false;
    if (G.world) { await G.leaveWorldToSpace(); }        // la ascensión te lleva directo al espacio
    F.pos.set(0, 0, 0); F.vel.set(0, 0, 0); F.yaw = F.tyaw = -Math.atan2(5000, 26000); F.pitch = F.tpitch = 0.03;
    K.toSpaceFree();                                        // sin nave ni robot: navegas tú, fuera de la nave
    G.busy = true; await UI.fade(0, 2200, EPHTOR.name);
    G.busy = false;
    UI.toast('HAS ASCENDIDO · ahora eres EPHTOR, entidad cósmica. Tu forma mide tres planetas de diámetro.', 7000);
    setTimeout(() => UI.toast('Pulsa O para abrir tus poderes: explotar mundos y naves, profetas, rayos, y crear planetas y dimensiones.', 8000), 3000);
    setTimeout(() => UI.toast('Navegas fuera de la nave: W A S D · ESPACIO subir · C bajar · SHIFT salto cósmico · M mapa e hiperviaje. Ya no tienes nave ni robot.', 9000), 7000);
  };
  K.badge = function () {
    let el = document.getElementById('cosmicBadge');
    if (!K.on) { if (el) el.remove(); document.body.classList.remove('cosmic'); return; }
    if (!el) { el = document.createElement('div'); el.id = 'cosmicBadge'; el.innerHTML = '<b>✦ EPHTOR</b><small>[O] poderes</small>'; document.body.appendChild(el); }
    document.body.classList.add('cosmic');
  };

  // ---------------------------------------------------------------
  // 3 · LA FORMA CÓSMICA (el ojo gigante)
  // ---------------------------------------------------------------
  let body = null, probe = null;
  function ensureBody() {
    if (body) return body;
    const e = buildEntity(EPHTOR); const g = e.group;
    g.children.forEach(c => { if (c.isSprite) { if (Math.abs(c.scale.x - 9) < 0.1 || Math.abs(c.scale.x) < 1) c.visible = false; else { c.scale.multiplyScalar(0.35); e.haze = c; } } });
    e.light.visible = false;   // (sin atenuación por distancia, esta luz bañaría todo el cuerpo)
    const seen = new Set(); g.traverse(o => { const m = o.material; if (m && m.isMeshBasicMaterial && !seen.has(m) && m.color && !o.isSprite && m.map == null) { seen.add(m); m.color.multiplyScalar(0.3); } });   // cuerpo enorme: sin brillos HDR que velen la cabina con el bloom
    g.scale.setScalar(EYE_R / 1.7); g.traverse(o => { o.frustumCulled = false; });
    body = e; return body;
  }
  K.body = () => body;
  function syncBody(dt, t) {
    const show = false;   // sin ojo ni anillos: Ephtor ya no tiene cuerpo visible
    if (!show) { if (body && body.group.parent) body.group.parent.remove(body.group); return; }
    ensureBody(); const S = G.space;
    if (body.group.parent !== S.scene) S.scene.add(body.group);
    body.group.position.copy(F.pos); if (!K.cine) body.group.position.y -= EYE_R * 1.4;   // la cámara es tu cabeza: el cuerpo (3 planetas) cuelga por debajo
    body.rings.forEach((r, i) => { const s = EPHTOR.ringSpeed[i]; r.rotation.x += s * dt * 0.05; r.rotation.y += s * dt * 0.035; r.rotation.z += s * dt * 0.02; });
    body.upd(t, dt, 1);
    if (body.haze) body.haze.visible = !!K.cine;
    body.eye.visible = true; body.group.children[7].visible = !!K.cine;   // tu cuerpo gigante queda debajo de ti: míralo hacia abajo
    if (body.group.children[7]) body.group.children[7].visible = !!K.cine; body.rings.forEach(r => { r.visible = true; r.children.forEach((c, i) => { if (i >= 2) c.visible = !!K.cine; }); });   // fragmentos y marcas solo en la vista exterior       // el halo solo se ve desde fuera (desde dentro velaría la cabina)
    // el ojo mira a la cámara (en la vista cósmica) o hacia delante
    const cam = S.cam.position; _v.copy(cam).sub(body.group.position);
    body.eye.rotation.y += (Math.atan2(_v.x, _v.z) - body.eye.rotation.y) * Math.min(1, dt * 2);
    body.eye.rotation.x += (-Math.atan2(_v.y, Math.hypot(_v.x, _v.z)) - body.eye.rotation.x) * Math.min(1, dt * 2);
  }
  // pequeña ofrenda visual: Ephtor también aparece en el Liminal Space
  K.addLiminalEphtor = function (w) {
    if (true || !K.on || w._eph) return; const e = buildEntity(EPHTOR); e.group.scale.setScalar(2.6); e.group.position.set(0, 15, 60); e.base = 15; w.scene.add(e.group); w._eph = e;
  };
  function liminalTick(dt, t) {
    const w = G.world; if (!w || !w._eph) return; const e = w._eph, P = Pl.where === 'inside' ? F.pos : Pl.worldPos;
    e.group.position.y = e.base + Math.sin(t * 0.7 + 3) * 0.8;
    e.rings.forEach((r, i) => { const s = EPHTOR.ringSpeed[i]; r.rotation.x += s * dt * 0.8; r.rotation.y += s * dt * 0.55; r.rotation.z += s * dt * 0.35; });
    const dx = P.x - e.group.position.x, dy = P.y + 1.6 - e.group.position.y, dz = P.z - e.group.position.z;
    e.eye.rotation.y += (Math.atan2(dx, dz) - e.eye.rotation.y) * Math.min(1, dt * 2); e.eye.rotation.x += (-Math.atan2(dy, Math.hypot(dx, dz)) - e.eye.rotation.x) * Math.min(1, dt * 2); e.upd(t, dt, 1);
  }
  // contemplar tu forma: cámara orbital alrededor del ojo, con un planeta «de referencia»
  K.contemplate = function () { return false;
    if (!K.on || G.loc !== 'space' || G.busy) { UI.toast('Para contemplar tu forma debes estar en el espacio.', 3000); return false; }
    K.closeMenu && K.closeMenu(true); ensureBody();
    if (!probe) { probe = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(6500, 28, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.7, 0.95), wireframe: true, transparent: true, opacity: 0.6 })); probe.add(m); const lab = nameSprite('UN PLANETA', '#7fe8ff'); lab.scale.set(30000, 7500, 1); lab.position.set(0, 10500, 0); probe.add(lab); probe.traverse(o => { o.frustumCulled = false; }); }
    G.space.scene.add(probe); probe.position.copy(F.pos).add(_v.set(Math.cos(2.2) * 78000, -4000, Math.sin(2.2) * 78000));
    K.cine = { t: 0, dur: 20 }; G.busy = true; A.play('portal'); UI.toast('TU FORMA CÓSMICA · tres planetas de diámetro · (O / Esc / clic: volver)', 6000); return true;
  };
  K.endCine = function () { if (!K.cine) return; K.cine = null; G.busy = false; if (probe && probe.parent) probe.parent.remove(probe); G.requestLock && G.requestLock(); };
  function cineTick(dt) {
    const c = K.cine; c.t += dt; const S = G.space, a = 0.5 + c.t * 0.09, el = 0.32 + Math.sin(c.t * 0.13) * 0.1, R = 175000 - Math.min(c.t, 3) * 4000;
    S.cam.position.set(F.pos.x + Math.cos(a) * Math.cos(el) * R, F.pos.y + Math.sin(el) * R, F.pos.z + Math.sin(a) * Math.cos(el) * R); S.cam.lookAt(F.pos.x, F.pos.y, F.pos.z); S.cam.fov = 58; S.cam.updateProjectionMatrix();
    G.post.ship.scene = null;
    if (c.t > c.dur) K.endCine();
  }
  window.addEventListener('keydown', e => { if (K.cine && (e.code === 'Escape' || e.code === 'KeyO' || e.code === 'Enter')) { e.preventDefault(); K.endCine(); } }, true);
  document.addEventListener('mousedown', e => { if (K.cine && e.button === 0) K.endCine(); }, true);

  // ---------------------------------------------------------------
  // 4 · EXPLOTAR PLANETAS Y NAVES
  // ---------------------------------------------------------------
  const tex = {};
  function T() {
    if (tex.fire) return tex;
    tex.fire = radialTex(128, [[0, 'rgba(255,255,235,1)'], [0.25, 'rgba(255,200,100,0.9)'], [0.6, 'rgba(255,90,20,0.45)'], [1, 'rgba(120,30,0,0)']]);
    tex.flash = radialTex(128, [[0, 'rgba(255,250,235,1)'], [0.3, 'rgba(255,230,160,0.55)'], [1, 'rgba(255,200,100,0)']]);
    tex.halo = radialTex(128, [[0, 'rgba(255,230,150,0.9)'], [0.4, 'rgba(255,190,80,0.35)'], [1, 'rgba(255,150,40,0)']]);
    return tex;
  }
  function addSprite(scene, map, pos, size, color, life, o) {
    o = o || {}; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: color || 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 1 }));
    m.position.copy(pos); m.scale.setScalar(size * 0.2); m.frustumCulled = false; scene.add(m);
    const v = o.vel ? o.vel.clone() : null; let t = 0;
    K.fx.push({ update(dt) { t += dt; const k = t / life; if (k >= 1) { scene.remove(m); m.material.dispose(); return false; } if (v) m.position.addScaledVector(v, dt); m.scale.setScalar(size * (0.2 + 0.8 * Math.min(1, k * (o.fast || 2.5))) * (1 + (o.grow || 0) * k)); m.material.opacity = (o.a0 || 1) * (1 - k) * (1 - k * 0.2); return true; } });
    return m;
  }
  const grave = (p, rec) => { K.grave[p.id] = { p, idx: PLANETS.indexOf(p) }; };
  function unregister(p) {
    const i = PLANETS.indexOf(p); if (i >= 0) PLANETS.splice(i, 1); delete PLANET_BY_ID[p.id];
    const ini = G.war && G.war.INITIAL; if (ini) { const k = ini.indexOf(p.id); if (k >= 0) ini.splice(k, 1); }   // un frente borrado ya no cuenta para la batalla final
    if (G.war && G.war.S && G.war.S.stat) delete G.war.S.stat[p.id];
    if (UI.promptPlanet === p) UI.hidePrompt(); if (G.declined) delete G.declined[p.id];
    delete K.S.faith[p.id];
  }
  K.protectedWhy = function (p) {
    if (G.war && G.war.S && G.war.S.final && G.war.S.final.pid === p.id) return 'Se libra la batalla final de la guerra en este mundo: ni Ephtor puede apagarla aún.';
    if (G.world && G.world.kind === 'planet' && G.world.def === p && (G.busy || G.hyper)) return 'Espera a que termine la transición.';
    return null;
  };
  K.explodePlanet = async function (p) {
    if (!K.on || !p || p._boom) return false; const why = K.protectedWhy(p); if (why) { UI.toast(why, 3600); return false; }
    p._boom = true; K.closeMenu && K.closeMenu(true);
    const inside = G.world && G.world.kind === 'planet' && G.world.def === p;
    if (inside) { UI.toast('El suelo tiembla: Ephtor ha decidido el fin de ' + p.name.toUpperCase() + '…', 4200); G.fx.flash(1, 0.5, 0.2, 0.5); A.play('boom'); await sleepMs(2800); await G.leaveWorldToSpace(); await sleepMs(500); }
    const custom = !!p.custom;
    if (custom) { K.S.planets = K.S.planets.filter(x => x.id !== p.id); } else { K.S.destroyed[p.id] = p.name; grave(p); }
    unregister(p);
    if (G.loc === 'space' && p.obj && p.pos.distanceTo(F.pos) < 900000) blast(p); else { G.space.removePlanet(p); UI.toast(p.name.toUpperCase() + ' ha sido destruido.', 4200); }
    return true;
  };
  function blast(p) {
    const S = G.space, sc = S.scene, R = p.R, c = p.pos.clone(), t = T(); let tt = 0, phase = 0;
    UI.toast('EPHTOR extiende su mirada… ' + p.name.toUpperCase() + ' EXPLOTA', 5200); A.play('warp');
    const debris = [], geo = new THREE.IcosahedronGeometry(1, 0), col = C(p.view.b), col2 = C(p.view.c);
    const shock = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.7, 0.7), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })); shock.position.copy(c); shock.visible = false; shock.frustumCulled = false; sc.add(shock);
    const glow = addSprite(sc, t.halo, c, R * 4, 0xffffff, 1.6, { a0: 0.0 }); glow.material.opacity = 0;
    const dm = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.4), toneMapped: false }), dm2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.3, 0.4), toneMapped: false });
    K.fx.push({
      update(dt) {
        tt += dt;
        if (phase === 0) {            // tiembla y se calienta
          const k = Math.min(1, tt / 1.7); if (p.obj) { p.obj.position.set(c.x + (Math.random() - 0.5) * R * 0.02 * k, c.y + (Math.random() - 0.5) * R * 0.02 * k, c.z + (Math.random() - 0.5) * R * 0.02 * k); p.obj.scale.setScalar(1 + k * 0.05); }
          if (p.meshes) p.meshes.mat.uniforms.uA.value.lerp(new THREE.Color(3, 0.9, 0.2), dt * 1.3);
          glow.material.opacity = k * 0.8; glow.scale.setScalar(R * 2.5 * (1 + k)); const d = F.pos.distanceTo(c); if (d < R * 9) F.shake = Math.max(F.shake || 0, 0.25 * k);
          if (tt > 1.7) { phase = 1; tt = 0; boom(); } return true;
        }
        if (phase === 1) {
          const k = tt / 7; shock.visible = true; shock.scale.setScalar(R * (1 + 9 * Math.sqrt(k))); shock.material.opacity = 0.55 * (1 - k) * (1 - k);
          debris.forEach(d => { d.m.position.addScaledVector(d.v, dt); d.v.multiplyScalar(Math.exp(-dt * 0.18)); d.m.rotation.x += d.r * dt; d.m.rotation.y += d.r * 0.7 * dt; d.m.scale.setScalar(d.s * (1 - Math.max(0, k - 0.6) / 0.4)); });
          glow.material.opacity = Math.max(0, 0.8 * (1 - k * 2)); if (k >= 1) { phase = 2; cleanup(); return false; }
        }
        return true;
      }
    });
    function boom() {
      if (p.obj) { p.obj.visible = false; } if (p.twinObj) p.twinObj.visible = false;
      G.fx.flash(1, 0.85, 0.5, 0.7); A.play('boom'); A.noiseBurst && A.noiseBurst(1.8, 0.7, 'lowpass', 500, 40); const d = F.pos.distanceTo(c); F.shake = Math.max(F.shake || 0, d < R * 12 ? 0.9 : 0.35);
      if (d < R * 14) { _v.copy(F.pos).sub(c).normalize(); F.vel.addScaledVector(_v, 380 * (1 - d / (R * 14)) + 40); }
      addSprite(sc, t.flash, c, R * 16, 0xffffff, 1.2, { a0: 1, fast: 6 }); addSprite(sc, t.fire, c, R * 9, 0xffffff, 3.2, { a0: 1, grow: 1.6 });
      for (let i = 0; i < 16; i++) { const a = Math.random() * TAU, e = (Math.random() - 0.5) * 2.2; _v.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); addSprite(sc, t.fire, c.clone().addScaledVector(_v, R * Math.random() * 0.9), R * (2.4 + Math.random() * 2), new THREE.Color(1, 0.55 + Math.random() * 0.4, 0.25), 2.6 + Math.random() * 2.6, { a0: 0.9, vel: _v.clone().multiplyScalar(R * (0.18 + Math.random() * 0.3)), grow: 1.2 }); }
      for (let i = 0; i < 90; i++) { const a = Math.random() * TAU, e = (Math.random() - 0.5) * 3, dir = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), s = R * (0.03 + Math.random() * 0.1), m = new THREE.Mesh(geo, i % 5 === 0 ? dm2 : dm); m.position.copy(c).addScaledVector(dir, R * (0.2 + Math.random() * 0.75)); m.scale.setScalar(s); m.frustumCulled = false; sc.add(m); debris.push({ m, v: dir.clone().multiplyScalar(R * (0.1 + Math.random() * 0.45)), r: (Math.random() - 0.5) * 3, s }); }
      setTimeout(() => UI.toast(p.name.toUpperCase() + ' ha dejado de existir.', 4800), 900);
    }
    function cleanup() { sc.remove(shock); shock.geometry.dispose(); shock.material.dispose(); debris.forEach(d => sc.remove(d.m)); geo.dispose(); dm.dispose(); dm2.dispose(); S.removePlanet(p); }
  }
  // destrucción silenciosa (al cargar una partida)
  function silentDestroy(p) { unregister(p); grave(p); G.space.removePlanet(p); }
  function revive(id) {
    const g = K.grave[id]; if (!g) return; delete K.grave[id]; const p = g.p; p._boom = false; PLANETS.splice(Math.min(g.idx < 0 ? PLANETS.length : g.idx, PLANETS.length), 0, p); PLANET_BY_ID[id] = p; G.space.addPlanet(p);
    if (G.war && G.war.DEFAULT[id] === 'war' && !G.war.INITIAL.includes(id)) G.war.INITIAL.push(id);
  }

  K.explodeShips = function (R) {
    if (!K.on) return 0; R = R || 400000; const n = G.shipWeap && G.shipWeap.annihilate ? G.shipWeap.annihilate(R) : 0;
    K.closeMenu && K.closeMenu(true);
    if (n) { UI.toast(n === 1 ? 'Una nave ha estallado con solo mirarla.' : n + ' naves estallan a tu paso.', 3600); G.fx.flash(1, 0.9, 0.6, 0.35); } else UI.toast('No hay naves a la vista.', 2200);
    return n;
  };

  // ---------------------------------------------------------------
  // 5 · RAYOS Y FULMINAR
  // ---------------------------------------------------------------
  const bolts = [];
  function lightning(w, pos) {
    const sc = w.scene, g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.4, 2.1), toneMapped: false, transparent: true });
    let prev = pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 8, 130, (Math.random() - 0.5) * 8)); const N = 9;
    for (let i = 1; i <= N; i++) {
      const k = i / N, p = i === N ? pos.clone() : new THREE.Vector3(pos.x + (Math.random() - 0.5) * 14 * (1 - k), pos.y + 130 * (1 - k), pos.z + (Math.random() - 0.5) * 14 * (1 - k));
      const len = prev.distanceTo(p), m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 1, 5), mat); m.position.copy(prev).add(p).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), _v.copy(p).sub(prev).normalize()); m.scale.set(1, len, 1); g.add(m); prev = p;
    }
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T().halo, color: new THREE.Color(1.5, 1.3, 0.75), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); gl.position.copy(pos).add(new THREE.Vector3(0, 2.5, 0)); const cd0 = Math.hypot(pos.x - (Pl.where === 'outside' ? Pl.worldPos.x : F.pos.x), pos.z - (Pl.where === 'outside' ? Pl.worldPos.z : F.pos.z)), gs = clamp(1.5 + cd0 * 0.35, 3, 14); gl.scale.set(gs, gs, 1); g.add(gl); sc.add(g); let t = 0;   // destello (sin luces dinámicas: cada luz nueva recompila todos los materiales)
    bolts.push({ update(dt) { t += dt; gl.material.opacity = Math.max(0, 1 - t / 0.4); gl.scale.setScalar(gs * (1 + t * 1.6)); mat.opacity = Math.max(0, 1 - t / 0.35); if (t > 0.4) { sc.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); mat.dispose(); gl.material.dispose(); return false; } return true; } });
    A.noiseBurst && A.noiseBurst(0.5, 0.35, 'lowpass', 1200, 80); A.play('boom');
    if (w.life && w.life.sparks) w.life.sparks.burst(pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xfff0a0, 34);
    const d = Math.hypot(pos.x - (Pl.where === 'outside' ? Pl.worldPos.x : F.pos.x), pos.z - (Pl.where === 'outside' ? Pl.worldPos.z : F.pos.z)); if (d < 150) { F.shake = Math.max(F.shake || 0, 0.25); G.fx.flash(1, 0.95, 0.7, 0.06 * (1 - d / 150)); }
  }
  function killNpc(n) {
    const w = G.world; if (!w || n.dead) return false; lightning(w, n.pos.clone());
    n.hp = 0; n.dead = 0.01; n.scared = 0; n.talking = false; if (G.dialogue && G.dialogue.cur && G.dialogue.cur.ref === n) G.dialogue.close();
    if (G.social) G.social.onDeath(n); if (w.life) w.life.alarm(n.pos, 60, true); return true;
  }
  function lookDir() { const cam = G.world.cam; return { o: cam.position, d: _v2.set(0, 0, -1).applyQuaternion(cam.quaternion).clone() }; }
  function pickNpc() {
    const w = G.world; if (!w || !w.life || Pl.where !== 'outside') return null; const { o, d } = lookDir(); let best = null, ba = 0.09;
    for (const n of w.life.npcs) { if (n.dead || n.inside || !n.mesh.visible) continue; _v.set(n.pos.x, n.pos.y + (n.H || 1.7) * 0.5, n.pos.z).sub(o); const dist = _v.length(); if (dist > 260) continue; const a = Math.acos(clamp(_v.normalize().dot(d), -1, 1)); if (a < ba) { ba = a; best = n; } }
    return best;
  }
  document.addEventListener('mousedown', e => {
    if (e.button !== 0 || !In.locked || !K.on || G.busy || UI.dialogOpen) return;
    if (K.smiteMode) { const n = pickNpc(); if (n) killNpc(n); else if (G.world && Pl.where === 'outside') { const { o, d } = lookDir(); const t = 60; lightning(G.world, o.clone().addScaledVector(d, t).setY(G.world.heightAt(o.x + d.x * t, o.z + d.z * t))); } }
    else if (K.prophetMode) { const n = pickNpc(); if (n) { K.setProphet(G.world.def.id, n); K.setMode(null); } else UI.toast('Mira a un habitante y haz clic.', 1600); }
  }, true);
  K.setMode = function (m) {
    K.smiteMode = m === 'smite'; K.prophetMode = m === 'prophet'; let h = document.getElementById('cosmicHint');
    if (!m) { if (h) h.style.display = 'none'; return; }
    if (!h) { h = document.createElement('div'); h.id = 'cosmicHint'; document.body.appendChild(h); }
    h.style.display = 'block'; h.innerHTML = m === 'smite' ? '<b>MODO FULMINAR</b> · mira a un habitante y haz clic izquierdo para fulminarlo · <kbd>O</kbd> menú · <kbd>Q</kbd> salir' : '<b>ELEGIR PROFETA</b> · mira a un habitante y haz clic izquierdo · <kbd>Q</kbd> cancelar';
  };
  window.addEventListener('keydown', e => { if ((K.smiteMode || K.prophetMode) && e.code === 'KeyQ' && !e.repeat) K.setMode(null); }, true);
  K.canSmite = () => !!(K.on && G.world && G.world.life && Pl.where === 'outside');
  K.smiteAll = function (radius) {
    const w = G.world; if (!K.on || !w || !w.life) { UI.toast('Solo puedes fulminar habitantes estando en un mundo.', 2600); return 0; }
    K.closeMenu && K.closeMenu(true); const c = Pl.where === 'outside' ? Pl.worldPos : F.pos, list = w.life.npcs.filter(n => !n.dead && Math.hypot(n.pos.x - c.x, n.pos.z - c.z) < (radius || 99999));
    list.forEach((n, i) => setTimeout(() => { if (G.world === w) killNpc(n); }, i < 40 ? i * 90 : 3600)); if (list.length) UI.toast('Ephtor fulmina a ' + list.length + (list.length === 1 ? ' habitante.' : ' habitantes.'), 3600); else UI.toast('No hay habitantes a la vista.', 2200); return list.length;
  };
  K.annihilate = function (p, undo) {
    if (!K.on || !p) return; K.closeMenu && K.closeMenu(true);
    if (undo) { delete K.S.depop[p.id]; UI.toast('La vida vuelve a brotar en ' + p.name + ' (tras salir y volver a entrar).', 3600); return; }
    K.S.depop[p.id] = true; delete K.S.faith[p.id]; UI.toast('Ephtor borra a todos los habitantes de ' + p.name.toUpperCase() + '.', 4200); A.play('boom');
    if (G.world && G.world.kind === 'planet' && G.world.def === p) { const w = G.world; w.life && w.life.npcs.slice().forEach((n, i) => setTimeout(() => { if (G.world === w) killNpc(n); }, Math.min(i, 40) * 90)); }
  };

  // ---------------------------------------------------------------
  // 6 · LA RELIGIÓN DE EPHTOR
  // ---------------------------------------------------------------
  const popOf = p => 600000 + (hashStr(p.id) % 7400000);
  K.popOf = popOf;
  K.faithOf = () => { const w = G.world; if (!K.on || !w || w.kind !== 'planet') return null; const f = K.S.faith[w.def.id]; return f && f.pct > 0 ? f : null; };
  K.mapLine = p => { const f = K.S.faith[p.id]; if (K.S.depop[p.id]) return '<dt>VIDA</dt><dd style="color:#ff8a8a">Aniquilada por Ephtor</dd>'; if (!f || f.pct <= 0) return ''; return `<dt>FE EN EPHTOR</dt><dd>${Math.round(f.pct)} % · ${(popOf(p) * f.pct / 100 / 1e6).toFixed(1)} M fieles${f.prophet ? ' · profeta: ' + f.prophet : ''}</dd>`; };
  K.setProphet = function (pid, npc) {
    const p = PLANET_BY_ID[pid]; if (!p) return; const f = K.S.faith[pid] = K.S.faith[pid] || { pct: 0, prophet: null, t: 0 };
    const name = npc ? npc.name : makeName(mulberry32(hashStr(pid) + (K.S.seq++)));
    f.prophet = name; f.pct = Math.max(f.pct, 3); f.t = 0;
    if (npc) { markProphet(npc); }
    UI.toast(name + ' es ahora el PROFETA DE EPHTOR en ' + p.name + '. Su voz esparcirá la fe de mundo en mundo.', 6000); A.play('ok'); G.fx.flash(1, 0.9, 0.5, 0.25);
    return name;
  };
  K.chooseProphet = function (p) {
    if (!K.on) return; K.closeMenu && K.closeMenu(true);
    if (G.world && G.world.kind === 'planet' && G.world.def === p && Pl.where === 'outside' && !K.S.depop[p.id]) { K.setMode('prophet'); return; }
    if (!p.species) { UI.toast(p.name + ' está deshabitado: no hay a quién elegir.', 3000); return; }
    if (K.S.depop[p.id]) { UI.toast('No queda nadie vivo en ' + p.name + '.', 3000); return; }
    K.setProphet(p.id, null);
  };
  function markProphet(n) {
    if (n.prophet) return; n.prophet = true;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T().halo, color: new THREE.Color(2.2, 1.7, 0.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    s.scale.set(2.6, 2.6, 1); s.position.set(0, (n.H || 1.8) / (n.mesh.scale.y || 1) + 0.9, 0); n.mesh.add(s); n._aura = s;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 0.8), toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.copy(s.position).add(new THREE.Vector3(0, -0.25, 0)); n.mesh.add(ring); n._halo = ring;
  }
  const SERMON = ['Ephtor ve cada grano de polvo de este mundo. ¡Arrepiéntete y mira hacia arriba!', 'Un ojo dorado nos creó y otro nos juzgará. ¡Ephtor es la medida de todo!', 'No temáis a las estrellas: Ephtor es más grande que todas ellas juntas.', '¡Hermanos! El que crea y destruye nos ha tocado. Compartid su nombre.', 'Quien confía en Ephtor no teme al Consejo, ni al Clan, ni a la noche.'];
  const DEVOUT = ['¡Alabado sea Ephtor! Su ojo dorado vela por nosotros.', 'Rezo a Ephtor cada amanecer. Nos dio un profeta y un propósito.', 'Ephtor es grande como tres mundos. Eso dicen los profetas, y yo lo creo.'];
  const CURIOUS = ['He oído hablar de Ephtor… dicen que es un ojo dorado, enorme. No sé si creerlo.', 'Mi vecino reza a un tal Ephtor. A mí me da curiosidad.', 'Ephtor… ¿el que crea y destruye? Suena aterrador y hermoso.'];
  K.npcHook = function (n, text) {
    const w = G.world; if (!K.on && !K.S.faith[w && w.def && w.def.id]) return null; if (!w || w.kind !== 'planet') return null;
    const f = K.S.faith[w.def.id], asks = has(text, 'ephtor', 'religion', 'profeta', 'rezar', 'culto', 'ojo dorado', 'creencia', 'tu dios', 'divin');
    if (n.prophet) { if (K.on && !K.S.inc && has(text, 'hola', 'saludo', 'quien eres') && Math.random() < 0.5) return { text: '¡Mi señor Ephtor! Tu profeta te escucha. Mi voz es tuya.' }; if (asks || Math.random() < 0.55) return { text: SERMON[(Math.random() * SERMON.length) | 0] }; return null; }
    if (!f || f.pct <= 0) { if (asks && has(text, 'ephtor')) return { text: 'Ephtor… no conozco ese nombre. ¿Es un viajero?' }; return null; }
    if (asks) return { text: f.pct >= 50 ? DEVOUT[(Math.random() * DEVOUT.length) | 0] : CURIOUS[(Math.random() * CURIOUS.length) | 0] };
    if (f.pct >= 70 && Math.random() < 0.25) return { text: DEVOUT[(Math.random() * DEVOUT.length) | 0] };
    return null;
  };
  // monumento: un pequeño ojo dorado flotando sobre un pilar en cada aldea con fe
  function monument(w, v) {
    const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 0.8, roughness: 0.3, emissive: 0x402800, emissiveIntensity: 0.6 });
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.8, 5, 8), gold); pil.position.y = 2.5; g.add(pil);
    const eye = new THREE.Group(); eye.position.y = 7.4; g.add(eye);
    const sc = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 16), new THREE.MeshStandardMaterial({ color: 0xf4f0e0, emissive: 0x806a30, emissiveIntensity: 0.5 })); eye.add(sc);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(1.52, 32, 16, Math.PI / 2 - 0.6, 1.2, Math.PI / 2 - 0.6, 1.2), new THREE.MeshBasicMaterial({ map: eyeTexture('#ffd873'), transparent: true, toneMapped: false })); eye.add(iris);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.3, 0.8), toneMapped: false })); eye.add(ring);
    const y = w.heightAt(v.cx + 5, v.cz + 3); g.position.set(v.cx + 5, y, v.cz + 3); w.group.add(g); return { g, eye, ring };
  }
  function worldTick(dt, t) {
    const w = G.world; if (!w || w.kind !== 'planet' || !w.life) return; const f = K.S.faith[w.def.id];
    if (!f) return; K._wt = (K._wt || 0) + dt; if (K._wt < 1.2) { monumentsAnim(w, t); return; } K._wt = 0;
    // el profeta: un habitante concreto con aura
    if (f.prophet) { let n = w.life.npcs.find(x => x.prophet && !x.dead); if (!n) { n = w.life.npcs.find(x => x.name === f.prophet && !x.dead) || (f.pct > 0 ? w.life.npcs.find(x => !x.dead && x.role !== 'niño' && !x.inside) : null); if (n) { if (n.name !== f.prophet) n.name = f.prophet; markProphet(n); } } }
    // monumentos
    if (f.pct >= 25) { w._mon = w._mon || new Map(); for (const [id, v] of w.life.vpos) if (!w._mon.has(id)) w._mon.set(id, monument(w, v)); }
    monumentsAnim(w, t);
  }
  function monumentsAnim(w, t) { if (w._mon) for (const m of w._mon.values()) { m.eye.rotation.y = t * 0.6; m.ring.rotation.x = t * 0.8; } if (w.life) for (const n of w.life.npcs) if (n.prophet && n._halo) { n._halo.rotation.z += 0.04; n._aura.material.opacity = 0.7 + 0.3 * Math.sin(t * 3); } }
  let faithT = 0;
  function faithTick(dt) {
    if (!K.on) return; faithT += dt; if (faithT < 1) return; const d = faithT; faithT = 0;
    for (const id of Object.keys(K.S.faith)) {
      const f = K.S.faith[id], p = PLANET_BY_ID[id]; if (!p) { delete K.S.faith[id]; continue; }
      f.pct = Math.min(100, f.pct + d * (f.prophet ? 0.3 : 0.12)); f.t = (f.t || 0) + d;
      if (f.pct >= 35 && f.t > 50) {
        f.t = 0; let best = null, bd = 1e12;
        for (const q of PLANETS) { if (q === p || !q.species || K.S.faith[q.id] || K.S.depop[q.id]) continue; const dd = q.pos.distanceTo(p.pos); if (dd < bd) { bd = dd; best = q; } }
        if (best) { K.S.faith[best.id] = { pct: 2, prophet: makeName(mulberry32(hashStr(best.id) + 5)), t: 0, auto: true }; UI.toast('La fe de Ephtor llega a ' + best.name.toUpperCase() + ': un nuevo profeta, ' + K.S.faith[best.id].prophet + ', predica allí.', 6000); }
      }
    }
  }
  K.totals = function () { let believers = 0, planets = 0; for (const id of Object.keys(K.S.faith)) { const p = PLANET_BY_ID[id]; if (p) { believers += popOf(p) * K.S.faith[id].pct / 100; planets++; } } return { believers, planets }; };

  // ---------------------------------------------------------------
  // 7 · CREAR PLANETAS Y DIMENSIONES (definiciones; el formulario está en cosmic_ui.js)
  // ---------------------------------------------------------------
  const GLOWY = ['glowFlower', 'starFlower', 'lichen', 'glassTree', 'crystalSpire', 'kelp', 'bulb'];
  K.cfgFromSpec = function (sp, kind) {
    const cfg = {
      terrain: { shape: sp.shape, A: +sp.A, S: sp.S || 0.003, water: sp.water ? (sp.waterLevel != null ? sp.waterLevel : 0) : -1e4 }, grav: +sp.grav, day: +sp.day || 15,
      ground: sp.ground.slice(), sky: sp.sky.slice(), fog: [sp.fogC, +sp.fogD], sun: sp.sun, villageP: 0.8,
      flora: sp.flora.filter(f => f.t && f.t !== 'none').map(f => ({ t: f.t, c: [f.c1, f.c2], d: 1.1, s: 1.25, glow: GLOWY.includes(f.t) ? 0.8 : 0.1 })),
      arch: { k: sp.arch.k, c: [sp.arch.c1, sp.arch.c2], glow: sp.arch.glow },
      fauna: sp.fauna.filter(f => f.k && f.k !== 'none').map(f => ({ k: f.k, c: f.c, s: 1.2, n: +f.n || 4, glow: 0.3, hostile: f.hostile ? 1 : 0 }))
    };
    if (sp.water) cfg.water = { c: sp.wc[0], c2: sp.wc[1], foam: true };
    if (sp.lava) { cfg.terrain.lava = -6; cfg.lava = { c: sp.lc[0], c2: sp.lc[1] }; }
    if (sp.fixedTime != null) cfg.fixedTime = +sp.fixedTime;
    if (sp.cloud != null && kind === 'dim') cfg.cloud = +sp.cloud;
    if (kind === 'dim' && sp.fx && sp.fx !== 'none') cfg.fx = sp.fx;
    if (!sp.pop) cfg.noVillage = true;
    return cfg;
  };
  const speciesOf = sp => ({ name: sp.sp.name, h: +sp.sp.h, w: 0.9, skin: sp.sp.skin, eye: sp.sp.eye, ex: sp.sp.robe ? ['robe'] : [], cloth: sp.sp.cloth, pitch: +sp.sp.pitch });
  const loreOf = (sp, nm) => [`Este mundo nació de la voluntad de ${EPHTOR.name}. Nadie sabe por qué, pero lo agradecemos.`, `Los ${sp.sp.name} no recordamos un tiempo anterior a ${nm}.`, `A veces el cielo parpadea: dicen que es el ojo dorado que nos creó.`];
  const kindName = (list, k) => { const x = list.find(a => a[0] === k); return x ? x[1] : k; };
  K.planetDef = function (sp, id, pos, idx) {
    const cfg = K.cfgFromSpec(sp, 'planet'), pre = K.PRESETS && K.PRESETS[sp.preset];
    const view = { a: sp.water ? sp.wc[0] : sp.ground[0], b: sp.ground[1], c: sp.lava ? sp.lc[0] : sp.ground[2], cloud: +sp.cloud, atmos: sp.atmos, rings: !!sp.rings, sea: !!sp.water, lava: !!sp.lava };
    const fl = sp.flora.filter(f => f.t !== 'none').map(f => kindName(K.FLORA, f.t)), fa = sp.fauna.filter(f => f.k !== 'none').map(f => kindName(K.FAUNA, f.k));
    return {
      id, n: 100 + idx, name: sp.name, tipo: 'Mundo creado por Ephtor · ' + (pre ? pre.label : 'a medida'), R: +sp.R, pos, custom: true, spec: sp, cfg, view,
      fauna: fa.length ? 'Criaturas ' + fa.join(' y ').toLowerCase() + '.' : 'Ninguna criatura visible.', hab: sp.pop ? `Los ${sp.sp.name}, creados por Ephtor.` : 'Deshabitado.',
      arq: sp.pop ? 'Construcciones ' + kindName(K.ARCH, sp.arch.k).toLowerCase() + '.' : 'Sin construcciones.', flora: fl.length ? fl.join(', ') + '.' : 'Sin vegetación.', esp: `Fue creado por EPHTOR con gravedad ${(+sp.grav).toFixed(2)} G y días de ${sp.day} minutos.`,
      species: sp.pop ? speciesOf(sp) : null, lore: sp.pop ? loreOf(sp, sp.name) : []
    };
  };
  K.dimDef = function (sp, id) {
    return { id, name: sp.name.toUpperCase(), tipo: 'Dimensión creada por Ephtor', color: sp.color, R: 0, custom: true, spec: sp, desc: sp.desc || 'Una dimensión nacida de la voluntad de Ephtor.', species: sp.pop ? speciesOf(sp) : null, lore: sp.pop ? loreOf(sp, sp.name) : [] };
  };
  function placeNew(R) {
    const fwd = _v.set(-Math.sin(F.yaw) * Math.cos(F.pitch), Math.sin(F.pitch), -Math.cos(F.yaw) * Math.cos(F.pitch)).clone(), r = mulberry32(Date.now() & 0xffff);
    if (G.loc === 'space') return F.pos.clone().addScaledVector(fwd, Math.max(24000, R * 7));
    for (let i = 0; i < 300; i++) { const a = r() * TAU, d = 30000 + Math.pow(r(), 0.7) * 300000, pos = new THREE.Vector3(Math.cos(a) * d, (r() - 0.5) * 60000, Math.sin(a) * d); if (!PLANETS.some(q => q.pos.distanceTo(pos) < 62000)) return pos; }
    return new THREE.Vector3(60000, 0, 60000);
  }
  function addPlanetDef(def, grow) {
    PLANETS.push(def); PLANET_BY_ID[def.id] = def; G.space.addPlanet(def); if (G.war && G.war.S) G.war.S.stat[def.id] = 'neutral';
    if (grow && def.obj) { def.obj.scale.setScalar(0.02); let t = 0; K.fx.push({ update(dt) { t += dt; const k = Math.min(1, t / 3.5); if (def.obj) def.obj.scale.setScalar(0.02 + 0.98 * (1 - Math.pow(1 - k, 3))); return k < 1; } }); }
  }
  K.createPlanet = function (sp, id, pos) {
    if (!K.on && !id) return null; const edit = !!id; let idx;
    if (edit) { const old = PLANET_BY_ID[id]; if (old) { pos = old.pos.clone(); idx = old.n - 100; if (G.world && G.world.def === old) { UI.toast('Sal al espacio antes de remodelar este planeta.', 3000); return null; } G.space.removePlanet(old); const i = PLANETS.indexOf(old); if (i >= 0) PLANETS.splice(i, 1); delete PLANET_BY_ID[id]; } }
    id = id || 'ephp' + (++K.S.seq) + '_' + slug(sp.name); idx = idx != null ? idx : K.S.seq; pos = pos || placeNew(+sp.R);
    const def = K.planetDef(sp, id, pos, idx); addPlanetDef(def, G.loc === 'space' && !edit);
    const rec = { id, spec: sp, pos: [pos.x, pos.y, pos.z] }, j = K.S.planets.findIndex(x => x.id === id); if (j >= 0) K.S.planets[j] = rec; else K.S.planets.push(rec);
    if (!edit || true) { G.fx.flash(1, 0.95, 0.7, 0.4); A.play('portal'); }
    UI.toast((edit ? 'Remodelado: ' : 'EPHTOR CREA ') + def.name.toUpperCase() + (G.loc === 'space' && !edit ? ' · justo delante de ti' : ' · mira el mapa (M)'), 5200);
    return def;
  };
  K.createDim = function (sp, id) {
    const edit = !!id; id = id || 'ephd' + (++K.S.seq) + '_' + slug(sp.name);
    const def = K.dimDef(sp, id), old = DIM_BY_ID[id];
    DIM_CFG[id] = K.cfgFromSpec(sp, 'dim');
    if (old) { const i = DIMENSIONS.indexOf(old); DIMENSIONS[i] = def; } else DIMENSIONS.push(def); DIM_BY_ID[id] = def;
    const rec = { id, spec: sp }, j = K.S.dims.findIndex(x => x.id === id); if (j >= 0) K.S.dims[j] = rec; else K.S.dims.push(rec);
    const w = G.world; if (w && w.kind === 'liminal' && w.dims && w.dims.portals.length && !old) w.dims.addPortal(def, DIMENSIONS.length - 1);
    G.fx.flash(0.8, 0.6, 1, 0.4); A.play('portal');
    UI.toast((edit ? 'Remodelada: ' : 'EPHTOR CREA LA DIMENSIÓN ') + def.name + ' · cruza desde el Liminal Space o el mapa (M → DIMENSIONES)', 6000);
    return def;
  };
  K.deleteDim = function (id) {
    const d = DIM_BY_ID[id]; if (!d || !d.custom) return; if (G.world && G.world.def.id === id) { UI.toast('Sal de esta dimensión antes de borrarla.', 3000); return; }
    DIMENSIONS.splice(DIMENSIONS.indexOf(d), 1); delete DIM_BY_ID[id]; delete DIM_CFG[id]; K.S.dims = K.S.dims.filter(x => x.id !== id);
    const w = G.world; if (w && w.dims) { const i = w.dims.portals.findIndex(p => p.d === d); if (i >= 0) { const p = w.dims.portals[i]; w.scene.remove(p.g); w.dims.portals.splice(i, 1); const k = w.interacts.findIndex(x => typeof x.label === 'function' && x.label() === 'Cruzar a ' + d.name); if (k >= 0) w.interacts.splice(k, 1); } }
    UI.toast('La dimensión ' + d.name + ' se disuelve.', 3500);
  };

  // ---------------------------------------------------------------
  // 8 · GUARDADO
  // ---------------------------------------------------------------
  K.exportState = () => JSON.parse(JSON.stringify(K.S));
  K.importState = function (s) {
    s = Object.assign(fresh(), s || {}); const old = K.S;
    // 1) planetas originales destruidos / resucitados
    Object.keys(K.grave).forEach(id => { if (!s.destroyed[id]) revive(id); });
    // 2) lo creado: lo que ya no está, fuera
    old.planets.forEach(r => { if (!s.planets.some(x => x.id === r.id)) { const p = PLANET_BY_ID[r.id]; if (p) { unregister(p); G.space.removePlanet(p); } } });
    old.dims.forEach(r => { if (!s.dims.some(x => x.id === r.id)) { const d = DIM_BY_ID[r.id]; if (d) { DIMENSIONS.splice(DIMENSIONS.indexOf(d), 1); delete DIM_BY_ID[r.id]; delete DIM_CFG[r.id]; } } });
    K.S = Object.assign(fresh(), { faith: s.faith, destroyed: s.destroyed, depop: s.depop, seq: s.seq, ascended: s.ascended, inc: s.inc || null });
    Object.keys(s.destroyed).forEach(id => { const p = PLANET_BY_ID[id]; if (p) silentDestroy(p); });
    s.planets.forEach(r => { const ex = PLANET_BY_ID[r.id]; if (ex && JSON.stringify(ex.spec) === JSON.stringify(r.spec)) { K.S.planets.push(r); if (G.war && G.war.S) G.war.S.stat[r.id] = 'neutral'; return; } if (ex) { unregister(ex); G.space.removePlanet(ex); } const pos = new THREE.Vector3(r.pos[0], r.pos[1], r.pos[2]); const def = K.planetDef(r.spec, r.id, pos, (+String(r.id).match(/^ephp(\d+)/) || [0, 1])[1] || 1); addPlanetDef(def, false); K.S.planets.push(r); });
    s.dims.forEach(r => { const def = K.dimDef(r.spec, r.id); DIM_CFG[r.id] = K.cfgFromSpec(r.spec, 'dim'); const i = DIMENSIONS.findIndex(x => x.id === r.id); if (i >= 0) DIMENSIONS[i] = def; else DIMENSIONS.push(def); DIM_BY_ID[r.id] = def; K.S.dims.push(r); });
    K.on = !!s.ascended; K.quiz = null; K.setMode(null); K.badge();
    if (K.on) ENTITIES.forEach(e => { G.perm[e.id] = true; });
  };
  K.reset = function () { K.importState(null); K.cine = null; };

  // ---------------------------------------------------------------
  // 9 · BUCLE
  // ---------------------------------------------------------------
  let tm = 0;
  K.update = function (dt) {
    tm += dt;
    for (let i = K.fx.length - 1; i >= 0; i--) if (!K.fx[i].update(dt)) K.fx.splice(i, 1);
    for (let i = bolts.length - 1; i >= 0; i--) if (!bolts[i].update(dt)) bolts.splice(i, 1);
    if (!K.on && !Object.keys(K.S.faith).length) return;
    faithTick(dt); worldTick(dt, tm); liminalTick(dt, tm); syncBody(dt, tm);
    if (K.on) invariants(dt);
    if (K.cine) cineTick(dt);
  };

  // ---------------------------------------------------------------
  // 10 · ENTIDAD: sin nave ni robot, navegación libre
  // ---------------------------------------------------------------
  // en el espacio flotas tú solo (modo paseo espacial sin traje ni nave); en los mundos caminas, sin nave a la vista
  K.toSpaceFree = function () {
    Pl.eva = true; Pl.where = 'outside'; Pl.seated = false; Pl.suit = false; Pl.lamp = false; Pl.weapon.drawn = false; Pl.onGround = false;
    Pl.spos.copy(F.pos); Pl.svel.set(0, 0, 0); Pl.yaw = F.yaw; Pl.pitch = F.pitch; F.state = 'flying'; F.vel.set(0, 0, 0);
    if (Ship.ext.parent) Ship.ext.parent.remove(Ship.ext);
    G.post.setScenes({ base: G.space.scene, baseCam: G.space.cam, ship: null });
  };
  K.footing = function (w) {
    let x = F.pos.x, z = F.pos.z; const h = w.heightAt(x, z);
    if (w.kind === 'liminal') { x = 0; z = 8; }
    else if ((w.waterLevel > -9000 && h < w.waterLevel + 0.4) || (w.lavaLevel > -9000 && h < w.lavaLevel + 1)) { const sp = w.findSpawn(x, z); x = sp.x; z = sp.z; }
    Pl.eva = false; Pl.where = 'outside'; Pl.seated = false; Pl.suit = false; Pl.lamp = false; Pl.weapon.drawn = false; Pl.onGround = true; Pl.vel.set(0, 0, 0); Pl.vy = 0;
    Pl.worldPos.set(x, w.groundY(x, z), z); Pl.pitch = 0; F.state = 'landed'; F.vel.set(0, 0, 0); F.pos.set(x, Pl.worldPos.y + 1.9, z);
    if (w.landedShip) w.removeLandedShip();
    G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null });
  };
  // gigante en los mundos: caminas con 60 veces tu estatura (ojos a ~100 m), pasas por encima de casas y colinas, y con ESPACIO/C subes o bajas
  K.GIANT = 60;
  K.walk = function (dt) {
    if (K.S.inc) { const c0 = G.world.cam; if (c0.far > 7000) { c0.near = 0.15; c0.far = 6000; c0.updateProjectionMatrix(); } updateOutside(dt); return; }   // encarnado: caminas como un campesino normal
    const w = G.world, k = c => !!In.keys[c], sens = 0.0022 * G.settings.sens;
    if (!G.dialogOpenLook) { Pl.yaw -= In.mdx * sens; Pl.pitch = clamp(Pl.pitch - In.mdy * sens, -1.45, 1.45); } In.mdx = In.mdy = 0;
    let fx = 0, fz = 0, fy = 0; if (k('KeyW')) fz += 1; if (k('KeyS')) fz -= 1; if (k('KeyA')) fx -= 1; if (k('KeyD')) fx += 1; if (k('Space')) fy += 1; if (k('ControlLeft') || k('KeyC')) fy -= 1;
    const len = Math.hypot(fx, fz) || 1; fx /= len; fz /= len; const sp = ((k('ShiftLeft') || k('ShiftRight')) ? 700 : 170) * Math.pow(w.grav || 1, -0.25);
    const sy = Math.sin(Pl.yaw), cy = Math.cos(Pl.yaw), wx = (-sy * fz + cy * fx) * sp, wz = (-cy * fz - sy * fx) * sp, e = Math.min(1, dt * 5);
    Pl.vel.x += (wx - Pl.vel.x) * e; Pl.vel.z += (wz - Pl.vel.z) * e; Pl.worldPos.x += Pl.vel.x * dt; Pl.worldPos.z += Pl.vel.z * dt;
    K._lift = clamp((K._lift || 0) + fy * 260 * dt, 0, 3000);
    const gh = Math.max(w.heightAt(Pl.worldPos.x, Pl.worldPos.z), w.waterLevel > -9000 ? w.waterLevel : -1e9, w.lavaLevel > -9000 ? w.lavaLevel : -1e9);
    Pl.worldPos.y += (gh + K._lift - Pl.worldPos.y) * Math.min(1, dt * 6); Pl.onGround = true; Pl.vy = 0; Pl.inWater = false; Pl.sprinting = false; Pl.eyeH = K.GIANT * 1.7;
    F.pos.set(Pl.worldPos.x, Pl.worldPos.y + 1.9, Pl.worldPos.z);
    const c = w.cam; if (c.far < 30000) { c.near = 3; c.far = 30000; c.updateProjectionMatrix(); }
    Pl.stepD = 0; Pl.bob = 0;
  };  K.fly = function (dt) {
    Pl.spos.copy(F.pos); Pl.svel.copy(F.vel);
    if (G.hyper) { Pl.yaw = F.yaw; Pl.pitch = F.pitch; In.mdx = In.mdy = 0; return; }
    const k = c => !!In.keys[c], sens = 0.0022 * G.settings.sens;
    if (!G.dialogOpenLook) { Pl.yaw -= In.mdx * sens; Pl.pitch = clamp(Pl.pitch - In.mdy * sens, -1.5, 1.5); } In.mdx = In.mdy = 0;
    const sy = Math.sin(Pl.yaw), cy = Math.cos(Pl.yaw), sp = Math.sin(Pl.pitch), cp = Math.cos(Pl.pitch);
    const fwd = _v.set(-sy * cp, sp, -cy * cp), right = _v2.set(cy, 0, -sy);
    let nd = 1e9; for (const p of PLANETS) nd = Math.min(nd, p.pos.distanceTo(Pl.spos) - p.R);
    const max = clamp(nd * 0.55, 250, 14000) * ((k('ShiftLeft') || k('ShiftRight')) ? 6 : 1);   // más lento junto a un mundo, vertiginoso en el vacío
    let fx = 0, fz = 0, fy = 0; if (k('KeyW')) fz += 1; if (k('KeyS')) fz -= 1; if (k('KeyA')) fx -= 1; if (k('KeyD')) fx += 1; if (k('Space')) fy += 1; if (k('ControlLeft') || k('KeyC')) fy -= 1;
    const tx = fwd.x * fz + right.x * fx, ty = fwd.y * fz + fy, tz = fwd.z * fz + right.z * fx, tl = Math.hypot(tx, ty, tz) || 1, any = fx || fz || fy;
    const m = any ? max / tl : 0, e = Math.min(1, dt * (any ? 2.4 : 1.6));
    Pl.svel.x += (tx * m - Pl.svel.x) * e; Pl.svel.y += (ty * m - Pl.svel.y) * e; Pl.svel.z += (tz * m - Pl.svel.z) * e;
    Pl.spos.addScaledVector(Pl.svel, dt);
    F.pos.copy(Pl.spos); F.vel.copy(Pl.svel); F.yaw = F.tyaw = Pl.yaw; F.pitch = F.tpitch = Pl.pitch; Pl.sprinting = false; Pl.vel.set(0, 0, 0);
    K._spd = Pl.svel.length(); K._nd = nd;
  };
  // ---------------------------------------------------------------
  // 11 · ENCARNAR: te vuelves un campesino de un planeta a tu elección
  // ---------------------------------------------------------------
  K.incarnate = async function (p) {
    if (!K.on || K.S.inc || !p || G.busy) return; K.closeMenu && K.closeMenu(true);
    if (!p.species || K.S.depop[p.id]) { UI.toast(p.name + ' no tiene habitantes en los que encarnar.', 3000); return; }
    const name = makeName(mulberry32((Date.now() & 0xffffff) + hashStr(p.id)));
    const place = w => {
      let best = null, bd = 1e12; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const v = w.villageAt(i, j); if (v) { const d = Math.hypot(v.cx - F.pos.x, v.cz - F.pos.z); if (d < bd) { bd = d; best = v; } } }
      const x = best ? best.cx + 9 : F.pos.x, z = best ? best.cz + 6 : F.pos.z, y = w.groundY(x, z);
      K.S.inc = { pid: p.id, name }; Pl.eva = false; Pl.where = 'outside'; Pl.seated = false; Pl.suit = false; Pl.lamp = false; Pl.weapon.drawn = false; Pl.onGround = true; Pl.vel.set(0, 0, 0); Pl.vy = 0; K._lift = 0;
      Pl.worldPos.set(x, y, z); Pl.yaw = best ? Math.atan2(-(best.cx - x), -(best.cz - z)) : Pl.yaw; Pl.pitch = 0; Pl.eyeH = 1.7; Pl.health = 100; F.state = 'landed'; F.vel.set(0, 0, 0); F.pos.set(x, y + 1.9, z);
      if (w.landedShip) w.removeLandedShip(); const c = w.cam; c.near = 0.15; c.far = 6000; c.updateProjectionMatrix(); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null });
      G.fx.flash(1, 0.9, 0.6, 0.5); A.play('ok');
      UI.toast('ENCARNAS: eres ' + name + ', campesino de ' + p.name + ' (' + p.species.name + '). Tus poderes duermen. Pulsa O para abandonar este cuerpo.', 8000);
    };
    if (G.world && G.world.kind === 'planet' && G.world.def === p) { place(G.world); return; }
    await enterWorld(p, 'planet', { quiet: true, then: place });
  };
  K.disincarnate = function () {
    if (!K.S.inc) return; const w = G.world; K.S.inc = null; K.closeMenu && K.closeMenu(true);
    if (w) { const c = w.cam; c.near = 3; c.far = 30000; c.updateProjectionMatrix(); }
    Pl.health = 100; G.fx.flash(1, 0.92, 0.6, 0.6); A.play('portal'); UI.toast('Abandonas el cuerpo: vuelves a ser EPHTOR, gigante.', 4500);
  };  let bt = 0;
  function invariants(dt) {
    if (G.busy || G.state !== 'play' || G.hyper) return;
    Bot.obj.visible = false; Pl.weapon.drawn = false; G.tutOff = true; if (Ship.ext.parent) Ship.ext.parent.remove(Ship.ext);
    if (G.loc === 'space') {
      if (!Pl.eva || Pl.where !== 'outside') K.toSpaceFree();
      G.declined.council = true; G.declined.clan = true;     // sin atraques: no hay nave que atracar
      G.post.ship.scene = null; G.post.fp.scene = null;
    } else if (G.world && (G.world.kind === 'planet' || G.world.kind === 'dimension' || G.world.kind === 'liminal')) {
      const w = G.world; if (Pl.where === 'inside' || Pl.eva) K.footing(w); else if (w.landedShip) w.removeLandedShip();
      G.post.ship.scene = null;
    }
    bt += dt; if (bt > 0.3) {
      bt = 0; const el = document.querySelector('#cosmicBadge small'); if (el) {
        if (G.loc === 'space' && K._nd != null) { const n = G.space.nearestPlanet(F.pos); el.textContent = (K._spd / 1000).toFixed(1) + ' km/s · ' + n.p.name.toUpperCase() + ' ' + UI.fmtDist(Math.max(0, n.d)) + ' · [O] poderes'; }
        else el.textContent = K.S.inc ? 'ENCARNADO · ' + K.S.inc.name + ' · [O] abandonar el cuerpo' : '[O] poderes · [M] mapa';
      }
    }
  }
  const sayO = Bot.say; Bot.say = function () { if (K.on) return; return sayO.apply(this, arguments); };   // el robot ya no existe para ti
  // truco: teclear 1983 te convierte en entidad al instante
  K.cheat = function () { if (K.on) { UI.toast('Ya eres EPHTOR.', 2000); return; } if (G.busy || G.state !== 'play') return; UI.toast('TRUCO 1983 · ascensión instantánea', 2600); K.ascend(ENTITIES[0]); };
  (function () {
    let buf = '';
    window.addEventListener('keydown', e => {
      if (e.repeat || G.state !== 'play' || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
      if (!/^(Digit|Numpad)\d$/.test(e.code)) return; buf = (buf + e.code.slice(-1)).slice(-4);
      if (buf === '1983') { buf = ''; window.__digitBurst = true; setTimeout(() => { window.__digitBurst = false; }, 900); K.cheat(); }   // (evita que el último «3» cambie la estética)
    });
  })();

  // ---------------------------------------------------------------
  // depuración (headless)
  // ---------------------------------------------------------------
  const D = G.war && G.war.dbg;
  if (D) {
    D.eph = async () => { K.S.ascended = true; K.on = true; ENTITIES.forEach(e => { G.perm[e.id] = true; }); K.badge(); const w = G.world; if (w && w.dims) { w.dims.openPortals(); K.addLiminalEphtor(w); } };
    D.ephquiz = v => { const E = ENTITIES[0]; let r = K.entityHook(E, 'x', 'pido tu permiso para ser una entidad'); console.log('DBGQUIZ', JSON.stringify(r)); if (v === 'ok') { for (let i = 0; i < 3; i++) { const q = K.quiz.qs[K.quiz.i], ans = { 0: 'cuatro', 1: 'ninphadorah', 2: '23', 3: 'liminal space', 4: 'el cielo', 5: 'r0-bot', 6: 'tres', 7: 'atheron', 8: 'zephyra', 9: 'omnis', 10: 'khaelith' }[QUIZ.indexOf(q)]; r = K.entityHook(E, ans, norm(ans)); console.log('DBGQUIZ', JSON.stringify(r && r.text), K.on); } } else { r = K.entityHook(E, 'no se', 'no se'); console.log('DBGQUIZ', JSON.stringify(r)); } };
    D.ephboom = v => { const p = PLANET_BY_ID[v || 'thalassia']; K.explodePlanet(p); };
    D.ephfaith = v => { const a = String(v || 'thalassia/60').split('/'); K.S.faith[a[0]] = { pct: +a[1] || 60, prophet: 'Orlon', t: 0 }; };
    D.ephsmite = () => K.smiteAll(120);
    D.ephcine = () => K.contemplate();
    D.ephmode = v => K.setMode(v || null);
    D.ephcount = () => console.log('DBGCOUNT', 'planets', PLANETS.length, 'thal', !!PLANET_BY_ID.thalassia, 'custom', PLANETS.filter(p => p.custom).map(p => p.name).join('|'), 'spaceMeshes', G.space.planets.length, 'dims', DIMENSIONS.filter(d => d.custom).map(d => d.name).join('|'), 'on', K.on, 'faith', JSON.stringify(K.S.faith), 'destroyed', Object.keys(K.S.destroyed).join(','));
    D.ephreset = () => K.reset();
    D.ephinc = v => K.incarnate(PLANET_BY_ID[v || 'aurelia']);
    D.ephenter = () => { In.pressed.Enter = true; };
    D.ephkeys = v => String(v || '').split('.').filter(Boolean).forEach(c => { In.keys[c] = true; });
    D.ephkeysoff = () => { In.keys = {}; };
    D.ephcheat = () => ['Digit1', 'Digit9', 'Digit8', 'Digit3'].forEach(c => window.dispatchEvent(new KeyboardEvent('keydown', { code: c })));
    D.ephsay = async v => { await G.dialogue.submit(String(v).replace(/_/g, ' ')); };
    D.ephascend = () => K.ascend(ENTITIES[0]);
    D.ephdlg = () => console.log('DBGDLG', document.getElementById('dialog').className, '|', document.getElementById('dText').textContent.slice(0, 160), '| quiz', JSON.stringify(K.quiz && { e: K.quiz.entity, i: K.quiz.i }), 'open', UI.dialogOpen);
    D.ephinfo = () => { const w = G.world; console.log('DBGINFO', w && w.def.id, 'mon', w && w._mon ? w._mon.size : -1, 'prophets', w && w.life ? w.life.npcs.filter(n => n.prophet).map(n => n.name + '@' + n.pos.x.toFixed(0) + ',' + n.pos.z.toFixed(0)).join('|') : '-', 'npcs', w && w.life ? w.life.npcs.length : -1, 'dead', w && w.life ? w.life.npcs.filter(n => n.dead > 0).length : -1, 'bolts', bolts.length, JSON.stringify(K.S.faith), 'pl', Pl.worldPos.x.toFixed(0), Pl.worldPos.z.toFixed(0)); };
    D.ephstate = () => console.log('DBGSTATE', JSON.stringify({ wp: [Math.round(Pl.worldPos.x), Math.round(Pl.worldPos.y), Math.round(Pl.worldPos.z)], wld: G.world && G.world.def.id, lship: !!(G.world && G.world.landedShip), pship: !!G.post.ship.scene, pfp: !!G.post.fp.scene, pbase: G.post.base.scene === G.space.scene, cam: G.post.base.camera === G.space.cam, eva: Pl.eva, style: G.settings.style, on: K.on, spos: [Math.round(Pl.spos.x), Math.round(Pl.spos.y), Math.round(Pl.spos.z)], botv: Bot.obj.visible, ply: +Pl.yaw.toFixed(2), plp: +Pl.pitch.toFixed(2), fy: +F.yaw.toFixed(2), fp: +F.pitch.toFixed(2), seat: Pl.seated, where: Pl.where, st: F.state, sh: +(F.shake || 0).toFixed(2), vel: Math.round(F.vel.length()), busy: G.busy, loc: G.loc }));
    D.ephbody = v => { K.hideBody = v === '0'; if (v && v.startsWith('hide')) { ensureBody(); const idx = v.slice(4).split('.').map(Number); idx.forEach(i => { if (body.group.children[i]) body.group.children[i].visible = false; }); } if (v === 'info') { ensureBody(); body.group.children.forEach((c, i) => console.log('DBGBODY', i, c.type, c.visible, c.scale.x.toFixed(1), c.children ? c.children.length : 0)); } };
  }
  K.QUIZ = QUIZ;
  return K;
})();
