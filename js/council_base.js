/* ============================================================
   NINPHADORAH — council_base.js
   Bases del Consejo Intergaláctico junto a cada aldea: recinto con muro,
   cúpula de mando, torres, pista, barracones y soldados. Se integran
   en world.js (altura, chunks, colisiones) y en life.js (gestión,
   disparo del jugador) por "parcheo" para no tocar su código.
   ============================================================ */
'use strict';

G.base = (function () {
  const B = {}, CM = G.cm, CE = G.council; let MATS = null;
  const PAL = { pad: '#a0a3ac', pad2: '#72768a', navy: '#6f7ba0', navy2: '#58648a', navyD: '#2b3556', gold: '#d4aa4c', pale: '#c9cfdc', dark: '#171b26', crim: '#7a1426', steel: '#7b859c' };
  const glowC = (r, g, b) => new THREE.Color(r, g, b);
  function mats() {
    return MATS || (MATS = { hull: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.35, emissive: new THREE.Color(0.05, 0.07, 0.11) }), gold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.9 }), deco: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.05, side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), dark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.6 }) });
  }

  // ---------- emplazamiento ----------
  B.site = function (w, v) {
    const rng = mulberry32(((v.seed | 0) ^ 0x51ab9) >>> 0); let best = null, bs = 1e9;
    for (let t = 0; t < 30; t++) {
      const a = rng() * TAU, d = 118 + rng() * 72, x = v.cx + Math.cos(a) * d, z = v.cz + Math.sin(a) * d, h0 = w.rawHeight(x, z);
      if (h0 < w.maxWater + 1.5 || h0 < w.lavaLevel + 2) continue; if (w.cfg.abyss != null && h0 < -60) continue;
      let ok = true, mn = h0, mx = h0; for (let k = 0; k < 8; k++) { const hh = w.rawHeight(x + Math.cos(k * 0.785) * 26, z + Math.sin(k * 0.785) * 26); if (hh < w.maxWater + 0.8 || hh < w.lavaLevel + 1.5 || (w.cfg.abyss != null && hh < -60)) ok = false; mn = Math.min(mn, hh); mx = Math.max(mx, hh); }
      if (!ok || mx - mn > 45) continue; if (mx - mn < bs) { bs = mx - mn; best = { x, z, h0, d }; if (bs < 6) break; }
    }
    if (!best) return null; const x = best.x, z = best.z, yaw = Math.atan2(v.cx - x, v.cz - z), b = { x, z, h: best.h0, yaw, v, id: 'base_' + v.id, colls: [], routes: [] };
    const c = Math.cos(yaw), s = Math.sin(yaw), W = (lx, lz) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c });
    b.W = W; const add = (lx, lz, r, part) => { const p = W(lx, lz); b.colls.push({ x: p.x, z: p.z, r, r0: r, part }); };
    for (let i = 0; i < 22; i++) { const an = i / 22 * TAU, lx = Math.sin(an) * 21, lz = Math.cos(an) * 21; if (Math.abs(wrap(an)) < 0.26) continue; add(lx, lz, 1.9, 'wall' + ((i / 4) | 0)); }
    add(0, -4, 8.4, 'dome'); add(-9, 8, 2.4, 'towerL'); add(9, 8, 2.4, 'towerR'); add(-13, -9, 3.6, 'barracks'); add(13, -13, 6.2, 'pad'); add(-6, -14, 1.4, 'props'); add(7, 2, 1.0, 'props');
    b.routes = [[[-8, 14], [8, 14], [10, 4], [-10, 4]], [[-16, -2], [-16, -14], [-6, -18], [4, -18], [14, -6]], [[0, 24], [0, 30], [-6, 30], [6, 30]]].map(r => r.map(p => { const q = W(p[0], p[1]); return [q.x, q.z, 1.6]; }));
    return b;
  };  const wrap = a => { a = a % TAU; if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; };

  // ---------- geometría ----------
  B.build = function (b, w) {
    if (b.group) return b.group; const M = mats(), parts = {}, P = n => parts[n] || (parts[n] = new CM.Batch()); let bt = P('base'), name = (w.def.name || '').toUpperCase();
    bt.cyl('hull', 0, 0.25, 0, 24, 24.6, 0.5, 36, PAL.pad); bt.tor('glow', 0, 0.55, 0, 23.6, 0.16, glowC(0.5, 1.2, 3.4), { rx: Math.PI / 2, a: 4, s: 72 }); bt.cyl('hull', 0, 0.52, 0, 12, 12, 0.06, 28, PAL.pad2);
    // muro perimetral
    for (let i = 0; i < 22; i++) { const an = i / 22 * TAU, nx = Math.sin(an), nz = Math.cos(an); if (Math.abs(wrap(an)) < 0.26) continue; const len = TAU * 21 / 22 * 1.02, bt = P('wall' + ((i / 4) | 0)); bt.box('hull', nx * 21, 1.5, nz * 21, 1.0, 3.0, len, i % 2 ? PAL.navy : PAL.navy2, { ry: an }); bt.box('gold', nx * 21, 3.05, nz * 21, 1.15, 0.16, len, PAL.gold, { ry: an }); bt.box('glow', nx * 20.45, 2.1, nz * 20.45, 0.05, 0.16, len * 0.8, glowC(0.5, 1.3, 3.2), { ry: an }); }
    // puerta (frente: +z)
    bt = P('gate');
    for (const s of [-1, 1]) { bt.box('gold', s * 4.6, 3, 21, 1.1, 6, 1.4, PAL.gold); bt.box('glow', s * 4.0, 3, 21.75, 0.12, 5.4, 0.08, glowC(3, 2.4, 1)); bt.cone('gold', s * 4.6, 6.6, 21, 0.7, 1.4, 4, PAL.gold); }
    bt.box('hull', 0, 6.2, 21, 10.6, 1.0, 1.4, PAL.navy); bt.box('gold', 0, 5.65, 21.4, 9.8, 0.2, 0.2, PAL.gold); bt.box('glow', 0, 0.58, 21, 8, 0.05, 0.5, glowC(3, 2.4, 1));
    // cúpula de mando
    bt = P('dome');
    bt.dome('hull', 0, 0.5, -4, 7.6, PAL.pale, { w: 20, h: 8 }); bt.cyl('hull', 0, 1.5, -4, 7.8, 7.8, 3, 20, PAL.navy); bt.cyl('gold', 0, 3.1, -4, 7.9, 7.9, 0.3, 20, PAL.gold); bt.tor('glow', 0, 3.3, -4, 7.7, 0.1, glowC(3, 2.4, 1), { rx: Math.PI / 2, a: 4, s: 40 });
    bt.box('dark', 0, 1.6, 3.5, 3.4, 3.2, 0.4, PAL.dark); bt.box('glow', 0, 1.6, 3.72, 2.8, 2.8, 0.05, glowC(0.6, 2.2, 3.4)); bt.box('hull', 0, 3.4, 3.7, 4.4, 0.4, 1.4, PAL.navy);
    bt.cyl('steel' in M ? 'hull' : 'hull', -3, 10, -6, 0.18, 0.26, 14, 6, PAL.steel); bt.dome('hull', -3, 16.5, -6, 2.4, PAL.pale, { rx: -0.7, sy: 0.5 }); bt.sph('glow', -3, 17.8, -6, 0.35, glowC(4, 0.4, 0.4)); bt.cyl('hull', 2, 8, -9, 0.1, 0.16, 10, 5, PAL.steel); bt.sph('glow', 2, 13.2, -9, 0.25, glowC(0.5, 3, 0.8));
    // torres de vigilancia
    for (const s of [-1, 1]) { bt = P(s < 0 ? 'towerL' : 'towerR'); const x = s * 9, z = 8; for (const a of [-1, 1]) for (const c of [-1, 1]) bt.cyl('hull', x + a * 1.2, 3.5, z + c * 1.2, 0.18, 0.22, 7, 5, PAL.steel); bt.box('hull', x, 7.4, z, 3.6, 1.6, 3.6, PAL.navy); bt.box('glow', x, 7.5, z + 1.82, 3.0, 0.8, 0.05, glowC(1.2, 2.4, 3.4)); bt.cone('hull', x, 9.0, z, 2.8, 1.6, 4, PAL.navyD, { ry: Math.PI / 4 }); bt.sph('glow', x, 6.4, z + 2.4, 0.4, glowC(3.4, 3, 2)); }
    // barracón
    bt = P('barracks');
    bt.box('hull', -13, 1.8, -9, 9, 3.6, 5.2, PAL.navy, { ry: 0.3 }); bt.box('hull', -13, 3.8, -9, 9.6, 0.4, 5.8, PAL.navy2, { ry: 0.3 }); for (let i = 0; i < 3; i++) bt.box('glow', -15.5 + i * 2.6 * Math.cos(0.3), 2.2, -9 - i * 2.6 * Math.sin(0.3) + 2.65, 1.2, 0.8, 0.05, glowC(2.6, 2.1, 1.2), { ry: 0.3 });
    // pista y transporte
    bt = P('pad');
    bt.cyl('hull', 13, 0.55, -13, 7, 7, 0.1, 28, PAL.pad2); bt.tor('glow', 13, 0.62, -13, 6.6, 0.12, glowC(3, 2.4, 1), { rx: Math.PI / 2, a: 4, s: 48 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; bt.sph('glow', 13 + Math.cos(a) * 7, 0.7, -13 + Math.sin(a) * 7, 0.2, i % 2 ? glowC(3, 0.5, 0.4) : glowC(3, 2.4, 1)); }
    // cajas, generadores, farolas
    bt = P('props');
    for (let i = 0; i < 9; i++) { const a = -1.6 + i * 0.28, r = 17; bt.box('hull', Math.sin(a) * r - 3, 0.7, -Math.cos(a) * r * 0.9 - 6, 1.3, 1.3, 1.3, [PAL.navy, PAL.navy2][i % 2], { ry: a }); }
    for (const s of [-1, 1]) { bt.cyl('hull', s * 6, 1.3, -17, 1.1, 1.1, 2.6, 10, PAL.steel); bt.cyl('glow', s * 6, 2.7, -17, 0.8, 0.8, 0.1, 10, glowC(0.5, 2.4, 1.4)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; if (Math.abs(wrap(a)) < 0.5) continue; bt.cyl('hull', Math.sin(a) * 15, 2.2, Math.cos(a) * 15, 0.08, 0.1, 4.4, 5, PAL.dark); bt.sph('glow', Math.sin(a) * 15, 4.6, Math.cos(a) * 15, 0.28, glowC(3.2, 2.6, 1.6)); }
    // banderas del Consejo en la entrada
    bt = P('gate');
    for (const s of [-1, 1]) { bt.cyl('hull', s * 7.5, 5, 24, 0.12, 0.15, 10, 5, PAL.steel); bt.box('deco', s * 7.5, 8.2, 24.05, 0.06, 3.4, 2.2, PAL.crim); bt.box('gold', s * 7.5, 9.95, 24.05, 0.1, 0.16, 2.4, PAL.gold); }
    // cada parte se construye por separado para poder destruirla (muros por sectores, cúpula, torres, barracón, pista, puerta, instalaciones)
    const g = new THREE.Group(), PART = { dome: [0, -4, 9], towerL: [-9, 8, 4.5], towerR: [9, 8, 4.5], barracks: [-13, -9, 6.5], pad: [13, -13, 8], props: [0, -8, 20], gate: [0, 22, 8] };
    for (let k = 0; k < 6; k++) { const an = (k * 4 + 1.5) / 22 * TAU; PART['wall' + k] = [Math.sin(an) * 21, Math.cos(an) * 21, 9]; }
    b.parts = {};
    for (const n in parts) { const o = parts[n].build(M, { hull: 5, gold: 5, deco: 5, glow: 5, dark: 5 }); g.add(o); if (PART[n]) b.parts[n] = { obj: o, cx: PART[n][0], cz: PART[n][1], r: PART[n][2], hp: 30 }; }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const gateG = b.parts.gate.obj, domeG = b.parts.dome.obj, padG = b.parts.pad.obj;
    // rótulos y emblemas
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.5), new THREE.MeshBasicMaterial({ map: CE.textTexture('BASE DEL CONSEJO', '#ffe08a', 1024, 140, 'bold 84px Orbitron,sans-serif'), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })); sign.position.set(0, 7.2, 21.78); gateG.add(sign);
    const emb =new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: CE.emblemTexture(512), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(1.4, 1.25, 1) })); emb.position.set(0, 5.4, 3.9); domeG.add(emb);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), emb.material); e.position.set(s * 7.5, 8.4, 24.12); gateG.add(e); }
    const fighter = CE.buildFighter(1.0, 'fighter'); fighter.position.set(13, 1.3, -13); fighter.rotation.y = 0.6; padG.add(fighter);
    b.group = g; return g;
  };

  // ---------- destrucción de partes (bombas y láseres) ----------
  B.destroyPart = function (w, b, n) {
    const p = b.parts && b.parts[n]; if (!p || p.dead) return false; p.dead = true; p.obj.visible = false;
    for (const c of b.colls) if (c.part === n) c.r = 0.9;
    const M = mats(), bt = new CM.Batch(), rng = mulberry32((Math.abs(Math.floor(b.x * 17 + b.z * 31)) + n.length * 97) >>> 0), cols = [PAL.dark, '#2b231d', '#3a2e24', PAL.navyD, '#4a4038'];
    const cnt = Math.round(10 + p.r * 2);
    for (let i = 0; i < cnt; i++) { const a = rng() * TAU, d = rng() * p.r * 0.9, sx = 0.5 + rng() * 2, sy = 0.3 + rng() * 1.2, sz = 0.5 + rng() * 2; bt.box('hull', p.cx + Math.cos(a) * d, sy * 0.4, p.cz + Math.sin(a) * d, sx, sy, sz, cols[(rng() * 5) | 0], { ry: rng() * TAU, rx: (rng() - 0.5) * 0.8, rz: (rng() - 0.5) * 0.8 }); }
    for (let i = 0; i < 6; i++) { const a = rng() * TAU, d = rng() * p.r * 0.7; bt.box('glow', p.cx + Math.cos(a) * d, 0.3, p.cz + Math.sin(a) * d, 0.4, 0.25, 0.4, glowC(3, 1.1, 0.3), { ry: rng() * TAU }); }
    const g = bt.build(M, { hull: 5, glow: 5 }); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); b.group.add(g); p.ruin = g;
    if (!b._wrecked) { b._wrecked = true; if (G.law) { G.law.crime('base', 25); G.law.alertBases({ x: b.x, z: b.z }, 160, 0); } }
    return true;
  };
  // derriba las partes de base cuyo centro queda dentro del radio de la explosión; devuelve [{b, part, x, z}]
  B.demolish = function (w, x, z, R) {
    const out = []; if (!w.baseList) return out;
    for (const b of w.baseList) {
      if (!b.parts || Math.abs(x - b.x) > 70 + R || Math.abs(z - b.z) > 70 + R) continue;
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
      for (const n in b.parts) { const p = b.parts[n]; if (p.dead) continue; if (Math.hypot(lx - p.cx, lz - p.cz) < R + p.r * 0.5 && B.destroyPart(w, b, n)) { const q = b.W(p.cx, p.cz); out.push({ b, part: n, x: q.x, z: q.z, r: p.r }); } }
    }
    return out;
  };
  // impacto de láser: golpea una parte aún en pie (cada una aguanta 30 disparos)
  B.hit = function (w, pt) {
    if (!w.baseList) return false;
    for (const b of w.baseList) {
      if (!b.parts || Math.abs(pt.x - b.x) > 40 || Math.abs(pt.z - b.z) > 40) continue;
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = pt.x - b.x, dz = pt.z - b.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
      for (const n in b.parts) { const p = b.parts[n]; if (p.dead || n === 'props') continue; if (Math.hypot(lx - p.cx, lz - p.cz) < p.r && pt.y < b.h + 14) { p.hp -= 1; if (p.hp <= 0) { const q = b.W(p.cx, p.cz); B.destroyPart(w, b, n); return { destroyed: true, x: q.x, z: q.z, r: p.r }; } return { hit: true }; } }
    }
    return false;
  };

  // ---------- soldados ----------
  B.manage = function (life, f) {
    const w = life.w; if (!w.def || !w.def.species || w.cfg.noVillage) return; life.soldiers = life.soldiers || []; life.baseMap = life.baseMap || new Map();
    const ci = Math.floor(f.x / VC), cj = Math.floor(f.z / VC);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const v = w.villageAt(ci + i, cj + j); if (!v || !v.base) continue; const b = v.base, d = Math.hypot(f.x - b.x, f.z - b.z);
      if (d < 300 && !life.baseMap.has(b.id)) {
        const list = [], rng = mulberry32(((v.seed | 0) ^ 0x77aa) >>> 0), CN = G.cnpc;
        for (let k = 0; k < 5; k++) { const r = b.routes[k % 3], p = b.W(-4 + k * 2, 12), off = k === 0; const n = new CN.CN(w, { kind: off ? 'oficial' : 'soldado', role: off ? 'oficial' : 'soldado', x: r[0][0], y: w.heightAt(r[0][0], r[0][1]), z: r[0][1], yaw: b.yaw, route: off ? null : r, seed: (rng() * 1e9) | 0, name: (off ? 'Capitán ' : 'Soldado ') + CN.makeName(rng), state: off ? 'idle' : 'patrol', range: 15, acc: 0.42, dmg: 6 }); n.base = b; n.untouchable = false; list.push(n); life.soldiers.push(n); }
        life.baseMap.set(b.id, { b, list });
      }
    }
    for (const [id, e] of life.baseMap) { if (Math.hypot(f.x - e.b.x, f.z - e.b.z) > 480) { e.list.forEach(n => { n.dispose(); const k = life.soldiers.indexOf(n); if (k >= 0) life.soldiers.splice(k, 1); }); life.baseMap.delete(id); } }
  };
  B.updateSoldiers = function (life, dt) {
    if (!life.soldiers) return; const P = G.player, pp = P.where === 'outside' ? P.worldPos : null;
    for (let i = life.soldiers.length - 1; i >= 0; i--) { const n = life.soldiers[i]; n.update(dt, life.t, pp, pp ? Math.hypot(pp.x - n.pos.x, pp.z - n.pos.z) : 999); if (n.dead > 14) { n.dispose(); life.soldiers.splice(i, 1); } }
  };

  // ---------- parches a world.js / life.js ----------
  B.install = function () {
    const W = G.World.prototype, L = G.Life.prototype;
    const mv = W.makeVillage; W.makeVillage = function (ci, cj, cx, cz, h0, rng) { const v = mv.call(this, ci, cj, cx, cz, h0, rng); if (!this.cfg.noVillage) v.base = B.site(this, v) || null; return v; };
    W.heightAt = function (x, z) {
      let h = this.rawHeight(x, z); const ci = Math.floor(x / VC), cj = Math.floor(z / VC);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const v = this.villageAt(ci + i, cj + j); if (!v) continue; const d = Math.hypot(x - v.cx, z - v.cz);
        if (d <= 160) h = lerp(h, v.h, smooth(160, 92, d));
        const b = v.base; if (b) { const d2 = Math.hypot(x - b.x, z - b.z); if (d2 < 54) h = lerp(h, b.h, smooth(54, 30, d2)); }
      }
      return h;
    };
    const pc = W.populateChunk; W.populateChunk = function (grp, cx, cz, lod, ox, oz) {
      pc.call(this, grp, cx, cz, lod, ox, oz); if (this.cfg.noVillage) return;
      const ci = Math.floor((ox + CS / 2) / VC), cj = Math.floor((oz + CS / 2) / VC); const seen = [];
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = this.villageAt(ci + i, cj + j); if (!v || !v.base || seen.includes(v)) continue; seen.push(v); const b = v.base; if (b.x >= ox && b.x < ox + CS && b.z >= oz && b.z < oz + CS) { const g = B.build(b, this); g.position.set(b.x - ox, b.h, b.z - oz); g.rotation.y = b.yaw; grp.add(g); this.baseList = this.baseList || []; if (!this.baseList.includes(b)) { this.baseList.push(b); B.addInteract(this, b); } } }
    };
    const cl = W.collide; W.collide = function (x, z, r) {
      const o = cl.call(this, x, z, r); x = o.x; z = o.z; const bl = this.baseList; if (bl) for (const b of bl) { if (Math.abs(x - b.x) > 40 || Math.abs(z - b.z) > 40) continue; for (const c of b.colls) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { x = c.x + dx / d * m; z = c.z + dz / d * m; } } }
      return { x, z };
    };
    const mg = L.manage; L.manage = function (f) { mg.call(this, f); B.manage(this, f); };
    const up = L.update; L.update = function (dt) { up.call(this, dt); B.updateSoldiers(this, dt); };
    const rc = L.raycast; L.raycast = function (o, d, maxD) {
      let best = rc.call(this, o, d, maxD); if (!this.soldiers) return best;
      const test = (c, r, ref) => { const oc = _bo.subVectors(o, c), bb = oc.dot(d), cc = oc.dot(oc) - r * r, disc = bb * bb - cc; if (disc < 0) return; const t = -bb - Math.sqrt(disc); if (t > 0.2 && t < (best ? best.t : maxD)) best = { t, ref, kind: 'csoldier' }; };
      for (const n of this.soldiers) { if (!n.mesh.visible || n.dead) continue; _bc.set(n.pos.x, n.pos.y + n.H * 0.55, n.pos.z); test(_bc, n.H * 0.32, n); _bc.set(n.pos.x, n.pos.y + n.H * 0.22, n.pos.z); test(_bc, n.H * 0.22, n); }
      return best;
    };
    const dm = L.damage; L.damage = function (ref, dmg, kind) { if (ref && ref.isCN) { const from = G.player.where === 'outside' ? G.player.worldPos : G.fly.pos; ref.hurt(dmg, from, 'player'); return; } dm.call(this, ref, dmg, kind); };
    const tk = L.talkables; L.talkables = function () { return tk.call(this); };
  };
  const _bo = new THREE.Vector3(), _bc = new THREE.Vector3();

  // ---------- oficina de la base (interacción) ----------
  B.addInteract = function (w, b) {
    w.interacts = w.interacts || []; const p = b.W(0, 4.5), pos = new THREE.Vector3(p.x, b.h + 1.6, p.z);
    w.interacts.push({ pos, r: 6.5, label: () => (G.law && (G.law.wantedLevel() >= 1 || G.court.score(G.law.S).net > 0)) ? 'Entregarte al Consejo y confesar (serás juzgado)' : 'Hablar con el oficial de la base', act: () => {
      const L = G.law; if (L.wantedLevel() >= 1 || G.court.score(L.S).net > 0) { UI.toast('Te entregas voluntariamente. El Consejo valorará tu colaboración.', 3600); L.S.heat = Math.max(L.S.heat, 40); L.arrest('entrega voluntaria'); }
      else UI.subtitle('Oficial: «Base del Consejo en ' + w.def.name + '. Sin novedades. Cualquier problema con los aldeanos, infórmenos.»', 5200); } });
  };
  B.install();
  return B;
})();
