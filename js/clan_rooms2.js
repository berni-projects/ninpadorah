/* ============================================================
   NINPHADORAH — clan_rooms2.js
   FORTALEZA SERTITNIEV · ALA ESTE: ARENA DE LOS DUELOS, MERCADO NEGRO,
   JAULAS DE CAUTIVOS y CÁMARA DE CULTIVOS. Solo contenido y ambiente
   (sin mecánicas): las interacciones son subtítulos.
   ============================================================ */
'use strict';

(function () {
  const CK = G.clanInt, CI = CK.CI, PAL = CI.PAL, B = CK.builders, P = CK.props, glowC = CI.glowC;
  const WOOD = '#5a3a22', WOOD2 = '#3e2818', IRON = '#2e2a28', IRON2 = '#4a4440', RUST = '#a8461e', LEATH = '#6a4a30', BONE = '#e8dcc0', CBLUE = '#2b3556', CGOLD = '#d8b43a';
  const rr = (rng, a, b) => a + (b - a) * rng();
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const say = (t, ms) => UI.subtitle(t, ms || 5200);
  const pickr = (rng, a) => a[(rng() * a.length) | 0];

  // ---------- utilería común de este archivo ----------
  function chain(r, x, y0, y1, z) {   // cadena colgante (y0 abajo, y1 arriba)
    r.cyl('hull', x, (y0 + y1) / 2, z, 0.035, 0.035, y1 - y0, 4, IRON);
    for (let y = y0 + 0.4, i = 0; y < y1 - 0.2; y += 0.7, i++) r.tor('hull', x, y, z, 0.1, 0.03, IRON2, { ry: i % 2 ? Math.PI / 2 : 0, a: 4, s: 8 });
  }
  function pelt(r, x, y, z, yaw, w, h, col) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    r.box('deco', x, y, z, w, h, 0.08, col, { ry: yaw, j: 0.18 }); r.box('deco', x, y - h / 2 - 0.25, z, w * 0.55, 0.55, 0.07, col, { ry: yaw, j: 0.18 });
    for (const q of [-1, 1]) r.cone('deco', x + c * q * w * 0.5, y - h * 0.25, z - s * q * w * 0.5, 0.14, 0.7, 4, col, { rx: Math.PI, j: 0.2 });
    r.box('deco', x, y + h / 2 + 0.05, z, w + 0.3, 0.08, 0.1, WOOD, { ry: yaw });
  }
  function shield(r, x, y, z, ax, rad, col, col2) {   // ax 'z' = mira hacia ±z, 'x' = hacia ±x
    const o = ax === 'z' ? { rx: Math.PI / 2 } : { rz: Math.PI / 2 }, o2 = ax === 'z' ? { a: 4, s: 18 } : { ry: Math.PI / 2, a: 4, s: 18 };
    const d = ax === 'z' ? [0, 0, 0.08] : [0.08, 0, 0];
    r.cyl('deco', x, y, z, rad, rad, 0.12, 14, col, o); r.tor('hull', x + d[0], y, z + d[2], rad, 0.05, IRON2, o2); r.cyl('hull', x + d[0], y, z + d[2], rad * 0.25, rad * 0.25, 0.14, 8, col2 || IRON2, o);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; r.box('hull', x + d[0] + (ax === 'z' ? Math.cos(a) * rad * 0.6 : 0), y + Math.sin(a) * rad * 0.6, z + d[2] + (ax === 'x' ? Math.cos(a) * rad * 0.6 : 0), 0.08, 0.08, 0.08, IRON2); }
  }
  function horns(r, x, y, z, s, yaw) { for (const q of [-1, 1]) { const c = Math.cos(yaw || 0), sn = Math.sin(yaw || 0); r.cone('deco', x + c * q * 0.45 * s, y, z - sn * q * 0.45 * s, 0.13 * s, 1.1 * s, 5, BONE, { rz: -q * 0.9, ry: yaw || 0 }); r.cone('deco', x + c * q * 0.95 * s, y + 0.45 * s, z - sn * q * 0.95 * s, 0.08 * s, 0.6 * s, 5, BONE, { rz: -q * 0.2, ry: yaw || 0 }); } }
  function axe(r, x, y, z, yaw, tilt, s) {
    s = s || 1; r.box('deco', x, y, z, 0.07 * s, 1.5 * s, 0.07 * s, WOOD, { ry: yaw, rz: tilt || 0 }); const c = Math.cos(tilt || 0), sn = Math.sin(tilt || 0);
    r.box('hull', x - sn * 0.62 * s, y + c * 0.62 * s, z, 0.1 * s, 0.38 * s, 0.34 * s, '#8a8078', { ry: yaw, rz: tilt || 0 });
  }
  function sword(r, x, y, z, yaw, tilt, s) { s = s || 1; r.box('hull', x, y, z, 0.09 * s, 1.5 * s, 0.03 * s, '#9a928a', { ry: yaw, rz: tilt || 0 }); r.box('hull', x, y - 0.7 * s * Math.cos(tilt || 0), z, 0.38 * s, 0.07 * s, 0.07 * s, IRON2, { ry: yaw, rz: tilt || 0 }); }
  function fireBowl(r, x, y, z, s) {
    s = s || 1; r.cyl('hull', x, y + 0.45 * s, z, 0.08 * s, 0.12 * s, 0.9 * s, 6, IRON); r.cyl('hull', x, y + 1.0 * s, z, 0.5 * s, 0.32 * s, 0.3 * s, 10, IRON2); r.cyl('glow', x, y + 1.17 * s, z, 0.44 * s, 0.44 * s, 0.05, 10, CK.FIRE);
    for (let i = 0; i < 3; i++) r.cone('glow', x + (i - 1) * 0.14 * s, y + 1.4 * s, z + ((i * 7) % 3 - 1) * 0.09 * s, 0.11 * s, (0.45 + i * 0.1) * s, 5, CK.FIRE);
  }
  function bones(r, x, z, rng, n) {
    for (let i = 0; i < n; i++) { const a = rng() * 6.28, bx = x + (rng() - 0.5) * 1.6, bz = z + (rng() - 0.5) * 1.6; r.box('deco', bx, 0.05, bz, 0.5 + rng() * 0.3, 0.07, 0.07, BONE, { ry: a }); if (i % 3 === 0) r.sph('deco', bx, 0.1, bz, 0.07, BONE); }
    if (rng() < 0.6) P.skull(r, x + (rng() - 0.5), 0.17, z + (rng() - 0.5), 0.9);
  }
  function stain(r, x, z, rad, col) { r.sph('deco', x, 0.02, z, rad, col || '#4a1a12', { sy: 0.03, w: 8, h: 4, j: 0.2 }); }
  // criatura animada (mesh suelto compartido)
  const _gS = new THREE.SphereGeometry(1, 8, 6), _gC = new THREE.ConeGeometry(1, 1, 5), _m = {};
  const mm = c => _m[c] || (_m[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
  const _eye = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.2, 0.3), toneMapped: false });
  function critter(r, x, y, z, s, col, o) {
    o = o || {}; const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.yaw || 0;
    const body = new THREE.Mesh(_gS, mm(col)); body.scale.set(0.5 * s, 0.4 * s, 0.62 * s); body.position.y = 0.42 * s; g.add(body);
    const head = new THREE.Mesh(_gS, mm(col)); head.scale.setScalar(0.27 * s); head.position.set(0, 0.7 * s, 0.5 * s); g.add(head);
    if (o.beak) { const b = new THREE.Mesh(_gC, mm('#d89a3a')); b.scale.set(0.1 * s, 0.26 * s, 0.1 * s); b.rotation.x = Math.PI / 2; b.position.set(0, 0.68 * s, 0.82 * s); g.add(b); const cm = new THREE.Mesh(_gS, mm('#b02a1a')); cm.scale.set(0.05 * s, 0.1 * s, 0.14 * s); cm.position.set(0, 0.97 * s, 0.5 * s); g.add(cm); }
    else for (const q of [-1, 1]) { const e = new THREE.Mesh(_gC, mm(o.c2 || col)); e.scale.set(0.09 * s, 0.34 * s, 0.09 * s); e.position.set(q * 0.15 * s, 0.98 * s, 0.46 * s); e.rotation.z = -q * 0.3; g.add(e); }
    for (const q of [-1, 1]) { const e = new THREE.Mesh(_gS, _eye); e.scale.setScalar(0.04 * s); e.position.set(q * 0.1 * s, 0.76 * s, 0.74 * s); g.add(e); }
    for (const q of [-1, 1]) { const l = new THREE.Mesh(_gC, mm('#3a2a1e')); l.scale.set(0.05 * s, 0.3 * s, 0.05 * s); l.position.set(q * 0.2 * s, 0.15 * s, 0.05 * s); l.rotation.x = Math.PI; g.add(l); }
    r.extra.add(g); const ph = (x * 7.3 + z * 3.1) % 6.28, sp = o.sp || 2.2, hop = o.hop != null ? o.hop : 0.06;
    CI.anim((dt, t) => { g.position.y = y + Math.max(0, Math.sin(t * sp + ph)) * hop; head.position.y = 0.7 * s + Math.sin(t * sp * 0.5 + ph) * 0.05 * s; if (o.turn) g.rotation.y = (o.yaw || 0) + Math.sin(t * 0.4 + ph) * o.turn; });
    return g;
  }
  // rótulo de pared: side 'N' (muro norte, mira a +z) 'S' 'W' 'E'; pos = coordenada a lo largo del muro
  function wallSign(r, text, side, pos, y, w, h, col, font) {
    const f = font || 'bold 60px Cinzel,serif';
    if (side === 'N') return CK.sign(r, text, pos, y, r.z0 + 0.8 - 0.85 + 0.15, 0, w, h, col, f);
    if (side === 'S') return CK.sign(r, text, pos, y, r.z1 - 0.8 + 0.85 - 0.15, Math.PI, w, h, col, f);
    if (side === 'W') return CK.sign(r, text, r.x0 + 0.8 - 0.85 + 0.15, y, pos, Math.PI / 2, w, h, col, f);
    return CK.sign(r, text, r.x1 - 0.8 + 0.85 - 0.15, y, pos, -Math.PI / 2, w, h, col, f);
  }
  function beams(r, x0, x1, z0, z1, y, stepX, stepZ) {   // vigas del techo
    for (let x = x0; x <= x1 + 0.01; x += stepX) r.box('deco', x, y, (z0 + z1) / 2, 0.7, 0.9, z1 - z0, WOOD2, { j: 0.05 });
    for (let z = z0 + stepZ / 2; z <= z1; z += stepZ) r.box('deco', (x0 + x1) / 2, y - 0.15, z, x1 - x0, 0.6, 0.55, IRON, { j: 0.04 });
  }
  function rug(r, x, z, w, d, yaw, rng) { r.box('deco', x, 0.05, z, w, 0.04, d, pickr(rng, ['#3a2a22', '#4a2a1e', '#2e2a26', '#4a3a2a']), { ry: yaw, j: 0.2 }); r.box('deco', x, 0.07, z, w * 0.6, 0.03, d * 0.6, pickr(rng, ['#5a3a28', '#3a3a30', '#5a2a1a']), { ry: yaw, j: 0.2 }); }

  // ======================================================================
  //  ARENA DE LOS DUELOS
  // ======================================================================
  B.arena = function (R, w) {
    const r = R.arena, rng = mulberry32(5101), cx = 90, cz = -38, PR = 15, TA = Math.PI * 2, H = r.h;
    // ---------- suelo de tierra y foso de arena ----------
    r.box('deco', r.cx, 0.03, r.cz, r.w - 1.6, 0.06, r.d - 1.6, '#4a3a2c', { j: 0.06 });
    for (let i = 0; i < 22; i++) rug(r, 52 + rng() * 76, -74 + rng() * 72, 1.5 + rng() * 2, 1 + rng() * 1.5, rng() * 3, rng);
    r.cyl('deco', cx, 0.05, cz, PR + 0.5, PR + 0.5, 0.1, 56, '#5a4430', { j: 0.04 }); r.cyl('deco', cx, 0.09, cz, PR - 0.3, PR - 0.3, 0.06, 56, '#6a5038', { j: 0.07 });
    for (let i = 0; i < 9; i++) r.cyl('deco', cx + (rng() - 0.5) * 18, 0.125, cz + (rng() - 0.5) * 18, 1.6 + rng() * 2.6, 1.6 + rng() * 2.6, 0.03, 18, i % 2 ? '#5a4430' : '#7a5e40', { j: 0.1 });
    r.tor('deco', cx, 0.14, cz, 9, 0.1, '#5a3a22', { rx: Math.PI / 2, a: 4, s: 56 }); r.tor('deco', cx, 0.14, cz, 4.2, 0.08, '#6a1a12', { rx: Math.PI / 2, a: 4, s: 40 });
    r.tor('hull', cx, 0.2, cz, PR + 0.1, 0.18, IRON2, { rx: Math.PI / 2, a: 5, s: 64 });
    for (let i = 0; i < 9; i++) stain(r, cx + (rng() - 0.5) * 20, cz + (rng() - 0.5) * 20, 0.5 + rng() * 1.2, i % 3 ? '#4a1a12' : '#2a1a14');
    for (let i = 0; i < 16; i++) { const a = i / 16 * TA + 0.1; const bx = cx + Math.cos(a) * (PR - 0.9), bz = cz + Math.sin(a) * (PR - 0.9); r.box('deco', bx, 0.16, bz, 0.9, 0.1, 0.12, BONE, { ry: -a }); r.sph('deco', bx + Math.cos(a) * 0.05, 0.16, bz, 0.09, BONE); if (i % 4 === 0) P.skull(r, bx, 0.3, bz, 1.1); }
    // estaca central con cadena y hacha
    r.cyl('deco', cx, 1.4, cz, 0.2, 0.26, 2.8, 8, WOOD); r.cyl('hull', cx, 2.7, cz, 0.3, 0.26, 0.2, 8, IRON2); chain(r, cx + 0.3, 0.2, 2.4, cz); r.tor('hull', cx + 0.3, 0.12, cz, 0.22, 0.04, IRON2, { rx: Math.PI / 2, a: 4, s: 10 });
    axe(r, cx + 0.3, 1.6, cz + 0.22, 0.4, 0.2, 1.1); CI.collC(cx, cz, 0.35);
    // armas y escudos tirados en el foso
    for (let i = 0; i < 7; i++) { const a = rng() * TA, d = 4 + rng() * 9, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (i % 3 === 0) r.cyl('deco', x, 0.14, z, 0.55, 0.55, 0.08, 12, i % 2 ? '#6a3a22' : '#3a2a30', { j: 0.1 }); else if (i % 3 === 1) sword(r, x, 0.1, z, rng() * 6, 1.5, 1); else axe(r, x, 0.1, z, rng() * 6, 1.5, 1); }
    // ---------- valla del foso (con dos portones) ----------
    const NF = 44, FR = 16.2;
    for (let i = 0; i < NF; i++) {
      const a = i / NF * TA; if (Math.abs(Math.sin(a)) < 0.17 && Math.cos(a) !== 0) continue;
      const px = cx + Math.cos(a) * FR, pz = cz + Math.sin(a) * FR, ry = -(a + Math.PI / 2), len = TA * FR / NF + 0.1;
      r.box('deco', px, 0.7, pz, len, 1.3, 0.32, i % 2 ? WOOD : '#4a3020', { ry, j: 0.1 }); r.box('hull', px, 1.1, pz, len + 0.02, 0.1, 0.36, IRON2, { ry }); r.box('hull', px, 0.3, pz, len + 0.02, 0.1, 0.36, IRON2, { ry });
      r.cyl('deco', px, 0.95, pz, 0.14, 0.16, 1.9, 6, WOOD2); r.cone('hull', px, 2.15, pz, 0.12, 0.6, 5, '#8a8078');
      if (i % 4 === 0) P.skull(r, px, 2.55, pz, 0.8);
      CI.collC(px, pz, 1.4);
    }
    // portones de reja (rastrillo levantado)
    for (const gs of [-1, 1]) {
      const gx = cx + gs * 16.4, face = gs < 0 ? Math.PI / 2 : -Math.PI / 2;
      for (const q of [-1, 1]) { r.cyl('deco', gx, 2.5, cz + q * 3.5, 0.34, 0.4, 5, 8, WOOD); r.cyl('hull', gx, 5.1, cz + q * 3.5, 0.42, 0.42, 0.2, 8, IRON2); P.skull(r, gx - gs * 0.1, 3.8, cz + q * 3.5 - q * 0.0, 1.4); r.cone('hull', gx, 5.6, cz + q * 3.5, 0.2, 0.9, 5, '#8a8078'); }
      r.box('deco', gx, 4.6, cz, 0.55, 0.6, 7.6, WOOD2, { j: 0.04 }); r.box('hull', gx, 4.2, cz, 0.6, 0.12, 7.6, IRON2);
      for (let i = 0; i < 9; i++) { const z = cz - 3.2 + i * 0.8; r.cyl('hull', gx, 3.5, z, 0.05, 0.05, 1.3, 5, IRON); r.cone('hull', gx, 2.75, z, 0.07, 0.3, 4, '#8a8078', { rx: Math.PI }); }
      r.box('hull', gx, 3.2, cz, 0.12, 0.1, 7, IRON2); r.sph('glow', gx, 4.0, cz, 0.18, CK.EMBER); horns(r, gx, 5.2, cz, 1.5, face); chain(r, gx, 3.0, 4.3, cz - 3.2); chain(r, gx, 3.0, 4.3, cz + 3.2);
      const ys = -face; CK.sign(r, gs < 0 ? 'PUERTA DEL RETADOR' : 'PUERTA DEL CAMPEÓN', gx + gs * 0.3 - Math.sin(ys) * 0.85, 5.9, cz, ys, 6, 0.8, '#ffb060', 'bold 56px Cinzel,serif');
      for (const q of [-1, 1]) CI.light(gx - gs * 1.5, 3.2, cz + q * 4, CK.EMBER, 1.6, 15);
      fireBowl(r, gx + gs * 2.0, 0, cz + 5.2, 0.9); fireBowl(r, gx + gs * 2.0, 0, cz - 5.2, 0.9); CI.collC(gx + gs * 2.0, cz + 5.2, 0.6); CI.collC(gx + gs * 2.0, cz - 5.2, 0.6);
    }
    // ---------- gradas norte y sur ----------
    const STAND0 = -57, TD = 3.4, NT = 5, SX0 = 58, SX1 = 122, PX0 = 83, PX1 = 97, seatList = [];
    const tierCols = ['#4a3220', '#523824', '#4a3220', '#46301e', '#523824'];
    for (const side of [1, -1]) {   // 1 = norte (mira al sur), -1 = sur
      const Z = z => side > 0 ? z : -76 - z, yaw = side > 0 ? 0 : Math.PI;
      for (let k = 0; k < NT; k++) {
        const h = 0.8 * (k + 1), za = STAND0 - TD * (k + 1), zb = STAND0 - TD * k, zc = Z((za + zb) / 2), spans = k < 3 && side > 0 ? [[SX0, PX0], [PX1, SX1]] : [[SX0, SX1]];
        for (const [xa, xb] of spans) {
          r.box('deco', (xa + xb) / 2, h / 2, zc, xb - xa, h, TD, tierCols[k], { j: 0.05 }); r.box('hull', (xa + xb) / 2, h - 0.04, Z(zb) - side * 0.05, xb - xa, 0.1, 0.14, IRON2);
          r.box('deco', (xa + xb) / 2, h + 0.33, zc + side * 0.2, xb - xa - 0.5, 0.08, 0.7, WOOD, { j: 0.12 });   // tabla del banco
          for (let x = xa + 2; x < xb - 1; x += 6) r.box('deco', x, h + 0.16, zc + side * 0.2, 0.12, 0.34, 0.5, WOOD2);
          // público
          for (let x = xa + 1.2; x < xb - 0.8; x += 1.65) {
            const near = 1 - Math.abs(x - cx) / 36, prob = 0.07 + 0.09 * near + k * 0.005; if (rng() > prob) continue;
            const t = rng(), type = t < 0.42 ? 'guerrero' : t < 0.8 ? 'civil' : 'exilio';
            seatList.push([x + (rng() - 0.5) * 0.3, h, zc - side * 0.15, yaw + (rng() - 0.5) * 0.3, type]);
          }
        }
      }
      // colisiones de las gradas
      const zlo = Math.min(Z(-74), Z(STAND0)), zhi = Math.max(Z(-74), Z(STAND0));
      if (side > 0) { CI.coll(SX0, zlo, PX0, zhi); CI.coll(PX1, zlo, SX1, zhi); CI.coll(PX0, -74, PX1, -67.2); } else CI.coll(SX0, zlo, SX1, zhi);
      // barandilla frontal baja con pinchos
      for (let x = SX0; x <= SX1; x += 2.9) { r.cyl('deco', x, 0.55, Z(STAND0) + side * 0.35, 0.09, 0.11, 1.1, 5, WOOD2); r.cone('hull', x, 1.3, Z(STAND0) + side * 0.35, 0.07, 0.4, 4, '#8a8078'); }
      r.box('deco', (SX0 + SX1) / 2, 0.95, Z(STAND0) + side * 0.35, SX1 - SX0, 0.1, 0.12, WOOD); r.box('deco', (SX0 + SX1) / 2, 0.55, Z(STAND0) + side * 0.35, SX1 - SX0, 0.08, 0.1, WOOD);
    }
    for (const s of seatList) CK.seat(r, rng, s[0], s[1], s[2], s[3], { type: s[4], seatY: 0.42, scale: 0.88, arm: -0.6 + rng() * 0.6 });
    // ---------- palco del Jefe ----------
    const py = 2.8;
    r.box('deco', 90, py - 0.12, -62.2, 14, 0.25, 10, WOOD2, { j: 0.04 }); r.box('deco', 90, py / 2, -57.45, 14, py, 0.5, '#3e2818', { j: 0.05 });
    for (const sx of [83.25, 96.75]) r.box('deco', sx, py / 2, -62.2, 0.5, py, 10, '#3e2818', { j: 0.05 });
    for (let x = 84; x < 97; x += 2) r.box('hull', x, py / 2, -57.15, 0.18, py, 0.1, IRON2);
    r.box('hull', 90, py - 0.1, -57.15, 14, 0.18, 0.14, IRON2); r.box('hull', 90, 0.4, -57.15, 14, 0.14, 0.14, IRON2);
    for (let x = 83.5; x <= 96.6; x += 1.6) { r.cyl('deco', x, py + 0.55, -57.4, 0.07, 0.08, 1.1, 5, WOOD); }
    r.box('deco', 90, py + 1.1, -57.4, 13.4, 0.1, 0.14, WOOD);
    for (const x of [83.6, 96.4]) { r.cyl('deco', x, py + 3.2, -57.8, 0.3, 0.35, 6.4, 8, WOOD); P.skull(r, x, py + 2.0, -57.4, 1.5); horns(r, x, py + 6.5, -57.8, 1.4, 0); r.cone('deco', x, py + 7.0, -57.8, 0.26, 0.9, 5, BONE); fireBowl(r, x, py, -59.3, 1.0); }
    r.box('deco', 90, py + 6.3, -57.8, 13.2, 0.4, 0.4, WOOD2); for (let i = 0; i < 7; i++) pelt(r, 84.5 + i * 2, py + 5.2, -57.9, 0, 1.5, 1.8, i % 2 ? '#6a5a48' : '#3a2a22');
    P.fur(r, 90, py + 0.04, -61, 7, 5, 0.1); P.fur(r, 90, py + 0.05, -63.6, 4, 3, 0.4);
    // trono tallado (vacío)
    r.box('deco', 90, py + 0.3, -64.2, 4.2, 0.6, 3, '#3a2a22'); r.box('deco', 90, py + 0.8, -64.4, 2.2, 0.7, 2.2, WOOD2, { j: 0.05 }); r.box('deco', 90, py + 1.35, -64.4, 2.0, 0.2, 2.0, '#7a1a14');
    r.box('deco', 90, py + 3.0, -65.4, 2.4, 3.8, 0.45, WOOD2, { j: 0.05 }); r.box('deco', 90, py + 3.0, -65.15, 1.8, 3.0, 0.1, '#5a1a14');
    for (const q of [-1, 1]) { r.box('deco', 90 + q * 1.25, py + 1.8, -64.4, 0.3, 0.3, 2.2, WOOD2); r.sph('deco', 90 + q * 1.25, py + 2.0, -63.3, 0.28, BONE); r.cone('deco', 90 + q * 1.3, py + 4.2, -65.4, 0.32, 1.8, 5, BONE, { rz: -q * 0.5 }); r.cone('deco', 90 + q * 2.0, py + 5.0, -65.4, 0.2, 1.4, 5, BONE, { rz: -q * 0.9 }); P.skull(r, 90 + q * 0.7, py + 4.2, -65.1, 1.4); }
    r.cone('deco', 90, py + 5.4, -65.4, 0.35, 1.5, 5, BONE); r.box('glow', 90, py + 1.45, -63.5, 1.7, 0.04, 0.04, CK.EMBER); P.fur(r, 90, py + 1.5, -64.3, 2.2, 2.0, 0.3);
    r.box('deco', 85.4, py + 0.5, -62.4, 1.4, 1.0, 1.4, WOOD); r.cyl('hull', 85.4, py + 1.15, -62.4, 0.15, 0.15, 0.3, 8, CGOLD); r.cyl('hull', 85.0, py + 1.1, -62.0, 0.12, 0.1, 0.2, 8, '#8a8078');
    CK.banner(r, 86.0, py + 4.2, -66.9, 0, 2.4, 5); CK.banner(r, 94.0, py + 4.2, -66.9, 0, 2.4, 5);
    CK.sign(r, 'PALCO DEL JEFE', 90, py + 7.4, -58.5 - 0.0, 0, 8, 0.9, '#ffb060', 'bold 60px Cinzel,serif');
    CI.coll(PX0, -67.2, PX1, -57.2); CI.light(90, py + 5, -61, CK.FIRE, 3.4, 26);
    CI.interact({ pos: V3(90, 3.5, -60), r: 10, label: () => 'Mirar el asiento del Jefe', act: () => say('Un trono de roble tallado con cuernos de uro y la cabeza de un oso. Está vacío: el Jefe solo baja a la arena cuando hay sangre que merece la pena.') });
    // ---------- braseros, armeros, estandartes ----------
    for (const [x, z] of [[54.5, -69], [54.5, -7], [125.5, -69], [125.5, -7]]) P.brazier(r, x, z, 1.5, { i: 7, d: 40 });
    for (const [x, z] of [[54.5, -56], [54.5, -20], [125.5, -56], [125.5, -20]]) P.brazier(r, x, z, 1.0, { light: false });
    P.rack(r, 53.0, -50.5, Math.PI / 2, 4); P.rack(r, 53.0, -25.5, Math.PI / 2, 4); P.rack(r, 127, -50.5, Math.PI / 2, 4); P.rack(r, 127, -25.5, Math.PI / 2, 4);
    for (const [x, z] of [[56, -62], [124, -62], [56, -14], [124, -14]]) { P.barrel(r, x, z, 1.0); P.barrel(r, x + 1.1, z + 0.5, 0.9); }
    for (const x of [64, 76, 104, 116]) { CK.banner(r, x, 15, -74.9, 0, 4, 9); CK.banner(r, x, 15, -1.2, Math.PI, 4, 9); }
    CK.banner(r, 90, 15.5, -74.9, 0, 6, 12); CK.emblem(r, 90, 21.5, -74.9, 0, 6); CK.emblem(r, 90, 21.5, -1.1, Math.PI, 6);
    for (const z of [-66, -9, -22, -54]) { CK.banner(r, 51.3, 15, z, Math.PI / 2, 3.4, 8); CK.banner(r, 128.7, 15, z - 0.0, -Math.PI / 2, 3.4, 8); }
    for (let i = 0; i < 8; i++) { const z = -70 + i * 9.4; shield(r, 51.15, 12 + (i % 2) * 1.8, z, 'x', 0.8, i % 3 ? '#6a3a22' : '#7a1a14'); shield(r, 128.85, 12 + (i % 2) * 1.8, z + 2, 'x', 0.8, i % 3 ? '#3a2a30' : '#6a3a22'); }
    for (let x = 60; x <= 120; x += 7.5) { shield(r, x, 11.5 + (rng() < 0.5 ? 1.2 : 0), -74.95, 'z', 0.7, rng() < 0.5 ? '#6a3a22' : '#7a1a14'); axe(r, x + 3.7, 11.8, -74.9, 0, 0.9, 1.2); axe(r, x + 3.7, 11.8, -74.9, 0, -0.9, 1.2); shield(r, x, 11.5, -1.05, 'z', 0.7, rng() < 0.5 ? '#3a2a30' : '#6a3a22'); }
    wallSign(r, 'ARENA DE LOS DUELOS', 'W', -61, 16.5, 14, 1.7, '#ffb060'); wallSign(r, 'AQUÍ SE DECIDE CON EL HIERRO', 'E', -61, 16.5, 16, 1.4, '#ffb060');
    wallSign(r, 'LA SANGRE PAGA LAS DEUDAS', 'S', 66, 21.5, 14, 1.4, '#e8742a'); wallSign(r, 'SIN CUERNO NO HAY DUELO', 'S', 114, 21.5, 14, 1.4, '#e8742a');
    // ---------- techo: vigas, cadenas, ruedas de hierro con antorchas, trofeos ----------
    beams(r, 54, 126, -75, -1, H - 1.2, 12, 18);
    function wheel(x, z, y, rad) {
      r.tor('hull', x, y, z, rad, 0.16, IRON2, { rx: Math.PI / 2, a: 5, s: 36 }); r.tor('hull', x, y, z, rad * 0.35, 0.12, IRON, { rx: Math.PI / 2, a: 5, s: 24 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TA; r.box('hull', x + Math.cos(a) * rad * 0.68, y, z + Math.sin(a) * rad * 0.68, rad * 0.65, 0.14, 0.14, IRON, { ry: -a }); r.cone('glow', x + Math.cos(a) * rad, y + 0.7, z + Math.sin(a) * rad, 0.16, 0.7, 5, CK.FIRE); r.cyl('hull', x + Math.cos(a) * rad, y + 0.15, z + Math.sin(a) * rad, 0.1, 0.07, 0.3, 6, IRON2); if (i % 2 === 0) { const hx = x + Math.cos(a) * rad, hz = z + Math.sin(a) * rad; r.cone('deco', hx, y - 0.45, hz, 0.1, 0.6, 5, BONE, { rx: Math.PI }); } }
      for (const q of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) chain(r, x + q[0] * rad * 0.7, y, H - 1.5, z + q[1] * rad * 0.7);
      CI.light(x, y - 1.5, z, CK.FIRE, 8, 62);
    }
    wheel(68, cz, 19.5, 3.2); wheel(112, cz, 19.5, 3.2);
    for (const x of [60, 90, 120]) for (const z of [-64, -38, -12]) CI.light(x, 13, z, glowC(3.0, 1.5, 0.7), 3.6, 46);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TA + 0.2, d = 17 + (i % 2) * 3.5, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, y = 14 + (i % 4) * 2.4; chain(r, x, y + 0.5, H - 1.5, z);
      const t = i % 4; if (t === 0) pelt(r, x, y, z, a, 1.7, 2.4, i % 8 === 0 ? '#6a5a48' : '#4a3a2e'); else if (t === 1) { shield(r, x, y, z, 'z', 0.9, '#7a1a14'); shield(r, x, y, z + 0.14, 'z', 0.9, '#6a3a22'); } else if (t === 2) { P.skull(r, x, y, z, 2.2); horns(r, x, y + 0.4, z, 1.2, 0); } else { axe(r, x, y, z, a, 0.8, 1.3); axe(r, x, y, z, a, -0.8, 1.3); r.sph('deco', x, y + 0.1, z, 0.22, BONE); }
    }
    // tablero de duelos y apuestas colgado sobre el foso
    const bz = cz, by = 14.5;
    r.box('hull', cx, by, bz, 12.6, 5, 0.7, IRON, { j: 0.03 }); r.box('hull', cx, by + 2.6, bz, 13, 0.3, 0.9, IRON2); r.box('hull', cx, by - 2.6, bz, 13, 0.3, 0.9, IRON2);
    for (const sd of [-1, 1]) { r.box('glow', cx, by + 2.45, bz + sd * 0.38, 12, 0.08, 0.04, CK.EMBER); r.box('glow', cx, by - 2.45, bz + sd * 0.38, 12, 0.08, 0.04, CK.EMBER); for (let i = 0; i < 5; i++) { r.box('glow', cx - 3 + i * 0.1, by + 1.0 - i * 0.55 - 0.35, bz + sd * 0.38, 6 + ((i * 37) % 5), 0.16, 0.04, i % 2 ? CK.EMBER : glowC(2.4, 0.5, 0.3)); } }
    for (const x of [cx - 5.4, cx + 5.4]) chain(r, x, by + 2.7, H - 1.5, bz);
    for (const sd of [1, -1]) {
      const sy = sd > 0 ? 0 : Math.PI, zf = bz + sd * 0.42, zg = zf - sd * 0.85 + sd * 0.0;
      CK.sign(r, 'TABLERO DE DUELOS', cx, by + 1.6, zg, sy, 9, 1.0, '#ff8a5a', 'bold 56px Cinzel,serif'); CK.sign(r, 'OSO 12 · LOBA 9 · CUERVO 7 · VISITANTE 0', cx, by + 0.2, zg, sy, 11, 0.8, '#ffd08a', 'bold 44px Cinzel,serif');
      CK.sign(r, 'APUESTAS 3 A 1 · CIERRAN AL TERCER CUERNO', cx, by - 1.2, zg, sy, 11, 0.8, '#ff6a4a', 'bold 40px Cinzel,serif'); CK.sign(r, 'PROHIBIDO ROMPER LOS HUESOS DEL TABLERO', cx, by - 2.0, zg, sy, 11, 0.5, '#c8a888', 'bold 34px Cinzel,serif');
    }
    CI.light(cx, by - 3.5, bz, glowC(3, 0.5, 0.4), 4.2, 34);
    CI.interact({ pos: V3(cx, 2, cz + 6), r: 22, label: () => 'Mirar el tablero de duelos', act: () => say('TABLERO: «Mirko el Oso, 12 duelos ganados. Yelena la Loba, 9. Ojo de Hierro, 7 y una oreja menos. Visitante del Consejo: 0 combates, apuestas 3 a 1 en contra». Alguien ha clavado un cuchillo en la columna de «Visitante».', 7000) });
    // ---------- gente ----------
    const mk = (o) => CK.npc(w, o);
    mk({ type: 'guerrero', x: 84, z: -41, yaw: 1, state: 'wander', area: [79, -45, 99, -31], seed: 5201, speed: 1.0, name: 'Guerrero Bogdan el Oso' });
    mk({ type: 'guerrero', x: 96, z: -35, yaw: 4, state: 'wander', area: [79, -45, 99, -31], seed: 5202, speed: 1.0, name: 'Guerrera Yelenya la Loba' });
    mk({ type: 'capitan', x: 90, z: -46.5, yaw: 0, seed: 5203, name: 'Árbitro Kasimir', lines: ['¡Se pelea hasta que uno de los dos pida el cuerno… o deje de respirar!', 'Nada de mordiscos. Bueno… los mordiscos se pagan aparte.', 'El foso es sagrado: lo que ocurre en la arena se queda en la arena. Y en la tierra, debajo.'] });
    mk({ type: 'guerrero', x: 70, z: -43, yaw: Math.PI / 2, seed: 5204, lines: ['El portón del retador. Si entras, sales de pie o no sales.', 'Aquí también se pelea por honra, no solo por apuestas.'] });
    mk({ type: 'guerrero', x: 110, z: -33, yaw: -Math.PI / 2, seed: 5205, lines: ['La puerta del campeón. Hoy la ocupa Mirko, y no la suelta.'] });
    mk({ type: 'civil', x: 60, z: -34, yaw: 1, state: 'wander', area: [52, -52, 68, -24], seed: 5206, speed: 0.9, lines: ['Apuesto a la Loba. Siempre apuesto a la Loba.', '¿Un trago? No, no vendo nada: espero a mi cuñado, que debe cuatro cerdos.'] });
    mk({ type: 'exilio', x: 120, z: -40, yaw: 4, state: 'wander', area: [112, -52, 128, -24], seed: 5207, speed: 0.9, name: 'Apostador Zrik', lines: ['Hago apuestas en seis idiomas. En ninguno se te devuelve el dinero.', 'En el Consejo esto sería ilegal. Por eso me gusta tanto.'] });
    mk({ type: 'civil', x: 64, z: -48, yaw: 2, state: 'wander', area: [52, -56, 70, -50], seed: 5208, speed: 0.8 });
  };

  // ======================================================================
  //  MERCADO NEGRO
  // ======================================================================
  B.mercado = function (R, w) {
    const r = R.mercado, rng = mulberry32(6203), H = r.h, TA = Math.PI * 2;
    const items = [];
    // suelo: tierra apisonada, tablones y alfombras
    r.box('deco', r.cx, 0.02, r.cz, r.w - 1.6, 0.04, r.d - 1.6, '#5a4a38', { j: 0.07 });
    for (let i = 0; i < 14; i++) { const x = r.x0 + 4 + rng() * (r.w - 8), z = r.z0 + 5 + rng() * (r.d - 10); rug(r, x, z, 2 + rng() * 2, 1.5 + rng() * 2, rng() * 3, rng); }
    for (let i = 0; i < 10; i++) stain(r, r.x0 + 4 + rng() * (r.w - 8), r.z0 + 12 + rng() * (r.d - 24), 0.4 + rng() * 0.7, i % 2 ? '#3a2a20' : '#2e2420');
    // ---------- puestos ----------
    function stall(x, zb, dir, wd, kind, col, label, o) {
      o = o || {}; const ex = wd / 2, zc = zb + dir * 4.7, zp = zb + dir * 1.0, zq = zb + dir * 5.7, F = dir, ry0 = dir > 0 ? 0 : Math.PI;
      for (const sx of [-1, 1]) { r.cyl('deco', x + sx * ex, 2.4, zp, 0.12, 0.14, 4.8, 6, WOOD2); r.cyl('deco', x + sx * ex, 2.95, zq, 0.12, 0.14, 5.9, 6, WOOD2); r.cone('hull', x + sx * ex, 6.0, zq, 0.1, 0.35, 4, IRON2); }
      r.box('deco', x, 4.4, (zp + zq) / 2, wd + 0.8, 0.1, 5.0, col, { rx: dir * 0.19, j: 0.12 }); r.box('deco', x, 4.5, (zp + zq) / 2, wd * 0.5, 0.06, 4.2, '#6a5a48', { rx: dir * 0.19, j: 0.2 });
      const np = Math.floor(wd / 0.8); for (let i = 0; i < np; i++) r.cone('deco', x - ex + 0.2 + i * (wd / np) + 0.1, 3.55, zq + dir * 0.05, 0.22, 0.55, 3, i % 2 ? col : '#2a2220', { rx: Math.PI, j: 0.15 });
      r.box('deco', x, 2.5, zb + dir * 0.45, wd + 0.2, 4.2, 0.08, '#2a2018', { j: 0.1 });
      r.box('deco', x, 0.5, zc, wd - 0.6, 1.0, 1.1, '#4a3220', { j: 0.07 }); r.box('deco', x, 1.04, zc, wd - 0.4, 0.1, 1.3, '#7a5a38', { j: 0.1 }); r.box('deco', x, 0.5, zc + dir * 0.58, wd - 0.7, 0.9, 0.05, col, { j: 0.12 });
      r.box('deco', x, 5.35, zq - dir * 0.05, wd - 0.2, 1.2, 0.12, '#1a1412'); r.box('hull', x, 4.7, zq, wd - 0.1, 0.1, 0.16, IRON2);
      CK.sign(r, label, x, 5.4, zq - dir * 0.05 + (-dir * 0.85 + dir * 0.85) - 0.85 * dir + dir * 0.18, ry0, wd - 0.4, 1.0, o.sc || '#ffb060', 'bold 56px Cinzel,serif');
      CI.light(x, 3.0, zc + dir * 1.2, glowC(3, 1.7, 0.8), 3.6, 17);
      CI.coll(x - ex - 0.1, Math.min(zb, zc + dir * 0.75), x + ex + 0.1, Math.max(zb, zc + dir * 0.75));
      const cy = 1.09, bk = zb + dir * 1.2;
      const G_ = {
        cascos() { for (let i = 0; i < 5; i++) { const hx = x - ex + 1 + i * (wd - 2) / 4, hy = cy + (i % 2) * 0.42; r.dome('hull', hx, cy, zc, 0.3, '#3a5ca0', { sy: 0.9 }); r.box('glow', hx, cy + 0.14, zc + dir * 0.28, 0.34, 0.07, 0.04, CK.ICE); r.cyl('hull', hx, cy + 0.02, zc, 0.31, 0.31, 0.05, 10, CGOLD); } for (let i = 0; i < 4; i++) { const hx = x - ex + 1.2 + i * (wd - 2.4) / 3; r.cyl('deco', hx, 3.0, bk, 0.04, 0.04, 0.5, 4, IRON2, { rx: Math.PI / 2 }); r.dome('hull', hx, 2.75, bk + dir * 0.28, 0.32, '#3a5ca0', { sy: 0.9 }); } r.box('glow', x, 2.9, bk + dir * 0.2, 0.3, 0.3, 0.04, CK.ICE); },
        placas() { for (let i = 0; i < 4; i++) { r.box('gold', x - ex + 1.2 + i * 1.5, cy + 0.55, zc, 1.0, 1.0, 0.1, CGOLD, { rz: (i - 1.5) * 0.18, rx: -dir * 0.3 }); r.box('hull', x - ex + 1.2 + i * 1.5, cy + 0.55, zc + dir * 0.06, 0.4, 0.4, 0.04, CBLUE, { rz: (i - 1.5) * 0.18 }); } r.box('gold', x, 2.7, bk, 2.2, 1.5, 0.1, CGOLD, { rz: 0.1 }); r.box('gold', x + ex * 0.6, 2.4, bk, 1.0, 1.8, 0.08, CGOLD, { rz: -0.15 }); CI.light(x, 2.4, zc - dir * 0.8, glowC(2.4, 2.0, 1.0), 1.2, 9); },
        lanzas() { for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.12; r.cyl('deco', x - ex + 1 + i * (wd - 2) / 5, 1.7, bk, 0.04, 0.04, 3.3 - (i % 3) * 0.7, 5, i % 2 ? WOOD : '#3a3a58', { rz: a, rx: dir * 0.1 }); r.cone('hull', x - ex + 1 + i * (wd - 2) / 5 + a * 0.4, 3.15 - (i % 3) * 0.7, bk, 0.06, 0.4, 4, '#9a928a', { rz: a }); } for (let i = 0; i < 3; i++) r.cyl('deco', x - 1 + i, cy + 0.12, zc, 0.04, 0.04, 1.0, 5, '#3a3a58', { rz: Math.PI / 2, ry: i * 0.3 }); P.crate(r, x + ex - 1, zc - dir * 1.8, 0.8, { c: '#3a3a58', g: CK.ICE, noColl: true }); },
        pantallas() { for (let i = 0; i < 4; i++) { const sx = x - ex + 1.2 + i * 1.8, ok = i % 2; r.box('hull', sx, cy + 0.6, zc - dir * 0.2, 1.3, 0.9, 0.1, '#1a1c28', { rz: (i - 1.5) * 0.12, rx: -dir * 0.25 }); r.box(ok ? 'glow' : 'hull', sx, cy + 0.6, zc - dir * 0.2 + dir * 0.06, 1.1, 0.7, 0.03, ok ? CK.ICE : '#0a0a10', { rz: (i - 1.5) * 0.12, rx: -dir * 0.25 }); r.box('hull', sx + 0.3, cy + 0.65, zc - dir * 0.2 + dir * 0.09, 0.05, 0.9, 0.02, '#050508', { rz: 0.9, rx: -dir * 0.25 }); } r.box('hull', x, 2.5, bk, 2.6, 1.6, 0.12, '#1a1c28'); r.box('glow', x, 2.5, bk + dir * 0.08, 2.3, 1.3, 0.03, glowC(0.3, 0.9, 2.0)); for (let i = 0; i < 6; i++) r.cyl('hull', x - 1.5 + i * 0.6, 0.12, zc - dir * 1.5, 0.05, 0.05, 1.0 + (i % 3) * 0.5, 4, '#c8602a', { rz: 1.2, ry: i }); CI.light(x, 2.4, zc - dir * 0.8, CK.ICE, 1.4, 9); },
        telas() { for (let i = 0; i < 6; i++) { const tc = ['#8a2a1a', '#2a4a3a', '#8a7a3a', '#3a2a4a', '#a89870', '#5a3a28'][i]; r.cyl('deco', x - ex + 1.2 + (i % 3) * 1.4 + (i > 2 ? 0.7 : 0), cy + 0.22 + (i > 2 ? 0.42 : 0), zc, 0.22, 0.22, 1.1, 10, tc, { rz: Math.PI / 2, j: 0.1 }); } for (let i = 0; i < 5; i++) r.box('deco', x - ex + 1 + i * (wd - 2) / 4, 2.7, bk, 0.9, 2.0 + (i % 2) * 0.6, 0.05, ['#8a2a1a', '#2a4a3a', '#a89870', '#5a3a28', '#3a2a4a'][i], { j: 0.12 }); r.box('deco', x, 3.85, bk, wd - 0.4, 0.08, 0.1, WOOD); },
        hierbas() { for (let i = 0; i < 9; i++) { const hx = x - ex + 1 + i * (wd - 2) / 8; r.cyl('deco', hx, 3.0, bk, 0.015, 0.015, 1.0, 3, '#3a2a18'); r.cone('deco', hx, 2.35 + (i % 3) * 0.1, bk, 0.14, 0.55, 5, ['#5a7a3a', '#8a7a3a', '#6a3a4a'][i % 3], { rx: Math.PI, j: 0.2 }); } for (let i = 0; i < 4; i++) { r.cyl('glass', x - ex + 1.3 + i * 1.3, cy + 0.3, zc, 0.22, 0.22, 0.6, 8, ['#7aff9a', '#ffb060', '#ff6a5a', '#9ab0ff'][i]); r.cyl('hull', x - ex + 1.3 + i * 1.3, cy + 0.63, zc, 0.15, 0.15, 0.08, 8, IRON2); } for (let i = 0; i < 3; i++) { r.sph('deco', x + ex * 0.5 + i * 0.3, 2.4 + i * 0.1, bk, 0.1, '#c8c8b8', { sx: 0.5, sy: 1.5 }); } P.barrel(r, x + ex - 0.9, zc - dir * 1.5, 0.8, { noColl: true }); },
        chatarra() { for (let i = 0; i < 16; i++) { const a = rng() * 6; r.box(i % 3 ? 'hull' : 'gold', x - ex + 1 + rng() * (wd - 2), cy + 0.12 + rng() * 0.4, zc + (rng() - 0.5) * 0.7, 0.2 + rng() * 0.5, 0.12 + rng() * 0.3, 0.2 + rng() * 0.5, i % 3 ? pickr(rng, ['#3a4a6a', '#2a3050', '#8a8078', '#1a1c28']) : CGOLD, { ry: a, rx: rng() * 0.6, rz: rng() * 0.6 }); } for (let i = 0; i < 4; i++) r.box('glow', x - ex + 1.5 + i * 1.7, cy + 0.2, zc + dir * 0.15, 0.3, 0.02, 0.2, glowC(0.5, 2.4, 0.9)); for (let i = 0; i < 8; i++) r.cyl('hull', x - ex + 1 + rng() * (wd - 2), 0.2 + rng() * 1.0, zc - dir * (1.2 + rng() * 1.4), 0.1, 0.1, 0.8 + rng(), 5, '#3a4a6a', { rz: rng() * 1.5, ry: rng() * 3 }); r.box('hull', x, 2.4, bk, 2.2, 1.3, 0.14, '#2b3556', { rz: 0.08 }); r.box('gold', x, 2.4, bk + dir * 0.09, 0.9, 0.9, 0.04, CGOLD, { rz: 0.08 }); },
        armas() { for (let i = 0; i < 6; i++) { const hx = x - ex + 1 + i * (wd - 2) / 5; if (i % 2) axe(r, hx, 2.5, bk, 0, 0.15 * (i - 2.5) * 0.3, 1.3); else sword(r, hx, 2.5, bk, 0, 0.05 * (i - 2.5), 1.3); } r.box('deco', x, 3.55, bk, wd - 0.6, 0.08, 0.1, WOOD); for (let i = 0; i < 3; i++) axe(r, x - ex + 1.5 + i * 1.6, cy + 0.1, zc, 1.6, 1.5, 1.0); r.cyl('hull', x + ex - 1, cy + 0.22, zc, 0.35, 0.35, 0.4, 10, '#6a6460'); },
        pieles() { for (let i = 0; i < 6; i++) pelt(r, x - ex + 1.1 + i * (wd - 2) / 5, 2.7, bk, 0, 1.2, 1.9 + (i % 2) * 0.5, ['#6a5a48', '#3a2a22', '#8a7a64', '#4a3a2e', '#a89870', '#3a3a38'][i]); for (let i = 0; i < 4; i++) P.fur(r, x - ex + 1.2 + i * 1.5, cy + 0.06 + (i % 2) * 0.1, zc, 1.3, 0.9, i); horns(r, x + ex - 0.8, cy + 0.1, zc, 0.8, 0.4); },
        brebajes() { const cols = [CK.FIRE, CK.TOXIC, CK.EMBER, CK.ICE, CK.LAVA]; for (let i = 0; i < 9; i++) { const bx = x - ex + 1 + i * (wd - 2) / 8, bh = 0.35 + (i % 3) * 0.12, cc = cols[i % 5]; r.cyl('glass', bx, cy + bh / 2, zc, 0.13, 0.15, bh, 8, '#c8d8e0'); r.cyl('glow', bx, cy + bh * 0.35, zc, 0.1, 0.12, bh * 0.6, 8, cc); r.cyl('hull', bx, cy + bh + 0.04, zc, 0.07, 0.07, 0.1, 6, WOOD); } r.box('deco', x, 2.3, bk, wd - 0.6, 0.1, 0.6, WOOD, { j: 0.06 }); for (let i = 0; i < 7; i++) { const bx = x - ex + 1 + i * (wd - 2) / 6; r.cyl('glow', bx, 2.55, bk, 0.1, 0.1, 0.4, 7, cols[(i + 2) % 5]); } r.box('deco', x, 3.3, bk, wd - 0.6, 0.1, 0.6, WOOD, { j: 0.06 }); for (let i = 0; i < 5; i++) r.sph('glow', x - ex + 1.2 + i * 1.5, 3.5, bk, 0.14, cols[(i + 4) % 5]); CI.light(x, 2.2, zc - dir * 0.8, CK.TOXIC, 1.2, 9); P.skull(r, x + ex - 0.7, cy + 0.2, zc, 1.2); },
        huesos() { for (let i = 0; i < 6; i++) { const hx = x - ex + 1 + i * (wd - 2) / 5; r.cyl('deco', hx, 3.2, bk, 0.015, 0.015, 1.0, 3, '#3a2a18'); if (i % 2) P.skull(r, hx, 2.7, bk + dir * 0.2, 1.2); else horns(r, hx, 2.6, bk + dir * 0.2, 0.7, ry0); } for (let i = 0; i < 4; i++) { r.cone('deco', x - ex + 1.2 + i * 1.6, cy + 0.4, zc, 0.12, 0.8, 5, BONE, { rz: (i - 1.5) * 0.25 }); } P.skull(r, x + ex - 0.8, cy + 0.2, zc, 1.3); for (let i = 0; i < 3; i++) r.tor('deco', x - 1 + i * 0.9, cy + 0.08, zc - dir * 0.2, 0.18, 0.04, BONE, { rx: Math.PI / 2, a: 4, s: 10 }); },
        bestias() {
          const cc = ['#8a6a4a', '#5a5a6a', '#9a5a3a', '#4a6a5a'], n = Math.floor((wd - 1) / 2.2);
          for (let i = 0; i < n; i++) {
            const bx = x - ex + 1.4 + i * 2.2; for (const sx of [-1, 1]) for (const sz of [-1, 1]) r.cyl('hull', bx + sx * 0.6, cy + 0.6, zc + sz * 0.5, 0.035, 0.035, 1.2, 4, IRON);
            r.box('hull', bx, cy + 0.02, zc, 1.3, 0.05, 1.1, IRON); r.box('hull', bx, cy + 1.2, zc, 1.3, 0.05, 1.1, IRON); for (let k = 0; k < 5; k++) { r.cyl('hull', bx - 0.5 + k * 0.25, cy + 0.6, zc + dir * 0.52, 0.025, 0.025, 1.2, 4, IRON); r.cyl('hull', bx - 0.5 + k * 0.25, cy + 0.6, zc - dir * 0.52, 0.025, 0.025, 1.2, 4, IRON); }
            critter(r, bx, cy + 0.05, zc, 0.8, cc[i % 4], { yaw: ry0 + (rng() - 0.5), hop: 0.05, sp: 2 + rng() * 2, c2: '#c8a070' });
          }
          for (let i = 0; i < 3; i++) { const bx = x - ex + 1.6 + i * 2.4; r.box('hull', bx, 0.6, zc - dir * 2.0, 1.4, 0.05, 1.1, IRON); r.box('hull', bx, 1.8, zc - dir * 2.0, 1.4, 0.05, 1.1, IRON); for (const sx of [-1, 1]) for (const sz of [-1, 1]) r.cyl('hull', bx + sx * 0.7, 1.2, zc - dir * 2.0 + sz * 0.55, 0.035, 0.035, 1.2, 4, IRON); for (let k = 0; k < 5; k++) r.cyl('hull', bx - 0.5 + k * 0.25, 1.2, zc - dir * 2.0 + dir * 0.55, 0.025, 0.025, 1.2, 4, IRON); critter(r, bx, 0.65, zc - dir * 2.0, 0.85, cc[(i + 1) % 4], { yaw: ry0, hop: 0.06, sp: 2.5 + i, c2: '#d8c090', beak: i === 1 }); CI.coll(bx - 0.7, zc - dir * 2.0 - 0.6, bx + 0.7, zc - dir * 2.0 + 0.6); }
        }
      };
      (G_[kind] || (() => { }))(); return { x, zb, dir, zc, ex };
    }
    const NZ = -111.2, SZ = -76.8, X0 = 56.0, DX = 9.6;
    const spec = [
      ['cascos', '#3a4a6a', 'CASCOS DEL CONSEJO'], ['armas', '#7a2a1a', 'HIERRO Y FILO'], ['pieles', '#4a3a2e', 'PIELES DEL NORTE'], ['brebajes', '#2a4a3a', 'BREBAJES SIN RECETA'], ['bestias', '#8a5a2a', 'BESTIAS VIVAS'], ['huesos', '#5a3a4a', 'HUESOS Y TALISMANES']
    ], spec2 = [
      ['placas', '#7a5a1a', 'PLACAS DORADAS · USADAS'], ['lanzas', '#2a2a48', 'LANZAS PARTIDAS'], ['pantallas', '#2a3a58', 'PANTALLAS ROTAS'], ['telas', '#8a2a1a', 'TELAS Y LONAS'], ['hierbas', '#3a5a2a', 'HIERBAS Y PESCADO SECO'], ['chatarra', '#4a4a50', 'CHATARRA ROBADA']
    ];
    const st = [];
    spec.forEach((s, i) => st.push(stall(X0 + i * DX, NZ, 1, 8.6, s[0], s[1], s[2])));
    spec2.forEach((s, i) => st.push(stall(X0 + i * DX, SZ, -1, 8.6, s[0], s[1], s[2], { sc: '#ffd08a' })));
    // mercaderes
    const mk = o => CK.npc(w, o), ST = (i, row) => st[row * 6 + i];
    const seatM = (s, type, seed) => { const z = s.zb + s.dir * 2.9; r.box('deco', s.x, 0.3, z, 0.5, 0.6, 0.5, WOOD2); CK.seat(r, mulberry32(seed), s.x, 0, z, s.dir > 0 ? 0 : Math.PI, { type, seatY: 0.6, scale: 0.9, arm: -0.3 }); };
    mk({ type: 'exilio', x: ST(0, 0).x + 1.2, z: ST(0, 0).zb + 3.0, yaw: 0, seed: 6301, name: 'Mercader Vrax', lines: ['Cascos del Consejo, como nuevos. Casi sin agujeros. Casi.', 'No pregunto de dónde vienes. Tú no preguntes de dónde viene el casco.', 'Si el visor brilla, es que aún guarda la señal de su dueño. Se apaga con un martillazo.'] });
    mk({ type: 'civil', x: ST(1, 0).x, z: ST(1, 0).zb + 3.0, yaw: 0, seed: 6302, name: 'Armero Pyotr', lines: ['Hierro bueno, filo mejor. Y si se rompe, vuelve con el pedazo y te lo cambio.', 'Esa hacha cortó un mástil del Consejo. Pregúntale a ella, que habla más que yo.'] });
    seatM(ST(2, 0), 'civil', 6303); seatM(ST(3, 0), 'exilio', 6304);
    mk({ type: 'exilio', x: ST(4, 0).x + 0.6, z: ST(4, 0).zb + 3.0, yaw: 0, seed: 6305, name: 'Domador Quill', lines: ['Cuidado con la de las orejas: muerde. La del pico también.', 'Las criaturas no son del Clan ni del Consejo. Por eso se portan mejor que la gente.'] });
    seatM(ST(5, 0), 'civil', 6306); mk({ type: 'civil', x: ST(0, 1).x - 1.0, z: ST(0, 1).zb - 3.0, yaw: Math.PI, seed: 6307, name: 'Chatarrero Dmitri', lines: ['Placa del Consejo, doradita. Pesa mucho: llevaba mucho pecho debajo.', 'Esto lo recogí de una nave caída. Su dueño ya no la necesita.'] });
    seatM(ST(1, 1), 'civil', 6308); seatM(ST(2, 1), 'exilio', 6309); seatM(ST(3, 1), 'civil', 6310); seatM(ST(4, 1), 'civil', 6311);
    mk({ type: 'exilio', x: ST(5, 1).x, z: ST(5, 1).zb - 3.0, yaw: Math.PI, seed: 6312, name: 'Chatarrero Ixx', lines: ['Cuatro mil piezas, y cada una con su historia. La mayoría trágica.', 'Esta pantalla aún enseña el rostro del Emperador. Veintidós monedas… sin la cara, diez.'] });
    // compradores
    const area = [53, -100, 108, -89];
    mk({ type: 'guerrero', x: 64, z: -94, yaw: 1, state: 'wander', area, seed: 6401, speed: 0.8 }); mk({ type: 'civil', x: 96, z: -92, yaw: 3, state: 'wander', area, seed: 6402, speed: 0.8, lines: ['Busco un casco azul. No para usarlo: para hervir agua.', 'Los precios suben cuando preguntas. Baja la voz.'] });
    mk({ type: 'exilio', x: 100, z: -97, yaw: 2, state: 'wander', area, seed: 6403, speed: 0.8, name: 'Comprador Nox' });
    // ---------- centro: hoguera, bancos, trofeo, tótem ----------
    const fx = 81, fz = -94;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TA; r.sph('deco', fx + Math.cos(a) * 1.4, 0.2, fz + Math.sin(a) * 1.4, 0.32, '#6a645e', { sy: 0.7, j: 0.15 }); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TA; r.cyl('deco', fx + Math.cos(a) * 0.5, 0.5, fz + Math.sin(a) * 0.5, 0.1, 0.12, 1.1, 5, '#2a1a10', { rz: Math.cos(a) * 0.9, rx: Math.sin(a) * 0.9 }); }
    r.cone('glow', fx, 0.9, fz, 0.55, 1.5, 6, CK.FIRE); r.cone('glow', fx + 0.2, 1.1, fz - 0.1, 0.3, 1.8, 5, glowC(3.4, 2.2, 0.8)); CI.collC(fx, fz, 1.7); CI.light(fx, 2.0, fz, CK.FIRE, 6, 38);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TA + 0.8; P.bench(r, fx + Math.cos(a) * 3.6, fz + Math.sin(a) * 3.6, 2.6, -a + Math.PI / 2); CI.collC(fx + Math.cos(a) * 3.6, fz + Math.sin(a) * 3.6, 1.1); }
    CK.seat(r, rng, fx - 3.6, 0.0, fz + 0.0, Math.PI / 2, { type: 'civil', seatY: 0.45, scale: 0.88 }); CK.seat(r, rng, fx + 0.1, 0.0, fz + 3.6, Math.PI, { type: 'guerrero', seatY: 0.45, scale: 0.88 });
    for (let i = 0; i < 6; i++) r.cone('deco', fx + 0.1 + (i - 2.5) * 0.12, 5.0 + i * 0.5, fz, 0.18 + i * 0.05, 1.2, 5, '#4a4440', { rz: 0.1, j: 0.2 });   // humo de brasero
    P.totem(r, 99, -86.5, 7);
    r.cyl('deco', 91, 1.3, -90.5, 0.1, 0.12, 2.6, 5, WOOD); r.box('deco', 91, 2.3, -90.5, 1.7, 1.7, 0.08, WOOD2); shield(r, 91, 2.3, -90.4, 'z', 0.75, CBLUE, CGOLD); r.box('gold', 91, 2.3, -90.35, 0.3, 1.0, 0.05, CGOLD, { rz: 0.8 }); CK.sign(r, 'TROFEO · ESCUDO DEL CONSEJO', 91, 3.5, -90.5 - 0.65, 0, 3.6, 0.5, '#ffd08a', 'bold 40px Cinzel,serif'); CK.sign(r, 'TROFEO · ESCUDO DEL CONSEJO', 91, 3.5, -89.85, Math.PI, 3.6, 0.5, '#ffd08a', 'bold 40px Cinzel,serif'); CI.collC(91, -90.5, 0.5);
    for (const [x, z] of [[58, -104], [58, -84], [108, -84]]) { P.barrel(r, x, z, 1.1); P.barrel(r, x + 1.1, z + 0.3, 0.9); P.crate(r, x + 0.3, z + 1.5, 0.9, { ry: 0.3 }); }
    // ---------- techo: vigas, cuerdas con banderines y faroles ----------
    beams(r, 54, 108, -111, -77, H - 0.7, 9, 11);
    for (let x = 58; x <= 106; x += 12) {
      r.box('hull', x, 9.6, r.cz, 0.05, 0.05, 33, IRON2);
      for (let z = -109; z <= -79; z += 2.0) { const k = ((x + z) | 0) % 3; r.cone('deco', x, 9.3, z, 0.2, 0.55, 3, ['#8a2a1a', '#a89870', '#3a5a2a'][Math.abs(k) % 3], { rx: Math.PI }); }
      P.lantern(r, x, 8.6, r.cz - 8, { light: x % 24 === 10 }); P.lantern(r, x, 8.6, r.cz + 8, { light: false });
    }
    CI.light(62, 8.6, -94, CK.FIRE, 3.4, 26); CI.light(106, 8.6, -94, CK.FIRE, 3.4, 26);
    CK.banner(r, 70, 7.5, -111.0, 0, 3, 6); CK.banner(r, 92, 7.5, -111.0, 0, 3, 6); CK.banner(r, 70, 7.5, -77.0, Math.PI, 3, 6); CK.banner(r, 92, 7.5, -77.0, Math.PI, 3, 6);
    wallSign(r, 'MERCADO NEGRO', 'N', 81, 9.4, 20, 2.2, '#ffb060'); wallSign(r, 'SE COMPRA, NO SE PREGUNTA', 'S', 81, 9.4, 20, 1.8, '#ffb060');
    wallSign(r, 'SIN PREGUNTAS · SIN IMPUESTOS DEL CONSEJO', 'W', -94, 10.3, 18, 1.2, '#ffd08a'); wallSign(r, 'LO QUE SE ROBA, SE VENDE', 'E', -94, 10.6, 16, 1.2, '#ffd08a');
    wallSign(r, 'PROHIBIDO LLAMAR A LA GUARDIA DEL CONSEJO', 'N', 104, 7.5, 10, 0.9, '#ff6a4a'); wallSign(r, 'FIADO SOLO A LOS MUERTOS', 'S', 58, 7.5, 9, 0.9, '#ff6a4a');
    // ---------- interacciones ----------
    CI.interact({ pos: V3(ST(0, 0).x, 1.6, ST(0, 0).zc), r: 4.5, label: () => 'Mirar los cascos del Consejo', act: () => say('Cascos azules con el emblema raspado. Uno aún tiene dentro una etiqueta: «Cabo Aldric, talla M». Nadie parece preocupado por él.') });
    CI.interact({ pos: V3(ST(4, 0).x, 1.6, ST(4, 0).zc), r: 4.5, label: () => 'Asomarse a las jaulas', act: () => say('Un animalillo de seis patas te mira por entre los barrotes, ladea la cabeza y trata de comerse tu bota. Sin éxito.') });
    CI.interact({ pos: V3(ST(2, 1).x, 1.6, ST(2, 1).zc), r: 4.5, label: () => 'Mirar las pantallas rotas', act: () => say('Una pantalla del Consejo sigue mostrando, a rayas, el comunicado del Emperador: «…la ley es igual para todos…». Alguien ha escrito debajo con carbón: «menos para nosotros».') });
  };

  // ======================================================================
  //  JAULAS DE CAUTIVOS
  // ======================================================================
  B.calabozos = function (R, w) {
    const r = R.calabozos, rng = mulberry32(7301), H = r.h, TA = Math.PI * 2;
    const mk = o => CK.npc(w, o);
    r.box('deco', r.cx, 0.02, r.cz, r.w - 1.6, 0.04, r.d - 1.6, '#2a2624', { j: 0.08 });
    r.box('deco', 160, 0.05, -38, 56, 0.1, 5, '#3a3020', { j: 0.3 });   // paja en el pasillo
    for (let i = 0; i < 20; i++) stain(r, 134 + rng() * 52, -70 + rng() * 68, 0.3 + rng() * 0.9, i % 3 ? '#3a1812' : '#1a1210');
    function barX(xa, xb, z, gap) { for (let x = xa; x <= xb + 0.01; x += 0.62) { if (gap && x > gap[0] && x < gap[1]) continue; r.cyl('hull', x, 2.1, z, 0.045, 0.045, 4.2, 5, IRON); } }
    function barZ(x, za, zb) { for (let z = za; z <= zb + 0.01; z += 0.62) r.cyl('hull', x, 2.1, z, 0.045, 0.045, 4.2, 5, IRON); }
    const cells = [], CW = 7, X0 = 146;
    function cellBlock(side) {   // side 1 = norte (frente al sur), -1 = sur
      const zb = side > 0 ? -75.2 : -0.8, zf = side > 0 ? -64 : -12, zm = (zb + zf) / 2, len = Math.abs(zf - zb), yaw = side > 0 ? 0 : Math.PI;
      for (let i = 0; i <= 6; i++) { const x = X0 + i * CW; barZ(x, Math.min(zb, zf), Math.max(zb, zf)); r.box('hull', x, 4.25, zm, 0.2, 0.2, len, IRON2); r.box('hull', x, 0.35, zm, 0.14, 0.12, len, IRON); r.cyl('hull', x, 2.2, zf, 0.13, 0.13, 4.5, 6, IRON2); r.cyl('hull', x, 2.2, zb, 0.13, 0.13, 4.5, 6, IRON2); CI.coll(x - 0.15, Math.min(zb, zf), x + 0.15, Math.max(zb, zf)); }
      r.box('hull', X0 + 3 * CW, 4.25, zf, 6 * CW, 0.25, 0.25, IRON2); r.box('hull', X0 + 3 * CW, 0.35, zf, 6 * CW, 0.12, 0.12, IRON); r.box('hull', X0 + 3 * CW, 2.4, zf, 6 * CW, 0.1, 0.1, IRON);
      for (let i = 0; i < 6; i++) {
        const x0 = X0 + i * CW, xc = x0 + CW / 2, idx = (side > 0 ? 0 : 6) + i, open = idx === 7, dg = [xc - 0.8, xc + 0.8];
        barX(x0 + 0.3, x0 + CW - 0.3, zf, dg); r.box('hull', xc, 2.1, zf, 1.9, 0.08, 0.08, IRON);
        // reja que cierra con puerta
        if (!open) { for (let x = dg[0] + 0.1; x < dg[1]; x += 0.45) r.cyl('hull', x, 2.1, zf + side * 0.05, 0.04, 0.04, 4.1, 5, '#3a3430'); r.box('hull', xc, 1.9, zf + side * 0.05, 1.7, 0.1, 0.06, IRON2); r.box('hull', xc + 0.6, 1.8, zf + side * 0.12, 0.24, 0.3, 0.14, IRON2); r.box('glow', xc + 0.6, 1.8, zf + side * 0.2, 0.06, 0.06, 0.02, CK.EMBER); CI.coll(dg[0], zf - 0.1, dg[1], zf + 0.1); }
        else { r.box('hull', xc - 0.85, 2.1, zf + side * 0.65, 0.1, 4.0, 1.2, IRON2, { ry: side * 1.2 }); for (let k = 0; k < 3; k++) r.cyl('hull', xc - 0.8 - 0.3 * k * side * 0 + k * 0.0, 2.1, zf + side * (0.3 + k * 0.3), 0.04, 0.04, 4.0, 5, '#3a3430'); r.sph('glow', xc, 3.9, zf + side * 0.2, 0.1, glowC(0.6, 2.6, 0.9)); }
        CI.coll(x0 + 0.3, zf - 0.15, dg[0], zf + 0.15); CI.coll(dg[1], zf - 0.15, x0 + CW - 0.3, zf + 0.15);
        CK.sign(r, open ? 'CELDA ' + (idx + 1) + ' · LIBRE' : 'CELDA ' + (idx + 1), xc, 5.1, side > 0 ? zf + 0.2 - 0.85 + 0.0 : zf - 0.2 + 0.85, yaw, 3.6, 0.7, open ? '#7aff9a' : '#ff8a5a', 'bold 48px Cinzel,serif');
        // interior: camastro de paja, cadenas, cubo, huesos
        const bx = x0 + 1.9, bz = zb + side * 2.2;
        r.box('deco', bx, 0.22, bz, 2.6, 0.3, 1.3, '#a08848', { j: 0.3 }); for (let k = 0; k < 6; k++) r.cone('deco', bx - 1.0 + k * 0.4, 0.5, bz + (rng() - 0.5) * 0.8, 0.18, 0.5, 4, '#b89c58', { rz: (rng() - 0.5) * 1.4, rx: (rng() - 0.5) * 1.4, j: 0.2 });
        r.box('deco', bx + 0.2, 0.42, bz - side * 0.2, 1.6, 0.06, 0.8, '#3a2a30', { j: 0.2, ry: 0.2 }); r.box('deco', bx - 0.9, 0.5, bz, 0.7, 0.2, 0.5, '#6a5a48', { j: 0.2 });
        r.cyl('deco', x0 + CW - 1.3, 0.25, zb + side * 1.3, 0.28, 0.22, 0.5, 8, '#4a3a2a'); r.tor('hull', x0 + CW - 1.3, 0.5, zb + side * 1.3, 0.26, 0.02, IRON2, { rx: Math.PI / 2, a: 4, s: 10 });
        chain(r, x0 + 4.4, 1.3, 4.0, zb + side * 0.1); chain(r, x0 + 5.0, 1.3, 4.0, zb + side * 0.1); r.tor('hull', x0 + 4.4, 1.25, zb + side * 0.15, 0.17, 0.04, IRON2, { a: 4, s: 10 }); r.tor('hull', x0 + 5.0, 1.25, zb + side * 0.15, 0.17, 0.04, IRON2, { a: 4, s: 10 });
        r.box('hull', x0 + 4.7, 4.1, zb + side * 0.15, 1.2, 0.18, 0.2, IRON2);
        bones(r, x0 + 3.5 + rng() * 2, zb + side * (4 + rng() * 4), rng, 2 + (rng() * 3 | 0)); if (rng() < 0.6) stain(r, x0 + 2 + rng() * 3, zb + side * (3 + rng() * 6), 0.6 + rng() * 0.6);
        cells.push({ i: idx, x0, xc, zb, zf, side });
      }
      for (let i = 0; i < 6; i++) r.sph('glow', X0 + i * CW + CW / 2, 4.5, zf, 0.1, CK.EMBER);
    }
    cellBlock(1); cellBlock(-1);
    // ---------- cautivos ----------
    const C = (idx) => cells.find(c => c.i === idx), inCell = (c, o) => mk(Object.assign({ x: c.xc + (o.dx || 0), z: c.zb + c.side * 5, yaw: c.side > 0 ? 0 : Math.PI, state: 'wander', area: [c.x0 + 1.0, Math.min(c.zb + c.side * 1.2, c.zb + c.side * 8), c.x0 + CW - 1.0, Math.max(c.zb + c.side * 1.2, c.zb + c.side * 8)], speed: 0.55 }, o));
    inCell(C(0), { type: 'preso', seed: 7401, name: 'Cautivo Cabo Aldric' }); inCell(C(1), { type: 'preso', seed: 7402, name: 'Cautivo Sargento Halden', lines: ['Soy soldado del Consejo… no digas nada. No me dejan hablar.', 'Me capturaron en el Paso del Cuervo. Mi lanza ahora decora un mercado, creo.'] });
    inCell(C(2), { type: 'civil', seed: 7403, name: 'Cautivo Mercader Fenn', lines: ['Yo solo pasaba por el sector con mi cargamento. ¡Soy comerciante, no militar!', 'Dicen que me cambiarán por un tonel de aceite. Un tonel. De aceite.'] });
    inCell(C(4), { type: 'preso', seed: 7404, name: 'Cautivo Soldado Ruiz' }); inCell(C(5), { type: 'preso', seed: 7405, name: 'Cautivo Teniente Marsh', lines: ['El Consejo vendrá por nosotros. Eso me dicen. Llevo tres semanas oyéndolo.', 'No me dejan hablar con el resto. Dicen que organizo. Solo organizo el sueño.'] });
    inCell(C(8), { type: 'exilio', seed: 7406, name: 'Cautivo Zhaan', lines: ['Me confundieron con un soldado. Soy bibliotecario. Tengo las manos blandas.'] });
    inCell(C(9), { type: 'preso', seed: 7407, name: 'Cautivo Recluta Eld' }); inCell(C(10), { type: 'civil', seed: 7408, name: 'Cautivo Escriba Lomm', lines: ['Me trajeron a taquigrafiar. Me encontraron un papel del Consejo en el bolsillo. Pues eso.', 'El pan está duro, pero lo cuentan como ración.'] });
    // ---------- guardia: mesa con llaves, dados, braseros ----------
    const gx = 168, gz = -38;
    P.table(r, gx, gz, 4.2, 1.9, { top: '#6a4a2c' }); r.box('deco', gx, 1.01, gz, 3.6, 0.03, 1.5, '#7a1a14', { j: 0.1 });
    r.tor('gold', gx - 1.2, 1.08, gz - 0.2, 0.2, 0.03, '#b8a060', { rx: Math.PI / 2, a: 4, s: 12 }); for (let i = 0; i < 5; i++) r.box('gold', gx - 1.2 + (i - 2) * 0.1, 1.07, gz - 0.1 + (i % 2) * 0.3, 0.05, 0.03, 0.3, '#b8a060', { ry: i });
    for (let i = 0; i < 4; i++) r.box('deco', gx + 0.6 + i * 0.18, 1.07, gz + 0.1 + (i % 2) * 0.2, 0.1, 0.1, 0.1, '#f0e8d0', { ry: i * 0.9 });
    for (let i = 0; i < 3; i++) r.cyl('hull', gx - 0.4 + i * 0.35, 1.13, gz + 0.5, 0.09, 0.07, 0.18, 7, i % 2 ? IRON2 : '#8a6a30'); r.cyl('deco', gx + 1.5, 1.2, gz + 0.3, 0.07, 0.07, 0.35, 6, '#e8dcc0'); r.sph('glow', gx + 1.5, 1.45, gz + 0.3, 0.07, CK.FIRE);
    for (const [bx, bz, yy] of [[gx - 1.4, gz + 1.5, Math.PI], [gx + 1.4, gz + 1.5, Math.PI], [gx - 1.4, gz - 1.5, 0], [gx + 1.4, gz - 1.5, 0]]) { r.cyl('deco', bx, 0.28, bz, 0.3, 0.3, 0.56, 8, WOOD2); }
    CK.seat(r, rng, gx - 1.4, 0, gz - 1.5, 0, { type: 'guerrero', seatY: 0.58, scale: 0.9, arm: -0.5 }); CK.seat(r, rng, gx + 1.4, 0, gz + 1.5, Math.PI, { type: 'guerrero', seatY: 0.58, scale: 0.9, arm: -0.5 });
    P.brazier(r, gx - 3.5, gz, 1.1, { i: 5, d: 30 }); P.brazier(r, gx + 3.2, gz - 4, 1.0, { light: false }); P.rack(r, gx + 3.5, gz + 4, 0, 3);
    // tablero de llaves en la pared este
    r.box('deco', 188.7, 2.6, -38, 0.2, 2.4, 6, WOOD2, { j: 0.05 }); for (let i = 0; i < 12; i++) { const z = -40.5 + (i % 6) * 1.0, y = 3.4 - Math.floor(i / 6) * 1.3; r.cyl('hull', 188.5, y, z, 0.03, 0.03, 0.2, 4, IRON2, { rz: Math.PI / 2 }); r.tor('gold', 188.4, y - 0.12, z, 0.1, 0.02, '#b8a060', { ry: Math.PI / 2, a: 4, s: 10 }); r.box('gold', 188.4, y - 0.4, z, 0.04, 0.3, 0.07, '#b8a060'); }
    // ---------- potro, cepo, jaula colgante, cadenas ----------
    r.box('deco', 150, 0.7, -52, 3.0, 0.2, 0.5, WOOD, { ry: 0.3 }); r.box('deco', 150, 1.1, -52, 3.0, 0.2, 0.5, WOOD, { ry: 0.3 }); for (const q of [-1, 1]) r.box('deco', 150 + Math.cos(0.3) * q * 1.4, 0.7, -52 - Math.sin(0.3) * q * 1.4, 0.2, 1.4, 0.7, WOOD2, { ry: 0.3 }); CI.coll(148.4, -53, 151.6, -51);
    r.cyl('deco', 156, 1.2, -55, 0.15, 0.2, 2.4, 6, WOOD); r.box('deco', 156, 2.1, -55, 1.6, 0.14, 0.14, WOOD); r.tor('hull', 156.5, 1.9, -55, 0.16, 0.03, IRON2, { a: 4, s: 10 }); r.tor('hull', 155.5, 1.9, -55, 0.16, 0.03, IRON2, { a: 4, s: 10 }); CI.collC(156, -55, 0.6); bones(r, 156, -54, rng, 4); stain(r, 156, -54, 1.0);
    chain(r, 150, 5.5, H - 1.0, -20); r.cyl('hull', 150, 5.4, -20, 0.9, 0.9, 0.1, 10, IRON); for (let i = 0; i < 10; i++) { const a = i / 10 * TA; r.cyl('hull', 150 + Math.cos(a) * 0.85, 4.2, -20 + Math.sin(a) * 0.85, 0.03, 0.03, 2.2, 4, IRON); } r.cyl('hull', 150, 3.1, -20, 0.9, 0.9, 0.1, 10, IRON); r.cone('hull', 150, 6.2, -20, 0.9, 0.8, 8, IRON2); P.skull(r, 150, 3.35, -20, 0.9); r.box('deco', 149.7, 3.25, -20.1, 0.4, 0.07, 0.07, BONE, { ry: 1 });
    for (let i = 0; i < 9; i++) { const x = 140 + rng() * 46, z = -62 + rng() * 52; if (Math.abs(z + 38) < 5) continue; chain(r, x, 6 + rng() * 2, H - 1.0, z); if (i % 2) r.tor('hull', x, 6 + (i % 3) * 0.0, z, 0.2, 0.04, IRON2, { rx: Math.PI / 2, a: 4, s: 10 }); }
    for (let i = 0; i < 6; i++) { const x = 136 + i * 9, z = -38; r.box('deco', x, 1.6 + (i % 2) * 0.2, i % 2 ? -29.2 : -46.8, 0.5, 0.4, 0.5, '#2a2220'); }
    // barriles, cajas, caballetes
    for (const [x, z] of [[134, -50], [134, -26], [186, -52], [186, -24], [140, -66], [140, -10]]) { P.barrel(r, x, z, 1.0); P.crate(r, x + 1.2, z + (z < -38 ? 0.5 : -0.5), 0.9, { ry: z }); }
    for (let i = 0; i < 4; i++) { const x = 138 + i * 3, z = i % 2 ? -52 : -24; r.cyl('deco', x, 0.2, z, 0.4, 0.4, 0.4, 8, '#a08848', { j: 0.3 }); r.sph('deco', x, 0.45, z, 0.38, '#a08848', { j: 0.3, sy: 0.7 }); }
    // ---------- antorchas, luces, techo ----------
    beams(r, 134, 188, -75, -1, H - 0.9, 9, 12);
    const torch = (x, z, ax) => { r.cyl('hull', x, 3.4, z, 0.06, 0.06, 1.0, 5, IRON); r.cyl('hull', x, 3.95, z, 0.14, 0.09, 0.2, 6, IRON2); r.cone('glow', x, 4.3, z, 0.15, 0.5, 5, CK.EMBER); r.cone('glow', x, 4.2, z, 0.09, 0.7, 5, CK.FIRE); };
    for (const x of [134, 146, 160, 174, 187]) { torch(x, -63.4, 0); torch(x, -12.6, 0); }
    for (const z of [-50, -26]) { torch(131.4, z, 0); torch(188.6, z, 0); }
    for (const [x, z] of [[140, -58], [160, -58], [180, -58], [140, -18], [160, -18], [180, -18], [140, -38], [180, -38]]) CI.light(x, 4.5, z, CK.EMBER, 2.6, 28);
    CI.light(168, 3.5, -38, glowC(2.4, 1.3, 0.6), 3.4, 28);
    for (const z of [-62, -14]) CK.banner(r, 160, 9, z < -38 ? -74.9 + 0 : -1.0, z < -38 ? 0 : Math.PI, 3.6, 4);
    for (let i = 0; i < 6; i++) { const lx = X0 + i * CW + CW / 2; CI.light(lx, 3.4, -69, glowC(3, 1.2, 0.6), 1.6, 13); CI.light(lx, 3.4, -6, glowC(3, 1.2, 0.6), 1.6, 13); }
    wallSign(r, 'JAULAS DEL CLAN', 'E', -38, 8.4, 20, 2.4, '#ff8a5a'); wallSign(r, 'EL CONSEJO NO VENDRÁ', 'N', 176, 9.6, 14, 1.2, '#ffb060'); wallSign(r, 'NO DAR DE COMER A LOS CAUTIVOS · SE ACOSTUMBRAN', 'S', 176, 9.6, 20, 1.0, '#ffb060');
    wallSign(r, 'SOLDADOS DEL CONSEJO', 'N', 140, 7.4, 12, 0.9, '#ffd08a'); wallSign(r, 'VISITANTES', 'S', 140, 7.4, 9, 0.9, '#ffd08a');
    // ---------- guardias ----------
    mk({ type: 'guerrero', x: 140, z: -38, yaw: -Math.PI / 2, state: 'patrol', route: [[140, -38, 4], [158, -43, 3], [180, -38, 5], [158, -33, 3]], seed: 7501, name: 'Guardia Dragomir', lines: ['No hables con los cautivos. Se ponen sentimentales.', 'Si alguno pide agua, finge que no lo oyes. Si pide dos, avísame.'] });
    mk({ type: 'guerrero', x: 172, z: -42, yaw: 3, seed: 7502, name: 'Guardiana Svetlana', lines: ['¿Dados? Solo si traes algo que perder.', 'La llave grande es mía. La pequeña también. Y no preguntes por la mediana.'] });
    CI.interact({ pos: V3(gx, 1.2, gz), r: 5, label: () => 'Mirar la mesa de guardia', act: () => say('Un manojo de llaves, cuatro dados de hueso y una jarra medio vacía. La partida va empatada: seis cabras, dos botas y la ración de un cautivo.') });
    CI.interact({ pos: V3(188, 2.6, -38), r: 5, label: () => 'Mirar el tablero de llaves', act: () => say('Doce ganchos, doce llaves, y una etiqueta en cada una con el nombre del dueño de la celda. Una de ellas está colgada del revés: la de la celda libre.') });
    CI.interact({ pos: V3(150, 3.6, -20), r: 6, label: () => 'Mirar la jaula colgante', act: () => say('Una jaula de hierro colgada del techo con un esqueleto dentro. Lleva un letrero atado al cuello: «NO ERA DEL CLAN».') });
  };

  // ======================================================================
  //  CÁMARA DE CULTIVOS
  // ======================================================================
  B.cultivos = function (R, w) {
    const r = R.cultivos, rng = mulberry32(8401), H = r.h, TA = Math.PI * 2, mk = o => CK.npc(w, o);
    const SOIL = '#3a2a1c', LEAF = '#3a7a3a', LEAF2 = '#4a8a2a';
    // suelo de tierra y sendas de piedra
    r.box('deco', r.cx, 0.02, r.cz, r.w - 1.6, 0.04, r.d - 1.6, '#4a4a30', { j: 0.08 });
    for (let x = 113; x <= 140; x += 1.5) r.box('deco', x, 0.06, -95 + Math.sin(x) * 0.1, 1.2, 0.04, 8.8 + (x % 3) * 0.2, '#4a463c', { j: 0.15, ry: x * 0.05 });
    for (let i = 0; i < 26; i++) { const a = i / 26 * TA; r.box('deco', 146 + Math.cos(a) * 6.5, 0.06, -95 + Math.sin(a) * 6.5, 1.8, 0.05, 1.1, '#4a463c', { ry: -a + Math.PI / 2, j: 0.15 }); }
    // ---------- bancales ----------
    function crop(kind, x, z) {
      const y0 = 0.5;
      switch (kind) {
        case 'col': r.sph('deco', x, y0 + 0.28, z, 0.34, '#4a8a3a', { sy: 0.8, j: 0.2 }); r.sph('deco', x, y0 + 0.22, z, 0.44, '#3a6a2a', { sy: 0.45, j: 0.2 }); break;
        case 'zanahoria': r.cone('deco', x, y0 + 0.05, z, 0.1, 0.3, 5, '#e07a28', { rx: Math.PI }); for (let k = 0; k < 3; k++) r.cone('deco', x + (k - 1) * 0.08, y0 + 0.4, z, 0.07, 0.5, 4, LEAF2, { rz: (k - 1) * 0.5, j: 0.2 }); break;
        case 'puerro': r.cyl('deco', x, y0 + 0.3, z, 0.07, 0.07, 0.6, 6, '#e8e8c8'); for (let k = 0; k < 3; k++) r.cone('deco', x, y0 + 0.85, z, 0.12, 0.6, 4, LEAF, { rz: (k - 1) * 0.4, rx: (k - 1) * 0.2, j: 0.2 }); break;
        case 'tomate': r.cyl('deco', x, y0 + 0.6, z, 0.025, 0.025, 1.2, 4, WOOD); for (let k = 0; k < 3; k++) r.sph('deco', x + (k - 1) * 0.12, y0 + 0.4 + k * 0.25, z + 0.1, 0.1, '#c8281a', { j: 0.15 }); r.sph('deco', x, y0 + 0.9, z, 0.22, LEAF, { sy: 0.7 }); break;
        case 'calabaza': r.sph('deco', x, y0 + 0.2, z, 0.38, '#d87a1a', { sy: 0.75, j: 0.18 }); r.cyl('deco', x, y0 + 0.5, z, 0.04, 0.05, 0.14, 5, '#4a5a2a'); for (let k = 0; k < 2; k++) r.sph('deco', x + (k - 0.5) * 0.7, y0 + 0.05, z + (k - 0.5) * 0.3, 0.3, LEAF, { sy: 0.2 }); break;
        case 'maiz': r.cyl('deco', x, y0 + 1.1, z, 0.04, 0.05, 2.2, 5, '#7a9a3a'); for (let k = 0; k < 4; k++) r.cone('deco', x, y0 + 1.0 + k * 0.4, z, 0.1, 0.9, 4, LEAF2, { rz: ((k % 2) * 2 - 1) * 0.9, ry: k, j: 0.2 }); r.cyl('deco', x + 0.07, y0 + 1.4, z, 0.07, 0.06, 0.4, 5, '#d8c040'); break;
        case 'papa': for (let k = 0; k < 4; k++) r.cone('deco', x, y0 + 0.2, z, 0.08, 0.5, 4, LEAF, { rz: (k - 1.5) * 0.6, ry: k * 1.5, j: 0.2 }); r.sph('deco', x, y0 + 0.02, z, 0.12, '#a89060', { sy: 0.7 }); break;
        case 'hongo': { const h = 0.3 + rng() * 0.5; r.cyl('deco', x, y0 + h / 2, z, 0.06, 0.09, h, 6, '#d8d0b0'); r.dome('glow', x, y0 + h, z, 0.2 + rng() * 0.16, CK.TOXIC, { sy: 0.6 }); break; }
        case 'flor': r.cyl('deco', x, y0 + 0.4, z, 0.02, 0.025, 0.8, 4, LEAF); r.sph('glow', x, y0 + 0.85, z, 0.1, pickr(rng, [CK.FIRE, CK.TOXIC, glowC(2.6, 0.6, 1.8), CK.ICE])); break;
      }
    }
    function bed(x0, x1, z, kind, label) {
      r.box('deco', (x0 + x1) / 2, 0.25, z, x1 - x0, 0.5, 2.2, SOIL, { j: 0.1 }); for (const q of [-1, 1]) r.box('deco', (x0 + x1) / 2, 0.3, z + q * 1.15, x1 - x0 + 0.2, 0.6, 0.14, WOOD, { j: 0.12 }); for (const q of [-1, 1]) r.box('deco', q < 0 ? x0 - 0.05 : x1 + 0.05, 0.3, z, 0.14, 0.6, 2.5, WOOD);
      const step = kind === 'maiz' ? 1.1 : kind === 'zanahoria' ? 0.7 : 1.0;
      for (let x = x0 + 0.6; x < x1 - 0.4; x += step) { if (kind === 'maiz' || kind === 'hongo') { crop(kind, x, z - 0.5); crop(kind, x + 0.45, z + 0.5); } else { crop(kind, x, z - 0.5); crop(kind, x + step / 2, z + 0.5); } }
      CI.coll(x0 - 0.1, z - 1.3, x1 + 0.1, z + 1.3);
      if (label) CK.sign(r, label, x0 - 1.2 - 0.0, 1.5, z, Math.PI / 2, 1.8, 0.5, '#ffd08a', 'bold 44px Cinzel,serif');
    }
    bed(121, 141, -108.2, 'col', 'COL'); bed(121, 141, -104.2, 'zanahoria', 'ZANAHORIA'); bed(121, 141, -86.4, 'maiz', 'MAÍZ'); bed(121, 141, -82.4, 'tomate', 'TOMATE');
    bed(143, 150, -108.2, 'calabaza'); bed(143, 150, -104.2, 'puerro'); bed(131, 149, -79.8 + 0.0 - 0.0, 'papa');
    // canales de riego
    for (const z of [-106.2, -84.4]) { r.box('hull', 131, 0.1, z, 20, 0.16, 0.6, IRON2); r.box('glass', 131, 0.19, z, 19.6, 0.05, 0.4, '#4a9ab0'); }
    // zona de hongos luminosos (junto al árbol y la pared sur)
    for (let i = 0; i < 28; i++) { const a = rng() * TA, d = 3.2 + rng() * 2.5; const hx = 146 + Math.cos(a) * d, hz = -95 + Math.sin(a) * d; if (hx > 148 && Math.abs(hz + 95) < 0.2) continue; crop('hongo', hx, hz); }
    for (let i = 0; i < 9; i++) { const hx = 114.6 + rng() * 5, hz = -81 + rng() * 2.4; crop('hongo', hx, hz - 0.0); }
    // ---------- árbol retorcido central ----------
    const tx = 146, tz = -95; let px = tx, pz = tz;
    r.cyl('deco', tx, 0.5, tz, 1.5, 2.1, 1.0, 10, '#2e2018', { j: 0.1 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TA; r.cone('deco', tx + Math.cos(a) * 1.9, 0.5, tz + Math.sin(a) * 1.9, 0.5, 2.6, 5, '#2e2018', { rz: -Math.cos(a) * 1.2, rx: Math.sin(a) * 1.2 }); }
    for (let i = 0; i < 8; i++) { const y = 1.0 + i * 1.3, rad = 1.2 - i * 0.09, ox = Math.sin(i * 0.9) * 0.5, oz = Math.cos(i * 0.9) * 0.5; r.cyl('deco', tx + ox, y + 0.6, tz + oz, rad * 0.9, rad, 1.5, 8, i % 2 ? '#3a2a1e' : '#33241a', { rz: Math.sin(i) * 0.12, rx: Math.cos(i) * 0.12, j: 0.1 }); px = tx + ox; pz = tz + oz; }
    const topY = 11.0;
    for (let i = 0; i < 9; i++) { const a = i / 9 * TA + 0.3, len = 4 + rng() * 2.6, ex = Math.cos(a) * len * 0.8, ez = Math.sin(a) * len * 0.8; r.cyl('deco', px + ex * 0.5, topY - 1.0 + len * 0.18, pz + ez * 0.5, 0.18, 0.34, len, 6, '#33241a', { rz: -Math.cos(a) * 1.15, rx: Math.sin(a) * 1.15, j: 0.1 }); const bx = px + ex, by = topY - 1.0 + len * 0.45, bz = pz + ez; for (let k = 0; k < 3; k++) { const b = a + (k - 1) * 0.5; r.cyl('deco', bx + Math.cos(b) * 0.8, by + 0.6, bz + Math.sin(b) * 0.8, 0.05, 0.12, 1.8, 5, '#33241a', { rz: -Math.cos(b) * 0.9, rx: Math.sin(b) * 0.9 }); r.sph('deco', bx + Math.cos(b) * 1.6, by + 1.1, bz + Math.sin(b) * 1.6, 1.3 + rng() * 0.6, i % 2 ? '#1a3a24' : '#245a2a', { sy: 0.55, j: 0.25, w: 8, h: 5 }); } }
    r.sph('deco', px, topY + 1.2, pz, 2.6, '#1a3a24', { sy: 0.55, j: 0.2, w: 8, h: 5 });
    for (let i = 0; i < 42; i++) { const a = rng() * TA, d = 1.5 + rng() * 6, y = 5 + rng() * 6.5; const fx = tx + Math.cos(a) * d, fz = tz + Math.sin(a) * d; r.cyl('deco', fx, y + 0.5, fz, 0.01, 0.01, 1.0, 3, '#1a2a18'); r.sph('glow', fx, y, fz, 0.11 + rng() * 0.08, i % 5 === 0 ? CK.FIRE : CK.TOXIC); }
    r.tor('deco', tx, 0.2, tz, 2.7, 0.35, '#5a5650', { rx: Math.PI / 2, a: 5, s: 24, j: 0.2 }); CI.collC(tx, tz, 2.1);
    CI.light(tx, 5.5, tz, CK.TOXIC, 6, 42); CI.light(tx, 10.5, tz, glowC(1.2, 2.4, 1.2), 4.5, 50);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TA + 0.8; r.box('deco', tx + Math.cos(a) * 4.3, 0.28, tz + Math.sin(a) * 4.3, 1.8, 0.1, 0.55, WOOD, { ry: -a + Math.PI / 2 }); }
    CK.sign(r, 'EL ÁRBOL DE LA LUZ SOBRANTE', tx - 2.8 + 0.85, 3.4, tz, -Math.PI / 2, 6.5, 0.7, '#9aff9a', 'bold 48px Cinzel,serif');
    CI.interact({ pos: V3(tx, 2, tz + 3.5), r: 6.5, label: () => 'Tocar el árbol retorcido', act: () => say('La corteza está tibia, como si dentro corriera algo vivo. Dicen que lo plantó la primera abuela del Clan, con una semilla que le robó a un jardín del Consejo. Aquí le crece mejor.') });
    // ---------- invernadero de cristal (parcial) ----------
    const gx0 = 152, gx1 = 168.4, gzc = -105.6, GR = 5.0, NB = 4, bay = (gx1 - gx0) / NB;
    r.box('deco', (gx0 + gx1) / 2, 0.06, gzc, gx1 - gx0, 0.12, 10, '#3a4a38', { j: 0.1 });
    for (let b = 0; b <= NB; b++) { const x = gx0 + b * bay; for (let k = 0; k < 11; k++) { const a = (k + 0.5) / 11 * Math.PI, len = Math.PI * GR / 11 + 0.15; r.box('hull', x, Math.sin(a) * GR, gzc + Math.cos(a) * GR, 0.16, 0.16, len, IRON2, { rx: -(a + Math.PI / 2) }); } r.cyl('hull', x, 0.5, gzc - GR, 0.1, 0.12, 1.0, 6, IRON2); r.cyl('hull', x, 0.5, gzc + GR, 0.1, 0.12, 1.0, 6, IRON2); }
    r.box('hull', (gx0 + gx1) / 2, GR + 0.1, gzc, gx1 - gx0, 0.18, 0.18, IRON2);
    for (let b = 0; b < NB; b++) { const x = gx0 + (b + 0.5) * bay; for (let k = 0; k < 11; k++) { if (k === 5 && b === 2) continue; const a = (k + 0.5) / 11 * Math.PI, len = Math.PI * GR / 11; r.box('glass', x, Math.sin(a) * GR, gzc + Math.cos(a) * GR, bay - 0.2, 0.04, len, '#9ad8c8', { rx: -(a + Math.PI / 2) }); } }
    for (const x of [gx0 + 0.3, gx1 - 0.3]) for (let k = 0; k < 5; k++) r.box('glass', x, 0.9 + k * 0.0, gzc - GR + 0.3 + k * 2.0, 0.04, 1.8, 2.0, '#9ad8c8');
    for (const z of [-108.2, -102.6]) {
      r.box('deco', 160.2, 0.35, z, 14.6, 0.7, 1.1, '#3a3a38', { j: 0.08 }); for (let lv = 0; lv < 3; lv++) { const y = 1.2 + lv * 0.9; r.box('hull', 160.2, y, z, 14.6, 0.08, 1.1, IRON2); r.box('glass', 160.2, y + 0.08, z, 14.4, 0.07, 0.8, '#3a8a6a'); r.cyl('hull', 160.2, y - 0.2, z, 0.06, 0.06, 14.4, 5, '#6a4a2a', { rz: Math.PI / 2 }); for (let x = 153.5; x < 167.5; x += 0.9) { if (rng() < 0.82) { crop(rng() < 0.45 ? 'flor' : 'hongo', x, z); } } }
      for (const x of [153, 160.2, 167.5]) r.box('hull', x, 1.7, z, 0.12, 3.4, 1.1, IRON2); CI.coll(152.9, z - 0.6, 167.5, z + 0.6);
    }
    CI.light(160, 4.2, gzc, CK.TOXIC, 5, 28); CI.light(160, 2.0, gzc, glowC(0.9, 2.4, 1.2), 2.4, 14);
    r.cyl('hull', 168.1, 2.5, gzc, 0.45, 0.45, 5, 10, '#8a5a2a'); CI.collC(168.1, gzc, 0.6);
    CK.sign(r, 'CULTIVOS HIDROPÓNICOS · NO TOCAR', 160, 6.3, gzc - 5.4 + 0.85 - 0.85 + 0.2, Math.PI, 11, 0.9, '#9aff9a', 'bold 48px Cinzel,serif');
    // ---------- colmenas ----------
    for (let i = 0; i < 4; i++) {
      const hx = 160.5 + (i % 2) * 3.4, hz = -97.5 + Math.floor(i / 2) * 3.4;
      for (const sx of [-0.45, 0.45]) for (const sz of [-0.4, 0.4]) r.cyl('deco', hx + sx, 0.35, hz + sz, 0.05, 0.06, 0.7, 5, WOOD2);
      for (let k = 0; k < 3; k++) r.box('deco', hx, 0.85 + k * 0.4, hz, 1.1, 0.38, 0.95, k % 2 ? '#c8b070' : '#d8c890', { j: 0.1 }); r.box('deco', hx, 2.1, hz, 1.3, 0.14, 1.15, '#6a4a2c'); r.box('deco', hx, 2.25, hz, 0.9, 0.12, 0.8, '#6a4a2c'); r.box('hull', hx, 0.82, hz + 0.5, 0.6, 0.06, 0.04, '#1a1210');
      for (let k = 0; k < 8; k++) r.sph('glow', hx + (rng() - 0.5) * 1.8, 1.0 + rng() * 1.8, hz + (rng() - 0.5) * 1.8, 0.03, glowC(3, 2.4, 0.4));
      CI.collC(hx, hz, 0.85);
    }
    for (let i = 0; i < 7; i++) { const fx = 158 + rng() * 10, fz = -99.5 + rng() * 8; crop('flor', fx, fz - 0.0); }
    const bees = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(_gS, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 0.4), toneMapped: false })); m.scale.setScalar(0.05); r.extra.add(m); bees.push(m); }
    CI.anim((dt, t) => bees.forEach((m, i) => { const a = t * (1.1 + i * 0.2) + i * 1.7; m.position.set(162 + Math.cos(a) * (1.4 + (i % 3) * 0.6), 1.8 + Math.sin(a * 2.1) * 0.5, -96 + Math.sin(a) * (1.4 + (i % 2) * 0.7)); }));
    r.box('deco', 165.5, 0.6, -90.9, 1.6, 0.9, 0.8, WOOD2); for (let i = 0; i < 3; i++) { r.cyl('glass', 165.0 + i * 0.5, 1.3, -90.9, 0.14, 0.14, 0.35, 8, '#e8b030'); r.cyl('hull', 165.0 + i * 0.5, 1.5, -90.9, 0.1, 0.1, 0.06, 6, WOOD); } CI.coll(164.6, -91.4, 166.4, -90.4);
    CK.sign(r, 'MIEL DEL CLAN · NO ES DE LAS ABEJAS DEL CONSEJO', 164.6, 3.8, -90.65, Math.PI, 8, 0.8, '#ffd070', 'bold 44px Cinzel,serif');
    CI.interact({ pos: V3(162, 1.4, -96), r: 6, label: () => 'Acercarse a las colmenas', act: () => say('Las abejas zumban con un tono más grave que las de otros mundos. Dicen que fabrican una miel que quema la garganta y cura casi todo lo demás.') });
    // ---------- corral y gallinero ----------
    const cx0 = 151.5, cx1 = 168.4, cz0 = -89.4, cz1 = -79.6;
    for (let x = cx0; x <= cx1 + 0.1; x += 1.6) { for (const z of [cz0, cz1]) { r.cyl('deco', x, 0.7, z, 0.08, 0.1, 1.4, 5, WOOD2); } }
    for (let z = cz0; z <= cz1 + 0.1; z += 1.6) { for (const x of [cx0, cx1]) { if (x === cx0 && z > -87.5 && z < -81.6) continue; r.cyl('deco', x, 0.7, z, 0.08, 0.1, 1.4, 5, WOOD2); } }
    for (const y of [0.45, 1.05]) { for (const z of [cz0, cz1]) r.box('deco', (cx0 + cx1) / 2, y, z, cx1 - cx0, 0.09, 0.08, WOOD, { j: 0.1 }); r.box('deco', cx1, y, (cz0 + cz1) / 2, 0.08, 0.09, cz1 - cz0, WOOD, { j: 0.1 }); r.box('deco', cx0, y, (cz0 + -87.5) / 2, 0.08, 0.09, -87.5 - cz0, WOOD, { j: 0.1 }); r.box('deco', cx0, y, (-81.6 + cz1) / 2, 0.08, 0.09, cz1 + 81.6, WOOD, { j: 0.1 }); }
    CI.coll(cx0 - 0.2, cz0 - 0.2, cx1 + 0.2, cz0 + 0.2); CI.coll(cx0 - 0.2, cz1 - 0.2, cx1 + 0.2, cz1 + 0.2); CI.coll(cx1 - 0.2, cz0, cx1 + 0.2, cz1); CI.coll(cx0 - 0.2, cz0, cx0 + 0.2, -87.5); CI.coll(cx0 - 0.2, -81.6, cx0 + 0.2, cz1);
    r.cyl('deco', (cx0 + cx1) / 2 - 5, 0.01, (cz0 + cz1) / 2, 6.5, 6.5, 0.05, 16, '#6a5030', { j: 0.15 });
    // casita del gallinero
    const kx = 165.6, kz = -87.2;
    r.box('deco', kx, 1.0, kz, 3.2, 2.0, 2.4, '#5a3a22', { j: 0.1 }); r.box('deco', kx, 2.25, kz, 3.8, 0.12, 3.0, '#3a2a22', { rz: 0.0, j: 0.2 }); r.box('deco', kx - 0.9, 2.5, kz, 2.2, 0.12, 3.0, '#4a3a2e', { rz: 0.5 }); r.box('deco', kx + 0.9, 2.5, kz, 2.2, 0.12, 3.0, '#4a3a2e', { rz: -0.5 });
    r.box('hull', kx - 1.0, 0.5, kz + 1.21, 0.8, 0.9, 0.05, '#1a1210'); r.box('glow', kx + 0.3, 1.2, kz + 1.21, 0.5, 0.4, 0.04, glowC(2.6, 1.4, 0.5)); r.box('deco', kx - 1.0, 0.1, kz + 1.7, 0.7, 0.08, 0.9, WOOD, { rx: 0.3 }); CI.coll(kx - 1.8, kz - 1.3, kx + 1.8, kz + 1.3);
    for (let i = 0; i < 3; i++) r.cone('deco', 153 + i * 1.0, 0.2, -80.6, 0.4, 0.5, 6, '#c8a850', { j: 0.2 }); r.box('deco', 157, 0.25, -88.6, 2.2, 0.35, 0.5, WOOD2); r.box('glass', 157, 0.4, -88.6, 2.0, 0.06, 0.34, '#4a9ab0');
    const hens = [[154, -85], [158.5, -87], [160, -83], [156, -81.2], [162.8, -84.5], [163.5, -81], [159.5, -88.4]];
    hens.forEach((h, i) => critter(r, h[0], 0.02, h[1], 0.85, ['#c8a070', '#a85a3a', '#e8e0d0', '#6a5a4a'][i % 4], { yaw: rng() * TA, beak: true, hop: 0.07, sp: 3 + rng() * 2, turn: 0.8 }));
    critter(r, 154.5, 0.02, -82.5, 1.5, '#8a8078', { yaw: 2, hop: 0.03, sp: 1.6, turn: 0.5, c2: '#e8e0d0' }); critter(r, 161, 0.02, -86, 1.4, '#6a5a50', { yaw: 4, hop: 0.03, sp: 1.4, turn: 0.5, c2: '#a89870' });
    CK.sign(r, 'GALLINERO Y CABRAS', 160, 2.8, cz1 + 0.55, Math.PI, 6, 0.7, '#ffd08a', 'bold 46px Cinzel,serif');
    CI.interact({ pos: V3(158, 1, -85), r: 7, label: () => 'Mirar el corral', act: () => say('Gallinas de tres especies y una cabra que no es de ningún planeta conocido. Todas ponen huevos, o eso dicen. La cabra, de momento, solo juzga.') });
    // ---------- cubas, tuberías, mesas de selección, cestas ----------
    for (let i = 0; i < 3; i++) { const x = 115.6, z = -109 + i * 3.0; r.cyl('hull', x, 2.2, z, 1.2, 1.25, 4.4, 14, i === 1 ? '#6a4a2a' : '#8a5a2a'); for (const y of [0.5, 2.2, 3.9]) r.tor('hull', x, y, z, 1.25, 0.06, IRON2, { rx: Math.PI / 2, a: 4, s: 18 }); r.cyl('hull', x, 4.5, z, 1.1, 1.1, 0.2, 14, IRON2); r.cyl('glow', x, 4.62, z, 0.5, 0.5, 0.04, 10, i === 1 ? CK.TOXIC : glowC(0.4, 1.6, 2.4)); CI.collC(x, z, 1.35); }
    for (const [yy, off] of [[6.5, 0], [8.0, 1]]) { r.cyl('hull', 141, yy, -110.7, 0.2, 0.2, 56, 8, IRON2, { rz: Math.PI / 2 }); for (let x = 117; x < 168; x += 7) { r.tor('hull', x, yy, -110.7, 0.26, 0.05, RUST, { ry: Math.PI / 2, a: 4, s: 10 }); if (off === 0) { r.cyl('hull', x + 1, yy / 2, -110.7, 0.1, 0.1, yy, 6, IRON2); r.sph('glow', x + 1, yy / 2 + 0.6, -110.5, 0.08, CK.EMBER); } } }
    for (let z = -108; z <= -82; z += 7) { r.cyl('hull', 168.6, 8, z, 0.3, 0.3, 16, 8, IRON2); for (const y of [2, 6, 10, 14]) r.tor('hull', 168.6, y, z, 0.34, 0.06, RUST, { rx: Math.PI / 2, a: 4, s: 10 }); }
    for (let i = 0; i < 24; i++) { const side = i % 3, x = 114 + rng() * 54, y = 12 + rng() * 6.5; const z = side === 0 ? -110.7 : side === 1 ? -79.4 : -110.6; const len = 3 + rng() * 5; r.cyl('deco', x, y - len / 2, z, 0.025, 0.03, len, 3, '#1a3a1a'); for (let k = 0; k < 4; k++) r.sph('deco', x + (rng() - 0.5) * 0.4, y - rng() * len, z + (side === 1 ? -0.1 : 0.1), 0.22 + rng() * 0.15, k % 2 ? '#2a5a2a' : '#3a7a3a', { sy: 0.6, j: 0.2, w: 6, h: 4 }); }
    for (const x of [143.5, 148.0]) { P.table(r, x, -83.2, 3.2, 1.3, { top: '#7a5a38' }); for (let i = 0; i < 4; i++) { r.sph('deco', x - 1.0 + i * 0.6, 1.0, -83.2 + (i % 2) * 0.2, 0.18, ['#c8281a', '#d87a1a', '#4a8a3a', '#a89060'][i], { j: 0.15 }); } r.cyl('deco', x + 1.0, 1.15, -83.4, 0.3, 0.26, 0.4, 10, '#9a7a48'); }
    for (const [x, z] of [[118, -101.6], [119, -88.4], [142, -88.5], [150, -100.5], [113.8, -85], [113.8, -105]]) { r.cyl('deco', x, 0.28, z, 0.34, 0.26, 0.56, 10, '#9a7a48', { j: 0.15 }); r.tor('deco', x, 0.55, z, 0.32, 0.03, '#7a5a38', { rx: Math.PI / 2, a: 4, s: 12 }); for (let k = 0; k < 3; k++) r.sph('deco', x + (k - 1) * 0.12, 0.6, z, 0.12, ['#c8281a', '#4a8a3a', '#d87a1a'][k], { j: 0.15 }); }
    for (const [x, z] of [[114.5, -88], [114.5, -102]]) { P.lantern(r, x, 3.6, z, { light: true, i: 2.6, d: 22 }); r.cyl('deco', x, 1.8, z, 0.06, 0.08, 3.6, 5, WOOD2); }
    CI.light(128, 6, -82, CK.PALE, 3.2, 34); CI.light(128, 6, -108, CK.PALE, 3.2, 34); CI.light(158, 7, -86, CK.FIRE, 2.4, 28); CI.light(118, 5, -95, CK.TOXIC, 2.2, 28);
    for (const z of [-111.0]) CK.banner(r, 135, 13, z, 0, 3.4, 7);
    CK.banner(r, 150, 13, -79.0, Math.PI, 3.4, 7); CK.emblem(r, 168.9, 14, -95, -Math.PI / 2, 5);
    wallSign(r, 'CÁMARA DE CULTIVOS', 'W', -95, 11.2, 14, 1.6, '#9aff9a'); wallSign(r, 'LO QUE NO SE ROBA, SE SIEMBRA', 'S', 130, 10.4, 20, 1.3, '#c8ffa8'); wallSign(r, 'AQUÍ NO HAY CONSEJO QUE TE ARRANQUE LAS RAÍCES', 'N', 144, 12.4, 22, 1.2, '#c8ffa8');
    // ---------- jardineros ----------
    mk({ type: 'civil', x: 124, z: -95, yaw: 1.5, state: 'wander', area: [115, -99.5, 133, -90.5], seed: 8501, speed: 0.85, name: 'Hortelana Zora', lines: ['No pises las raíces. Ni las zanahorias. Ni a mí.', 'Con estos tomates dimos de comer a un clan entero. Y a la visita, aunque no lo merezca.'] });
    mk({ type: 'civil', x: 133, z: -92, yaw: 3, state: 'wander', area: [131, -102, 156, -88], seed: 8502, speed: 0.85, name: 'Hortelano Bogdan', lines: ['El árbol del centro no da frutas: da luz. Y dolor de espalda a quien lo poda.', 'Aquí abajo no hay sol. Ponemos la luz que robamos.'] });
    mk({ type: 'exilio', x: 146, z: -85, yaw: 2, state: 'wander', area: [141, -89, 150, -80.5], seed: 8503, speed: 0.8, name: 'Apicultor Syl', lines: ['Las abejas no distinguen razas ni clanes. Son las mejores ciudadanas de la nave.', 'Cuando llegué aquí temblaba. Ahora, solo cuando la reina me mira.'] });
  };
})();







