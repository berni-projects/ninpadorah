/* ============================================================
   NINPHADORAH — council_rooms3.js
   Tribunal (jurado de 144 aliens, escenario gigante y trono del Emperador),
   Sala del Emperador, Puente de mando, Observatorio, y el ensamblado
   del mundo (definición de salas, enlaces, entrada y salida).
   ============================================================ */
'use strict';

(function () {
  const CI = G.councilInt, P = CI.props, PAL = CI.PAL, CN = G.cnpc, WARM = CI.WARM, COOL = CI.COOL, GOLDG = CI.GOLDG, glowC = CI.glowC;
  const B = CI.builders = CI.builders || {};
  const rr = (rng, a, b) => a + (b - a) * rng();
  const faceYaw = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

  // ---------------- TRIBUNAL ----------------
  B.tribunal = function (R, w) {
    const r = R.tribunal, rng = mulberry32(1401), S = CI.spots;
    S.podium = { x: 0, z: -405 }; S.herald = { x: -15, z: -401 }; S.prosecutor = { x: 15, z: -401 }; S.doorIn = { x: 0, z: -326 }; S.emperorHead = new THREE.Vector3(0, 15.2, -462);
    // suelo ceremonial
    r.cyl('gold', 0, 0.03, -395, 24, 24, 0.06, 64, PAL.gold); r.cyl('hull', 0, 0.06, -395, 23.4, 23.4, 0.06, 64, '#2a2e44'); r.tor('glow', 0, 0.1, -395, 22.4, 0.14, GOLDG, { rx: Math.PI / 2, a: 4, s: 96 }); r.tor('glow', 0, 0.1, -395, 14, 0.1, COOL, { rx: Math.PI / 2, a: 4, s: 80 });
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; r.box('glow', Math.cos(a) * 18, 0.1, -395 + Math.sin(a) * 18, 0.4, 0.06, 3.6, i % 2 ? GOLDG : COOL, { ry: -a + Math.PI / 2 }); }
    const emb = CI.emblem(r, 0, 0.14, -395, 0, 26); emb.rotation.set(-Math.PI / 2, 0, 0);
    r.box('carpet', 0, 0.05, -368, 6, 0.1, 80, '#ffffff', { j: 0 }); r.box('carpet', 0, 0.05, -433, 6, 0.1, 6, '#ffffff', { j: 0 });
    // podio del acusado
    r.cyl('hull', 0, 0.22, -405, 3.6, 3.9, 0.44, 24, PAL.navy2); r.cyl('gold', 0, 0.46, -405, 3.9, 3.6, 0.1, 24, PAL.gold); r.tor('glow', 0, 0.54, -405, 3.5, 0.08, glowC(3, 0.6, 0.5), { rx: Math.PI / 2, a: 4, s: 40 });
    // estrados del heraldo y del fiscal
    for (const [sx, lab] of [[-1, 'HERALDO'], [1, 'FISCAL']]) { const x = sx * 15, z = -401; r.box('hull', x, 0.6, z, 3.2, 1.2, 2.0, PAL.navy2); r.box('gold', x, 1.25, z, 3.5, 0.14, 2.3, PAL.gold); r.box('hull', x, 1.7, z - 0.7, 2.6, 1.2, 0.12, PAL.dark, { rx: -0.4 }); r.box('glow', x, 1.72, z - 0.66, 2.3, 1.0, 0.04, sx < 0 ? GOLDG : glowC(3, 0.7, 0.6), { rx: -0.4 }); CI.coll(x - 1.8, z - 1.2, x + 1.8, z + 1.2); CI.sign(r, lab, x, 2.6, z + 1.05, 0, 3, 0.55, '#ffe08a', 'bold 40px Orbitron,sans-serif'); }
    // escenario y escalinata
    r.box('hull', 0, 3.5, -456, 76, 7, 40, PAL.navy2); r.box('gold', 0, 7.05, -456, 76.4, 0.3, 40.4, PAL.gold); r.box('carpet', 0, 7.1, -450, 10, 0.1, 28, '#ffffff', { j: 0 });
    for (let i = 0; i < 5; i++) { const hh = 7 * (5 - i) / 6; r.box('hull', 0, hh / 2, -435.5 + i * 1.0, 30 - i * 2, hh, 1.0, i % 2 ? PAL.navy : PAL.navy2); r.box('glow', 0, hh + 0.03, -435.2 + i * 1.0, 29.6 - i * 2, 0.06, 0.08, GOLDG); }
    r.box('glow', 0, 3.6, -435.95, 70, 0.12, 0.1, GOLDG); r.box('glow', 0, 0.3, -435.95, 70, 0.12, 0.1, COOL);
    for (let i = 0; i < 9; i++) { const x = -32 + i * 8; r.box('gold', x, 3.5, -436.1, 0.7, 6.4, 0.3, PAL.gold); r.cone('gold', x, 7.9, -436.1, 0.5, 1.5, 4, PAL.gold); }
    CI.emblem(r, 0, 3.6, -435.7, 0, 7.5); CI.coll(-38, -476, 38, -435.5); CI.coll(-15, -436, 15, -430);
    // estrado del trono (nivel 2)
    r.box('hull', 0, 8.5, -463, 26, 3, 20, PAL.navy); r.box('gold', 0, 10.05, -463, 26.4, 0.3, 20.4, PAL.gold); for (let i = 0; i < 4; i++) { r.box('hull', 0, 7.4 + i * 0.75, -452.8 + i * 0.5, 14 - i * 1, 0.75, 0.9, PAL.navy2); r.box('glow', 0, 7.8 + i * 0.75, -452.35 + i * 0.5, 13.6 - i, 0.05, 0.08, GOLDG); }
    // trono gigante
    r.box('gold', 0, 11.2, -463, 7.2, 2.2, 5.2, PAL.gold); r.box('hull', 0, 11.5, -463, 6.2, 1.6, 4.4, PAL.crim); r.box('gold', 0, 18, -466.6, 8.6, 15.2, 1.6, PAL.gold); r.box('hull', 0, 17.5, -465.7, 6.8, 12.6, 0.2, PAL.crim);
    for (const s of [-1, 1]) { r.box('gold', s * 4.2, 12.6, -463.2, 1.6, 3.6, 5.4, PAL.gold); r.sph('gold', s * 4.2, 14.6, -461, 0.9, PAL.gold2); r.box('gold', s * 4.9, 19.2, -466.6, 1.2, 18, 1.2, PAL.gold); r.cone('gold', s * 4.9, 29.6, -466.6, 0.8, 3.2, 5, PAL.gold2); }
    r.tor('glow', 0, 20.5, -467.2, 8.6, 0.3, GOLDG, { a: 5, s: 64 }); r.tor('glow', 0, 20.5, -467.3, 7.0, 0.14, COOL, { a: 5, s: 64 }); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; r.cone('gold', Math.cos(a) * 9.6, 20.5 + Math.sin(a) * 9.6, -467.2, 0.35, 2.4, 4, PAL.gold2, { rz: a - Math.PI / 2 }); }
    CI.emblem(r, 0, 21.5, -465.7, 0, 7.5); CI.coll(-4.6, -467, 4.6, -460.4);
    const espec = { name: 'Emperador', h: 2.75, w: 1.25, skin: '#c8b0ea', skin2: '#8a70b8', eye: '#ffe08a', ex: ['halo', 'robe', 'glowFace', 'bigEars'], cloth: '#d4aa4c', arms: 4, pitch: 0.7 };
    S.emperorSeat = CN.seat(r.B, espec, mulberry32(77), 0, 12.3, -463.2, 0, { seatY: 0.35, scale: 1.65, arm: -0.55 }); S.emperor = { name: 'Gran Emperador Xar\'Thul VII', pos: new THREE.Vector3(0, 15.2, -463) };
    // visires en tronos menores
    for (const [x, z] of [[-17, -461], [17, -461], [-27, -454], [27, -454]]) { r.box('gold', x, 8.0, z, 3.6, 1.8, 3, PAL.gold); r.box('hull', x, 9.0, z - 1.2, 3.4, 4.2, 0.6, PAL.crim); r.box('gold', x, 9.0, z - 1.5, 3.6, 4.6, 0.3, PAL.gold); const sp = CN.alienSpec(rng, { h: 2.1, hv: 0.5, robe: 'robe', ex: ['halo'] }); CN.seat(r.B, sp, rng, x, 8.9, z - 0.2, faceYaw(x, z, 0, -400), { seatY: 0.3, scale: 1.25, arm: -0.6 }); CI.collC(x, z, 2); }
    // guardias de honor en el escenario
    [[-34, -438], [34, -438], [-34, -472], [34, -472], [-10, -440], [10, -440]].forEach(([x, z], i) => CN.stand(r.B, CN.soldierSpec(rng, { cloth: '#7a1426' }), rng, x, 7.1, z, faceYaw(x, z, 0, -400), { role: 'oficial', scale: 1.15, rifle: true }));
    // estatuas gigantes flanqueando el escenario
    for (const s of [-1, 1]) { r.box('hull', s * 52, 4, -448, 7, 8, 7, PAL.navy2); r.box('gold', s * 52, 8.15, -448, 7.4, 0.3, 7.4, PAL.gold); const sp = CN.alienSpec(rng, { h: 2.4, hv: 0.3, robe: 'robe', ex: ['halo'] }); sp.skin = sp.skin2 = '#d4aa4c'; sp.cloth = '#c9a040'; sp.eye = '#fff0b0'; CN.stand(r.B, sp, rng, s * 52, 8.3, -448, faceYaw(s * 52, -448, 0, -400), { scale: 3.2 }); CI.coll(s * 52 - 3.8, -451.8, s * 52 + 3.8, -444.2); }
    // bancadas del jurado (6 filas × 12 por lado)
    const jur = [];
    for (const sgn of [-1, 1]) for (let row = 0; row < 6; row++) {
      const xr = 29 + row * 5.0, h = 0.9 * (row + 1), tx = sgn * xr;
      r.box('hull', tx, h / 2, -407, 5.0, h, 86, row % 2 ? PAL.navy : PAL.navy2); r.box('gold', tx - sgn * 2.5, h + 0.06, -407, 0.2, 0.12, 86, PAL.gold); r.box('glow', tx - sgn * 2.52, h - 0.05, -407, 0.06, 0.08, 86, row % 2 ? COOL : GOLDG);
      r.box('hull', tx - sgn * 1.2, h + 0.85, -407, 1.5, 0.12, 82, '#5a5a78'); r.box('hull', tx - sgn * 0.45, h + 0.4, -407, 0.1, 0.8, 82, PAL.navy2);
      for (let j = 0; j < 12; j++) {
        const z = -445 + j * 7.0 + rr(rng, -0.3, 0.3), sp = CN.alienSpec(rng, { h: 1.5, hv: 0.9, robe: 'robe', cloth: ['#7a1426', '#1f3a7a', '#3a1f7a', '#1f5a4a', '#7a5a1f'][(row + j) % 5] });
        CN.seat(r.B, sp, rng, tx + sgn * 0.9, h, z, faceYaw(tx, z, 0, -405) + rr(rng, -0.12, 0.12), { seatY: 0.65, scale: 0.86 }); r.box('deco', tx + sgn * 1.7, h + 0.45, z, 0.5, 0.9, 1.6, PAL.crim);
        jur.push({ x: tx - sgn * 1.2, y: h + 1.02, z, side: sgn, row, j });
      }
    }
    CI.coll(25.4, -451, 59.5, -363); CI.coll(-59.5, -451, -25.4, -363);
    // lámparas de voto (InstancedMesh)
    const lampG = new THREE.BoxGeometry(0.7, 0.18, 0.7), lampM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), lamps = new THREE.InstancedMesh(lampG, lampM, jur.length), mt = new THREE.Matrix4(), col = new THREE.Color();
    jur.forEach((j, i) => { mt.makeTranslation(j.x, j.y, j.z); lamps.setMatrixAt(i, mt); col.setRGB(0.2, 0.8, 1.6); lamps.setColorAt(i, col); }); lamps.instanceColor.needsUpdate = true; lamps.frustumCulled = false; r.extra.add(lamps);
    S.jury = { list: jur, lamps, set(i, c) { lamps.setColorAt(i, c); lamps.instanceColor.needsUpdate = true; }, all(c) { for (let i = 0; i < jur.length; i++) lamps.setColorAt(i, c); lamps.instanceColor.needsUpdate = true; } };
    // galería del público (sur)
    for (const sgn of [-1, 1]) for (let row = 0; row < 3; row++) {
      const z = -334 - row * 4.2, h = 0.55 * (row + 1);
      r.box('hull', sgn * 38, h / 2, z, 56, h, 3.4, PAL.navy2); r.box('glow', sgn * 38, h, z + 1.72, 56, 0.06, 0.06, row % 2 ? COOL : GOLDG);
      for (let k = 0; k < 9; k++) { const x = sgn * (14 + k * 6.0 + rr(rng, -0.4, 0.4)); if (rng() < 0.88) CN.seat(r.B, CN.alienSpec(rng, { h: 1.5, hv: 0.9, four: 0.14 }), rng, x, h, z, Math.PI + rr(rng, -0.25, 0.25), { seatY: 0.6, scale: 0.82 }); }
    }
    CI.coll(9, -345, 69, -331); CI.coll(-69, -345, -9, -331);
    // arañas de luces y emblema de techo
    const ce = CI.emblem(r, 0, 43.5, -395, 0, 44); ce.rotation.set(Math.PI / 2, 0, 0);
    r.tor('glow', 0, 43.6, -395, 25, 0.3, GOLDG, { rx: Math.PI / 2, a: 5, s: 96 }); r.tor('glow', 0, 43.6, -395, 37, 0.2, COOL, { rx: Math.PI / 2, a: 5, s: 96 });
    for (const [x, z] of [[-30, -350], [30, -350], [-30, -440], [30, -440], [0, -395]]) { r.cyl('hull', x, 38, z, 0.12, 0.12, 12, 5, PAL.steel); r.tor('gold', x, 31.8, z, 4.6, 0.22, PAL.gold, { rx: Math.PI / 2, a: 5, s: 32 }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; r.sph('glow', x + Math.cos(a) * 4.6, 31.5, z + Math.sin(a) * 4.6, 0.34, WARM); r.cone('gold', x + Math.cos(a) * 4.6, 30.8, z + Math.sin(a) * 4.6, 0.22, 1.2, 4, PAL.gold, { rx: Math.PI }); } r.sph('glow', x, 31, z, 0.9, GOLDG); }
    // estandartes y ventanales
    for (const s of [-1, 1]) { for (const z of [-338, -384, -425, -465]) CI.banner(r, s * 71.2, 22, z, -s * Math.PI / 2, 6, 22); }
    for (const s of [-1, 1]) { for (const c of [-362, -405, -445]) CI.window(r, s < 0 ? 'W' : 'E', c, 20, 16, 40); }
    CI.banner(r, -20, 24, -475, 0, 8, 26); CI.banner(r, 20, 24, -475, 0, 8, 26);
    CI.sign(r, 'TRIBUNAL SUPREMO DEL CONSEJO INTERGALÁCTICO', 0, 41.2, -475.2, 0, 60, 3.6, '#ffe08a', 'bold 60px Orbitron,sans-serif');
    CI.sign(r, 'LA JUSTICIA ES UNA ESTRELLA: NO SE APAGA', 0, 38.6, -475.2, 0, 40, 2.0, '#9fe8ff', 'bold 52px Orbitron,sans-serif');
    // luces
    CI.light(0, 30, -395, glowC(2.2, 2.0, 1.6), 14, 90); CI.light(-40, 22, -407, glowC(2.0, 1.8, 1.6), 9, 70); CI.light(40, 22, -407, glowC(2.0, 1.8, 1.6), 9, 70); CI.light(0, 24, -450, GOLDG, 12, 70); CI.light(-26, 22, -455, GOLDG, 8, 60); CI.light(26, 22, -455, GOLDG, 8, 60); CI.light(0, 16, -340, glowC(2.0, 1.8, 1.5), 8, 60);
    // heraldo y fiscal
    S.heraldNpc = CI.npc(w, { kind: 'oficial', role: 'oficial', x: S.herald.x, z: S.herald.z - 0.2, yaw: faceYaw(S.herald.x, S.herald.z, 0, -405), name: 'Heraldo ' + CN.makeName(rng), seed: 1411, lines: ['¡Silencio en la sala! El Gran Emperador preside.', 'Cada caso tiene una verdad. Y el Emperador, la última palabra.'], untalkable: true });
    S.prosecutorNpc = CI.npc(w, { kind: 'oficial', role: 'oficial', x: S.prosecutor.x, z: S.prosecutor.z - 0.2, yaw: faceYaw(S.prosecutor.x, S.prosecutor.z, 0, -405), name: 'Fiscal ' + CN.makeName(rng), seed: 1412, cloth: '#2a1a40', untalkable: true });
    [-1, 1].forEach(s => CI.npc(w, { kind: 'soldado', role: 'soldado', x: s * 12, z: -324, yaw: 0, seed: 1420 + s, name: 'Alguacil ' + CN.makeName(rng) }));
  };

  // ---------------- SALA DEL EMPERADOR ----------------
  B.emperador = function (R, w) {
    const r = R.emperador, rng = mulberry32(1502);
    r.box('carpet', 0, 0.05, -514, 8, 0.1, 70, '#ffffff', { j: 0 }); r.box('carpet', 0, 0.05, -482, 100, 0.1, 6, '#ffffff', { j: 0 });
    for (const s of [-1, 1]) { r.box('gold', s * 4.2, 0.08, -514, 0.2, 0.14, 70, PAL.gold); r.box('hull', s * 22, 0.3, -520, 8, 0.6, 30, '#2a2030'); }
    // trono privado
    r.box('hull', 0, 1.5, -544, 22, 3, 14, PAL.navy2); r.box('gold', 0, 3.05, -544, 22.4, 0.3, 14.4, PAL.gold); for (let i = 0; i < 4; i++) r.box('hull', 0, 0.4 + i * 0.7, -536, 14 - i, 0.7, 0.9, PAL.navy2);
    r.box('gold', 0, 4.2, -545, 5, 2, 3.6, PAL.gold); r.box('hull', 0, 4.4, -545, 4.2, 1.4, 3.0, PAL.crim); r.box('gold', 0, 8.2, -547.6, 6, 8, 1.2, PAL.gold); r.tor('glow', 0, 9.5, -548.1, 5.4, 0.2, GOLDG, { a: 5, s: 48 }); CI.emblem(r, 0, 9.5, -547, 0, 5); CI.coll(-11, -551, 11, -537);
    // mesa de guerra
    r.cyl('hull', 0, 0.55, -512, 6.4, 6.8, 1.1, 32, PAL.navy2); r.cyl('gold', 0, 1.12, -512, 6.8, 6.4, 0.16, 32, PAL.gold); r.tor('glow', 0, 1.22, -512, 6.2, 0.1, COOL, { rx: Math.PI / 2, a: 4, s: 64 }); CI.hologram(r, 0, 5.2, -512, 4.2); CI.collC(0, -512, 7);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.chair(r, Math.cos(a) * 8.5, -512 + Math.sin(a) * 8.5, -a + Math.PI / 2, { c: PAL.crim }); }
    CI.interact({ pos: new THREE.Vector3(0, 1.5, -512), r: 8, label: () => 'Consultar la mesa de guerra', act: () => { if (G.law) G.law.statusReport(); } });
    // estatuas de emperadores y vitrinas
    for (let i = 0; i < 6; i++) { const z = -490 - i * 11, s = i % 2 ? 1 : -1; P.statue(r, s * 55, z, -s * Math.PI / 2, 1.5); }
    for (let i = 0; i < 6; i++) { const x = -42 + i * 17, z = -553.6; r.box('hull', x, 1.4, z, 4, 2.8, 2.4, PAL.navy2); r.box('glass', x, 3.6, z, 3.6, 2.2, 2.0, '#9ac8ff'); r.sph('glow', x, 3.5, z, 0.6, [GOLDG, COOL, glowC(2.6, 0.7, 1.9), glowC(0.7, 2.6, 1.3), WARM, glowC(3, 0.7, 0.6)][i]); r.cyl('gold', x, 2.8, z, 0.4, 0.55, 0.2, 8, PAL.gold); CI.coll(x - 2.1, z - 1.3, x + 2.1, z + 1.3); }
    CI.interact({ pos: new THREE.Vector3(-8, 3, -552), r: 8, label: () => 'Admirar los trofeos del Emperador', act: () => { UI.subtitle('Trofeos: el cristal de Kharak, la corona de Aurelia, un fragmento de la Luna Gris. «Los regalos de quienes ya no discuten con el Consejo.»', 6500); A.play('chime', { f: 520 }); } });
    // ventanales al espacio (oeste)
    CI.window(r, 'W', -496, 14, 3, 22); CI.window(r, 'W', -528, 14, 3, 22);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) CI.banner(r, s * 59.2, 16, -486 - i * 14, -s * Math.PI / 2, 4, 14);
    for (let i = 0; i < 4; i++) { const x = -30 + i * 20, z = -520; r.cyl('hull', x, 22, z, 0.1, 0.1, 16, 5, PAL.steel); r.tor('gold', x, 14, z, 3.2, 0.18, PAL.gold, { rx: Math.PI / 2, a: 5, s: 28 }); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; r.sph('glow', x + Math.cos(a) * 3.2, 13.8, z + Math.sin(a) * 3.2, 0.28, WARM); } }
    CI.light(0, 22, -512, glowC(2.0, 1.8, 1.5), 12, 70); CI.light(-30, 18, -500, WARM, 7, 50); CI.light(30, 18, -500, WARM, 7, 50); CI.light(0, 18, -545, GOLDG, 9, 50);
    CI.sign(r, 'SALA DEL EMPERADOR', 0, 26, -475.2, 0, 30, 2.4, '#ffe08a', 'bold 58px Orbitron,sans-serif'); CI.sign(r, 'PUENTE DE MANDO ▶', 0, 14, -555.2, 0, 14, 1.2, '#9fe8ff', 'bold 46px Orbitron,sans-serif'); CI.sign(r, '◀ TRIBUNAL', 0, 12, -476.6, Math.PI, 12, 1.0, '#9fe8ff', 'bold 44px Orbitron,sans-serif');
    [[-12, -540], [12, -540], [-6, -500], [6, -500]].forEach((p, i) => CI.npc(w, { kind: 'oficial', role: 'oficial', x: p[0], z: p[1], yaw: i < 2 ? 0 : Math.PI, seed: 1510 + i, cloth: '#7a1426', name: 'Guardia de honor ' + CN.makeName(rng), lines: ['El Emperador está en sesión. Aquí solo se espera.', 'Esta sala la mandó construir su abuelo. La odiaba.'] }));
  };

  // ---------------- PUENTE DE MANDO ----------------
  B.puente = function (R, w) {
    const r = R.puente, rng = mulberry32(1603);
    CI.window(r, 'N', 0, 56, 2.2, 16);
    for (let row = 0; row < 3; row++) for (const s of [-1, 1]) { const z = -566 - row * 9; r.box('hull', s * 18, 0.7, z, 20, 1.4, 4, PAL.navy2, { ry: s * 0.12 }); r.box('hull', s * 18, 1.6, z - 0.7, 20, 0.12, 2.4, PAL.dark, { ry: s * 0.12, rx: -0.5 }); for (let k = 0; k < 8; k++) r.box('glow', s * 18 + (k - 3.5) * 2.2, 1.72, z - 0.5, 1.0, 0.04, 0.8, [COOL, GOLDG, glowC(0.6, 2.6, 1.3), glowC(3, 0.6, 0.5)][(k + row) % 4], { ry: s * 0.12 }); CI.coll(s * 18 - 10.2, z - 2.1, s * 18 + 10.2, z + 2.1); for (let k = 0; k < 3; k++) if (rng() < 0.9) CN.seat(r.B, CN.alienSpec(rng, { h: 1.6, hv: 0.5, cloth: '#1c2440', ex: ['cyber'] }), rng, s * 18 + (k - 1) * 6.5, 0, z + 2.0, Math.PI, { seatY: 0.62, scale: 0.85, arm: -1.1 }); }
    for (let i = 0; i < 6; i++) { const x = -28 + i * 11; r.box('hull', x, 0.9, -637.5, 9, 1.8, 2.6, PAL.navy2); r.box('glow', x, 1.95, -637.1, 8, 0.12, 1.4, i % 2 ? COOL : GOLDG); CI.coll(x - 4.6, -638.8, x + 4.6, -636.2); }
    r.cyl('hull', 0, 0.3, -600, 5.4, 5.8, 0.6, 28, PAL.navy2); r.cyl('gold', 0, 0.64, -600, 5.8, 5.4, 0.1, 28, PAL.gold); CI.hologram(r, 0, 4.2, -600, 3.2); CI.collC(0, -600, 5.9);
    r.cyl('hull', 0, 0.5, -584, 1.2, 1.4, 1.0, 12, PAL.crim); r.box('hull', 0, 1.5, -583.4, 2.2, 1.0, 2.2, PAL.crim); r.box('hull', 0, 2.9, -582.6, 2.2, 3.0, 0.6, PAL.crim); r.box('gold', 0, 2.9, -582.2, 2.4, 3.2, 0.2, PAL.gold); CI.coll(-1.6, -585, 1.6, -581.6);
    r.box('glow', 0, 17.5, -639, 60, 0.2, 0.2, COOL); CI.sign(r, 'PUENTE DE MANDO · NAVE DEL CONSEJO', 0, 17, -639.2, 0, 34, 1.5, '#9fe8ff', 'bold 54px Orbitron,sans-serif');
    CI.npc(w, { kind: 'oficial', role: 'oficial', x: 0, z: -586.5, yaw: 0, name: 'Capitana ' + CN.makeName(rng), seed: 1610, cloth: '#3a1e2a', lines: ['Ningún barco pasa sin que lo vea. Ni el suyo, viajero.'] });
    CI.interact({ pos: new THREE.Vector3(0, 1.5, -586), r: 5, label: () => 'Preguntar a la capitana por la situación', act: () => { if (G.law) G.law.statusReport(true); } });
    CI.light(0, 14, -600, COOL, 9, 60); CI.light(-22, 12, -570, COOL, 6, 40); CI.light(22, 12, -570, COOL, 6, 40);
    CI.npc(w, { kind: 'soldado', role: 'soldado', x: 0, z: -562, yaw: Math.PI, seed: 1611 });
  };

  // ---------------- OBSERVATORIO ----------------
  B.observatorio = function (R, w) {
    const r = R.observatorio, cx = 86, cz = -528, rng = mulberry32(1704);
    r.dome('glass', cx, 24, cz, 1, '#bfe0ff', { sx: 25, sy: 14, sz: 26, w: 32, h: 12 }); r.box('gold', cx, 24.1, cz - 26, 52, 0.5, 0.5, PAL.gold); r.box('gold', cx, 24.1, cz + 26, 52, 0.5, 0.5, PAL.gold);
    r.cyl('hull', cx, 0.4, cz, 5, 5.4, 0.8, 24, PAL.navy2); r.tor('glow', cx, 0.9, cz, 5, 0.1, GOLDG, { rx: Math.PI / 2, a: 4, s: 48 });
    r.cyl('hull', cx, 2.4, cz, 0.5, 1.2, 3.2, 8, PAL.steel); r.cyl('hull', cx, 4.6, cz - 1.5, 1.2, 1.5, 9, 14, PAL.pale, { rx: -0.9 }); r.cyl('glow', cx, 5.6, cz - 6.2, 1.0, 1.0, 0.1, 14, COOL, { rx: -0.9 }); r.cyl('gold', cx, 4.2, cz + 2.2, 1.6, 1.6, 0.4, 14, PAL.gold, { rx: -0.9 }); CI.collC(cx, cz, 2.6);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = cx + Math.cos(a) * 14, z = cz + Math.sin(a) * 14; P.bench(r, x, z, 3, -a + Math.PI / 2); CI.collC(x, z, 1.4); }
    CI.hologram(r, cx + 14, 5, cz + 16, 2.2); CI.hologram(r, cx - 14, 5, cz + 16, 2.2);
    CI.sign(r, 'OBSERVATORIO DEL CONSEJO', 60.9, 11, -528, Math.PI / 2, 16, 1.4, '#9fe8ff', 'bold 50px Orbitron,sans-serif');
    CI.interact({ pos: new THREE.Vector3(cx, 3, cz - 3), r: 6, label: () => 'Mirar por el telescopio', act: () => { UI.subtitle('Ves un mar de estrellas y, muy lejos, un planeta azul. En la cúpula, cientos de luces: la flota del Consejo vigila el cielo.', 6500); A.play('chime', { f: 740 }); } });
    CI.light(cx, 14, cz, COOL, 8, 50); CI.light(cx - 14, 6, cz + 8, glowC(1.4, 1.6, 2.6), 5, 30);
    CI.npc(w, { kind: 'civ', role: 'adulto', x: cx + 8, z: cz + 6, yaw: 2, state: 'wander', area: [66, -552, 106, -504], cloth: '#2a2a58', speed: 0.7, seed: 1710, name: 'Astrónomo ' + CN.makeName(rng), lines: ['El Liminal Space no sale en ningún mapa. Pero existe. Yo lo he visto.', 'Veintitrés mundos. Veintitrés bases del Consejo. Y alguien que no encaja.'] });
  };

  // ---------------- DEFINICIÓN DE SALAS ----------------
  function defineRooms() {
    const R = {}, rm = (id, name, x0, z0, x1, z1, h, o) => R[id] = CI.room(id, name, x0, z0, x1, z1, h, o), red = glowC(3, 0.5, 0.4), pink = glowC(2.4, 0.6, 2.0);
    rm('hangar', 'HANGAR DE ATRAQUE', -48, 0, 48, 130, 30, { open: ['S'], accent: COOL, far: 160, lampStep: 16, lightD: 60, lightI: 5, floor: '#4a5068', wall: '#465068' });
    rm('avenida', 'GRAN AVENIDA DEL CONSEJO', -9, -320, 9, 0, 14, { accent: GOLDG, lampStep: 9, floor: '#585c74', wall: '#4a5270', far: 130, noPil: true, lightD: 34, lightSkip: 2, lightI: 2.6 });
    rm('cuartel', 'CUARTEL DE LA GUARDIA', -48, -50, -9, -8, 10, { accent: COOL });
    rm('armeria', 'ARMERÍA', 9, -50, 44, -8, 10, { accent: red });
    rm('comedor', 'COMEDOR', -66, -112, -9, -60, 12, { accent: WARM, floor: '#9a8a78', wall: '#8a7a6a', lampStep: 14 });
    rm('recreacion', 'SALA DE RECREACIÓN', 9, -112, 66, -60, 14, { accent: pink, floor: '#4a3a5a', wall: '#5a4a6e', lampStep: 14, lamp: glowC(1.6, 1.0, 2.4) });
    rm('cabinas', 'ALA DE HABITACIONES', -60, -170, -9, -122, 8, { accent: WARM, noLights: true, noPil: true, floor: '#6a6678' });
    rm('jardin', 'JARDÍN BOTÁNICO', 9, -176, 72, -116, 22, { noCeil: true, noLights: true, noPil: true, accent: glowC(0.6, 2, 1.2), floor: '#8a8c78', wall: '#8a9078', far: 100 });
    rm('carcel', 'CÁRCEL GIGANTE DEL CONSEJO', -80, -236, -9, -182, 14, { accent: red, floor: '#3a3e4e', wall: '#555c70', lamp: glowC(1.5, 1.7, 2.2), lightC: glowC(1.5, 1.7, 2.2), far: 110, lampStep: 14 });
    rm('enfermeria', 'ENFERMERÍA Y LABORATORIO', 9, -236, 50, -182, 10, { accent: glowC(0.6, 2.4, 1.4), floor: '#aab2ba', wall: '#bcc4cc', lamp: glowC(2, 2.4, 2.6), lightC: glowC(1.6, 2.0, 2.2) });
    rm('reactor', 'SALA DEL REACTOR', 50, -236, 116, -182, 24, { accent: COOL, floor: '#40465c', wall: '#555d78', noLights: true, far: 110 });
    rm('biblioteca', 'BIBLIOTECA · ARCHIVO GALÁCTICO', -62, -292, -9, -242, 16, { accent: WARM, floor: '#5a4a3a', wall: '#6a5a48', noLights: true, lampStep: 12 });
    rm('mercado', 'MERCADO INTERESTELAR', 9, -292, 74, -242, 14, { accent: GOLDG, floor: '#9a8a6a', wall: '#8a7a5e', lampStep: 14, noLights: true });
    rm('tribunal', 'SALA DEL TRIBUNAL SUPREMO', -72, -476, 72, -320, 44, { accent: GOLDG, floor: '#3a3e52', wall: '#585a7e', far: 220, noLights: true });
    rm('emperador', 'SALA DEL EMPERADOR', -60, -556, 60, -476, 30, { accent: GOLDG, floor: '#3a2a38', wall: '#50405e', noLights: true, far: 130 });
    rm('puente', 'PUENTE DE MANDO', -36, -640, 36, -556, 18, { accent: COOL, floor: '#2e3448', wall: '#46506c', noLights: true });
    rm('observatorio', 'OBSERVATORIO', 60, -556, 112, -500, 24, { noCeil: true, noLights: true, accent: COOL, floor: '#2e3450', wall: '#46506c', noPil: true });
    const L = CI.link;
    L(R.avenida, 'S', R.hangar, 'N', 0, 12, { dh: 9 });
    L(R.avenida, 'W', R.cuartel, 'E', -29, 10, { dh: 8 }); L(R.avenida, 'W', R.comedor, 'E', -86, 10, { dh: 8 }); L(R.avenida, 'W', R.cabinas, 'E', -146, 10, { dh: 6.4 }); L(R.avenida, 'W', R.carcel, 'E', -209, 10, { dh: 8 }); L(R.avenida, 'W', R.biblioteca, 'E', -267, 10, { dh: 8 });
    L(R.avenida, 'E', R.armeria, 'W', -29, 10, { dh: 8 }); L(R.avenida, 'E', R.recreacion, 'W', -86, 10, { dh: 8 }); L(R.avenida, 'E', R.jardin, 'W', -146, 10, { dh: 8 }); L(R.avenida, 'E', R.enfermeria, 'W', -209, 10, { dh: 8 }); L(R.avenida, 'E', R.mercado, 'W', -267, 10, { dh: 8 });
    L(R.enfermeria, 'E', R.reactor, 'W', -209, 10, { dh: 8 });
    L(R.avenida, 'N', R.tribunal, 'S', 0, 16, { dh: 11 });
    L(R.tribunal, 'N', R.emperador, 'S', -50, 8, { dh: 9 }); L(R.tribunal, 'N', R.emperador, 'S', 50, 8, { dh: 9 });
    L(R.emperador, 'N', R.puente, 'S', 0, 12, { dh: 10 }); L(R.emperador, 'E', R.observatorio, 'W', -528, 8, { dh: 8 });
    return R;
  }

  CI.build = function () {
    CI.begin(); const R = defineRooms(), w = CI.makeWorld(); CI.initLights(w);
    for (const k of ['hangar', 'avenida', 'cuartel', 'armeria', 'comedor', 'recreacion', 'cabinas', 'jardin', 'carcel', 'enfermeria', 'reactor', 'biblioteca', 'mercado', 'tribunal', 'emperador', 'puente', 'observatorio']) { if (B[k]) B[k](R, w); else console.warn('sala sin constructor', k); }
    CI.finish(w); CI.R = R; CI.w = w; return w;
  };

  // ---------------- ENTRAR EN LA NAVE (desde el espacio) ----------------
  function place(w) {
    F.pos.set(0, 1.9, 75); F.vel.set(0, 0, 0); F.yaw = F.tyaw = -Math.PI / 2; F.pitch = F.tpitch = 0; F.roll = 0; F.state = 'landed'; F.visible = true; F.warp = 0; F.shake = 0;
    Pl.where = 'inside'; Pl.eva = false; Pl.weapon.drawn = false; w.addLandedShip(F.pos.clone(), F.yaw); w.setFocus(F.pos);
    G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: Ship.scene, shipCam: Ship.cam }); Bot.attach('ship', Ship.group);
  }
  CI.enter = async function (opts) {
    opts = opts || {}; G.busy = true; UI.hidePrompt(); UI.warnBig('');
    if (G.world) { G.world.dispose(); G.world = null; }
    const w = CI.build(); G.world = w; G.loc = 'world'; w.cam.aspect = window.innerWidth / window.innerHeight; w.cam.updateProjectionMatrix();
    place(w); A.setMood(A.moods.liminal); A.setDrone([65.4, 98, 130.8], 0.045, 'sine'); applyWorldPost(w); UI.setTop('NAVE DEL CONSEJO', 'Hangar de atraque', ''); Bot.setEmotion('surprised', 2);
    G.visited.council = true; Pl.seated = false;
    if (opts.arrested) { Pl.where = 'outside'; Pl.weapon.drawn = false; Pl.worldPos.set(-9, 0, -372); Pl.yaw = 0; Pl.pitch = 0; Pl.onGround = true; Pl.vy = 0; Pl.vel.set(0, 0, 0); Bot.attach('world', w.scene); Bot.placeNear(-11, 1, -370); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null }); }
    await UI.fade(0, 1500, ''); G.busy = false;
    if (G.law) G.law.onDocked(opts);
  };
  // al cargar partida estando a bordo
  CI.enterRestore = async function (restore) {
    G.busy = true; if (G.world) { G.world.dispose(); G.world = null; }
    const w = CI.build(); G.world = w; G.loc = 'world'; w.cam.aspect = window.innerWidth / window.innerHeight; w.cam.updateProjectionMatrix();
    place(w); A.setMood(A.moods.liminal); applyWorldPost(w); if (restore) restore(w);
    await UI.fade(0, 900, ''); G.busy = false; return w;
  };
})();
