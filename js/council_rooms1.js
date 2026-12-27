/* ============================================================
   NINPHADORAH — council_rooms1.js
   Hangar, Gran Avenida, Cuartel, Armería, Comedor, Recreación.
   ============================================================ */
'use strict';

(function () {
  const CI = G.councilInt, P = CI.props, PAL = CI.PAL, CN = G.cnpc, WARM = CI.WARM, COOL = CI.COOL, GOLDG = CI.GOLDG, glowC = CI.glowC;
  const B = CI.builders = CI.builders || {};
  const rr = (rng, a, b) => a + (b - a) * rng();

  // ---------------- HANGAR ----------------
  B.hangar = function (R, w) {
    const r = R.hangar, rng = mulberry32(101);
    // marcas del suelo
    r.box('glow', 0, 0.03, 30, 0.8, 0.06, 56, COOL); r.box('glow', 0, 0.03, 100, 0.8, 0.06, 52, COOL); r.box('glow', -14, 0.03, 4, 0.5, 0.06, 6, GOLDG); r.box('glow', 14, 0.03, 4, 0.5, 0.06, 6, GOLDG);
    for (let i = 0; i < 14; i++) { r.box('glow', -9 + i * 0.0, 0.04, 6 + i * 4, 3, 0.06, 0.3, i % 2 ? GOLDG : COOL); }
    for (let x = -44; x <= 44; x += 8) { r.box('hull', x, 0.03, 126, 4, 0.05, 3, (x / 8) % 2 ? '#d8b43a' : '#1a1c24'); }
    // plataforma de la nave del jugador
    r.cyl('hull', 0, 0.03, 75, 19, 19, 0.06, 48, PAL.navy2); r.tor('glow', 0, 0.07, 75, 19, 0.2, GOLDG, { rx: Math.PI / 2, a: 4, s: 64 }); r.tor('glow', 0, 0.07, 75, 16, 0.1, COOL, { rx: Math.PI / 2, a: 4, s: 64 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; r.box('glow', Math.cos(a) * 19.8, 0.08, 75 + Math.sin(a) * 19.8, 0.5, 0.1, 0.5, i % 2 ? WARM : COOL); }
    // cazas del Consejo aparcados
    [[-30, 34, 0.3], [30, 34, -0.3], [-35, 100, Math.PI * 0.5], [35, 102, -Math.PI * 0.5], [-20, 118, 0.1], [22, 120, -0.1]].forEach(([x, z, yaw], i) => {
      r.cyl('hull', x, 0.03, z, 11, 11, 0.06, 32, PAL.navy2); r.tor('glow', x, 0.07, z, 11, 0.14, i % 2 ? COOL : GOLDG, { rx: Math.PI / 2, a: 4, s: 40 });
      const f = G.council.buildFighter(1.05, 'fighter'); f.position.set(x, 1.55, z); f.rotation.y = yaw + Math.PI; r.extra.add(f); CI.collC(x, z, 9);
      for (const s of [-1, 1]) { r.cyl('hull', x + s * 4 * Math.cos(yaw), 0.6, z - s * 4 * Math.sin(yaw), 0.18, 0.28, 1.2, 6, PAL.dark); }
    });
    // pórticos-grúa
    [14, 54, 94].forEach(z => { r.box('hull', 0, 25, z, 96, 1.4, 2.4, PAL.steel); r.box('gold', 0, 25.75, z, 96, 0.16, 2.6, PAL.gold); r.box('glow', 0, 24.2, z, 94, 0.1, 0.3, COOL); });
    for (const s of [-1, 1]) { r.box('hull', s * 40, 26, 66, 1.4, 1.4, 130, PAL.steel); r.box('glow', s * 40, 25.2, 66, 0.2, 0.1, 128, GOLDG); }
    [[-20, 54], [16, 94], [4, 14], [-34, 94]].forEach(([x, z], i) => { r.cyl('hull', x, 18, z, 0.06, 0.06, 14, 5, PAL.dark); r.box('hull', x, 11, z, 1.6, 1.0, 1.6, PAL.dark); r.box('glow', x, 10.4, z, 1.0, 0.1, 1.0, i % 2 ? GOLDG : COOL); });
    // contenedores
    for (let i = 0; i < 18; i++) { const sx = i % 2 ? 1 : -1, x = sx * rr(rng, 36, 45), z = 62 + Math.floor(i / 2) * 6.2 + rr(rng, -0.5, 0.5); P.crate(r, x, z, rr(rng, 2.6, 3.6), { c: [PAL.navy, PAL.navy2, '#3a4a5a', '#5a3a2a'][(rng() * 4) | 0], ry: rr(rng, -0.1, 0.1) }); if (rng() < 0.5) r.box('hull', x, 5.4, z, 2.6, 2.6, 2.6, [PAL.navy, '#3a4a5a'][(rng() * 2) | 0], { ry: rr(rng, -0.2, 0.2) }); }
    // depósitos de combustible
    for (let i = 0; i < 3; i++) { const z = 14 + i * 14; r.cyl('hull', 43, 4.5, z, 2.6, 2.6, 9, 14, PAL.steel); r.cyl('gold', 43, 9.1, z, 2.8, 2.6, 0.4, 14, PAL.gold); r.cyl('hull', 43, 0.3, z, 3, 3, 0.6, 14, PAL.dark); r.box('glow', 40.5, 4.5, z, 0.1, 5, 0.5, COOL); CI.collC(43, z, 3); r.cyl('hull', 43, 12, z, 0.35, 0.35, 5, 8, PAL.steel); }
    r.box('hull', 44.4, 13.5, 28, 1.2, 1.2, 40, PAL.steel); r.box('glow', 43.7, 13.5, 28, 0.1, 0.4, 38, GOLDG);
    // cabina de la torre de control
    const gx = -40, gz = 18; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { r.box('hull', gx + sx * 6.2, 3.5, gz + sz * 7, 0.8, 7, 0.8, PAL.steel); }
    r.box('hull', gx, 7.2, gz, 14, 0.5, 16, PAL.navy2); r.box('glass', gx, 9.6, gz, 14, 4.4, 16, '#8fd0ff'); r.box('hull', gx, 12, gz, 14.6, 0.5, 16.6, PAL.navy); r.box('glow', gx, 7.6, gz + 8.05, 13, 0.1, 0.1, COOL); CI.coll(gx - 6.8, gz - 7.8, gx + 6.8, gz + 7.8);
    P.console(r, gx, gz + 4, 8, 1.6, Math.PI, COOL); r.cyl('hull', gx + 4.2, 0.1, gz + 11, 0.1, 0.1, 0.2, 4, PAL.dark);
    // peldaños de la torre (decoración)
    for (let i = 0; i < 8; i++) r.box('hull', gx + 8 + i * 0.0 + 0.0, 0.4 + i * 0.85, gz + 11 - i * 1.4, 2.4, 0.18, 1.2, PAL.steel);
    // marcos y puerta norte
    CI.sign(r, 'HANGAR PRINCIPAL · CONSEJO INTERGALÁCTICO', 0, 19, 1.05, 0, 34, 3.2, '#ffe08a', 'bold 56px Orbitron,sans-serif'); CI.emblem(r, 0, 25, 1.05, 0, 7);
    CI.sign(r, '▲ GRAN AVENIDA · TRIBUNAL', 0, 9.5, 1.05, 0, 16, 1.4, '#9fe8ff', 'bold 52px Orbitron,sans-serif');
    // boca del hangar
    for (const s of [-1, 1]) { r.box('gold', s * 47.4, 15, 128.2, 1.6, 30, 2.4, PAL.gold); r.box('glow', s * 46.5, 12, 129.2, 0.2, 24, 0.3, COOL); }
    r.box('hull', 0, 26.5, 128.6, 96, 7, 3.2, PAL.navy); r.box('gold', 0, 23, 129.6, 96, 0.5, 0.6, PAL.gold); r.box('glow', 0, 22.4, 129.4, 94, 0.16, 0.16, COOL);
    CI.forceField(r, 0, 11, 129.4, 94, 21.5, 0, new THREE.Color(0.2, 0.75, 2.3)); CI.sign(r, 'CAMPO DE CONTENCIÓN ACTIVO', 0, 23.8, 127.4, Math.PI, 30, 1.8, '#7ac8ff', 'bold 48px Orbitron,sans-serif');
    // luces de guía animadas
    const dots = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, 0.7), toneMapped: false })); m.position.set(i % 2 ? 2.4 : -2.4, 0.4, 0); r.extra.add(m); dots.push(m); }
    CI.anim((dt, t) => dots.forEach((m, i) => { const u = ((t * 0.4 + i / 12) % 1); m.position.z = 125 - u * 118; m.position.x = (i % 2 ? 1 : -1) * 2.4; m.material.color.setScalar(0.4 + Math.sin(u * Math.PI) * 2.2); }));
    // PNJ
    [[-24, 18], [24, 22], [-26, 88], [26, 84]].forEach(([x, z], i) => CI.npc(w, { kind: 'soldado', role: 'soldado', x, z, yaw: i * 1.7, route: [[x, z, 2], [x + (i % 2 ? -14 : 14), z + 12, 2], [x + (i % 2 ? -14 : 14), z + 30, 2], [x, z + 18, 2]], seed: 300 + i, name: 'Cabo ' + CN.makeName(rng) }));
    CI.spots.customs = CI.npc(w, { kind: 'oficial', role: 'oficial', x: 5, z: 56, yaw: -2.2, name: 'Oficial de aduanas ' + CN.makeName(rng), seed: 5, lines: ['Bienvenido a bordo de la nave del Consejo. Todo tripulante debe presentarse en el Tribunal.', 'Esa nave es suya, ¿no? Bonito casco. No estacione donde no debe.', 'Las armas, enfundadas. Es la única regla que importa aquí.'] });
    [[-30, 40, -26, 32, -10, 46], [30, 100, 24, 90, 44, 112]].forEach((a, i) => CI.npc(w, { kind: 'civ', role: 'adulto', x: a[0], z: a[1], yaw: i, state: 'wander', area: [a[2] - 6, a[3], a[4], a[5]], cloth: '#e8802a', speed: 1.1, seed: 710 + i, lines: ['Revisando los inyectores. Otra vez.', 'Estos cazas piden más aceite que un presidente.', 'Cuidado con los cables.'] }));
    CI.npc(w, { kind: 'civ', role: 'adulto', x: -28, z: 70, yaw: 1, state: 'wander', area: [-44, 62, -20, 112], cloth: '#e8802a', seed: 713, lines: ['Trabajo en el hangar hace cuarenta ciclos. Todos los visitantes me parecen el mismo.'] });
  };

  // ---------------- GRAN AVENIDA ----------------
  B.avenida = function (R, w) {
    const r = R.avenida, rng = mulberry32(202);
    r.box('carpet', 0, 0.045, -160, 6, 0.1, 318, '#ffffff', { j: 0 }); r.box('gold', -3.1, 0.06, -160, 0.2, 0.12, 318, PAL.gold); r.box('gold', 3.1, 0.06, -160, 0.2, 0.12, 318, PAL.gold);
    for (let z = -10; z > -316; z -= 20) for (const s of [-1, 1]) { P.pillar(r, s * 6.6, z, 0.65, 14); }
    for (let z = -20; z > -316; z -= 20) for (const s of [-1, 1]) { CI.banner(r, s * 8.05, 8.4, z, -s * Math.PI / 2, 2.6, 5.4); }
    for (let z = -4; z > -318; z -= 20) { r.box('glow', 0, 13.8, z, 8, 0.12, 0.3, GOLDG); r.box('hull', 0, 13.6, z, 17, 0.5, 1.4, PAL.navy2); r.box('gold', 0, 13.3, z, 17, 0.14, 1.6, PAL.gold); }
    for (let z = -4; z > -318; z -= 6) for (const s of [-1, 1]) r.box('glow', s * 4.4, 0.05, z, 0.12, 0.08, 2.6, i2c(z));
    function i2c(z) { return (Math.round(z / 6) % 2) ? COOL : GOLDG; }
    // estatuas en las pilastras
    [-50, -110, -150, -205, -265, -300].forEach((z, i) => { P.statue(r, i % 2 ? 7.6 : -7.6, z + 5, i % 2 ? -Math.PI / 2 : Math.PI / 2, 1.0); });
    // mapa holográfico de la galaxia
    r.cyl('hull', 0, 0.6, -165, 3.2, 3.4, 1.2, 24, PAL.navy2); r.cyl('gold', 0, 1.25, -165, 3.4, 3.2, 0.2, 24, PAL.gold); r.tor('glow', 0, 1.35, -165, 3.0, 0.08, COOL, { rx: Math.PI / 2, a: 4, s: 48 }); CI.collC(0, -165, 3.5);
    CI.hologram(r, 0, 4.6, -165, 2.3); CI.sign(r, 'CARTA DE LA GALAXIA', 0, 2.4, -161.3, 0, 4.4, 0.6, '#9fe8ff', 'bold 44px Orbitron,sans-serif');
    CI.interact({ pos: new THREE.Vector3(0, 1.5, -165), r: 5, label: () => 'Examinar la carta galáctica', act: () => { UI.subtitle('Carta galáctica del Consejo: 23 mundos habitados registrados. Cada aldea tiene su base de vigilancia.', 5200); A.play('ok'); } });
    // rótulos sobre cada puerta
    for (const d of r.doors) { if (d.win || d.side === 'N' || d.side === 'S') continue; const name = d.to.name; const x = d.side === 'W' ? -8.15 : 8.15; CI.sign(r, name, x, 9.2, d.c, d.side === 'W' ? Math.PI / 2 : -Math.PI / 2, 9, 1.1, '#ffe08a', 'bold 46px Orbitron,sans-serif'); }
    // puertas del tribunal: hojas doradas abiertas
    for (const s of [-1, 1]) { r.box('gold', s * 8.2, 5.5, -318.5, 2.2, 11, 0.5, PAL.gold, { ry: s * 0.0 }); r.box('glow', s * 8.0, 5.5, -318.05, 0.2, 10, 0.1, GOLDG); }
    CI.sign(r, 'SALA DEL TRIBUNAL', 0, 12.4, -318.3, 0, 12, 1.4, '#ffe08a', 'bold 58px Orbitron,sans-serif'); CI.emblem(r, 0, 9.6, -318.3, 0, 3.4);
    // PNJ
    [-30, -90, -150, -210, -270].forEach((z, i) => CI.npc(w, { kind: 'soldado', role: 'soldado', x: -4 + (i % 2) * 8, z, yaw: Math.PI / 2, route: [[-4, z - 22, 1.5], [4, z - 40, 1.5], [4, z - 18, 1.5], [-4, z + 4, 2]], seed: 900 + i, name: 'Guardia ' + CN.makeName(rng) }));
    [-318].forEach(z => [-1, 1].forEach(s => CI.npc(w, { kind: 'oficial', role: 'oficial', x: s * 6.5, z: z + 6, yaw: 0, seed: 880 + s, name: 'Centinela ' + CN.makeName(rng), lines: ['El Tribunal está en sesión. Pase con respeto.', 'Si es su primera audiencia, hable cuando se le pregunte. Solo entonces.'] })));
    for (let i = 0; i < 5; i++) CI.npc(w, { kind: 'civ', role: 'adulto', x: -6 + i * 3, z: -40 - i * 55, yaw: rng() * 6, state: 'wander', area: [-5, -300 + 0, 5, -10], speed: 1.15, seed: 40 + i });
  };

  // ---------------- CUARTEL ----------------
  B.cuartel = function (R, w) {
    const r = R.cuartel, rng = mulberry32(303);
    for (let i = 0; i < 6; i++) for (const nz of [-1, 1]) { const x = -44 + i * 6, z = nz < 0 ? -47 : -11; const yaw = 0;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) r.box('hull', x + sx * 1.1, 1.3, z + sz * 0.5, 0.12, 2.6, 0.12, PAL.steel);
      for (const y of [0.5, 1.7]) { r.box('deco', x, y, z, 2.2, 0.2, 1.1, PAL.navy); r.box('deco', x, y + 0.14, z, 2.0, 0.1, 1.0, '#6a7a9a'); r.box('deco', x - 0.8, y + 0.22, z, 0.45, 0.14, 0.7, PAL.white); }
      r.box('glow', x, 2.62, z, 1.4, 0.06, 0.1, COOL); CI.coll(x - 1.2, z - 0.7, x + 1.2, z + 0.7);
      if (rng() < 0.5) CN.seat(r.B, CN.soldierSpec(rng), rng, x + 0.3, 0.45, z, 0, { seatY: 0.5, scale: 0.85, tilt: 0.1 });
    }
    for (let z = -46; z <= -14; z += 4) { r.box('hull', -9 - 0.3 - 1.0, 1.6, z, 1.0, 3.2, 1.4, PAL.navy2); r.box('glow', -9 - 0.3 - 1.52, 2.4, z, 0.04, 0.12, 0.8, COOL); r.box('hull', -9 - 1.0, 3.3, z, 1.0, 0.1, 1.4, PAL.gold); CI.coll(-11.3, z - 0.7, -9, z + 0.7); }
    P.table(r, -26, -29, 4.2, 2.6, { top: '#3a4a5a' }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; P.chair(r, -26 + Math.cos(a) * 2.5, -29 + Math.sin(a) * 1.9, a + Math.PI / 2, { c: PAL.navy }); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; CN.seat(r.B, CN.soldierSpec(rng), rng, -26 + Math.cos(a) * 2.4, 0, -29 + Math.sin(a) * 1.85, -a - Math.PI / 2 + Math.PI, { seatY: 0.52, scale: 0.9 }); }
    for (let i = 0; i < 3; i++) { r.cyl('deco', -40 + i * 3, 0.9, -30, 0.35, 0.4, 1.8, 8, '#8a6a3a'); r.sph('deco', -40 + i * 3, 2.0, -30, 0.3, '#d8b890', { sy: 1.1 }); r.box('hull', -40 + i * 3, 1.3, -29.7, 0.7, 0.18, 0.1, PAL.red || PAL.crim); CI.collC(-40 + i * 3, -30, 0.55); }
    CI.sign(r, 'CUARTEL DE LA GUARDIA', -10.0, 9.0, -29, Math.PI / 2 * 3, 14, 1.4, '#ffe08a', 'bold 50px Orbitron,sans-serif');
    CI.npc(w, { kind: 'soldado', role: 'soldado', x: -20, z: -22, yaw: 1, route: [[-20, -22, 3], [-38, -38, 3], [-20, -40, 3]], seed: 31 });
    CI.npc(w, { kind: 'oficial', role: 'oficial', x: -36, z: -22, yaw: 2.4, seed: 32, name: 'Sargento ' + CN.makeName(rng), lines: ['¡Firmes! Ah, no es usted de los nuestros. Descanse.', 'Los novatos duermen en la litera de arriba. Mala suerte.'] });
    CI.npc(w, { kind: 'soldado', role: 'soldado', x: -30, z: -14, yaw: 3, seed: 33 });
  };

  // ---------------- ARMERÍA ----------------
  B.armeria = function (R, w) {
    const r = R.armeria, rng = mulberry32(404);
    for (let i = 0; i < 6; i++) { const x = 13 + i * 5, z = -47.5; r.box('hull', x, 1.5, z, 3.6, 3.0, 0.4, PAL.navy2); for (let k = 0; k < 4; k++) { r.box('hull', x, 0.7 + k * 0.62, z + 0.35, 3.2, 0.12, 0.28, PAL.dark); r.box('glow', x - 0.7 + (k % 2) * 0.3, 0.78 + k * 0.62, z + 0.48, 2.0, 0.07, 0.07, k % 2 ? COOL : GOLDG); r.box('hull', x, 0.78 + k * 0.62, z + 0.42, 2.4, 0.1, 0.12, '#20242e'); } CI.coll(x - 1.8, z - 0.2, x + 1.8, z + 0.5); }
    for (let i = 0; i < 3; i++) { const x = 16 + i * 10, z = -29; r.box('hull', x, 0.5, z, 2.8, 1.0, 2.8, PAL.navy2); r.box('glass', x, 1.5, z, 2.6, 1.0, 2.6, '#9ac8ff'); r.box('gold', x, 1.05, z, 2.9, 0.1, 2.9, PAL.gold); for (let k = 0; k < 3; k++) r.sph('glow', x - 0.8 + k * 0.8, 1.3, z, 0.22, [COOL, GOLDG, glowC(3, 0.6, 0.6)][k]); CI.coll(x - 1.4, z - 1.4, x + 1.4, z + 1.4); }
    for (let i = 0; i < 4; i++) { const x = 14 + i * 8, z = -13; r.box('hull', x, 0.15, z, 1.8, 0.3, 1.8, PAL.dark); r.box('hull', x, 1.3, z, 0.9, 1.6, 0.5, '#3a4a6a'); r.sph('hull', x, 2.4, z, 0.45, '#1b2238'); r.box('glow', x, 2.4, z + 0.3, 0.5, 0.12, 0.05, COOL); for (const s of [-1, 1]) { r.box('hull', x + s * 0.65, 1.6, z, 0.25, 1.1, 0.35, '#3a4a6a'); r.sph('hull', x + s * 0.65, 2.1, z, 0.28, '#2b3556'); } r.box('hull', x, 0.45, z, 0.7, 0.9, 0.4, '#2b3556'); CI.collC(x, z, 1.1); }
    r.box('glow', 26.5, 1.0, -9, 12, 0.1, 0.2, glowC(3, 0.4, 0.3)); CI.forceField(r, 26.5, 2.4, -9.8, 12, 4.4, 0, new THREE.Color(2.4, 0.4, 0.3));
    CI.sign(r, 'ARMERÍA · ACCESO RESTRINGIDO', 26.5, 5.8, -8.9, Math.PI, 18, 1.4, '#ff8a7a', 'bold 48px Orbitron,sans-serif');
    CI.sign(r, 'ARMERÍA', 10.0, 9.0, -29, -Math.PI / 2 * 3, 8, 1.2, '#ffe08a', 'bold 56px Orbitron,sans-serif');
    P.screen(r, 43.4, 3.5, -30, 6, 3, -Math.PI / 2, COOL); P.screen(r, 43.4, 3.5, -40, 5, 2.4, -Math.PI / 2, GOLDG);
    CI.interact({ pos: new THREE.Vector3(26, 1.5, -29), r: 6.5, label: () => 'Inspeccionar el armamento', act: () => { UI.subtitle('Rifles de pulso Mk-VII, escudos cinéticos y armaduras de gala. Prohibido tocar: el Consejo no presta armas a visitantes.', 5600); A.play('ok'); } });
    CI.npc(w, { kind: 'soldado', role: 'soldado', x: 12, z: -16, yaw: 0.4, seed: 41, name: 'Armero ' + CN.makeName(rng), lines: ['Nada de curiosear. Cada rifle tiene su registro y su dueño.', 'Si busca un arma, hable con el Emperador. Buena suerte.'] });
    CI.npc(w, { kind: 'soldado', role: 'soldado', x: 38, z: -16, yaw: -0.4, seed: 42 });
  };

  // ---------------- COMEDOR ----------------
  B.comedor = function (R, w) {
    const r = R.comedor, rng = mulberry32(505);
    for (const rz of [-72, -86, -100]) for (const tx of [-50, -26]) {
      P.table(r, tx, rz, 18, 2.4, { top: '#7a5a3a', h: 0.95 });
      for (const side of [-1, 1]) { r.box('deco', tx, 0.5, rz + side * 2.0, 17.6, 0.14, 0.7, PAL.crim); r.box('hull', tx, 0.25, rz + side * 2.0, 17.2, 0.5, 0.2, PAL.steel); }
      for (let k = 0; k < 8; k++) { for (const side of [-1, 1]) { if (rng() < 0.82) CN.seat(r.B, CN.alienSpec(rng, { h: 1.5, hv: 0.7, four: 0.1 }), rng, tx - 8 + k * 2.2 + rr(rng, -0.2, 0.2), 0, rz + side * 1.95, side > 0 ? Math.PI : 0, { seatY: 0.62, scale: 0.78 }); } }
      for (let k = 0; k < 8; k++) { const x = tx - 8 + k * 2.2; r.box('deco', x, 1.05, rz - 0.6, 0.5, 0.06, 0.4, ['#d85a3a', '#e8c04a', '#5ab84a', '#c04a9a'][(rng() * 4) | 0]); r.sph('glow', x + 0.7, 1.12, rz + 0.4, 0.09, rng() < 0.5 ? WARM : COOL); }
      r.cyl('hull', tx, 7.5, rz, 0.04, 0.04, 9, 5, PAL.steel); r.tor('gold', tx, 3.2, rz, 2.4, 0.1, PAL.gold, { rx: Math.PI / 2, a: 5, s: 24 }); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; r.sph('glow', tx + Math.cos(a) * 2.4, 3.2, rz + Math.sin(a) * 2.4, 0.2, WARM); }
    }
    // cocina
    r.box('hull', -62.8, 0.55, -86, 1.5, 1.1, 46, PAL.steel); r.box('hull', -62.8, 1.15, -86, 1.6, 0.14, 46, PAL.dark); r.box('glow', -62.1, 1.0, -86, 0.05, 0.1, 44, WARM); CI.coll(-63.6, -109, -62, -63);
    for (let i = 0; i < 8; i++) { const z = -106 + i * 5.2; r.cyl('hull', -62.8, 1.55, z, 0.55, 0.5, 0.8, 10, PAL.steel); r.cyl('glow', -62.8, 2.0, z, 0.3, 0.3, 0.06, 10, i % 2 ? WARM : glowC(2.8, 0.9, 0.4)); }
    for (let i = 0; i < 4; i++) { r.box('hull', -64.8, 5, -100 + i * 12, 1.4, 1.8, 3.2, PAL.dark); r.box('glow', -64.1, 4.4, -100 + i * 12, 0.05, 0.1, 2.4, WARM); }
    r.box('hull', -58, 0.55, -66, 7, 1.1, 2, PAL.navy2); r.box('glow', -58, 1.15, -66, 6.6, 0.06, 1.7, glowC(2.8, 1.4, 0.5)); CI.coll(-61.5, -67, -54.5, -65);
    CI.sign(r, 'COMEDOR · COCINA DEL CONSEJO', -9.8, 9.6, -86, -Math.PI / 2, 24, 1.8, '#ffe08a', 'bold 48px Orbitron,sans-serif');
    CI.interact({ pos: new THREE.Vector3(-58, 1.4, -66), r: 4.6, label: () => 'Pedir estofado de nebulosa (curar)', act: () => { G.player.heal(40); A.play('ok'); UI.toast('Estofado de nebulosa: picante y reconfortante. Salud recuperada.', 3200); } });
    CI.npc(w, { kind: 'cocinero', role: 'adulto', x: -60.4, z: -76, yaw: -Math.PI / 2, state: 'wander', area: [-61.5, -104, -60.5, -68], cloth: '#e8e8ee', speed: 0.9, seed: 51, name: 'Chef ' + CN.makeName(rng) });
    CI.npc(w, { kind: 'cocinero', role: 'adulto', x: -60, z: -96, yaw: -Math.PI / 2, state: 'wander', area: [-61.5, -108, -60.5, -80], cloth: '#e8e8ee', speed: 0.9, seed: 52 });
    CI.npc(w, { kind: 'soldado', role: 'soldado', x: -14, z: -68, yaw: 2, seed: 53 });
    [[-40, -66], [-14, -106]].forEach((p, i) => CI.npc(w, { kind: 'civ', role: 'adulto', x: p[0], z: p[1], yaw: i, state: 'wander', area: [-60, -108, -12, -64], speed: 1.1, seed: 540 + i }));
  };

  // ---------------- RECREACIÓN ----------------
  B.recreacion = function (R, w) {
    const r = R.recreacion, rng = mulberry32(606);
    // pista de baile con baldosas brillantes
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) r.box('glow', 24 + i * 2.6, 0.03, -100 + j * 2.6, 2.4, 0.04, 2.4, [glowC(0.5, 0.9, 2.4), glowC(2.2, 0.6, 1.6), glowC(0.8, 2.0, 1.2)][(i + j) % 3], { k: 0.8 });
    // sofás y mesitas
    [[18, -68, 0], [18, -80, 0], [30, -68, 3.14], [52, -72, 0], [52, -84, 0], [60, -66, 3.14]].forEach(([x, z, yaw], i) => { const s = Math.sin(yaw), c = Math.cos(yaw); r.box('deco', x, 0.4, z, 5, 0.6, 1.8, i % 2 ? '#7a1f6a' : '#1f4a7a', { ry: yaw }); r.box('deco', x - s * 0.8, 0.95, z - c * 0.8, 5, 0.9, 0.4, i % 2 ? '#7a1f6a' : '#1f4a7a', { ry: yaw }); for (const q of [-1, 1]) r.box('deco', x + c * q * 2.6, 0.7, z - s * q * 2.6, 0.4, 0.9, 1.8, i % 2 ? '#8a2f7a' : '#2f5a8a', { ry: yaw }); r.box('glow', x + s * 1.9, 0.5, z + c * 1.9, 0.05, 0.05, 0.05, COOL); P.table(r, x + s * 3.0, z + c * 3.0, 1.8, 1.0, { h: 0.5, top: '#2a2a3a', noColl: true }); r.sph('glow', x + s * 3.0, 0.65, z + c * 3.0, 0.13, [WARM, COOL, GOLDG][i % 3]); const hw = 2.6, hd = 1.0; CI.coll(x - 2.6, z - 1.0, x + 2.6, z + 1.0); if (rng() < 0.8) CN.seat(r.B, CN.alienSpec(rng, { h: 1.5, hv: 0.8 }), rng, x - 1, 0.3, z, yaw + Math.PI, { seatY: 0.55, scale: 0.8 }); if (rng() < 0.7) CN.seat(r.B, CN.alienSpec(rng, { h: 1.5, hv: 0.8 }), rng, x + 1.2, 0.3, z, yaw + Math.PI, { seatY: 0.55, scale: 0.8 }); });
    // barra
    r.box('deco', 30, 0.55, -109, 26, 1.1, 1.6, '#3a2a4a'); r.box('hull', 30, 1.12, -109, 26.4, 0.14, 2.0, PAL.dark); r.box('glow', 30, 0.9, -108.1, 25, 0.08, 0.06, glowC(2.4, 0.5, 2.0)); CI.coll(16.6, -110, 43.4, -108);
    for (let i = 0; i < 16; i++) { const x = 18 + i * 1.6; r.cyl('glow', x, 1.45, -109.2, 0.12, 0.14, 0.55, 6, [glowC(2.8, 0.5, 0.5), glowC(0.5, 2.6, 0.7), glowC(0.6, 1.2, 3.0), glowC(3, 2.2, 0.5)][i % 4]); r.box('hull', x, 3.0 + (i % 2) * 0.6, -110.6, 0.9, 0.08, 0.5, PAL.dark); }
    for (let i = 0; i < 8; i++) { r.cyl('hull', 18 + i * 3.4, 0.45, -106.6, 0.28, 0.28, 0.9, 8, PAL.crim); r.cyl('hull', 18 + i * 3.4, 0.9, -106.6, 0.34, 0.34, 0.1, 8, PAL.gold); if (rng() < 0.65) CN.seat(r.B, CN.alienSpec(rng, { h: 1.5, hv: 0.9 }), rng, 18 + i * 3.4, 0.45, -106.9, Math.PI, { seatY: 0.95, scale: 0.78 }); }
    CI.sign(r, 'BAR · LA NEBULOSA ROJA', 30, 5.6, -111.2, 0, 14, 1.6, '#ff7ad2', 'bold 52px Orbitron,sans-serif');
    CI.npc(w, { kind: 'cocinero', role: 'adulto', x: 30, z: -110.4, yaw: Math.PI, state: 'wander', area: [18, -110.6, 42, -110.2], speed: 0.8, cloth: '#5a1f6a', seed: 61, name: 'Barman ' + CN.makeName(rng), lines: ['¿Una nebulosa roja? Doble. Sin hielo cósmico.', 'Aquí los jueces beben en secreto. Y los condenados, a escondidas.'] });
    CI.interact({ pos: new THREE.Vector3(30, 1.3, -107), r: 6, label: () => 'Pedir una bebida', act: () => { G.player.heal(10); A.play('pearl'); UI.toast('Nebulosa roja: burbujea y sabe a estrellas. (+10 salud)', 2800); } });
    // ventanales al espacio (muro este)
    CI.window(r, 'E', -75, 14, 1.2, 11); CI.window(r, 'E', -97, 14, 1.2, 11);
    // holo-ajedrez
    r.cyl('hull', 40, 0.55, -84, 1.6, 1.8, 1.1, 16, PAL.navy2); r.cyl('gold', 40, 1.12, -84, 1.9, 1.6, 0.14, 16, PAL.gold); CI.hologram(r, 40, 3.0, -84, 1.5); CI.collC(40, -84, 2.0);
    for (const s of [-1, 1]) CN.seat(r.B, CN.alienSpec(rng, { h: 1.6, hv: 0.8, robe: 'robe' }), rng, 40 + s * 3.2, 0, -84, -s * Math.PI / 2, { seatY: 0.6, scale: 0.85 });
    // máquinas recreativas
    for (let i = 0; i < 5; i++) { const x = 12 + i * 2.6, z = -63.4; r.box('hull', x, 1.1, z, 1.7, 2.2, 1.3, [PAL.navy, '#5a1f6a', '#1f4a5a', PAL.crim, '#2a5a2a'][i]); r.box('glow', x, 1.55, z + 0.66, 1.2, 0.9, 0.04, [COOL, glowC(2.4, 0.6, 1.8), glowC(0.6, 2.4, 1.2), GOLDG, glowC(2.8, 0.7, 0.5)][i]); r.box('hull', x, 0.95, z + 0.5, 1.5, 0.18, 0.7, PAL.dark); CI.coll(x - 0.9, z - 0.7, x + 0.9, z + 0.7); }
    CI.interact({ pos: new THREE.Vector3(18, 1.4, -63.4), r: 6.5, label: () => 'Jugar a los marcianitos del Consejo', act: () => { if (!UI.arcadeOn) UI.arcade(); } });
    CI.sign(r, 'SALA DE RECREACIÓN', 9.9, 9.6, -86, Math.PI / 2, 16, 1.4, '#ffe08a', 'bold 50px Orbitron,sans-serif');
    for (let i = 0; i < 5; i++) P.plant(r, 12 + i * 12, -61.8, 1.4, { glow: i % 2 ? COOL : WARM });
    CI.npc(w, { kind: 'soldado', role: 'soldado', x: 14, z: -74, yaw: 1, seed: 62 });
    [[28, -94], [46, -92], [56, -100], [22, -72]].forEach((p, i) => CI.npc(w, { kind: 'civ', role: 'adulto', x: p[0], z: p[1], yaw: i, state: 'wander', area: [12, -106, 64, -64], speed: 1.0, seed: 620 + i }));
  };
})();
