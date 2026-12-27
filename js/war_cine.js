/* ============================================================
   NINPHADORAH — war_cine.js
   CINEMÁTICA DEL VIAJE A LA GUERRA (una por bando).
   Se renderiza con su propia escena 3D (G.post.setScenes) mientras el
   juego queda en pausa:
     1. La flota cruza el espacio: fragata del Consejo / drakkar del Clan
        con su escolta de cazas / saqueadores y los transportes.
     2. La bodega de tropas: los soldados esperan en la penumbra.
     3. Entrada en la atmósfera del planeta, entre estelas y fuego.
     4. Vuelo rasante sobre el campo de batalla (explosiones, tracers,
        ejércitos corriendo al choque) hasta el desembarco.
   Se salta con clic / Espacio.
   ============================================================ */
'use strict';

G.warCine = (function () {
  const CIN = {}, V = THREE.Vector3;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const ease = u => u * u * (3 - 2 * u);
  const TEXTS = {
    council: [[0.8, 'FLOTA DE ASALTO DEL CONSEJO'], [5.6, '«Hoy la justicia llega con lanzas.»'], [11.4, 'ENTRANDO EN LA ATMÓSFERA'], [16.6, '¡POR EL EMPERADOR!']],
    clan: [[0.8, 'LA HORDA SERTITNIEV'], [5.6, '«Sangre y hierro, hermanos.»'], [11.4, 'ENTRANDO EN LA ATMÓSFERA'], [16.6, '¡POR SERTITNIEV!']]
  };

  function ui() {
    let bars = document.getElementById('cinBars');
    if (!bars) {
      const st = document.createElement('style');
      st.textContent = '#cinBars div{position:fixed;left:0;right:0;height:0;background:#000;z-index:60;transition:height 1.2s ease}#cinBars .t{top:0}#cinBars .b{bottom:0}#cinBars.on div{height:11vh}#cinCap{position:fixed;left:0;right:0;bottom:14vh;z-index:61;text-align:center;font-family:var(--f1);font-weight:600;font-size:clamp(14px,2.4vw,34px);letter-spacing:.4em;text-indent:.4em;color:#fff;text-shadow:0 0 18px var(--cy),0 0 40px #000;opacity:0;transition:opacity .9s;pointer-events:none}#cinCap.on{opacity:1}#cinSkip{position:fixed;right:22px;bottom:2.4vh;z-index:62;font-family:var(--f2);font-size:13px;letter-spacing:.2em;color:#8aa;opacity:.7;pointer-events:none}';
      document.head.appendChild(st);
      bars = document.createElement('div'); bars.id = 'cinBars'; bars.innerHTML = '<div class="t"></div><div class="b"></div>'; document.body.appendChild(bars);
      const cap = document.createElement('div'); cap.id = 'cinCap'; document.body.appendChild(cap);
      const sk = document.createElement('div'); sk.id = 'cinSkip'; sk.textContent = 'CLIC · ESPACIO: SALTAR'; sk.style.display = 'none'; document.body.appendChild(sk);
    }
    return { bars, cap: document.getElementById('cinCap'), skip: document.getElementById('cinSkip') };
  }

  // ---------- construcción ----------
  function buildScene(side, planet) {
    const CE = G.council, CL = G.clanShip, K = G.clan, CN = G.cnpc, S = G.space;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.5, 400000); scene.background = new THREE.Color(0x000005);
    const sun = new THREE.DirectionalLight(side === 'council' ? 0xfff0dc : 0xffd8b0, 2.8); sun.position.set(900, 500, 600); const hemi = new THREE.HemisphereLight(side === 'council' ? 0x6a86c8 : 0xa8643a, 0x0a0a14, 0.7); scene.add(sun, hemi);
    const O = { scene, cam, side, parts: {}, sun, hemi };
    // estrellas
    { const n = 2600, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1), r = 150000; a[i * 3] = Math.sin(ph) * Math.cos(th) * r; a[i * 3 + 1] = Math.cos(ph) * r; a[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const st = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 260, sizeAttenuation: true, fog: false })); scene.add(st); O.stars = st; }
    // ---- grupo espacio ----
    const sp = new THREE.Group(); scene.add(sp); O.space = sp;
    const pl = S.makePlanetMesh(planet, 9000, 0.4); pl.position.set(0, -1500, -52000); sp.add(pl); O.planet = pl;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(128, [[0, 'rgba(255,170,90,1)'], [0.35, 'rgba(255,90,30,0.5)'], [1, 'rgba(255,40,0,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); glow.scale.setScalar(900); sp.add(glow); O.glow = glow;
    const fleet = new THREE.Group(); sp.add(fleet); O.fleet = fleet;
    const cap = side === 'council' ? CE.buildFighter(1.25, 'frigate') : CL.buildRaider(2.6, 'barge'); fleet.add(cap); O.cap = cap;
    O.escort = [];
    for (let i = 0; i < 18; i++) { const m = side === 'council' ? CE.buildFighter(3.4, 'fighter') : CL.buildRaider(4.2, 'raider'); const row = (i >> 1), s = i % 2 ? 1 : -1; m.position.set(s * (240 + row * 70), (row % 3 - 1) * 30, 120 - row * 110); m.userData.base = m.position.clone(); m.userData.ph = Math.random() * 6; fleet.add(m); O.escort.push(m); }
    O.hero = O.escort[1]; O.hero.userData.hero = true;
    // estelas de velocidad
    { const n = 500, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = rnd(-1400, 1400); a[i * 3 + 1] = rnd(-700, 700); a[i * 3 + 2] = rnd(-3000, 1500); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: side === 'council' ? 0xbfe0ff : 0xffc890, size: 4, transparent: true, opacity: 0.85, fog: false, sizeAttenuation: true })); fleet.add(m); O.streaks = m; }
    // ---- bodega de tropas ----
    const bay = new THREE.Group(); bay.position.set(0, 8000, 0); scene.add(bay); O.bay = bay; bay.visible = false;
    const wall = new THREE.MeshStandardMaterial({ color: side === 'council' ? 0x5a6478 : 0x3a2c26, roughness: 0.8, metalness: 0.5, side: THREE.BackSide });
    bay.add(new THREE.Mesh(new THREE.BoxGeometry(9, 4.2, 40), wall));
    const glowC = side === 'council' ? new THREE.Color(0.5, 1.1, 2) : new THREE.Color(2, 0.6, 0.2), emi = new THREE.MeshBasicMaterial({ color: glowC, toneMapped: false });
    for (let z = -17; z <= 17; z += 4.4) { const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 2.4), emi); s1.position.set(-3.2, 2.05, z); bay.add(s1); const s2 = s1.clone(); s2.position.x = 3.2; bay.add(s2); const fl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 3.4), emi); fl.position.set(-1.1, -2.08, z); bay.add(fl); const fr = fl.clone(); fr.position.x = 1.1; bay.add(fr); }
    const bench = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.7, metalness: 0.6 });
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 34), bench); b.position.set(s * 3.6, -1.6, 0); bay.add(b); }
    const hatch = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.3, 1.4), toneMapped: false })); hatch.position.set(0, 0, -19.9); bay.add(hatch); O.hatch = hatch;
    const L1 = new THREE.PointLight(glowC.clone().multiplyScalar(0.35), 1.4, 30, 1.6); L1.position.set(0, 1.6, 6); bay.add(L1); const L2 = L1.clone(); L2.position.z = -10; bay.add(L2); O.bayLights = [L1, L2];
    O.soldiers = [];
    for (let i = 0; i < 22; i++) {
      const rng = mulberry32(5000 + i), s = i % 2 ? 1 : -1, z = -16 + (i >> 1) * 3.0;
      const spec = side === 'council' ? CN.soldierSpec(rng, { cloth: '#3f62b4' }) : K.warriorSpec(rng, { cloth: '#7a4a2a' });
      const b = G.buildHumanoid(spec, rng, { role: side === 'council' ? 'soldado' : 'clanguerrero' }), m = b.group; m.scale.setScalar(0.95); m.position.set(s * 3.1, -2.1 + 0.1, z); m.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; m.userData.ph = Math.random() * 6; bay.add(m); O.soldiers.push(m);
    }
    // ---- campo de batalla ----
    const fd = new THREE.Group(); fd.position.set(0, -9000, 0); scene.add(fd); O.field = fd; fd.visible = false;
    const cfg = planet.cfg || {}, gc = (cfg.ground && cfg.ground[1]) || '#8a7a50';
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000, 1, 1), new THREE.MeshStandardMaterial({ color: new THREE.Color(gc).multiplyScalar(0.55), roughness: 1 })); ground.rotation.x = -Math.PI / 2; fd.add(ground);
    for (let i = 0; i < 70; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(rnd(10, 24), rnd(50, 150), 6), new THREE.MeshStandardMaterial({ color: new THREE.Color(gc).multiplyScalar(rnd(0.5, 0.9)), roughness: 1 })); t.position.set(rnd(-1500, 1500), t.geometry.parameters.height / 2, rnd(-9000, 600)); fd.add(t); }
    // ejércitos: dos hordas que corren al choque
    O.armies = []; for (const sd of [-1, 1]) { const col = sd < 0 ? 0x2a52b0 : 0x8a1810; const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 3.6, 1.2), new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }), 450); const dm = new THREE.Object3D(); for (let i = 0; i < 450; i++) { dm.position.set(sd * rnd(90, 700), 1.8, rnd(-7600, -300)); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); } fd.add(im); O.armies.push({ im, sd }); }
    O.fx = [];
    const flameTex = radialTex(64, [[0, 'rgba(255,240,200,1)'], [0.3, 'rgba(255,150,50,.8)'], [1, 'rgba(255,60,0,0)']]), smokeTex = radialTex(64, [[0, 'rgba(60,54,50,.9)'], [1, 'rgba(40,40,40,0)']]);
    O.addBoom = function (x, z, s) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); f.position.set(x, 12, z); f.scale.setScalar(s); fd.add(f); const k = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, depthWrite: false, transparent: true, opacity: 0.8 })); k.position.set(x, 30, z); k.scale.setScalar(s * 1.5); fd.add(k); O.fx.push({ f, k, t: 0, s }); };
    O.fieldFleet = new THREE.Group(); fd.add(O.fieldFleet); // los cazas vuelan sobre el campo
    return O;
  }

  // ---------- reproducción ----------
  CIN.play = async function (side, planet, startAt) {
    const O = buildScene(side, planet), u = ui(), P = G.post, F = G.fly, A_ = A;
    const hud = document.getElementById('hud'); let skipped = false; const skip = e => { if (e.type === 'click' || e.code === 'Space' || e.code === 'Enter') skipped = true; };
    window.addEventListener('click', skip); window.addEventListener('keydown', skip);
    G.state = 'cine'; if (hud) hud.style.visibility = 'hidden'; document.exitPointerLock && document.exitPointerLock();
    await UI.fade(1, 500, ''); P.setScenes({ base: O.scene, baseCam: O.cam, ship: null, fp: null }); u.bars.classList.add('on'); u.skip.style.display = ''; A_.play('warp');
    const rumble = () => { A_.tone(side === 'council' ? 52 : 44, 3.2, 'sawtooth', 0.09, null, 0, 70); A_.noiseBurst(2.6, 0.12, 'lowpass', 300, 120); };
    const horn = () => { if (side === 'council') { A_.tone(196, 2.2, 'sawtooth', 0.12, null, 0, 174); A_.tone(294, 2.0, 'sawtooth', 0.08, null, 0.05, 262); } else { A_.tone(98, 2.6, 'sawtooth', 0.16, null, 0, 90); A_.tone(147, 2.4, 'sawtooth', 0.1, null, 0.1, 132); } };
    rumble(); horn();
    await UI.fade(0, 800, '');
    const T = 23.5, texts = TEXTS[side].slice(); let t0 = performance.now() - (startAt || 0) * 1000; let last = t0, nextRumble = 3, nextBoom = 0, capOn = null, drumT = 0, phase = 0, hit = [false, false, false, false, false];
    const shake = new V(), tmp = new V();
    while (!skipped) {
      const now = performance.now(); let dt = Math.min(0.05, (now - last) / 1000); last = now; let t = (now - t0) / 1000; if (CIN.freeze != null && t >= CIN.freeze) { t = CIN.freeze; t0 = now - t * 1000; dt = 0.016; } if (t > T) break;
      // rótulos
      while (texts.length && t >= texts[0][0]) { const tx = texts.shift(); u.cap.textContent = tx[1]; u.cap.classList.add('on'); capOn = t; }
      if (capOn != null && t - capOn > 3.4) { u.cap.classList.remove('on'); capOn = null; }
      let sh = 0;
      O.hatch.visible = true;
      // animación común: escolta oscilando, llamas
      for (const m of O.escort) { const b = m.userData.base, ph = m.userData.ph; m.position.set(b.x + Math.sin(t * 0.7 + ph) * 8, b.y + Math.sin(t * 0.9 + ph) * 6, b.z); const f = m.userData.flame; if (f) f.scale.setScalar(f.scale.x * 0 + (side === 'council' ? 6 : 6.5) * (0.9 + 0.2 * Math.sin(t * 30 + ph))); }
      { const a = O.streaks.geometry.attributes.position.array; for (let i = 2; i < a.length; i += 3) { a[i] += dt * 1400; if (a[i] > 1500) a[i] -= 4500; } O.streaks.geometry.attributes.position.needsUpdate = true; }
      O.planet.position.z = t < 11 ? -52000 + t * 500 : -46500 + 37700 * ease(Math.min(1, (t - 11) / 5.4));
      const cam = O.cam;
      if (t < 6) {                                   // 1 · la flota
        phase = 1; O.space.visible = true; O.bay.visible = false; O.field.visible = false; O.stars.visible = true; O.scene.background.set(0x000005); O.scene.fog = null;
        const u1 = t / 6; cam.position.set(-330 + 160 * ease(u1), 50 - 20 * u1, 640 - 760 * ease(u1)); cam.lookAt(0 + 20 * u1, 0, -140 - 260 * u1); cam.fov = 58 - 6 * u1;
      } else if (t < 11.2) {                         // 2 · la bodega de tropas
        if (phase !== 2) { phase = 2; O.space.visible = false; O.bay.visible = true; O.stars.visible = false; O.scene.background.set(0x000000); rumble(); }
        const u2 = (t - 6) / 5.2; cam.fov = 66; cam.position.set(O.bay.position.x + Math.sin(t * 0.8) * 0.12, O.bay.position.y - 0.2 + Math.sin(t * 9) * 0.03, 16 - 29 * ease(u2)); cam.lookAt(O.bay.position.x, O.bay.position.y - 0.4, cam.position.z - 6);
        for (const m of O.soldiers) { m.position.y = -2.0 + Math.abs(Math.sin(t * 2.2 + m.userData.ph)) * 0.04; m.rotation.x = Math.sin(t * 1.3 + m.userData.ph) * 0.03; }
        O.bayLights[0].intensity = 1.3 + Math.sin(t * 7) * 0.4 + (side === 'clan' ? Math.random() * 0.5 : 0); O.bayLights[1].intensity = 1.3 + Math.sin(t * 5 + 2) * 0.4; sh = 0.012 + Math.max(0, (t - 9.4) * 0.01); drumT -= dt; if (drumT <= 0) { drumT = 0.62; A_.tone(60, 0.25, 'sine', 0.22, null, 0, 38); }
      } else if (t < 16.4) {                         // 3 · entrada en la atmósfera
        if (phase !== 3) { phase = 3; O.space.visible = true; O.bay.visible = false; O.stars.visible = true; O.scene.background.set(0x000005); rumble(); A_.play('warpend'); }
        const u3 = (t - 11.2) / 5.2, hp = O.hero.position; cam.fov = 62 + 14 * u3; cam.position.set(hp.x - 40 - 30 * u3, hp.y + 14 + 6 * Math.sin(t * 2), hp.z + 85 - 30 * u3); cam.lookAt(hp.x + 20, hp.y - 2, hp.z - 400);
        O.glow.material.opacity = Math.min(1, u3 * 1.6); O.glow.position.set(hp.x, hp.y, hp.z - 60); O.glow.scale.setScalar(300 + 900 * u3); sh = 0.05 + u3 * 0.12;
        O.scene.background.lerpColors(new THREE.Color(0x000005), new THREE.Color(side === 'council' ? 0x2a3a66 : 0x5a2a1a), u3 * u3);
      } else {                                       // 4 · vuelo rasante sobre el campo
        if (phase !== 4) { phase = 4; O.space.visible = false; O.bay.visible = false; O.stars.visible = false; O.field.visible = true; O.field.position.set(0, 0, 0); const sk = (planet.cfg && planet.cfg.sky) || ['#3a5a9a', '#9ab8e0'], smoke = new THREE.Color(side === 'council' ? 0x4a5468 : 0x5a3a2a).lerp(new THREE.Color(sk[1]), 0.25); O.scene.background.copy(smoke); O.scene.fog = new THREE.Fog(smoke.clone(), 500, 4200); O.sun.intensity = 1.0; O.hemi.intensity = 0.35; O.glow.material.opacity = 0; for (const m of O.escort) { O.field.add(m); } horn(); A_.play('warpend'); }
        const u4 = (t - 16.4) / 7.1, z0 = -300 - u4 * 3200;
        for (const m of O.escort) { const b = m.userData.base; m.position.set(b.x * 0.9, 90 + b.y + Math.sin(t + m.userData.ph) * 8, z0 + b.z * 0.6 - 120); m.rotation.set(0, 0, 0); }
        cam.fov = 70; cam.position.set(-26 + Math.sin(t * 0.9) * 10, 38 + Math.sin(t * 1.3) * 6 - u4 * 12, z0 + 150); cam.lookAt(Math.sin(t * 0.5) * 30, 24, z0 - 900); cam.rotation.z += Math.sin(t * 0.8) * 0.08;
        nextBoom -= dt; if (nextBoom <= 0) { nextBoom = rnd(0.12, 0.3); const bz = z0 - rnd(150, 2200); O.addBoom(rnd(-500, 500), bz, rnd(40, 160)); if (Math.random() < 0.4) { A_.noiseBurst(0.7, 0.28, 'lowpass', 700, 60); A_.tone(60, 0.5, 'sine', 0.26, null, 0, 32); } }
        for (const a of O.armies) { const arr = a.im.instanceMatrix.array; for (let i = 0; i < 450; i++) { arr[i * 16 + 14] += dt * 28 * (0.7 + (i % 5) * 0.12); arr[i * 16 + 12] += -a.sd * dt * 22 * (0.6 + (i % 4) * 0.2); if (Math.abs(arr[i * 16 + 12]) < 14) arr[i * 16 + 12] = a.sd * 700; if (arr[i * 16 + 14] > z0 + 300) arr[i * 16 + 14] = z0 - rnd(1500, 3800); } a.im.instanceMatrix.needsUpdate = true; }
        sh = 0.03 + (u4 > 0.85 ? (u4 - 0.85) * 0.5 : 0);
        if (t > T - 1.2) P.flashColor(1, 0.9, 0.7, Math.min(1, (t - (T - 1.2)) / 1.1));
      }
      for (const e of O.fx) { e.t += dt; const k = e.t / 1.6; e.f.material.opacity = Math.max(0, 1 - k * 1.6); e.f.scale.setScalar(e.s * (0.4 + k * 1.4)); e.k.position.y += dt * 24; e.k.scale.setScalar(e.s * (1.5 + k * 2)); e.k.material.opacity = Math.max(0, 0.8 - k * 0.6); }
      for (let i = O.fx.length - 1; i >= 0; i--) if (O.fx[i].t > 1.7) { const e = O.fx[i]; e.f.parent.remove(e.f); e.k.parent.remove(e.k); e.f.material.dispose(); e.k.material.dispose(); O.fx.splice(i, 1); }
      if (t > nextRumble && t < 10) { nextRumble += 3.2; A_.noiseBurst(1.6, 0.07, 'lowpass', 220, 90); }
      cam.position.add(tmp.set((Math.random() - 0.5) * sh * 60, (Math.random() - 0.5) * sh * 60, (Math.random() - 0.5) * sh * 60)); cam.updateProjectionMatrix();
      await new Promise(r => requestAnimationFrame(r));
    }
    window.removeEventListener('click', skip); window.removeEventListener('keydown', skip);
    u.cap.classList.remove('on'); u.skip.style.display = 'none'; await UI.fade(1, 500, ''); P.flashColor(0, 0, 0, 0); u.bars.classList.remove('on'); if (hud) hud.style.visibility = '';
    O.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    G.state = 'play'; G.post.setScenes({ base: G.space.scene, baseCam: G.space.cam, ship: null, fp: null });
  };
  // =====================================================================
  // CINEMÁTICA DE LA BATALLA FINAL (sin bando: la ven todos)
  //   1 · Las dos flotas, frente a frente sobre el planeta, se cañonean.
  //   2 · Vuelo rasante sobre dos ejércitos enormes y los cuatro colosos de cada bando.
  //   3 · Los dos jefes con su guardia: primer plano de cada uno.
  //   4 · La carga: los ejércitos corren al choque.
  // =====================================================================
  const FTEXTS = [[0.8, 'LA BATALLA FINAL'], [4.2, 'DOS EJÉRCITOS · UN SOLO VENCEDOR'], [7.4, 'LAS FLOTAS SE ENCUENTRAN'], [12.6, 'CUATRO COLOSOS POR BANDO'], [19.7, 'EMPERADOR VALERIUS · CONSEJO INTERGALÁCTICO'], [22.7, 'YELENA HACHA DOBLE · CLAN SERTITNIEV'], [26.1, '¡QUE CAIGAN LOS JEFES!']];
  function buildFinal(planet) {
    const CE = G.council, CL = G.clanShip, K = G.clan, CN = G.cnpc, S = G.space;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.5, 400000); scene.background = new THREE.Color(0x000005);
    const sun = new THREE.DirectionalLight(0xffe6c8, 2.8); sun.position.set(700, 500, 500); const hemi = new THREE.HemisphereLight(0x8a96c8, 0x2a1a14, 0.75); scene.add(sun, hemi);
    const O = { scene, cam, sun, hemi, bolts: [], fx: [], ships: { council: [], clan: [] }, giants: [], bossM: {}, guards: [] };
    { const n = 2600, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1), r = 150000; a[i * 3] = Math.sin(ph) * Math.cos(th) * r; a[i * 3 + 1] = Math.cos(ph) * r; a[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); O.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 260, sizeAttenuation: true, fog: false })); scene.add(O.stars); }
    // ---- espacio: planeta y las dos flotas ----
    const sp = new THREE.Group(); scene.add(sp); O.space = sp;
    const pl = S.makePlanetMesh(planet, 9000, 0.4); pl.position.set(0, -2200, -30000); sp.add(pl); O.planet = pl;
    for (const side of ['council', 'clan']) {
      const sg = side === 'council' ? -1 : 1, yaw = side === 'council' ? -Math.PI / 2 : Math.PI / 2;
      for (let i = 0; i < 2; i++) { const m = side === 'council' ? CE.buildFighter(1.25, 'frigate') : CL.buildRaider(2.6, 'barge'); m.position.set(sg * 380, i ? 70 : -40, i ? -330 : 150); m.rotation.y = yaw; sp.add(m); O.ships[side].push(m); }
      for (let k = 0; k < 14; k++) { const m = side === 'council' ? CE.buildFighter(3.4, 'fighter') : CL.buildRaider(4.2, 'raider'); m.position.set(sg * (250 + (k % 4) * 80 - (k >> 2) * 10), ((k * 37) % 5 - 2) * 40, -520 + k * 78); m.rotation.y = yaw; m.userData.base = m.position.clone(); m.userData.ph = Math.random() * 6; sp.add(m); O.ships[side].push(m); }
    }
    const flameTex = radialTex(64, [[0, 'rgba(255,240,200,1)'], [0.3, 'rgba(255,150,50,.8)'], [1, 'rgba(255,60,0,0)']]), smokeTex = radialTex(64, [[0, 'rgba(60,54,50,.9)'], [1, 'rgba(40,40,40,0)']]);
    const bGeo = new THREE.BoxGeometry(2.4, 2.4, 70), bMat = { council: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 2.4, 3.4), toneMapped: false }), clan: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.4, 0.4), toneMapped: false }) };
    O.spawnBolt = function () {
      const sd = Math.random() < 0.5 ? 'council' : 'clan', od = sd === 'council' ? 'clan' : 'council', a = O.ships[sd][(Math.random() * O.ships[sd].length) | 0], b = O.ships[od][(Math.random() * O.ships[od].length) | 0];
      const from = a.position.clone(), to = b.position.clone().add(new V(rnd(-30, 30), rnd(-20, 20), rnd(-30, 30))), m = new THREE.Mesh(bGeo, bMat[sd]); m.position.copy(from); m.lookAt(to); sp.add(m); O.bolts.push({ m, from, to, t: 0, T: from.distanceTo(to) / 1500 });
    };
    O.boom = function (parent, pos, s) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); f.position.copy(pos); f.scale.setScalar(s); parent.add(f); const k = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, depthWrite: false, transparent: true, opacity: 0.8 })); k.position.copy(pos); k.position.y += s * 0.25; k.scale.setScalar(s * 1.5); parent.add(k); O.fx.push({ f, k, t: 0, s }); };
    // ---- el campo: dos ejércitos, cuatro colosos y los jefes ----
    const fd = new THREE.Group(); scene.add(fd); fd.visible = false; O.field = fd;
    const cfg = planet.cfg || {}, gc = (cfg.ground && cfg.ground[1]) || '#8a7a50';
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000, 1, 1), new THREE.MeshStandardMaterial({ color: new THREE.Color(gc).multiplyScalar(0.34), roughness: 1 })); ground.rotation.x = -Math.PI / 2; fd.add(ground);
    for (let i = 0; i < 90; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(rnd(10, 24), rnd(50, 150), 6), new THREE.MeshStandardMaterial({ color: new THREE.Color(gc).multiplyScalar(rnd(0.5, 0.9)), roughness: 1 })); const a = Math.random() * 6.283, d = rnd(900, 3500); t.position.set(Math.cos(a) * d, t.geometry.parameters.height / 2, Math.sin(a) * d); fd.add(t); }
    O.armies = [];
    for (const sg of [-1, 1]) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 3.6, 1.2), new THREE.MeshStandardMaterial({ color: sg < 0 ? 0x2a52b0 : 0x8a1810, roughness: 0.8 }), 900), dm = new THREE.Object3D();
      for (let i = 0; i < 900; i++) { dm.position.set(sg * rnd(60, 760), 1.8, rnd(-520, 520)); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); } fd.add(im); O.armies.push({ im, sg });
      for (let i = 0; i < 16; i++) { const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 15, 5), new THREE.MeshStandardMaterial({ color: 0x3a2a1c })); pole.position.y = 7.5; g.add(pole); const cl = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.8), new THREE.MeshBasicMaterial({ color: sg < 0 ? 0x2a52b0 : 0x8a1810, side: THREE.DoubleSide })); cl.position.set(3.1, 12.6, 0); g.add(cl); g.position.set(sg * rnd(130, 600), 0, rnd(-480, 480)); fd.add(g); }
      // cuatro colosos
      for (let i = 0; i < 4; i++) { const rng = mulberry32(900 + i + (sg > 0 ? 40 : 0)), spec = sg < 0 ? CN.soldierSpec(rng, { cloth: '#2c4ca8' }) : K.warriorSpec(rng, { cloth: '#7a4a2a' }), m = G.buildHumanoid(spec, rng, { role: sg < 0 ? 'oficial' : 'clanguerrero' }).group; m.scale.setScalar(3.6); m.position.set(sg * 320, 0, -95 + i * 63); m.rotation.y = sg < 0 ? Math.PI / 2 : -Math.PI / 2; m.userData.ph = Math.random() * 6; fd.add(m); O.giants.push(m); }
      // el jefe y su guardia
      const side = sg < 0 ? 'council' : 'clan', rngB = mulberry32(sg < 0 ? 17 : 19), specB = sg < 0 ? CN.soldierSpec(rngB, { cloth: '#d4a82a' }) : K.captainSpec(rngB, { cloth: '#7a0c08' }), boss = G.buildHumanoid(specB, rngB, { role: sg < 0 ? 'oficial' : 'clancapitan' }).group;
      boss.scale.setScalar(2.3); boss.position.set(sg * 150, 0, 0); boss.rotation.y = sg < 0 ? Math.PI / 2 : -Math.PI / 2; fd.add(boss); O.bossM[side] = boss;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.14, 6, 48), new THREE.MeshBasicMaterial({ color: sg < 0 ? new THREE.Color(0.5, 1.6, 2.6) : new THREE.Color(2.6, 0.9, 0.3), toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.set(sg * 150, 0.2, 0); fd.add(ring);
      const lt = new THREE.PointLight(sg < 0 ? 0x6ab0ff : 0xff6a30, 2.2, 60, 1.6); lt.position.set(sg * 150, 9, 0); fd.add(lt);
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, rg = mulberry32(300 + k + (sg > 0 ? 20 : 0)), sp2 = sg < 0 ? CN.soldierSpec(rg, { cloth: '#2c4ca8' }) : K.warriorSpec(rg, { cloth: '#7a4a2a' }), m = G.buildHumanoid(sp2, rg, { role: sg < 0 ? 'oficial' : 'clanguerrero' }).group; m.scale.setScalar(1.22); m.position.set(sg * 150 + Math.cos(a) * 10, 0, Math.sin(a) * 10); m.rotation.y = sg < 0 ? Math.PI / 2 : -Math.PI / 2; m.userData.ph = Math.random() * 6; fd.add(m); O.guards.push(m); }
    }
    return O;
  }
  CIN.playFinal = async function (planet, o) {
    const O = buildFinal(planet), u = ui(), P = G.post, A_ = A, Pl = G.player, hud = document.getElementById('hud'), wasBusy = G.busy;
    let skipped = false; const skip = e => { if (e.type === 'click' || e.code === 'Space' || e.code === 'Enter') skipped = true; };
    window.addEventListener('click', skip); window.addEventListener('keydown', skip);
    G.busy = true; G.state = 'cine'; if (hud) hud.style.visibility = 'hidden'; document.exitPointerLock && document.exitPointerLock(); if (G.warBattle) G.warBattle.hideHud();
    await UI.fade(1, 500, ''); P.setScenes({ base: O.scene, baseCam: O.cam, ship: null, fp: null }); u.bars.classList.add('on'); u.skip.style.display = ''; A_.play('warp');
    const rumble = () => { A_.tone(46, 3.4, 'sawtooth', 0.1, null, 0, 70); A_.noiseBurst(2.8, 0.14, 'lowpass', 300, 120); };
    const horns = () => { A_.tone(196, 2.4, 'sawtooth', 0.12, null, 0, 174); A_.tone(294, 2.2, 'sawtooth', 0.08, null, 0.05, 262); A_.tone(98, 2.8, 'sawtooth', 0.16, null, 0.15, 90); A_.tone(147, 2.6, 'sawtooth', 0.1, null, 0.25, 132); };
    rumble(); horns(); await UI.fade(0, 800, '');
    const T = 29, texts = FTEXTS.slice(); let t0 = performance.now(), last = t0, capOn = null, phase = 0, nextBolt = 0, nextBoom = 0, drumT = 0; const tmp = new V(), cam = O.cam;
    const fogC = new THREE.Color(0x2a2630);
    while (!skipped) {
      const now = performance.now(); let dt = Math.min(0.05, (now - last) / 1000); last = now; let t = (now - t0) / 1000; if (CIN.step) { O._ft = Math.min(CIN.freeze != null ? CIN.freeze : 1e9, (O._ft || 0) + CIN.step); t = O._ft; dt = 0.05; } else if (CIN.freeze != null && t >= CIN.freeze) { t = CIN.freeze; t0 = now - t * 1000; dt = 0.016; } if (t > T) break;
      while (texts.length && t >= texts[0][0]) { const tx = texts.shift(); u.cap.textContent = tx[1]; u.cap.classList.add('on'); capOn = t; }
      if (capOn != null && t - capOn > 3.2) { u.cap.classList.remove('on'); capOn = null; }
      let sh = 0;
      // disparos y explosiones entre flotas
      if (t < 12.2) {
        nextBolt -= dt; if (nextBolt <= 0) { nextBolt = t < 6 ? 0.22 : 0.07; O.spawnBolt(); if (t > 6) O.spawnBolt(); }
        for (let i = O.bolts.length - 1; i >= 0; i--) { const b = O.bolts[i]; b.t += dt; const k = b.t / b.T; if (k >= 1) { if (Math.random() < 0.7) O.boom(O.space, b.to, rnd(60, 190)); O.space.remove(b.m); O.bolts.splice(i, 1); continue; } b.m.position.lerpVectors(b.from, b.to, k); }
        for (const side of ['council', 'clan']) for (const m of O.ships[side]) { const b = m.userData.base; if (b) m.position.set(b.x, b.y + Math.sin(t * 0.9 + m.userData.ph) * 10, b.z + Math.sin(t * 0.5 + m.userData.ph) * 20); }
        O.planet.position.z = t < 6.5 ? -30000 + t * 400 : -27400 + 18000 * ease(Math.min(1, (t - 6.5) / 5.7));
      }
      if (t < 6.6) {                                   // 1 · las flotas
        if (phase !== 1) { phase = 1; O.space.visible = true; O.field.visible = false; O.stars.visible = true; O.scene.background.set(0x000005); O.scene.fog = null; }
        const u1 = t / 6.6; cam.fov = 60 - 6 * u1; cam.position.set(Math.sin(t * 0.35) * 60, 140 - 70 * ease(u1), 1150 - 500 * ease(u1)); cam.lookAt(0, 10, 0); sh = 0.006;
      } else if (t < 12.2) {                           // 2 · caída hacia el planeta entre los disparos
        if (phase !== 2) { phase = 2; rumble(); A_.play('warpend'); }
        const u2 = (t - 6.6) / 5.6; cam.fov = 62 + 10 * u2; cam.position.set(-120 + 240 * ease(u2), 60 - 30 * u2, 640 - 220 * u2); cam.lookAt(-380 + 760 * ease(u2), 20, -80); sh = 0.015 + u2 * 0.05;
        O.scene.background.lerpColors(new THREE.Color(0x000005), new THREE.Color(0x4a3a30), u2 * u2);
        if (t > 11.2) P.flashColor(1, 0.9, 0.7, Math.min(1, (t - 11.2) / 1.0));
      } else {
        if (phase < 3) { phase = 3; O.space.visible = false; O.field.visible = true; O.stars.visible = false; O.scene.background.copy(fogC); O.scene.fog = new THREE.Fog(fogC.clone(), 500, 4200); O.sun.intensity = 0.7; O.hemi.intensity = 0.2; horns(); A_.play('warpend'); P.flashColor(0, 0, 0, 0); }
        // animación de colosos y guardias
        for (const m of O.giants) m.position.y = Math.abs(Math.sin(t * 1.4 + m.userData.ph)) * 0.25;
        for (const m of O.guards) m.position.y = Math.abs(Math.sin(t * 2.0 + m.userData.ph)) * 0.05;
        if (t < 19.5) {                                // 3 · vuelo rasante sobre el ejército del Consejo hacia el enemigo
          const u3 = (t - 12.2) / 7.3; cam.fov = 66; cam.position.set(-980 + 770 * ease(u3), 66 - 36 * u3 + Math.sin(t * 1.2) * 3, 240 - 160 * u3); cam.lookAt(cam.position.x + 400, 16 + u3 * 4, -10 + 10 * u3); cam.rotation.z += Math.sin(t * 0.8) * 0.04; sh = 0.02;
        } else if (t < 22.6) {                         // 4a · el jefe del Consejo
          if (phase !== 4) { phase = 4; P.flashColor(1, 0.95, 0.8, 0.7); setTimeout(() => P.flashColor(0, 0, 0, 0), 120); }
          const u4 = (t - 19.5) / 3.1, a = 2.5 + u4 * 1.1, b = O.bossM.council.position; cam.fov = 54; cam.position.set(b.x + Math.cos(a) * 18, 5.2 + u4 * 2, b.z + Math.sin(a) * 18); cam.lookAt(b.x, 4.4, b.z); sh = 0.004;
        } else if (t < 25.8) {                         // 4b · la jefa del Clan
          if (phase !== 5) { phase = 5; P.flashColor(1, 0.7, 0.5, 0.7); setTimeout(() => P.flashColor(0, 0, 0, 0), 120); horns(); }
          const u5 = (t - 22.6) / 3.2, a = 0.7 - u5 * 1.1, b = O.bossM.clan.position; cam.fov = 54; cam.position.set(b.x + Math.cos(a) * 18, 5.6 + u5 * 2, b.z + Math.sin(a) * 18); cam.lookAt(b.x, 4.6, b.z); sh = 0.004;
        } else {                                       // 5 · la carga
          if (phase !== 6) { phase = 6; horns(); rumble(); }
          const u6 = (t - 25.8) / (T - 25.8); cam.fov = 64; cam.position.set(Math.sin(t * 0.6) * 20, 60 + u6 * 120, 460 - u6 * 100); cam.lookAt(0, 8, 0); sh = 0.02 + u6 * 0.05;
          for (const a of O.armies) { const arr = a.im.instanceMatrix.array; for (let i = 0; i < 900; i++) { const x = arr[i * 16 + 12]; if (x * a.sg > 25) arr[i * 16 + 12] -= a.sg * dt * (46 + (i % 6) * 9); } a.im.instanceMatrix.needsUpdate = true; }
          for (const m of O.giants) { const dir = m.position.x < 0 ? 1 : -1; if (Math.abs(m.position.x) > 40) m.position.x += dir * dt * 26; }
          if (t > T - 1.4) P.flashColor(1, 0.92, 0.75, Math.min(1, (t - (T - 1.4)) / 1.3));
        }
        nextBoom -= dt; if (nextBoom <= 0) { nextBoom = rnd(0.08, 0.22); O.boom(O.field, new V(rnd(-450, 450), 12, rnd(-400, 400)), rnd(30, 120)); if (Math.random() < 0.35) { A_.noiseBurst(0.7, 0.26, 'lowpass', 700, 60); A_.tone(60, 0.5, 'sine', 0.24, null, 0, 32); } }
        drumT -= dt; if (drumT <= 0) { drumT = 0.55; A_.tone(58, 0.25, 'sine', 0.22, null, 0, 36); }
      }
      for (const e of O.fx) { e.t += dt; const k = e.t / 1.7; e.f.material.opacity = Math.max(0, 1 - k * 1.6); e.f.scale.setScalar(e.s * (0.4 + k * 1.4)); e.k.position.y += dt * 24; e.k.scale.setScalar(e.s * (1.5 + k * 2)); e.k.material.opacity = Math.max(0, 0.8 - k * 0.6); }
      for (let i = O.fx.length - 1; i >= 0; i--) if (O.fx[i].t > 1.8) { const e = O.fx[i]; e.f.parent.remove(e.f); e.k.parent.remove(e.k); e.f.material.dispose(); e.k.material.dispose(); O.fx.splice(i, 1); }
      cam.position.add(tmp.set((Math.random() - 0.5) * sh * 60, (Math.random() - 0.5) * sh * 60, (Math.random() - 0.5) * sh * 60)); cam.updateProjectionMatrix();
      if (CIN.freeze != null && t >= CIN.freeze && (O._rep = (O._rep || 0) + 1) % 4) continue;   // (pruebas: varias pasadas por fotograma al llegar al punto congelado)
      await new Promise(r => requestAnimationFrame(r));
    }
    window.removeEventListener('click', skip); window.removeEventListener('keydown', skip);
    u.cap.classList.remove('on'); u.skip.style.display = 'none'; await UI.fade(1, 500, ''); P.flashColor(0, 0, 0, 0); u.bars.classList.remove('on'); if (hud) hud.style.visibility = '';
    O.scene.traverse(x => { if (x.geometry) x.geometry.dispose(); });
    G.state = 'play'; G.busy = wasBusy; const w = G.world;
    if (o && o.restore && G.loc === 'world' && w) { G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: Pl.where === 'inside' ? Ship.scene : null, shipCam: Ship.cam, fp: null }); await UI.fade(0, 700, ''); }
    else G.post.setScenes({ base: G.space.scene, baseCam: G.space.cam, ship: null, fp: null });
  };
  return CIN;
})();
