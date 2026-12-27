/* ============================================================
   NINPHADORAH — clan_base.js
   CAMPAMENTOS DEL CLAN SERTITNIEV en los planetas: empalizada de
   troncos con pinchos, tótem-puerta con cráneos, hoguera central,
   casa larga, tiendas de piel, torres de vigía, yunque, perchas de
   armas, un saqueador posado, y su gente (guerreros que patrullan,
   capitán, herrero y cocinero). Se integran en world.js / life.js
   por parcheo, igual que las bases del Consejo, pero aparecen solo en
   ~1 de cada 4 aldeas y a más distancia. (Sin mecánicas todavía.)
   ============================================================ */
'use strict';

G.clanBase = (function () {
  const B = {}, CM = G.cm, K = G.clan; let MATS = null;
  const PAL = { wood: '#5a3a22', wood2: '#3e2818', iron: '#3a3634', iron2: '#241a18', rust: '#a8461e', bone: '#e8dcc0', fur: '#6a5a48', fur2: '#8a7a64', red: '#8a1810', dark: '#120e0e', clay: '#6a5240', ash: '#4a423a', steel: '#8a8078' };
  const glowC = (r, g, b) => new THREE.Color(r, g, b);
  const FIRE = glowC(3.2, 1.5, 0.45), EMBER = glowC(3.0, 0.55, 0.25);
  function mats() {
    return MATS || (MATS = {
      hull: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.2 }),
      wood: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }),
      deco: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
      bone: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      dark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.5 })
    });
  }
  const wrap = a => { a = a % TAU; if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; };
  const NW = 26;   // tramos de empalizada

  // ---------- emplazamiento ----------
  B.site = function (w, v, opts) {
    opts = opts || {}; const rng = mulberry32(((v.seed | 0) ^ 0x3c9d51) >>> 0); if (!opts.force && rng() > 0.27) return null;   // ~1 de cada 4 aldeas; war.js lo fuerza en planetas del Clan o en guerra
    let best = null, bs = 1e9;
    for (let t = 0; t < 36; t++) {
      const a = rng() * TAU, d = 150 + rng() * 80, x = v.cx + Math.cos(a) * d, z = v.cz + Math.sin(a) * d, h0 = w.rawHeight(x, z);
      if (h0 < w.maxWater + 1.5 || h0 < w.lavaLevel + 2) continue; if (w.cfg.abyss != null && h0 < -60) continue;
      if (v.base && Math.hypot(x - v.base.x, z - v.base.z) < (opts.minDist || 90)) continue;
      let ok = true, mn = h0, mx = h0; for (let k = 0; k < 8; k++) { const hh = w.rawHeight(x + Math.cos(k * 0.785) * 26, z + Math.sin(k * 0.785) * 26); if (hh < w.maxWater + 0.8 || hh < w.lavaLevel + 1.5 || (w.cfg.abyss != null && hh < -60)) ok = false; mn = Math.min(mn, hh); mx = Math.max(mx, hh); }
      if (!ok || mx - mn > 45) continue; if (mx - mn < bs) { bs = mx - mn; best = { x, z, h0, d }; if (bs < 6) break; }
    }
    if (!best) return null; const x = best.x, z = best.z, yaw = Math.atan2(v.cx - x, v.cz - z), b = { x, z, h: best.h0, yaw, v, id: 'clan_' + v.id, colls: [], routes: [] };
    const c = Math.cos(yaw), s = Math.sin(yaw), W = (lx, lz) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c });
    b.W = W; const add = (lx, lz, r, part) => { const p = W(lx, lz); b.colls.push({ x: p.x, z: p.z, r, r0: r, part }); };
    for (let i = 0; i < NW; i++) { const an = i / NW * TAU, lx = Math.sin(an) * 22, lz = Math.cos(an) * 22; if (Math.abs(wrap(an)) < 0.3) continue; add(lx, lz, 1.8, 'wall' + ((i / 5) | 0)); }
    add(0, 0, 2.6, 'hearth'); add(-10, -9, 6.2, 'hall'); add(12, -4, 2.4, 'tents'); add(8, -12, 2.4, 'tents'); add(-12, 8, 1.8, 'towerL'); add(12, 10, 1.8, 'towerR'); add(14, -15, 5.4, 'pad'); add(-3, -17, 1.6, 'props'); add(5, 7, 1.0, 'props');
    b.routes = [[[-9, 15], [9, 15], [10, 6], [-10, 6]], [[-16, 2], [-16, -14], [-4, -19], [6, -19], [16, -8]], [[0, 25], [0, 31], [-7, 31], [7, 31]]].map(r => r.map(p => { const q = W(p[0], p[1]); return [q.x, q.z, 1.8]; }));
    return b;
  };

  // ---------- geometría ----------
  B.build = function (b, w) {
    if (b.group) return b.group; const M = mats(), parts = {}, P = n => parts[n] || (parts[n] = new CM.Batch()); let bt;
    const rng = mulberry32(((b.x * 31 + b.z * 17) | 0) ^ 0x7ac3);
    // suelo de tierra pisada
    bt = P('base'); bt.cyl('deco', 0, 0.06, 0, 24, 24.4, 0.12, 36, PAL.clay); bt.cyl('deco', 0, 0.12, 0, 11, 11.4, 0.06, 24, PAL.ash); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; bt.box('deco', Math.cos(a) * 15, 0.1, Math.sin(a) * 15, 3, 0.04, 1.4, '#3a2e24', { ry: a, j: 0.3 }); }
    // empalizada: troncos aguzados, atados con cuerda y cráneos
    for (let i = 0; i < NW; i++) {
      const an = i / NW * TAU, nx = Math.sin(an), nz = Math.cos(an); if (Math.abs(wrap(an)) < 0.3) continue; const len = TAU * 22 / NW * 1.03, bt = P('wall' + ((i / 5) | 0));
      bt.box('wood', nx * 22, 2.0, nz * 22, 0.9, 4.0, len, i % 2 ? PAL.wood : PAL.wood2, { ry: an, j: 0.12 });
      for (let k = 0; k < 4; k++) { const off = (k - 1.5) * len / 4, px = nx * 22 + Math.cos(an) * off, pz = nz * 22 - Math.sin(an) * off, hh = 4.8 + (((i * 7 + k * 3) % 5) * 0.25); bt.cyl('wood', px, hh / 2 + 0.3, pz, 0.28, 0.34, hh, 6, k % 2 ? PAL.wood : PAL.wood2, { j: 0.15 }); bt.cone('wood', px, hh + 0.65, pz, 0.34, 1.3, 6, PAL.wood2); }
      bt.box('dark', nx * 21.5, 2.6, nz * 21.5, 0.2, 0.22, len, PAL.iron, { ry: an }); if (i % 4 === 0) { bt.sph('bone', nx * 21.4, 3.2, nz * 21.4, 0.26, PAL.bone, { sy: 1.1 }); bt.box('glow', nx * 21.2, 3.28, nz * 21.2, 0.3, 0.07, 0.08, EMBER, { ry: an }); }
    }
    // tótem-puerta: dos postes altos con cráneos, viga, estandartes, emblema
    bt = P('gate');
    for (const s of [-1, 1]) {
      bt.cyl('wood', s * 4.6, 5, 22, 0.55, 0.65, 10, 8, PAL.wood2); for (let k = 0; k < 4; k++) { bt.sph('bone', s * 4.6, 2.2 + k * 1.9, 22.55, 0.42, PAL.bone, { sy: 1.1 }); bt.box('glow', s * 4.6 - 0.14, 2.28 + k * 1.9, 22.95, 0.14, 0.09, 0.05, EMBER); bt.box('glow', s * 4.6 + 0.14, 2.28 + k * 1.9, 22.95, 0.14, 0.09, 0.05, EMBER); bt.box('dark', s * 4.6, 1.6 + k * 1.9, 22.7, 1.2, 0.1, 0.1, PAL.iron); }
      for (const q of [-1, 1]) bt.cone('bone', s * 4.6 + q * 0.7, 10.2, 22, 0.22, 2.0, 5, PAL.bone, { rz: -q * 0.7 }); bt.cone('bone', s * 4.6, 11.2, 22, 0.4, 2.2, 5, PAL.bone);
      bt.cyl('wood', s * 7.8, 5.5, 23.5, 0.1, 0.14, 11, 5, PAL.iron2); bt.box('deco', s * 7.8, 8.3, 23.55, 0.06, 3.6, 2.2, PAL.red, { j: 0.1 }); for (let k = 0; k < 4; k++) bt.box('deco', s * 7.8, 6.2 - 0.0, 23.55 - 0.9 + k * 0.6, 0.05, 1.2 + (k % 2) * 0.5, 0.45, PAL.red);
    }
    bt.box('wood', 0, 9.4, 22, 11.4, 0.9, 1.0, PAL.wood2); bt.box('dark', 0, 8.9, 22.1, 10, 0.2, 0.2, PAL.iron); for (let k = 0; k < 6; k++) bt.cone('wood', -4.4 + k * 1.76, 10.4, 22, 0.3, 1.4, 5, PAL.wood2); bt.box('glow', 0, 0.2, 22.6, 8, 0.06, 0.6, FIRE);
    // hoguera central con foso de piedra, troncos en cruz y asadores
    bt = P('hearth');
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; bt.sph('hull', Math.cos(a) * 3.1, 0.35, Math.sin(a) * 3.1, 0.62, i % 2 ? '#5a5650' : '#46423e', { sy: 0.7, j: 0.2 }); }
    bt.cyl('glow', 0, 0.3, 0, 2.5, 2.5, 0.1, 14, glowC(2.0, 0.6, 0.2)); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; bt.cyl('wood', Math.cos(a) * 0.9, 0.7, Math.sin(a) * 0.9, 0.2, 0.22, 2.6, 6, PAL.wood2, { rz: Math.cos(a) * 0.9, rx: Math.sin(a) * 0.9 }); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; bt.cone('glow', Math.cos(a) * 0.5, 1.5 + (i % 2) * 0.3, Math.sin(a) * 0.5, 0.45, 1.8 + (i % 3) * 0.5, 5, FIRE); }
    for (const s of [-1, 1]) { bt.cyl('dark', s * 3.4, 1.4, 0, 0.08, 0.1, 2.8, 5, PAL.iron); } bt.box('dark', 0, 2.7, 0, 6.8, 0.1, 0.1, PAL.iron); bt.cyl('bone', 0, 2.5, 0, 0.2, 0.2, 1.4, 6, PAL.bone, { rz: Math.PI / 2 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5; bt.box('wood', Math.cos(a) * 5.6, 0.35, Math.sin(a) * 5.6, 2.6, 0.4, 0.6, PAL.wood2, { ry: -a + Math.PI / 2, j: 0.1 }); bt.box('deco', Math.cos(a) * 5.6, 0.58, Math.sin(a) * 5.6, 2.0, 0.07, 0.5, PAL.fur, { ry: -a + Math.PI / 2 }); }
    // casa larga con tejado a dos aguas, cuernos en el gablete y chimenea de humo
    bt = P('hall');
    const hx = -10, hz = -9, hyaw = 0.3, hc = Math.cos(hyaw), hs = Math.sin(hyaw);
    bt.box('wood', hx, 1.9, hz, 12, 3.8, 6, PAL.wood2, { ry: hyaw, j: 0.08 }); for (let k = 0; k < 7; k++) bt.box('dark', hx + (k - 3) * 1.8 * hc, 1.9, hz - (k - 3) * 1.8 * hs, 0.14, 3.9, 6.2, PAL.iron, { ry: hyaw });
    for (const sd of [-1, 1]) bt.box('wood', hx - hs * sd * 1.7, 5.2, hz - hc * sd * 1.7, 12.6, 0.4, 4.2, PAL.wood, { ry: hyaw, rx: sd * 0.62, j: 0.06 });
    for (const sd of [-1, 1]) { bt.cone('bone', hx + hc * sd * 6.3, 7.4, hz - hs * sd * 6.3, 0.2, 2.4, 5, PAL.bone, { rz: -sd * 0.5 }); }
    bt.box('glow', hx + hs * 3.05, 1.5, hz + hc * 3.05, 1.8, 2.6, 0.08, FIRE, { ry: hyaw }); bt.cyl('hull', hx - hc * 4, 7, hz + hs * 4, 0.5, 0.6, 2.4, 8, PAL.iron2); bt.cyl('glow', hx - hc * 4, 8.25, hz + hs * 4, 0.42, 0.42, 0.08, 8, EMBER);
    // tiendas de piel con franja roja y poste de cuernos
    bt = P('tents');
    for (const [tx, tz, tc] of [[12, -4, PAL.fur], [8, -12, PAL.fur2]]) { bt.cone('deco', tx, 2.2, tz, 2.6, 4.4, 8, tc, { j: 0.12 }); bt.cyl('deco', tx, 0.9, tz, 2.6, 2.6, 1.8, 8, tc, { j: 0.12 }); bt.cyl('deco', tx, 2.9, tz, 1.4, 1.5, 0.22, 8, PAL.red); bt.cone('wood', tx, 5.0, tz, 0.08, 1.2, 4, PAL.wood2); bt.box('dark', tx, 0.8, tz + 2.5, 0.9, 1.5, 0.1, '#0a0806'); bt.cone('bone', tx - 0.25, 5.6, tz, 0.1, 0.7, 4, PAL.bone, { rz: 0.5 }); bt.cone('bone', tx + 0.25, 5.6, tz, 0.1, 0.7, 4, PAL.bone, { rz: -0.5 }); }
    // torres de vigía de troncos atados
    for (const s of [-1, 1]) { bt = P(s < 0 ? 'towerL' : 'towerR'); const x = s * 12, z = s < 0 ? 8 : 10; for (const a of [-1, 1]) for (const c of [-1, 1]) bt.cyl('wood', x + a * 1.3, 4.4, z + c * 1.3, 0.22, 0.3, 8.8, 6, PAL.wood2, { rx: c * 0.04, rz: -a * 0.04 }); bt.box('wood', x, 8.9, z, 3.8, 0.3, 3.8, PAL.wood); for (const q of [-1, 1]) { bt.box('wood', x, 9.6, z + q * 1.9, 3.8, 1.0, 0.16, PAL.wood2); bt.box('wood', x + q * 1.9, 9.6, z, 0.16, 1.0, 3.8, PAL.wood2); } bt.cone('wood', x, 11.6, z, 2.8, 2.0, 4, PAL.wood2, { ry: Math.PI / 4 }); bt.cyl('dark', x + 1.6, 10.4, z + 1.6, 0.05, 0.05, 1.8, 4, PAL.iron); bt.sph('glow', x + 1.6, 11.4, z + 1.6, 0.34, FIRE); for (let k = 0; k < 6; k++) bt.box('wood', x - 1.45, 0.9 + k * 1.3, z, 0.1, 0.1, 1.3, PAL.wood, { rz: 0 }); }
    // saqueador posado en su plataforma de barro
    bt = P('pad'); bt.cyl('deco', 14, 0.1, -15, 6.4, 6.6, 0.18, 24, PAL.clay); bt.tor('glow', 14, 0.2, -15, 6.1, 0.1, FIRE, { rx: Math.PI / 2, a: 4, s: 40 });
    // herrería, perchas de armas, cajas, barriles, poste de trofeos
    bt = P('props');
    bt.box('wood', -3, 0.45, -17, 1.6, 0.9, 1.0, PAL.wood2); bt.box('dark', -3, 1.05, -17, 1.4, 0.3, 0.7, PAL.iron); bt.cone('dark', -2.0, 1.1, -17, 0.2, 0.7, 4, PAL.iron, { rz: Math.PI / 2 }); bt.box('glow', -5.5, 0.5, -17, 1.0, 0.8, 0.9, glowC(2.6, 0.9, 0.3)); bt.box('hull', -5.5, 0.5, -17, 1.4, 1.1, 1.3, PAL.ash);
    for (let i = 0; i < 3; i++) { const x = 4 + i * 1.8, z = -17; bt.box('wood', x, 1.0, z, 1.5, 0.12, 0.12, PAL.wood2); for (let k = 0; k < 3; k++) { bt.box('wood', x - 0.5 + k * 0.5, 1.3, z, 0.05, 1.2, 0.05, PAL.wood); bt.box('hull', x - 0.5 + k * 0.5, 1.85, z, 0.3, 0.24, 0.05, PAL.steel); } for (const q of [-1, 1]) bt.box('wood', x + q * 0.74, 0.8, z, 0.12, 1.6, 0.12, PAL.wood2); }
    for (let i = 0; i < 7; i++) { const a = -1.5 + i * 0.3, r = 16.5; if (i % 2) bt.cyl('wood', Math.sin(a) * r - 6, 0.5, -Math.cos(a) * r * 0.9 - 4, 0.38, 0.38, 1.0, 8, PAL.wood2); else bt.box('wood', Math.sin(a) * r - 6, 0.55, -Math.cos(a) * r * 0.9 - 4, 1.1, 1.1, 1.1, PAL.wood, { ry: a, j: 0.12 }); }
    bt.cyl('wood', 6, 2.4, 6, 0.2, 0.25, 4.8, 6, PAL.wood2); bt.box('wood', 6, 4.3, 6, 1.6, 0.14, 0.14, PAL.wood2); bt.sph('bone', 5.4, 3.7, 6.2, 0.2, PAL.bone, { sy: 1.1 }); bt.sph('bone', 6.6, 3.7, 6.2, 0.2, PAL.bone, { sy: 1.1 }); bt.cyl('hull', 6, 3.0, 6.3, 0.26, 0.2, 0.34, 8, '#3a5a9a'); bt.sph('hull', 6, 3.2, 6.3, 0.34, '#3a5a9a', { sy: 0.85 });   // casco azul del Consejo como trofeo
    // cuerdas de tendedero con pieles y banderines
    for (let i = 0; i < 9; i++) { const a = 1.0 + i * 0.4; bt.box('deco', Math.sin(a) * 19.4, 3.6, Math.cos(a) * 19.4, 0.5, 0.7, 0.04, i % 2 ? PAL.red : PAL.fur2, { ry: a }); }
    // construir cada parte por separado (para poder destruirlas más adelante)
    const g = new THREE.Group(), PART = { hearth: [0, 0, 6], hall: [-10, -9, 8], tents: [10, -8, 6], towerL: [-12, 8, 3.5], towerR: [12, 10, 3.5], pad: [14, -15, 8], props: [0, -10, 20], gate: [0, 22, 8] };
    for (let k = 0; k < 6; k++) { const an = (k * 5 + 2) / NW * TAU; PART['wall' + k] = [Math.sin(an) * 22, Math.cos(an) * 22, 9]; }
    b.parts = {};
    for (const n in parts) { const o = parts[n].build(M, { hull: 4, wood: 3, deco: 4, glow: 5, dark: 4, bone: 4 }); g.add(o); if (PART[n]) b.parts[n] = { obj: o, cx: PART[n][0], cz: PART[n][1], r: PART[n][2], hp: 30 }; }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    // rótulo y emblemas
    const gateG = b.parts.gate.obj, hallG = b.parts.hall.obj;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.3), new THREE.MeshBasicMaterial({ map: G.council.textTexture('CAMPAMENTO SERTITNIEV', '#ffb060', 1024, 130, 'bold 80px Orbitron,sans-serif'), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })); sign.position.set(0, 7.6, 22.7); gateG.add(sign);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), G.clanInt.emblemMat()); e.position.set(s * 7.8, 8.4, 23.62); gateG.add(e); }
    const e2 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), G.clanInt.emblemMat()); e2.position.set(-10 + Math.sin(0.3) * 3.12, 3.6, -9 + Math.cos(0.3) * 3.12); e2.rotation.y = 0.3; hallG.add(e2);
    const raider = G.clanShip.buildRaider(1.0, 'raider'); raider.position.set(14, 1.3, -15); raider.rotation.y = 0.9; b.parts.pad.obj.add(raider);
    b.group = g; return g;
  };

  // ---------- gente del campamento ----------
  B.manage = function (life, f) {
    const w = life.w; if (!w.def || !w.def.species || w.cfg.noVillage) return; life.clanFolk = life.clanFolk || []; life.clanMap = life.clanMap || new Map();
    const ci = Math.floor(f.x / VC), cj = Math.floor(f.z / VC);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const v = w.villageAt(ci + i, cj + j); if (!v || !v.clan) continue; const b = v.clan, d = Math.hypot(f.x - b.x, f.z - b.z);
      if (d < 300 && !life.clanMap.has(b.id)) {
        const list = [], rng = mulberry32(((v.seed | 0) ^ 0x44f1) >>> 0), CN = G.cnpc;
        const defs = [['capitan', null, [0, 3]], ['guerrero', 0, null], ['guerrero', 1, null], ['guerrero', 2, null], ['guerrero', 1, null], ['herrero', null, [-4, -15]], ['civil', null, [2, 2]], ['civil', null, [-2, -3]]];
        defs.forEach(([type, ri, at], k) => {
          const seed = (rng() * 1e9) | 0, r2 = mulberry32(seed), role = { capitan: 'clancapitan', guerrero: 'clanguerrero', herrero: 'clanherrero', civil: 'adulto' }[type];
          const spec = type === 'capitan' ? K.captainSpec(r2) : type === 'guerrero' ? K.warriorSpec(r2) : type === 'herrero' ? K.smithSpec(r2) : K.civilSpec(r2), lk = { capitan: 'clancapitan', guerrero: 'clanguerrero', herrero: 'clanherrero', civil: 'clancivil' }[type];
          const route = ri != null ? b.routes[ri % 3] : null, p0 = route ? { x: route[(k * 2) % route.length][0], z: route[(k * 2) % route.length][1] } : b.W(at[0], at[1]);
          const n = new CN.CN(w, { kind: 'civ', role, spec, x: p0.x, y: w.heightAt(p0.x, p0.z), z: p0.z, yaw: b.yaw, route, seed, name: (K.TITLES[lk] ? K.TITLES[lk] + ' ' : '') + K.makeName(r2), state: route ? 'patrol' : (type === 'civil' ? 'wander' : 'idle'), area: type === 'civil' ? (() => { const a = b.W(-8, 8), c = b.W(8, -8); return [Math.min(a.x, c.x), Math.min(a.z, c.z), Math.max(a.x, c.x), Math.max(a.z, c.z)]; })() : null, lines: K.LINES[lk] });
          n.clanCamp = b; n.clanType = type; n.untouchable = true; list.push(n); life.clanFolk.push(n);
          const it = { pos: new THREE.Vector3(), r: 4.2, track: n, enabled: () => !n.dead && n.mesh.visible, label: () => 'Hablar con ' + n.name + ' (Clan Sertitniev)', act: () => n.talk() }; n._it = it; (w.interacts = w.interacts || []).push(it);
        });
        life.clanMap.set(b.id, { b, list });
      }
    }
    for (const [id, e] of life.clanMap) { if (Math.hypot(f.x - e.b.x, f.z - e.b.z) > 480) { e.list.forEach(n => { n.dispose(); const k = life.clanFolk.indexOf(n); if (k >= 0) life.clanFolk.splice(k, 1); const ii = (w.interacts || []).indexOf(n._it); if (ii >= 0) w.interacts.splice(ii, 1); }); life.clanMap.delete(id); } }
  };
  B.updateFolk = function (life, dt) {
    if (!life.clanFolk) return; const P = G.player, pp = P.where === 'outside' ? P.worldPos : null;
    for (const n of life.clanFolk) { n.update(dt, life.t, pp, pp ? Math.hypot(pp.x - n.pos.x, pp.z - n.pos.z) : 999); n._it.pos.set(n.pos.x, n.pos.y + n.H * 0.6, n.pos.z); }
  };

  // ---------- parches a world.js / life.js (se encadenan sobre los de las bases del Consejo) ----------
  B.install = function () {
    const W = G.World.prototype, L = G.Life.prototype;
    const mv = W.makeVillage; W.makeVillage = function (ci, cj, cx, cz, h0, rng) { const v = mv.call(this, ci, cj, cx, cz, h0, rng); if (!this.cfg.noVillage) v.clan = B.site(this, v) || null; return v; };
    const hh = W.heightAt; W.heightAt = function (x, z) {
      let h = hh.call(this, x, z); const ci = Math.floor(x / VC), cj = Math.floor(z / VC);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = this.villageAt(ci + i, cj + j); if (!v || !v.clan) continue; const b = v.clan, d2 = Math.hypot(x - b.x, z - b.z); if (d2 < 52) h = lerp(h, b.h, smooth(52, 28, d2)); }
      return h;
    };
    const pc = W.populateChunk; W.populateChunk = function (grp, cx, cz, lod, ox, oz) {
      pc.call(this, grp, cx, cz, lod, ox, oz); if (this.cfg.noVillage) return;
      const ci = Math.floor((ox + CS / 2) / VC), cj = Math.floor((oz + CS / 2) / VC); const seen = [];
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = this.villageAt(ci + i, cj + j); if (!v || !v.clan || seen.includes(v)) continue; seen.push(v); const b = v.clan; if (b.x >= ox && b.x < ox + CS && b.z >= oz && b.z < oz + CS) { const g = B.build(b, this); g.position.set(b.x - ox, b.h, b.z - oz); g.rotation.y = b.yaw; grp.add(g); this.clanList = this.clanList || []; if (!this.clanList.includes(b)) this.clanList.push(b); } }
    };
    const cl = W.collide; W.collide = function (x, z, r) {
      const o = cl.call(this, x, z, r); x = o.x; z = o.z; const bl = this.clanList; if (bl) for (const b of bl) { if (Math.abs(x - b.x) > 40 || Math.abs(z - b.z) > 40) continue; for (const c of b.colls) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { x = c.x + dx / d * m; z = c.z + dz / d * m; } } }
      return { x, z };
    };
    const mg = L.manage; L.manage = function (f) { mg.call(this, f); B.manage(this, f); };
    const up = L.update; L.update = function (dt) { up.call(this, dt); B.updateFolk(this, dt); };
  };
  B.install();
  return B;
})();

