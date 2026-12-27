/* ============================================================
   NINPHADORAH — clan_rooms3.js
   Fortaleza del Clan Sertitniev: EJE CENTRAL y de mando.
   Hangar «Fauces», Plaza de las Hogueras, Pasillo de los Antepasados,
   Salón del Jefe, Sala de Guerra, Sala de Trofeos y Puente de Mando.
   Solo contenido y ambiente (sin mecánicas).
   ============================================================ */
'use strict';

(function () {
  const CK = G.clanInt, CI = CK.CI, PAL = CI.PAL, B = CK.builders, P = CK.props, CN = G.cnpc, K = G.clan;
  const FIRE = CK.FIRE, EMBER = CK.EMBER, LAVA = CK.LAVA, ICE = CK.ICE, PALE = CK.PALE, BONE = CK.BONE;
  const PI = Math.PI;
  const IRON = '#2a2220', IRON2 = '#3a3230', RUST = '#a8461e', RUST2 = '#d4682a', STONE = '#6a655e', WOOD = '#5a3a22', WOOD2 = '#3e2616', HIDE = '#6a5a48';
  const rr = (rng, a, b) => a + (b - a) * rng();
  const faceYaw = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const say = (t, ms) => { UI.subtitle(t, ms || 5800); A.play('ok'); };
  const look = (x, y, z, rad, label, text, ms) => CI.interact({ pos: V3(x, y, z), r: rad, label: () => label, act: () => say(text, ms) });
  // transforma coordenadas locales (lx,lz) de un objeto con giro yaw y escala sc a coordenadas del mundo
  const xf = (x, z, yaw, sc) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (lx, lz) => [x + (lx * c + lz * s) * sc, z + (-lx * s + lz * c) * sc]; };

  // curva hecha de segmentos (cuernos, costillas, astas) en un plano vertical girado yaw. pts = [[u,v],...]
  function curve(r, b, cx, cy, cz, yaw, pts, t0, t1, col, o) {
    o = o || {}; const c = Math.cos(yaw), s = Math.sin(yaw), n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[i + 1], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) * 1.14, t = t0 + (t1 - t0) * (i + 0.5) / n;
      r.box(b, cx + mx * c, cy + my, cz - mx * s, len, t, (o.d != null ? o.d : 1) * t, col, { ry: yaw, rz: Math.atan2(dy, dx), j: o.j != null ? o.j : 0.05 });
    }
  }
  // cuerno gigante: parte en 'side' (+1/-1) respecto al plano
  function hornPts(side, a, h, n, curl) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, ang = t * (curl || 1.9); pts.push([side * (a + (h * 0.7) * Math.sin(ang)), 0.4 + h * (1 - Math.cos(ang)) * 0.9]); } return pts; }
  // arco de dos cuernos que se juntan arriba; half = medio ancho de paso
  function hornArch(r, x, z, yaw, half, hgt, thick, col) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const sd of [-1, 1]) {
      const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI / 2; pts.push([sd * half * Math.cos(a), hgt * Math.sin(a)]); }
      curve(r, 'deco', x, 0, z, yaw, pts, thick, thick * 0.18, col || '#d8cdb0');
      r.cyl('deco', x + sd * half * c, 0.35, z - sd * half * s, thick * 0.95, thick * 1.3, 0.7, 8, '#4a3a2e'); CI.collC(x + sd * (half + 0.2) * c, z - sd * (half + 0.2) * s, thick * 1.1);
    }
  }
  function chain(r, x, y0, y1, z) {
    r.cyl('hull', x, (y0 + y1) / 2, z, 0.03, 0.03, y1 - y0, 4, '#1a1412');
    for (let y = y0 + 0.3; y < y1; y += 0.85) r.box('hull', x, y, z, 0.2, 0.11, 0.09, '#4a4440', { ry: (y * 3.1) % 1.57 });
  }
  function chandelier(r, x, y, z, rad, top, o) {
    o = o || {}; r.tor('hull', x, y, z, rad, 0.12, IRON2, { rx: PI / 2, a: 5, s: 24 }); r.tor('hull', x, y - 0.5, z, rad * 0.5, 0.07, IRON2, { rx: PI / 2, a: 4, s: 16 });
    r.box('hull', x, y, z, rad * 2, 0.1, 0.12, IRON2); r.box('hull', x, y, z, 0.12, 0.1, rad * 2, IRON2); r.sph('hull', x, y, z, 0.35, IRON2);
    chain(r, x, y + 0.3, top, z);
    const n = o.n || 10; for (let i = 0; i < n; i++) { const a = i / n * TAU, cx = x + Math.cos(a) * rad, cz = z + Math.sin(a) * rad; r.cyl('deco', cx, y + 0.35, cz, 0.07, 0.07, 0.5, 5, BONE); r.cone('glow', cx, y + 0.78, cz, 0.07, 0.24, 4, FIRE); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; r.cone('hull', x + Math.cos(a) * rad * 0.97, y - 0.5, z + Math.sin(a) * rad * 0.97, 0.12, 0.9, 4, '#1a1412', { rx: PI }); }
    if (o.light !== false) CI.light(x, y - 1.5, z, FIRE, o.i || 4.5, o.d || 42);
  }
  // luz parpadeante
  function flick(L, amp) { const base = L.i; CI.anim((dt, t) => { L.i = base * (1 + (amp || 0.16) * Math.sin(t * 9 + L.x) + (amp || 0.16) * 0.7 * Math.sin(t * 23.7 + L.z)); }); }
  // llama animada (grupo de conos) y chispas
  function flames(r, x, y, z, s, o) {
    o = o || {}; const g = new THREE.Group(); g.position.set(x, y, z);
    const mo = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.0, 0.2), toneMapped: false, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mi = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.4, 0.9), toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const n = o.n || 7, ts = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, rd = i === 0 ? 0 : (o.rad || 1) * s * 0.55, inner = i % 2 === 1, h = (inner ? 0.6 : 1) * (o.h || 3) * s * (0.8 + (i % 3) * 0.18);
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.55 * s * (o.w || 1) * (inner ? 0.6 : 1), h, 7, 1, true), inner ? mi : mo); m.position.set(Math.cos(a) * rd, h / 2, Math.sin(a) * rd); g.add(m); ts.push({ m, a, h, p: i * 1.7 });
    }
    r.extra.add(g);
    CI.anim((dt, t) => { if (!r.visible) return; for (const q of ts) { const k = 0.82 + 0.28 * Math.sin(t * 7 + q.p) + 0.1 * Math.sin(t * 17 + q.p * 2); q.m.scale.set(1 + 0.15 * Math.sin(t * 5 + q.p), k, 1 + 0.15 * Math.cos(t * 6 + q.p)); q.m.position.y = q.h * k / 2; q.m.rotation.z = 0.12 * Math.sin(t * 3 + q.p); q.m.rotation.x = 0.12 * Math.cos(t * 2.6 + q.p); } });
    return g;
  }
  function sparks(r, x, y, z, rad, hgt, n, size) {
    const pos = new Float32Array(n * 3), sd = []; for (let i = 0; i < n; i++) sd.push({ a: Math.random() * TAU, rd: Math.random() * rad, sp: 0.5 + Math.random() * 1.1, ph: Math.random() });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: size || 0.2, color: new THREE.Color(3.2, 1.6, 0.5), toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; pts.position.set(x, y, z); r.extra.add(pts);
    CI.anim((dt, t) => { if (!r.visible) return; for (let i = 0; i < n; i++) { const q = sd[i], u = (t * q.sp * 0.28 + q.ph) % 1; pos[i * 3] = Math.cos(q.a + u * 2) * q.rd * (1 + u * 0.8) + Math.sin(t * 2 + i) * 0.4 * u; pos[i * 3 + 1] = u * hgt; pos[i * 3 + 2] = Math.sin(q.a + u * 2) * q.rd * (1 + u * 0.8) + Math.cos(t * 2.3 + i) * 0.4 * u; } geo.attributes.position.needsUpdate = true; });
  }
  // baliza roja giratoria (haz translúcido)
  function beacon(r, x, y, z, len, rad, col, ph) {
    const g = new THREE.Group(); g.position.set(x, y, z); len = len || 16;
    const m = new THREE.MeshBasicMaterial({ color: col || new THREE.Color(3, 0.3, 0.2), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
    for (const s of [0, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(rad || 2.4, len, 12, 1, true), m); c.rotation.z = s ? -PI / 2 : PI / 2; c.position.x = s ? -len / 2 : len / 2; g.add(c); }
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.5, 0.3), toneMapped: false })));
    r.extra.add(g); const p0 = ph || 0; CI.anim((dt, t) => { if (r.visible) g.rotation.y = t * 2.2 + p0; });
    r.box('hull', x, y - 0.5, z, 0.9, 0.8, 0.9, IRON);
  }
  // cráneo colosal de bestia (de pared). yaw = hacia dónde mira; s = escala
  function bigSkull(r, x, y, z, yaw, s, o) {
    o = o || {}; const T = xf(x, z, yaw, s), bone = o.c || '#cfc4a8', dk = '#1e1610';
    const sp = (b, lx, ly, lz, rad, col, op) => { const p = T(lx, lz); r.sph(b, p[0], y + ly * s, p[1], rad * s, col, Object.assign({ ry: yaw }, op || {})); };
    const bx = (b, lx, ly, lz, w, h, d, col, op) => { const p = T(lx, lz); r.box(b, p[0], y + ly * s, p[1], w * s, h * s, d * s, col, Object.assign({ ry: yaw }, op || {})); };
    sp('deco', 0, 0, 0, 2.8, bone, { sy: 0.95, sz: 1.15 }); bx('deco', 0, -0.9, 3.3, 2.4, 1.6, 4.4, bone); bx('deco', 0, -2.0, 3.0, 2.1, 0.7, 4.2, bone);
    for (let i = 0; i < 6; i++) { const lx = -0.9 + i * 0.36, p = T(lx, 5.1); r.cone('deco', p[0], y - 1.4 * s, p[1], 0.17 * s, 0.9 * s, 5, '#efe6cc', { rx: PI, ry: yaw }); const q = T(lx, 4.6); r.cone('deco', q[0], y - 1.55 * s, q[1], 0.15 * s, 0.7 * s, 5, '#efe6cc', { ry: yaw }); }
    for (const sd of [-1, 1]) {
      sp('hull', sd * 1.35, 0.5, 2.2, 0.75, dk, { sy: 1.1 }); sp('glow', sd * 1.35, 0.5, 2.8, 0.26, EMBER); bx('hull', sd * 0.45, -0.2, 5.4, 0.4, 0.5, 0.2, dk);
      const p = T(sd * 1.1, 4.8); r.cone('deco', p[0], y - 2.2 * s, p[1], 0.3 * s, 2.4 * s, 6, '#f0e8d0', { rx: PI, ry: yaw });   // colmillo
      curve(r, 'deco', x, y, z, yaw, hornPts(sd, 2.4 * s, 7 * s, 9), 1.15 * s, 0.1 * s, bone, { j: 0.08 });
    }
    if (o.eyes !== false) r.box('deco', T(0, 4.0)[0], y + 1.1 * s, T(0, 4.0)[1], 1.2 * s, 0.3 * s, 1.6 * s, bone, { ry: yaw });
  }
  // cabeza de bestia montada en placa (trofeo pequeño)
  function beastHead(r, x, y, z, yaw, s, col, horn) {
    const T = xf(x, z, yaw, s), pl = T(0, -0.5); r.box('deco', pl[0], y, pl[1], 3.2 * s, 3.6 * s, 0.3 * s, WOOD2, { ry: yaw });
    bigSkull(r, x, y, z, yaw, s * 0.34, { c: col || '#6a4a32' });
  }

  // suelo de placas de hierro oscuro por encima del suelo de baldosas (que con la luz sale pálido/azulado)
  function floorPlate(r, col, rng, o) {
    o = o || {}; const x0 = r.x0 + 0.8, x1 = r.x1 - 0.8, z0 = r.z0 + 0.8, z1 = o.openS ? r.z1 : r.z1 - 0.8;
    r.box('deco', (x0 + x1) / 2, 0.012, (z0 + z1) / 2, x1 - x0, 0.03, z1 - z0, col, { j: 0 });
    const n = o.n != null ? o.n : 26; for (let i = 0; i < n; i++) { const w = rr(rng, 2, 9), d = rr(rng, 2, 9); r.box('deco', rr(rng, x0 + w / 2, x1 - w / 2), 0.03, rr(rng, z0 + d / 2, z1 - d / 2), w, 0.02, d, o.alt || '#2e2624', { j: 0.5, ry: rr(rng, -0.1, 0.1) }); }
  }

  // saqueador del Clan (caza mellado). (x,y0,z) = pie; yaw: el morro apunta a local -z; sc escala
  function raider(r, x, y0, z, yaw, sc, o) {
    o = o || {}; const T = xf(x, z, yaw, sc), Y = v => y0 + v * sc, c1 = o.c1 || '#33292a', c2 = o.c2 || '#463630';
    const bx = (b, lx, ly, lz, w, h, d, col, op) => { op = op || {}; const p = T(lx, lz); r.box(b, p[0], Y(ly), p[1], w * sc, h * sc, d * sc, col, { ry: yaw + (op.ry || 0), rx: op.rx, rz: op.rz, j: op.j }); };
    const cy = (b, lx, ly, lz, rt, rb, h, seg, col, op) => { op = op || {}; const p = T(lx, lz); r.cyl(b, p[0], Y(ly), p[1], rt * sc, rb * sc, h * sc, seg, col, { ry: yaw + (op.ry || 0), rx: op.rx, rz: op.rz }); };
    const co = (b, lx, ly, lz, rad, h, seg, col, op) => { op = op || {}; const p = T(lx, lz); r.cone(b, p[0], Y(ly), p[1], rad * sc, h * sc, seg, col, { ry: yaw + (op.ry || 0), rx: op.rx, rz: op.rz }); };
    for (const sx of [-1, 1]) for (const sz of [-2.6, 3.4]) { cy('hull', sx * 2.7, 1.3, sz, 0.2, 0.3, 2.7, 6, IRON, { rz: sx * 0.12 }); bx('hull', sx * 3.0, 0.1, sz, 1.1, 0.2, 1.4, IRON2); }
    bx('hull', 0, 3.5, 0, 3.4, 1.9, 12, c1, { j: 0.1 }); bx('deco', 0, 2.5, 1, 2.6, 0.5, 9.5, '#4a2a20'); bx('hull', 0, 4.6, 1.6, 2.1, 0.9, 6, c2, { j: 0.1 });
    co('hull', 0, 3.5, -9.6, 1.75, 7.6, 7, '#4a3a34', { rx: -PI / 2 });
    for (const sx of [-1, 1]) { co('deco', sx * 1.0, 2.7, -12.4, 0.34, 3.2, 5, BONE, { rx: -PI / 2 }); co('deco', sx * 1.6, 3.9, -3, 0.3, 1.6, 5, BONE, { rx: -PI / 2 }); }
    bx('hull', 0, 4.75, -3.8, 1.9, 0.5, 2.9, IRON); bx('glow', 0, 4.95, -3.8, 1.4, 0.2, 2.3, EMBER);
    for (const sx of [-1, 1]) {
      bx('hull', sx * 5.4, 3.1, 1.6, 7.8, 0.3, 3.6, c1, { ry: -sx * 0.4, j: 0.1 }); bx('deco', sx * 4.9, 3.28, 1.2, 4.2, 0.1, 1.4, RUST, { ry: -sx * 0.4, j: 0.2 });
      for (let i = 0; i < 3; i++) co('hull', sx * (4.2 + i * 1.7), 3.1, -0.4 + i * 0.9, 0.28, 1.7, 5, IRON2, { rx: -PI / 2 });
      bx('hull', sx * 9.0, 3.9, 3.5, 0.3, 2.8, 2.4, c2, { rz: sx * -0.18 }); bx('glow', sx * 9.05, 5.1, 2.6, 0.12, 0.12, 0.7, EMBER);
      cy('hull', sx * 2.3, 3.5, 7.2, 1.0, 1.15, 3.6, 10, IRON, { rx: PI / 2 }); cy('glow', sx * 2.3, 3.5, 9.1, 0.8, 0.8, 0.18, 10, LAVA, { rx: PI / 2 });
      bx('hull', sx * 1.8, 5.6, 6.6, 0.25, 3.2, 2.8, c1, { rz: sx * 0.22 }); bx('deco', sx * 1.95, 6.6, 6.7, 0.1, 1.0, 1.3, RUST2, { rz: sx * 0.22 });
    }
    bx('hull', -1.78, 3.6, -1.2, 0.15, 1.5, 3.3, '#2b3556'); bx('gold', -1.88, 3.6, -1.2, 0.05, 1.6, 0.35, '#b8602a');   // plancha robada al Consejo
    bx('deco', 1.75, 3.3, 2.2, 0.1, 1.2, 2.4, '#7a2a14', { j: 0.2 });
    if (o.emblem !== false) CK.emblem(r, T(1.82, -1.4)[0], Y(3.6), T(1.82, -1.4)[1], yaw + PI / 2, 1.6 * sc);
  }
  function raiderColl(x, z, yaw, rad) { const T = xf(x, z, yaw, 1); for (const [lx, lz, q] of [[0, -8, 2.2], [0, -3, 2.8], [0, 3, 2.8], [0, 7, 2.2], [-5.5, 1.5, 3], [5.5, 1.5, 3], [-8, 3, 1.5], [8, 3, 1.5]]) { const p = T(lx, lz); CI.collC(p[0], p[1], q * (rad || 1)); } }

  // mapa holográfico de color propio
  function holo(r, x, y, z, rad, col, kind) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const mk = (c, op) => new THREE.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: op, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
    const solid = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * 0.45, 2), mk(col, 0.6)); g.add(core);
    const rg = []; for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.TorusGeometry(rad * (0.75 + i * 0.12), 0.025 * rad, 6, 64), solid(col.clone().multiplyScalar(0.8 + i * 0.1))); q.rotation.set(1.5 + i * 0.12, 0.2 * i, 0); g.add(q); rg.push(q); }
    const pl = []; for (let i = 0; i < 5; i++) { const q = new THREE.Mesh(new THREE.SphereGeometry(rad * (0.05 + (i % 3) * 0.025), 8, 6), solid(i % 2 ? new THREE.Color(2.6, 1.6, 0.5) : col)); g.add(q); pl.push(q); }
    let ship = null;
    if (kind === 'ship') {   // maqueta holográfica de la nave del Consejo
      ship = new THREE.Group(); const wm = mk(new THREE.Color(0.5, 1.2, 3), 0.8);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(rad * 0.18, rad * 0.1, rad * 0.9), wm); const nose = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.1, rad * 0.35, 6), wm); nose.rotation.x = -PI / 2; nose.position.z = -rad * 0.6;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.22, rad * 0.015, 5, 24), wm); ring.position.z = rad * 0.12; const wing = new THREE.Mesh(new THREE.BoxGeometry(rad * 0.6, rad * 0.02, rad * 0.25), wm); wing.position.z = rad * 0.2;
      ship.add(hull, nose, ring, wing); g.add(ship);
    }
    r.extra.add(g);
    CI.anim((dt, t) => { if (!r.visible) return; core.rotation.y += dt * 0.35; rg.forEach((q, i) => q.rotation.z += dt * (0.3 + i * 0.22)); pl.forEach((q, i) => { const a = t * (0.4 + i * 0.12) + i * 1.3, rd = rad * (0.7 + (i % 3) * 0.12); q.position.set(Math.cos(a) * rd, Math.sin(a * 0.7 + i) * rad * 0.25, Math.sin(a) * rd); }); if (ship) { ship.rotation.y = t * 0.5; ship.position.y = Math.sin(t) * rad * 0.05; } });
    return g;
  }
  // pizarra con dibujo a tiza: draw(g,w,h)
  function board(r, x, y, z, yaw, w, h, draw, bg) {
    const tex = canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = bg || '#1c2420'; g.fillRect(0, 0, W, H); draw(g, W, H); }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide, color: new THREE.Color(0.75, 0.75, 0.75) }));
    m.position.set(x + Math.sin(yaw) * 0.12, y, z + Math.cos(yaw) * 0.12); m.rotation.y = yaw; r.extra.add(m);
    r.box('deco', x, y, z, w + 0.5, h + 0.5, 0.14, WOOD2, { ry: yaw });
  }

  // ============================================================
  //  HANGAR «FAUCES»
  // ============================================================
  B.hangar = function (R, w) {
    const r = R.hangar, rng = mulberry32(3101), RIB = '#54463e';
    floorPlate(r, '#3a3230', rng, { openS: true });
    // plataforma de la nave del jugador
    r.cyl('hull', 0, 0.03, 75, 19, 19, 0.06, 48, '#2a2220'); r.cyl('deco', 0, 0.05, 75, 15.5, 15.5, 0.06, 40, '#3a2e2a');
    r.tor('glow', 0, 0.09, 75, 19, 0.2, EMBER, { rx: PI / 2, a: 4, s: 64 }); r.tor('hull', 0, 0.1, 75, 16.2, 0.16, RUST, { rx: PI / 2, a: 4, s: 64 });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; r.box('glow', Math.cos(a) * 11.5, 0.09, 75 + Math.sin(a) * 11.5, 9, 0.05, 0.4, EMBER, { ry: -a }); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; r.cone('deco', Math.cos(a) * 19.9, 0.55, 75 + Math.sin(a) * 19.9, 0.2, 1.1, 5, BONE); if (i % 3 === 0) r.box('glow', Math.cos(a) * 18.2, 0.09, 75 + Math.sin(a) * 18.2, 0.5, 0.1, 0.5, EMBER); }
    // pasarela hacia el norte con postes y cadenas
    r.box('deco', 0, 0.045, 29, 5.6, 0.09, 54, '#2e2826', { j: 0 }); for (const s of [-1, 1]) r.box('glow', s * 2.7, 0.1, 29, 0.14, 0.06, 54, EMBER);
    for (let z = 3; z < 55; z += 4) r.box('hull', 0, 0.1, z, 5.4, 0.04, 0.28, IRON2);
    for (let z = 4; z <= 52; z += 6) for (const s of [-1, 1]) { r.cyl('hull', s * 3.3, 0.6, z, 0.09, 0.11, 1.2, 6, IRON); r.sph('glow', s * 3.3, 1.28, z, 0.15, EMBER); if (z < 52) r.box('hull', s * 3.3, 0.95, z + 3, 0.05, 0.05, 6.05, '#4a4440', { j: 0.02 }); if ((z / 6 | 0) % 2) r.sph('deco', s * 3.3, 1.5, z, 0.17, BONE, { sy: 1.1 }); }
    // costillas de acero (paredes y techo) + columna vertebral
    for (let i = 0; i < 10; i++) {
      const z = 8 + i * 12.5, pts = []; for (let k = 0; k <= 18; k++) { const t = k / 18 * PI; pts.push([Math.cos(t) * 47.3, 6 + Math.sin(t) * 21]); }
      curve(r, 'hull', 0, 0, z, 0, pts, 1.1, 1.1, RIB, { j: 0.12 });
      for (const s of [-1, 1]) { r.box('hull', s * 47.3, 3, z, 1.1, 6.2, 1.1, RIB, { j: 0.1 }); CI.coll(s * 47.3 - 0.7, z - 0.7, s * 47.3 + 0.7, z + 0.7); r.box('glow', s * 46.7, 5.2, z, 0.06, 5.6, 0.2, EMBER); }
      for (let k = 2; k <= 16; k += 2) { const p = pts[k]; r.cone('hull', p[0] * 0.97, p[1] - 0.2, z, 0.18, 1.3, 4, '#2a2220', { rz: Math.atan2(p[0], p[1] - 6) * -1 + PI }); }
    }
    r.box('hull', 0, 27.2, 66, 1.8, 1.0, 122, '#3a302c'); for (const s of [-1, 1]) { r.box('hull', s * 40, 17.1, 66, 1.0, 0.7, 118, '#46383a'); r.box('hull', s * 22, 24.9, 66, 0.9, 0.6, 118, '#46383a'); }
    // grúas oxidadas
    for (const s of [-1, 1]) { r.box('hull', s * 30, 21.2, 66, 1.3, 1.3, 118, '#5a3a2e', { j: 0.15 }); for (let z = 8; z < 125; z += 12.5) r.box('hull', s * 30, 22.2, z, 0.5, 1.5, 0.5, IRON); }
    r.box('hull', 0, 19.7, 44, 62, 1.1, 1.8, '#5a3a2e', { j: 0.15 }); r.box('hull', 0, 20.5, 44, 62, 0.4, 2.2, IRON); for (const s of [-1, 1]) { r.box('hull', s * 30, 19.9, 44, 2.2, 1.6, 2.4, IRON2); r.cyl('hull', s * 30, 20.2, 42.5, 0.5, 0.5, 0.3, 8, RUST, { rx: PI / 2 }); }
    {
      const tg = new THREE.Group(), mi = new THREE.MeshStandardMaterial({ color: '#46302a', roughness: 0.8, metalness: 0.5 }), md = new THREE.MeshStandardMaterial({ color: '#241a18', roughness: 0.7, metalness: 0.6 }), mw = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.9 });
      const tr = new THREE.Mesh(new THREE.BoxGeometry(4, 1.2, 3.2), mi); tg.add(tr); const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 14, 5), md); cab.position.y = -7.2; tg.add(cab);
      const hk = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.14, 6, 14, 4.6), md); hk.position.y = -14.6; hk.rotation.z = 0.6; tg.add(hk); const cr = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 3.4), mw); cr.position.y = -17.3; tg.add(cr);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.8, 4), md); ch.position.set(sx * 1.6, -15.8, sz * 1.6); ch.rotation.z = -sx * 0.5; ch.rotation.x = sz * 0.5; tg.add(ch); }
      const cm = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.2, 3.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.8, 0.3), toneMapped: false })); cm.position.y = -18.55; tg.add(cm);
      tg.position.set(0, 19.2, 44); r.extra.add(tg); CI.anim((dt, t) => { tg.position.x = Math.sin(t * 0.17) * 22; });
    }
    // cadenas colgantes con cráneos y ganchos
    [[-14, 20], [12, 14], [-8, 100], [16, 108], [-24, 70], [26, 66], [6, 36], [-18, 8]].forEach(([x, z], i) => { chain(r, x, 14 + (i % 3) * 2, 27, z); r.tor('hull', x, 13.6 + (i % 3) * 2, z, 0.5, 0.1, IRON2, { a: 5, s: 12 }); if (i % 2) P.skull(r, x, 13 + (i % 3) * 2, z, 1.6); });
    // balizas rojas giratorias
    [[-48, 20], [48, 20], [-48, 60], [48, 60], [-48, 100], [48, 100]].forEach(([x, z], i) => beacon(r, x, 21, z, 14, 1.1, null, i * 1.1));
    CI.light(0, 20, 20, EMBER, 1.4, 70); CI.light(0, 20, 100, EMBER, 1.4, 70);
    // cazas saqueadores aparcados
    [[-29, 48, PI + 0.25], [29, 38, PI - 0.2], [-29, 103, PI - 0.1], [29, 106, PI + 0.15], [-14, 118, PI + 0.5]].forEach(([x, z, yaw], i) => {
      r.cyl('hull', x, 0.03, z, 11.5, 11.5, 0.06, 28, '#2a2220'); r.tor('glow', x, 0.07, z, 11.5, 0.12, i % 2 ? EMBER : LAVA, { rx: PI / 2, a: 4, s: 40 });
      raider(r, x, 0.05, z, yaw, 1, i === 3 ? { c1: '#3a2020', c2: '#5a2a1a' } : i === 1 ? { c1: '#2a2a2e' } : null); raiderColl(x, z, yaw, 1);
      const T = xf(x, z, yaw, 1); for (const s of [-1, 1]) { const p = T(s * 5.5, 9.5); r.cyl('hull', p[0], 0.55, p[1], 0.14, 0.2, 1.1, 5, IRON); }
    });
    // depósitos de combustible oxidados
    for (let i = 0; i < 3; i++) { const z = 14 + i * 14; r.cyl('hull', 43.5, 4.5, z, 2.7, 2.7, 9, 14, '#5a3a2e', { j: 0.12 }); r.cyl('hull', 43.5, 9.1, z, 2.9, 2.7, 0.5, 14, IRON); r.cyl('hull', 43.5, 0.25, z, 3.1, 3.1, 0.5, 14, IRON); for (const y of [2, 4.5, 7]) r.tor('hull', 43.5, y, z, 2.75, 0.1, '#7a6a5a', { rx: PI / 2, a: 4, s: 18 }); r.box('glow', 40.9, 5, z, 0.08, 3, 0.4, EMBER); CI.collC(43.5, z, 3.1); r.cyl('hull', 43.5, 12.5, z, 0.3, 0.3, 6, 8, IRON2); }
    r.box('hull', 46, 13.4, 28, 1.1, 1.1, 38, '#5a3a2e', { j: 0.1 });
    // cajas, barriles y botín robado
    for (let i = 0; i < 12; i++) { const z = 58 + i * 5.2 + rr(rng, -0.4, 0.4), x = 42.3 + rr(rng, 0, 1.5); P.crate(r, x, z, rr(rng, 2.4, 3.3), { c: [WOOD, '#4a3a30', '#3a2a20', '#6a3a22'][(rng() * 4) | 0], ry: rr(rng, -0.15, 0.15) }); if (rng() < 0.45) r.box('hull', x, 4.9, z, 2.3, 2.3, 2.3, [WOOD, '#4a3a30'][(rng() * 2) | 0], { ry: rr(rng, -0.3, 0.3), j: 0.12 }); }
    for (const [x, z] of [[-44, 66], [-44, 71], [-42.5, 76], [-44, 82], [-44, 114], [-42.4, 119]]) P.crate(r, x, z, rr(rng, 2.5, 3.2), { c: '#2b3556', g: PAL.gold, ry: rr(rng, -0.2, 0.2) });   // carga robada al Consejo
    for (let i = 0; i < 14; i++) P.barrel(r, 41 + rr(rng, 0, 4.5), 120 + rr(rng, -4, 4) * (i % 2 ? 1 : 0.5) - 2, 1.05, { c: [WOOD, '#5a2a1a', IRON2][i % 3] });
    for (let i = 0; i < 6; i++) P.barrel(r, -41 + rr(rng, -2, 2), 90 + rr(rng, -1, 1) - i * 2.2, 1, { c: [WOOD, '#6a3a22'][i % 2] });
    for (const [x, z] of [[-36, 74], [36, 70], [-38, 14], [38, 54]]) { // chatarra
      for (let k = 0; k < 7; k++) r.box('hull', x + rr(rng, -1.6, 1.6), 0.3 + rng() * 0.7, z + rr(rng, -1.6, 1.6), rr(rng, 0.6, 1.8), rr(rng, 0.2, 0.8), rr(rng, 0.6, 1.8), [IRON2, RUST, '#46383a', '#2b3556'][k % 4], { ry: rng() * 3, rz: rr(rng, -0.4, 0.4), j: 0.2 });
      r.cone('hull', x, 0.9, z, 0.5, 1.8, 5, '#5a3a2e', { rz: 0.3 }); CI.collC(x, z, 2.2);
    }
    // yunque y mesa de mecánicos
    for (const [x, z, yaw] of [[-38, 56, 0.4], [38, 76, -0.3]]) { P.table(r, x, z, 3.2, 1.3, { top: IRON2 }); r.box('hull', x + 1, 1.15, z, 0.8, 0.4, 0.35, '#1a1412', { ry: yaw }); r.cyl('hull', x - 0.8, 1.1, z, 0.12, 0.12, 0.4, 6, RUST); for (let k = 0; k < 4; k++) r.box('hull', x - 1.2 + k * 0.5, 1.05, z + 0.4, 0.2, 0.08, 0.3, '#8a8078', { ry: k }); }
    // braseros de la pasarela y barriles-hoguera
    [[-9, 12], [9, 12], [-6, 50], [6, 50]].forEach(([x, z], i) => P.brazier(r, x, z, 1.05, { i: 3, d: 26, light: i % 2 === 0 }));
    for (const [x, z] of [[-20, 82], [20, 68], [-24, 28], [22, 22]]) { r.cyl('hull', x, 0.6, z, 0.55, 0.55, 1.2, 10, '#5a2a1a'); r.cyl('glow', x, 1.18, z, 0.48, 0.48, 0.05, 10, FIRE); r.cone('glow', x, 1.6, z, 0.3, 0.8, 5, FIRE); CI.collC(x, z, 0.65); }
    // torre de control rústica
    { const gx = -39.5, gz = 16;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { r.box('deco', gx + sx * 6.2, 3.6, gz + sz * 7, 0.9, 7.2, 0.9, WOOD, { j: 0.1 }); CI.coll(gx + sx * 6.2 - 0.6, gz + sz * 7 - 0.6, gx + sx * 6.2 + 0.6, gz + sz * 7 + 0.6); r.box('hull', gx + sx * 6.2, 1.3, gz + sz * 7, 1.2, 0.3, 1.2, IRON2); }
      for (const sx of [-1, 1]) { r.box('deco', gx + sx * 6.2, 3.6, gz, 0.2, 0.3, 13.6, WOOD2); r.box('deco', gx, 3.8, gz + sx * 7, 12.6, 0.3, 0.2, WOOD2); for (const q of [-1, 1]) r.box('hull', gx + sx * 6.2, 3.6, gz + q * 3.5, 0.2, 7.4, 0.2, IRON2, { rz: 0.05, ry: 0 }); }
      r.box('deco', gx, 7.2, gz, 14.2, 0.5, 16.2, WOOD2); r.box('deco', gx, 7.9, gz - 7.9, 14.2, 1.1, 0.3, WOOD); r.box('deco', gx, 7.9, gz + 7.9, 14.2, 1.1, 0.3, WOOD); r.box('deco', gx - 7, 7.9, gz, 0.3, 1.1, 16.2, WOOD);
      r.box('deco', gx + 7, 7.9, gz + 5.2, 0.3, 1.1, 5.8, WOOD); r.box('deco', gx + 7, 7.9, gz - 5.2, 0.3, 1.1, 5.8, WOOD);
      for (const q of [-1, 1]) r.box('hull', gx + 7, 10, gz + q * 7.9, 0.3, 4.3, 0.3, IRON2); r.box('hull', gx - 7, 10, gz + 7.9, 0.3, 4.3, 0.3, IRON2); r.box('hull', gx - 7, 10, gz - 7.9, 0.3, 4.3, 0.3, IRON2);
      r.box('glass', gx + 7, 9.9, gz, 0.1, 3.4, 15.6, '#ffb070'); r.box('glass', gx, 9.9, gz - 7.95, 13.8, 3.4, 0.1, '#ffb070'); r.box('glass', gx, 9.9, gz + 7.95, 13.8, 3.4, 0.1, '#ffb070');
      r.box('hull', gx, 12.2, gz, 15.4, 0.5, 17.4, IRON2, { j: 0.1 }); for (const sx of [-1, 1]) curve(r, 'deco', gx + sx * 7.6, 12.4, gz, PI / 2, hornPts(1, 0.2, 3.4, 7), 0.5, 0.08, BONE);
      for (let i = 0; i < 9; i++) { r.box('deco', gx + 6.6 + (i % 2) * 0, 0.3 + i * 0.8, gz + 12.5 - i * 1.5, 2.4, 0.8 * (i + 1) * 0.9, 1.5, WOOD, { j: 0.1 }); } CI.coll(gx + 5.4, gz - 1.3, gx + 7.8, gz + 13.4);
      for (const q of [-1, 1]) { r.box('glow', gx + 6.2, 8.3, gz + q * 4, 0.12, 0.7, 2.2, EMBER); r.box('hull', gx + 6.2, 8.3, gz + q * 4, 0.2, 0.9, 2.5, IRON); }
      r.box('deco', gx - 3, 7.8, gz - 2, 2.4, 0.8, 1.4, WOOD2); r.box('deco', gx, 7.5, gz + 4, 1.2, 0.1, 1.2, WOOD2); P.lantern(r, gx - 6.8, 11.5, gz - 7.8, { light: false }); P.lantern(r, gx + 6.8, 11.5, gz + 7.8, { light: true, i: 3, d: 22 });
      CK.seat(r, mulberry32(77), gx + 2, 7.46, gz + 4, -PI / 2, { type: 'guerrero', seatY: 0.52, scale: 0.9, arm: -0.5 });
      CK.sign(r, 'CONTROL DE FAUCES', gx + 7.2, 14, gz, PI / 2, 11, 1.1, '#ffb060', 'bold 56px Orbitron,sans-serif');
      look(gx + 9, 1.6, gz + 14, 5, 'Mirar la torre de control', 'La torre de control es de madera de barco y chatarra del Consejo. La radio solo capta insultos en dos idiomas.', 5000);
    }
    // la boca: marco de colmillos de hierro
    r.box('hull', 0, 25.2, 128.4, 100, 5.8, 3.4, '#2e2420', { j: 0.08 }); r.box('deco', 0, 22.3, 126.7, 100, 0.5, 0.4, RUST); r.box('glow', 0, 22.0, 126.7, 98, 0.12, 0.14, EMBER);
    for (const s of [-1, 1]) { r.box('hull', s * 48.4, 14, 128.4, 2.4, 28, 3.4, '#2e2420', { j: 0.08 }); r.box('glow', s * 47.1, 11, 126.9, 0.14, 20, 0.2, EMBER); }
    for (let i = 0; i < 11; i++) { const x = -45 + i * 9; r.cone('hull', x, 17.6, 127.2, 1.6 - (i % 2) * 0.4, 9.6 - (i % 2) * 1.8, 8, i % 2 ? '#8a8078' : '#a49a8e', { rx: PI, j: 0.1 }); r.cone('glow', x, 12.6, 127.2, 0.12, 0.5, 4, EMBER, { rx: PI }); }
    for (const x of [-42, -36, -30, 30, 36, 42]) { r.cone('hull', x, 3.6, 126.8, 1.4, 7.2, 8, '#8a8078', { j: 0.1 }); CI.collC(x, 126.8, 1.5); }
    for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 1.75; pts.push([sd * (32 + 14 * Math.cos(a)), 14 * Math.sin(a)]); } curve(r, 'hull', 0, 0, 125.8, 0, pts, 2.4, 0.2, '#b8ac98', { j: 0.08 }); }
    CI.forceField(r, 0, 11, 129.4, 98, 22, 0, new THREE.Color(2.5, 0.45, 0.22));
    CI.light(0, 12, 124, EMBER, 2.2, 60); CI.light(-30, 6, 120, FIRE, 1.4, 40); CI.light(30, 6, 120, FIRE, 1.4, 40);
    CK.sign(r, 'FAUCES DEL CLAN · BIENVENIDO O LARGO', 0, 24.8, 127.4, PI, 46, 4, '#ffb060', 'bold 60px Orbitron,sans-serif');
    // pared norte: emblema enorme y carteles
    CK.emblem(r, 0, 20.5, 1.2, 0, 15); CK.sign(r, '▲ PLAZA DE LAS HOGUERAS · SALÓN DEL JEFE', 0, 12.3, 0.9, 0, 26, 1.6, '#ffc888', 'bold 54px Orbitron,sans-serif');
    CK.banner(r, -20, 15, 1.1, 0, 4.4, 11); CK.banner(r, 20, 15, 1.1, 0, 4.4, 11); CK.banner(r, -38, 16, 1.1, 0, 4, 9); CK.banner(r, 38, 16, 1.1, 0, 4, 9);
    // luces de guía animadas hacia la pasarela
    const dots = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.2, 0.3), toneMapped: false })); r.extra.add(m); dots.push(m); }
    CI.anim((dt, t) => dots.forEach((m, i) => { const u = (t * 0.25 + i / 10) % 1; m.position.set((i % 2 ? 1 : -1) * 2.7, 0.5, 55 - u * 52); m.material.color.setScalar(0.3 + Math.sin(u * PI) * 3.0); m.material.color.r *= 1; }));
    // interacciones
    look(-29, 2, 48, 11, 'Examinar el saqueador', 'Un «saqueador» del Clan: cabina de un caza del Consejo, alas de una barcaza y una calavera pintada. Vuela mal, pero asusta bien.', 6000);
    look(0, 1.4, 13, 7, 'Leer el tablón del puerto', 'Tablón del puerto: «Se prohíbe aparcar sobre el capitán. Se prohíbe aparcar sobre el capitán DE NUEVO. — la Jefatura».', 5600);
    look(43.5, 2, 26, 6, 'Mirar los depósitos', 'Combustible: tres cisternas robadas a un convoy del Consejo. El Consejo todavía las reclama… por escrito.', 5400);
    // gente
    const warriors = [[-18, 18, 9, 30], [18, 24, 5, 36], [-20, 95, 8, 112], [20, 90, 8, 110]];
    warriors.forEach(([x, z], i) => CK.npc(w, { type: 'guerrero', x, z, yaw: i * 1.7, route: [[x, z, 2], [x + (i % 2 ? -12 : 12), z + 14, 2], [x + (i % 2 ? -12 : 12), z + 30, 2], [x, z + 16, 2]], seed: 3200 + i }));
    CI.spots.clanPort = CK.npc(w, { type: 'capitan', x: 6, z: 20, yaw: PI, seed: 3210, name: 'Capitán de puerto Dragomir', lines: ['Bienvenido a las Fauces. Aparca donde te dé el hierro y no toques lo que no sea tuyo.', 'Si eres del Consejo, entra por la boca y sal por la chimenea.', 'La plataforma del centro es para visitantes. Los demás aparcamos donde cabemos.'] });
    for (let i = 0; i < 3; i++) CK.npc(w, { type: i === 0 ? 'herrero' : 'civil', x: [-34, 34, -30][i], z: [64, 60, 84][i], yaw: i, state: 'wander', area: [[-44, 56, -24, 78], [24, 50, 44, 72], [-42, 84, -24, 98]][i], cloth: '#6a4a22', speed: 1.0, seed: 3220 + i, lines: i === 0 ? ['Remacho cada tornillo yo mismo. Esa ala ya no vuela sola, pero no se cae.', 'No me pidas pintura: solo tenemos óxido.'] : ['Los saqueadores piden más aceite que un oso borracho.', 'Cuidado con las cadenas, que a veces tienen opiniones.', 'Si algo suena raro, es que funciona. Si no suena, ahí sí preocúpate.'] });
  };

  // ============================================================
  //  PLAZA DE LAS HOGUERAS
  // ============================================================
  B.plaza = function (R, w) {
    const r = R.plaza, rng = mulberry32(3301), FX = 0, FZ = -55, gy = 11.2;
    floorPlate(r, '#32302c', rng, { n: 34 });
    // alfombras-pasillo de pieles y anillo del suelo
    for (const [x, z, ww, dd] of [[0, -26, 12, 44], [0, -84, 12, 44]]) { r.box('deco', x, 0.045, z, ww, 0.04, dd, '#4a1c16', { j: 0.1 }); r.box('deco', x, 0.06, z, ww - 1.4, 0.03, dd - 1.4, '#5a2a1c', { j: 0.15 }); for (const s of [-1, 1]) r.box('deco', x + s * (ww / 2 - 0.35), 0.075, z, 0.3, 0.03, dd, '#b8602a'); }
    for (const [x, z, ww, dd] of [[-31, -57, 34, 8], [31, -38, 34, 9]]) { r.box('deco', x, 0.045, z, ww, 0.04, dd, '#3a2418', { j: 0.1 }); r.box('deco', x, 0.06, z, ww - 1, 0.03, dd - 1, '#4a3022', { j: 0.15 }); }
    r.tor('deco', FX, 0.07, FZ, 17.5, 0.28, RUST, { rx: PI / 2, a: 4, s: 64 }); r.tor('deco', FX, 0.07, FZ, 16.8, 0.12, BONE, { rx: PI / 2, a: 4, s: 64 });
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; r.cone('deco', FX + Math.cos(a) * 17.5, 0.06, FZ + Math.sin(a) * 17.5, 0.28, 0.5, 4, BONE, { rx: PI / 2, ry: -a + PI / 2, j: 0.05 }); }
    for (const [x, z, a, b, yw] of [[-20, -38, 5, 3, 0.4], [18, -72, 6, 3.5, -0.3], [-14, -74, 4, 3, 0.8], [22, -30, 4.5, 3, -0.6]]) P.fur(r, x, 0.07, z, a, b, yw);

    // --- hoguera central en foso circular ---
    r.cyl('hull', FX, 0.45, FZ, 7.7, 7.9, 0.9, 28, '#4a423c'); r.cyl('deco', FX, 0.93, FZ, 6.6, 6.6, 0.06, 28, '#1a1410'); r.cyl('glow', FX, 0.97, FZ, 5.2, 5.2, 0.04, 24, CI.glowC(1.9, 0.5, 0.15));
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; r.box('hull', FX + Math.cos(a) * 7.3, 0.78, FZ + Math.sin(a) * 7.3, 2.6, 1.55, 1.7, STONE, { ry: -a - PI / 2, j: 0.25 }); if (i % 3 === 0) r.box('deco', FX + Math.cos(a) * 7.3, 1.65, FZ + Math.sin(a) * 7.3, 1.2, 0.12, 0.9, '#8a6a58', { ry: -a - PI / 2 }); }
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.2, bR = 3.2, tR = 0.5, hh = 5.6, lean = Math.atan((bR - tR) / hh); r.cyl('deco', FX + Math.cos(a) * (bR + tR) / 2, 0.95 + hh / 2 - 0.1, FZ + Math.sin(a) * (bR + tR) / 2, 0.32, 0.42, hh + 0.4, 7, i % 3 ? '#3a2616' : '#2a1a10', { ry: Math.atan2(-Math.cos(a), -Math.sin(a)), rx: lean, j: 0.1 }); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; r.cyl('deco', FX + Math.cos(a) * 4.8, 1.25, FZ + Math.sin(a) * 4.8, 0.3, 0.3, 4.5, 6, '#2a1a10', { rz: PI / 2, ry: -a + PI / 2 }); }
    flames(r, FX, 1.0, FZ, 1.9, { n: 10, rad: 1.2, h: 3.4 }); flames(r, FX + 1.8, 1.0, FZ - 1.2, 1.0, { n: 5, rad: 0.8 }); sparks(r, FX, 3, FZ, 3.2, 13, 90, 0.22);
    { const L = CI.light(FX, 5, FZ, FIRE, 6.5, 80); flick(L, 0.2); const L2 = CI.light(FX, 1.8, FZ, EMBER, 2.6, 40); flick(L2, 0.3); }
    CI.collC(FX, FZ, 8.3);
    // marmita colgante sobre la hoguera (trípode de hierro)
    for (const a of [0.3, 2.4, 4.5]) { r.cyl('hull', FX + Math.cos(a) * 4.75, 5.0, FZ + Math.sin(a) * 4.75, 0.14, 0.2, 13.8, 6, IRON, { ry: Math.atan2(-Math.cos(a), -Math.sin(a)), rx: 0.76 }); CI.collC(FX + Math.cos(a) * 9.5, FZ + Math.sin(a) * 9.5, 0.4); }
    chain(r, FX, 8.0, 10.0, FZ); r.sph('hull', FX, 7.3, FZ, 1.1, '#1a1412', { sy: 0.8 }); r.tor('hull', FX, 7.8, FZ, 1.0, 0.08, IRON2, { rx: PI / 2, a: 4, s: 12 }); r.sph('glow', FX, 7.9, FZ, 0.8, CI.glowC(1.2, 0.5, 0.15), { sy: 0.15 });

    // --- bancos en círculo y sentados ---
    const seatsAt = [0.3, 1.4, 2.5, 3.6, 4.5, 5.5];
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.12, x = FX + Math.cos(a) * 12.6, z = FZ + Math.sin(a) * 12.6; P.bench(r, x, z, 3.6, -a - PI / 2); CI.collC(x, z, 1.2); if (i % 2 === 0) P.fur(r, x, 0.55, z, 1.4, 0.7, -a - PI / 2); }
    [[0, 'guerrero'], [2, 'civil'], [4, 'civil'], [6, 'guerrero'], [8, 'herrero'], [10, 'civil']].forEach(([i, type], k) => { const a = i / 12 * TAU + 0.12 + (k % 2 ? 0.14 : -0.12), x = FX + Math.cos(a) * 12.6, z = FZ + Math.sin(a) * 12.6; CK.seat(r, rng, x, 0, z, faceYaw(x, z, FX, FZ), { type, seatY: 0.56, scale: 0.9, arm: -0.7 }); });
    // --- tótems, braseros, mesa comunal ---
    for (const [x, z] of [[-30, -27], [30, -27], [-30, -70], [30, -70]]) P.totem(r, x, z, 8.5);
    for (const [x, z] of [[-16, -27], [16, -27], [-16, -83], [16, -83]]) P.brazier(r, x, z, 1.2, { i: 4, d: 34 });
    { const tx = -26, tz = -76; P.table(r, tx, tz, 2.4, 15.6, { top: '#4a2e1a' }); P.bench(r, tx - 2.1, tz, 15, PI / 2); P.bench(r, tx + 2.1, tz, 15, PI / 2); CI.coll(tx - 2.5, tz - 7.9, tx - 1.7, tz + 7.9); CI.coll(tx + 1.7, tz - 7.9, tx + 2.5, tz + 7.9);
      for (let i = 0; i < 9; i++) { const z = tz - 6.8 + i * 1.7; r.cyl('hull', tx - 0.6, 0.97, z, 0.24, 0.2, 0.05, 8, '#8a8078'); r.cyl('deco', tx + 0.7, 1.05, z + 0.3, 0.12, 0.1, 0.2, 6, '#6a5a48'); if (i % 3 === 1) { r.sph('deco', tx, 1.25, z, 0.42, '#7a4a2a', { sy: 0.7, sz: 1.2 }); r.cone('deco', tx - 0.3, 1.3, z - 0.3, 0.07, 0.45, 4, BONE, { rz: 0.5 }); } }
      r.cyl('hull', tx, 1.1, tz + 6.6, 0.45, 0.6, 0.6, 10, IRON); r.cyl('glow', tx, 1.35, tz + 6.6, 0.38, 0.38, 0.03, 10, CI.glowC(1.5, 0.7, 0.2));
      [[-27.9, -81, 1], [-27.9, -76, 2], [-27.9, -71.5, 3], [-24.1, -79, 4], [-24.1, -73, 5], [-24.1, -69.5, 6]].forEach(([x, z, k]) => CK.seat(r, rng, x, 0, z, x < tx ? PI / 2 : -PI / 2, { type: k % 3 === 0 ? 'guerrero' : 'civil', seatY: 0.56, scale: 0.9, arm: -0.9 }));
      look(tx, 1.5, tz, 8.5, 'Mirar la mesa comunal', 'La mesa comunal: nadie pide permiso para sentarse. Si te ofrecen estofado, acepta; si te ofrecen «sorpresa», pregunta de qué.', 5600); }
    // --- vigas de madera y hierro, pilares, galería superior ---
    for (const z of [-8, -72, -104]) { r.box('deco', 0, 19.6, z, 98, 0.95, 1.1, WOOD2, { j: 0.12 }); r.box('hull', 0, 19.1, z, 98, 0.18, 1.3, IRON, { j: 0.05 }); }
    for (const s of [-1, 1]) { r.box('deco', s * 34, 19.6, -55, 1.1, 0.95, 106, WOOD2, { j: 0.12 }); r.box('hull', s * 34, 19.1, -55, 1.3, 0.18, 106, IRON); }
    for (let z = -20; z > -104; z -= 11) r.box('deco', 0, 21.1, z, 98, 0.5, 0.6, WOOD, { j: 0.2 });
    for (const [x, z] of [[-34, -8], [34, -8], [-34, -72], [34, -72], [-34, -104], [34, -104]]) {
      r.cyl('deco', x, 9.7, z, 0.8, 0.95, 19.4, 10, WOOD, { j: 0.12 }); r.cyl('hull', x, 0.3, z, 1.3, 1.45, 0.6, 10, STONE); for (const y of [3, 8, 13, 17.5]) r.tor('hull', x, y, z, 0.88, 0.07, IRON, { rx: PI / 2, a: 4, s: 14 });
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) r.box('hull', x + dx * 1.6, 17.5, z + dz * 1.6, dz ? 0.22 : 3.4, 3.4, dz ? 3.4 : 0.22, IRON, { rz: dx ? dx * 0.7 : 0, rx: dz ? -dz * 0.7 : 0 });
      CI.collC(x, z, 1.2);
    }
    for (const s of [-1, 1]) {
      const xc = s * 46.95; r.box('deco', xc, gy, -55, 4.5, 0.5, 107.6, '#3e2a1a', { j: 0.1 }); r.box('hull', s * 44.8, gy - 0.5, -55, 0.4, 0.6, 107.6, IRON); r.box('deco', s * 44.9, gy + 1.5, -55, 0.24, 0.14, 107.6, WOOD); r.box('hull', s * 44.9, gy + 0.95, -55, 0.08, 0.08, 107.6, IRON2);
      for (let z = -108; z <= -2; z += 3) { r.box('hull', s * 44.9, gy + 0.9, z, 0.14, 1.3, 0.14, IRON); if (Math.round(z / 3) % 4 === 0) P.skull(r, s * 44.9, gy + 1.75, z, 1.3); }
      for (const z of [-6, -28, -70, -82, -106]) { r.cyl('deco', s * 44.7, gy / 2, z, 0.38, 0.5, gy, 8, WOOD); r.box('hull', s * 44.7, gy - 0.6, z, 0.5, 0.5, 0.5, IRON); CI.collC(s * 44.7, z, 0.55); }
      for (const z of [-6, -28, -70, -82, -106, -45, -17, -62]) { r.box('hull', s * 47.05, 9.4, z, 5.6, 0.3, 0.3, IRON, { rz: Math.atan2(4, -s * 4.3) }); }
    }
    r.box('deco', 0, gy, -106.95, 89.4, 0.5, 4.5, '#3e2a1a', { j: 0.1 }); r.box('hull', 0, gy - 0.5, -104.8, 89.4, 0.6, 0.4, IRON); r.box('deco', 0, gy + 1.5, -104.9, 89.4, 0.14, 0.24, WOOD); r.box('hull', 0, gy + 0.95, -104.9, 89.4, 0.08, 0.08, IRON2);
    for (let x = -44; x <= 44; x += 3) { r.box('hull', x, gy + 0.9, -104.9, 0.14, 1.3, 0.14, IRON); }
    for (const x of [-36, -22, 22, 36]) { r.cyl('deco', x, gy / 2, -104.7, 0.38, 0.5, gy, 8, WOOD); CI.collC(x, -104.7, 0.55); }
    [[-46.4, -30, PI / 2], [-46.4, -62, PI / 2], [-46.4, -86, PI / 2], [46.4, -26, -PI / 2], [46.4, -60, -PI / 2], [46.4, -84, -PI / 2], [-20, -107, 0], [20, -107, 0]].forEach(([x, z, yw], i) => CK.stand(r, rng, x, gy + 0.25, z, yw === 0 ? 0 : yw, { type: i % 3 === 2 ? 'capitan' : 'guerrero', scale: 0.95 }));
    // cuernos gigantes como arcos sobre las entradas
    hornArch(r, -43, -18, PI / 2, 5.8, 13, 0.85); hornArch(r, -43, -57, PI / 2, 6.8, 14, 0.9); hornArch(r, -43, -95, PI / 2, 5.8, 13, 0.85);
    hornArch(r, 43, -38, -PI / 2, 7.8, 14, 0.9); hornArch(r, 43, -94, -PI / 2, 5.8, 13, 0.85);
    hornArch(r, 0, -100, 0, 5.8, 14, 0.9); hornArch(r, 0, -11, 0, 8.0, 15, 0.95);
    // estandartes enormes
    for (const z of [-37, -76]) CK.banner(r, -48.7, 7.2, z, PI / 2, 4.2, 9); for (const z of [-15, -67]) CK.banner(r, 48.7, 7.2, z, -PI / 2, 4.2, 9);
    for (const [x, z] of [[-30, -72], [30, -72], [-30, -8], [30, -8], [-14, -104], [14, -104]]) { CK.banner(r, x, 13.2, z, 0, 5.2, 10.4); r.box('hull', x, 18.7, z, 5.8, 0.25, 0.3, IRON); }
    CK.banner(r, 0, 14.5, -8.4, 0, 6, 12); CK.emblem(r, 0, 15.5, -109, 0, 10);
    // carteles de las alas
    CK.sign(r, '◀ FORJA', -49.2, 14.4, -18, PI / 2, 9, 1.5); CK.sign(r, '◀ CANTINA «EL COLMILLO»', -49.2, 14.4, -57, PI / 2, 12, 1.5); CK.sign(r, '◀ HACHERÍA Y ARMERÍA', -49.2, 14.4, -95, PI / 2, 11, 1.5);
    CK.sign(r, 'ARENA DE LOS DUELOS ▶', 49.2, 14.4, -38, -PI / 2, 12, 1.5); CK.sign(r, 'MERCADO NEGRO ▶', 49.2, 14.4, -94, -PI / 2, 10, 1.5);
    CK.sign(r, '▲ SALÓN DEL JEFE · PASILLO DE LOS ANTEPASADOS', 0, 12.6, -109.55, 0, 22, 1.6, '#ffc888');
    CK.sign(r, '▼ FAUCES · HANGAR DE ATRAQUE', 0, 13.5, -0.65, PI, 18, 1.4, '#ffc888');
    // poste de señales con tres tablones
    { const px = -10.5, pz = -6; r.cyl('deco', px, 3.4, pz, 0.2, 0.26, 6.8, 6, WOOD); CI.collC(px, pz, 0.35);
      [['◀ FORJA · CANTINA · HACHERÍA', px - 4.1, 5.9, 8.2], ['ARENA · MERCADO NEGRO ▶', px + 4.1, 4.2, 8.2], ['▲ SALÓN DEL JEFE', px, 2.5, 6]].forEach(([t, x, y, ww]) => { r.box('deco', x, y, pz, ww, 1.3, 0.16, '#6a4a2a', { j: 0.1 }); r.box('hull', x, y, pz - 0.1, ww + 0.1, 0.12, 0.05, IRON); CK.sign(r, t, x, y, pz - 0.7, 0, ww - 0.4, 1.0, '#ffe0a0', 'bold 48px Orbitron,sans-serif'); }); r.cone('deco', px, 6.9, pz, 0.35, 0.8, 5, BONE); }
    // tablón de avisos
    r.box('deco', 48.7, 3.3, -56, 0.2, 4.2, 6.4, WOOD2); for (let i = 0; i < 12; i++) r.box('deco', 48.5, 2.2 + (i % 3) * 1.15, -58.3 + Math.floor(i / 3) * 1.5 + rr(rng, -0.2, 0.2), 0.04, rr(rng, 0.6, 0.9), rr(rng, 0.7, 1.0), i % 4 === 0 ? '#c8b890' : '#e0d6c4', { rx: rr(rng, -0.1, 0.1) });
    CK.sign(r, 'TABLÓN DE AVISOS', 49.2, 6.3, -56, -PI / 2, 6, 0.9, '#ffc888');
    look(46, 1.6, -56, 5.5, 'Leer el tablón de avisos', 'Tablón de avisos: «Se busca quien se llevó el hacha del cocinero.» · «Cambio dos cuernos por una bota.» · «Prohibido pelear en la plaza. Solo en la arena. Y en la cantina. Y en la forja.»', 7600);
    look(FX, 1.6, FZ - 9, 7, 'Calentarte junto a la hoguera', 'La hoguera de la plaza no se ha apagado desde que el abuelo Sertitniev la encendió con la quilla de la primera nave robada. Aquí se discute, se canta y se perdona… a veces.', 7000);
    // armas, barriles, cajas
    P.rack(r, 44, -20, PI / 2, 3.4); P.rack(r, 44, -81, PI / 2, 3.4); P.rack(r, -44, -4, PI / 2, 3);
    for (const [x, z] of [[-45, -4], [-45.4, -7.2], [45, -4], [45.3, -7], [44.4, -108 + 8]]) P.barrel(r, x, z, 1.1, { c: [WOOD, '#5a2a1a'][((x * 3) | 0) & 1] });
    P.crate(r, 44, -12, 2.4, { c: WOOD }); r.box('hull', 44, 3.6, -12, 2, 2, 2, '#4a3a30', { ry: 0.3 }); P.crate(r, 41, -105, 2.2, { c: '#2b3556', g: PAL.gold }); P.crate(r, -41, -105, 2.4, { c: WOOD });
    // cadenas y lámparas colgantes
    for (const [x, z] of [[-14, -72], [14, -72], [-14, -8], [14, -8], [-22, -104], [22, -104]]) { chain(r, x, 15, 19.2, z); P.lantern(r, x, 14.6, z, { light: false }); }
    for (const [x, z] of [[-18, -40], [18, -40], [-18, -70], [18, -70]]) { const y = 12 + ((x + z) & 3); chain(r, x, y + 0.5, 21, z); r.tor('hull', x, y, z, 0.7, 0.08, IRON, { rx: PI / 2, a: 4, s: 12 }); r.cone('deco', x, y - 0.5, z, 0.25, 0.9, 5, BONE, { rx: PI }); P.skull(r, x, y + 0.3, z, 1); }
    CI.light(-26, 10, -55, FIRE, 3.8, 50); CI.light(26, 10, -55, FIRE, 3.8, 50); CI.light(-20, 14, -90, FIRE, 3.5, 60); CI.light(20, 14, -90, FIRE, 3.5, 60); CI.light(-20, 14, -20, FIRE, 3.5, 60); CI.light(20, 14, -20, FIRE, 3.5, 60);
    // gente
    [[-9, -52, 1], [9, -60, 2], [0, -43.6, 3]].forEach(([x, z, k]) => CK.npc(w, { type: k === 3 ? 'capitan' : 'guerrero', x, z, yaw: faceYaw(x, z, FX, FZ), seed: 3300 + k }));
    CK.npc(w, { type: 'capitan', x: -10, z: -10, yaw: 0, route: [[-10, -10, 2], [10, -10, 2], [10, -100, 2], [-10, -100, 2]], seed: 3310, name: 'Capitán de guardia Zlatomir' });
    CK.npc(w, { type: 'guerrero', x: 8, z: -90, yaw: 3, route: [[8, -90, 1.5], [-16, -80, 1.5], [-16, -38, 1.5], [8, -30, 1.5]], seed: 3311 });
    [[-38, -88, -44, -92, -16, -64], [30, -28, 14, -30, 40, -22], [14, -92, 4, -96, 40, -72]].forEach((a, i) => CK.npc(w, { type: 'civil', x: a[0], z: a[1], yaw: i * 2, state: 'wander', area: [a[2], a[3], a[4], a[5]], speed: 1.0, seed: 3320 + i }));
    CK.npc(w, { type: 'herrero', x: -36, z: -12, yaw: 1, state: 'wander', area: [-40, -22, -22, -4], speed: 1.0, seed: 3330 });
  };

  // ============================================================
  //  PASILLO DE LOS ANTEPASADOS (memorial)
  // ============================================================
  B.memorial = function (R, w) {
    const r = R.memorial, rng = mulberry32(3401);
    floorPlate(r, '#2a2624', rng, { n: 8, alt: '#34302c' });
    r.box('deco', 0, 0.045, -150, 5.6, 0.04, 78, '#4a1612', { j: 0.08 }); for (const s of [-1, 1]) { r.box('deco', s * 2.65, 0.07, -150, 0.26, 0.03, 78, '#b8602a'); r.box('deco', s * 2.2, 0.07, -150, 0.08, 0.03, 78, BONE); }
    for (let z = -113; z > -190; z += -6) { r.box('deco', 0, 0.075, z, 1.5, 0.02, 1.5, '#a8602a', { ry: PI / 4 }); r.box('deco', 0, 0.08, z, 0.5, 0.02, 0.5, BONE, { ry: PI / 4 }); }
    const stone = sp => { sp.skin = sp.skin2 = '#8e8a84'; sp.cloth = '#6a665f'; sp.eye = '#d8c8a0'; return sp; };
    const names = { '1': ['SERTITNIEV · EL FUNDADOR', 'DRAGOMIR MANO DE HIERRO', 'YELENA LA LOBA', 'ZLATOGOR EL CRUEL', 'MIROSLAV EL CONSTRUCTOR', 'KASIMIR EL CIEGO'], '-1': ['VLADIMIR EL CAZADOR', 'OSTROMIR ROMPEMANDÍBULAS', 'SVETLANA DE LAS DOS HACHAS', 'BORIVOY EL OSO · murió de pie', 'RASTISLAV EL TARDÍO', 'MILA LA SIN MIEDO'] };
    const zs = [-124, -135, -146, -157, -168, -179];
    for (const s of [-1, 1]) zs.forEach((z, i) => {
      const x = s * 10.4, big = (s === 1 && i === 0), yaw = s === 1 ? -PI / 2 : PI / 2, sc = big ? 1.75 : 1.3 + (i % 3) * 0.08;
      r.box('hull', x, 0.7, z, big ? 3.4 : 2.8, 1.4, big ? 3.4 : 2.8, '#5a554e', { j: 0.14 }); r.box('hull', x, 1.48, z, big ? 3.8 : 3.1, 0.16, big ? 3.8 : 3.1, '#6e6962'); r.box('deco', x - s * 1.5, 0.3, z, 0.1, 0.6, 2.2, '#2a2420');
      const sp = stone(i % 3 === 1 ? K.captainSpec(rng) : K.chiefSpec()); CN.stand(r.B, sp, rng, x, 1.56, z, yaw, { scale: sc, role: i % 3 === 1 ? 'clancapitan' : 'clanjefe' }); CI.coll(x - 1.8, z - 1.8, x + 1.8, z + 1.8);
      CK.sign(r, names[s][i], x - s * 0.85 - s * (big ? 0.2 : 0), 0.8, z, yaw, big ? 3.2 : 2.7, 0.6, big ? '#ffd890' : '#e8c890', 'bold 52px Orbitron,sans-serif');
      CK.banner(r, s * 12.85, 7.2, z, -s * PI / 2, 2.6, 6.2);
      for (let k = 0; k < 3; k++) { const cx = s * 8.1 + rr(rng, -0.3, 0.3), cz = z + (k - 1) * 0.9 + rr(rng, -0.2, 0.2), h = rr(rng, 0.25, 0.5); r.cyl('deco', cx, h / 2, cz, 0.07, 0.08, h, 6, BONE); r.cone('glow', cx, h + 0.14, cz, 0.06, 0.22, 4, FIRE); }
      if (i % 2 === 0) { P.skull(r, s * 8.4, 0.22, z + 1.3, 1.0); r.cyl('hull', s * 8.4, 0.08, z - 1.3, 0.35, 0.28, 0.16, 8, IRON2); r.cyl('glow', s * 8.4, 0.17, z - 1.3, 0.3, 0.3, 0.02, 8, CI.glowC(1.2, 0.5, 0.2)); CI.light(s * 8.2, 2.6, z, FIRE, 3.6, 22); }
      P.skull(r, s * 12.9, 9.8, z, 1.5); r.box('hull', s * 13.0, 9.6, z, 0.3, 1.6, 1.8, '#1a1612');
    });
    for (const z of [-114, -118.5, -130, -141, -152, -163, -174, -185]) for (const s of [-1, 1]) { r.box('hull', s * 13.0, 5, z, 0.3, 0.3, 1.2, IRON2); }
    for (const z of [-118, -130, -141, -152, -163, -174, -184]) r.box('deco', 0, 11.3, z, 27.4, 0.6, 0.8, WOOD2, { j: 0.15 });
    for (const s of [-1, 1]) r.box('deco', s * 13.2, 11.3, -150, 0.6, 0.6, 80, WOOD2);
    [-130, -150, -170].forEach(z => chandelier(r, 0, 8.4, z, 2.2, 11.6, { n: 9, i: 4, d: 34 }));
    CK.sign(r, 'PASILLO DE LOS ANTEPASADOS', 0, 10, -110.65, PI, 14, 1.3, '#ffd890'); CK.sign(r, '▲ SALÓN DEL JEFE', 0, 10, -189.35, 0, 8, 1.1, '#ffc888');
    CK.sign(r, '«Quien olvida a los suyos, muere dos veces»', 0, 7.5, -189.35, 0, 16, 1.0, '#c8a070', 'bold 40px Orbitron,sans-serif');
    look(10.4, 2.2, -124, 8, 'Leer la placa del fundador', 'Placa del fundador: «Sertitniev, mi abuelo, fundó el Clan con tres naves robadas al Consejo y una sola promesa: que nadie volvería a pedirnos permiso para existir.»', 8800);
    look(0, 1.5, -150, 8, 'Encender una vela', 'Enciendes una vela. Alrededor, el Clan entero de los que ya no están parece guiñar el ojo… o es la llama.', 5200);
    look(-10.4, 2.2, -157, 7, 'Leer una placa', 'Placa: «Borivoy el Oso. Murió de pie.» Debajo, alguien rayó con un cuchillo: «Y de pie sigue, el muy terco».', 6200);
    CK.npc(w, { type: 'capitan', x: -6.5, z: -185, yaw: PI, seed: 3410, name: 'Guardia de honor Dobromir', lines: ['Aquí se guarda silencio. O se habla bajito, que los abuelos oyen bien.', 'Cada estatua tiene una historia peor que la anterior.'] });
    CK.npc(w, { type: 'capitan', x: 6.5, z: -185, yaw: PI, seed: 3411 });
    [[0, -125, 3412], [0, -170, 3413]].forEach(([x, z, sd]) => CK.npc(w, { type: 'civil', x, z, yaw: 1, state: 'wander', area: [-7, -183, 7, -116], speed: 0.8, seed: sd, lines: ['Vengo cada luna a hablar con el abuelo. Nunca contesta… y sigue siendo el mejor consejero.', 'No se hacen ruidos aquí. Ni se llevan hachas desafiladas.'] }));
  };

  // ============================================================
  //  SALÓN DEL JEFE
  // ============================================================
  B.jefe = function (R, w) {
    const r = R.jefe, rng = mulberry32(3501);
    floorPlate(r, '#2c2826', rng, { n: 44 });
    // ventanales al espacio
    CI.window(r, 'W', -212, 16, 7, 30); CI.window(r, 'E', -212, 16, 7, 30); CI.window(r, 'N', -35, 14, 7, 31); CI.window(r, 'N', 35, 14, 7, 31);
    // alfombra larga de piel y banda de huesos
    r.box('deco', 0, 0.045, -226, 10, 0.04, 78, '#3a1410', { j: 0.08 }); r.box('deco', 0, 0.06, -226, 8.6, 0.03, 76.6, '#4a1c14', { j: 0.12 }); for (const s of [-1, 1]) r.box('deco', s * 4.6, 0.08, -226, 0.35, 0.03, 78, '#b8602a');
    for (let z = -196; z > -252; z -= 5) r.box('deco', 0, 0.09, z, 1.6, 0.02, 1.6, '#a8602a', { ry: PI / 4 });
    // columnas de madera con calaveras y bandas de hierro
    for (const x of [-42, 42]) for (const z of [-205, -222, -262, -284]) {
      r.cyl('deco', x, 17.5, z, 1.35, 1.6, 35, 10, WOOD, { j: 0.12 }); r.cyl('hull', x, 0.4, z, 2.1, 2.3, 0.8, 10, STONE); for (const y of [4, 10, 16, 22, 28, 33.5]) r.tor('hull', x, y, z, 1.45, 0.1, IRON, { rx: PI / 2, a: 4, s: 16 });
      bigSkull(r, x - Math.sign(x) * 1.5, 8, z, x < 0 ? PI / 2 : -PI / 2, 0.34); bigSkull(r, x - Math.sign(x) * 1.5, 17, z, x < 0 ? PI / 2 : -PI / 2, 0.34); CI.collC(x, z, 1.7);
    }
    // vigas
    for (let z = -196; z > -300; z -= 20) { r.box('deco', 0, 31.5, z, 118, 1.3, 1.5, WOOD2, { j: 0.12 }); r.box('hull', 0, 30.7, z, 118, 0.2, 1.7, IRON); }
    for (const x of [-42, 0, 42]) r.box('deco', x, 31.5, -245, 1.5, 1.3, 110, WOOD2, { j: 0.1 });
    for (let z = -200; z > -300; z -= 6) r.box('deco', 0, 34.2, z, 118, 0.6, 0.7, WOOD, { j: 0.2 });
    for (const x of [-42, 42]) for (const z of [-205, -222, -262, -284]) for (const q of [-1, 1]) r.box('hull', x + q * 3, 29, z, 0.35, 6, 0.35, IRON, { rz: -q * 0.75 });
    // arañas de hierro con velas
    chandelier(r, 0, 24, -228, 5.2, 31, { n: 18, i: 5, d: 60 }); [[-30, -208], [30, -208], [-30, -262], [30, -262]].forEach(([x, z], i) => chandelier(r, x, 25, z, 3.4, 31, { n: 12, i: 3.6, d: 46, light: i < 2 })); chandelier(r, 0, 22, -203, 2.6, 31, { n: 9, light: false });
    // hoguera larga central
    const HZ = -228; r.box('hull', 0, 0.45, HZ, 35, 0.9, 4.6, '#4a423c', { j: 0.12 }); r.box('deco', 0, 0.92, HZ, 32.6, 0.05, 2.8, '#1a1410'); r.box('glow', 0, 0.96, HZ, 30, 0.04, 2.0, CI.glowC(1.9, 0.5, 0.15));
    for (let i = 0; i < 15; i++) r.cyl('deco', -15.5 + i * 2.2, 1.35, HZ + ((i * 7) % 3 - 1) * 0.35, 0.34, 0.4, 3.3, 7, i % 2 ? '#3a2616' : '#2a1a10', { rz: PI / 2, ry: rr(rng, -0.3, 0.3) });
    for (let i = 0; i < 8; i++) flames(r, -14 + i * 4, 1.0, HZ, 1.25, { n: 6, rad: 0.7, h: 2.6 }); sparks(r, -8, 2.5, HZ, 1.2, 10, 40, 0.2); sparks(r, 8, 2.5, HZ, 1.2, 10, 40, 0.2);
    for (const x of [-10, 0, 10]) { const L = CI.light(x, 3.2, HZ, FIRE, 4.2, 55); flick(L, 0.2); }
    for (const s of [-1, 1]) { r.cyl('hull', s * 17.6, 1.9, HZ, 0.16, 0.2, 3.8, 6, IRON); r.box('hull', s * 17.6, 3.7, HZ, 0.3, 0.2, 1.4, IRON, { ry: 0 }); r.cone('hull', s * 17.6, 4.1, HZ - 0.5, 0.12, 0.7, 4, IRON); r.cone('hull', s * 17.6, 4.1, HZ + 0.5, 0.12, 0.7, 4, IRON); }
    r.cyl('hull', 0, 3.4, HZ, 0.09, 0.09, 35.4, 5, '#6a6058', { rz: PI / 2 }); r.sph('deco', 0, 3.3, HZ, 1.0, '#8a5a30', { sx: 2.4, sy: 0.85 }); r.sph('deco', 2.6, 3.5, HZ, 0.55, '#7a4a28'); r.cone('deco', 3.1, 3.4, HZ, 0.12, 0.6, 4, BONE, { rz: -PI / 2 }); r.sph('deco', -9.5, 3.3, HZ, 0.6, '#8a5a30', { sx: 1.9, sy: 0.8 }); r.sph('deco', 9.5, 3.3, HZ, 0.6, '#8a5a30', { sx: 1.9, sy: 0.8 });
    CI.coll(-18, HZ - 2.4, 18, HZ + 2.4);
    look(0, 1.5, HZ + 3, 8, 'Oler el asado', 'Un jabalí de los cazaderos, asándose sobre una hoguera de veinte metros. Nadie se atreve a servirse antes que el Jefe… ni después.', 5800);
    // mesas de banquete con guerreros sentados
    for (const s of [-1, 1]) {
      const tx = s * 27, tz = -214; P.table(r, tx, tz, 2.7, 31, { top: '#4a2e1a' }); P.bench(r, tx - 2.4, tz, 29, PI / 2); P.bench(r, tx + 2.4, tz, 29, PI / 2); CI.coll(tx - 2.7, tz - 15, tx - 2.1, tz + 15); CI.coll(tx + 2.1, tz - 15, tx + 2.7, tz + 15);
      for (let i = 0; i < 15; i++) { const z = tz - 14 + i * 2; r.cyl('hull', tx - 0.6, 0.99, z, 0.26, 0.22, 0.05, 8, '#8a8078'); r.cyl('hull', tx + 0.6, 0.99, z + 0.2, 0.26, 0.22, 0.05, 8, '#8a8078'); r.cyl('deco', tx, 1.1, z + 0.5, 0.11, 0.09, 0.22, 6, '#6a5a48'); if (i % 4 === 2) { r.sph('deco', tx, 1.28, z, 0.4, '#7a4a2a', { sx: 1.4, sy: 0.7 }); r.cone('deco', tx - 0.3, 1.2, z + 0.4, 0.06, 0.4, 4, BONE, { rz: 0.5 }); } if (i % 5 === 0) { r.cyl('deco', tx, 1.2, z, 0.06, 0.07, 0.5, 5, BONE); r.cone('glow', tx, 1.55, z, 0.06, 0.22, 4, FIRE); } }
      [[-221, 1], [-214, 2], [-207, 3]].forEach(([z, k]) => { CK.seat(r, rng, tx + s * 2.4, 0, z, -s * PI / 2, { type: k === 2 ? 'capitan' : 'guerrero', seatY: 0.56, scale: 0.92, arm: -0.9 }); CK.seat(r, rng, tx - s * 2.4, 0, z + 1.8, s * PI / 2, { type: 'guerrero', seatY: 0.56, scale: 0.92, arm: -0.9 }); });
      CK.stand(r, rng, tx, 0, tz - 17.6, 0, { type: 'capitan', scale: 1.0 }); P.fur(r, s * 36, 0.07, -250, 6, 3.4, 0.3 * s); P.fur(r, s * 38, 0.07, -200, 5, 3, -0.4 * s);
      P.barrel(r, s * 55, -197, 1.2); P.barrel(r, s * 55, -199.6, 1.2); P.barrel(r, s * 54, -195.6, 1.1); P.rack(r, s * 56.6, -280, PI / 2, 4); P.rack(r, s * 56.6, -204, PI / 2, 4);
    }
    // cráneos colosales en las paredes
    bigSkull(r, -30, 19, -193.4, PI, 1.5); bigSkull(r, 30, 19, -193.4, PI, 1.5); bigSkull(r, -56.5, 20, -268, PI / 2, 1.35); bigSkull(r, 56.5, 20, -268, -PI / 2, 1.35);
    look(-30, 2, -197, 9, 'Mirar el cráneo colosal', 'El cráneo de un devorador de lunas, cazado por el abuelo con arpones de nave. Aún le quedan dientes… y mal humor.', 6000);
    // estandartes gigantes
    for (const s of [-1, 1]) { CK.banner(r, s * 18, 19, -298.7, 0, 6.5, 20); CK.banner(r, s * 14, 19, -191.0, PI, 5.5, 16); CK.banner(r, s * 58.8, 20, -228, -s * PI / 2, 5, 18); }
    CK.emblem(r, 0, 23, -298.9, 0, 17);
    // ----- tarima y trono de astas, huesos y hierro -----
    const DZ = -269; r.box('hull', 0, 0.28, DZ, 30, 0.56, 26, '#3a3230', { j: 0.1 }); r.box('deco', 0, 0.83, DZ - 3, 22, 0.56, 19, '#4a2c1c', { j: 0.1 }); r.box('hull', 0, 1.38, DZ - 5, 13, 0.56, 11, '#3a3230', { j: 0.1 });
    r.box('glow', 0, 0.58, DZ + 13.05, 30, 0.06, 0.1, EMBER); r.box('glow', 0, 1.12, DZ + 6.55, 22, 0.06, 0.1, EMBER); r.box('glow', 0, 1.66, DZ + 0.55, 13, 0.06, 0.1, EMBER);
    P.fur(r, 0, 1.68, DZ - 1.5, 8, 6, 0.2); P.fur(r, 0, 0.62, DZ + 8, 12, 3, 0); P.fur(r, 0, 1.14, DZ + 3, 9, 2.6, 0.1); CI.coll(-15, DZ - 13, 15, DZ + 13);
    { const tz = DZ - 8; r.box('hull', 0, 2.2, tz, 4.8, 0.7, 3.8, '#2a1c14', { j: 0.1 }); r.box('deco', 0, 2.62, tz + 0.2, 4.2, 0.2, 3.2, '#7a2a1a'); r.box('hull', 0, 5.6, tz - 1.6, 5.4, 7, 0.7, '#241a18'); r.box('hull', 0, 5.6, tz - 1.2, 4.5, 6.2, 0.2, '#3a2a22');
      CK.emblem(r, 0, 6.0, tz - 1.0, 0, 3.8);
      for (const s of [-1, 1]) { r.cyl('deco', s * 2.7, 3.2, tz + 0.2, 0.2, 0.26, 1.7, 6, BONE); r.cyl('deco', s * 2.7, 3.7, tz + 0.3, 0.2, 0.2, 3.0, 6, BONE, { rx: PI / 2 }); r.sph('deco', s * 2.7, 3.7, tz + 1.9, 0.35, BONE, { sy: 0.9, sz: 1.25 }); r.box('hull', s * 2.7, 3.2, tz + 0.2, 0.5, 0.2, 0.5, IRON);
        curve(r, 'deco', s * 2.8, 8.7, tz - 1.6, 0, hornPts(s, 0.1, 9, 11, 1.7), 0.8, 0.12, BONE, { j: 0.08 }); curve(r, 'deco', s * 2.9, 8.7, tz - 1.6, 0, hornPts(s, 0.5, 5.5, 8, 1.5), 0.5, 0.1, '#cfc4a8'); curve(r, 'deco', s * 1.2, 9.2, tz - 1.7, 0, hornPts(s, 0.1, 3.4, 7, 1.4), 0.4, 0.08, '#e8dcc0');
        for (let k = 0; k < 3; k++) r.cone('hull', s * (1.0 + k * 1.1), 9.4, tz - 1.8, 0.2, 1.4, 5, IRON, { rz: -s * (0.2 + k * 0.15) }); }
      bigSkull(r, 0, 10.2, tz - 1.9, 0, 0.42); chain(r, -2.4, 11.5, 15, tz - 1.9); chain(r, 2.4, 11.5, 15, tz - 1.9);
      look(0, 2.4, tz + 4, 10, 'Contemplar el trono', 'Un trono de astas de alce, huesos de bestia y hierro arrancado a una coraza del Consejo. Es feo. A propósito.', 5600); }
    for (const s of [-1, 1]) { P.brazier(r, s * 11, DZ + 15, 1.8, { i: 5.5, d: 48 }); P.brazier(r, s * 21, DZ + 9, 1.3, { i: 4, d: 40 }); P.totem(r, s * 24, DZ - 4, 9); }
    CI.light(0, 12, DZ - 6, EMBER, 3.4, 50); CI.light(-27, 9, -214, FIRE, 4.4, 44); CI.light(27, 9, -214, FIRE, 4.4, 44);
    // gente: el Jefe, capitanes de guardia y guerreros
    CI.spots.clanChief = CK.npc(w, { type: 'jefe', x: 0, z: -250, yaw: 0, seed: 3500, name: 'Jefe Radomir Sertitniev' });
    [[-8, -250], [8, -250]].forEach(([x, z], i) => CK.npc(w, { type: 'capitan', x, z, yaw: 0, seed: 3501 + i, name: i ? 'Capitán Bogdan Cicatriz' : 'Capitana Mila Ojo de Hierro' }));
    [[-19, -256, 0], [19, -256, 0], [-8, -198, PI], [8, -198, PI]].forEach(([x, z, yw], i) => CK.npc(w, { type: 'guerrero', x, z, yaw: yw, seed: 3505 + i }));
  };

  // ============================================================
  //  SALA DE GUERRA
  // ============================================================
  const CHALK = '#e8e4d0';
  function chalkShip(g, x, y, s, col) { g.fillStyle = col || CHALK; g.beginPath(); g.moveTo(x - 60 * s, y); g.lineTo(x - 10 * s, y - 14 * s); g.lineTo(x + 40 * s, y - 10 * s); g.lineTo(x + 56 * s, y); g.lineTo(x + 40 * s, y + 10 * s); g.lineTo(x - 10 * s, y + 14 * s); g.closePath(); g.fill(); }
  function chalkArrow(g, x0, y0, x1, y1, col, wd) { g.strokeStyle = col || CHALK; g.lineWidth = wd || 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - 26 * Math.cos(a - 0.5), y1 - 26 * Math.sin(a - 0.5)); g.moveTo(x1, y1); g.lineTo(x1 - 26 * Math.cos(a + 0.5), y1 - 26 * Math.sin(a + 0.5)); g.stroke(); }
  B.guerra = function (R, w) {
    const r = R.guerra, rng = mulberry32(3601), cx = -92, cz = -240, RED = new THREE.Color(2.0, 0.22, 0.16);
    floorPlate(r, '#2c2826', rng, { n: 16 }); CI.window(r, 'W', -240, 26, 4, 12);
    P.fur(r, cx, 0.07, cz, 22, 18, 0.1); r.tor('deco', cx, 0.09, cz, 8.6, 0.2, RUST, { rx: PI / 2, a: 4, s: 48 });
    // mesa del mapa holográfico rojo
    r.cyl('hull', cx, 0.5, cz, 4.3, 3.2, 1.0, 20, '#3a2418'); r.cyl('deco', cx, 1.02, cz, 4.7, 4.7, 0.16, 28, '#4a2e1a'); r.tor('hull', cx, 1.02, cz, 4.7, 0.1, IRON, { rx: PI / 2, a: 4, s: 32 }); r.tor('glow', cx, 1.12, cz, 3.9, 0.07, EMBER, { rx: PI / 2, a: 4, s: 40 }); r.cyl('glow', cx, 1.11, cz, 3.7, 3.7, 0.02, 28, CI.glowC(0.9, 0.12, 0.08));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; r.box('hull', cx + Math.cos(a) * 4.7, 0.55, cz + Math.sin(a) * 4.7, 0.3, 1.1, 0.3, IRON); }
    CI.collC(cx, cz, 4.9); holo(r, cx, 3.5, cz, 2.8, RED, 'ship'); { const L = CI.light(cx, 4.4, cz, EMBER, 3.6, 38); flick(L, 0.08); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3, x = cx + Math.cos(a) * 3.1, z = cz + Math.sin(a) * 3.1; r.sph('glow', x, 1.45, z, 0.22 + (i % 3) * 0.08, i % 2 ? CI.glowC(3, 1.2, 0.3) : RED); r.cyl('glow', x, 1.22, z, 0.03, 0.03, 0.3, 4, EMBER); }
    chandelier(r, cx, 10.4, cz, 3.6, 14, { n: 12, light: false });
    for (const [lx, lz] of [[-76, -220], [-108, -220], [-76, -260], [-108, -260]]) CI.light(lx, 9, lz, FIRE, 4.8, 42);
    // sillas de madera y capitanes sentados
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2, x = cx + Math.cos(a) * 6.9, z = cz + Math.sin(a) * 6.9, yw = faceYaw(x, z, cx, cz); if (Math.abs(x - (-62)) < 2) continue; P.chair(r, x, z, yw, { c: '#5a3a28' }); if ([0, 2, 5].includes(i)) CK.seat(r, rng, x, 0, z, yw, { type: 'capitan', seatY: 0.56, scale: 0.9, arm: -0.8 }); else if (i === 6) CK.seat(r, rng, x, 0, z, yw, { type: 'guerrero', seatY: 0.56, scale: 0.9, arm: -0.8 }); }
    // pizarras con tácticas
    board(r, -104, 6.2, -269.0, 0, 9, 5.2, (g, W, H) => { g.fillStyle = CHALK; g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.fillText('ABORDAJE · FLANCO NORTE', W / 2, 90); chalkShip(g, 250, 330, 1.2, '#6a9ad0'); chalkShip(g, 740, 280, 1.4, CHALK); chalkArrow(g, 120, 190, 220, 300, '#ff6a4a', 8); chalkArrow(g, 880, 200, 790, 270, '#ff6a4a', 8); g.font = '48px sans-serif'; g.fillStyle = '#ff9a7a'; g.fillText('X  X  X', 500, 470); g.fillStyle = CHALK; g.fillText('«Entramos gritando»', 500, 540); });
    board(r, -88, 6.2, -269.0, 0, 9, 5.2, (g, W, H) => { g.fillStyle = CHALK; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.fillText('PLAN DE BOTÍN', W / 2, 90); g.font = '50px sans-serif'; g.textAlign = 'left'; ['1/3  para el Clan', '1/3  para el Jefe', '1/3  para… ¿quién pregunta?', '(las ollas son del cocinero)'].forEach((t, i) => g.fillText(t, 90, 200 + i * 90)); g.strokeStyle = '#ff9a7a'; g.lineWidth = 6; g.strokeRect(60, 140, W - 120, 420); });
    board(r, -72, 6.2, -269.0, 0, 9, 5.2, (g, W, H) => { g.fillStyle = CHALK; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillText('RONDAS DE GUARDIA', W / 2, 90); for (let i = 0; i < 4; i++) { g.strokeStyle = CHALK; g.lineWidth = 5; g.beginPath(); g.arc(160 + i * 220, 280, 70, 0, TAU); g.stroke(); chalkArrow(g, 160 + i * 220 + 70, 280, 160 + i * 220 + 150, 280, '#ffd060', 6); } g.font = '46px sans-serif'; g.fillStyle = CHALK; g.fillText('Hangar → Plaza → Salón → ¡Dormir!', W / 2, 480); });
    board(r, -106, 6.2, -211.1, PI, 9, 5.2, (g, W, H) => { g.fillStyle = '#9ab8e8'; g.font = 'bold 52px sans-serif'; g.textAlign = 'center'; g.fillText('PLANO DE LA NAVE DEL CONSEJO', W / 2, 80); g.strokeStyle = '#7a98c8'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(60, 160 + i * 70); g.lineTo(W - 60, 160 + i * 70); g.stroke(); } g.fillStyle = 'rgba(120,160,230,0.6)'; chalkShip(g, 500, 330, 3.2, 'rgba(120,160,230,0.55)'); chalkArrow(g, 880, 160, 690, 300, '#ff6a4a', 8); g.fillStyle = '#ff9a7a'; g.font = '44px sans-serif'; g.fillText('«punto débil: la cocina»', 700, 520); }, '#14223a');
    board(r, -86, 6.2, -211.1, PI, 9, 5.2, (g, W, H) => { g.fillStyle = CHALK; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillText('REGLAS DEL CAPITÁN', W / 2, 90); g.font = '46px sans-serif'; g.textAlign = 'left'; ['1. No tocar el mapa con las manos sucias.', '2. No contar el plan en la cantina.', '3. Si el plan falla: ¡más fuerte!', '4. Nadie discute con el Jefe. Nadie.'].forEach((t, i) => g.fillText(t, 70, 190 + i * 90)); });
    // banderines
    for (const z of [-224, -240, -256]) { const n = 16, x0 = -118, x1 = -62; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = x0 + (x1 - x0) * t, y = 12.4 - Math.sin(t * PI) * 1.1; if (i < n - 1) r.box('hull', x + (x1 - x0) / (n - 1) / 2, y - 0.02, z, (x1 - x0) / (n - 1) * 1.03, 0.05, 0.05, '#2a2018', { rz: 0 }); r.box('deco', x, y - 0.5, z, 0.7, 0.8, 0.03, ['#8a1c14', '#1a1614', '#b8602a', '#4a1c14'][i % 4], { rz: 0.05 * ((i % 3) - 1), j: 0.2 }); } }
    // maquetas de naves sobre mesas
    [[-70, -219, PI / 2 + 0.5, 0], [-108, -262, -0.3, 1], [-70, -262, 2.6, 1]].forEach(([x, z, yw, k]) => { P.table(r, x, z, 5, 2.2, { top: '#3a2418' }); if (k === 0) { raider(r, x, 1.0, z, yw, 0.1, { emblem: false }); } else { try { const f = G.council.buildFighter(0.1, 'fighter'); f.position.set(x, 1.5, z); f.rotation.y = yw; r.extra.add(f); } catch (e) { } raider(r, x + 1.6, 1.0, z, yw + 1, 0.07, { emblem: false }); } for (let i = 0; i < 3; i++) r.cyl('deco', x - 1.8 + i * 0.4, 1.16, z + 0.7, 0.1, 0.1, 1.0, 6, '#c8b890', { rz: PI / 2 }); });
    look(-70, 1.8, -219, 7, 'Mirar la maqueta de saqueador', 'Una maqueta del saqueador. El Capitán insiste en que a escala real también «aguanta». El Herrero insiste en que no.', 5400);
    P.rack(r, -118, -214, PI / 2, 3.4); P.rack(r, -118, -266, PI / 2, 3.4); P.brazier(r, -64, -214, 1.1, { i: 3.4, d: 28 }); P.brazier(r, -64, -266, 1.1, { i: 3.4, d: 28 }); P.barrel(r, -116, -226, 1); P.barrel(r, -116, -254, 1);
    P.crate(r, -66, -226, 1.8, { c: WOOD }); P.crate(r, -66, -254, 1.8, { c: '#2b3556', g: PAL.gold });
    CK.sign(r, 'SALA DE GUERRA', -60.2, 11.5, -240, PI / 2 * -1, 10, 1.3, '#ff8a6a'); CK.emblem(r, -118.9, 10, -214, PI / 2, 4); CK.banner(r, -118.9, 8.4, -264, PI / 2, 3.2, 7);
    look(cx, 2.4, cz, 9, 'Estudiar el mapa de guerra', 'El mapa de guerra: la fortaleza del Consejo, en rojo, rodeada de flechas. «Son muchos, pero tienen mala memoria y peor puntería», murmura un capitán. Solo ambiente: la guerra, de momento, es cosa de mesa.', 8600);
    look(-104, 2.2, -268.5, 6, 'Leer la pizarra de tácticas', 'Pizarra: «ABORDAJE · FLANCO NORTE». Debajo, con otra letra: «No olvidar llevar escalera».', 5200);
    CK.npc(w, { type: 'capitan', x: -86, z: -235, yaw: faceYaw(-86, -235, cx, cz), seed: 3600, name: 'Capitana Yelena Hacha Doble', lines: ['Si cortamos el suministro de su cocina, se rinden en tres días. Los ejércitos marchan sobre el estómago.', 'No me hables de justicia. Háblame de rutas.'] });
    CK.npc(w, { type: 'capitan', x: -98, z: -246, yaw: faceYaw(-98, -246, cx, cz), seed: 3601, name: 'Capitán Dmitri el Cojo', lines: ['Lo digo por última vez: el flanco norte es nuestro.', 'Cuando el Consejo pierde, dice «incidente». Cuando ganamos, dice «amenaza».'] });
    CK.npc(w, { type: 'guerrero', x: -66, z: -246, yaw: -PI / 2, seed: 3602 });
  };

  // ============================================================
  //  SALA DE TROFEOS
  // ============================================================
  const CBLUE = '#2b3556', CGOLD = '#d4aa4c';
  // vitrina de cristal con marco de hierro; (x,z) centro, ancho w, fondo d, alto h
  function vitrina(r, x, z, w, d, h) {
    r.box('hull', x, 0.55, z, w, 1.1, d, '#2a2220', { j: 0.1 }); r.box('hull', x, 1.14, z, w + 0.2, 0.12, d + 0.2, IRON2); r.box('glass', x, 1.2 + h / 2, z, w - 0.2, h, d - 0.2, '#ffb890'); r.box('hull', x, 1.2 + h + 0.1, z, w + 0.2, 0.2, d + 0.2, IRON2); r.box('glow', x, 1.2 + h - 0.1, z, w - 0.6, 0.05, 0.2, EMBER);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) r.box('hull', x + sx * (w / 2 - 0.05), 1.2 + h / 2, z + sz * (d / 2 - 0.05), 0.12, h, 0.12, IRON2);
    CI.coll(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
  }
  B.trofeos = function (R, w) {
    const r = R.trofeos, rng = mulberry32(3701), cx = 92, cz = -240, ZN = -267.8;
    floorPlate(r, '#2e2624', rng, { n: 14 }); P.fur(r, 92, 0.07, -240, 26, 16, 0.05); r.tor('deco', 92, 0.09, -240, 11, 0.2, RUST, { rx: PI / 2, a: 4, s: 48 });
    // vitrinas junto a la pared norte
    const cases = [[72, 'cascos'], [81, 'lanzas'], [92, 'toga'], [103, 'balanza'], [112, 'mazos']];
    cases.forEach(([x, k]) => {
      vitrina(r, x, ZN, 6.4, 2.6, 4.3); const y0 = 1.25;
      if (k === 'cascos') for (let i = 0; i < 3; i++) { const hx = x - 1.9 + i * 1.9; r.cyl('hull', hx, y0 + 0.15, ZN, 0.35, 0.45, 0.3, 8, IRON2); r.sph('hull', hx, y0 + 0.75, ZN, 0.62, CBLUE, { sy: 0.9 }); r.box('gold', hx, y0 + 0.65, ZN + 0.5, 0.9, 0.12, 0.1, CGOLD); r.box('glow', hx, y0 + 0.72, ZN + 0.56, 0.6, 0.12, 0.04, CI.glowC(0.4, 0.8, 2.2)); r.box('gold', hx, y0 + 1.4, ZN, 0.1, 0.45, 0.7, CGOLD); if (i === 1) r.box('deco', hx + 0.2, y0 + 0.9, ZN + 0.3, 0.5, 0.05, 0.05, '#c03020', { rz: 0.6 }); }
      if (k === 'lanzas') for (let i = 0; i < 3; i++) { const lx = x - 1.8 + i * 1.8, br = i % 2; r.cyl('deco', lx, y0 + 1.1, ZN, 0.05, 0.06, 2.0, 5, '#6a5a48', { rz: 0.06 * (i - 1) }); r.cone('gold', lx + 0.1, y0 + 2.5, ZN, 0.12, 0.55, 5, CGOLD, { rz: -0.4 }); r.cyl('deco', lx + 0.5, y0 + 0.4, ZN + 0.2, 0.05, 0.06, 1.0, 5, '#6a5a48', { rz: 1.2 + br * 0.3 }); r.cyl('hull', lx, y0 + 0.08, ZN, 0.25, 0.3, 0.16, 8, IRON2); r.box('deco', lx + 0.3, y0 + 2.1, ZN, 0.5, 0.05, 0.02, '#c03020', { rz: 0.4 }); }
      if (k === 'toga') { r.cyl('deco', x, y0 + 1.0, ZN, 0.5, 0.75, 2.0, 12, CGOLD); r.cyl('gold', x, y0 + 2.05, ZN, 0.5, 0.5, 0.12, 12, CGOLD); r.sph('deco', x, y0 + 2.55, ZN, 0.32, '#c8a888'); r.box('gold', x - 0.35, y0 + 1.6, ZN + 0.45, 0.5, 1.6, 0.1, '#f0d078', { rz: 0.2 }); r.box('deco', x + 0.5, y0 + 0.6, ZN + 0.4, 0.5, 0.9, 0.12, CGOLD, { rz: -0.15 }); r.cyl('hull', x, y0 + 0.08, ZN, 0.9, 0.9, 0.16, 12, IRON2); r.box('deco', x + 0.25, y0 + 1.4, ZN + 0.62, 0.35, 0.35, 0.02, '#7a1426'); }
      if (k === 'balanza') { r.cyl('gold', x, y0 + 1.1, ZN, 0.08, 0.1, 2.2, 6, CGOLD); r.box('gold', x - 0.3, y0 + 2.1, ZN, 2.6, 0.1, 0.1, CGOLD, { rz: 0.45 }); r.sph('gold', x, y0 + 2.2, ZN, 0.16, CGOLD); r.cyl('gold', x - 1.5, y0 + 1.5, ZN, 0.6, 0.45, 0.16, 10, CGOLD); r.cyl('gold', x + 1.0, y0 + 0.35, ZN, 0.6, 0.45, 0.16, 10, CGOLD, { rz: 0.5 }); for (const q of [-0.4, 0.4]) { r.box('gold', x - 1.5 + q * 0.7, y0 + 1.85, ZN, 0.02, 0.75, 0.02, CGOLD); r.box('gold', x + 1.0 + q * 0.7, y0 + 0.5, ZN, 0.02, 0.4, 0.02, CGOLD, { rz: 0.3 }); } r.cyl('hull', x, y0 + 0.08, ZN, 0.8, 0.9, 0.16, 8, IRON2); r.cone('hull', x + 0.5, y0 + 0.4, ZN + 0.3, 0.1, 0.4, 4, CGOLD, { rz: 1 }); }
      if (k === 'mazos') for (let i = 0; i < 3; i++) { const mx = x - 1.7 + i * 1.7; r.cyl('deco', mx, y0 + 0.5, ZN, 0.05, 0.06, 1.0, 6, '#6a4a2a', { rz: 0.3 }); r.box('deco', mx - 0.15, y0 + 1.0, ZN, 0.9, 0.3, 0.3, '#5a3a22', { rz: 0.3 }); r.box('gold', mx - 0.15, y0 + 1.0, ZN, 0.1, 0.34, 0.34, CGOLD, { rz: 0.3 }); r.box('gold', mx, y0 + 0.08, ZN, 1.0, 0.1, 0.7, CGOLD); }
      CI.light(x, 5.2, ZN + 1.2, EMBER, 1.6, 12);
    });
    const plates = { cascos: 'CASCOS DE LA 3.ª LEGIÓN · AÑO 412', lanzas: 'LANZAS PARTIDAS · EL CONVOY DE LA BALANZA', toga: 'TOGA DE GALA · «le quedaba grande»', balanza: 'LA BALANZA DE LA JUSTICIA · ROTA EN 419', mazos: 'MAZOS DE JUEZ · SIN USO (por ahora)' };
    cases.forEach(([x, k]) => CK.sign(r, plates[k], x, 0.65, ZN + 0.5, 0, 6, 0.55, '#ffb080', 'bold 44px Orbitron,sans-serif'));
    look(103, 2, ZN + 3, 5, 'Mirar la balanza rota', 'La balanza de la justicia del Consejo, partida por la mitad. Un guerrero la puso aquí con una nota: «Ahora pesa lo mismo… que la chatarra».', 6200);
    look(81, 2, ZN + 3, 5, 'Mirar las lanzas partidas', 'Lanzas ceremoniales del Consejo, partidas en dos. Los guerreros del Clan las usan para palillos de dientes. Humor del Clan.', 5800);
    // banderas del Consejo rasgadas colgando al revés (pared sur)
    for (const x of [72, 84, 98, 110]) {
      r.box('hull', x, 12.4, -211.4, 6, 0.2, 0.2, IRON); r.box('deco', x, 8.9, -211.3, 4.4, 6.8, 0.06, CBLUE, { j: 0.15 }); r.box('gold', x, 12.05, -211.3, 4.6, 0.25, 0.1, CGOLD); r.box('gold', x - 2.15, 8.9, -211.3, 0.15, 6.8, 0.08, CGOLD);
      for (let i = 0; i < 5; i++) r.box('deco', x - 1.8 + i * 0.9, 5.2 - ((i * 37) % 4) * 0.25, -211.3, 0.55, 0.9 + ((i * 53) % 4) * 0.3, 0.05, CBLUE, { rz: 0.1 * ((i % 3) - 1), j: 0.2 });
      const em = CI.emblem(r, x, 9.1, -211.42, PI, 3.2); em.rotation.z = PI; r.box('hull', x + 0.9, 8.6, -211.38, 0.1, 3.4, 0.03, '#1a0a0a', { rz: 0.5 });   // rasgón
    }
    [[72, 'LA NEBULOSA ROTA · AÑO 412'], [84, 'EL CONVOY DE LA BALANZA · AÑO 419'], [98, 'EL SAQUEO DE LA ADUANA 7 · AÑO 423'], [110, 'LA BATALLA DEL BRINDIS · AÑO 431 (también ganamos el brindis)']].forEach(([x, t]) => CK.sign(r, t, x, 4.0, -210.95, PI, 8, 0.9, '#ffb080', 'bold 44px Orbitron,sans-serif'));
    // trono pequeño robado (rincón suroeste)
    { const tx = 68, tz = -221; r.box('hull', tx, 0.28, tz, 9, 0.56, 8, '#2a2220'); r.box('glow', tx, 0.58, tz + 4.05, 9, 0.05, 0.08, EMBER); P.fur(r, tx, 0.6, tz, 5, 4, 0.5); CI.coll(tx - 4.5, tz - 4, tx + 4.5, tz + 4);
      r.box('deco', tx, 1.2, tz - 0.5, 2.0, 0.7, 1.8, CBLUE); r.box('gold', tx, 1.58, tz - 0.5, 2.1, 0.14, 1.9, CGOLD); r.box('deco', tx, 2.9, tz - 1.2, 2.0, 3.4, 0.4, CBLUE); r.box('gold', tx, 4.7, tz - 1.2, 2.2, 0.3, 0.5, CGOLD); r.box('hull', tx + 0.3, 3.1, tz - 0.95, 0.12, 3.4, 0.08, '#120a0a', { rz: 0.28 });
      for (const s of [-1, 1]) { r.box('gold', tx + s * 1.1, 1.9, tz - 0.4, 0.3, 0.2, 1.5, CGOLD); r.box('deco', tx + s * 1.1, 1.4, tz - 0.4, 0.2, 0.8, 0.2, CBLUE); }
      r.cone('hull', tx - 0.8, 0.9, tz + 2.2, 0.5, 1.4, 5, '#6a5a48', { rz: 0.4 }); P.skull(r, tx + 1.4, 0.8, tz + 2.2, 1.1); r.cyl('deco', tx - 1.6, 1.9, tz - 0.2, 0.55, 0.55, 0.2, 8, '#8a1c14');
      CK.sign(r, 'ASIENTO DE JUEZ · AHORA SOLO PARA PIES', tx, 0.2, tz + 4.3 - 0.85, 0, 8, 0.55, '#ffb080', 'bold 40px Orbitron,sans-serif');
      look(tx, 2, tz + 5, 6, 'Examinar el trono robado', 'Un trono pequeño de juez del Consejo, azul y oro, con una grieta. Dicen que el guerrero que lo trajo se sentó… y se levantó pidiendo disculpas.', 6400); }
    // cabezas de bestias y pieles en la pared este
    [[-258, '#6a4a32'], [-248, '#4a3a2e'], [-232, '#7a5a3a'], [-222, '#5a4034'], [-214, '#6a4a32']].forEach(([z, c], i) => { beastHead(r, 118.8, 8 + (i % 2) * 0.8, z, -PI / 2, 1.0 + (i % 3) * 0.12, c); P.fur(r, 118.9, 3.2, z, 3, 2.2, PI / 2); r.box('deco', 118.9, 4.2, z, 0.1, 2.6, 2.2, '#5a4a38', { j: 0.2 }); });
    CK.sign(r, 'LA CAZA DEL ABUELO · pieles y colmillos', 119.4, 11.8, -238, -PI / 2, 12, 1.1, '#ffb080', 'bold 44px Orbitron,sans-serif');
    // caza capturado del Consejo sobre su peana
    { const px = 92, pz = -240; r.box('hull', px, 0.45, pz, 17, 0.9, 10.5, '#2a2220', { j: 0.1 }); r.box('deco', px, 0.95, pz, 15.5, 0.1, 9, '#4a1612'); r.box('glow', px, 0.92, pz + 5.28, 17, 0.06, 0.08, EMBER); r.box('glow', px - 8.5, 0.92, pz, 0.08, 0.06, 10.5, EMBER); CI.coll(px - 8.5, pz - 5.2, px + 8.5, pz + 5.2);
      try { const f = G.council.buildFighter(0.46, 'fighter'); f.position.set(px, 3.8, pz); f.rotation.y = PI / 2; f.rotation.z = 0.1; r.extra.add(f); } catch (e) { console.warn('buildFighter', e); }
      for (const [dx, dz] of [[-4.6, -3], [-4.6, 3], [4.6, -3], [4.6, 3]]) { chain(r, px + dx, 4.2, 16, pz + dz); r.cyl('hull', px + dx * 1.15, 1.9, pz + dz * 0.9, 0.12, 0.12, 2.6, 5, IRON2); }
      for (const s of [-1, 1]) r.cone('deco', px - 5.6, 1.7, pz + s * 1.2, 0.35, 1.2, 5, BONE, { rz: PI / 2 });
      P.skull(r, px - 6.6, 1.85, pz, 1.8);
      CK.sign(r, 'PRESA DEL 12.º ASALTO · AÚN HUELE A COLONIA', px, 0.6, pz + 5.55 - 0.85, 0, 12, 0.7, '#ffb080', 'bold 46px Orbitron,sans-serif');
      look(px, 2, pz + 7, 8, 'Examinar el caza capturado', 'Un caza del Consejo, capturado entero. Los pilotos se rindieron al ver el menú del Clan: sopa de nabo y siete tipos de carne. Aquí lo mantenemos «en préstamo permanente».', 7400); }
    // pilares con placas de batallas, lámparas rojas
    for (const [x, z] of [[78, -252], [106, -252], [78, -228], [106, -228]]) { r.cyl('deco', x, 7, z, 0.7, 0.85, 14, 8, WOOD); r.cyl('hull', x, 0.3, z, 1.1, 1.2, 0.6, 8, STONE); r.tor('hull', x, 11, z, 0.78, 0.07, IRON, { rx: PI / 2, a: 4, s: 12 }); CI.collC(x, z, 1.0); }
    CK.sign(r, 'LA FRAGUA DE ACERO · AÑO 407', 78, 4.2, -251.2, 0, 3.2, 0.5, '#ffb080', 'bold 40px Orbitron,sans-serif'); CK.sign(r, 'EL ASALTO A LA CÚPULA · AÑO 427', 106, 4.2, -251.2, 0, 3.4, 0.5, '#ffb080', 'bold 40px Orbitron,sans-serif');
    for (const [x, z] of [[76, -238], [108, -238], [92, -216], [92, -262]]) { chain(r, x, 13, 15.4, z); r.cone('hull', x, 12.4, z, 0.5, 1.1, 6, IRON2, { rx: PI }); r.sph('glow', x, 12.1, z, 0.28, EMBER); }
    for (const [x, z] of [[76, -256], [108, -256], [76, -224], [108, -224], [92, -240]]) CI.light(x, 9, z, EMBER, 4.4, 40);
    P.brazier(r, 62, -262, 1, { i: 2.4, d: 24 }); P.brazier(r, 62, -218, 1, { i: 2.4, d: 24 });
    CK.sign(r, 'SALA DE TROFEOS', 60.2, 11.6, -240, PI / 2, 10, 1.3, '#ff8a6a'); CK.banner(r, 61.2, 8, -262, PI / 2, 3, 7); CK.banner(r, 61.2, 8, -218, PI / 2, 3, 7);
    CK.npc(w, { type: 'capitan', x: 72, z: -246, yaw: 1.2, seed: 3700, name: 'Capitán Radko, custodio de trofeos', lines: ['Cada pieza de esta sala tiene su historia… y su recibo sin pagar.', 'No toques los cascos. Están afilados de orgullo.', 'Aquí cuelga lo que el Consejo creyó que no podíamos coger.'] });
    for (let i = 0; i < 2; i++) CK.npc(w, { type: 'civil', x: [100, 82][i], z: [-228, -256][i], yaw: i, state: 'wander', area: [[96, -230, 112, -214], [70, -262, 84, -250]][i], speed: 0.8, seed: 3701 + i, lines: ['Pulo las vitrinas cada luna. Los guerreros dejan huellas… y a veces dientes.', '¿Ves el casco azul? Aún huele a champú del Consejo.'] });
  };

  // ============================================================
  //  PUENTE DE MANDO
  // ============================================================
  B.puente = function (R, w) {
    const r = R.puente, rng = mulberry32(3801);
    floorPlate(r, '#2a2826', rng, { n: 12 }); CI.window(r, 'N', 0, 64, 3.5, 15);
    r.box('deco', 0, 0.045, -340, 10, 0.04, 78, '#3a1410', { j: 0.08 }); for (const s of [-1, 1]) r.box('deco', s * 4.6, 0.07, -340, 0.3, 0.03, 78, '#b8602a');
    for (let x = -32; x <= 32; x += 8) { r.box('hull', x, 9.2, -378.85, 0.6, 11.6, 0.6, '#2a2220'); r.cone('deco', x, 4.0, -378.6, 0.35, 1.2, 5, BONE, { rx: PI }); }
    r.box('hull', 0, 3.7, -378.8, 66, 0.4, 0.8, IRON2); r.box('hull', 0, 15.1, -378.8, 66, 0.4, 0.8, IRON2); r.box('glow', 0, 3.96, -378.5, 64, 0.06, 0.1, EMBER);
    for (const sd of [-1, 1]) { curve(r, 'deco', sd * 35.8, 3.5, -378.2, 0, hornPts(-sd, 0, 10.5, 11, 1.8), 1.5, 0.15, '#d8cdb0'); curve(r, 'deco', sd * 38.2, 3.5, -378.2, 0, hornPts(-sd, 0, 6, 9, 1.6), 0.8, 0.1, '#cfc4a8'); }
    CK.sign(r, 'PUENTE · FORTALEZA SERTITNIEV', 0, 16.55, -380.0, 0, 40, 2.2, '#ffb060', 'bold 60px Orbitron,sans-serif'); CK.emblem(r, 0, 14.6, -300.95, PI, 7);
    // el timón de hierro con cadenas
    { const tx = 0, tz = -372; r.cyl('hull', tx, 0.5, tz, 0.55, 0.8, 1.0, 10, IRON2); r.cyl('hull', tx, 1.6, tz, 0.3, 0.45, 1.6, 8, IRON); r.cyl('hull', tx, 2.9, tz + 0.1, 0.35, 0.35, 0.9, 8, IRON2, { rx: PI / 2 });
      r.tor('hull', tx, 3.2, tz + 0.5, 1.7, 0.14, '#5a4a40', { a: 6, s: 28 }); r.tor('hull', tx, 3.2, tz + 0.5, 0.5, 0.18, IRON2, { a: 6, s: 14 });
      for (let i = 0; i < 8; i++) { const a = i * PI / 4; r.box('hull', tx + Math.cos(a) * 0.85, 3.2 + Math.sin(a) * 0.85, tz + 0.5, 1.7, 0.12, 0.12, IRON2, { rz: a }); r.cyl('deco', tx + Math.cos(a) * 2.05, 3.2 + Math.sin(a) * 2.05, tz + 0.5, 0.1, 0.1, 0.55, 6, WOOD, { rx: PI / 2 }); }
      for (const s of [-1, 1]) { chain(r, tx + s * 1.8, 0.2, 3.1, tz + 0.5); r.cyl('hull', tx + s * 1.8, 0.08, tz + 0.5, 0.3, 0.3, 0.16, 8, IRON); }
      r.sph('glow', tx, 3.2, tz + 0.7, 0.18, EMBER); CI.collC(tx, tz, 1.2); look(tx, 2, tz + 3, 6, 'Sujetar el timón', 'El timón es de hierro del Consejo, con cadenas por si la nave se pone nerviosa. Pesa tanto que nadie sabe cómo se gira… pero se gira.', 6200); }
    // asientos del piloto y copiloto, consolas con pantallas robadas
    for (const s of [-1, 1]) { P.chair(r, s * 4.8, -367, PI, { c: '#4a2a22' }); CK.seat(r, rng, s * 4.8, 0, -367, PI, { type: 'guerrero', seatY: 0.56, scale: 0.9, arm: -0.8 }); r.box('deco', s * 4.8, 1.3, -366.4, 0.8, 0.5, 0.2, '#6a2a1a'); }
    for (const [x, col] of [[-13, ICE], [13, ICE], [-26, EMBER], [26, ICE]]) { P.console(r, x, -375, 6, 1.9, 0, col); r.box('glow', x, 2.2, -376.1, 4.8, 0.9, 0.04, col === ICE ? CI.glowC(0.3, 0.9, 1.9) : CI.glowC(1.6, 0.35, 0.15)); }
    for (const x of [-13, 13]) { P.chair(r, x, -372, PI, { c: '#4a2a22' }); CK.seat(r, rng, x, 0, -372, PI, { type: x < 0 ? 'guerrero' : 'civil', seatY: 0.56, scale: 0.9, arm: -0.9 }); }
    for (const s of [-1, 1]) [-350, -340, -330, -320].forEach((z, i) => { P.console(r, s * 36.2, z, 4.4, 1.7, s > 0 ? -PI / 2 : PI / 2, i % 2 ? EMBER : ICE); r.cone('deco', s * 37.8, 1.6, z + 1.6, 0.1, 0.5, 4, BONE); });
    // mapas estelares con hologramas rojo y azul
    for (const [x, col, k] of [[-18, new THREE.Color(2.0, 0.22, 0.16), 'ship'], [18, new THREE.Color(0.3, 0.8, 2.0), null]]) { r.cyl('hull', x, 0.5, -345, 2.6, 2.0, 1.0, 16, '#2a2220'); r.cyl('deco', x, 1.05, -345, 2.9, 2.9, 0.14, 20, '#3a2418'); r.tor('glow', x, 1.15, -345, 2.5, 0.06, col, { rx: PI / 2, a: 4, s: 36 }); CI.collC(x, -345, 3.1); holo(r, x, 3.4, -345, 1.9, col, k); CI.light(x, 4.2, -345, col, 2.4, 28); }
    look(-18, 2.4, -345, 7, 'Mirar el mapa estelar', 'Mapa estelar en rojo: las rutas del Clan, la fortaleza del Consejo marcada con una calavera y, en un rincón, una nota: «Aquí había un planeta. Ya no está».', 7200);
    board(r, -22, 9.5, -301.4, PI, 14, 8, (g, W, H) => { g.fillStyle = '#e8c090'; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.fillText('RUTAS DE SAQUEO', W / 2, 90); const rr2 = mulberry32(9); const pts = []; for (let i = 0; i < 14; i++) pts.push([100 + rr2() * 820, 160 + rr2() * 450]); g.strokeStyle = '#ff6a4a'; g.lineWidth = 5; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); pts.forEach(p => { g.fillStyle = '#ffe0a0'; g.beginPath(); g.arc(p[0], p[1], 12, 0, TAU); g.fill(); }); }, '#18120e');
    board(r, 22, 9.5, -301.4, PI, 14, 8, (g, W, H) => { g.fillStyle = '#9ac0f0'; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.fillText('PATRULLAS DEL CONSEJO', W / 2, 90); const rr2 = mulberry32(21); for (let i = 0; i < 12; i++) { const x = 100 + rr2() * 820, y = 160 + rr2() * 450; g.strokeStyle = '#5a8ad8'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 38, 0, TAU); g.stroke(); g.fillStyle = '#9ac0f0'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); } g.fillStyle = '#ffb090'; g.font = '44px sans-serif'; g.fillText('(todas llegan tarde)', W / 2, 660); }, '#0e1626');
    // banderines, cadenas, estandartes
    for (const z of [-318, -336, -354]) { const n = 20, x0 = -39, x1 = 39; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = x0 + (x1 - x0) * t, y = 16.6 - Math.sin(t * PI) * 1.4; if (i < n - 1) r.box('hull', x + (x1 - x0) / (n - 1) / 2, y - 0.02, z, (x1 - x0) / (n - 1) * 1.03, 0.05, 0.05, '#2a2018'); r.box('deco', x, y - 0.55, z, 0.8, 0.9, 0.03, ['#8a1c14', '#1a1614', '#b8602a', '#2b3556'][i % 4], { rz: 0.06 * ((i % 3) - 1), j: 0.2 }); } }
    for (const s of [-1, 1]) { CK.banner(r, s * 38.9, 10.5, -312, -s * PI / 2, 3.6, 9); CK.banner(r, s * 38.9, 10.5, -366, -s * PI / 2, 3.6, 9); }
    [[-24, -330], [24, -330], [-8, -356], [8, -356]].forEach(([x, z], i) => { chain(r, x, 12 + (i % 2), 17.7, z); P.lantern(r, x, 11.6 + (i % 2), z, { light: false }); });
    chandelier(r, 0, 12.5, -330, 3, 17.7, { n: 10, i: 2.8, d: 40 });
    CI.light(0, 3.5, -366, FIRE, 4.2, 26); CI.light(-22, 9, -366, ICE, 4.2, 50); CI.light(22, 9, -366, ICE, 4.2, 50); CI.light(0, 7, -318, EMBER, 3.4, 44); CI.light(-22, 9, -322, FIRE, 4.4, 46); CI.light(22, 9, -322, FIRE, 4.4, 46);
    P.brazier(r, -14, -312, 1, { i: 2.4, d: 24 }); P.brazier(r, 14, -312, 1, { i: 2.4, d: 24 }); P.rack(r, -38, -306, PI / 2, 3); P.rack(r, 38, -306, -PI / 2, 3);
    CK.npc(w, { type: 'capitan', x: 11, z: -322, yaw: PI, seed: 3800, name: 'Capitán de guardia Svetoslav', lines: ['El Jefe da las órdenes; yo las repito más fuerte.', 'Desde aquí vemos todo: las estrellas, el Consejo y quien se duerme de guardia.', 'No toques el timón. Ni lo mires con intención.'] });
    CK.npc(w, { type: 'guerrero', x: -7, z: -306, yaw: PI, seed: 3801 });
  };

  // recuento de piezas por sala (depuración)
  ['hangar', 'plaza', 'memorial', 'jefe', 'guerra', 'trofeos', 'puente'].forEach(id => { const f = B[id]; B[id] = function (R, w) { f(R, w); console.log('CLAN3 ' + id + ' piezas', R[id].B.n, 'luces', CI.state().lights.length, 'colisiones', CI.state().colliders.length); }; });
})();

