/* ============================================================
   NINPHADORAH — clan_int.js
   Interior de la FORTALEZA SERTITNIEV (la nave del Clan).
   Reutiliza el motor de salas de council_int.js (G.councilInt) pero con
   otra paleta (hierro, óxido, hueso, brasas), otro trazado (plaza central
   con salas alrededor en vez de una avenida), otro emblema y otra gente.
   Las salas concretas están en clan_rooms1/2/3.js (G.clanInt.builders).
   ============================================================ */
'use strict';

G.clanInt = (function () {
  const CI = G.councilInt, K = G.clan, CK = {}, CN = G.cnpc, PAL = CI.PAL;
  CK.builders = {}; CK.spots = {};
  const glowC = CI.glowC;
  // colores de luz propios del Clan (no cambian con el tema)
  CK.FIRE = glowC(3.2, 1.5, 0.45);      // fuego de hoguera / forja
  CK.EMBER = glowC(3.0, 0.6, 0.3);      // brasas, rojo de alarma
  CK.LAVA = glowC(3.4, 1.0, 0.2);       // metal fundido
  CK.TOXIC = glowC(0.6, 2.6, 0.9);      // verde de cultivos / reactor
  CK.ICE = glowC(0.9, 1.9, 3.2);        // azul frío (pantallas robadas al Consejo)
  CK.PALE = glowC(2.2, 1.9, 1.5);       // luz cálida pálida
  CK.BONE = '#e8dcc0';
  CK.PAL = PAL;

  // ---------- tema: se aplica solo mientras se construye la nave ----------
  const THEME = { floor: '#4a4440', floorD: '#34302e', wall: '#4a3a34', wallL: '#6a5246', ceil: '#2a2220', navy: '#3a2a26', navy2: '#241a18', gold: '#b8602a', gold2: '#e08a3a', crim: '#8a1c14', crim2: '#b8281c', dark: '#120e0e', steel: '#8a8078', wood: '#5a3a22', white: '#e0d6c4', green: '#4a6a3a', blue: '#3a5a7a' };
  const GLOW = { WARM: [3.0, 1.7, 0.7], COOL: [3.0, 0.7, 0.4], GOLDG: [3.2, 1.3, 0.4] };
  function applyTheme() {
    const saved = { pal: Object.assign({}, PAL), glow: {} };
    Object.assign(PAL, THEME);
    for (const k in GLOW) { const c = CI[k]; saved.glow[k] = c.clone(); c.setRGB(GLOW[k][0], GLOW[k][1], GLOW[k][2]); }
    return saved;
  }
  function restoreTheme(s) { Object.assign(PAL, s.pal); for (const k in s.glow) CI[k].copy(s.glow[k]); }

  // ---------- emblema del Clan: aro de colmillos con garra y media luna ----------
  function emblemTexture(size) {
    return canvasTex(size || 512, size || 512, (g, w, h) => {
      g.clearRect(0, 0, w, h); const c = w / 2; g.translate(c, c); const R = c * 0.94;
      const grad = g.createRadialGradient(0, 0, R * 0.1, 0, 0, R); grad.addColorStop(0, '#ffd08a'); grad.addColorStop(0.55, '#e8742a'); grad.addColorStop(1, '#8a2a12');
      g.fillStyle = grad; g.strokeStyle = grad;
      g.lineWidth = R * 0.07; g.beginPath(); g.arc(0, 0, R * 0.8, 0, TAU); g.stroke();
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.save(); g.rotate(a); g.beginPath(); g.moveTo(R * 0.74, -R * 0.07); g.lineTo(R * 0.99, 0); g.lineTo(R * 0.74, R * 0.07); g.closePath(); g.fill(); g.restore(); }   // colmillos hacia fuera
      g.lineWidth = R * 0.03; g.beginPath(); g.arc(0, 0, R * 0.62, 0, TAU); g.stroke();
      // tres garras diagonales
      g.lineWidth = R * 0.075; g.lineCap = 'round';
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-R * 0.32 + i * R * 0.22, -R * 0.42); g.quadraticCurveTo(-R * 0.1 + i * R * 0.22, 0, R * 0.12 + i * R * 0.22, R * 0.44); g.stroke(); }
      // luna creciente rota sobre las garras
      g.lineWidth = R * 0.05; g.beginPath(); g.arc(0, -R * 0.02, R * 0.46, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      g.beginPath(); g.arc(0, R * 0.62, R * 0.07, 0, TAU); g.fill();
    }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  }
  CK.emblemTexture = emblemTexture;
  let EMB = null;
  CK.emblemMat = function () { return EMB || (EMB = new THREE.MeshBasicMaterial({ map: emblemTexture(512), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.2, 0.9) })); };
  CK.emblem = function (R, x, y, z, yaw, s) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), CK.emblemMat()); m.position.set(x, y, z); m.rotation.y = yaw || 0; R.extra.add(m); return m; };
  // estandarte andrajoso: paño rojo oscuro con emblema, borde de huesos y flecos rotos
  CK.banner = function (R, x, y, z, yaw, w, h) {
    const B = R.B, c = Math.cos(yaw), s = Math.sin(yaw);
    B.box('deco', x, y, z, w, h, 0.08, PAL.crim, { ry: yaw, j: 0.08 }); B.box('hull', x, y + h / 2 - 0.08, z, w + 0.4, 0.18, 0.16, PAL.navy2, { ry: yaw });
    for (let i = 0; i < 6; i++) { const k = (i - 2.5) / 6, len = 0.35 + ((i * 37) % 5) * 0.12; B.box('deco', x + c * k * w, y - h / 2 - len / 2, z - s * k * w, w / 7, len, 0.06, PAL.crim, { ry: yaw }); }
    CK.emblem(R, x + s * 0.06, y + h * 0.05, z + c * 0.06, yaw, Math.min(w, h) * 0.7); CK.emblem(R, x - s * 0.06, y + h * 0.05, z - c * 0.06, yaw + Math.PI, Math.min(w, h) * 0.7);
  };
  CK.sign = function (R, text, x, y, z, yaw, w, h, color, font) { return CI.sign(R, text, x, y, z, yaw, w, h, color || '#ffb060', font); };

  // ---------- utilería propia ----------
  const P = CK.props = {};
  P.brazier = function (R, x, z, s, o) {
    s = s || 1; o = o || {};
    R.cyl('hull', x, 0.55 * s, z, 0.1 * s, 0.14 * s, 1.1 * s, 6, PAL.dark); R.cyl('hull', x, 1.15 * s, z, 0.62 * s, 0.38 * s, 0.34 * s, 10, PAL.steel); R.cyl('glow', x, 1.34 * s, z, 0.54 * s, 0.54 * s, 0.05, 10, CK.FIRE);
    for (let i = 0; i < 3; i++) R.cone('glow', x + (i - 1) * 0.16 * s, 1.55 * s, z + ((i * 7) % 3 - 1) * 0.1 * s, 0.13 * s, (0.5 + i * 0.12) * s, 5, CK.FIRE);
    CI.collC(x, z, 0.7 * s); if (o.light !== false) CI.light(x, 2.2 * s, z, CK.FIRE, o.i || 5, o.d || 26);
  };
  P.totem = function (R, x, z, h, o) {   // poste tallado con calaveras y cuernos
    h = h || 6; o = o || {}; R.cyl('deco', x, h / 2, z, 0.34, 0.42, h, 8, PAL.wood);
    for (let i = 0; i < 4; i++) { const y = 1.2 + i * (h - 1.8) / 4; R.sph('deco', x, y, z + 0.28, 0.3, CK.BONE, { sy: 1.1 }); R.box('glow', x - 0.1, y + 0.04, z + 0.52, 0.1, 0.06, 0.04, CK.EMBER); R.box('glow', x + 0.1, y + 0.04, z + 0.52, 0.1, 0.06, 0.04, CK.EMBER); R.box('hull', x, y - 0.3, z + 0.3, 1.0, 0.08, 0.1, PAL.steel); }
    for (const sd of [-1, 1]) R.cone('deco', x + sd * 0.55, h - 0.2, z, 0.16, 1.2, 5, CK.BONE, { rz: -sd * 0.7 }); R.cone('deco', x, h + 0.5, z, 0.3, 1.2, 5, CK.BONE); CI.collC(x, z, 0.5);
  };
  P.barrel = function (R, x, z, s, o) { s = s || 1; o = o || {}; R.cyl('deco', x, 0.55 * s, z, 0.4 * s, 0.4 * s, 1.1 * s, 10, o.c || PAL.wood); for (const y of [0.2, 0.55, 0.9]) R.tor('hull', x, y * s, z, 0.41 * s, 0.03 * s, PAL.steel, { rx: Math.PI / 2, a: 4, s: 14 }); if (!o.noColl) CI.collC(x, z, 0.45 * s); };
  P.rack = function (R, x, z, yaw, w) {   // percha de armas con hachas colgadas
    w = w || 3; const s = Math.sin(yaw), c = Math.cos(yaw); R.box('deco', x, 1.0, z, w, 0.14, 0.14, PAL.wood, { ry: yaw }); R.box('deco', x, 1.8, z, w, 0.14, 0.14, PAL.wood, { ry: yaw });
    for (const q of [-1, 1]) R.box('deco', x + c * q * w / 2, 1.0, z - s * q * w / 2, 0.16, 2.1, 0.16, PAL.wood, { ry: yaw });
    for (let i = 0; i < Math.floor(w / 0.7); i++) { const k = (i - (Math.floor(w / 0.7) - 1) / 2) * 0.7; R.box('deco', x + c * k, 1.3, z - s * k, 0.06, 1.3, 0.06, PAL.wood, { ry: yaw }); R.box('hull', x + c * k, 1.9, z - s * k, 0.34, 0.26, 0.05, PAL.steel, { ry: yaw }); }
    const hw = Math.abs(c) * w / 2 + 0.15, hd = Math.abs(s) * w / 2 + 0.15; CI.coll(x - hw, z - hd, x + hw, z + hd);
  };
  P.fur = function (R, x, y, z, w, d, yaw) { R.box('deco', x, y, z, w, 0.06, d, '#6a5a48', { ry: yaw || 0, j: 0.2 }); R.box('deco', x, y + 0.02, z, w * 0.7, 0.05, d * 0.7, '#8a7a64', { ry: (yaw || 0) + 0.4, j: 0.2 }); };   // alfombra de piel
  P.lantern = function (R, x, y, z, o) { o = o || {}; R.cyl('hull', x, y + 0.3, z, 0.03, 0.03, 0.6, 4, PAL.dark); R.box('hull', x, y, z, 0.3, 0.34, 0.3, PAL.dark); R.box('glow', x, y, z, 0.24, 0.28, 0.24, o.c || CK.FIRE); if (o.light !== false) CI.light(x, y - 0.2, z, o.c || CK.FIRE, o.i || 2.6, o.d || 18); };
  P.skull = function (R, x, y, z, s, yaw) { s = s || 1; R.sph('deco', x, y, z, 0.2 * s, CK.BONE, { sy: 1.1 }); R.box('hull', x, y - 0.17 * s, z + 0.08 * s, 0.22 * s, 0.14 * s, 0.2 * s, CK.BONE); R.box('glow', x - 0.08 * s, y + 0.02 * s, z + 0.17 * s, 0.07 * s, 0.07 * s, 0.03, CK.EMBER); R.box('glow', x + 0.08 * s, y + 0.02 * s, z + 0.17 * s, 0.07 * s, 0.07 * s, 0.03, CK.EMBER); };
  P.table = (R, x, z, w, d, o) => CI.props.table(R, x, z, w, d, Object.assign({ top: PAL.wood }, o || {}));
  P.chair = (R, x, z, yaw, o) => CI.props.chair(R, x, z, yaw, Object.assign({ c: '#5a3a28' }, o || {}));
  P.bench = (R, x, z, w, yaw) => CI.props.bench(R, x, z, w, yaw);
  P.crate = (R, x, z, s, o) => CI.props.crate(R, x, z, s, Object.assign({ c: PAL.wood, g: CK.EMBER }, o || {}));
  P.console = (R, x, z, w, d, yaw, col) => CI.props.console(R, x, z, w, d, yaw, col || CK.ICE);

  // ---------- gente ----------
  // CK.npc(w, { type:'guerrero'|'capitan'|'herrero'|'civil'|'jefe'|'preso'|'exilio', x, z, yaw, route?, state?, area?, seed?, name?, lines? })
  CK.npc = function (w, o) {
    const seed = o.seed != null ? o.seed : ((Math.random() * 1e9) | 0), rng = mulberry32(seed >>> 0), t = o.type || 'civil', no = Object.assign({}, o);
    const role = { guerrero: 'clanguerrero', capitan: 'clancapitan', herrero: 'clanherrero', civil: 'adulto', jefe: 'clanjefe', preso: 'soldado', exilio: 'adulto' }[t] || 'adulto';
    const spec = o.spec || (t === 'guerrero' ? K.warriorSpec(rng, o) : t === 'capitan' ? K.captainSpec(rng, o) : t === 'jefe' ? K.chiefSpec() : t === 'herrero' ? K.smithSpec(rng) : t === 'preso' ? K.captiveSpec(rng) : t === 'exilio' ? K.exileSpec(rng, o) : K.civilSpec(rng, o));
    const lkey = { guerrero: 'clanguerrero', capitan: 'clancapitan', herrero: 'clanherrero', civil: 'clancivil', jefe: 'clanjefe', preso: 'clanpreso', exilio: 'exilio' }[t];
    const title = K.TITLES[lkey] || '', nm = o.name || ((title ? title + ' ' : '') + K.makeName(rng) + (t === 'capitan' || t === 'guerrero' ? (rng() < 0.4 ? ' ' + K.nickname(rng) : '') : ''));
    Object.assign(no, { kind: o.kind || (t === 'preso' ? 'preso' : 'civ'), role, spec, seed, name: nm, lines: o.lines || K.LINES[lkey], clan: t });
    if (t === 'jefe') { no.scale = o.scale || 1; no.untouchable = true; }
    const n = CI.npc(w, no); n.clanType = t; return n;
  };
  // alien/humano sentado (fusionado en el lote de la sala): CK.seat(R, rng, x, y, z, yaw, {type, seatY, scale, arm})
  CK.seat = function (R, rng, x, y, z, yaw, o) {
    o = o || {}; const t = o.type || 'civil', spec = t === 'guerrero' ? K.warriorSpec(rng) : t === 'capitan' ? K.captainSpec(rng) : t === 'jefe' ? K.chiefSpec() : t === 'herrero' ? K.smithSpec(rng) : t === 'exilio' ? K.exileSpec(rng) : K.civilSpec(rng, o.spec);
    const role = { guerrero: 'clanguerrero', capitan: 'clancapitan', jefe: 'clanjefe', herrero: 'clanherrero' }[t];
    return CN.seat(R.B, spec, rng, x, y, z, yaw, { seatY: o.seatY != null ? o.seatY : 0.6, scale: o.scale || 0.9, arm: o.arm, tilt: o.tilt, role });
  };
  CK.stand = function (R, rng, x, y, z, yaw, o) {
    o = o || {}; const t = o.type || 'guerrero', spec = t === 'capitan' ? K.captainSpec(rng) : t === 'jefe' ? K.chiefSpec() : t === 'herrero' ? K.smithSpec(rng) : t === 'civil' ? K.civilSpec(rng) : K.warriorSpec(rng);
    const role = { guerrero: 'clanguerrero', capitan: 'clancapitan', jefe: 'clanjefe', herrero: 'clanherrero' }[t];
    return CN.stand(R.B, spec, rng, x, y, z, yaw, { scale: o.scale || 1, role });
  };

  // ---------- trazado: PLAZA central con las salas alrededor ----------
  // z negativa = hacia el interior (norte); el hangar está al sur (z 0..130).
  function defineRooms() {
    const R = {}, rm = (id, name, x0, z0, x1, z1, h, o) => R[id] = CI.room(id, name, x0, z0, x1, z1, h, o), WARM = CI.WARM, COOL = CI.COOL, GOLDG = CI.GOLDG;
    const rust = { noPil: true, lampStep: 11 };
    rm('hangar', 'FAUCES · HANGAR DE ATRAQUE', -50, 0, 50, 130, 28, { open: ['S'], accent: CK.EMBER, far: 160, lampStep: 16, lightD: 60, lightI: 4.6, lamp: CK.PALE, floor: '#3e3a38', wall: '#3a302c', noPil: true });
    rm('plaza', 'PLAZA DE LAS HOGUERAS', -50, -110, 50, 0, 22, { accent: CK.FIRE, floor: '#4a4238', wall: '#4a3a30', far: 140, lampStep: 14, noLights: true, noPil: true, lamp: CK.PALE });
    // ala oeste (talleres y vida)
    rm('forja', 'LA FORJA', -112, -36, -50, 0, 14, { accent: CK.LAVA, floor: '#2e2826', wall: '#3a2a26', noLights: true, noPil: true });
    rm('cantina', 'CANTINA «EL COLMILLO»', -112, -78, -50, -36, 12, { accent: CK.FIRE, floor: '#5a4630', wall: '#5a4030', noLights: true, noPil: true, lampStep: 12 });
    rm('armeria', 'HACHERÍA Y ARMERÍA', -112, -112, -50, -78, 10, { accent: CK.EMBER, floor: '#3a3634', wall: '#3e3430', noPil: true, lampStep: 12, lamp: CK.PALE });
    rm('motores', 'SALA DE MOTORES · CALDERA', -170, -36, -112, 0, 24, { accent: CK.LAVA, floor: '#2c2826', wall: '#34302e', noLights: true, noPil: true, far: 110 });
    rm('barracones', 'BARRACONES', -170, -78, -112, -36, 9, { accent: CK.FIRE, floor: '#4a3e34', wall: '#4a3a30', noLights: true, noPil: true });
    rm('enfermeria', 'ENFERMERÍA DE CAMPAÑA', -170, -112, -112, -78, 10, { accent: CK.TOXIC, floor: '#7a7468', wall: '#8a8274', noPil: true, lamp: glowC(2, 2.2, 1.8), lightC: glowC(1.8, 2.0, 1.6), lampStep: 12 });
    // ala este (combate y comercio)
    rm('arena', 'ARENA DE LOS DUELOS', 50, -76, 130, 0, 26, { accent: CK.EMBER, floor: '#5a4a38', wall: '#3a2c28', noLights: true, noPil: true, far: 150 });
    rm('mercado', 'MERCADO NEGRO', 50, -112, 112, -76, 12, { accent: CK.FIRE, floor: '#4a4034', wall: '#44342c', noLights: true, noPil: true, lampStep: 12 });
    rm('calabozos', 'JAULAS DE CAUTIVOS', 130, -76, 190, 0, 12, { accent: CK.EMBER, floor: '#34302e', wall: '#403834', noPil: true, lampStep: 14, lamp: glowC(2.2, 1.1, 0.7), lightC: glowC(2.4, 1.2, 0.8) });
    rm('cultivos', 'CÁMARA DE CULTIVOS', 112, -112, 170, -78, 20, { noCeil: true, noLights: true, noPil: true, accent: CK.TOXIC, floor: '#4a4a38', wall: '#4a4a3a', far: 100 });
    // eje norte: memorial → salón del Jefe → sala de guerra / trofeos / puente
    rm('memorial', 'PASILLO DE LOS ANTEPASADOS', -14, -190, 14, -110, 12, { accent: CK.FIRE, floor: '#3e3834', wall: '#3a2e2a', noLights: true, noPil: true });
    rm('jefe', 'SALÓN DEL JEFE', -60, -300, 60, -190, 36, { accent: CK.FIRE, floor: '#3a3230', wall: '#4a3630', noLights: true, noPil: true, far: 160 });
    rm('guerra', 'SALA DE GUERRA', -120, -270, -60, -210, 14, { accent: CK.ICE, floor: '#34302e', wall: '#3a3230', noPil: true, noLights: true });
    rm('trofeos', 'SALA DE TROFEOS', 60, -270, 120, -210, 16, { accent: CK.EMBER, floor: '#3a3230', wall: '#4a3a34', noPil: true, noLights: true });
    rm('puente', 'PUENTE DE MANDO', -40, -380, 40, -300, 18, { accent: CK.ICE, floor: '#2e2a28', wall: '#34302e', noPil: true, noLights: true });
    const L = CI.link;
    L(R.plaza, 'S', R.hangar, 'N', 0, 14, { dh: 9 });
    L(R.plaza, 'W', R.forja, 'E', -18, 10, { dh: 8 }); L(R.plaza, 'W', R.cantina, 'E', -57, 12, { dh: 8 }); L(R.plaza, 'W', R.armeria, 'E', -95, 10, { dh: 7 });
    L(R.forja, 'W', R.motores, 'E', -18, 10, { dh: 8 }); L(R.cantina, 'W', R.barracones, 'E', -57, 10, { dh: 6.4 }); L(R.armeria, 'W', R.enfermeria, 'E', -95, 8, { dh: 7 });
    L(R.plaza, 'E', R.arena, 'W', -38, 14, { dh: 10 }); L(R.plaza, 'E', R.mercado, 'W', -94, 10, { dh: 8 });
    L(R.arena, 'E', R.calabozos, 'W', -38, 10, { dh: 8 }); L(R.mercado, 'E', R.cultivos, 'W', -95, 10, { dh: 8 });
    L(R.plaza, 'N', R.memorial, 'S', 0, 10, { dh: 9 }); L(R.memorial, 'N', R.jefe, 'S', 0, 10, { dh: 9 });
    L(R.jefe, 'W', R.guerra, 'E', -240, 10, { dh: 9 }); L(R.jefe, 'E', R.trofeos, 'W', -240, 10, { dh: 9 }); L(R.jefe, 'N', R.puente, 'S', 0, 12, { dh: 10 });
    return R;
  }
  const ORDER = ['hangar', 'plaza', 'forja', 'cantina', 'armeria', 'motores', 'barracones', 'enfermeria', 'arena', 'mercado', 'calabozos', 'cultivos', 'memorial', 'jefe', 'guerra', 'trofeos', 'puente'];
  CK.ROOMS = ORDER;

  // ---------- mundo ----------
  CK.makeWorld = function () {
    const ST = CI.state();
    const def = { id: 'clan', name: 'FORTALEZA SERTITNIEV', tipo: 'Fortaleza errante del Clan Sertitniev', cfg: { terrain: { shape: 'flat', A: 1, S: 0.01, water: -1e4 }, ground: ['#222', '#333', '#444', '#111'], sky: ['#080304', '#140808'], fog: ['#0c0506', 0.00035], sun: '#ffffff', dark: true, selfAmb: 0.5, ambMul: 1, noVillage: true, flora: [], fauna: [], cloud: 0, fixedTime: 12, starsky: true, exposure: 1.0, particles: '' } };
    const w = new G.World(def, 'clan'); w.sun.castShadow = false; w.viewR = 2; w.npcGroup = new THREE.Group(); w.scene.add(w.npcGroup);
    w.scene.environment = null; w.fogBase = 0; w.rooms = ST.rooms; w.roomAt = CI.roomAt; w.nextHop = CI.nextHop;
    w.requestChunks = () => { }; w.processQueue = () => { }; w.heightAt = () => 0; w.groundY = () => 0; w.rawHeight = () => 0; w.isFirm = () => true; w.villageNear = () => null; w.villageAt = () => null; w.slopeAt = () => 0;
    w.collide = CI.collide; w.interacts = ST.interacts; w.firstFrames = 0; w.focus = new THREE.Vector3();
    w.update = function (dt, focus) { CI.update(w, dt, focus); };
    w.life = CI.makeLife(w);
    const pm = S.makePlanetMesh({ id: 'clan_vista', view: { a: '#5a2a1a', b: '#c8683a', c: '#ffe0c0', cloud: 0.35, atmos: '#ff9a5a', sea: false } }, 1500, 0.4); pm.position.set(1400, 600, 2300); w.skyRoot.add(pm); w.viewPlanet = pm;
    return w;
  };

  CK.build = function () {
    const saved = applyTheme();
    try {
      CI.begin(); CI.state().ambient = 0.6; CI.spots = CK.spots = {}; const R = defineRooms(), w = CK.makeWorld(); CI.initLights(w);
      for (const k of ORDER) { const f = CK.builders[k]; if (f) { try { f(R, w); } catch (e) { console.error('CLAN sala ' + k, e); } } else console.warn('sala del Clan sin constructor', k); }
      CI.finish(w); CK.R = R; CK.w = w; return w;
    } finally { restoreTheme(saved); }
  };

  // ---------- entrar / salir ----------
  function place(w) {
    F.pos.set(0, 1.9, 75); F.vel.set(0, 0, 0); F.yaw = F.tyaw = -Math.PI / 2; F.pitch = F.tpitch = 0; F.roll = 0; F.state = 'landed'; F.visible = true; F.warp = 0; F.shake = 0;
    Pl.where = 'inside'; Pl.eva = false; Pl.weapon.drawn = false; w.addLandedShip(F.pos.clone(), F.yaw); w.setFocus(F.pos);
    G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: Ship.scene, shipCam: Ship.cam }); Bot.attach('ship', Ship.group);
  }
  CK.enter = async function () {
    G.busy = true; UI.hidePrompt(); UI.warnBig('');
    if (G.world) { G.world.dispose(); G.world = null; }
    const w = CK.build(); G.world = w; G.loc = 'world'; w.cam.aspect = window.innerWidth / window.innerHeight; w.cam.updateProjectionMatrix();
    place(w); A.setMood(A.moods.liminal); A.setDrone([55, 82.4, 110], 0.05, 'sawtooth'); applyWorldPost(w); UI.setTop('FORTALEZA SERTITNIEV', 'Hangar de atraque', ''); Bot.setEmotion('surprised', 2);
    G.visited.clan = true; Pl.seated = false;
    await UI.fade(0, 1500, ''); G.busy = false;
  };
  CK.enterRestore = async function (restore) {
    G.busy = true; if (G.world) { G.world.dispose(); G.world = null; }
    const w = CK.build(); G.world = w; G.loc = 'world'; w.cam.aspect = window.innerWidth / window.innerHeight; w.cam.updateProjectionMatrix();
    place(w); A.setMood(A.moods.liminal); applyWorldPost(w); if (restore) restore(w);
    await UI.fade(0, 900, ''); G.busy = false; return w;
  };
  CK.requestUndock = async function () { if (G.busy) return; await G.leaveWorldToSpace(); };
  // teletransporte de pruebas: pone al jugador a pie en el centro de una sala (o en x,z) mirando al norte
  CK.tp = function (id, x, z, yaw, pitch) {
    const w = G.world, R = CK.R && CK.R[id]; if (!w || w.kind !== 'clan') return false; const px = x != null ? x : (R ? R.cx : 0), pz = z != null ? z : (R ? R.z1 - 6 : 0);
    Pl.where = 'outside'; Pl.weapon.drawn = false; Pl.worldPos.set(px, 0, pz); Pl.yaw = yaw || 0; Pl.pitch = pitch || 0; Pl.onGround = true; Pl.vy = 0; Pl.vel.set(0, 0, 0); Bot.attach('world', w.scene); Bot.placeNear(px + 2, 1, pz + 2); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null }); return true;
  };
  CK.CI = CI;
  return CK;
})();


