/* ============================================================
   NINPHADORAH — clan_ext.js
   La FORTALEZA SERTITNIEV vista desde el espacio: nave del Clan,
   enemigo del Consejo. Casco remachado y oxidado hecho de cascos
   robados, colmillos gigantes en la proa, fauces como hangar,
   fortaleza con empalizada y chimeneas, arpones, 4 motores
   a brasas, flota de saqueadores y drakkars de guerra.
   ============================================================ */
'use strict';

G.clanShip = G.clanShip || {};
(function () {
  const CL = G.clanShip, CM = G.cm;
  CL.POS = new THREE.Vector3(9800, -900, 13200);
  CL.BAY = new THREE.Vector3(0, -40, -1720);          // boca (fauces) en la proa
  CL.body = {
    id: 'clan', n: 0, name: 'Fortaleza Sertitniev', tipo: 'Fortaleza errante del Clan Sertitniev · Enemigos del Consejo', R: 2100, pos: CL.POS,
    view: { a: '#3a1a12', b: '#c8581e', c: '#ffd8a0', atmos: '#ff8a3a' }, fauna: 'Bestias de caza enjauladas', hab: 'Guerreros, herreros y fugitivos: el Clan Sertitniev y quienes huyen del Consejo',
    arq: 'Fortaleza de hierro oxidado con colmillos de proa, chimeneas y empalizada', flora: 'Cámara de cultivos', esp: 'Clan guerrero en guerra abierta con el Consejo Intergaláctico. Aceptan visitas… las que ellos aprueban.'
  };
  const P = { iron: '#4a423e', iron2: '#2e2826', rust: '#a8461e', rust2: '#c8642a', plate: '#6a5e56', bone: '#d8ccb0', dark: '#16100f', red: '#8a1810', gold: '#c8a040', navy: '#2b3556', steel: '#8a8078' };
  const glowC = (r, g, b) => new THREE.Color(r, g, b);
  const FIRE = glowC(3.2, 1.4, 0.4), EMBER = glowC(3.0, 0.5, 0.25), PALE = glowC(2.6, 1.9, 1.2);

  // ---------- texturas ----------
  function hullTexture() {
    return canvasTex(512, 512, (g, w, h) => {
      const r = mulberry32(88);
      g.fillStyle = '#8a7e74'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 7000; i++) { const v = r() < 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${r() * 0.05})`; g.fillRect(r() * w, r() * h, r() * 6 + 1, r() * 2 + 1); }
      // placas irregulares remachadas
      let y = 0; while (y < h) {
        const ph = 40 + r() * 70; let x = 0;
        while (x < w) {
          const pw = 50 + r() * 100, k = r();
          g.fillStyle = k < 0.25 ? 'rgba(168,70,30,0.30)' : k < 0.5 ? 'rgba(20,14,12,0.28)' : k < 0.62 ? 'rgba(200,160,80,0.10)' : 'rgba(255,255,255,0.05)'; g.fillRect(x, y, pw, ph);
          g.strokeStyle = 'rgba(10,8,8,0.85)'; g.lineWidth = 3; g.strokeRect(x + 1, y + 1, pw - 2, ph - 2);
          g.fillStyle = 'rgba(10,8,8,0.7)'; for (let q = 8; q < pw - 4; q += 16) { g.beginPath(); g.arc(x + q, y + 7, 2, 0, TAU); g.fill(); g.beginPath(); g.arc(x + q, y + ph - 7, 2, 0, TAU); g.fill(); }
          if (r() < 0.12) { g.strokeStyle = 'rgba(30,26,24,0.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 6, y + 6); g.lineTo(x + pw - 6, y + ph - 6); g.moveTo(x + pw - 6, y + 6); g.lineTo(x + 6, y + ph - 6); g.stroke(); }
          if (r() < 0.07) { g.fillStyle = 'rgba(140,24,16,0.65)'; g.fillRect(x + 4, y + ph * 0.4, pw - 8, ph * 0.18); }   // franja roja pintada
          x += pw;
        }
        y += ph;
      }
      for (let i = 0; i < 90; i++) { const x = r() * w, yy = r() * h, l = 30 + r() * 140; const gr = g.createLinearGradient(x, yy, x, yy + l); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.2, `rgba(${r() < 0.5 ? '120,50,20' : '10,8,6'},${0.12 + r() * 0.18})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, yy, 1 + r() * 4, l); }   // chorreones de óxido y hollín
      for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.08})`; g.lineWidth = 1; const x = r() * w, yy = r() * h; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (r() - 0.5) * 70, yy + (r() - 0.5) * 70); g.stroke(); }
    });
  }
  function windowTexture() {
    return canvasTex(1024, 1024, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const r = mulberry32(55);
      for (let row = 0; row < 26; row++) {
        const y = row * 39 + 12, on = r() < 0.5, kind = r(), col = kind < 0.7 ? '255,150,60' : kind < 0.9 ? '255,90,40' : '255,214,150';
        for (let x = 10; x < w - 20; x += 26) { if (!on && r() > 0.08) continue; if (on && r() < 0.3) continue; g.fillStyle = `rgba(${col},${0.4 + r() * 0.6})`; g.fillRect(x, y, 12, 9); }
        if (r() < 0.08) { g.fillStyle = 'rgba(255,120,40,0.9)'; g.fillRect(0, y + 2, w, 3); }
      }
    });
  }

  // ---------- perfil del casco (más corto, ancho y achaparrado que el del Consejo) ----------
  const HS = [[-1750, 36, 24, -24], [-1550, 100, 60, -56], [-1250, 190, 120, -96], [-800, 262, 170, -128], [-150, 300, 200, -150], [600, 312, 212, -152], [1200, 270, 182, -134], [1750, 210, 150, -110]];
  const PEXP = 2.7;
  function crom(p0, p1, p2, p3, t) { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
  function sec(z) {
    let i = 0; while (i < HS.length - 2 && z > HS[i + 1][0]) i++;
    const a = HS[Math.max(0, i - 1)], b = HS[i], c = HS[i + 1], d = HS[Math.min(HS.length - 1, i + 2)], t = clamp((z - b[0]) / (c[0] - b[0]), 0, 1);
    return [crom(a[1], b[1], c[1], d[1], t), crom(a[2], b[2], c[2], d[2], t), crom(a[3], b[3], c[3], d[3], t)];
  }
  CL.sec = sec;
  function surfTop(z, x) { const s = sec(z), r = Math.abs(x) / s[0]; if (r >= 1) return null; return s[1] * Math.pow(1 - Math.pow(r, PEXP), 1 / PEXP); }
  function surfBot(z, x) { const s = sec(z), r = Math.abs(x) / s[0]; if (r >= 1) return null; return s[2] * Math.pow(1 - Math.pow(r, PEXP), 1 / PEXP); }
  function surfSideX(z, y) { const s = sec(z), r = Math.abs(y) / (y >= 0 ? s[1] : -s[2]); if (r >= 1) return null; return s[0] * Math.pow(1 - Math.pow(r, PEXP), 1 / PEXP); }
  function hullGeometry() {
    const M = 64, N = 44, pos = [], uv = [], col = [], idx = [], e = 2 / PEXP;
    for (let k = 0; k < M; k++) {
      const z = -1750 + k * 3500 / (M - 1), s = sec(z), hw = s[0], top = s[1], bot = s[2], per = (hw + (top - bot) / 2) * 3.4, band = 0.88 + 0.12 * Math.sin(z * 0.017);
      for (let j = 0; j <= N; j++) {
        const a = j / N * TAU, c = Math.cos(a), sn = Math.sin(a);
        pos.push(hw * Math.sign(c) * Math.pow(Math.abs(c), e), (sn >= 0 ? top : bot) * Math.pow(Math.abs(sn), e), z); uv.push(z / 46, j / N * per / 46);
        const lo = sn < -0.2 ? 0.62 : 1; col.push(0.55 * band * lo, 0.47 * band * lo, 0.42 * band * lo);
      }
    }
    const W = N + 1;
    for (let k = 0; k < M - 1; k++) for (let j = 0; j < N; j++) { const a = k * W + j, b = k * W + j + 1, c = (k + 1) * W + j, d = (k + 1) * W + j + 1; idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  }

  // ---------- materiales ----------
  let MATS = null;
  function makeMats() {
    const hullT = hullTexture(), winT = windowTexture();
    MATS = {
      hull: new THREE.MeshStandardMaterial({ vertexColors: true, map: hullT, bumpMap: hullT, bumpScale: 2.0, roughness: 0.78, metalness: 0.5, emissive: new THREE.Color(1, 1, 1), emissiveMap: winT, emissiveIntensity: 1.5, envMap: Ship.env, envMapIntensity: 0.5 }),
      dark: new THREE.MeshStandardMaterial({ vertexColors: true, map: hullT, roughness: 0.7, metalness: 0.6, envMap: Ship.env, envMapIntensity: 0.5 }),
      gold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.95, envMap: Ship.env, envMapIntensity: 1.2 }),      // metal robado (trofeos y remaches)
      bone: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05, envMap: Ship.env, envMapIntensity: 0.25 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
    };
    CL.mats = MATS;
  }

  // segmento de cilindro entre dos puntos (para colmillos, arpones, costillas)
  function seg(b, bucket, p0, p1, r0, r1, color, sides, o) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], L = Math.hypot(dx, dy, dz) || 1, ph = Math.acos(clamp(dy / L, -1, 1)), yaw = Math.atan2(dx, dz);
    b.cyl(bucket, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2, r1, r0, L * 1.02, sides || 8, color, Object.assign({ rx: ph, ry: yaw, j: 0.04 }, o || {}));
  }

  // ---------- saqueadores y drakkars de guerra ----------
  CL.buildRaider = function (sc, kind) {
    if (!MATS) makeMats();
    const b = new CM.Batch(), barge = kind === 'barge', L = barge ? 7 : 1;
    if (!barge) {
      // saqueador: casco en cuña mellado, alas en flecha hacia delante con púas, motor de brasas
      b.box('hull', 0, 0, 0, 2.2, 1.5, 12, P.iron); b.cone('hull', 0, 0, -9.2, 1.3, 7, 4, P.rust, { rx: -Math.PI / 2, ry: Math.PI / 4 });
      b.box('dark', 0, 0.9, 1.5, 1.0, 0.8, 4, P.dark); b.sph('glow', 0, 0.9, -1.4, 0.6, glowC(3, 0.7, 0.3), { sz: 1.8, sy: 0.7 });
      for (const s of [-1, 1]) {
        b.box('hull', s * 4.6, -0.1, 1.2, 6.4, 0.3, 3.6, P.iron2, { ry: s * -0.55, rz: s * -0.06 }); b.box('hull', s * 7.8, 0.1, -1.6, 1.0, 0.3, 4.4, P.rust, { ry: s * -0.2 });
        for (let i = 0; i < 3; i++) b.cone('hull', s * (3.2 + i * 1.7), 0.1, -2.6 + i * 0.4, 0.32, 2.6, 4, P.steel, { rx: -Math.PI / 2 - 0.3 * s * 0, rz: 0, ry: s * 0.25 });
        b.cyl('dark', s * 1.3, -0.05, 6.4, 0.7, 0.9, 2.8, 8, P.dark, { rx: Math.PI / 2 }); b.cyl('glow', s * 1.3, -0.05, 7.85, 0.6, 0.6, 0.2, 8, glowC(3, 1.0, 0.3), { rx: Math.PI / 2 });
        b.box('gold', s * 3.4, 0.05, 2.2, 1.2, 0.12, 1.2, P.gold, { ry: s * 0.4 });
      }
      b.box('hull', 0, 1.4, 5.2, 0.28, 2.0, 2.6, P.iron2); b.box('glow', 0, 0.8, -3.9, 0.35, 0.15, 3.2, glowC(2.8, 0.4, 0.3));
    } else {
      // drakkar: casco largo en quilla, proa curva con colmillo, escudos redondos en la borda, mástil con arpón
      b.box('hull', 0, 0, 0, 5.2 * L / 3, 2.4 * L / 3, 14 * L, P.iron); b.box('dark', 0, -1.1 * L / 2, 0.8 * L, 3.0 * L / 3, 1.0 * L / 3, 12 * L, P.iron2);
      for (let i = 0; i < 6; i++) { const t = i / 5, z = -7 * L - t * 1.5 * L, y = t * t * 5.4 * L; b.box('hull', 0, y, z, 2.4 * L / 3 * (1 - t * 0.5), 1.6 * L / 3, 2.2 * L / 3, i % 2 ? P.rust : P.iron); }
      b.cone('hull', 0, 6.6 * L, -8.6 * L, 0.6 * L, 5 * L, 5, P.bone, { rx: -Math.PI / 2 + 0.7 });
      for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { b.cyl('gold', s * 2.7 * L / 3, 1.2 * L / 3, (-5.4 + i * 0.95) * L, 0.62 * L / 3, 0.62 * L / 3, 0.12 * L / 3, 10, i % 2 ? P.rust : P.bone, { rz: Math.PI / 2 }); }
      b.cyl('hull', 0, 4.4 * L, 0.5 * L, 0.18 * L, 0.24 * L, 8 * L, 6, P.iron2); b.box('hull', 0, 7.6 * L, 0.5 * L, 0.2 * L, 0.2 * L, 4.2 * L, P.iron2); b.cone('hull', 0, 7.6 * L, -2.2 * L, 0.3 * L, 1.8 * L, 4, P.steel, { rx: -Math.PI / 2 });
      b.box('hull', 0, 2.2 * L, 1.8 * L, 2.4 * L, 0.8 * L, 3.2 * L, P.red); b.box('glow', 0, 1.8 * L, -3.6 * L, 0.5 * L, 0.2 * L, 3.0 * L, glowC(3, 0.5, 0.3));
      for (const s of [-1, 1]) for (const z of [5.5, 7.4]) { b.cyl('dark', s * 1.5 * L / 3, -0.2 * L / 3, z * L, 0.8 * L / 3, 1.1 * L / 3, 3 * L / 3, 8, P.dark, { rx: Math.PI / 2 }); b.cyl('glow', s * 1.5 * L / 3, -0.2 * L / 3, (z + 1.6) * L, 0.62 * L / 3, 0.62 * L / 3, 0.2 * L / 3, 8, glowC(3, 1.0, 0.3), { rx: Math.PI / 2 }); }
    }
    const g = b.build(MATS, { hull: 6, dark: 6, gold: 6, bone: 6, glow: 6 });
    const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(64, [[0, 'rgba(255,230,190,1)'], [0.3, 'rgba(255,120,40,0.55)'], [1, 'rgba(255,60,10,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2.6, 1.8, 1.2) }));
    fl.scale.setScalar(barge ? 16 : 6.5); fl.position.set(0, -0.1, barge ? 12.5 * L / 1.05 : 8.6); g.add(fl); g.userData.flame = fl;
    g.scale.setScalar(sc || 1); g.userData.len = (barge ? 30 * L / 2.3 : 22) * (sc || 1); g.userData.kind = kind || 'raider';
    return g;
  };

  // ---------- construcción de la nave ----------
  CL.initSpace = function () {
    if (CL.group) return; makeMats();
    const rng = mulberry32(91177), R = (a, b) => a + (b - a) * rng();
    const root = new THREE.Group(); root.position.copy(CL.POS); CL.group = root; CL.anim = { blink: [], sprites: [], smoke: [] };
    const hull = new THREE.Mesh(hullGeometry(), MATS.hull); root.add(hull); CL.hull = hull;
    const B = new CM.Batch(), pickHull = () => [P.iron, P.iron2, P.plate, P.rust, P.plate][(rng() * 5) | 0];
    const inKeep = (z, x) => z > -450 && z < 650 && Math.abs(x) < 240, inMouth = (z, x) => z < -1300 && Math.abs(x) < 120;
    // --- placas soldadas en los flancos ---
    for (let z = -1500; z <= 1650; z += 110) for (const y of [-140, -70, 0, 70, 150]) for (const s of [-1, 1]) {
      const x = surfSideX(z, y); if (x == null || x < 60 || rng() < 0.18) continue;
      B.box('hull', s * (x + 4), y, z, R(6, 14), R(40, 70), R(80, 104), pickHull(), { ry: R(-0.06, 0.06), rz: R(-0.05, 0.05), j: 0.14 });
    }
    // --- chatarra del Consejo soldada como trofeo: placas doradas y azules, torcidas ---
    for (let i = 0; i < 70; i++) { const z = R(-1500, 1600), s = sec(z), y = R(-90, 110), x = surfSideX(z, y); if (x == null || x < 80) continue; const sd = rng() < 0.5 ? -1 : 1; B.box(rng() < 0.45 ? 'gold' : 'hull', sd * (x + 12), y, z, R(3, 8), R(16, 40), R(22, 60), rng() < 0.45 ? P.gold : P.navy, { rz: R(-0.4, 0.4), ry: R(-0.3, 0.3), j: 0.1 }); }
    // --- costillas de hierro sobre el casco (arcos que recorren el lomo) ---
    for (let z = -1500; z <= 1650; z += 110) {
      const s = sec(z); let prev = null; const n = 20;
      for (let i = 0; i <= n; i++) { const a = Math.PI * i / n, x = s[0] * 1.02 * Math.cos(a), y = surfTop(z, Math.min(Math.abs(x), s[0] * 0.999)) * 1.04 + 8; const p = [x, y, z]; if (prev && !inKeep(z, x)) seg(B, 'dark', prev, p, 5.5, 5.5, P.iron2, 6); prev = p; }
    }
    // --- remaches/espinas en el lomo ---
    for (let i = 0; i < 520; i++) {
      const z = R(-1650, 1700), s = sec(z), x = R(-s[0] * 0.85, s[0] * 0.85); if (inKeep(z, x) || inMouth(z, x)) continue; const y = surfTop(z, x); if (y == null) continue;
      if (rng() < 0.5) B.box('hull', x, y + 3, z, R(5, 24), R(3, 12), R(8, 34), pickHull(), { ry: R(-0.4, 0.4), j: 0.15 }); else B.cone('dark', x, y + 8, z, R(2, 5), R(10, 30), 5, P.iron2, { rz: R(-0.3, 0.3) });
      if (rng() < 0.05) B.box('glow', x, y + 14, z, 2, 2, 2, FIRE);
    }
    for (let i = 0; i < 360; i++) { const z = R(-1650, 1700), s = sec(z), x = R(-s[0] * 0.8, s[0] * 0.8), y = surfBot(z, x); if (y == null) continue; B.box('hull', x, y - 4, z, R(6, 26), R(3, 12), R(8, 32), pickHull(), { j: 0.15 }); }
    // --- arpones (ballestas) de los flancos ---
    for (let i = 0; i < 26; i++) {
      const z = -1150 + i * 105, s = sec(z), sd = i % 2 ? 1 : -1, yy = 70 + (i % 3) * 30, x = surfSideX(z, yy); if (x == null) continue;
      B.box('dark', sd * (x + 16), yy, z, 22, 14, 26, P.iron2); seg(B, 'dark', [sd * (x + 22), yy, z + 12], [sd * (x + 80), yy + 6, z - 92], 3.4, 3.4, P.steel, 6); B.cone('hull', sd * (x + 84), yy + 6.6, z - 100, 5.2, 24, 4, P.steel, { rx: -Math.PI / 2 + 0.07, ry: sd * 0.04 }); B.box('glow', sd * (x + 16), yy + 8.5, z + 8, 9, 1.5, 1.5, EMBER);
    }
    // --- colmillos de proa: dos arcos curvos de hueso-hierro ---
    for (const sd of [-1, 1]) {
      let prev = null; const N = 22;
      for (let i = 0; i <= N; i++) { const t = i / N, p = [sd * (86 + 190 * Math.sin(t * 1.15) + 20 * t), -70 + 360 * Math.pow(t, 1.35) - 40 * t, -1560 - 1060 * t], rad = 46 * (1 - t) + 3; if (prev) { seg(B, 'bone', prev.p, p, prev.r, rad, P.bone, 10, { j: 0.03 }); if (i % 3 === 0) B.tor('dark', p[0], p[1], p[2], rad + 3, 4, P.iron2, { ry: 0, a: 4, s: 12 }); } prev = { p, r: rad }; }
      for (let i = 0; i < 6; i++) { const t = 0.12 + i * 0.1; B.cone('gold', sd * (90 + 190 * Math.sin(t * 1.15) + 20 * t + 48 * (1 - t)), -70 + 360 * Math.pow(t, 1.35) - 40 * t + 24 * (1 - t) * 0, -1560 - 1060 * t, 6, 14, 4, P.rust2, { rz: -sd * 1.57 }); }
    }
    // --- fauces: labios con colmillos hacia dentro, frente con cejas y ojos rojos ---
    const bx = CL.BAY.x, by = CL.BAY.y, bz = CL.BAY.z, BW = 250, BH = 130, BL = 700;
    B.box('hull', bx, by + BH / 2 + 26, bz + BL / 2, BW + 90, 52, BL, P.iron2); B.box('hull', bx, by - BH / 2 - 26, bz + BL / 2, BW + 90, 52, BL, P.iron);
    for (const s of [-1, 1]) B.box('hull', bx + s * (BW / 2 + 26), by, bz + BL / 2, 52, BH + 104, BL, P.iron);
    B.box('dark', bx, by, bz + BL - 1, BW, BH, 4, P.dark);
    for (let i = 0; i < 13; i++) { const x = bx - BW / 2 + 10 + i * (BW - 20) / 12, up = 22 + (i % 3) * 8; B.cone('bone', x, by + BH / 2 - up / 2 + 4, bz + 6, 9, up, 5, P.bone, { rx: Math.PI, rz: (x - bx) * 0.0006 }); B.cone('bone', x, by - BH / 2 + up / 2 - 4, bz + 6, 9, up * 0.9, 5, P.bone); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) B.cone('bone', bx + s * (BW / 2 - 3), by - 40 + i * 20, bz + 6, 8, 20, 5, P.bone, { rz: -s * Math.PI / 2 });
    B.box('glow', bx, by + BH / 2 - 1, bz + BL / 2, BW, 3, BL, glowC(3, 1.2, 0.4)); B.box('glow', bx, by - BH / 2 + 1, bz + BL / 2, BW, 3, BL, glowC(2.4, 0.5, 0.3));
    for (let i = 0; i < 14; i++) { const z = bz + 30 + i * 46; B.box('glow', bx - 56, by - BH / 2 + 2, z, 4, 1.4, 14, FIRE); B.box('glow', bx + 56, by - BH / 2 + 2, z, 4, 1.4, 14, FIRE); }
    // frente de calavera sobre la boca
    B.box('hull', bx, by + BH / 2 + 80, bz - 26, BW + 200, 60, 70, P.iron); B.box('hull', bx, by + BH / 2 + 130, bz - 10, BW + 150, 50, 80, P.iron2, { rx: -0.1 });
    for (const s of [-1, 1]) { B.box('glow', bx + s * 105, by + BH / 2 + 100, bz - 63, 60, 12, 4, glowC(3.4, 0.5, 0.25), { rz: s * 0.35 }); B.cone('bone', bx + s * 150, by + BH / 2 + 170, bz - 16, 14, 70, 5, P.bone, { rz: -s * 0.35 }); B.cone('dark', bx + s * 40, by + BH / 2 + 188, bz + 10, 10, 60, 5, P.iron2); }
    // --- fortaleza central: terrazas, empalizada de pinchos, torres con techos cónicos ---
    const cb = surfTop(100, 0); let yy = cb;
    const tiers = [[460, 70, 1000], [350, 80, 800], [250, 70, 600], [160, 70, 400]];
    tiers.forEach((t, i) => { B.box('hull', 0, yy + t[1] / 2, 100, t[0], t[1], t[2], pickHull(), { j: 0.05 }); for (let k = 0; k < t[0] / 14; k++) { const x = -t[0] / 2 + 7 + k * 14; B.cone('dark', x, yy + t[1] + 12, 100 - t[2] / 2, 4.5, 26, 4, P.iron2); B.cone('dark', x, yy + t[1] + 12, 100 + t[2] / 2, 4.5, 26, 4, P.iron2); } for (let k = 0; k < t[2] / 14; k++) { const z = 100 - t[2] / 2 + 7 + k * 14; B.cone('dark', -t[0] / 2, yy + t[1] + 12, z, 4.5, 26, 4, P.iron2); B.cone('dark', t[0] / 2, yy + t[1] + 12, z, 4.5, 26, 4, P.iron2); } B.box('glow', 0, yy + t[1] - 6, 100 + t[2] / 2 + 0.6, t[0] * 0.8, 4, 1, FIRE); yy += t[1]; });
    for (const [x, z] of [[-210, -330], [210, -330], [-210, 520], [210, 520], [0, -380], [0, 560]]) { B.cyl('hull', x, cb + 130, z, 26, 32, 260, 8, P.iron); B.cone('hull', x, cb + 330, z, 44, 110, 8, P.red); B.box('glow', x, cb + 220, z + 33, 10, 22, 2, FIRE); B.sph('glow', x, cb + 392, z, 6, EMBER); }
    // gran puerta/torre del hogar con emblema, y chimeneas con humo
    B.box('hull', 0, yy + 90, 100, 90, 180, 90, P.iron2); B.cone('hull', 0, yy + 250, 100, 74, 140, 4, P.red, { ry: Math.PI / 4 }); B.box('glow', 0, yy + 120, 146, 50, 44, 2, FIRE);
    const stacks = [[-150, 60], [-150, 240], [150, 60], [150, 240], [-70, -200], [70, -200], [-70, 420], [70, 420]];
    stacks.forEach(([x, z], i) => { const h = 150 + (i % 3) * 40; B.cyl('dark', x, cb + 70 + h / 2, z, 15, 20, h, 10, P.iron2); B.tor('glow', x, cb + 70 + h, z, 15.6, 2.4, i % 2 ? FIRE : EMBER, { rx: Math.PI / 2, a: 4, s: 20 }); B.cyl('hull', x, cb + 70 + 10, z, 26, 28, 20, 10, P.rust); CL.anim.smoke.push({ x, y: cb + 70 + h, z, n: 6, ph: i * 0.7 }); });
    // --- motores: cuatro grandes y seis pequeños ---
    const engines = [];
    for (const [ex, ey, rr] of [[-170, 60, 70], [170, 60, 70], [-170, -70, 70], [170, -70, 70], [-70, 0, 38], [70, 0, 38], [-280, 0, 34], [280, 0, 34], [0, 100, 30], [0, -100, 30]]) {
      B.cyl('dark', ex, ey, 1790, rr * 1.05, rr * 1.25, rr * 1.8, 14, P.iron2, { rx: Math.PI / 2 }); B.cyl('hull', ex, ey, 1885, rr * 1.3, rr * 1.3, 10, 14, P.rust, { rx: Math.PI / 2 }); B.cyl('glow', ex, ey, 1882, rr * 0.95, rr * 0.95, 6, 14, glowC(3.2, 1.3, 0.35), { rx: Math.PI / 2 }); engines.push([ex, ey, 1890, rr]);
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; B.cone('dark', ex + Math.cos(a) * rr * 1.35, ey + Math.sin(a) * rr * 1.35, 1800, rr * 0.18, rr * 0.9, 4, P.iron2, { rx: Math.PI / 2 }); }
    }
    // --- pilones laterales (hangares de saqueadores) y cadenas ---
    for (const s of [-1, 1]) {
      B.box('hull', s * 420, -30, 260, 80, 90, 760, P.iron2); B.box('hull', s * 420, 22, 260, 90, 8, 780, P.rust);
      for (let i = 0; i < 8; i++) { const z = -60 + i * 90; B.box('dark', s * (420 - 38), -30, z, 4, 50, 56, P.dark); B.box('glow', s * (420 - 40), -30, z, 2, 42, 48, glowC(2.8, 1.0, 0.35)); }
      B.cone('hull', s * 420, -30, -170, 42, 140, 4, P.iron, { rx: -Math.PI / 2 }); for (let i = 0; i < 5; i++) B.tor('dark', s * (240 + i * 38), -10 - i * 3, 120, 10, 3, P.iron2, { rx: Math.PI / 2 * (i % 2), a: 4, s: 10 });
      B.box('hull', s * 360, -10, 80, 140, 14, 14, P.iron); B.box('hull', s * 360, -10, 440, 140, 14, 14, P.iron);
    }
    // --- luces de posición ---
    const nav = [[-440, -30, -200], [440, -30, -200], [-440, -30, 650], [440, -30, 650], [0, cb + 560, 100], [0, 120, 1700]];
    nav.forEach((p, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(64, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, color: i % 2 ? new THREE.Color(4, 1.4, 0.3) : new THREE.Color(4, 0.4, 0.3) })); sp.scale.setScalar(110); sp.position.set(...p); root.add(sp); CL.anim.blink.push({ sp, ph: i * 1.1 }); });
    // --- emblema y nombre: sobre el lomo y en los flancos ---
    const EMB = G.clanInt.emblemMat(), emb = new THREE.Mesh(new THREE.PlaneGeometry(380, 380), EMB); emb.rotation.x = -Math.PI / 2; emb.position.set(0, surfTop(-950, 0) + 12, -950); root.add(emb);
    const name = new THREE.Mesh(new THREE.PlaneGeometry(800, 100), new THREE.MeshBasicMaterial({ map: G.council.textTexture('CLAN SERTITNIEV', '#ffb060', 2048, 256, 'bold 170px Orbitron,sans-serif'), transparent: true, toneMapped: false, depthWrite: false, color: new THREE.Color(1.5, 1.1, 0.8), side: THREE.DoubleSide })); name.rotation.x = -Math.PI / 2; name.position.set(0, surfTop(-1250, 0) + 10, -1250); root.add(name);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), EMB); const zz = 520, x = surfSideX(zz, 20) + 18; e.rotation.y = s * Math.PI / 2; e.position.set(s * x, 20, zz); root.add(e); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(260, 34), new THREE.MeshBasicMaterial({ map: G.council.textTexture('FAUCES · CLAN SERTITNIEV', '#ffb060', 1024, 140, 'bold 90px Orbitron,sans-serif'), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })); sign.position.set(bx, by - BH / 2 - 78, bz - 4); sign.rotation.y = Math.PI; root.add(sign);
    // campo de fuerza rojizo de las fauces
    const ffMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vUv; uniform float uT; void main(){ vec2 p=vUv*vec2(26.,11.); float h=abs(sin(p.x*3.14159+uT*.5))*abs(sin(p.y*3.14159-uT*.35)); float sc=.5+.5*sin(vUv.y*60.-uT*3.5); float ed=smoothstep(0.,.06,vUv.x)*smoothstep(1.,.94,vUv.x)*smoothstep(0.,.1,vUv.y)*smoothstep(1.,.9,vUv.y); vec3 c=vec3(1.3,.38,.12)*(.26+.3*sc+.5*pow(1.-h,8.)); gl_FragColor=vec4(c*(1.-ed*.5),.28+.2*sc); }' });
    const ff = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), ffMat); ff.position.set(bx, by, bz + 6); root.add(ff); CL.ffMat = ffMat;
    // luces de guía del atraque
    for (let i = 0; i < 20; i++) for (const s of [-1, 1]) { const z = bz - 150 - i * 90; B.box('glow', bx + s * (BW / 2 + 36), by, z, 8, 8, 8, i % 2 ? EMBER : FIRE); B.box('dark', bx + s * (BW / 2 + 36), by - 18, z, 3, 28, 3, P.iron); }
    CL.runway = []; for (let i = 0; i < 4; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(64, [[0, 'rgba(255,240,200,1)'], [0.35, 'rgba(255,160,80,0.5)'], [1, 'rgba(255,100,30,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2.6, 1.7, 1.0) })); sp.scale.setScalar(70); root.add(sp); CL.runway.push(sp); }
    // construir lotes
    root.add(B.build(MATS, { hull: 50, dark: 50, gold: 50, bone: 40, glow: 40 }));
    // llamas de motor (brasas anaranjadas)
    const flameMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(1.8, 0.45, 0.1) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vUv; uniform float uT; uniform vec3 uC; void main(){ float y=vUv.y; float f=pow(1.-y,1.4); float fl=.8+.2*sin(uT*37.+y*16.)+.12*sin(uT*21.+y*6.); vec3 c=mix(vec3(2.6,2.2,1.4),uC,smoothstep(0.,.4,y))*f*fl; gl_FragColor=vec4(c,f*.9); }' });
    CL.flameMat = flameMat; const glowTex = radialTex(128, [[0, 'rgba(255,230,190,1)'], [0.25, 'rgba(255,130,50,0.6)'], [1, 'rgba(255,60,10,0)']]);
    engines.forEach(e => {
      const len = e[3] > 50 ? 1100 : 650, cg = new THREE.CylinderGeometry(e[3] * 0.1, e[3] * 0.9, len, 14, 1, true); cg.rotateX(Math.PI / 2); const fm = new THREE.Mesh(cg, flameMat); fm.position.set(e[0], e[1], e[2] + len / 2 + 4); root.add(fm);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2.6, 1.8, 1.2) })); sp.scale.setScalar(e[3] * 5); sp.position.set(e[0], e[1], e[2] + 24); root.add(sp); CL.anim.sprites.push(sp);
    });
    // humo de las chimeneas: sprites que suben y se disipan
    const smokeTex = radialTex(64, [[0, 'rgba(90,80,76,0.8)'], [0.5, 'rgba(60,54,50,0.4)'], [1, 'rgba(40,36,34,0)']]);
    CL.anim.smoke.forEach(sm => { sm.sp = []; for (let i = 0; i < sm.n; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); sp.scale.setScalar(40); root.add(sp); sm.sp.push(sp); } });
    // flota: saqueadores y drakkars
    CL.fleet = [];
    for (let i = 0; i < 5; i++) { const m = CL.buildRaider(1.0, 'barge'); S.scene.add(m); CL.fleet.push({ m, R: 4800 + i * 650, a: 2.1 + i * 1.25, w: 0.011 + (i % 3) * 0.004, y: (i - 2) * 300, kind: 'barge' }); }
    for (let i = 0; i < 14; i++) { const m = CL.buildRaider(1.7, 'raider'); S.scene.add(m); CL.fleet.push({ m, R: 3500 + (i % 4) * 600, a: 0.7 + i * 0.45, w: 0.038 + (i % 5) * 0.01, y: Math.sin(i * 2.1) * 650, kind: 'raider' }); }
    S.scene.add(root);
  };

  // ---------- contención del casco ----------
  CL.repel = function (dt) {
    const l = CL.tmp || (CL.tmp = new THREE.Vector3()); l.copy(F.pos).sub(CL.POS);
    if (Math.abs(l.z) > 1800 + 400 || l.length() > 6000) return;
    const s = sec(clamp(l.z, -1750, 1750)), pad = 50, ty = l.y >= 0 ? s[1] + pad : -(s[2] - pad), hwp = s[0] + pad, v = Math.pow(Math.abs(l.x) / hwp, PEXP) + Math.pow(Math.abs(l.y) / ty, PEXP);
    const inside = v < 1 && Math.abs(l.z) < 1750 + 50, pyl = (Math.abs(Math.abs(l.x) - 420) < 110 && l.z > -300 && l.z < 650 && Math.abs(l.y + 30) < 120);
    if (CL.docking) return;
    if (inside) { const f = 1 / Math.pow(Math.max(v, 0.0005), 1 / PEXP); l.x *= f * 1.01; l.y *= f * 1.01; F.pos.copy(CL.POS).add(l); F.vel.multiplyScalar(0.3); CL.warn('Fortaleza del Clan Sertitniev: casco inaccesible.'); }
    else if (pyl) { F.vel.multiplyScalar(Math.exp(-dt * 3)); F.pos.x += Math.sign(l.x) * 200 * dt; CL.warn('Hangares del Clan: zona restringida.'); }
  };
  CL.warn = function (m) { if (CL._w) return; CL._w = 1; UI.toast(m, 2600); setTimeout(() => CL._w = 0, 5000); };

  // ---------- animación ----------
  CL.updateSpace = function (dt) {
    if (!CL.group) return; const t = (CL.t = (CL.t || 0) + dt);
    CL.group.visible = G.loc === 'space'; if (G.loc !== 'space') { CL.fleet.forEach(f => f.m.visible = false); return; }
    CL.flameMat.uniforms.uT.value = t; CL.ffMat.uniforms.uT.value = t;
    CL.anim.sprites.forEach((s, i) => { const k = 1 + Math.sin(t * 28 + i) * 0.06 + Math.sin(t * 15 + i * 2) * 0.05; s.material.opacity = 0.9 * k; });
    CL.anim.blink.forEach(b => { b.sp.material.opacity = Math.sin(t * 2.6 + b.ph) > 0.1 ? 1 : 0.08; });
    CL.runway.forEach((sp, i) => { const u = ((t * 0.5 + i / 4) % 1); sp.position.set(CL.BAY.x, CL.BAY.y, CL.BAY.z - 100 - u * 1800); sp.material.opacity = Math.sin(u * Math.PI); });
    CL.anim.smoke.forEach(sm => sm.sp.forEach((sp, i) => { const u = ((t * 0.12 + sm.ph + i / sm.n) % 1); sp.position.set(sm.x + Math.sin(u * 5 + i) * 10 * u, sm.y + u * 190, sm.z + Math.cos(u * 4 + i) * 8 * u); sp.scale.setScalar(26 + u * 90); sp.material.opacity = Math.sin(Math.min(1, u * 1.2) * Math.PI) * 0.5; }));
    const fd = F.pos.distanceTo(CL.POS);
    CL.fleet.forEach(f => { if (f.chase) return; f.a += f.w * dt; const x = Math.cos(f.a) * f.R, z = Math.sin(f.a) * f.R; f.m.position.set(CL.POS.x + x, CL.POS.y + f.y, CL.POS.z + z); f.m.rotation.y = Math.atan2(Math.sin(f.a), -Math.cos(f.a)); f.m.visible = fd < 90000 && !f.dead; });
  };

  // ---------- aproximación y atraque ----------
  CL.bayWorld = function () { return CL.POS.clone().add(CL.BAY); };
  CL.spaceLogic = function (dt) {
    if (!CL.group || G.loc !== 'space' || G.hyper) return;
    if (CL.docking) { CL.updateDock(dt); return; }
    if (G.busy || (G.council && G.council.docking)) return;
    CL.repel(dt);
    const bay = CL.bayWorld(), d = F.pos.distanceTo(bay), dc = F.pos.distanceTo(CL.POS);
    if (dc < 22000 && !CL.seenOnce && !G.busy) { CL.seenOnce = true; Bot.setEmotion('surprised', 3); Bot.say('Uh… eso es una fortaleza del Clan Sertitniev. Hierro, colmillos y chimeneas. Son los enemigos declarados del Consejo. Entrar es cosa tuya, viajero.', 9500); }
    const dir = _v3.subVectors(bay, F.pos).normalize(), closing = F.vel.dot(dir);
    if (UI.promptOpen && UI.promptPlanet === CL.body) { F.vel.multiplyScalar(Math.exp(-dt * 2.4)); if (d > 4200) UI.hidePrompt(); return; }
    if (!UI.promptOpen && !G.declined.clan && d < 3000 && (closing > 10 || d < 1700) && F.state === 'flying') { UI.showPrompt(CL.body); CL.promptText(); }
    if (G.declined.clan && dc > 6000) delete G.declined.clan;
    else if (G.declined.clan && d < 2200) { F.pos.addScaledVector(dir, -(2200 - d) * Math.min(1, dt * 3)); F.vel.addScaledVector(dir, -Math.max(0, closing) * Math.min(1, dt * 5)); }
  };
  CL.promptText = function () { $('prName').textContent = '¿ENTRAR EN LAS FAUCES DEL CLAN SERTITNIEV?'; $('prSub').textContent = CL.body.tipo; };
  CL.accept = function () { UI.hidePrompt(); CL.startDock(); };
  CL.startDock = function () {
    if (G.busy || G.hyper || CL.docking) return;
    const bay = CL.bayWorld(), S0 = F.pos.clone(), PA = bay.clone().add(new THREE.Vector3(0, 0, -1400)), PB = bay.clone().add(new THREE.Vector3(0, 0, -60)), PC = bay.clone().add(new THREE.Vector3(0, 0, 480));
    const dirS = F.vel.length() > 20 ? F.vel.clone().normalize() : new THREE.Vector3(-Math.sin(F.yaw), 0, -Math.cos(F.yaw)), L1 = S0.distanceTo(PA);
    CL.docking = { t: 0, dur: clamp(8 + L1 / 900, 10, 20), S: S0, A: PA, B: PB, C: PC, c1: S0.clone().addScaledVector(dirS, L1 * 0.35), c2: PA.clone().add(new THREE.Vector3(0, 0, -L1 * 0.35)), toast: 0 };
    UI.toast('Los remolcadores del Clan toman el control de la nave. Bienvenido a las fauces.', 5000); A.play('click');
  };
  const _bz = (a, b, c, d, t, o) => { const u = 1 - t; return o.set(u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x, u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y, u * u * u * a.z + 3 * u * u * t * b.z + 3 * u * t * t * c.z + t * t * t * d.z); };
  const _dp = new THREE.Vector3(), _dp2 = new THREE.Vector3();
  CL.updateDock = function (dt) {
    const D = CL.docking; D.t += dt; const u = clamp(D.t / D.dur, 0, 1), split = 0.62;
    if (u < split) { const k = u / split, e = k * k * (3 - 2 * k) * 0.35 + k * 0.65; _bz(D.S, D.c1, D.c2, D.A, e, _dp); }
    else { const k = (u - split) / (1 - split), e = 1 - (1 - k) * (1 - k); _dp.copy(D.A).lerp(D.B, clamp(e * 1.6, 0, 1)); if (e > 0.625) _dp.copy(D.B).lerp(D.C, (e - 0.625) / 0.375); }
    const prev = F.pos.clone(); F.pos.copy(_dp); const v = _dp2.copy(_dp).sub(prev).multiplyScalar(1 / Math.max(dt, 1e-3));
    if (v.length() > 5) { const yaw = Math.atan2(-v.x, -v.z), pit = Math.asin(clamp(v.y / v.length(), -1, 1)); F.yaw += wrapAngle(yaw - F.yaw) * Math.min(1, dt * 2.5); F.tyaw = F.yaw; F.pitch += (pit - F.pitch) * Math.min(1, dt * 2.5); F.tpitch = F.pitch; F.vel.copy(v); }
    F.roll *= Math.exp(-dt * 2); A.engine(0.35, false);
    if (u > 0.2 && D.toast === 0) { D.toast = 1; Bot.say('Nos llevan dentro de las fauces. Mantén las manos quietas y no mires a nadie a los ojos.', 5000); }
    if (u > 0.9 && D.toast === 1) { D.toast = 2; CL.finishDock(); }
  };
  CL.finishDock = async function () {
    if (G.busy) return; G.busy = true; await UI.fade(1, 700, 'ENTRANDO EN LAS FAUCES DEL CLAN');
    CL.docking = null; F.vel.set(0, 0, 0); G.busy = false; await G.clanInt.enter();
  };
  CL.undock = async function () {
    F.pos.copy(CL.bayWorld()).add(new THREE.Vector3(0, 0, -520)); F.yaw = F.tyaw = 0; F.pitch = F.tpitch = 0; F.roll = 0; F.vel.set(0, 0, -150); G.declined.clan = true;
  };
})();
