/* ============================================================
   NINPHADORAH — clan_rooms1.js
   ALA OESTE de la fortaleza Sertitniev: Forja, Cantina «El Colmillo»,
   Hachería y Armería, Sala de Motores · Caldera, Barracones y Enfermería.
   Solo contenido y ambiente (sin mecánicas de ley).
   ============================================================ */
'use strict';

(function () {
  const CK = G.clanInt, CI = CK.CI, PAL = CI.PAL, B = CK.builders, P = CK.props, CM = G.cm;
  const FIRE = CK.FIRE, EMBER = CK.EMBER, LAVA = CK.LAVA, TOXIC = CK.TOXIC, BONE = CK.BONE;
  const IRON = '#3a3634', IRON2 = '#241a18', DARK = '#1a1412', STEEL = '#6a645e', RUST = '#8a4626', RUST2 = '#b8602a';
  const WOOD = '#5a3a22', WOODD = '#3e2816', WOODL = '#7a5636', LEATH = '#4a3220', FURC = '#6a5a48', FURL = '#8a7a64', CBLUE = '#2a4290', CGOLD = '#c8a040';
  const PI = Math.PI;

  // ---------- utilidades locales ----------
  const _a = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
  // varilla / tubo / cable entre dos puntos cualesquiera
  function rod(r, b, x0, y0, z0, x1, y1, z1, rad, col, seg, o) {
    _a.set(x1 - x0, y1 - y0, z1 - z0); const len = _a.length(); if (len < 1e-4) return; _a.multiplyScalar(1 / len); _q.setFromUnitVectors(_up, _a); _p.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const sg = seg || 6; r.B.add(b, CM.geo('rodU' + sg, () => new THREE.CylinderGeometry(1, 1, 1, sg, 1)), new THREE.Matrix4().compose(_p, _q, _s.set(rad, len, rad)), col, o && o.k, o && o.j);
  }
  function cable(r, x0, y0, z0, x1, y1, z1, sag, col, rad) {
    let px = x0, py = y0, pz = z0; const n = 8;
    for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), z = z0 + (z1 - z0) * t; rod(r, 'hull', px, py, pz, x, y, z, rad || 0.07, col || DARK, 5); px = x; py = y; pz = z; }
  }
  function chain(r, x, y0, y1, z, col) { let k = 0; for (let y = y0; y < y1; y += 0.2, k++) r.tor('hull', x, y, z, 0.07, 0.018, col || IRON, { a: 4, s: 8, ry: (k % 2) * PI / 2 }); }
  const _mats = {};
  function stdm(col, o) { const k = col + (o ? JSON.stringify(o) : ''); return _mats[k] || (_mats[k] = new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.7, metalness: 0.45 }, o || {}))); }
  function bas(col, a) { return new THREE.MeshBasicMaterial({ color: col, toneMapped: false, transparent: a != null, opacity: a == null ? 1 : a, depthWrite: a == null }); }
  const bxG = new THREE.BoxGeometry(1, 1, 1);
  function bx(g, mat, x, y, z, w, h, d) { const m = new THREE.Mesh(bxG, mat); m.position.set(x, y, z); m.scale.set(w, h, d); g.add(m); return m; }
  // capa de suelo propia (la baldosa del motor sale azulada bajo la luz hemisférica)
  function floorPlate(r, col) { r.box('deco', r.cx, 0.015, r.cz, r.w - 1.7, 0.03, r.d - 1.7, col, { j: 0.04 }); }
  const talk = (x, y, z, rad, label, text, ms, extra) => CI.interact({ pos: new THREE.Vector3(x, y, z), r: rad, label: () => label, act: () => { UI.subtitle(text, ms || 5200); A.play('ok'); if (extra) extra(); } });
  const sgn = (R, t, x, y, z, yaw, w, h, col) => CK.sign(R, t, x, y, z, yaw, w, h, col, 'bold 62px Orbitron,sans-serif');

  // efectos animados por sala: llamas, parpadeo de luces, vapor, giros
  function mkFx() {
    const F = { fl: [], lt: [], st: [], sp: [], fns: [] };
    const coneG = new THREE.ConeGeometry(0.3, 1, 6); coneG.translate(0, 0.5, 0); const sphG = new THREE.SphereGeometry(1, 6, 5);
    F.flame = function (r, x, y, z, s, col) {
      const g = new THREE.Group(); g.position.set(x, y, z);
      const m1 = new THREE.MeshBasicMaterial({ color: col || new THREE.Color(3.0, 1.35, 0.4), toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false }), m2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.5, 0.9), toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false });
      const cs = [], by = [];
      for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(coneG, i === 2 ? m2 : m1), k = i === 2 ? 0.6 : 1; m.scale.set(s * k, s * (1.7 - i * 0.4), s * k); m.position.set((i - 1) * 0.2 * s, 0, ((i * 5) % 3 - 1) * 0.12 * s); g.add(m); cs.push(m); by.push(m.scale.y); }
      r.extra.add(g); F.fl.push({ cs, by, ph: Math.random() * 10 }); return g;
    };
    F.lit = (L, amp, spd) => { F.lt.push({ L, b: L.i, amp: amp || 0.25, spd: spd || 9, ph: Math.random() * 9 }); return L; };
    F.steam = function (r, x, y, z, o) {
      o = o || {}; const n = o.n || 10, S = { x, y, z, n, h: o.h || 4, spread: o.spread || 0.6, size: o.size || 0.5, op: o.op || 0.34, speed: o.speed || 0.5, grow: o.grow != null ? o.grow : 1.6, dx: o.dx || 0, dz: o.dz || 0, boost: 0, parts: [] };
      for (let i = 0; i < n; i++) { const m = new THREE.Mesh(sphG, new THREE.MeshBasicMaterial({ color: o.col || '#cfc8c0', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; r.extra.add(m); S.parts.push(m); }
      F.st.push(S); return S;
    };
    F.spin = (obj, axis, sp) => F.sp.push({ obj, axis, sp });
    F.fn = f => F.fns.push(f);
    CI.anim((dt, t) => {
      for (const f of F.fl) f.cs.forEach((m, i) => { const k = 0.8 + 0.3 * Math.sin(t * (7 + i * 2.3) + f.ph + i * 2) + 0.1 * Math.sin(t * 13 + i); m.scale.y = f.by[i] * k; m.rotation.z = Math.sin(t * 3 + f.ph + i) * 0.14; m.rotation.x = Math.cos(t * 2.4 + f.ph + i * 1.7) * 0.12; });
      for (const l of F.lt) l.L.i = l.b * (1 + l.amp * (Math.sin(t * l.spd + l.ph) * 0.5 + Math.sin(t * l.spd * 2.3 + l.ph * 1.7) * 0.35));
      for (const S of F.st) {
        S.boost = Math.max(0, S.boost - dt * 0.35);
        for (let i = 0; i < S.n; i++) { const m = S.parts[i], u = (t * S.speed / Math.max(1, S.h * 0.5) + i / S.n) % 1; m.visible = true; m.position.set(S.x + S.dx * u + Math.sin(i * 2.1 + t * 0.5) * S.spread * u, S.y + u * S.h * (1 + S.boost * 0.4), S.z + S.dz * u + Math.cos(i * 1.7 + t * 0.4) * S.spread * u); m.scale.setScalar(S.size * (0.4 + u * S.grow) * (1 + S.boost * 0.6)); m.material.opacity = Math.min(0.8, S.op * Math.sin(u * PI) * (1 + S.boost * 1.5)); }
      }
      for (const s of F.sp) s.obj.rotation[s.axis] += dt * s.sp;
      for (const f of F.fns) f(dt, t);
    });
    return F;
  }
  // engranaje giratorio (devuelve el grupo interior, que gira sobre su eje local z)
  function gear(r, fx, x, y, z, rad, th, teeth, axis, col, sp) {
    const outer = new THREE.Group(), g = new THREE.Group(), mat = stdm(col || '#4a4440', { metalness: 0.6, roughness: 0.55 }); outer.position.set(x, y, z); outer.rotation.y = axis === 'x' ? PI / 2 : 0; outer.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, th, 28), mat); body.rotation.x = PI / 2; g.add(body);
    for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU, t = bx(g, mat, Math.cos(a) * (rad + rad * 0.09), Math.sin(a) * (rad + rad * 0.09), 0, rad * 0.2, TAU * rad / teeth * 0.5, th); t.rotation.z = a; }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.26, rad * 0.26, th * 1.5, 12), stdm('#26201c')); hub.rotation.x = PI / 2; g.add(hub);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, h = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.13, rad * 0.13, th * 1.1, 10), stdm('#16110f')); h.rotation.x = PI / 2; h.position.set(Math.cos(a) * rad * 0.58, Math.sin(a) * rad * 0.58, 0); g.add(h); }
    r.extra.add(outer); if (sp) fx.spin(g, 'z', sp); return g;
  }
  function anvil(r, x, z, yaw, s) {
    s = s || 1; const c = Math.cos(yaw), sn = Math.sin(yaw);
    r.cyl('deco', x, 0.35 * s, z, 0.5 * s, 0.6 * s, 0.7 * s, 8, WOODD); r.box('hull', x, 0.74 * s, z, 0.55 * s, 0.14 * s, 0.34 * s, IRON2, { ry: yaw }); r.box('hull', x, 0.88 * s, z, 1.0 * s, 0.22 * s, 0.44 * s, '#4a4644', { ry: yaw });
    r.cone('hull', x + c * 0.75 * s, 0.88 * s, z - sn * 0.75 * s, 0.17 * s, 0.6 * s, 5, '#4a4644', { rz: -PI / 2, ry: yaw }); CI.collC(x, z, 0.8 * s);
  }
  function hammer(r, x, y, z, yaw) { r.box('deco', x, y, z, 0.7, 0.05, 0.05, WOODD, { ry: yaw }); r.box('hull', x + Math.cos(yaw) * 0.3, y + 0.02, z - Math.sin(yaw) * 0.3, 0.14, 0.14, 0.14, STEEL, { ry: yaw }); }
  function shield(r, x, y, z, yaw, rad, col) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    r.cyl('deco', x, y, z, rad, rad, 0.12, 16, col, { rx: PI / 2, ry: yaw }); r.tor('hull', x, y, z, rad, 0.05, IRON, { ry: yaw, a: 4, s: 18 }); r.sph('hull', x + s * 0.1, y, z + c * 0.1, rad * 0.22, STEEL, { sz: 0.5, ry: yaw });
    r.box('hull', x + s * 0.07, y, z + c * 0.07, rad * 1.9, 0.09, 0.04, IRON, { ry: yaw }); r.box('hull', x + s * 0.07, y, z + c * 0.07, 0.09, rad * 1.9, 0.04, IRON, { ry: yaw });
  }
  // curva de varillas (cuernos, colmillos, tubos curvos)
  function curve(r, b, pts, r0, r1, col, seg) { for (let i = 1; i < pts.length; i++) { const t = (i - 0.5) / (pts.length - 1), a = pts[i - 1], c = pts[i]; rod(r, b, a[0], a[1], a[2], c[0], c[1], c[2], r0 + (r1 - r0) * t, col, seg || 6); } }
  function horn(r, x, y, z, ax, az, len, rad, col, up) {
    const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([x + ax * len * 0.62 * t, y + len * (up != null ? up : 0.9) * t * t * 1.1 + len * 0.05 * t, z + az * len * 0.62 * t]); }
    curve(r, 'deco', pts, rad, rad * 0.12, col || BONE, 6);
  }
  function bottle(r, x, y, z, col, glow) { r.cyl(glow ? 'glow' : 'deco', x, y + 0.14, z, 0.07, 0.09, 0.28, 6, col); r.cyl('deco', x, y + 0.34, z, 0.03, 0.04, 0.12, 5, col); r.box('deco', x, y + 0.42, z, 0.05, 0.05, 0.05, WOOD); }
  function mug(r, x, y, z, col) { r.cyl('deco', x, y + 0.1, z, 0.08, 0.07, 0.2, 7, col || WOODL); r.box('deco', x + 0.1, y + 0.1, z, 0.03, 0.12, 0.03, IRON); }
  function mannequin(r, x, z, yaw, rng, plate) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    r.cyl('deco', x, 0.9, z, 0.06, 0.06, 1.8, 5, WOODD); r.box('deco', x, 0.06, z, 0.8, 0.12, 0.6, WOODD, { ry: yaw }); r.box('deco', x, 1.55, z, 1.0, 0.06, 0.06, WOODD, { ry: yaw });
    r.box('hull', x, 1.25, z, 0.78, 0.9, 0.42, plate ? '#4a4644' : LEATH, { ry: yaw, j: 0.1 }); for (let i = 0; i < 4; i++) r.box('hull', x + s * 0.22, 0.95 + i * 0.22, z + c * 0.22, 0.8, 0.05, 0.04, IRON2, { ry: yaw });
    for (const q of [-1, 1]) { r.sph('deco', x + c * q * 0.5, 1.62, z - s * q * 0.5, 0.26, FURC, { sy: 0.7, j: 0.2 }); r.box('hull', x + c * q * 0.5, 1.25, z - s * q * 0.5, 0.16, 0.7, 0.16, IRON, { ry: yaw }); }
    r.box('hull', x, 0.7, z, 0.82, 0.14, 0.46, '#2a1e18', { ry: yaw }); r.box('hull', x, 0.34, z, 0.5, 0.64, 0.26, IRON2, { ry: yaw });
    r.dome('hull', x, 1.82, z, 0.27, STEEL); r.cyl('hull', x, 1.74, z, 0.27, 0.27, 0.08, 10, IRON); horn(r, x + c * 0.2, 1.9, z - s * 0.2, c, -s, 0.7, 0.05, BONE, 0.8); horn(r, x - c * 0.2, 1.9, z + s * 0.2, -c, s, 0.7, 0.05, BONE, 0.8);
    CI.collC(x, z, 0.55);
  }

  // ===================================================================
  // LA FORJA
  // ===================================================================
  B.forja = function (R, w) {
    const r = R.forja, rng = mulberry32(4101), fx = mkFx(), HX = (a, b) => a + (b - a) * rng();
    // suelo: manchas de ceniza y placas
    floorPlate(r, '#3a302a');
    for (let i = 0; i < 50; i++) r.cyl('deco', HX(-110, -52), 0.03, HX(-34.5, -1.5), HX(0.6, 1.6), HX(0.6, 1.6), 0.02, 9, i % 3 ? '#171210' : '#2a201a', { sx: HX(0.8, 1.6), j: 0.1 });
    // ---- hornos ----
    [[-98, 0], [-80, 1], [-62, 2]].forEach(([x, i]) => {
      const zc = -33.4;
      for (const s of [-1, 1]) r.box('hull', x + s * 2.3, 2.1, zc, 1.4, 4.2, 3.6, i === 1 ? '#4a3a32' : '#3a2e2a', { j: 0.12 });
      r.box('hull', x, 3.55, zc, 3.2, 1.3, 3.6, '#2e2420'); r.box('hull', x, 4.4, zc, 6.8, 0.5, 4.0, IRON);
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) r.box('hull', x + s * 2.3, 0.5 + k * 1.0, -31.57, 1.45, 0.07, 0.05, IRON2);
      r.box('hull', x, 2.95, -31.55, 3.6, 0.22, 0.2, IRON); for (const s of [-1, 1]) r.box('hull', x + s * 1.7, 1.45, -31.55, 0.2, 2.9, 0.2, IRON);
      r.box('glow', x, 1.4, -34.95, 3.2, 2.8, 0.1, LAVA); r.box('glow', x, 0.12, zc, 3.2, 0.16, 3.4, EMBER);
      fx.flame(r, x - 0.8, 0.2, -33.5, 1.2); fx.flame(r, x + 0.7, 0.2, -33.9, 1.5); fx.flame(r, x, 0.2, -32.7, 1.0);
      // campana y chimenea hasta el techo, con respiradero
      r.cyl('hull', x, 9.4, zc, 1.0, 3.9, 9.6, 4, '#2a2220', { ry: PI / 4 }); r.cyl('hull', x, 8, zc, 2.92, 2.96, 0.3, 4, RUST, { ry: PI / 4 }); r.cyl('hull', x, 5.6, zc, 3.7, 3.74, 0.25, 4, RUST, { ry: PI / 4 });
      r.box('glow', x, 6.6, -30.55, 1.8, 0.12, 0.05, EMBER); for (let k = -2; k <= 2; k++) r.box('hull', x + k * 0.34, 6.6, -30.5, 0.06, 0.4, 0.06, IRON2);
      CI.coll(x - 3.4, -35.2, x + 3.4, -31.4);
      fx.lit(CI.light(x, 2.3, -29.8, FIRE, 6, 32), 0.3, 9);
      // lingotes y carbón junto al horno
      for (let k = 0; k < 6; k++) r.box('hull', x + 3.6 + (k % 3) * 0.6, 0.15 + Math.floor(k / 3) * 0.28, -32.2 + (k % 2) * 0.3, 0.55, 0.26, 0.28, '#7a746c', { j: 0.2 });
      // cartel de la boca
      if (i === 1) { for (let k = -1; k <= 1; k += 2) { P.skull(r, x + k * 1.2, 4.95, -31.3, 1.2); } }
      if (i === 2) { for (let k = 0; k < 4; k++) P.skull(r, x - 1.6 + k * 1.05, 4.92, -31.3, 0.9); }
    });
    // fuelle de cuero junto al primer horno
    const bg = new THREE.Group(); bg.position.set(-92.4, 0.45, -33.2); r.extra.add(bg);
    const lm = stdm(LEATH, { metalness: 0.05, roughness: 0.9 }), wm = stdm(WOOD, { metalness: 0.05 }), leather = bx(bg, lm, 0, 0.45, 0, 1.2, 0.9, 0.9), top = bx(bg, wm, 0, 0.95, 0, 1.4, 0.1, 1.0); bx(bg, wm, 0, 0, 0, 1.4, 0.1, 1.0); bx(bg, stdm(IRON), 0.9, 1.4, 0, 0.08, 1.2, 0.08);
    fx.fn((dt, t) => { const s = 0.78 + 0.22 * Math.sin(t * 1.9); leather.scale.y = s; leather.position.y = 0.05 + 0.45 * s; top.position.y = 0.05 + 0.9 * s + 0.05; });
    rod(r, 'hull', -93.0, 0.95, -33.2, -98.2, 0.95, -33.8, 0.12, IRON); CI.coll(-93.2, -33.7, -91.5, -32.6);
    // ---- canal de metal fundido ----
    r.box('hull', -80, 0.07, -28.6, 49, 0.14, 1.3, DARK); r.box('glow', -80, 0.13, -28.6, 49, 0.04, 0.62, LAVA);
    for (const x of [-98, -80, -62]) { r.box('hull', x, 0.35, -31.0, 0.7, 0.14, 0.9, IRON2, { rx: 0.3 }); r.box('glow', x, 0.14, -30.1, 0.4, 0.04, 2.2, LAVA); }
    for (let k = 0; k < 4; k++) { r.box('hull', -57.4 + k * 0.02, 0.16, -28.6, 1.1, 0.3, 0.9, IRON2); } r.box('glow', -57.4, 0.33, -28.6, 0.9, 0.03, 0.62, LAVA);
    // rail, carro y crisol colgante
    r.box('hull', -80, 11.6, -28.6, 54, 0.5, 0.6, IRON); r.box('hull', -80, 11.15, -28.6, 54, 0.12, 1.2, IRON2);
    for (const x of [-106, -92, -78, -64, -54]) rod(r, 'hull', x, 11.6, -28.6, x, 14.0, -28.6, 0.08, IRON, 5);
    const cg = new THREE.Group(); cg.position.set(-80, 11.2, -28.6); r.extra.add(cg);
    const ironM = stdm(IRON), pg = new THREE.Group(); cg.add(pg); bx(cg, ironM, 0, 0.1, 0, 1.6, 0.4, 0.9);
    for (let k = 0; k < 34; k++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 4, 8), ironM); l.position.y = -0.2 - k * 0.2; l.rotation.y = (k % 2) * PI / 2; pg.add(l); }
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.62, 1.3, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#2a2422', roughness: 0.6, metalness: 0.7, side: THREE.DoubleSide })); cup.position.y = -7.6; pg.add(cup);
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 12), ironM); cb.position.y = -8.2; pg.add(cb);
    const melt = new THREE.Mesh(new THREE.CircleGeometry(0.9, 14), bas(new THREE.Color(3.4, 1.5, 0.35))); melt.rotation.x = -PI / 2; melt.position.y = -7.1; pg.add(melt);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 5, 16), ironM); rim.rotation.x = PI / 2; rim.position.y = -6.96; pg.add(rim);
    for (const s of [-1, 1]) bx(pg, ironM, s * 1.0, -7.0, 0, 0.14, 0.14, 0.14);
    const cLight = CI.light(-80, 3.2, -27.2, LAVA, 4.5, 24); fx.lit(cLight, 0.35, 6);
    fx.fn((dt, t) => { cg.position.x = -80 + 6.5 * Math.sin(t * 0.11); pg.rotation.z = 0.045 * Math.sin(t * 0.8); pg.rotation.x = 0.02 * Math.sin(t * 0.6 + 1); });
    // ---- yunques y puestos de trabajo ----
    [[-97, -26.2], [-71, -26.2]].forEach(([x, z], i) => {
      anvil(r, x, z, i ? 0.4 : -0.3, 1.1); r.box('glow', x - 0.1, 1.08, z, 0.42, 0.05, 0.15, LAVA, { ry: 0.2 });
      P.barrel(r, x + 2.4, z - 0.4, 0.9, { c: '#2a3a40' }); r.cyl('glow', x + 2.4, 0.97, z - 0.4, 0.34, 0.34, 0.02, 10, glowTeal());
      r.box('deco', x - 2.2, 0.4, z - 0.3, 0.9, 0.8, 0.6, WOOD); hammer(r, x - 2.2, 0.86, z - 0.3, 0.5); hammer(r, x - 2.1, 0.86, z - 0.1, -0.4); CI.coll(x - 2.65, z - 0.6, x - 1.75, z);
      r.box('hull', x, 5.6, z, 0.12, 0.12, 0.12, IRON); chain(r, x - 0.9, 7.5, 14, z); r.box('hull', x - 0.9, 7.2, z, 0.5, 0.06, 0.06, IRON); r.box('hull', x - 0.9, 6.9, z, 0.04, 0.5, 0.04, STEEL);
    });
    function glowTeal() { return new THREE.Color(0.3, 1.0, 1.3); }
    talk(-97, 1.4, -26, 4.5, 'Examinar el yunque', 'El yunque tiene una muesca con forma de colmillo. «Cada hacha del Clan lleva la marca del herrero», dicen.', 4800);
    // ---- molino de afilar ----
    { const gx = -72, gz = -3.6; r.box('deco', gx - 0.7, 0.55, gz, 0.12, 1.1, 0.7, WOODD); r.box('deco', gx + 0.7, 0.55, gz, 0.12, 1.1, 0.7, WOODD); r.box('deco', gx, 0.2, gz, 1.5, 0.12, 0.8, WOODD); r.box('hull', gx, 1.15, gz, 0.2, 0.2, 0.2, IRON);
      const sg = new THREE.Group(); sg.position.set(gx, 1.0, gz); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 18), stdm('#8a8480', { metalness: 0.05, roughness: 0.95 })); st.rotation.z = PI / 2; sg.add(st); r.extra.add(sg); fx.spin(sg, 'x', 2.4); CI.coll(gx - 0.9, gz - 0.5, gx + 0.9, gz + 0.5); }
    // ---- bancos de trabajo ----
    P.table(r, -64, -3.4, 5, 1.5); for (let i = 0; i < 4; i++) hammer(r, -66 + i * 1.0, 0.98, -3.4 + (i % 2) * 0.3, i * 0.7); r.box('hull', -62.2, 1.1, -3.4, 0.4, 0.3, 0.5, IRON); r.box('glow', -65.2, 0.99, -3.6, 0.5, 0.06, 0.18, LAVA, { ry: 0.3 });
    for (let i = 0; i < 3; i++) r.box('hull', -61.6 + i * 0.4, 1.05, -3.0, 0.34, 0.12, 0.1, '#5a5450', { ry: i });
    P.table(r, -54.6, -4.6, 2.4, 1.3, {}); r.box('deco', -54.6, 1.2, -4.6, 1.4, 0.5, 0.8, LEATH);
    // ---- percheros de hachas a medio forjar ----
    [-91, -85, -79].forEach((x, i) => { P.rack(r, x, -2.9, 0, 4); for (let k = 0; k < 5; k++) if ((k + i) % 2 === 0) r.box('glow', x + (k - 2) * 0.7, 1.9, -2.85, 0.3, 0.2, 0.04, LAVA); });
    // ---- fundición de cascos del Consejo ----
    { const px = -100, pz = -6;
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; rod(r, 'hull', px + Math.cos(a) * 1.5, 0, pz + Math.sin(a) * 1.5, px + Math.cos(a) * 1.1, 1.3, pz + Math.sin(a) * 1.1, 0.1, IRON); }
      r.cyl('hull', px, 1.9, pz, 1.65, 1.1, 1.4, 14, '#2a2422'); r.tor('hull', px, 2.6, pz, 1.65, 0.1, IRON, { rx: PI / 2, a: 4, s: 16 }); r.cyl('glow', px, 2.55, pz, 1.5, 1.5, 0.04, 14, LAVA);
      for (let k = 0; k < 4; k++) { const a = k * 1.7; r.dome('hull', px + Math.cos(a) * 0.7, 2.5, pz + Math.sin(a) * 0.7, 0.42, CBLUE, { sy: 0.9 }); r.box('gold', px + Math.cos(a) * 0.7, 2.75, pz + Math.sin(a) * 0.7, 0.1, 0.18, 0.5, CGOLD, { ry: a }); }
      fx.flame(r, px, 0.25, pz, 1.1); fx.lit(CI.light(px, 1.6, pz, FIRE, 4.5, 22), 0.3, 8); CI.collC(px, pz, 1.9);
      fx.steam(r, px, 2.9, pz, { n: 8, h: 6, size: 0.5, op: 0.3, col: '#8a7a70', speed: 0.6 });
      talk(px, 1.8, pz, 4.5, 'Mirar la olla de fundición', 'Cascos azules del Consejo se derriten entre brasas. «De cada yelmo sale un hacha», murmura un herrero.', 5200); }
    // ---- chatarra robada al Consejo (esquina SO) ----
    for (let i = 0; i < 26; i++) { const x = HX(-110.5, -104), z = HX(-9, -1.5); r.box('hull', x, HX(0.2, 1.2), z, HX(0.6, 1.8), HX(0.3, 1.0), HX(0.6, 1.6), ['#4a3a30', RUST, '#5a5450', IRON][(rng() * 4) | 0], { ry: HX(0, 3), rx: HX(-0.3, 0.3), j: 0.2 }); }
    for (let i = 0; i < 5; i++) { const x = HX(-110, -105), z = HX(-8, -2.5), y = HX(0.9, 1.6); r.dome('hull', x, y, z, 0.42, CBLUE, { sy: 0.9 }); r.box('gold', x, y + 0.25, z, 0.08, 0.2, 0.5, CGOLD); }
    for (let i = 0; i < 4; i++) { const x = HX(-110, -105), z = HX(-8, -3); rod(r, 'hull', x, 0.5, z, x + HX(1, 2.4) * (i % 2 ? 1 : -1), HX(1.2, 2.4), z + HX(-1, 1), 0.07, '#2a4aa0'); r.box('gold', x, 0.5, z, 0.2, 0.1, 0.2, CGOLD); }
    for (let i = 0; i < 3; i++) r.box('hull', -108.3 + i * 0.5, 2.0 + i * 0.1, -4.6 + i * 0.4, 1.6, 0.1, 1.0, '#34478a', { ry: i * 0.5 + 0.4, rx: 0.3 - i * 0.2 });
    CI.coll(-111.2, -9.5, -103.8, -0.8);
    talk(-107, 1.5, -5, 4.5, 'Revisar la chatarra', 'Placas, yelmos y lanzas azules: botín de cada nave del Consejo que cayó sobre el Clan.', 5000);
    // ---- carbón junto al horno 3 (esquina NE) ----
    r.cone('hull', -54.2, 0.9, -33.4, 2.2, 1.8, 7, '#161210', { j: 0.2 }); for (let i = 0; i < 12; i++) r.box('glow', -55 + HX(-1, 1), HX(0.25, 1.1), -33.4 + HX(-1, 1), 0.1, 0.07, 0.1, EMBER); CI.collC(-54.2, -33.4, 1.9);
    // ---- vigas, cadenas y respiradero central ----
    for (const x of [-106, -92, -78, -64, -54]) { r.box('hull', x, 13.4, -18, 0.9, 0.7, 34.4, '#2e2420'); r.box('deco', x, 13.05, -18, 0.35, 0.08, 34.4, RUST); }
    for (const z of [-31, -18, -5]) r.box('hull', -80, 12.55, z, 60, 0.5, 0.6, '#2e2420');
    for (let i = 0; i < 9; i++) { const x = HX(-108, -54), z = HX(-33, -3); chain(r, x, 8 + rng() * 2, 12.3, z); if (i % 2) r.box('hull', x, 8.0, z, 0.4, 0.4, 0.1, STEEL, { ry: i }); else r.cone('hull', x, 7.6, z, 0.12, 0.5, 4, IRON, { rx: PI }); }
    r.cyl('hull', -76, 12.4, -18, 1.8, 3.2, 3.2, 8, '#2a2220', { ry: PI / 8 }); r.tor('glow', -76, 10.9, -18, 3.2, 0.08, EMBER, { rx: PI / 2, a: 4, s: 28 });
    for (let k = 0; k < 4; k++) rod(r, 'hull', -76 + Math.cos(k * PI / 2 + 0.78) * 3.1, 11, -18 + Math.sin(k * PI / 2 + 0.78) * 3.1, -76 + Math.cos(k * PI / 2 + 0.78) * 4.4, 13.6, -18 + Math.sin(k * PI / 2 + 0.78) * 4.4, 0.1, IRON);
    const fan = new THREE.Group(); fan.position.set(-76, 12.4, -18); for (let k = 0; k < 4; k++) { const b = bx(fan, stdm(IRON2), 0, 0, 0, 3.0, 0.06, 0.45); b.rotation.y = k * PI / 4; } r.extra.add(fan); fx.spin(fan, 'y', 1.6);
    fx.steam(r, -76, 10.5, -18, { n: 12, h: 3, size: 0.6, op: 0.3, col: '#6a5a50', spread: 1.2, speed: 0.5 });
    // luces de techo colgantes
    for (const [x, z] of [[-100, -16], [-60, -14], [-88, -8]]) { chain(r, x, 9.2, 13.8, z); P.lantern(r, x, 8.7, z, { i: 5.5, d: 34 }); }
    for (const [x, z] of [[-104, -22], [-56, -24], [-76, -26], [-66, -8], [-94, -20]]) fx.lit(CI.light(x, 7, z, FIRE, 4.5, 30), 0.2, 5);
    // carro con minerales y cestos
    r.box('deco', -108, 0.8, -26, 2.4, 0.8, 1.4, WOODD, { j: 0.1 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) r.cyl('hull', -108 + sx * 1.0, 0.4, -26 + sz * 0.8, 0.4, 0.4, 0.14, 10, IRON, { rz: PI / 2 });
    for (let i = 0; i < 8; i++) r.sph('hull', -108.8 + HX(0, 1.6), 1.3, -26 + HX(-0.4, 0.4), 0.28, ['#3a3430', '#6a4a2a', '#2a2622'][i % 3], { j: 0.2 }); CI.coll(-109.4, -26.9, -106.6, -25.1);
    P.barrel(r, -109.5, -33, 1.1); P.barrel(r, -108, -34, 0.9); P.crate(r, -107, -31.5, 1.6, { g: EMBER, ry: 0.2 }); P.crate(r, -105.6, -34, 1.2, { ry: -0.1 });
    P.barrel(r, -53, -8, 1); P.barrel(r, -52.2, -9.2, 0.9); P.crate(r, -53.5, -11, 1.4, { ry: 0.3 });
    // estandartes, rótulos
    CK.banner(r, -110.6, 8.5, -29, PI / 2, 3, 6); CK.banner(r, -110.6, 8.5, -7, PI / 2, 3, 6); CK.banner(r, -51.6, 9, -31, -PI / 2, 3, 6); CK.banner(r, -51.6, 9, -5, -PI / 2, 3, 6);
    sgn(r, 'LA FORJA', -50.6, 11.2, -18, -PI / 2, 9, 1.6); sgn(r, '¡CUIDADO! HIERRO Y FUEGO', -89.5, 8.6, -35.1, 0, 8.5, 1.0, '#ff9a4a'); sgn(r, '← SALA DE MOTORES', -111.0, 10.3, -18, PI / 2, 9, 1.0, '#ffb060');
    CK.emblem(r, -111.0, 7.5, -18, PI / 2, 3);
    // ---- PNJ ----
    CK.npc(w, { type: 'herrero', x: -97, z: -24.2, yaw: PI, seed: 4201, name: 'Herrero Dragomir', lines: ['Este casco azul se funde como mantequilla. Qué blandos son los del Consejo.', 'Cada golpe cuenta. Cada hacha dura una vida… o hasta la próxima batalla.'] });
    CK.npc(w, { type: 'herrero', x: -71, z: -24.2, yaw: PI, seed: 4202, name: 'Herrera Zora' });
    CK.npc(w, { type: 'herrero', x: -88, z: -8, yaw: 0, state: 'wander', area: [-96, -10, -70, -6], speed: 0.9, seed: 4203 });
    CK.npc(w, { type: 'civil', x: -62, z: -8, yaw: 1, state: 'wander', area: [-68, -11, -56, -6], speed: 1.0, cloth: '#5a4a3a', h: 1.35, hv: 0.2, seed: 4204, name: 'Aprendiz Pyotr', lines: ['Me toca acarrear carbón hasta que me crezca la barba.', '¡Cuidado, que quema!'] });
  };

  // ===================================================================
  // CANTINA «EL COLMILLO»
  // ===================================================================
  B.cantina = function (R, w) {
    const r = R.cantina, rng = mulberry32(4301), fx = mkFx(), HX = (a, b) => a + (b - a) * rng();
    floorPlate(r, '#6a4e34'); for (let z = -76.5; z < -37; z += 1.25) r.box('deco', r.cx, 0.034, z, r.w - 1.9, 0.01, 0.05, '#3a2a1c');
    // ---- barra ----
    const bz = -67, bx0 = -108, bx1 = -84, bl = bx1 - bx0, bc = (bx0 + bx1) / 2;
    r.box('deco', bc, 0.55, bz, bl, 1.1, 1.2, WOODD, { j: 0.05 }); r.box('deco', bc, 1.16, bz, bl + 0.3, 0.14, 1.7, WOODL, { j: 0.04 });
    for (let i = 0; i < 15; i++) { r.box('deco', bx0 + 0.8 + i * 1.6, 0.55, bz + 0.62, 1.5, 1.0, 0.05, i % 2 ? WOOD : '#4a3020'); }
    for (let i = 0; i < 8; i++) r.box('hull', bx0 + 0.2 + i * 3.4, 0.6, bz + 0.66, 0.14, 1.1, 0.06, IRON);
    r.box('hull', bc, 0.25, bz + 1.0, bl, 0.07, 0.07, IRON); for (let i = 0; i < 7; i++) r.box('hull', bx0 + 1 + i * 4, 0.12, bz + 1.0, 0.07, 0.25, 0.07, IRON);
    for (let i = 0; i < 6; i++) P.skull(r, bx0 + 2 + i * 4.1, 0.55, bz + 0.72, 0.9);
    for (const s of [-1, 1]) horn(r, bc + s * (bl / 2 + 0.1), 1.3, bz, s, 0, 1.6, 0.1, BONE, 0.9);
    CI.coll(bx0 - 0.3, bz - 0.9, bx1 + 0.3, bz + 0.9);
    for (let i = 0; i < 22; i++) mug(r, bx0 + 1 + i * 1.05 + HX(-0.2, 0.2), 1.23, bz + HX(-0.5, 0.5), i % 3 ? WOODL : '#8a8480');
    for (let i = 0; i < 3; i++) { const x = bx0 + 6 + i * 5; r.cyl('deco', x, 1.5, bz - 0.2, 0.42, 0.42, 0.7, 10, WOOD, { rx: PI / 2 }); r.cyl('hull', x, 1.5, bz + 0.2, 0.05, 0.05, 0.3, 5, IRON, { rx: PI / 2 }); r.tor('hull', x, 1.5, bz - 0.2, 0.43, 0.03, IRON, { a: 4, s: 12, ry: PI / 2 }); }
    // taburetes de la barra
    for (const x of [-106, -102.5, -99, -95, -91]) { r.cyl('deco', x, 0.4, -65.3, 0.3, 0.3, 0.08, 8, WOODL, { j: 0.1 }); for (let k = 0; k < 3; k++) rod(r, 'hull', x + Math.cos(k * 2.1) * 0.22, 0.0, -65.3 + Math.sin(k * 2.1) * 0.22, x + Math.cos(k * 2.1) * 0.18, 0.4, -65.3 + Math.sin(k * 2.1) * 0.18, 0.03, IRON, 4); }
    // estantes con botellas y jarras
    for (const y of [2.0, 3.3]) { r.box('deco', bc, y, -76.9, bl - 1.5, 0.12, 0.6, WOODD); for (let i = 0; i < 31; i++) if (rng() < 0.85) bottle(r, bx0 + 1 + i * 0.7, y + 0.06, -76.9 + HX(-0.1, 0.1), ['#2a6a3a', '#8a5a1a', '#6a2a1a', '#3a4a6a', '#6a6a2a'][(rng() * 5) | 0], i % 7 === 0); }
    for (const x of [bx0 + 0.9, bx1 - 0.9]) r.box('deco', x, 2.6, -76.9, 0.14, 2.4, 0.5, WOODD);
    for (let i = 0; i < 6; i++) { P.barrel(r, -107 + i * 3.4, -76.2, 0.95); }
    // ---- trofeo de bestia ----
    { const hx = -96, hy = 7.6, hz = -76.7;
      r.cyl('deco', hx, hy, hz - 0.1, 2.9, 2.9, 0.3, 18, WOODD, { rx: PI / 2 }); r.tor('hull', hx, hy, hz + 0.1, 2.9, 0.12, IRON, { a: 4, s: 26 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; r.sph('deco', hx + Math.cos(a) * 1.9, hy + Math.sin(a) * 1.7, hz + 0.9, 0.55, i % 2 ? '#4a3a2e' : '#3a2e24', { j: 0.25 }); }
      r.sph('deco', hx, hy, hz + 1.1, 1.5, '#5a4636', { sx: 1.1, sz: 1.15, j: 0.1 }); r.box('deco', hx, hy - 0.5, hz + 2.3, 1.2, 0.9, 1.6, '#4a3a2c'); r.sph('deco', hx, hy - 0.1, hz + 3.1, 0.5, '#1a1410');
      for (const s of [-1, 1]) { r.sph('glow', hx + s * 0.75, hy + 0.5, hz + 2.1, 0.17, EMBER); r.cone('deco', hx + s * 0.35, hy - 0.95, hz + 2.9, 0.1, 0.5, 5, BONE, { rx: PI }); horn(r, hx + s * 0.7, hy - 0.9, hz + 2.6, s, 0.25, 1.8, 0.17, BONE, 1.0); horn(r, hx + s * 1.25, hy + 1.1, hz + 0.9, s, 0, 3.6, 0.28, '#d8ccb0', 0.8); r.cone('deco', hx + s * 1.1, hy + 1.5, hz + 1.2, 0.2, 0.7, 5, '#3a2e24', { rz: -s * 0.4 }); }
      for (let i = -2; i <= 2; i++) r.cone('deco', hx + i * 0.22, hy - 0.95, hz + 2.95, 0.07, 0.28, 4, BONE, { rx: PI });
      for (const x of [-101.2, -90.8]) { chain(r, x, 7.6, 11.9, -76.6); P.lantern(r, x, 6.9, -76.3, { i: 3.5, d: 24 }); }
      talk(hx, 2, -70, 6, 'Examinar el trofeo', 'La cabeza de la bestia de Kovgard: la cazaron tres clanes enteros. «Por eso nadie se sienta debajo… excepto los valientes».', 5600); }
    // ---- hogar ----
    { const hx = -60;
      for (const s of [-1, 1]) r.box('hull', hx + s * 3.35, 1.7, -76.1, 2.3, 3.4, 2.2, '#4a4038', { j: 0.15 }); r.box('hull', hx, 4.7, -76.1, 9, 2.6, 2.2, '#443a32', { j: 0.15 });
      r.box('glow', hx, 1.7, -77.0, 4.6, 3.4, 0.1, glow3(2.4, 0.9, 0.25)); r.box('glow', hx, 0.1, -76.2, 4.4, 0.12, 1.8, EMBER);
      r.cyl('hull', hx, 9.1, -76.4, 1.5, 3.6, 6.2, 4, '#3a302a', { ry: PI / 4 });
      for (let k = 0; k < 4; k++) rod(r, 'deco', hx - 1.6 + k * 1.1, 0.35, -76.4 + (k % 2) * 0.3, hx - 1.0 + k * 1.1, 0.5, -75.7 - (k % 2) * 0.2, 0.22, '#3a2a1c', 6);
      fx.flame(r, hx - 1.2, 0.3, -76.3, 1.5); fx.flame(r, hx + 0.9, 0.3, -76.0, 1.7); fx.flame(r, hx - 0.1, 0.3, -76.6, 2.1);
      r.box('hull', hx, 0.08, -74.3, 6.4, 0.16, 1.2, '#2e2824'); r.box('deco', hx, 3.55, -74.95, 9.4, 0.2, 0.7, WOODD);
      for (let i = 0; i < 7; i++) P.skull(r, hx - 3.9 + i * 1.3, 3.84, -74.8, 0.9);
      shield(r, hx - 3.4, 5.4, -74.9, 0, 0.8, '#7a2a1a'); shield(r, hx + 3.4, 5.4, -74.9, 0, 0.8, '#2a4a6a');
      for (const s of [-1, 1]) horn(r, hx + s * 3.9, 4.0, -74.7, s, 0, 1.2, 0.08, BONE, 0.9);
      CI.coll(hx - 4.5, -77.2, hx + 4.5, -74.4); fx.lit(CI.light(hx, 2.3, -73.6, FIRE, 8, 38), 0.3, 8);
      P.fur(r, hx, 0.04, -71.5, 8, 3.4, 0.1); P.fur(r, hx + 5.2, 0.04, -70, 2.6, 2.2, 0.8);
      [-3, 0, 3].forEach((dx, i) => { P.chair(r, hx + dx, -71.2 - (i === 1 ? 0.4 : 0), PI, { c: '#6a3a22' }); if (i !== 1) CK.seat(r, rng, hx + dx, 0, -71.2, PI, { type: 'guerrero', arm: -0.5 }); });
      talk(hx, 1.6, -71, 5.5, 'Calentarse junto al hogar', 'El fuego del hogar nunca se apaga. Dicen que si se apagara, el Clan se acabaría esa noche.', 5200); }
    // ---- estrado y música ----
    r.box('deco', -77, 0.2, -74.1, 10, 0.4, 6.2, WOODL, { j: 0.05 }); r.box('hull', -77, 0.22, -70.98, 10.1, 0.3, 0.1, IRON); CI.coll(-82, -77.2, -72, -71);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) r.box('hull', -77 + sx * 5.04, 0.2, -76 + k * 2.3, 0.1, 0.3, 0.5, IRON);
    [[-78.5, -74.4], [-75.6, -73.6]].forEach(([x, z], i) => { r.cyl('deco', x, 0.62, z, 0.28, 0.28, 0.45, 8, WOODD); CK.seat(r, rng, x, 0.4, z, 0.3 - i * 0.6, { type: 'civil', seatY: 0.5, arm: -1.0 }); });
    { const dx = -73.3, dz = -74; r.cyl('deco', dx, 1.0, dz, 0.6, 0.55, 0.95, 12, WOOD); r.cyl('deco', dx, 1.5, dz, 0.62, 0.62, 0.05, 12, '#d8cbb0'); r.tor('hull', dx, 1.5, dz, 0.62, 0.04, IRON, { rx: PI / 2, a: 4, s: 16 }); for (let k = 0; k < 8; k++) rod(r, 'hull', dx + Math.cos(k * 0.785) * 0.62, 1.5, dz + Math.sin(k * 0.785) * 0.62, dx + Math.cos(k * 0.785 + 0.4) * 0.56, 0.6, dz + Math.sin(k * 0.785 + 0.4) * 0.56, 0.015, LEATH, 4); }
    { const dx = -80.8, dz = -75.2; r.box('deco', dx, 1.2, dz + 0.9, 0.14, 1.6, 0.14, WOODD, { rz: 0.2 }); r.box('deco', dx, 1.2, dz - 0.9, 0.14, 1.6, 0.14, WOODD, { rz: 0.2 }); r.cyl('deco', dx, 1.7, dz, 0.9, 0.9, 1.0, 14, WOOD, { rx: PI / 2 }); r.cyl('deco', dx, 1.7, dz + 0.51, 0.9, 0.9, 0.04, 14, '#d8cbb0', { rx: PI / 2 }); r.tor('hull', dx, 1.7, dz + 0.52, 0.9, 0.05, IRON, { a: 4, s: 18 }); r.box('deco', dx + 0.9, 1.7, dz + 0.9, 0.06, 0.7, 0.06, WOODL, { rz: -0.5 });
      talk(dx, 1.6, -72.5, 5, 'Golpear el tambor de guerra', '¡BUUM! … ¡BUUM! … El suelo vibra bajo tus botas. Alguien en la sala brinda a voz en grito.', 4600); }
    { const lx = -73.2, lz = -71.8; r.sph('deco', lx, 0.75, lz, 0.3, '#7a4a22', { sx: 0.85, sz: 0.4, sy: 1.1 }); r.box('deco', lx, 1.5, lz + 0.05, 0.08, 1.2, 0.05, WOODD, { rz: 0.05 }); r.box('hull', lx, 2.12, lz + 0.05, 0.14, 0.2, 0.08, IRON); r.box('deco', lx - 0.4, 0.4, lz, 0.1, 0.8, 0.4, WOODD, { rz: -0.3 }); }
    CK.banner(r, -77, 7.0, -76.9, 0, 5.2, 5.6); fx.lit(CI.light(-77, 5.5, -72, FIRE, 4.5, 28), 0.25, 7);
    // ---- mesas largas y bancos ----
    [-100, -88, -76, -64].forEach((cx, ti) => [-40.2, -46.4].forEach((tz, ri) => {
      P.table(r, cx, tz, 7, 1.6, { top: WOODL }); r.box('deco', cx, 0.9, tz, 7.3, 0.04, 0.2, '#8a2a1a', { j: 0.1 });
      for (const [bzz, yaw] of [[tz - 1.3, 0], [tz + 1.3, PI]]) {
        P.bench(r, cx, bzz, 6.6, 0); CI.coll(cx - 3.3, bzz - 0.3, cx + 3.3, bzz + 0.3);
        for (const k of [-2.5, -0.85, 0.85, 2.5]) if (rng() < 0.6) CK.seat(r, rng, cx + k + HX(-0.15, 0.15), 0, bzz, yaw, { type: rng() < 0.72 ? 'guerrero' : 'civil', arm: -0.45 - rng() * 0.5, tilt: rng() < 0.15 ? 0.5 : 0 });
      }
      for (let i = 0; i < 7; i++) mug(r, cx - 3 + i * 1 + HX(-0.2, 0.2), 0.94, tz + HX(-0.5, 0.5), i % 3 ? WOODL : '#8a8480');
      for (let i = 0; i < 3; i++) r.cyl('deco', cx - 2 + i * 2, 0.95, tz + HX(-0.3, 0.3), 0.3, 0.3, 0.03, 10, '#8a8480');
      r.cyl('deco', cx + 1, 0.98, tz, 0.07, 0.07, 0.18, 6, '#e8dcc0'); r.sph('glow', cx + 1, 1.12, tz, 0.05, FIRE);
      r.sph('deco', cx - 0.5, 1.1, tz + 0.2, 0.3, '#8a4a2a', { sy: 0.7 }); rod(r, 'deco', cx - 0.5, 1.1, tz + 0.2, cx + 0.2, 1.2, tz + 0.3, 0.05, BONE, 5);
      P.fur(r, cx + (ti % 2 ? 3.8 : -3.8), 0.04, tz + (ri ? 3.0 : -3.0), 2.6, 2.0, ti);
    }));
    // ---- candelabros de rueda de carro ----
    [-100, -82, -64].forEach((cx, i) => { const cz = -43.4; chain(r, cx, 8.0, 11.9, cz); r.tor('hull', cx, 7.8, cz, 1.8, 0.08, IRON, { rx: PI / 2, a: 4, s: 24 }); r.tor('hull', cx, 7.8, cz, 0.8, 0.06, IRON, { rx: PI / 2, a: 4, s: 16 }); for (let k = 0; k < 4; k++) r.box('hull', cx, 7.8, cz, 3.6, 0.06, 0.06, IRON, { ry: k * PI / 4 }); for (let k = 0; k < 8; k++) { const a = k * PI / 4; r.cyl('deco', cx + Math.cos(a) * 1.8, 8.05, cz + Math.sin(a) * 1.8, 0.05, 0.05, 0.3, 5, BONE); r.sph('glow', cx + Math.cos(a) * 1.8, 8.28, cz + Math.sin(a) * 1.8, 0.07, FIRE); } fx.lit(CI.light(cx, 7.4, cz, FIRE, 6, 34), 0.2, 6 + i); });
    // vigas con jamones, ristras y pieles
    for (const z of [-70, -58, -46, -38]) r.box('hull', -80, 11.5, z, 61, 0.5, 0.5, '#2e2014');
    for (let i = 0; i < 6; i++) { const x = -104 + i * 8, z = -58; rod(r, 'deco', x, 11.3, z, x, 9.9, z, 0.02, LEATH, 4); r.sph('deco', x, 9.5, z, 0.4, '#8a4a30', { sy: 1.4, sz: 0.8 }); r.cone('deco', x, 8.9, z, 0.1, 0.5, 5, BONE, { rx: PI }); }
    for (let i = 0; i < 5; i++) { const x = -104 + i * 12, z = -70; for (let k = 0; k < 5; k++) r.sph('deco', x + k * 0.22, 10.4 - Math.abs(k - 2) * 0.1, z, 0.18, ['#8a2a1a', '#c8a040', '#6a8a3a'][k % 3]); }
    // ---- cascos en la esquina SO ----
    [[1.0, -39.5, 1.0], [1.0, -42.8, 1.0], [2.9, -41.2, 0.9]].forEach(([y, z, rad]) => { r.cyl('deco', -109.8, y, z, rad, rad, 2.6, 14, '#5a3a22', { rx: PI / 2 }); for (const dz of [-0.9, 0.9]) r.tor('hull', -109.8, y, z + dz, rad, 0.05, IRON, { a: 4, s: 18 }); r.cyl('hull', -109.8 + rad, y, z, 0.06, 0.06, 0.4, 5, STEEL, { rz: PI / 2 }); });
    CI.coll(-111.2, -44.4, -108.4, -37.8);
    // ---- decoración de pared ----
    [[-75, 0], [-71, 1], [-67, 2], [-63.4, 3], [-50, 0], [-46, 1], [-42, 2], [-38.4, 3]].forEach(([z, k]) => shield(r, -110.8, 5.2, z, PI / 2, 0.85, ['#7a2a1a', '#2a4a6a', '#6a5a2a', '#3a3a3a'][k]));
    for (const z of [-48, -40]) { r.box('hull', -110.9, 7.4, z, 0.1, 0.12, 1.8, IRON, { ry: 0 }); }
    CK.banner(r, -110.6, 8, -70, PI / 2, 3, 6); CK.banner(r, -110.6, 8, -44, PI / 2, 3, 6); for (const x of [-100, -82, -64]) CK.banner(r, x, 7.2, -37.7, PI, 3.2, 5.6);
    P.totem(r, -53, -74, 7); P.totem(r, -53, -40, 6.4); P.brazier(r, -109.3, -49.5, 1, { i: 4, d: 26 });
    P.crate(r, -109.6, -65.2, 1.0, {}); P.crate(r, -110.2, -63.6, 0.8, {});
    sgn(r, 'CANTINA «EL COLMILLO»', -96, 11, -76.9, 0, 14, 1.4); sgn(r, '¡BEBE Y CANTA!', -50.6, 9.6, -57, -PI / 2, 7, 1.0, '#ffb060'); sgn(r, '← BARRACONES', -111.0, 9.8, -57, PI / 2, 7, 1.0, '#ffb060');
    // ---- interacción y PNJ ----
    const drinks = ['Cantinero: «Hidromiel de la casa. Dulce al principio, traidora al final».', 'Cantinero: «Cerveza negra del Clan. Aguanta más tú que ella».', 'Cantinero: «Aguardiente de bayas rojas. Primera ronda gratis… de una sola gota».', 'Cantinero: «Caldo de huesos con pan duro. Cura mal de amores y cansancio».'];
    let di = 0; talk(-96, 1.4, -64.2, 5.5, 'Pedir una bebida al cantinero', drinks[0], 4800, () => { UI.subtitle(drinks[di++ % drinks.length], 5200); });
    CK.npc(w, { type: 'civil', x: -96, z: -69.4, yaw: 0, cloth: '#6a3a1a', h: 1.7, hv: 0.2, seed: 4401, name: 'Cantinero Yarik', lines: ['¿Qué te sirvo, forastero? El Colmillo nunca cierra.', 'Aquí se bebe, se canta y se lloran los muertos. En ese orden.', 'Si buscas pelea, la arena queda al otro lado de la plaza. Aquí rompes una jarra y pagas dos.'] });
    CK.npc(w, { type: 'guerrero', x: -88.5, z: -64.6, yaw: PI, seed: 4402 }); CK.npc(w, { type: 'capitan', x: -93, z: -64.6, yaw: PI * 0.9, seed: 4403, name: 'Capitán Ostrava' });
    for (let i = 0; i < 3; i++) CK.npc(w, { type: i === 1 ? 'civil' : 'guerrero', x: -98 + i * 12, z: -57, yaw: i, state: 'wander', area: [-104, -62, -58, -52], speed: 0.95, seed: 4410 + i });
    CK.npc(w, { type: 'civil', x: -66, z: -70, yaw: 0, state: 'wander', area: [-70, -73, -62, -69], speed: 0.8, cloth: '#7a4a2a', seed: 4420, name: 'Sirvienta Mila', lines: ['¡Cuidado, cuidado, que voy cargada!', 'Dos jarras para la mesa de los hermanos Torek.'] });
  };
  function glow3(r, g, b) { return new THREE.Color(r, g, b); }

  // ===================================================================
  // HACHERÍA Y ARMERÍA
  // ===================================================================
  function grind(r, fx, gx, gz, yaw) {
    const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
    for (const q of [-1, 1]) r.box('deco', gx + c * q * 0.7, 0.55, gz - s * q * 0.7, 0.12, 1.1, 0.7, WOODD, { ry: yaw || 0 }); r.box('deco', gx, 0.2, gz, 1.5, 0.12, 0.8, WOODD, { ry: yaw || 0 }); r.box('hull', gx, 1.15, gz, 0.2, 0.2, 0.2, IRON);
    const sg = new THREE.Group(); sg.position.set(gx, 1.0, gz); sg.rotation.y = yaw || 0; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 18), stdm('#8a8480', { metalness: 0.05, roughness: 0.95 })); st.rotation.z = PI / 2; const inner = new THREE.Group(); inner.add(st); sg.add(inner); r.extra.add(sg); fx.spin(inner, 'x', 2.4);
    const hw = Math.abs(c) * 0.9 + Math.abs(s) * 0.5, hd = Math.abs(s) * 0.9 + Math.abs(c) * 0.5; CI.coll(gx - hw, gz - hd, gx + hw, gz + hd);
  }
  function crossAxes(r, x, y, z, yaw, len) {
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    for (const s of [-1, 1]) {
      const bx0 = x - rx * s * len * 0.32, bz0 = z - rz * s * len * 0.32, tx = x + rx * s * len * 0.32, tz = z + rz * s * len * 0.32;
      rod(r, 'deco', bx0, y - len * 0.5, bz0, tx, y + len * 0.5, tz, 0.045, WOODD, 5); r.box('hull', tx + rx * s * 0.12, y + len * 0.46, tz + rz * s * 0.12, 0.55, 0.42, 0.07, STEEL, { ry: yaw }); r.cone('hull', tx, y + len * 0.56, tz, 0.05, 0.25, 4, STEEL);
    }
  }
  function mace(r, x, y, z, yaw) { r.box('deco', x, y, z, 0.06, 1.2, 0.06, WOODD, { ry: yaw || 0 }); r.sph('hull', x, y + 0.7, z, 0.2, IRON); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; r.cone('hull', x + Math.cos(a) * 0.2, y + 0.7, z + Math.sin(a) * 0.2, 0.05, 0.16, 4, STEEL, { rz: -Math.cos(a) * PI / 2, rx: Math.sin(a) * PI / 2 }); } }
  function arrows(r, x, y, z, n, rng) { for (let i = 0; i < n; i++) { const a = rng() * TAU, d = rng() * 0.3; rod(r, 'deco', x + Math.cos(a) * d, y, z + Math.sin(a) * d, x + Math.cos(a) * d * 1.6, y + 0.9, z + Math.sin(a) * d * 1.6, 0.012, WOODL, 4); r.box('deco', x + Math.cos(a) * d * 1.6, y + 0.95, z + Math.sin(a) * d * 1.6, 0.1, 0.16, 0.02, i % 2 ? '#a8461e' : BONE, { ry: a }); } }

  B.armeria = function (R, w) {
    const r = R.armeria, rng = mulberry32(4501), fx = mkFx(), HX = (a, b) => a + (b - a) * rng();
    floorPlate(r, '#4a423c'); for (let x = -108; x < -52; x += 4) r.box('deco', x, 0.034, r.cz, 0.05, 0.01, r.d - 2, '#2a2420'); for (let z = -108; z < -80; z += 4) r.box('deco', r.cx, 0.036, z, r.w - 2, 0.01, 0.05, '#2a2420');
    // ---- pared norte: percheros de hachas, escudos y hachas cruzadas ----
    [-106, -98, -90, -82, -74, -66, -58].forEach((x, i) => {
      P.rack(r, x, -110.3, 0, 3.6); shield(r, x - 1.1, 5.4, -110.85, 0, 0.8, ['#7a2a1a', '#2a4a6a', '#6a5a2a', '#3a3a3a', '#5a2a4a'][i % 5]); shield(r, x + 1.1, 5.4, -110.85, 0, 0.8, ['#3a3a3a', '#7a2a1a', '#2a4a6a', '#6a5a2a', '#7a2a1a'][i % 5]); crossAxes(r, x, 7.0, -110.8, 0, 2.2);
      for (let k = 0; k < 4; k++) mace(r, x - 1.2 + k * 0.8, 0.55 + 0.0, -109.9 + 0.5, 0);
    });
    // segunda fila de maniquíes y percheros de lanzas
    [-102, -86, -70].forEach((x, i) => { P.rack(r, x, -104.0, 0, 3.4); for (let k = 0; k < 4; k++) rod(r, 'deco', x - 1.2 + k * 0.8, 0.0, -103.6, x - 1.2 + k * 0.8, 3.6, -103.6, 0.04, WOODD, 4); });
    for (const [x, z, yaw] of [[-62, -104.5, 0.3], [-57, -104.5, -0.2], [-54, -107.5, 0.5]]) mannequin(r, x, z, yaw, rng, true);
    for (const [x, z, yaw] of [[-56, -83.5, PI], [-60.5, -83.5, PI - 0.3], [-65, -83.5, PI + 0.3]]) mannequin(r, x, z, yaw, rng, i3(x));
    function i3(x) { return x > -60; }
    // mesa central de armas
    P.table(r, -80, -107, 6, 1.5, { top: '#4a3020' }); for (let i = 0; i < 5; i++) { const x = -82.4 + i * 1.2; rod(r, 'deco', x, 1.0, -107 + (i % 2) * 0.2, x + 0.6, 1.0, -107.2 + (i % 2) * 0.2, 0.03, WOODD, 4); r.box('hull', x + 0.7, 1.02, -107.2 + (i % 2) * 0.2, 0.3, 0.1, 0.22, STEEL, { ry: i }); }
    // hacha ceremonial doble sobre peana
    r.cyl('hull', -80, 0.3, -101.5, 0.7, 0.9, 0.6, 10, IRON2); rod(r, 'deco', -80, 0.6, -101.5, -80, 4.2, -101.5, 0.07, WOODD, 6); for (const s of [-1, 1]) { r.box('hull', -80 + s * 0.6, 3.7, -101.5, 1.1, 0.9, 0.08, STEEL, { rz: s * 0.2 }); r.cone('hull', -80 + s * 1.25, 3.7, -101.5, 0.35, 0.5, 4, STEEL, { rz: -s * PI / 2 }); } r.cone('hull', -80, 4.4, -101.5, 0.08, 0.4, 5, STEEL); r.tor('glow', -80, 0.62, -101.5, 0.55, 0.03, EMBER, { rx: PI / 2, a: 4, s: 16 }); CI.collC(-80, -101.5, 0.8);
    // ---- panel del botín del Consejo (pared oeste) ----
    r.box('deco', -110.7, 4.3, -105.6, 0.2, 5.0, 9.6, '#3a2818', { j: 0.05 }); r.box('hull', -110.55, 6.9, -105.6, 0.14, 0.2, 9.8, IRON); r.box('hull', -110.55, 1.8, -105.6, 0.14, 0.2, 9.8, IRON);
    for (let i = 0; i < 5; i++) { const z = -109.4 + i * 1.9; rod(r, 'deco', -110.2, 1.9, z, -110.2, 3.6, z + 0.1, 0.07, '#2a4aa0', 6); r.box('gold', -110.2, 3.65, z + 0.1, 0.16, 0.12, 0.16, CGOLD); rod(r, 'deco', -110.2, 4.0, z + 0.3, -110.2, 6.2, z + 1.1, 0.07, '#2a4aa0', 6); r.cone('gold', -110.2, 6.3, z + 1.15, 0.1, 0.4, 5, CGOLD, { rx: -0.5 }); }
    for (const z of [-108.6, -104.2, -100.8]) { r.dome('hull', -110.1, 3.1, z, 0.4, CBLUE, { sy: 0.9, rz: -PI / 2 }); r.box('gold', -110.0, 3.3, z, 0.1, 0.12, 0.5, CGOLD); }
    shield(r, -110.2, 2.4, -106.6, PI / 2, 0.75, CBLUE); shield(r, -110.2, 2.4, -102.6, PI / 2, 0.75, '#3a5ab0'); for (let i = 0; i < 3; i++) r.box('hull', -110.2, 5.4, -107.8 + i * 2, 0.1, 0.9, 0.7, '#34478a', { ry: 0.4 * i, rx: 0.3 });
    sgn(r, 'BOTÍN DEL CONSEJO', -110.6, 7.9, -105.6, PI / 2, 8.5, 1.1, '#8ac0ff');
    talk(-107.5, 1.6, -105, 5.5, 'Examinar el botín del Consejo', 'Lanzas azules partidas por la mitad, yelmos abollados… «Cada pieza, un soldado que se rindió tarde», murmura alguien.', 5600);
    // ---- puestos de afilado ----
    [[-104, 0], [-84, 1], [-66, 2]].forEach(([x, i]) => {
      P.table(r, x, -86, 4, 1.4, { top: '#4a3020' }); for (let k = 0; k < 3; k++) { r.box('hull', x - 1.2 + k * 1.1, 0.99, -86 + (k - 1) * 0.2, 0.7, 0.05, 0.2, STEEL, { ry: k * 0.5 }); r.box('deco', x - 1.2 + k * 1.1 - 0.4, 0.99, -86 + (k - 1) * 0.2, 0.3, 0.06, 0.07, WOODD); }
      r.box('hull', x + 1.4, 1.02, -85.6, 0.3, 0.06, 0.12, '#8a8480'); mug(r, x - 1.6, 0.95, -86.3, '#8a8480');
      if (i !== 1) { grind(r, fx, x + (i ? -3.2 : 3.2), -86, 0); }
    });
    r.cyl('deco', -104, 0.4, -84.3, 0.3, 0.3, 0.08, 8, WOODL); CK.seat(r, rng, -104, 0, -84.3, PI, { type: 'guerrero', seatY: 0.43, arm: -0.8 });
    // ---- cajas de munición, barriles con flechas ----
    [-108, -97, -77, -63, -54].forEach((x, i) => { P.crate(r, x, -80.0, 1.3, { ry: HX(-0.2, 0.2), g: EMBER }); arrows(r, x, 1.3, -80.0, 4, rng); if (i % 2) P.crate(r, x + 1.4, -80.1, 1.0, {}); });
    [-102, -101, -73, -72.2].forEach((x, i) => { P.barrel(r, x, -80.3 - (i % 2) * 0.1, 1.0); arrows(r, x, 1.1, -80.3, 5, rng); });
    for (let i = 0; i < 9; i++) shield(r, -108 + i * 6.2, 5.6, -79.2, PI, 0.85, ['#7a2a1a', '#2a4a6a', '#6a5a2a', '#3a3a3a'][i % 4]);
    // ---- techo: cadenas con hachas colgadas, vigas ----
    for (const x of [-104, -88, -72, -56]) r.box('hull', x, 9.4, -95, 0.7, 0.6, 32.4, '#2e2420');
    for (let i = 0; i < 12; i++) { const x = HX(-108, -54), z = HX(-108, -82); if (Math.abs(z + 95) < 4.5) continue; chain(r, x, 6.5 + rng() * 1.5, 9.0, z); r.box('hull', x, 6.2, z, 0.5, 0.4, 0.07, STEEL, { ry: i }); rod(r, 'deco', x, 6.1, z, x, 4.8, z, 0.035, WOODD, 4); }
    P.brazier(r, -54.5, -108, 1, { i: 4, d: 26 }); P.brazier(r, -109, -82.5, 1, { i: 4, d: 26 }); P.brazier(r, -54.5, -83, 1, { i: 3, d: 22 });
    CK.banner(r, -51.6, 7, -106, -PI / 2, 3, 5.4); CK.banner(r, -51.6, 7, -84, -PI / 2, 3, 5.4); CK.banner(r, -110.6, 7, -85, PI / 2, 3, 5.4);
    sgn(r, 'HACHERÍA Y ARMERÍA', -50.6, 8.5, -95, -PI / 2, 9, 1.1); sgn(r, '← ENFERMERÍA', -111.0, 8.5, -95, PI / 2, 7, 1.0, '#ffb060');
    // ---- PNJ ----
    CK.npc(w, { type: 'herrero', x: -84, z: -84.2, yaw: PI, seed: 4601, name: 'Armero Bogdan', lines: ['Cada hacha tiene su dueño y cada dueño su hacha. No se prestan.', 'Esa lanza azul del Consejo es bonita. Para colgar de la pared. No sirve para pelear.', '¿Quieres afilar algo? Con gusto. Pero el filo se paga con respeto.'] });
    CK.npc(w, { type: 'guerrero', x: -105, z: -97, yaw: 1.57, seed: 4602, route: [[-105, -97, 2], [-58, -97, 2]] });
    CK.npc(w, { type: 'guerrero', x: -100, z: -101.5, yaw: 1.57, seed: 4603, route: [[-100, -101.5, 2], [-70, -101.5, 3], [-62, -101.5, 1]] });
  };

  // ===================================================================
  // SALA DE MOTORES · CALDERA
  // ===================================================================
  B.motores = function (R, w) {
    const r = R.motores, rng = mulberry32(4701), fx = mkFx(), HX = (a, b) => a + (b - a) * rng();
    const RX = -146, RZ = -18, RR = 7, N = 20, RED = '#a8261c';
    floorPlate(r, '#38322e'); for (let x = -166; x < -114; x += 5) r.box('deco', x, 0.034, r.cz, 0.06, 0.01, r.d - 2, '#1e1a18'); for (let z = -33; z < -2; z += 5) r.box('deco', r.cx, 0.036, z, r.w - 2, 0.01, 0.06, '#1e1a18');
    // aro de peligro en el suelo
    r.tor('glow', RX, 0.05, RZ, 9.8, 0.08, EMBER, { rx: PI / 2, a: 4, s: 48 }); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; r.box(i % 2 ? 'hull' : 'glow', RX + Math.cos(a) * 9.1, 0.04, RZ + Math.sin(a) * 9.1, 1.4, 0.03, 0.5, i % 2 ? DARK : '#c8601a', { ry: -a - PI / 2 }); }
    // ---- el reactor-caldera, a medio construir ----
    for (let tier = 0; tier < 2; tier++) for (let i = 0; i < N; i++) {
      const a = i / N * TAU, ad = ((a + PI) % TAU + TAU) % TAU - PI; if (tier === 0 && Math.abs(ad) < 0.56) continue; if (tier === 1 && a > 2.0 && a < 3.0) continue;
      const y0 = tier * 7, px = RX + Math.cos(a) * RR, pz = RZ + Math.sin(a) * RR, council = (i + tier * 3) % 7 === 3;
      r.box('hull', px, y0 + 3.5, pz, 2.35, 6.9, 0.5, council ? '#34478a' : [IRON, '#4a4440', '#5a3a2a', '#3a3028'][(rng() * 4) | 0], { ry: -a - PI / 2, j: 0.12 });
      if (council) r.box('gold', RX + Math.cos(a) * (RR + 0.28), y0 + 3.5, RZ + Math.sin(a) * (RR + 0.28), 2.0, 0.25, 0.06, CGOLD, { ry: -a - PI / 2 });
      if (i % 4 === 0) r.box('glow', RX + Math.cos(a + PI / N) * (RR + 0.27), y0 + 3.5, RZ + Math.sin(a + PI / N) * (RR + 0.27), 0.05, 6.8, 0.05, EMBER, { ry: -a - PI / 2 });
      for (const yy of [1.0, 5.6]) r.box('hull', RX + Math.cos(a) * (RR + 0.3), y0 + yy, RZ + Math.sin(a) * (RR + 0.3), 1.9, 0.12, 0.1, IRON2, { ry: -a - PI / 2 });
    }
    for (let i = 0; i < N; i++) { const a = i / N * TAU; r.cyl('hull', RX + Math.cos(a) * (RR + 0.2), 7, RZ + Math.sin(a) * (RR + 0.2), 0.12, 0.12, 14.2, 6, IRON2); }
    for (const [y, c] of [[3.5, RUST], [7, '#6a3a22'], [10.5, RUST], [14, '#6a3a22']]) r.tor('hull', RX, y, RZ, RR + 0.32, 0.2, c, { rx: PI / 2, a: 5, s: 48 });
    r.tor('glow', RX, 7, RZ, RR + 0.36, 0.05, EMBER, { rx: PI / 2, a: 4, s: 48 });
    for (const s of [-1, 1]) r.box('hull', RX + RR + 0.1, 3.6, RZ + s * 3.7, 0.7, 7.2, 0.7, IRON); r.box('hull', RX + RR + 0.25, 7.3, RZ, 0.9, 0.6, 8.0, IRON); r.box('glow', RX + RR - 0.3, 7.0, RZ, 0.1, 0.1, 7.2, EMBER);
    r.dome('hull', RX, 14, RZ, RR * 1.03, '#3a3430', { sy: 0.55, w: 24, h: 8 }); r.cyl('hull', RX, 20.9, RZ, 1.6, 1.9, 6.2, 14, '#4a4038'); r.tor('glow', RX, 18.2, RZ, 1.95, 0.07, EMBER, { rx: PI / 2, a: 4, s: 20 }); r.tor('hull', RX, 22, RZ, 1.75, 0.15, RUST, { rx: PI / 2, a: 4, s: 20 });
    r.cyl('hull', RX, 1.4, RZ, 5.6, 5.6, 2.8, 20, '#1a1614'); // basamento interior
    const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.1, 0.3), toneMapped: false }), core = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 6.4, 18), coreMat); core.position.set(RX, 3.6, RZ); r.extra.add(core);
    const rings = [1.5, 3.4, 5.4].map((y, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(3.3 + i * 0.1, 0.12, 6, 36), bas(new THREE.Color(3.2, 1.8 - i * 0.3, 0.5))); m.rotation.x = PI / 2; m.position.set(RX, y, RZ); r.extra.add(m); fx.spin(m, 'z', 0.6 + i * 0.3); return m; });
    const rl = CI.light(RX + 6, 5, RZ, EMBER, 11, 52); fx.fn((dt, t) => { const p = 0.5 + 0.5 * Math.sin(t * 1.3) + 0.15 * Math.sin(t * 7.1); coreMat.color.setRGB(2.6 + p * 0.9, 0.8 + p * 0.5, 0.25); rl.i = 3.3 * (0.8 + 0.5 * p); });
    CI.collC(RX, RZ, RR + 0.6);
    // ---- andamio en el sector suroeste ----
    const posts = []; for (let k = 0; k < 6; k++) posts.push(1.65 + k * 0.33);
    posts.forEach((a, k) => { const px = RX + Math.cos(a) * 8.9, pz = RZ + Math.sin(a) * 8.9; rod(r, 'deco', px, 0, pz, px, 13.5, pz, 0.1, '#7a5636', 6); CI.collC(px, pz, 0.25); if (k) { const qa = posts[k - 1], qx = RX + Math.cos(qa) * 8.9, qz = RZ + Math.sin(qa) * 8.9; for (const y of [3.5, 7, 10.5]) { rod(r, 'deco', qx, y, qz, px, y, pz, 0.07, '#7a5636', 5); r.box('deco', (qx + px) / 2, y + 0.05, (qz + pz) / 2, 1.7, 0.1, 1.6, '#5a3a22', { ry: -(a + qa) / 2 - PI / 2, j: 0.15 }); } rod(r, 'deco', qx, 3.5, qz, px, 7, pz, 0.05, '#7a5636', 4); rod(r, 'deco', qx, 7, qz, px, 10.5, pz, 0.05, '#7a5636', 4); } });
    for (const [y, h] of [[3.5, 0], [7, 1]]) for (let q = 0; q < 8; q++) { const a = posts[0] + 0.2 + q * 0.17; r.box('hull', RX + Math.cos(a) * 8.6, y + 0.9 * h + 0.4, RZ + Math.sin(a) * 8.6, 0.8, 0.5, 0.3, ['#34478a', IRON, RUST][q % 3], { ry: -a, j: 0.2 }); }
    rod(r, 'deco', RX + Math.cos(1.7) * 9.6, 0, RZ + Math.sin(1.7) * 9.6, RX + Math.cos(1.7) * 9.6, 7, RZ + Math.sin(1.7) * 9.6, 0.05, '#7a5636', 4); for (let k = 0; k < 14; k++) r.box('deco', RX + Math.cos(1.7) * 9.6, 0.25 + k * 0.5, RZ + Math.sin(1.7) * 9.6, 0.6, 0.05, 0.05, '#7a5636');
    // chispas de soldadura
    const wx = RX + Math.cos(2.4) * 7.6, wz = RZ + Math.sin(2.4) * 7.6, wm = bas(new THREE.Color(2.6, 3.2, 4.0)), ws = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), wm); ws.position.set(wx, 8.0, wz); r.extra.add(ws);
    const wl = CI.light(wx - 1, 8.2, wz + 1, CK.ICE, 5, 20); fx.fn((dt, t) => { const k = Math.random() < 0.55 ? 1 : 0.1; ws.visible = k > 0.5; wl.i = 1.6 * (k > 0.5 ? 0.6 + Math.random() * 0.8 : 0.05); });
    // placas robadas apiladas junto al andamio
    for (let i = 0; i < 6; i++) r.box('hull', -158 + i * 0.03, 0.12 + i * 0.22, -7.5, 3.4, 0.2, 2.2, i % 2 ? '#34478a' : IRON, { ry: 0.1 * i, j: 0.15 }); r.box('gold', -158, 1.15, -7.5, 3.0, 0.04, 0.2, CGOLD); CI.coll(-160, -8.8, -156, -6.2);
    // cadena con placa colgada
    chain(r, -151, 11, 23.9, -8.5); r.box('hull', -151, 10.4, -8.5, 2.8, 0.2, 1.6, '#34478a', { ry: 0.5 }); r.box('gold', -151, 10.4, -8.5, 2.9, 0.06, 0.2, CGOLD, { ry: 0.5 });
    // ---- tanques a presión ----
    const tanks = [[-124, -30], [-133, -30], [-124, -6], [-133, -6]];
    tanks.forEach(([x, z], i) => {
      const col = i % 2 ? '#4a4440' : '#5a4a3e', zs = z < RZ ? 1 : -1;
      r.cyl('hull', x, 4, z, 2.6, 2.6, 8, 16, col); r.dome('hull', x, 8, z, 2.6, col, { sy: 0.45, w: 16, h: 6 }); r.cyl('hull', x, 0.2, z, 2.9, 2.9, 0.4, 16, DARK);
      for (const y of [1.2, 4, 6.8]) r.tor('hull', x, y, z, 2.62, 0.1, RUST, { rx: PI / 2, a: 4, s: 20 });
      r.cyl('hull', x, 16.2, z, 0.75, 0.75, 15.6, 8, '#4a4038'); r.tor('hull', x, 12, z, 0.8, 0.1, RUST, { rx: PI / 2, a: 4, s: 12 });
      const gy = zs > 0 ? 0 : PI; r.cyl('hull', x, 4.5, z + zs * 2.62, 0.5, 0.5, 0.14, 12, DARK, { rx: PI / 2 }); r.cyl('glow', x, 4.5, z + zs * 2.7, 0.38, 0.38, 0.03, 12, i % 2 ? CK.TOXIC : FIRE, { rx: PI / 2 }); r.box('hull', x + 0.1, 4.6, z + zs * 2.74, 0.04, 0.3, 0.02, DARK, { rz: 0.6 });
      for (let k = 0; k < 10; k++) r.box('hull', x + 2.7, 0.4 + k * 0.7, z + zs * 0.4, 0.5, 0.05, 0.05, IRON2); rod(r, 'hull', x + 2.45, 0, z + zs * 0.4, x + 2.45, 7.6, z + zs * 0.4, 0.04, IRON2, 4); rod(r, 'hull', x + 2.95, 0, z + zs * 0.4, x + 2.95, 7.6, z + zs * 0.4, 0.04, IRON2, 4);
      CI.collC(x, z, 2.9);
    });
    // ---- tuberías del techo ----
    function pipe(x0, y0, z0, x1, y1, z1, rad, col) { rod(r, 'hull', x0, y0, z0, x1, y1, z1, rad, col || '#6a5a50', 8); r.sph('hull', x1, y1, z1, rad * 1.18, col || '#6a5a50'); const n = Math.floor(Math.hypot(x1 - x0, z1 - z0, y1 - y0) / 4); for (let k = 1; k <= n; k++) { const t = k / (n + 1); r.cyl('hull', x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, rad * 1.22, rad * 1.22, 0.3, 8, RUST, { rz: Math.abs(x1 - x0) > Math.abs(z1 - z0) ? PI / 2 : 0, rx: Math.abs(z1 - z0) >= Math.abs(x1 - x0) && Math.abs(y1 - y0) < 0.1 ? PI / 2 : 0 }); } }
    pipe(RX, 19.5, RZ, -113.4, 19.5, RZ, 0.55); pipe(RX, 19.5, RZ, -168, 19.5, RZ, 0.55); pipe(-124, 19.5, -18, -124, 19.5, -30, 0.42); pipe(-124, 19.5, -18, -124, 19.5, -6, 0.42); pipe(-124, 19.5, -30, -133, 19.5, -30, 0.38); pipe(-124, 19.5, -6, -133, 19.5, -6, 0.38);
    pipe(-168, 19.5, RZ, -168, 2.0, RZ, 0.5); pipe(-113.4, 19.5, RZ, -113.4, 14.5, RZ, 0.5);
    for (const [x, z] of [[-165, RZ], [-155, RZ], [-135, RZ], [-120, RZ]]) rod(r, 'hull', x, 19.9, z, x, 24, z, 0.08, IRON2, 5);
    function valve(x, y, z, yaw) { const s = Math.sin(yaw), c = Math.cos(yaw); r.tor('hull', x, y, z, 0.38, 0.05, RED, { ry: yaw, a: 5, s: 14 }); r.box('hull', x, y, z, 0.76, 0.05, 0.05, RED, { ry: yaw }); r.box('hull', x, y, z, 0.05, 0.76, 0.05, RED, { ry: yaw }); rod(r, 'hull', x, y, z, x - s * 0.4, y, z - c * 0.4, 0.04, IRON2, 5); }
    function gauge(x, y, z, yaw, col) { const s = Math.sin(yaw), c = Math.cos(yaw); r.cyl('hull', x, y, z, 0.45, 0.45, 0.14, 12, DARK, { rx: PI / 2, ry: yaw }); r.tor('hull', x + s * 0.06, y, z + c * 0.06, 0.45, 0.04, STEEL, { ry: yaw, a: 4, s: 14 }); r.cyl('glow', x + s * 0.08, y, z + c * 0.08, 0.36, 0.36, 0.03, 12, col, { rx: PI / 2, ry: yaw }); r.box('hull', x + s * 0.1, y + 0.08, z + c * 0.1, 0.03, 0.3, 0.02, DARK, { ry: yaw, rz: 0.6 }); }
    valve(-167.4, 6, RZ + 0.0, PI / 2 + 0.3); valve(-167.4, 11, RZ, PI / 2); gauge(-167.9, 8.5, RZ + 0.9, PI / 2, FIRE); valve(-114.4, 11, RZ, -PI / 2); gauge(-114.0, 9, RZ + 0.9, -PI / 2, CK.TOXIC);
    for (const [x, z, yaw] of [[-139, -34.5, 0], [-152, -34.5, 0], [-140, -1.5, PI], [-160, -1.5, PI]]) { gauge(x, 4.2, z, yaw, [FIRE, CK.TOXIC][(x | 0) % 2 ? 0 : 1]); valve(x + 1.2, 3.8, z + (z < RZ ? 0.3 : -0.3), yaw); }
    // cables gruesos
    for (const [x, z] of [[-139, -26], [-153, -26], [-139, -10], [-153, -10], [-146, -11.5]]) cable(r, x + HX(-2, 2), 24, z + HX(-3, 3), x, 15.3, z, 2.0, DARK, 0.14);
    cable(r, -168, 3, -33, RX - 6, 0.4, RZ - 6, 0.4, DARK, 0.12); cable(r, -168, 3, -1, RX - 4, 0.4, RZ + 6, 0.4, DARK, 0.12); cable(r, -141, 1.1, -33.5, RX - 5.5, 0.3, RZ - 5.5, 0.3, '#2a2220', 0.1); cable(r, -141, 1.1, -33, -150, 0.3, -24, 0.3, '#3a1a18', 0.08);
    // ---- pasarelas elevadas ----
    function walk(x0, z0, x1, z1, y, wd) {
      const horiz = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = horiz ? Math.abs(x1 - x0) : Math.abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      r.box('hull', cx, y, cz, horiz ? len : wd, 0.14, horiz ? wd : len, '#2a2622', { j: 0.05 });
      for (const q of [-1, 1]) { r.box('hull', horiz ? cx : cz * 0 + cx + q * wd / 2, y + 1.0, horiz ? cz + q * wd / 2 : cz, horiz ? len : 0.07, 0.07, horiz ? 0.07 : len, STEEL); r.box('hull', horiz ? cx : cx + q * wd / 2, y + 0.5, horiz ? cz + q * wd / 2 : cz, horiz ? len : 0.05, 0.05, horiz ? 0.05 : len, STEEL); r.box('hull', horiz ? cx : cx + q * wd / 2, y - 0.2, horiz ? cz + q * wd / 2 : cz, horiz ? len : 0.1, 0.3, horiz ? 0.1 : len, IRON2); }
      const n = Math.floor(len / 3); for (let k = 0; k <= n; k++) { const t = (k / n - 0.5) * len; for (const q of [-1, 1]) r.box('hull', horiz ? cx + t : cx + q * wd / 2, y + 0.5, horiz ? cz + q * wd / 2 : cz + t, 0.07, 1.0, 0.07, STEEL); }
    }
    const WY = 10.5; walk(-167, -33.6, -114, -33.6, WY, 2.4); walk(-146, -33.6, -146, -25.4, WY, 2.2); walk(-167, -2.4, -114, -2.4, WY, 2.4); walk(-146, -2.4, -146, -10.6, WY, 2.2);
    for (const x of [-167.5, -150, -132, -116]) for (const z of [-34.6, -1.4]) { r.cyl('hull', x, WY / 2, z, 0.28, 0.32, WY, 8, IRON2); CI.collC(x, z, 0.35); }
    for (const z of [-33.6, -2.4]) { rod(r, 'hull', -168.6, 0, z, -168.6, WY + 0.5, z, 0.05, STEEL, 4); rod(r, 'hull', -167.6, 0, z, -167.6, WY + 0.5, z, 0.05, STEEL, 4); for (let k = 0; k < 21; k++) r.box('hull', -168.1, 0.3 + k * 0.5, z, 1.0, 0.05, 0.05, STEEL); }
    for (const x of [-160, -132]) P.lantern(r, x, WY + 3.4, -33.6, { i: 3.2, d: 26 });
    // ---- engranajes ----
    gear(r, fx, -132, 16.2, -34.6, 3.2, 0.5, 18, 'z', '#4a4440', 0.35); gear(r, fx, -126.5, 16.2, -34.6, 2.0, 0.5, 11, 'z', '#5a3a2a', -0.57); gear(r, fx, -150, 17.5, -1.4, 2.6, 0.5, 14, 'z', '#4a4440', -0.3); gear(r, fx, -144.9, 17.5, -1.4, 1.6, 0.5, 9, 'z', '#5a3a2a', 0.49);
    gear(r, fx, -162, 5, RZ, 3.6, 0.6, 26, 'x', '#4a4038', 0.4); rod(r, 'hull', -153, 5, RZ, -161.2, 5, RZ, 0.3, '#5a5450', 10); for (const x of [-155.5, -159]) r.box('hull', x, 2.4, RZ, 0.9, 4.8, 1.1, IRON2); CI.coll(-163.4, RZ - 3.9, -160.6, RZ + 3.9); r.box('hull', -162, 0.15, RZ, 3.2, 0.3, 8.4, IRON2);
    // pistón que embiste
    const pg = new THREE.Group(); pg.position.set(-158, 1.6, -7); r.extra.add(pg); const pm = stdm('#6a645e', { metalness: 0.8, roughness: 0.35 }); const rodm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.6, 10), pm); rodm.rotation.x = PI / 2; pg.add(rodm); bx(pg, stdm(IRON2), 0, 0, 1.9, 1.0, 1.0, 0.6);
    r.cyl('hull', -158, 1.6, -4.4, 0.7, 0.7, 3.2, 12, '#3a3430', { rx: PI / 2 }); fx.fn((dt, t) => { pg.position.z = -7.7 + 0.9 * Math.sin(t * 2.2); });
    // ---- cinta transportadora y depósito de carbón ----
    r.box('hull', RX, 0.9, -3.6, 4.4, 1.8, 0.3, '#3a3028'); r.box('hull', RX - 2.1, 0.9, -2.6, 0.3, 1.8, 2.2, '#3a3028'); r.box('hull', RX + 2.1, 0.9, -2.6, 0.3, 1.8, 2.2, '#3a3028'); r.cone('hull', RX, 1.0, -2.4, 2.2, 1.9, 8, '#151210', { j: 0.2 });
    for (let i = 0; i < 12; i++) r.box('glow', RX + HX(-1.4, 1.4), HX(0.7, 1.7), -2.4 + HX(-0.9, 0.9), 0.1, 0.07, 0.1, EMBER); CI.coll(RX - 2.3, -4.0, RX + 2.3, -1.2);
    r.box('hull', RX, 4.2, -8.7, 1.7, 0.12, 8.4, '#1a1614', { rx: 0.7 }); for (const q of [-1, 1]) { rod(r, 'hull', RX + q * 0.95, 1.8, -5.2, RX + q * 0.95, 7.2, -11.2, 0.07, STEEL, 5); } for (const z of [-6, -8.4, -10.6]) { const y = 1.8 + (-5.2 - z) * 0.9; rod(r, 'hull', RX + 1.1, 0, z, RX + 1.1, y - 0.2, z, 0.06, IRON2, 4); rod(r, 'hull', RX - 1.1, 0, z, RX - 1.1, y - 0.2, z, 0.06, IRON2, 4); }
    const lumps = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + (i % 3) * 0.06, 0), stdm('#151210', { metalness: 0.1, roughness: 0.9 })); r.extra.add(m); lumps.push(m); }
    fx.fn((dt, t) => lumps.forEach((m, i) => { const u = (t * 0.08 + i / 9) % 1, z = -5.4 - u * 5.6, y = 1.95 + u * 5.1; m.position.set(RX + Math.sin(i * 3) * 0.5, y + 0.2, z); m.rotation.x += dt; }));
    // ---- consolas de control ----
    P.console(r, -141, -33.2, 4.5, 1.4, 0, EMBER); P.console(r, -150, -2.6, 4.5, 1.4, PI, FIRE);
    for (const [x, z, yaw] of [[-143.2, -34.6, 0], [-141, -34.7, 0]]) r.box('glow', x, 2.4, z, 1.4, 0.8, 0.04, i3c(x));
    function i3c(x) { return x < -142 ? EMBER : CK.TOXIC; }
    r.box('hull', -141, 3.2, -34.6, 6, 1.6, 0.3, DARK); for (let i = 0; i < 8; i++) r.box('glow', -143.6 + i * 0.7, 3.2 + (i % 3) * 0.2, -34.4, 0.35, 0.2, 0.03, i % 3 ? EMBER : CK.TOXIC);
    // palanca de purga junto a los tanques
    r.box('hull', -118.5, 0.5, -26.6, 0.9, 1.0, 0.7, IRON2); rod(r, 'hull', -118.5, 1.0, -26.6, -118.1, 2.0, -26.2, 0.07, RED, 5); r.sph('hull', -118.1, 2.05, -26.2, 0.12, RED); CI.coll(-119, -27, -118, -26.2);
    const vent = fx.steam(r, -118.5, 1.2, -27.4, { n: 12, h: 4, size: 0.5, op: 0.35, spread: 0.7, speed: 0.7 });
    talk(-118.5, 1.4, -25.4, 4.5, 'Tirar de la palanca de purga', 'PSSSSSHHH… Un chorro de vapor sale por las válvulas y el suelo tiembla. «¡No toques eso sin avisar!», grita un mecánico.', 5200, () => { vent.boost = 1.8; });
    // vapor ambiente
    fx.steam(r, -124, 8.8, -30, { n: 9, h: 5, size: 0.5, op: 0.3, spread: 0.6, speed: 0.55 }); fx.steam(r, -133, 8.8, -6, { n: 9, h: 5, size: 0.5, op: 0.3, spread: 0.6, speed: 0.55 }); fx.steam(r, -168, 11.5, RZ + 0.7, { n: 8, h: 3, size: 0.4, op: 0.3, dx: 1.5, speed: 0.5 }); fx.steam(r, RX + 6.7, 7.3, RZ + 3.5, { n: 8, h: 4, size: 0.6, op: 0.25, col: '#8a6a50', spread: 1, speed: 0.5 });
    // ---- carteles y estandartes ----
    sgn(r, 'SALA DE MOTORES · CALDERA', -141, 20.5, -35.1, 0, 22, 2.0); sgn(r, '¡PELIGRO! VAPOR A PRESIÓN', -112.0, 17, RZ, -PI / 2, 14, 1.4, '#ff6a3a');    CK.banner(r, -168.4, 14, -8, PI / 2, 4, 9); CK.banner(r, -168.4, 14, -28, PI / 2, 4, 9); CK.emblem(r, -168.6, 18, RZ, PI / 2, 5);
    P.barrel(r, -115, -33.5, 1.1); P.barrel(r, -116.3, -34.3, 0.9); P.crate(r, -115, -3, 1.6, { g: EMBER }); P.crate(r, -116.8, -2.4, 1.1, {});
    // luces de trabajo
    for (const [x, z] of [[-128, -18], [-140, -4], [-155, -31], [-156, -18]]) fx.lit(CI.light(x, 9, z, FIRE, 5, 34), 0.2, 4);
    // ---- grúa puente ----
    r.box('hull', -140, 21.3, -34.6, 60, 0.6, 0.8, IRON); r.box('hull', -140, 21.3, -1.4, 60, 0.6, 0.8, IRON);
    const cr = new THREE.Group(); cr.position.set(-160, 21, 0); r.extra.add(cr); const im = stdm(IRON); bx(cr, im, 0, 0, -18, 1.2, 0.9, 34); const tr = new THREE.Group(); cr.add(tr); bx(tr, stdm('#5a3a2a'), 0, -0.7, 0, 1.6, 0.6, 1.6);
    for (let k = 0; k < 28; k++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 4, 8), im); l.position.y = -1.2 - k * 0.2; l.rotation.y = (k % 2) * PI / 2; tr.add(l); } bx(tr, stdm('#34478a'), 0, -7.2, 0, 2.6, 0.2, 1.4); bx(tr, stdm(CGOLD), 0, -7.08, 0, 2.7, 0.04, 0.2);
    fx.fn((dt, t) => { cr.position.x = -160 + 7 * Math.sin(t * 0.08); tr.position.z = -18 + 12 * Math.sin(t * 0.13 + 1); tr.rotation.y = Math.sin(t * 0.3) * 0.4; });
    // ---- PNJ ----
    CK.npc(w, { type: 'civil', x: -141, z: -30.9, yaw: PI, cloth: '#8a5a1a', seed: 4801, name: 'Mecánico Sasha', lines: ['La caldera la montamos con piezas del Consejo. Cada tuerca tiene su historia.', 'Si oyes un silbido, corre. Si no oyes nada, corre más.', 'Cuando termine, esta bestia moverá toda la fortaleza. Ahora solo ruge y se queja.'] });
    CK.npc(w, { type: 'civil', x: -126, z: -14, yaw: 1, cloth: '#8a5a1a', state: 'wander', area: [-135, -24, -118, -12], speed: 1.0, seed: 4802, name: 'Mecánica Lada' });
    CK.npc(w, { type: 'civil', x: -154, z: -6, yaw: 2, cloth: '#8a5a1a', state: 'wander', area: [-158, -9, -151, -3.5], speed: 0.9, seed: 4803, name: 'Fogonero Gor', lines: ['Más carbón, siempre más carbón. Esta cosa come como un oso hambriento.', '¡Cuidado con las chispas, que me quemas la barba!'] });
  };

  // ===================================================================
  // BARRACONES
  // ===================================================================
  function chest(r, x, z, yaw, s) {
    s = s || 1; const c = Math.cos(yaw), sn = Math.sin(yaw);
    r.box('deco', x, 0.28 * s, z, 1.0 * s, 0.56 * s, 0.6 * s, WOOD, { ry: yaw, j: 0.1 }); r.cyl('deco', x, 0.56 * s, z, 0.3 * s, 0.3 * s, 1.0 * s, 8, WOODL, { rz: PI / 2, ry: yaw, sx: 1 });
    for (const q of [-0.35, 0.35]) r.box('hull', x + c * q * s, 0.4 * s, z - sn * q * s, 0.07 * s, 0.7 * s, 0.64 * s, IRON, { ry: yaw }); r.box('hull', x - sn * 0.31 * s, 0.4 * s, z - c * 0.31 * s, 0.14, 0.14, 0.04, STEEL, { ry: yaw });
  }
  B.barracones = function (R, w) {
    const r = R.barracones, rng = mulberry32(4901), fx = mkFx(), HX = (a, b) => a + (b - a) * rng();
    floorPlate(r, '#4a3e34'); for (let z = -76.5; z < -37; z += 1.4) r.box('deco', r.cx, 0.034, z, r.w - 1.9, 0.01, 0.05, '#2a2018');
    const SK = ['#d8b8a0', '#c8a088', '#b08868', '#8a6a58', '#e0c8b0'], BL = ['#7a1c14', '#3a4a2a', '#5a3a28', '#3a3a44', '#6a2a1a', '#4a3a5a'];
    function bunk(x, z, back, i) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) r.box('deco', x + sx * 0.55, 1.15, z + sz * 1.05, 0.1, 2.3, 0.1, WOODD);
      for (const [y, k] of [[0.55, 0], [1.55, 1]]) {
        r.box('deco', x, y, z, 1.1, 0.08, 2.16, WOOD, { j: 0.08 }); r.box('hull', x, y - 0.06, z, 1.12, 0.04, 0.1, IRON, { j: 0.02 }); r.box('deco', x, y + 0.14, z, 0.98, 0.16, 2.0, k ? '#6a5a48' : FURC, { j: 0.15 });
        const asleep = rng() < (k ? 0.35 : 0.5), bc = BL[(rng() * BL.length) | 0];
        if (asleep) { r.box('deco', x, y + 0.36, z + 0.2, 0.78, 0.3, 1.25, bc, { j: 0.1 }); r.sph('deco', x, y + 0.34, z - 0.78, 0.2, SK[(rng() * SK.length) | 0]); r.box('deco', x, y + 0.26, z - 0.9, 0.4, 0.12, 0.3, '#c8bca0'); }
        else { r.box('deco', x, y + 0.26, z + 0.4, 0.86, 0.1, 1.0, bc, { j: 0.1, rz: (rng() - 0.5) * 0.1 }); r.box('deco', x, y + 0.26, z - 0.85, 0.5, 0.14, 0.3, '#c8bca0'); }
      }
      r.box('hull', x, 2.3, z, 1.2, 0.06, 2.2, IRON2); r.box('hull', x - 0.55, 1.15, z + 1.06 * back, 0.04, 0.5, 0.04, IRON);
      if (rng() < 0.4) r.box('hull', x + 0.55, 1.9, z + 0.5, 0.05, 0.5, 0.05, STEEL, { rz: 0.4 });
      CI.coll(x - 0.65, z - 1.15, x + 0.65, z + 1.15);
    }
    const rows = [[-76.1, 1], [-71.0, 1], [-43.5, 1], [-38.3, 1]], seatChest = [];
    rows.forEach(([z, back], ri) => { for (let k = 0; k < 15; k++) { const x = -166 + k * 2.7; bunk(x, z, back, k); if (ri < 3 && k % 2 === (ri % 2)) { chest(r, x, z + 1.45, 0, 0.9); CI.coll(x - 0.45, z + 1.12, x + 0.45, z + 1.78); if (ri === 0 && k % 4 === 0) seatChest.push([x, z + 1.45]); } } });
    [[-166, -74.65], [-155.2, -74.65], [-144.4, -74.65]].forEach(([x, z]) => CK.seat(r, rng, x + 0.0, 0.0, z + 0.05, 0, { type: 'guerrero', seatY: 0.62, arm: -0.4 }));
    // cuerdas de ropa
    for (const z of [-73.6, -40.9]) { rod(r, 'deco', -168.4, 3.4, z, -128.5, 3.2, z, 0.02, LEATH, 4); for (let k = 0; k < 14; k++) { const x = -167 + k * 2.9; r.box('deco', x, 2.95, z, 0.5, 0.55, 0.05, ['#6a2a1a', '#4a4a3a', '#8a7a64', '#3a4a2a', '#c8bca0'][k % 5], { rz: HX(-0.1, 0.1), j: 0.15 }); if (k % 3 === 0) r.box('deco', x + 0.9, 3.0, z, 0.25, 0.4, 0.04, '#7a6a54'); } }
    // estufa central y asientos
    { const sx = -148, sz = -57;
      r.cyl('hull', sx, 0.15, sz, 0.8, 0.8, 0.3, 10, IRON2); r.cyl('hull', sx, 0.85, sz, 0.62, 0.7, 1.3, 10, '#2a2420'); r.cyl('hull', sx, 1.55, sz, 0.55, 0.62, 0.2, 10, IRON); r.box('glow', sx + 0.55, 0.7, sz, 0.05, 0.4, 0.4, FIRE); r.box('hull', sx + 0.58, 0.7, sz, 0.05, 0.55, 0.5, IRON2);
      r.cyl('hull', sx, 5.3, sz, 0.14, 0.14, 7.2, 8, '#2a2420'); r.cyl('hull', sx, 3.0, sz, 0.18, 0.18, 0.2, 8, RUST); r.cyl('hull', sx, 6.2, sz, 0.18, 0.18, 0.2, 8, RUST); CI.collC(sx, sz, 0.95);
      fx.lit(CI.light(sx, 1.8, sz, FIRE, 6, 34), 0.25, 8); P.fur(r, sx, 0.04, sz, 5.4, 5.4, 0.6);
      fx.steam(r, sx, 1.9, sz, { n: 6, h: 3, size: 0.3, op: 0.18, col: '#8a7a70', speed: 0.5 });
      [[0, -2.3, 0], [0, 2.3, PI], [-2.4, 0, PI / 2]].forEach(([dx, dz, yaw], i) => { P.bench(r, sx + dx, sz + dz, 2.6, i === 2 ? PI / 2 : 0); CI.coll(sx + dx - (i === 2 ? 0.3 : 1.3), sz + dz - (i === 2 ? 1.3 : 0.3), sx + dx + (i === 2 ? 0.3 : 1.3), sz + dz + (i === 2 ? 1.3 : 0.3)); CK.seat(r, rng, sx + dx + HX(-0.4, 0.4) * (i === 2 ? 0 : 1), 0, sz + dz + (i === 2 ? HX(-0.4, 0.4) : 0), i === 0 ? 0 : i === 1 ? PI : -PI / 2 + PI, { type: i === 1 ? 'civil' : 'guerrero', arm: -0.6 }); });
      talk(sx, 1.4, sz, 5, 'Calentarse junto a la estufa', 'La estufa crepita. Alguien murmura: «Esa chatarra del Consejo no arde, pero calienta igual».', 4800); }
    // mesa de dados
    { const tx = -133, tz = -58.5;
      P.table(r, tx, tz, 3.6, 1.7, { top: '#4a3020' }); for (const [bz, yaw] of [[tz - 1.35, 0], [tz + 1.35, PI]]) { P.bench(r, tx, bz, 3.4, 0); CI.coll(tx - 1.7, bz - 0.3, tx + 1.7, bz + 0.3); for (const k of [-0.9, 0.9]) CK.seat(r, rng, tx + k, 0, bz, yaw, { type: 'guerrero', arm: -0.35 }); }
      for (let i = 0; i < 6; i++) r.box('deco', tx - 0.8 + i * 0.35 + HX(-0.1, 0.1), 0.99, tz + HX(-0.4, 0.4), 0.1, 0.1, 0.1, '#e8e0cc', { ry: HX(0, 3), j: 0.02 }); for (let i = 0; i < 8; i++) r.cyl('deco', tx + HX(-1.4, 1.4), 0.97, tz + HX(-0.6, 0.6), 0.07, 0.07, 0.03, 8, '#c8a040');
      for (let i = 0; i < 4; i++) mug(r, tx - 1.4 + i * 0.9, 0.94, tz + (i % 2 ? 0.6 : -0.6), WOODL); P.fur(r, tx, 0.04, tz, 5.2, 4.8, 0.3);
      talk(tx, 1.2, tz, 4.5, 'Mirar la partida de dados', '«¡Seis ojos de lobo! ¡Otra vez la casa!» ríe un guerrero y barre las monedas. Nadie parece honesto.', 5200); }
    // altar de los antepasados al fondo oeste
    P.totem(r, -167, -57, 6.5); for (const dz of [-3.5, 3.5]) { r.box('deco', -166.6, 0.55, -57 + dz, 1.0, 1.1, 1.6, WOODD, { j: 0.05 }); for (let i = 0; i < 4; i++) { P.skull(r, -166.6, 1.3, -57 + dz - 0.5 + i * 0.35, 0.8); r.cyl('deco', -166.0, 1.2, -57 + dz - 0.5 + i * 0.35, 0.05, 0.05, 0.25, 5, BONE); r.sph('glow', -166.0, 1.37, -57 + dz - 0.5 + i * 0.35, 0.06, FIRE); } }
    for (let i = 0; i < 14; i++) r.cyl('deco', -165.5 + HX(-0.8, 0.8), 0.03, -57 + HX(-3, 3), 0.15, 0.15, 0.05, 6, '#e8dcc0'); fx.lit(CI.light(-164, 2.5, -57, FIRE, 3, 20), 0.3, 6);
    sgn(r, 'HONOR AL CLAN', -168.6, 7.2, -57, PI / 2, 8, 1.1, '#ffb060');
    // baúles, pieles y armeros junto a la puerta
    chest(r, -116, -70.6, PI / 2, 1.1); chest(r, -116, -69.2, PI / 2, 1.1); chest(r, -116, -44.2, PI / 2, 1.1); CI.coll(-116.6, -71.2, -115.4, -68.6); CI.coll(-116.6, -44.8, -115.4, -43.6);
    P.rack(r, -114.6, -66.5, PI / 2, 3.6); P.rack(r, -114.6, -48, PI / 2, 3.6);
    P.fur(r, -121, 0.04, -76, 3, 2, 0.2); P.fur(r, -150, 0.04, -73.5, 3.4, 1.2, 0.1); P.fur(r, -150, 0.04, -41, 3.4, 1.2, 0.1); P.fur(r, -122, 0.04, -40, 3, 2.2, 0.5);
    P.barrel(r, -113.6, -75.5, 1.0); P.barrel(r, -113.7, -39.5, 1.0); P.barrel(r, -115, -76, 0.9);
    // vigas, lámparas colgantes
    for (const x of [-164, -152, -140, -128, -118]) r.box('hull', x, 8.55, -57, 0.6, 0.5, 40.4, '#2e2014'); for (const z of [-72, -57, -42]) r.box('hull', -141, 8.0, z, 55, 0.4, 0.4, '#2e2014');
    [[-160, -73.6], [-140, -73.6], [-160, -40.9], [-140, -40.9], [-120, -62], [-120, -52]].forEach(([x, z]) => { chain(r, x, 5.8, 8.2, z); P.lantern(r, x, 5.2, z, { i: 4.5, d: 28 }); });
    for (let i = 0; i < 5; i++) { const x = HX(-165, -125), z = HX(-70, -46); r.sph('deco', x, 7.6, z, 0.3, '#8a4a30', { sy: 1.3, sz: 0.8 }); rod(r, 'deco', x, 8.3, z, x, 7.9, z, 0.02, LEATH, 4); }
    // estandartes y escudos
    for (const x of [-160, -146, -132]) { CK.banner(r, x, 6.2, -76.8, 0, 2.6, 3.6); CK.banner(r, x, 6.2, -37.2, PI, 2.6, 3.6); } CK.banner(r, -168.6, 6, -68, PI / 2, 2.6, 3.8); CK.banner(r, -168.6, 6, -46, PI / 2, 2.6, 3.8);
    for (let i = 0; i < 6; i++) shield(r, -112.9 - 0.1, 5.2 + (i % 2) * 0.01, -75 + i * 1.2, -PI / 2, 0.7, ['#7a2a1a', '#2a4a6a', '#6a5a2a'][i % 3]);
    sgn(r, 'BARRACONES', -112.0, 7.5, -57, -PI / 2, 7, 1.0);
    // PNJ
    CK.npc(w, { type: 'guerrero', x: -124, z: -66, yaw: 1.57, seed: 4951, route: [[-124, -66, 2], [-160, -66, 3], [-160, -47, 2], [-124, -47, 2]] });
    CK.npc(w, { type: 'guerrero', x: -158, z: -47, yaw: 3, seed: 4952, route: [[-158, -47, 3], [-126, -47, 2], [-126, -66, 2], [-158, -66, 3]] });
    CK.npc(w, { type: 'capitan', x: -118, z: -63, yaw: PI * 0.5, seed: 4953, name: 'Capitán Ruslan', lines: ['Los que duermen aquí despiertan a la primera señal de cuerno. O no despiertan.', 'Mantened las hachas junto a la cama. Y las botas puestas.'] });
  };

  // ===================================================================
  // ENFERMERÍA DE CAMPAÑA
  // ===================================================================
  B.enfermeria = function (R, w) {
    const r = R.enfermeria, rng = mulberry32(5101), fx = mkFx(), HX = (a, b) => a + (b - a) * rng();
    const LIN = '#e8e0cc', LIN2 = '#d8d0b8', GRN = '#5a6a4a', SK = ['#d8b8a0', '#c8a088', '#b08868', '#8a6a58'];
    floorPlate(r, '#80786a'); for (let z = -110.5; z < -79; z += 1.3) r.box('deco', r.cx, 0.034, z, r.w - 1.9, 0.01, 0.04, '#5a5246');
    function cot(x, z, hs, asleep) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) r.box('hull', x + sx * 0.4, 0.25, z + sz * 0.9, 0.06, 0.5, 0.06, IRON);
      r.box('hull', x, 0.5, z, 0.94, 0.05, 2.0, IRON); r.box('deco', x, 0.56, z, 0.84, 0.06, 1.9, '#c8bc9c'); r.box('deco', x, 0.64, z, 0.8, 0.1, 1.7, LIN, { j: 0.04 }); r.box('deco', x, 0.74, z + hs * 0.8, 0.5, 0.12, 0.3, '#f0e8d4');
      if (asleep) { r.box('deco', x, 0.86, z - hs * 0.2, 0.7, 0.28, 1.15, LIN2, { j: 0.05 }); r.sph('deco', x, 0.84, z + hs * 0.78, 0.2, SK[(rng() * 4) | 0]); r.box('deco', x, 1.01, z - hs * 0.35, 0.72, 0.05, 0.8, GRN); r.box('deco', x, 0.98, z + hs * 0.62, 0.3, 0.06, 0.1, '#a8261c'); }
      else r.box('deco', x, 0.76, z - hs * 0.7, 0.7, 0.12, 0.5, GRN, { j: 0.05 });
      CI.coll(x - 0.55, z - 1.1, x + 0.55, z + 1.1);
    }
    function curtain(x, z0, z1) { rod(r, 'hull', x, 2.6, z0, x, 2.6, z1, 0.02, IRON, 4); const n = 6, L = (z1 - z0) / n; for (let i = 0; i < n; i++) r.box('deco', x + (i % 2) * 0.05, 1.3, z0 + L * (i + 0.5), 0.04, 2.5, L * 0.95, i % 2 ? LIN : LIN2, { j: 0.06 }); }
    [[-164, 1], [-156, 0], [-148, 1], [-140, 0], [-132, 1]].forEach(([x, a], i) => { cot(x, -110.2, 1, a); if (i < 4) curtain(x + 4, -111, -107.2); });
    [[-150, 0], [-142, 1], [-134, 0], [-126, 1]].forEach(([x, a], i) => { cot(x, -79.9, -1, a); if (i < 3) curtain(x + 4, -78.9, -82.7); });
    // cartel de la cruz verde
    r.box('deco', -146, 6.8, -111.0, 4.0, 3.6, 0.12, '#cfc6b0'); r.box('glow', -146, 6.8, -110.9, 0.7, 2.6, 0.05, CK.TOXIC); r.box('glow', -146, 6.8, -110.9, 2.6, 0.7, 0.05, CK.TOXIC); sgn(r, 'ENFERMERÍA DE CAMPAÑA', -146, 9.0, -111.1, 0, 12, 1.2, '#b8ffc8');
    // estantes con remedios (pared oeste)
    for (const [z0, z1] of [[-111, -100], [-91, -80]]) {
      const zc = (z0 + z1) / 2, L = z1 - z0; r.box('deco', -168.7, 2.3, zc, 0.5, 0.1, L, WOODD); r.box('deco', -168.7, 3.4, zc, 0.5, 0.1, L, WOODD); r.box('deco', -168.7, 1.2, zc, 0.5, 0.1, L, WOODD); r.box('deco', -169.0, 2.4, zc, 0.12, 2.8, L, '#3a2818');
      for (let i = 0; i < Math.floor(L / 0.7); i++) for (const y of [1.25, 2.35, 3.45]) { const z = z0 + 0.5 + i * 0.7; if (rng() < 0.2) continue; if (rng() < 0.5) { r.cyl('glow', -168.5, y + 0.2, z, 0.14, 0.14, 0.34, 8, CK.TOXIC); r.cyl('deco', -168.5, y + 0.4, z, 0.15, 0.15, 0.06, 8, WOODL); } else bottle(r, -168.5, y + 0.05, z, ['#8a5a1a', '#6a2a1a', '#3a5a3a', '#c8bca0'][(rng() * 4) | 0], false); }
      fx.lit(CI.light(-166, 2.6, zc, CK.TOXIC, 4.2, 24), 0.12, 3);
    }
    // hierbas secándose
    for (const z of [-104, -87]) { rod(r, 'deco', -168, 8.2, z, -118, 8.0, z, 0.02, LEATH, 4); for (let k = 0; k < 20; k++) { const x = -167 + k * 2.5; r.cone('deco', x, 7.5, z, 0.16, 0.7, 5, ['#4a6a2a', '#8a7a3a', '#5a7a3a', '#6a4a2a'][k % 4], { rx: PI }); r.cyl('deco', x, 7.9, z, 0.02, 0.02, 0.3, 4, LEATH); } }
    // mesa de operaciones con lámpara
    { const ox = -146, oz = -95; r.box('deco', ox, 0.95, oz, 2.3, 0.14, 1.0, WOODL); r.box('deco', ox, 1.05, oz, 2.1, 0.08, 0.8, LIN, { j: 0.03 }); for (const sx of [-1, 1]) r.box('hull', ox + sx * 1.0, 0.45, oz, 0.14, 0.9, 0.8, IRON); r.box('hull', ox, 0.2, oz, 2.0, 0.1, 0.1, IRON); r.sph('deco', ox - 0.8, 1.2, oz, 0.2, SK[1]); r.box('deco', ox + 0.2, 1.15, oz, 1.4, 0.18, 0.55, LIN2); CI.coll(ox - 1.3, oz - 0.6, ox + 1.3, oz + 0.6);
      chain(r, ox, 6.6, 9.9, oz); r.cyl('hull', ox, 6.2, oz, 0.2, 0.8, 0.5, 10, IRON); r.cyl('glow', ox, 5.93, oz, 0.7, 0.7, 0.04, 10, glow3(2.2, 2.6, 2.0)); fx.lit(CI.light(ox, 5.2, oz, glow3(2.0, 2.4, 1.9), 6, 28), 0.08, 3);
      talk(ox, 1.4, oz, 5, 'Examinar la mesa de operaciones', 'Sábanas limpias, hilo de tripa y una lámpara de cobre. «Aquí se cose lo que el hacha abre», dice la curandera.', 5200); }
    // mesa de instrumentos
    P.table(r, -139, -101, 3.8, 1.0, { top: '#8a7a64' }); for (let i = 0; i < 6; i++) { const x = -140.5 + i * 0.55; r.box('hull', x, 0.99, -101 + HX(-0.25, 0.25), 0.3, 0.02, 0.04, STEEL, { ry: HX(0, 3) }); r.box('deco', x, 0.99, -101.2 + (i % 2) * 0.3, 0.1, 0.03, 0.04, WOODD); } r.cyl('hull', -138, 1.02, -100.7, 0.2, 0.15, 0.1, 10, '#8a8480'); for (let i = 0; i < 3; i++) r.cyl('deco', -137 + i * 0.3, 1.03, -101.3, 0.08, 0.08, 0.1, 8, LIN);
    r.box('hull', -138.4, 1.25, -101.4, 0.8, 0.02, 0.2, STEEL, { rz: 0.1 });
    // esqueleto anatómico
    { const sx = -126, sz = -82; r.cyl('hull', sx, 0.06, sz, 0.45, 0.5, 0.12, 8, IRON2); rod(r, 'deco', sx, 0.1, sz, sx, 1.95, sz, 0.03, WOODD, 5);
      r.sph('deco', sx, 1.78, sz + 0.02, 0.17, BONE, { sy: 1.1 }); r.box('deco', sx, 1.6, sz + 0.1, 0.14, 0.1, 0.12, BONE); r.sph('glow', sx - 0.06, 1.8, sz + 0.16, 0.04, glow3(0.2, 0.2, 0.2)); r.sph('glow', sx + 0.06, 1.8, sz + 0.16, 0.04, glow3(0.2, 0.2, 0.2));
      for (let i = 0; i < 10; i++) r.sph('deco', sx, 1.0 + i * 0.065, sz + 0.02, 0.045, BONE); for (let i = 0; i < 6; i++) r.tor('deco', sx, 1.12 + i * 0.07, sz + 0.06, 0.19 - Math.abs(i - 2) * 0.01, 0.012, BONE, { rx: PI / 2, a: 4, s: 10 });
      r.box('deco', sx, 1.56, sz + 0.08, 0.5, 0.04, 0.05, BONE); r.box('deco', sx, 0.95, sz + 0.03, 0.34, 0.1, 0.16, BONE);
      for (const s of [-1, 1]) { rod(r, 'deco', sx + s * 0.25, 1.54, sz + 0.06, sx + s * 0.3, 1.0, sz + 0.1, 0.02, BONE, 4); rod(r, 'deco', sx + s * 0.1, 0.9, sz + 0.03, sx + s * 0.12, 0.5, sz + 0.05, 0.028, BONE, 4); rod(r, 'deco', sx + s * 0.12, 0.5, sz + 0.05, sx + s * 0.12, 0.1, sz + 0.05, 0.022, BONE, 4); }
      CI.collC(sx, sz, 0.5); talk(sx, 1.4, sz + 1.2, 4.5, 'Examinar el esqueleto', 'Un esqueleto armado con huesos de varios hombres y una cadena de cuero. «Para enseñar anatomía… y para espantar a los quejicas».', 5200); }
    // cuba de reparación (SO)
    { const tx = -162, tz = -86;
      r.cyl('hull', tx, 0.25, tz, 2.3, 2.5, 0.5, 16, IRON2); r.cyl('glass', tx, 2.6, tz, 1.5, 1.5, 4.2, 20, '#7affb0'); r.cyl('hull', tx, 4.9, tz, 1.7, 1.7, 0.4, 16, IRON); r.cyl('hull', tx, 0.6, tz, 1.7, 1.7, 0.3, 16, IRON);
      for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4; rod(r, 'hull', tx + Math.cos(a) * 1.55, 0.6, tz + Math.sin(a) * 1.55, tx + Math.cos(a) * 1.55, 4.9, tz + Math.sin(a) * 1.55, 0.06, STEEL, 5); } r.tor('glow', tx, 4.7, tz, 1.5, 0.06, CK.TOXIC, { rx: PI / 2, a: 4, s: 24 }); r.tor('glow', tx, 0.8, tz, 1.5, 0.06, CK.TOXIC, { rx: PI / 2, a: 4, s: 24 }); r.cyl('glow', tx, 0.77, tz, 1.4, 1.4, 0.03, 18, glow3(0.4, 1.4, 0.6));
      rod(r, 'hull', tx, 5.1, tz, tx, 10, tz, 0.35, '#6a645e', 8); for (const s of [-1, 1]) { rod(r, 'hull', tx + s * 1.0, 5.0, tz, tx + s * 1.0, 3.2, tz + 1.8, 0.1, STEEL, 5); }
      CK.stand(r, rng, tx, 1.0, tz, 0.6, { type: 'guerrero', scale: 0.78 });
      const bub = fx.steam(r, tx, 1.0, tz, { n: 14, h: 3.6, size: 0.1, op: 0.7, spread: 0.6, speed: 0.9, col: '#b0ffc8', grow: 0.4 });
      P.console(r, tx + 3.3, tz + 0.8, 2.2, 1.0, -PI / 2, CK.TOXIC); fx.lit(CI.light(tx, 2.8, tz, CK.TOXIC, 5, 22), 0.15, 4); CI.collC(tx, tz, 2.6); CI.coll(tx + 2.6, tz - 0.4, tx + 4.0, tz + 2.0);      talk(tx, 1.8, tz + 3.5, 5, 'Mirar la cuba de reparación', 'Un tanque de cristal robado a un crucero del Consejo, lleno de caldo verde y burbujas. «Te cose los huesos en una noche… y te deja el sueño muy raro».', 5800); }
    // armarios con remedios
    for (const x of [-122, -118]) { r.box('deco', x, 1.4, -110.4, 1.6, 2.8, 0.7, WOODD); r.box('glass', x, 1.6, -110.0, 1.4, 2.0, 0.04, '#9ac8b0'); for (const y of [0.9, 1.6, 2.3]) r.box('glow', x, y, -110.5, 1.3, 0.04, 0.3, glow3(0.5, 1.6, 0.8)); }
    // mesa de la curandera, bancos y barreños
    P.table(r, -120, -103.5, 3.2, 1.1, { top: '#8a7a64' }); r.cyl('hull', -119, 1.02, -103.5, 0.16, 0.1, 0.12, 8, '#6a645e'); rod(r, 'hull', -119, 1.04, -103.5, -118.7, 1.3, -103.6, 0.03, STEEL, 4); r.box('hull', -121.2, 1.0, -103.3, 0.6, 0.02, 0.4, STEEL); for (let i = 0; i < 5; i++) r.sph('deco', -121.6 + i * 0.2, 1.05, -103.8, 0.1, ['#4a6a2a', '#8a7a3a', '#6a4a2a'][i % 3], { sy: 0.6 }); for (let i = 0; i < 3; i++) bottle(r, -120.5 + i * 0.4, 0.98, -103.2, ['#8a5a1a', '#3a5a3a', '#6a2a1a'][i], i === 1);
    talk(-120, 1.4, -101.4, 5, 'Pedir un ungüento', 'Curandera: «Esto huele a ajo y a pino, pero te quita el dolor. No lo pruebes: es solo para untar».', 4600);
    P.bench(r, -114.8, -84.2, 3.4, PI / 2); CI.coll(-115.2, -85.9, -114.4, -82.5); P.bench(r, -114.8, -107, 3.0, PI / 2); CI.coll(-115.2, -108.5, -114.4, -105.5);
    CK.seat(r, rng, -114.8, 0, -83.5, -PI / 2, { type: 'guerrero', arm: -0.2 }); CK.seat(r, rng, -114.8, 0, -85.0, -PI / 2, { type: 'civil', arm: -0.6 });
    for (let i = 0; i < 4; i++) r.cyl('deco', -117.5 + HX(-0.8, 0.8), 0.03, -84.2 + HX(-1.2, 1.2), HX(0.2, 0.4), HX(0.2, 0.4), 0.02, 8, '#6a1a14');
    r.cyl('deco', -125, 0.35, -106.5, 0.5, 0.5, 0.7, 10, '#6a4a2a'); r.cyl('glow', -125, 0.72, -106.5, 0.42, 0.42, 0.02, 10, glow3(0.4, 0.9, 1.3)); P.barrel(r, -123.5, -107.5, 0.9); r.cyl('deco', -156, 0.3, -101.5, 0.5, 0.35, 0.6, 10, '#6a4a2a');
    for (let i = 0; i < 8; i++) r.cyl('deco', -131 + i * 0.35, 0.18, -109.2 + (i % 2) * 0.2, 0.14, 0.14, 0.12, 8, LIN);
    // vigas, lámparas, estandartes discretos
    for (const x of [-164, -150, -136, -122]) r.box('hull', x, 9.5, -95, 0.5, 0.5, 32.4, '#cfc6b0');
    for (const [x, z] of [[-150, -100], [-135, -88], [-158, -97], [-128, -95]]) { chain(r, x, 6.2, 9.4, z); P.lantern(r, x, 5.6, z, { c: CK.PALE, i: 3.2, d: 24 }); }
    CK.banner(r, -113.4, 7, -107, -PI / 2, 2.6, 4); CK.banner(r, -113.4, 7, -83, -PI / 2, 2.6, 4);
    sgn(r, 'ENFERMERÍA DE CAMPAÑA', -112.0, 8.2, -95, -PI / 2, 8.5, 1.0, '#b8ffc8');
    // PNJ
    CK.npc(w, { type: 'civil', x: -131, z: -96, yaw: 1.2, cloth: '#dce6d4', h: 1.6, hv: 0.2, state: 'wander', area: [-142, -99, -127, -90], speed: 0.8, seed: 5201, name: 'Curandera Vera', lines: ['Respira hondo. Ya pasó lo peor… o lo peor está por llegar.', 'Cada herida con su hierba. Esta es para quemaduras, esta para huesos.', 'No me importa de qué lado lucharas. Aquí todos sangran igual.', 'El Consejo usa máquinas para curar. Yo uso manos y paciencia. Casi siempre funciona.'] });
    CK.npc(w, { type: 'civil', x: -139, z: -98.9, yaw: PI, cloth: '#e0dcc8', seed: 5202, name: 'Ayudante Olga', lines: ['Pásame el hilo. No, el otro. ¡El otro!', 'La aguja es de hueso de ave. Dolerá poco.'] });
    CK.npc(w, { type: 'civil', x: -150, z: -105, yaw: 0.5, cloth: '#e0dcc8', state: 'wander', area: [-166, -107, -132, -101.5], speed: 0.7, seed: 5203, name: 'Enfermera Mila' });
  };

  // __FIN_SALAS__
})();
