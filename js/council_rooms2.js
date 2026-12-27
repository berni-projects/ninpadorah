/* ============================================================
   NINPHADORAH — council_rooms2.js
   Habitaciones, Jardín, Cárcel, Enfermería, Reactor, Biblioteca, Mercado.
   ============================================================ */
'use strict';

(function () {
  const CI = G.councilInt, P = CI.props, PAL = CI.PAL, CN = G.cnpc, WARM = CI.WARM, COOL = CI.COOL, GOLDG = CI.GOLDG, glowC = CI.glowC;
  const B = CI.builders = CI.builders || {};
  const rr = (rng, a, b) => a + (b - a) * rng();
  let STAR = null;
  function starTex() { return STAR || (STAR = canvasTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#05081a'); gr.addColorStop(1, '#1a0f30'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry32(8); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5); } g.fillStyle = 'rgba(180,120,255,0.18)'; g.beginPath(); g.ellipse(w * 0.6, h * 0.5, w * 0.35, h * 0.2, 0.3, 0, TAU); g.fill(); }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping })); }
  function spaceWindow(R, x, y, z, ww, hh, yaw) { const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), new THREE.MeshBasicMaterial({ map: starTex(), toneMapped: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = yaw || 0; R.extra.add(m); R.box('gold', x, y + hh / 2 + 0.1, z, ww + 0.3, 0.2, 0.2, PAL.gold, { ry: yaw }); R.box('gold', x, y - hh / 2 - 0.1, z, ww + 0.3, 0.2, 0.2, PAL.gold, { ry: yaw }); }

  // ---------------- HABITACIONES ----------------
  B.cabinas = function (R, w) {
    const r = R.cabinas, rng = mulberry32(707), xs = [-60, -47, -35, -23, -9];
    r.box('carpet', -35, 0.045, -146, 50, 0.1, 9.6, '#ffffff', { j: 0 });
    // paredes de las cabinas (norte: -170..-152 ; sur: -140..-122)
    const rows = [{ z0: -169.2, z1: -152, front: -152, name: 'N' }, { z0: -140, z1: -122.8, front: -140, name: 'S' }];
    rows.forEach((row, ri) => {
      for (let k = 0; k < 4; k++) {
        const x0 = xs[k] + (k === 0 ? 0.8 : 0.25), x1 = xs[k + 1] - (k === 3 ? 0.8 : 0.25), cx = (x0 + x1) / 2, num = ri * 4 + k + 1, guest = ri === 1 && k === 1, open = guest || (ri === 0 && k === 2);
        // tabiques laterales
        if (k < 3) { r.box('hull', xs[k + 1], 3, (row.z0 + row.z1) / 2, 0.4, 6, row.z1 - row.z0, PAL.wall); CI.coll(xs[k + 1] - 0.2, row.z0, xs[k + 1] + 0.2, row.z1); }
        // frente con puerta
        const fz = row.front, gap = 3.4;
        r.box('hull', (x0 + cx - gap / 2) / 2, 3, fz, cx - gap / 2 - x0, 6, 0.4, PAL.wall); r.box('hull', (cx + gap / 2 + x1) / 2, 3, fz, x1 - cx - gap / 2, 6, 0.4, PAL.wall); r.box('hull', cx, 5.3, fz, gap, 1.4, 0.4, PAL.wall);
        CI.coll(x0, fz - 0.2, cx - gap / 2, fz + 0.2); CI.coll(cx + gap / 2, fz - 0.2, x1, fz + 0.2);
        r.box('gold', cx, 4.62, fz, gap + 0.6, 0.18, 0.5, PAL.gold); for (const q of [-1, 1]) { r.box('gold', cx + q * (gap / 2 + 0.15), 2.3, fz, 0.3, 4.6, 0.5, PAL.gold); r.box('glow', cx + q * (gap / 2 - 0.02), 2.3, fz + (ri ? -0.26 : 0.26), 0.06, 4.4, 0.04, open ? GOLDG : glowC(2.6, 0.5, 0.4)); }
        if (!open) { r.box('hull', cx, 2.3, fz, gap - 0.1, 4.5, 0.25, PAL.navy2); r.box('glow', cx, 2.3, fz + (ri ? -0.15 : 0.15), 0.9, 0.12, 0.05, glowC(2.6, 0.5, 0.4)); CI.coll(cx - gap / 2, fz - 0.15, cx + gap / 2, fz + 0.15); }
        CI.sign(r, guest ? 'CAMAROTE ' + num + ' · INVITADOS' : 'CAMAROTE ' + num, cx, 5.35, fz + (ri ? -0.3 : 0.3), ri ? Math.PI : 0, guest ? 4.4 : 3.2, 0.7, guest ? '#7affc0' : '#ffe08a', 'bold 46px Orbitron,sans-serif');
        // interior
        const outerZ = ri ? row.z1 - 0.3 : row.z0 + 0.3, dir = ri ? -1 : 1;   // dir apunta hacia el interior de la cabina
        const bedZ = outerZ + dir * (guest ? 2.2 : 1.8);
        r.box('deco', x0 + 2.6, 0.4, bedZ, 2.4, 0.5, guest ? 3.6 : 3.0, guest ? '#2b3556' : '#4a4a58'); r.box('deco', x0 + 2.6, 0.72, bedZ, 2.2, 0.2, guest ? 3.4 : 2.8, guest ? '#7a1426' : '#3a5a7a'); r.box('deco', x0 + 2.6, 0.9, bedZ - dir * 1.2, 1.5, 0.22, 0.6, PAL.white); r.box('gold', x0 + 2.6, 0.9, outerZ, 2.6, 1.1, 0.14, PAL.gold); CI.coll(x0 + 1.3, bedZ - 1.9, x0 + 3.9, bedZ + 1.9);
        P.table(r, x1 - 1.4, outerZ + dir * 0.9, 2.0, 0.9, { h: 0.85, top: '#5a4a3a' }); r.box('glow', x1 - 1.4, 1.55, outerZ + dir * 0.9, 0.9, 0.5, 0.04, COOL); r.box('hull', x1 - 0.7, 1.2, outerZ + dir * 3.5, 1.2, 2.4, 0.7, PAL.navy2); CI.coll(x1 - 1.3, outerZ + dir * 3.15, x1 - 0.1, outerZ + dir * 3.85);
        if (guest) { r.box('deco', cx, 0.04, fz + dir * 4.5, 5, 0.04, 3, '#7a1426'); P.plant(r, x1 - 0.9, fz + dir * 1.2, 1.1, { glow: GOLDG }); r.box('gold', cx, 3.2, outerZ, 0.1, 0.1, 0.1, PAL.gold); }
        spaceWindow(r, cx, 3.1, outerZ + (ri ? -0.05 : 0.05), 4.2, 2.2, ri ? Math.PI : 0);
        r.sph('glow', cx, 5.2, (row.z0 + row.z1) / 2, 0.35, guest ? WARM : glowC(1.6, 1.3, 1.0)); CI.light(cx, 5, (row.z0 + row.z1) / 2, guest ? WARM : glowC(1.6, 1.3, 1.0), 4.5, 16);
        if (guest) {
          const cz = bedZ; CI.interact({ pos: new THREE.Vector3(x0 + 2.6, 1.0, bedZ), r: 3.6, label: () => 'Dormir en el camarote (descansar y curarse)', act: () => { if (G.law) G.law.onSleep(); else UI.sleep(); } });
          CI.spots.guestCabin = { x: cx, z: fz + dir * 3 };
        }
      }
    });
    // pasillo central
    for (let i = 0; i < 5; i++) P.plant(r, -57 + i * 11, -146 + (i % 2 ? 3.8 : -3.8), 1.2, { glow: i % 2 ? COOL : WARM });
    r.box('glow', -35, 0.06, -146, 50, 0.06, 0.18, GOLDG);
    CI.sign(r, 'ALA DE HABITACIONES', -59.0, 5.8, -146, Math.PI / 2, 12, 1.2, '#ffe08a', 'bold 50px Orbitron,sans-serif');
    CI.light(-20, 6, -146, WARM, 5, 36); CI.light(-48, 6, -146, WARM, 5, 36);
    CI.npc(w, { kind: 'civ', role: 'adulto', x: -30, z: -146, yaw: 1, state: 'wander', area: [-56, -150, -12, -142], speed: 1.0, seed: 71, lines: ['Silencio, por favor. Aquí la gente duerme… y sueña con ser juez.', 'Los camarotes de invitados son los mejores. Con ventana.'] });
    CI.npc(w, { kind: 'soldado', role: 'soldado', x: -14, z: -146, yaw: 0, seed: 72 });
  };

  // ---------------- JARDÍN BOTÁNICO ----------------
  B.jardin = function (R, w) {
    const r = R.jardin, rng = mulberry32(808), cx = 40.5, cz = -146;
    r.box('deco', cx, 0.06, cz, 61, 0.12, 56, '#2e5a34', { j: 0.0 });
    for (let i = 0; i < 40; i++) r.box('deco', rr(rng, 11, 70), 0.14, rr(rng, -174, -118), rr(rng, 3, 9), 0.08, rr(rng, 3, 9), ['#2a6a3a', '#3a7a3a', '#2a5a40', '#3a6a2a'][i % 4], { j: 0.1 });
    r.box('floor', cx, 0.1, cz, 61, 0.1, 4.4, '#b8b09a'); r.box('floor', 16, 0.1, cz, 12, 0.1, 6, '#b8b09a'); r.box('floor', cx, 0.1, cz, 4.4, 0.1, 56, '#b8b09a', { j: 0 });
    for (let i = 0; i < 30; i++) { r.box('gold', 12 + i * 2, 0.15, cz - 2.3, 0.1, 0.1, 0.1, PAL.gold); r.box('gold', 12 + i * 2, 0.15, cz + 2.3, 0.1, 0.1, 0.1, PAL.gold); }
    // estanque
    r.cyl('hull', 56, 0.22, -146, 10, 10.4, 0.5, 40, PAL.wallL); r.cyl('glass', 56, 0.4, -146, 9.2, 9.2, 0.1, 40, '#3aa8d0'); r.cyl('glow', 56, 0.36, -146, 9.1, 9.1, 0.06, 40, glowC(0.05, 0.3, 0.5)); r.tor('glow', 56, 0.5, -146, 10, 0.08, COOL, { rx: Math.PI / 2, a: 4, s: 64 }); CI.collC(56, -146, 9.2);
    r.box('floor', 56, 0.7, -146, 3.2, 0.2, 22, '#d8d0b8'); r.box('gold', 56, 1.0, -146 - 11.5, 0.2, 0.9, 0.2, PAL.gold); CI.coll(54.4, -157, 57.6, -135, true);
    // fuente central
    r.cyl('hull', 56, 0.9, -146, 1.4, 1.8, 1.8, 14, PAL.wallL); r.cyl('hull', 56, 2.0, -146, 0.3, 0.3, 1.4, 6, PAL.steel); r.sph('glow', 56, 3.0, -146, 0.5, glowC(0.5, 1.8, 3.2)); CI.collC(56, -146, 1.9);
    // gran árbol
    r.cyl('deco', 26, 7, -146, 1.1, 2.0, 14, 9, '#5a4026'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; r.cyl('deco', 26 + Math.cos(a) * 3.2, 14.4, -146 + Math.sin(a) * 3.2, 0.3, 0.7, 7, 6, '#5a4026', { rz: Math.cos(a) * 0.7, rx: -Math.sin(a) * 0.7 }); }
    for (let i = 0; i < 11; i++) { const a = rr(rng, 0, TAU), d = rr(rng, 0, 7), y = 16 + rr(rng, 0, 4); r.sph('deco', 26 + Math.cos(a) * d, y, -146 + Math.sin(a) * d, rr(rng, 3.2, 5), ['#2a8a4a', '#3aa85a', '#1f7a5a', '#4ab870'][i % 4], { sy: 0.75, w: 9, h: 7, j: 0.1 }); }
    for (let i = 0; i < 26; i++) { const a = rr(rng, 0, TAU), d = rr(rng, 2, 7.5); r.sph('glow', 26 + Math.cos(a) * d, 14.5 + rr(rng, 0, 5), -146 + Math.sin(a) * d, 0.25, [glowC(3, 1.4, 0.5), glowC(0.8, 2.6, 1.2), glowC(2.6, 0.6, 2.2)][i % 3]); }
    CI.collC(26, -146, 2.4);
    // árboles y arbustos
    for (let i = 0; i < 16; i++) {
      const x = rr(rng, 14, 70), z = rr(rng, -172, -120); if (Math.abs(z - cz) < 4.6 || Math.hypot(x - 56, z - cz) < 13 || Math.hypot(x - 26, z - cz) < 8 || (x < 20 && Math.abs(z - cz) < 7)) continue;
      const h = rr(rng, 5, 9); r.cyl('deco', x, h / 2, z, 0.25, 0.45, h, 7, '#6a4a2a'); for (let k = 0; k < 4; k++) r.sph('deco', x + rr(rng, -1, 1), h + rr(rng, -0.5, 1.2), z + rr(rng, -1, 1), rr(rng, 1.4, 2.4), ['#2a8a4a', '#6a9a2a', '#2a7a7a', '#8a4a9a'][(i + k) % 4], { sy: 0.8, j: 0.1 });
      if (i % 3 === 0) for (let k = 0; k < 4; k++) r.sph('glow', x + rr(rng, -2, 2), h + rr(rng, -0.5, 1.5), z + rr(rng, -2, 2), 0.14, glowC(2.8, 1.4, 0.5)); CI.collC(x, z, 0.6);
    }
    for (let i = 0; i < 180; i++) { const x = rr(rng, 12, 71), z = rr(rng, -175, -117); if (Math.abs(z - cz) < 2.8 || Math.hypot(x - 56, z - cz) < 10.5 || (Math.abs(x - cx) < 2.8)) continue; const col = [glowC(2.8, 0.5, 1.2), glowC(0.7, 1.3, 3.2), glowC(3, 2.4, 0.5), glowC(2.2, 0.7, 3.0)][i % 4]; r.cyl('deco', x, 0.25, z, 0.02, 0.03, 0.5, 4, '#3a8a3a'); r.sph('glow', x, 0.52, z, rr(rng, 0.1, 0.2), col); }
    for (let i = 0; i < 6; i++) { P.bench(r, 20 + i * 8, cz + (i % 2 ? 4.2 : -4.2), 3, i % 2 ? Math.PI : 0); CI.coll(18.2 + i * 8, cz + (i % 2 ? 3.9 : -4.5), 21.8 + i * 8, cz + (i % 2 ? 4.5 : -3.9)); }
    // cúpula de cristal
    r.dome('glass', cx, 22, cz, 1, '#bfe0ff', { sx: 32, sy: 15, sz: 30, w: 32, h: 12 }); r.box('gold', cx, 22, cz - 28, 64, 0.5, 0.5, PAL.gold); r.box('gold', cx, 22, cz + 28, 64, 0.5, 0.5, PAL.gold);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; r.box('gold', cx + Math.cos(a) * 20, 22 + 6.2, cz, 0.3, 0.3, 58, PAL.gold, { rz: 0 }); }
    CI.light(26, 18, -146, glowC(1.8, 2.2, 1.6), 7, 50); CI.light(56, 10, -146, COOL, 5, 40); CI.light(40, 14, -160, WARM, 5, 40); CI.light(40, 14, -132, WARM, 5, 40);
    CI.sign(r, 'JARDÍN BOTÁNICO', 9.9, 9.2, -146, Math.PI / 2, 14, 1.4, '#7affc0', 'bold 52px Orbitron,sans-serif');
    CI.interact({ pos: new THREE.Vector3(56, 1.5, -146), r: 11, label: () => 'Respirar el aire del jardín', act: () => { G.player.heal(15); A.play('chime', { f: 660 }); UI.toast('Aire fresco con aroma a flores de tres mundos distintos. (+15 salud)', 3400); } });
    for (let i = 0; i < 2; i++) CI.npc(w, { kind: 'civ', role: 'adulto', x: 30 + i * 20, z: -150, yaw: i, state: 'wander', area: [14, -172, 70, -120], speed: 0.9, cloth: '#3a7a4a', seed: 810 + i, name: 'Jardinero ' + CN.makeName(rng), lines: ['Cada planta viene de un mundo del mapa. Esta, de Sylvaria. Esta, de Aurelia.', 'Las flores brillan porque yo se lo pido amablemente.'] });
    for (let i = 0; i < 3; i++) CI.npc(w, { kind: 'civ', role: 'adulto', x: 20 + i * 14, z: -138, yaw: i + 2, state: 'wander', area: [14, -172, 70, -120], speed: 0.95, seed: 820 + i });
  };

  // ---------------- CÁRCEL ----------------
  B.carcel = function (R, w) {
    const r = R.carcel, rng = mulberry32(909), cells = []; const RED = glowC(3, 0.5, 0.45);
    r.box('hull', -44, 0.04, -209, 70, 0.08, 1.2, PAL.dark); r.box('glow', -44, 0.1, -209, 70, 0.06, 0.12, RED);
    for (const row of [0, 1]) {
      const zFront = row ? -196 : -222, zBack = row ? -182.8 : -235.2, dirZ = row ? 1 : -1;
      for (let i = 0; i < 9; i++) { const x = -78 + i * 7; r.box('hull', x, 2.5, (zFront + zBack) / 2, 0.4, 5, Math.abs(zBack - zFront), PAL.wall); CI.coll(x - 0.2, Math.min(zFront, zBack), x + 0.2, Math.max(zFront, zBack)); r.cyl('hull', x, 2.5, zFront, 0.22, 0.22, 5, 8, PAL.dark); r.sph('glow', x, 5.1, zFront, 0.18, RED); }
      r.box('hull', -50, 5.2, zFront, 56.4, 0.5, 0.6, PAL.navy2); r.box('glow', -50, 4.9, zFront, 56, 0.1, 0.12, RED); r.box('hull', -50, 6.6, zFront, 56.4, 2.4, 0.5, PAL.wall);
      for (let i = 0; i < 8; i++) {
        const x0 = -78 + i * 7, cxx = x0 + 3.5, cz0 = (zFront + zBack) / 2, num = (row ? 8 : 0) + i + 1, isMine = row === 0 && i === 7;
        r.box('deco', x0 + 1.4, 0.5, cz0 + dirZ * 2, 2.4, 0.2, 5.0, '#4a4a58'); r.box('deco', x0 + 1.4, 1.5, cz0 + dirZ * 2, 2.4, 0.2, 5.0, '#4a4a58'); r.box('deco', x0 + 1.4, 0.65, cz0 + dirZ * 2, 2.2, 0.12, 4.8, '#6a7a8a'); r.box('hull', x0 + 0.25, 0.8, cz0 + dirZ * 2, 0.12, 1.6, 0.12, PAL.steel); CI.coll(x0 + 0.2, cz0 - 3.2, x0 + 2.6, cz0 + 3.2);
        r.box('hull', x0 + 6.3, 0.5, zBack - dirZ * 0.9, 0.9, 1.0, 1.0, PAL.steel); r.cyl('hull', x0 + 6.3, 1.1, zBack - dirZ * 0.9, 0.3, 0.3, 0.2, 8, PAL.dark); P.table(r, cxx + 1.2, zBack - dirZ * 1.2, 1.6, 0.8, { h: 0.7, top: '#6a6a7a', noColl: true });
        r.box('glow', cxx, 4.8, cz0, 1.4, 0.08, 0.3, glowC(1.2, 1.4, 1.8));
        const ff = CI.forceField(r, cxx, 2.4, zFront, 6.6, 4.8, 0, new THREE.Color(0.3, 1.0, 2.6)); const co = CI.coll(x0 + 0.2, zFront - 0.15, x0 + 6.8, zFront + 0.15);
        CI.sign(r, 'CELDA ' + num, cxx, 5.5, zFront + (row ? -0.35 : 0.35), row ? Math.PI : 0, 3.6, 0.8, isMine ? '#7affc0' : '#ff8a7a', 'bold 48px Orbitron,sans-serif');
        const c = { i, row, num, x: cxx, z: cz0, front: { x: cxx, z: zFront + dirZ * (-1.4) }, ff, co, occupied: false };
        if (isMine) { c.mine = true; ff.visible = false; co.off = true; CI.spots.cell = c; r.box('glow', cxx, 3.5, zBack - dirZ * 0.4, 2.8, 1.0, 0.04, glowC(0.5, 2.2, 1.2)); CI.interact({ pos: new THREE.Vector3(cxx, 1.4, zBack - dirZ * 0.6), r: 4.5, enabled: () => !!(G.law && G.law.jailed()), label: () => 'Terminal de la celda: recurso de revisión (lógica)', act: () => G.law.appeal() }); }
        else if (rng() < 0.78) { c.occupied = true; CI.npc(w, { kind: 'preso', role: 'adulto', x: cxx, z: cz0, yaw: row ? 0 : Math.PI, state: 'wander', area: [x0 + 2.6, cz0 - 4, x0 + 6, cz0 + 4], cloth: '#e8802a', speed: 0.6, seed: 910 + num, name: 'Preso ' + CN.makeName(rng) }); }
        cells.push(c);
      }
    }
    CI.spots.cells = cells; CI.spots.cellFFs = cells.filter(c => !c.mine).map(c => c.ff);
    // puesto de vigilancia central
    r.cyl('hull', -48, 0.5, -209, 4.4, 4.8, 1.0, 20, PAL.navy2); r.cyl('hull', -48, 1.1, -209, 4.6, 4.4, 0.18, 20, PAL.gold); r.tor('glow', -48, 1.25, -209, 4.2, 0.08, RED, { rx: Math.PI / 2, a: 4, s: 32 }); P.console(r, -48, -206.5, 5.5, 1.4, 0, RED); P.console(r, -48, -211.5, 5.5, 1.4, Math.PI, COOL); CI.collC(-48, -209, 5.0);
    for (let i = 0; i < 4; i++) P.screen(r, -54 + i * 2.4, 4.6, -209, 2.0, 1.2, i % 2 ? 0.4 : -0.4, i % 2 ? RED : COOL);
    P.table(r, -15, -195, 6, 1.6, { top: '#3a3a4a' }); r.box('glow', -15, 1.4, -195.7, 4, 0.5, 0.04, COOL); CI.sign(r, 'RECEPCIÓN DE PRESOS', -15, 3.4, -194.5, Math.PI, 8, 0.9, '#ff9a8a', 'bold 48px Orbitron,sans-serif');
    CI.sign(r, 'CÁRCEL GIGANTE DEL CONSEJO', -9.9, 9.4, -209, -Math.PI / 2, 22, 1.8, '#ff8a7a', 'bold 56px Orbitron,sans-serif'); CI.sign(r, 'BLOQUE DE MÁXIMA SEGURIDAD', -44, 9, -235.2 + 0.1, 0, 22, 1.5, '#ff8a7a', 'bold 48px Orbitron,sans-serif');
    r.box('glow', -9.6, 1.2, -209, 0.06, 0.1, 10, RED); for (let i = 0; i < 6; i++) r.box('hull', -60 + i * 9, 13.2, -209, 0.6, 1.6, 54, PAL.navy2);
    CI.npc(w, { kind: 'oficial', role: 'oficial', x: -48, z: -209, yaw: 0, name: 'Alcaide ' + CN.makeName(rng), seed: 91, lines: ['Aquí nadie se fuga. Nadie. Bueno… casi nadie.', 'Un buen preso es un preso silencioso. ¿Verdad?', 'El terminal de tu celda solo se abre ante una mente lógica. Escapar a tiros solo empeora las cosas.'] });
    [[-30, -209], [-62, -209], [-18, -200]].forEach((p, i) => CI.npc(w, { kind: 'soldado', role: 'soldado', x: p[0], z: p[1], yaw: 1 + i, route: [[p[0], p[1], 2], [p[0] - 14, p[1] + (i % 2 ? 6 : -6), 2]], seed: 92 + i }));
    CI.light(-44, 12, -209, glowC(1.6, 1.8, 2.4), 6, 55); CI.light(-20, 12, -209, glowC(1.6, 1.8, 2.4), 6, 40); CI.light(-68, 12, -209, glowC(1.6, 1.8, 2.4), 6, 40);
  };
  // abrir/cerrar la celda del jugador
  CI.setCell = function (closed) { const c = CI.spots.cell; if (!c) return; c.ff.visible = !!closed; c.co.off = !closed; };

  // ---------------- ENFERMERÍA ----------------
  B.enfermeria = function (R, w) {
    const r = R.enfermeria, rng = mulberry32(1001);
    for (let i = 0; i < 6; i++) { const x = 14 + i * 5.8, z = -233; r.box('deco', x, 0.45, z, 2.2, 0.4, 3.6, PAL.white); r.box('deco', x, 0.7, z, 2.0, 0.16, 3.4, '#9ac8d8'); r.box('hull', x, 0.2, z, 2.3, 0.4, 3.7, PAL.steel); r.tor('glow', x, 1.4, z + 1.0, 1.3, 0.08, glowC(0.5, 2.6, 1.4), { ry: 0, a: 4, s: 24 }); r.box('hull', x, 2.9, z - 1.6, 0.18, 2.4, 0.18, PAL.steel); P.screen(r, x, 3.4, z - 1.7, 1.4, 0.8, 0, i % 2 ? COOL : glowC(0.5, 2.4, 1.2)); CI.coll(x - 1.2, z - 1.9, x + 1.2, z + 1.9); if (i % 3 === 0) CN.seat(r.B, CN.alienSpec(rng, { h: 1.5 }), rng, x, 0.8, z + 0.2, Math.PI, { seatY: 0.4, scale: 0.9, arm: -1.2 }); }
    for (let i = 0; i < 4; i++) { const x = 14 + i * 6.6, z = -185.5; r.cyl('hull', x, 0.25, z, 1.6, 1.7, 0.5, 14, PAL.navy2); r.cyl('glass', x, 2.2, z, 1.25, 1.25, 3.8, 14, '#9affc8'); r.cyl('glow', x, 1.1, z, 1.1, 1.1, 0.1, 14, glowC(0.4, 2.4, 1.2)); r.cyl('hull', x, 4.3, z, 1.5, 1.4, 0.4, 14, PAL.navy2); r.box('glow', x, 4.55, z, 0.5, 0.1, 0.5, COOL); CI.collC(x, z, 1.7); if (i !== 2) CN.seat(r.B, CN.alienSpec(rng, { h: 1.6, hv: 0.5 }), rng, x, 0.3, z, Math.PI, { seatY: 1.9, scale: 0.85, arm: 0.2 }); }
    for (let i = 0; i < 3; i++) { r.box('hull', 12 + i * 3, 1.0, -214, 2, 2, 0.8, PAL.white); r.box('glow', 12 + i * 3, 1.3, -213.55, 1.2, 0.8, 0.04, i % 2 ? COOL : WARM); CI.coll(11 + i * 3, -214.4, 13 + i * 3, -213.6); }
    P.table(r, 32, -209, 3, 5, { top: '#d8e0e8' }); r.box('hull', 32, 3.0, -209, 3.4, 0.2, 5.4, PAL.navy2); r.box('glow', 32, 2.85, -209, 3, 0.08, 5, glowC(1.8, 2.2, 2.4));
    CI.sign(r, 'ENFERMERÍA Y LABORATORIO', 9.9, 9.0, -209, Math.PI / 2, 15, 1.4, '#9affc8', 'bold 48px Orbitron,sans-serif');
    CI.interact({ pos: new THREE.Vector3(32, 1.2, -209), r: 5.5, label: () => 'Pedir tratamiento médico (curación total)', act: () => { G.player.health = 100; A.play('ok'); UI.toast('El doctor te escanea, murmura algo y te devuelve a la vida. Salud completa.', 3600); } });
    CI.npc(w, { kind: 'medico', role: 'adulto', x: 28, z: -205, yaw: 1, state: 'wander', area: [14, -226, 46, -192], cloth: '#e8f0f4', speed: 0.9, seed: 1011, name: 'Doctor ' + CN.makeName(rng) });
    CI.npc(w, { kind: 'medico', role: 'adulto', x: 40, z: -194, yaw: 3, cloth: '#e8f0f4', seed: 1012, name: 'Enfermera ' + CN.makeName(rng) });
    CI.light(30, 8, -209, glowC(1.8, 2.2, 2.4), 6, 40);
  };

  // ---------------- REACTOR ----------------
  B.reactor = function (R, w) {
    const r = R.reactor, cx = 84, cz = -209, rng = mulberry32(1102);
    r.cyl('hull', cx, 0.25, cz, 12, 12.4, 0.5, 40, PAL.navy2); r.tor('glow', cx, 0.55, cz, 12, 0.18, glowC(0.5, 1.6, 3.6), { rx: Math.PI / 2, a: 4, s: 64 });
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; r.box('hull', cx + Math.cos(a) * 10.5, 0.55, cz + Math.sin(a) * 10.5, 2.2, 0.08, 0.6, i % 2 ? '#d8b43a' : '#1a1c24', { ry: -a }); }
    r.cyl('glow', cx, 12, cz, 3.0, 3.0, 22, 18, glowC(0.7, 1.9, 4.0), { k: 1 }); r.cyl('glass', cx, 12, cz, 4.4, 4.4, 22, 18, '#9ad0ff'); r.cyl('hull', cx, 1.0, cz, 5.2, 5.6, 1.6, 18, PAL.dark); r.cyl('hull', cx, 23.2, cz, 5.6, 4.6, 1.6, 18, PAL.dark); r.cyl('gold', cx, 22.3, cz, 5.0, 5.0, 0.3, 18, PAL.gold); r.cyl('gold', cx, 1.9, cz, 5.0, 5.0, 0.3, 18, PAL.gold); CI.collC(cx, cz, 5.8);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; r.cyl('hull', cx + Math.cos(a) * 9, 12, cz + Math.sin(a) * 9, 0.7, 0.9, 24, 8, PAL.steel); r.cyl('glow', cx + Math.cos(a) * 9, 12, cz + Math.sin(a) * 9, 0.12, 0.12, 22, 5, glowC(0.5, 1.6, 3.4)); CI.collC(cx + Math.cos(a) * 9, cz + Math.sin(a) * 9, 1.1); }
    const rings = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.position.set(cx, 4 + i * 4, cz); const t = new THREE.Mesh(new THREE.TorusGeometry(4.2 + (i % 2) * 0.5, 0.16, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.8 + i * 0.1, 3.8), toneMapped: false })); t.rotation.x = Math.PI / 2; g.add(t); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.8, 4), toneMapped: false })); b.position.set(Math.cos(a) * (4.2 + (i % 2) * 0.5), 0, Math.sin(a) * (4.2 + (i % 2) * 0.5)); g.add(b); } r.extra.add(g); rings.push(g); }
    CI.anim((dt, t) => rings.forEach((g, i) => { g.rotation.y += dt * (0.6 + i * 0.2) * (i % 2 ? -1 : 1); g.position.y = 4 + i * 4 + Math.sin(t * 1.4 + i) * 0.25; }));
    // pasarela circular y tuberías
    r.tor('hull', cx, 9.5, cz, 13.5, 0.4, PAL.steel, { rx: Math.PI / 2, a: 4, s: 64 }); r.tor('glow', cx, 10.1, cz, 13.5, 0.06, GOLDG, { rx: Math.PI / 2, a: 4, s: 64 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; r.cyl('hull', cx + Math.cos(a) * 13.5, 4.8, cz + Math.sin(a) * 13.5, 0.2, 0.2, 9.6, 5, PAL.steel); }
    for (const z of [-234.6, -183.4]) { for (let k = 0; k < 4; k++) { r.cyl('hull', 83, 3 + k * 2.4, z, 0.5, 0.5, 64, 8, PAL.steel, { rz: Math.PI / 2 }); r.cyl('glow', 83, 3.28 + k * 2.4, z + (z < -209 ? 0.5 : -0.5), 0.08, 0.08, 62, 5, k % 2 ? COOL : glowC(2.8, 1.4, 0.5), { rz: Math.PI / 2 }); } }
    for (let i = 0; i < 6; i++) { const x = 58 + i * 11; r.cyl('hull', x, 3, -231, 1.9, 1.9, 6, 14, PAL.steel); r.cyl('glass', x, 3.2, -231, 1.6, 1.6, 5, 14, '#8ac8ff'); r.cyl('glow', x, 2.5, -231, 1.4, 1.4, 3.2, 14, glowC(0.3, 1.1, 2.4)); CI.collC(x, -231, 2.2); }
    for (let i = 0; i < 6; i++) { const x = 58 + i * 11; r.cyl('hull', x, 3, -187, 1.9, 1.9, 6, 14, PAL.steel); r.cyl('glow', x, 3, -187, 1.5, 1.5, 4, 14, glowC(2.6, 1.0, 0.4)); CI.collC(x, -187, 2.2); }
    CI.sign(r, 'SALA DEL REACTOR · ZONA DE ALTA ENERGÍA', 82, 16, -235.0, 0, 26, 1.8, '#9fe8ff', 'bold 52px Orbitron,sans-serif'); CI.sign(r, 'PELIGRO · RADIACIÓN', 100, 8, -183.0, Math.PI, 12, 1.2, '#ffd24a', 'bold 48px Orbitron,sans-serif');
    CI.light(cx, 10, cz, glowC(0.7, 1.7, 3.6), 16, 70); CI.light(cx, 20, cz, glowC(0.9, 1.9, 3.8), 9, 60); CI.light(60, 8, -209, glowC(1.2, 1.6, 2.4), 5, 36);
    CI.interact({ pos: new THREE.Vector3(cx - 8, 1.5, cz), r: 7, label: () => 'Observar el núcleo del reactor', act: () => { UI.subtitle('El corazón de la nave: fusión de cristal estelar. Si se apaga, el Consejo también.', 5200); A.play('chime', { f: 220 }); } });
    [[70, -200], [96, -222], [96, -194]].forEach((p, i) => CI.npc(w, { kind: 'civ', role: 'adulto', x: p[0], z: p[1], yaw: i * 2, state: 'wander', area: [56, -230, 112, -188], speed: 0.9, cloth: '#e8802a', seed: 1110 + i, name: 'Ingeniero ' + CN.makeName(rng), lines: ['Ni se te ocurra tocar eso. Ni eso. Ni eso tampoco.', 'El núcleo canta cuando está contento. Hoy canta desafinado.', 'Llevo ocho ciclos sin ver el sol. Ni lo echo de menos. Casi.'] }));
    CI.npc(w, { kind: 'soldado', role: 'soldado', x: 56, z: -209, yaw: Math.PI / 2, seed: 1120 });
  };

  // ---------------- BIBLIOTECA ----------------
  let BOOKS = null;
  function booksTex() {
    return BOOKS || (BOOKS = canvasTex(512, 512, (g, w, h) => {
      const r = mulberry32(12); g.fillStyle = '#2a1c10'; g.fillRect(0, 0, w, h); const lv = 8, lh = h / lv;
      for (let l = 0; l < lv; l++) { const y0 = l * lh; g.fillStyle = '#16100a'; g.fillRect(0, y0 + lh - 6, w, 6); let x = 2; while (x < w - 6) { const bw = 6 + r() * 14, bh = lh * (0.62 + r() * 0.32); const hue = r() * 360; g.fillStyle = `hsl(${hue},${35 + r() * 35}%,${24 + r() * 26}%)`; g.fillRect(x, y0 + lh - 6 - bh, bw, bh); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + bw - 2, y0 + lh - 6 - bh, 2, bh); g.fillStyle = 'rgba(255,230,160,0.55)'; g.fillRect(x + 2, y0 + lh - 6 - bh + 6, bw - 5, 2); if (r() < 0.2) g.fillRect(x + 2, y0 + lh - 6 - bh + bh * 0.5, bw - 5, 2); x += bw + 1; } }
    }, { wrapS: THREE.ClampToEdgeWrapping }));
  }
  B.biblioteca = function (R, w) {
    const r = R.biblioteca, rng = mulberry32(1203), bt = booksTex(), bm = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.9, side: THREE.DoubleSide });
    for (const x of [-56, -47, -38, -29]) for (const [z0, z1] of [[-288, -273], [-261, -246]]) {
      const len = z1 - z0, cz = (z0 + z1) / 2; r.box('hull', x, 7, cz, 1.2, 14, len, '#3a2a1a'); r.box('gold', x, 14.1, cz, 1.6, 0.3, len + 0.4, PAL.gold); r.box('gold', x, 0.2, cz, 1.6, 0.4, len + 0.4, PAL.gold); CI.coll(x - 0.9, z0, x + 0.9, z1);
      for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 13.4), bm); m.rotation.y = s * Math.PI / 2; m.position.set(x + s * 0.62, 7, cz); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / 8); bm.map.wrapS = THREE.RepeatWrapping; r.extra.add(m); }
      for (let k = 0; k < 4; k++) r.box('glow', x, 3 + k * 3.2, cz, 1.3, 0.05, len - 1, k % 2 ? WARM : glowC(1.8, 1.4, 0.8), { k: 0.6 });
    }
    P.table(r, -18, -258, 6, 2.2, { top: '#5a3a22' }); P.table(r, -18, -276, 6, 2.2, { top: '#5a3a22' });
    for (const z of [-258, -276]) { r.box('glow', -18, 1.5, z, 0.5, 0.5, 0.5, WARM); r.cyl('hull', -18, 1.1, z, 0.04, 0.04, 0.4, 5, PAL.dark); for (const s of [-1, 1]) { P.chair(r, -18 + s * 1.4, z + 1.8, Math.PI, { c: '#2b3556' }); if (rng() < 0.7) CN.seat(r.B, CN.alienSpec(rng, { h: 1.5, robe: 'robe' }), rng, -18 + s * 1.4, 0, z + 1.6, Math.PI, { seatY: 0.52, scale: 0.85 }); } }
    r.cyl('glow', -14, 7, -267, 0.5, 0.5, 12, 10, glowC(0.7, 1.9, 3.8)); r.cyl('hull', -14, 0.5, -267, 1.4, 1.6, 1.0, 12, PAL.navy2); CI.collC(-14, -267, 1.7);
    // terminales
    P.screen(r, -11.5, 2.4, -258, 3.2, 1.8, -Math.PI / 2, COOL); P.console(r, -11.4, -258, 1.2, 3, -Math.PI / 2, COOL); P.screen(r, -11.5, 2.4, -276, 3.2, 1.8, -Math.PI / 2, GOLDG); P.console(r, -11.4, -276, 1.2, 3, -Math.PI / 2, GOLDG);
    CI.interact({ pos: new THREE.Vector3(-12, 1.6, -258), r: 4.2, label: () => 'Consultar tu expediente en el Archivo del Consejo', act: () => { if (G.law) G.law.showRecord(); } });
    CI.interact({ pos: new THREE.Vector3(-12, 1.6, -276), r: 4.2, label: () => 'Consultar el Archivo de mundos visitados', act: () => { const v = Object.keys(G.visited).map(id => { const p = PLANET_BY_ID[id]; return p ? p.name : id; }); UI.toast('ARCHIVO DE MUNDOS · ' + (v.length ? v.join(', ') : 'Aún no has visitado ningún mundo.'), 7000); } });
    CI.sign(r, 'BIBLIOTECA · ARCHIVO GALÁCTICO', -9.9, 10.5, -267, -Math.PI / 2, 22, 1.8, '#ffe08a', 'bold 50px Orbitron,sans-serif');
    CI.npc(w, { kind: 'civ', role: 'adulto', x: -20, z: -267, yaw: 1, state: 'wander', area: [-26, -271, -12, -263], cloth: '#5a1f6a', speed: 0.8, seed: 1210, name: 'Archivista ' + CN.makeName(rng), lines: ['Cada crimen se archiva. Cada buena acción, también. Más lentamente.', 'Su expediente está en la terminal de la izquierda. Es discreto. Casi.', 'Aquí se guardan los nombres de todos los que pisaron la nave. Y de por qué.'] });
    CI.light(-30, 14, -267, WARM, 6, 50); CI.light(-50, 14, -267, WARM, 6, 50); CI.light(-16, 12, -250, WARM, 5, 36);
  };

  // ---------------- MERCADO ----------------
  B.mercado = function (R, w) {
    const r = R.mercado, rng = mulberry32(1304), names = ['CRISTALES', 'ESPECIAS', 'REPUESTOS', 'ARMAS LEGALES', 'TÉ ESTELAR', 'HOLOJUEGOS', 'TEXTILES', 'MASCOTAS'], cols = ['#c0463a', '#3a7ac0', '#3aa86a', '#c0a03a', '#8a3ac0', '#3ab0c0', '#c05a8a', '#6a8a3a'];
    for (let i = 0; i < 8; i++) {
      const row = i < 4 ? 0 : 1, k = i % 4, x = 22 + k * 15, z = row ? -246.6 : -288.4, dir = row ? 1 : -1, face = row ? 1 : -1;
      r.box('deco', x, 0.55, z + face * 2.6, 6, 1.1, 1.4, '#5a3a22'); r.box('hull', x, 1.15, z + face * 2.6, 6.2, 0.14, 1.6, PAL.dark); r.box('hull', x, 2.4, z, 6.4, 4.8, 0.4, PAL.navy2); CI.coll(x - 3.1, z + face * 2.6 - 0.8, x + 3.1, z + face * 2.6 + 0.8); CI.coll(x - 3.2, z - 0.3, x + 3.2, z + 0.3);
      for (const s of [-1, 1]) r.cyl('hull', x + s * 3.1, 2.6, z + face * 2.6, 0.12, 0.12, 5.2, 6, PAL.steel);
      r.box('deco', x, 5.1, z + face * 1.3, 6.8, 0.16, 3.6, cols[i], { rx: face * 0.28 }); for (let q = 0; q < 6; q++) r.box('deco', x - 3 + q * 1.2, 5.12, z + face * 1.3, 0.6, 0.18, 3.7, PAL.white, { rx: face * 0.28 });
      const GL = [glowC(2.8, 0.7, 0.5), glowC(0.6, 1.4, 3.2), glowC(2.6, 2.2, 0.5), glowC(1.4, 2.6, 0.9)];
      for (let q = 0; q < 10; q++) { const gx = x - 2.6 + q * 0.58; if (q % 2) r.sph('glow', gx, 1.4 + (q % 3) * 0.28, z + face * 2.6, 0.2 + rng() * 0.1, GL[(q + i) % 4]); else r.sph('deco', gx, 1.4 + (q % 3) * 0.28, z + face * 2.6, 0.2 + rng() * 0.1, cols[(q + i) % 8]); }
      for (let q = 0; q < 4; q++) for (let s = 0; s < 6; s++) r.box('deco', x - 2.6 + s * 1.0, 1.0 + q * 1.0, z + face * 0.3, 0.6, 0.5, 0.3, cols[(i + q + s) % 8], { j: 0.2 });
      CI.sign(r, names[i], x, 6.4, z + face * 0.1, row ? Math.PI : 0, 5.6, 0.9, '#ffe08a', 'bold 52px Orbitron,sans-serif');
      CI.npc(w, { kind: 'mercader', role: 'comerciante', x, z: z + face * 1.5, yaw: face > 0 ? 0 : Math.PI, seed: 1310 + i, name: 'Mercader ' + CN.makeName(rng), cloth: cols[i], speed: 0.5 });
    }
    for (let i = 0; i < 10; i++) { const x = 14 + i * 6, z = -267; r.sph('glow', x, 8 + Math.sin(i) * 0.3, z, 0.28, [WARM, COOL, glowC(2.6, 0.7, 1.9), GOLDG][i % 4]); }
    r.box('hull', 41, 8, -267, 62, 0.06, 0.06, PAL.steel); r.cyl('hull', 41.5, 0.8, -267, 2.2, 2.4, 1.6, 16, PAL.wallL); r.cyl('glass', 41.5, 1.7, -267, 1.9, 1.9, 0.2, 16, '#3aa8d0'); r.sph('glow', 41.5, 3.4, -267, 0.5, glowC(0.5, 1.8, 3.2)); r.cyl('hull', 41.5, 2.4, -267, 0.2, 0.2, 2.4, 6, PAL.steel); CI.collC(41.5, -267, 2.6);
    for (let i = 0; i < 6; i++) P.crate(r, 70 + (i % 2) * 1.2, -290 + i * 2.2, 1.6, { c: PAL.navy2 });
    CI.sign(r, 'MERCADO INTERESTELAR', 9.9, 9.4, -267, Math.PI / 2, 15, 1.4, '#ffe08a', 'bold 52px Orbitron,sans-serif');
    CI.interact({ pos: new THREE.Vector3(22, 1.4, -284), r: 8, label: () => 'Recoger obsequios para los aldeanos (+3)', enabled: () => !!(G.social && G.social.gifts < 12), act: () => { G.social.gifts = Math.min(12, G.social.gifts + 3); A.play('pearl'); UI.toast('Un mercader te regala unos obsequios. Regalos disponibles: ' + G.social.gifts, 3600); } });
    for (let i = 0; i < 4; i++) CI.npc(w, { kind: 'civ', role: 'adulto', x: 18 + i * 14, z: -267, yaw: i * 1.3, state: 'wander', area: [12, -278, 70, -256], speed: 1.0, seed: 1330 + i });
    CI.npc(w, { kind: 'soldado', role: 'soldado', x: 14, z: -258, yaw: 0, seed: 1340 });
    CI.light(25, 12, -267, WARM, 6, 40); CI.light(55, 12, -267, WARM, 6, 40); CI.light(41, 12, -250, glowC(1.8, 1.2, 1.9), 5, 34);
  };
})();
