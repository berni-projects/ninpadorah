/* ============================================================
   NINPHADORAH — council_ext.js
   La NAVE DEL CONSEJO INTERGALÁCTICO vista desde el espacio:
   acorazado-ciudad de 5,4 km, ciudadela dorada, anillo habitacional,
   pilones de hangares, 11 motores, flota de escolta y bahía de atraque.
   También: naves de patrulla / caza (las usan las persecuciones).
   ============================================================ */
'use strict';

G.council = G.council || {};
const CE = G.council;
CE.POS = new THREE.Vector3(-5200, 700, -12500);
CE.BAY = new THREE.Vector3(0, -245, -2300);            // boca del hangar (local)
CE.body = {
  id: 'council', n: 0, name: 'Nave del Consejo', tipo: 'Acorazado-ciudad del Consejo Intergaláctico · Atraque autorizado', R: 2900, pos: CE.POS,
  view: { a: '#232c4a', b: '#caa24a', c: '#f4e7b8', atmos: '#ffd070' }, fauna: 'Ninguna (jardín botánico interior)', hab: 'Miles de seres de todas las galaxias: jueces, soldados, mercaderes y presos',
  arq: 'Ciudadela de oro y acero, anillo habitacional y 11 motores', flora: 'Jardín botánico bajo cúpula', esp: 'Sede de la justicia galáctica. Aquí se celebran los juicios del Emperador. Los fugitivos no son bienvenidos.'
};
const CM = G.cm;
const PAL = { navy: '#2b3556', navy2: '#1c2440', steel: '#7b859c', pale: '#c9cfdc', gold: '#d4aa4c', gold2: '#f0d078', dark: '#171b26', red: '#a8242e' };

// ---------- texturas ----------
function hullTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    const r = mulberry32(31);
    g.fillStyle = '#9fa7b8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { const v = r() < 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${r() * 0.05})`; g.fillRect(r() * w, r() * h, r() * 6 + 1, r() * 2 + 1); }
    const n = 4, cw = w / n;
    for (let gx = 0; gx < n; gx++) for (let gy = 0; gy < n; gy++) {
      const x = gx * cw, y = gy * cw; const t = r(); g.fillStyle = t < 0.35 ? 'rgba(255,255,255,0.07)' : t < 0.65 ? 'rgba(0,0,0,0.08)' : 'rgba(40,60,110,0.05)'; g.fillRect(x, y, cw, cw);
      g.strokeStyle = 'rgba(20,24,34,0.85)'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, cw - 3, cw - 3);
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1; g.strokeRect(x + 5, y + 5, cw - 10, cw - 10);
      g.strokeStyle = 'rgba(20,24,34,0.45)'; g.beginPath(); g.moveTo(x + cw / 2, y + 5); g.lineTo(x + cw / 2, y + cw - 5); g.moveTo(x + 5, y + cw / 2); g.lineTo(x + cw - 5, y + cw / 2); g.stroke();
      g.fillStyle = 'rgba(20,24,34,0.7)'; for (const [dx, dy] of [[11, 11], [cw - 11, 11], [11, cw - 11], [cw - 11, cw - 11]]) { g.beginPath(); g.arc(x + dx, y + dy, 2.4, 0, TAU); g.fill(); }
      const k = r();
      if (k < 0.16) { g.fillStyle = 'rgba(25,28,40,0.8)'; g.fillRect(x + cw * 0.28, y + cw * 0.3, cw * 0.44, cw * 0.4); g.strokeStyle = 'rgba(190,200,220,0.5)'; g.strokeRect(x + cw * 0.28, y + cw * 0.3, cw * 0.44, cw * 0.4); }
      else if (k < 0.3) { g.strokeStyle = 'rgba(15,18,28,0.8)'; g.lineWidth = 2; for (let q = 0; q < 7; q++) { g.beginPath(); g.moveTo(x + cw * 0.2, y + cw * (0.25 + q * 0.08)); g.lineTo(x + cw * 0.8, y + cw * (0.25 + q * 0.08)); g.stroke(); } }
      else if (k < 0.36) { g.save(); g.beginPath(); g.rect(x + cw * 0.15, y + cw * 0.78, cw * 0.7, cw * 0.1); g.clip(); for (let q = -4; q < 14; q++) { g.fillStyle = q % 2 ? '#d8b43a' : '#1a1c24'; g.beginPath(); g.moveTo(x + q * 10, y + cw); g.lineTo(x + q * 10 + 10, y + cw); g.lineTo(x + q * 10 + 30, y + cw * 0.7); g.lineTo(x + q * 10 + 20, y + cw * 0.7); g.fill(); } g.restore(); }
    }
    for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 120; const gr = g.createLinearGradient(x, y, x, y + l); gr.addColorStop(0, 'rgba(0,0,0,0.0)'); gr.addColorStop(0.2, 'rgba(10,8,6,' + (0.06 + r() * 0.1) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, 1 + r() * 3, l); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(255,255,255,${0.06 + r() * 0.1})`; g.lineWidth = 1; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60); g.stroke(); }
  });
}
function windowTexture() {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const r = mulberry32(77);
    for (let row = 0; row < 32; row++) {
      const y = row * 32 + 11, on = r() < 0.55, kind = r(), col = kind < 0.6 ? '255,214,150' : kind < 0.85 ? '170,210,255' : '255,170,110';
      for (let x = 6; x < w - 20; x += 22) { if (!on && r() > 0.1) continue; if (on && r() < 0.2) continue; g.fillStyle = `rgba(${col},${0.45 + r() * 0.55})`; g.fillRect(x, y, 14, 8); }
      if (r() < 0.1) { g.fillStyle = 'rgba(255,230,190,0.9)'; g.fillRect(0, y + 2, w, 3); }
    }
  });
}
function emblemTexture(size) {
  return canvasTex(size || 512, size || 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); const c = w / 2; g.translate(c, c); const R = c * 0.94;
    const grad = g.createRadialGradient(0, 0, R * 0.1, 0, 0, R); grad.addColorStop(0, '#fff2b8'); grad.addColorStop(0.6, '#e8c460'); grad.addColorStop(1, '#b98a2a');
    g.strokeStyle = grad; g.fillStyle = grad; g.lineWidth = R * 0.07; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
    g.lineWidth = R * 0.025; g.beginPath(); g.arc(0, 0, R * 0.86, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, R * 0.6, 0, TAU); g.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.save(); g.rotate(a); g.beginPath(); g.moveTo(R * 0.62, -R * 0.03); g.lineTo(R * (i % 2 ? 0.8 : 0.84), 0); g.lineTo(R * 0.62, R * 0.03); g.fill(); g.restore(); }
    g.lineWidth = R * 0.05; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -R * 0.42); g.lineTo(0, R * 0.38); g.stroke();
    g.beginPath(); g.moveTo(-R * 0.4, -R * 0.26); g.lineTo(R * 0.4, -R * 0.26); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * R * 0.4, -R * 0.26); g.lineTo(s * R * 0.4, -R * 0.06); g.stroke(); g.lineWidth = R * 0.02; g.beginPath(); g.moveTo(s * R * 0.4, -R * 0.06); g.lineTo(s * R * 0.24, R * 0.1); g.lineTo(s * R * 0.56, R * 0.1); g.closePath(); g.stroke(); g.fill(); g.lineWidth = R * 0.05; }
    g.beginPath(); g.moveTo(-R * 0.18, R * 0.4); g.lineTo(R * 0.18, R * 0.4); g.stroke(); g.beginPath(); g.arc(0, -R * 0.5, R * 0.07, 0, TAU); g.fill();
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}
function textTexture(text, color, w, h, font) {
  return canvasTex(w, h, (g, W, H) => { g.clearRect(0, 0, W, H); let f = font || 'bold 90px Orbitron,"Segoe UI",sans-serif'; g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle';
    // ajusta el tamaño de letra para que el texto quepa entero (con margen para el resplandor)
    const px = parseFloat((f.match(/(\d+(?:\.\d+)?)px/) || [0, 90])[1]), mw = g.measureText(text).width, k = Math.min(1, (W * 0.9) / Math.max(1, mw), (H * 0.7) / px);
    if (k < 1) { g.font = f.replace(/(\d+(?:\.\d+)?)px/, (px * k).toFixed(1) + 'px'); }
    g.shadowColor = color; g.shadowBlur = Math.min(24, H * 0.12); g.fillStyle = color; g.fillText(text, W / 2, H / 2); }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}
CE.emblemTexture = emblemTexture; CE.textTexture = textTexture;

// ---------- perfil del casco ----------
const HS = [[-2700, 60, 40, -40], [-2500, 150, 80, -100], [-2200, 260, 125, -160], [-1700, 420, 190, -240], [-1000, 560, 260, -290], [-200, 640, 310, -300], [700, 620, 330, -300], [1500, 560, 310, -280], [2200, 470, 270, -250], [2700, 380, 240, -220]];
const PEXP = 3.2;
function crom(p0, p1, p2, p3, t) { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
function sec(z) {
  let i = 0; while (i < HS.length - 2 && z > HS[i + 1][0]) i++;
  const a = HS[Math.max(0, i - 1)], b = HS[i], c = HS[i + 1], d = HS[Math.min(HS.length - 1, i + 2)], t = clamp((z - b[0]) / (c[0] - b[0]), 0, 1);
  return [crom(a[1], b[1], c[1], d[1], t), crom(a[2], b[2], c[2], d[2], t), crom(a[3], b[3], c[3], d[3], t)];
}
CE.sec = sec;
function surfTop(z, x) { const s = sec(z), r = Math.abs(x) / s[0]; if (r >= 1) return null; return s[1] * Math.pow(1 - Math.pow(r, PEXP), 1 / PEXP); }
function surfBot(z, x) { const s = sec(z), r = Math.abs(x) / s[0]; if (r >= 1) return null; return s[2] * Math.pow(1 - Math.pow(r, PEXP), 1 / PEXP); }
function surfSideX(z, y) { const s = sec(z), r = Math.abs(y) / (y >= 0 ? s[1] : -s[2]); if (r >= 1) return null; return s[0] * Math.pow(1 - Math.pow(r, PEXP), 1 / PEXP); }
function hullGeometry() {
  const M = 72, N = 48, pos = [], uv = [], col = [], idx = [], e = 2 / PEXP;
  for (let k = 0; k < M; k++) {
    const z = -2700 + k * 5400 / (M - 1), s = sec(z), hw = s[0], top = s[1], bot = s[2], per = (hw + (top - bot) / 2) * 3.4, band = 0.9 + 0.1 * Math.sin(z * 0.011);
    for (let j = 0; j <= N; j++) {
      const a = j / N * TAU, c = Math.cos(a), sn = Math.sin(a);
      pos.push(hw * Math.sign(c) * Math.pow(Math.abs(c), e), (sn >= 0 ? top : bot) * Math.pow(Math.abs(sn), e), z); uv.push(z / 52, j / N * per / 52);
      const lo = sn < -0.2 ? 0.7 : 1; col.push(0.46 * band * lo, 0.5 * band * lo, 0.63 * band * lo);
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
    hull: new THREE.MeshStandardMaterial({ vertexColors: true, map: hullT, bumpMap: hullT, bumpScale: 1.4, roughness: 0.5, metalness: 0.72, emissive: new THREE.Color(1, 1, 1), emissiveMap: winT, emissiveIntensity: 1.35, envMap: Ship.env, envMapIntensity: 0.85 }),
    dark: new THREE.MeshStandardMaterial({ vertexColors: true, map: hullT, roughness: 0.55, metalness: 0.7, envMap: Ship.env, envMapIntensity: 0.8 }),
    gold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 1.0, envMap: Ship.env, envMapIntensity: 1.5 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  };
  MATS.hullTop = MATS.hull;
  CE.mats = MATS;
}
const glowC = (r, g, b) => new THREE.Color(r, g, b);

// ---------- cazas y fragatas ----------
CE.buildFighter = function (sc, kind) {
  if (!MATS) makeMats();
  const b = new CM.Batch(), frig = kind === 'frigate';
  const L = frig ? 9 : 1;
  b.box('hull', 0, 0, 0, 3.0 * (frig ? 2 : 1) * L / (frig ? 3 : 1), 1.7 * L / (frig ? 2.4 : 1), 14 * L, PAL.navy);
  b.cone('hull', 0, 0, -10.5 * L, 1.45 * L / (frig ? 1.6 : 1), 7 * L, 6, PAL.pale, { rx: -Math.PI / 2 });
  b.box('dark', 0, 0.95 * L / (frig ? 2 : 1), 1.5 * L, 1.1 * L / (frig ? 2 : 1), 0.9 * L / (frig ? 2 : 1), 4.5 * L, PAL.dark);
  b.sph('glow', 0, 0.9 * L / (frig ? 2 : 1), -2.2 * L, 0.7 * L / (frig ? 2 : 1), glowC(0.2, 0.5, 0.9), { sz: 1.9, sy: 0.7 });
  for (const s of [-1, 1]) {
    b.box('hull', s * 5.2 * L, -0.1 * L, 2.4 * L, 7.2 * L, 0.28 * L, 4.8 * L, PAL.steel, { ry: s * 0.38, rz: s * -0.05 });
    b.box('gold', s * 6.2 * L, 0.1 * L, 3.2 * L, 4.6 * L, 0.34 * L, 0.8 * L, PAL.gold, { ry: s * 0.38 });
    b.box('hull', s * 8.4 * L, 0.55 * L, 3.8 * L, 0.3 * L, 1.8 * L, 2.8 * L, PAL.navy2);
    b.sph('glow', s * 8.4 * L, 1.45 * L, 3.8 * L, 0.22 * L, s < 0 ? glowC(3, 0.2, 0.2) : glowC(0.2, 3, 0.4));
    b.cyl('dark', s * 1.7 * L, -0.1 * L, 7.4 * L, 0.85 * L, 1.0 * L, 3.2 * L, 10, PAL.dark, { rx: Math.PI / 2 });
    b.cyl('glow', s * 1.7 * L, -0.1 * L, 9.05 * L, 0.7 * L, 0.7 * L, 0.2 * L, 10, glowC(0.5, 1.2, 3), { rx: Math.PI / 2 });
  }
  b.box('hull', 0, 1.6 * L, 6.4 * L, 0.3 * L, 2.4 * L, 3.0 * L, PAL.navy2);
  b.box('gold', 0, 0.62 * L, -4.5 * L, 0.5 * L, 0.18 * L, 7 * L, PAL.gold);
  if (frig) { for (let i = 0; i < 8; i++) { const z = (-4 + i * 1.6) * L; b.box('hull', 0, 1.9 * L, z, 3.2 * L, 1.2 * L, 1.2 * L, PAL.steel); b.cyl('dark', 0, 2.7 * L, z, 0.28 * L, 0.34 * L, 2.4 * L, 6, PAL.dark, { rx: Math.PI / 2 }); }
    for (let i = 0; i < 24; i++) b.box('glow', ((i % 2) * 2 - 1) * 3.6 * L, 0.1 * L + (i % 3) * 0.3 * L, (-6 + i * 0.5) * L, 0.1 * L, 0.18 * L, 0.2 * L, glowC(2.6, 2.2, 1.4)); }
  const g = b.build(MATS, { hull: 6, dark: 6, gold: 6, glow: 6 });
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(64, [[0, 'rgba(210,235,255,1)'], [0.3, 'rgba(70,140,255,0.55)'], [1, 'rgba(20,60,255,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2.2, 2.4, 3) }));
  fl.scale.setScalar(5.5 * L / (frig ? 2 : 1)); fl.position.set(0, -0.1 * L, 9.6 * L); g.add(fl); g.userData.flame = fl;
  g.scale.setScalar(sc || 1); g.userData.len = 28 * L * (sc || 1); g.userData.kind = kind || 'fighter';
  return g;
};

// ---------- construcción de la nave ----------
CE.initSpace = function () {
  if (CE.group) return; makeMats();
  const rng = mulberry32(20260), R = (a, b) => a + (b - a) * rng();
  const root = new THREE.Group(); root.position.copy(CE.POS); CE.group = root; CE.anim = { flames: [], blink: [], sprites: [] };
  // iluminación del espacio (los planetas usan shaders propios, esto solo afecta a la nave)
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.6); sun.position.copy(SUN_DIR).multiplyScalar(1000); S.scene.add(sun); S.scene.add(sun.target);
  S.scene.add(new THREE.HemisphereLight(0x4a5c90, 0x0a0a14, 0.55)); S.scene.environment = Ship.env;
  // casco loft
  const hull = new THREE.Mesh(hullGeometry(), MATS.hull); root.add(hull); CE.hull = hull;
  const B = new CM.Batch();
  const pickHull = () => [PAL.navy, PAL.navy2, PAL.steel, PAL.pale, PAL.steel][(rng() * 5) | 0];
  // --- placas de blindaje en los flancos ---
  for (let z = -2150; z <= 2350; z += 150) for (const y of [-190, -90, 10, 110, 200]) for (const s of [-1, 1]) {
    const x = surfSideX(z, y); if (x == null || x < 90) continue; if (rng() < 0.12) continue;
    const slope = 0.0; B.box('hull', s * (x + 5), y, z, 12, R(55, 85), R(118, 144), pickHull(), { rz: 0, j: 0.12 });
  }
  // --- bandas doradas y franjas luminosas laterales ---
  for (let z = -2300; z <= 2400; z += 100) for (const s of [-1, 1]) {
    const x = surfSideX(z, 52); if (x == null) continue; B.box('gold', s * (x + 11), 52, z, 8, 6, 98, PAL.gold);
    const x2 = surfSideX(z, -150); if (x2 != null) B.box('glow', s * (x2 + 11), -150, z, 5, 4, 90, glowC(0.5, 1.1, 2.8));
  }
  // --- greebles sobre el casco (cubierta superior e inferior) ---
  const inCit = (z, x) => z > 150 && z < 1250 && Math.abs(x) < 360, inCannon = (z, x) => z < -1500 && Math.abs(x) < 70;
  for (let i = 0; i < 900; i++) {
    const z = R(-2500, 2450), s = sec(z), x = R(-s[0] * 0.82, s[0] * 0.82); if (inCit(z, x) || inCannon(z, x)) continue; const y = surfTop(z, x); if (y == null) continue;
    const w = R(6, 30), h = R(3, 14), d = R(8, 44); B.box('hull', x, y + h / 2 - 1, z, w, h, d, pickHull(), { ry: rng() < 0.2 ? R(-0.3, 0.3) : 0, j: 0.15 });
    if (rng() < 0.07) B.box('glow', x, y + h + 1, z, w * 0.5, 1.4, d * 0.5, rng() < 0.5 ? glowC(0.4, 1, 3) : glowC(3, 1.2, 0.4));
  }
  for (let i = 0; i < 520; i++) {
    const z = R(-2500, 2450), s = sec(z), x = R(-s[0] * 0.8, s[0] * 0.8), y = surfBot(z, x); if (y == null) continue;
    const w = R(6, 28), h = R(3, 12), d = R(8, 40); B.box('hull', x, y - h / 2 + 1, z, w, h, d, pickHull(), { j: 0.15 });
  }
  // --- cañones de torreta (80) ---
  const turrets = [];
  for (let i = 0; i < 90; i++) {
    const z = R(-2400, 2300), s = sec(z), x = R(-s[0] * 0.75, s[0] * 0.75); if (inCit(z, x) || inCannon(z, x)) continue; const y = surfTop(z, x); if (y == null) continue;
    B.cyl('dark', x, y + 4, z, 13, 15, 8, 12, PAL.dark); B.box('hull', x, y + 13, z, 20, 12, 24, PAL.steel); const yaw = R(-0.5, 0.5) + (rng() < 0.5 ? 0 : Math.PI * 0.0);
    for (const sx of [-5, 5]) B.cyl('dark', x + sx, y + 14, z - 26, 2.4, 2.8, 38, 7, PAL.dark, { rx: Math.PI / 2 });
    B.box('glow', x, y + 19.5, z, 6, 1, 6, glowC(3, 0.5, 0.4)); turrets.push([x, y, z]);
  }
  // --- cañón espinal en la proa ---
  B.cyl('dark', 0, surfTop(-1500, 0) + 50, -1850, 56, 62, 1700, 20, PAL.navy2, { rx: Math.PI / 2 });
  for (let i = 0; i < 16; i++) { const z = -1150 - i * 100; B.tor('dark', 0, surfTop(-1500, 0) + 50, z, 62, 6, PAL.dark, { s: 24 }); B.tor('glow', 0, surfTop(-1500, 0) + 50, z - 14, 61, 2.2, glowC(0.4, 0.9, 3), { s: 24 }); }
  B.cyl('dark', 0, surfTop(-1500, 0) + 50, -2740, 46, 56, 160, 20, PAL.dark, { rx: Math.PI / 2 }); B.cyl('glow', 0, surfTop(-1500, 0) + 50, -2822, 36, 36, 6, 20, glowC(0.6, 1.4, 4), { rx: Math.PI / 2 });
  // --- torre de mando de proa ---
  for (let t = 0; t < 4; t++) { const w = 220 - t * 48, d = 300 - t * 60, y = surfTop(-650, 0) - 6 + t * 54 + 27; B.box('hull', 0, y, -650, w, 54, d, [PAL.navy, PAL.steel, PAL.navy2, PAL.pale][t]); B.box('gold', 0, y + 27, -650, w + 6, 4, d + 6, PAL.gold); }
  const brY = surfTop(-650, 0) + 4 * 54 - 6;
  B.box('dark', 0, brY + 16, -690, 120, 26, 70, PAL.dark); B.box('glow', 0, brY + 18, -723, 108, 12, 2, glowC(0.7, 1.4, 3.2));
  for (const s of [-1, 1]) { B.cyl('dark', s * 70, brY + 40, -610, 5, 8, 70, 8, PAL.steel); B.dome('hull', s * 70, brY + 75, -610, 36, PAL.pale, { rx: -0.5, sy: 0.5 }); }
  B.cyl('hull', 0, brY + 120, -650, 3, 6, 230, 6, PAL.steel); B.sph('glow', 0, brY + 238, -650, 7, glowC(4, 0.3, 0.3));
  // --- ciudadela del tribunal ---
  const cb = surfTop(700, 0);
  B.box('hull', 0, cb + 20, 700, 640, 60, 920, PAL.navy2); B.box('gold', 0, cb + 52, 700, 650, 5, 930, PAL.gold);
  const tiers = [[520, 80, 760], [400, 90, 620], [290, 100, 470], [200, 90, 330]]; let yy = cb + 52;
  tiers.forEach((t, i) => { B.box('hull', 0, yy + t[1] / 2, 700, t[0], t[1], t[2], [PAL.navy, PAL.steel, PAL.navy2, PAL.pale][i]); yy += t[1]; B.box('gold', 0, yy + 2, 700, t[0] + 8, 5, t[2] + 8, PAL.gold); yy += 4; });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { B.box('hull', s * (tiers[i][0] / 2 + 14), cb + 90 + i * 70, 700, 26, 150, tiers[i][2] * 0.9, PAL.steel); }
  // columnas doradas del frente
  for (let i = 0; i < 12; i++) { const x = (i - 5.5) * 38; B.cyl('gold', x, cb + 82, 238, 8, 9, 100, 10, PAL.gold); B.box('gold', x, cb + 136, 238, 20, 6, 20, PAL.gold); }
  for (let i = 0; i < 9; i++) B.box('hull', 0, cb + 56 + i * 3, 205 - i * 8, 460 - i * 14, 3, 10, PAL.steel);
  // gran cúpula
  B.dome('gold', 0, yy, 700, 150, PAL.gold, { w: 40, h: 16 }); B.tor('glow', 0, yy + 4, 700, 152, 3.5, glowC(3, 2.2, 0.8), { rx: Math.PI / 2, s: 64 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; B.box('gold', Math.cos(a) * 75, yy + Math.sqrt(150 * 150 - 75 * 75) * 0.9 - 40, 700 + Math.sin(a) * 75, 8, 150, 8, PAL.gold2, { rz: 0, ry: -a, rx: 0, j: 0.02 }); }
  B.sph('glow', 0, yy + 150, 700, 26, glowC(3.8, 2.8, 1.0));
  // aguja central
  B.cone('gold', 0, yy + 520, 700, 34, 760, 12, PAL.gold, {}); B.cyl('gold', 0, yy + 200, 700, 30, 46, 120, 12, PAL.gold2);
  for (let i = 0; i < 9; i++) B.tor('glow', 0, yy + 190 + i * 70, 700, 38 - i * 3.6, 2.2, glowC(3, 2.4, 1.0), { rx: Math.PI / 2, s: 28 });
  B.sph('glow', 0, yy + 905, 700, 12, glowC(5, 4, 2));
  // espirales góticas
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.4, rr = 245, x = Math.cos(a) * rr, z = 700 + Math.sin(a) * rr * 0.85; B.cyl('hull', x, cb + 300, z, 20, 26, 480, 10, PAL.steel); B.cone('gold', x, cb + 640, z, 24, 260, 10, PAL.gold); B.tor('glow', x, cb + 500, z, 24, 2.4, glowC(2.8, 2.2, 1), { rx: Math.PI / 2, s: 16 }); B.sph('glow', x, cb + 780, z, 5, glowC(4, 1, 1)); }
  for (const s of [-1, 1]) for (const dz of [-260, 260]) { B.cone('hull', s * 330, cb + 300, 700 + dz, 18, 280, 6, PAL.steel); }
  // contrafuertes
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.4, x = Math.cos(a) * 245, z = 700 + Math.sin(a) * 245 * 0.85; const mx = x * 0.62, mz = 700 + (z - 700) * 0.62; B.box('hull', mx, cb + 390, mz, 14, 14, 230, PAL.steel, { ry: Math.atan2(-(x), -(z - 700)) + Math.PI / 2 * 0, rx: 0.5, j: 0.04 }); }
  // enormes ventanales dorados de la ciudadela
  for (let i = 0; i < 5; i++) B.box('glow', 0, cb + 110 + i * 15, 232 - i * 0.2, 340 - i * 40, 5, 2, glowC(2.6, 2.0, 1.0));
  // --- radares y antenas dispersos ---
  for (let i = 0; i < 26; i++) {
    const z = R(-2300, 2200), s = sec(z), x = R(-s[0] * 0.7, s[0] * 0.7); if (inCit(z, x) || inCannon(z, x) || (z > -820 && z < -480 && Math.abs(x) < 130)) continue; const y = surfTop(z, x); if (y == null) continue;
    if (i % 3 === 0) { B.cyl('dark', x, y + 18, z, 3, 5, 36, 6, PAL.steel); B.dome('hull', x, y + 36, z, R(14, 26), PAL.pale, { rx: -0.6, sy: 0.55 }); B.cyl('dark', x, y + 40, z - 6, 1, 1, 14, 5, PAL.dark, { rx: 0.6 }); }
    else { const h = R(40, 120); B.cyl('hull', x, y + h / 2, z, 1.2, 2.2, h, 5, PAL.steel); B.sph('glow', x, y + h + 2, z, 2.2, glowC(3.2, 0.3, 0.3)); }
  }
  // --- pilones de hangares y puentes ---
  for (const s of [-1, 1]) {
    B.box('hull', s * 830, -20, 280, 250, 250, 2000, PAL.navy); for (const q of [-1, 1]) B.box('gold', s * 830 + q * 120, 106, 280, 8, 6, 2006, PAL.gold); B.box('glow', s * 830, 107, 280, 6, 2, 2000, glowC(0.7, 1.5, 3.6)); B.box('hull', s * 830, -150, 280, 230, 40, 1900, PAL.steel);
    for (let i = 0; i < 12; i++) { const z = -600 + i * 160; B.box('dark', s * (830 - 126), -30, z, 4, 90, 90, PAL.dark); B.box('glow', s * (830 - 128), -30, z, 2, 78, 78, glowC(0.7, 1.5, 3.4)); B.box('glow', s * (830 - 128), -92, z, 2, 4, 84, glowC(3, 2.4, 1.2)); }
    for (const z of [-520, 250, 1000]) { B.box('hull', s * 650, -20, z, 330, 90, 60, PAL.steel); B.box('gold', s * 650, 26, z, 330, 4, 64, PAL.gold); }
    B.cyl('dark', s * 830, -20, 1380, 128, 140, 300, 20, PAL.dark, { rx: Math.PI / 2 }); B.cyl('glow', s * 830, -20, 1531, 100, 100, 6, 20, glowC(0.5, 1.3, 3.6), { rx: Math.PI / 2 });
    B.cone('hull', s * 830, -20, -940, 125, 340, 4, PAL.steel, { rx: -Math.PI / 2, ry: 0 });
    for (let i = 0; i < 20; i++) B.sph('glow', s * 958, -120 + (i % 2) * 8, -500 + i * 100, 3, i % 2 ? glowC(3, 0.3, 0.3) : glowC(0.3, 3, 0.5));
  }
  // --- motores principales (3×3) y nacelas ---
  const engines = [];
  for (const ex of [-240, 0, 240]) for (const ey of [-120, 0, 120]) {
    B.cyl('dark', ex, ey, 2730, 78, 92, 150, 20, PAL.dark, { rx: Math.PI / 2 }); B.cyl('gold', ex, ey, 2812, 96, 96, 8, 20, PAL.gold, { rx: Math.PI / 2 }); B.cyl('glow', ex, ey, 2808, 74, 74, 6, 20, glowC(0.6, 1.4, 4.2), { rx: Math.PI / 2 }); engines.push([ex, ey, 2812, 72]);
  }
  engines.push([-830, -20, 1534, 100], [830, -20, 1534, 100]);
  // --- anillo habitacional (gira) ---
  const ring = new CM.Batch(); const RR = 900, NS = 96;
  for (let i = 0; i < NS; i++) {
    const a = i / NS * TAU, x = Math.cos(a) * RR, y = Math.sin(a) * RR, tang = 2 * Math.PI * RR / NS * 1.02;
    ring.box('hull', x, y, 0, 84, tang, 118, i % 8 === 0 ? PAL.gold : (i % 2 ? PAL.navy : PAL.steel), { rz: a, j: 0.08 });
    ring.box('glow', Math.cos(a) * (RR - 43), Math.sin(a) * (RR - 43), 0, 3, tang * 0.7, 72, i % 3 ? glowC(2.8, 2.1, 1.1) : glowC(0.8, 1.6, 3.2), { rz: a });
  }
  for (const zz of [-62, 62]) ring.tor('gold', 0, 0, zz, RR + 40, 6, PAL.gold, { a: 6, s: 96 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; ring.box('hull', Math.cos(a) * 650, Math.sin(a) * 650, 0, 460, 36, 60, PAL.steel, { rz: a }); ring.box('gold', Math.cos(a) * 650, Math.sin(a) * 650, 0, 460, 38, 8, PAL.gold, { rz: a }); }
  const ringMesh = ring.build(MATS, { hull: 60, dark: 40, gold: 60, glow: 30 }); ringMesh.position.z = 2000; root.add(ringMesh); CE.ring = ringMesh;
  // --- bahía de atraque (mentón de la proa) ---
  const bx = CE.BAY.x, by = CE.BAY.y, bz = CE.BAY.z, BW = 300, BH = 140, BL = 800;
  B.box('hull', bx, by + BH / 2 + 24, bz + BL / 2, BW + 80, 48, BL, PAL.navy); B.box('hull', bx, by - BH / 2 - 24, bz + BL / 2, BW + 80, 48, BL, PAL.navy2);
  for (const s of [-1, 1]) B.box('hull', bx + s * (BW / 2 + 24), by, bz + BL / 2, 48, BH + 96, BL, PAL.navy);
  B.box('dark', bx, by, bz + BL - 1, BW, BH, 4, PAL.dark);
  B.box('gold', bx, by + BH / 2 + 50, bz - 0.5, BW + 86, 6, 6, PAL.gold); B.box('gold', bx, by - BH / 2 - 50, bz - 0.5, BW + 86, 6, 6, PAL.gold);
  for (const s of [-1, 1]) { B.box('gold', bx + s * (BW / 2 + 50), by, bz - 0.5, 6, BH + 106, 6, PAL.gold); B.box('glow', bx + s * (BW / 2 + 1), by, bz + 4, 2.5, BH, 3, glowC(0.7, 1.6, 4)); B.box('glow', bx + s * (BW / 2 - 1), by, bz + BL / 2, 2, 5, BL, glowC(0.6, 1.4, 3.6), {}); }
  B.box('glow', bx, by + BH / 2 - 1, bz + BL / 2, BW, 3, BL, glowC(2.4, 2.1, 1.6)); B.box('glow', bx, by - BH / 2 + 1, bz + BL / 2, BW, 3, BL, glowC(0.6, 1.5, 3.6));
  for (let i = 0; i < 16; i++) { const z = bz + 30 + i * 46; B.box('glow', bx - 60, by - BH / 2 + 2, z, 4, 1.4, 14, glowC(3, 2.4, 1)); B.box('glow', bx + 60, by - BH / 2 + 2, z, 4, 1.4, 14, glowC(3, 2.4, 1)); }
  for (let i = 0; i < 10; i++) { B.box('glow', bx, by + BH / 2 - 3, bz + 60 + i * 70, 120, 2, 8, glowC(2.8, 2.6, 2.2)); }
  // letrero luminoso del hangar
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(260, 40), new THREE.MeshBasicMaterial({ map: textTexture('ATRAQUE · CONSEJO', '#ffe08a', 1024, 160, 'bold 96px Orbitron,sans-serif'), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }));
  sign.position.set(bx, by + BH / 2 + 78, bz - 4); sign.rotation.y = Math.PI; root.add(sign);
  // campo de fuerza
  const ffMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vUv; uniform float uT; void main(){ vec2 p=vUv*vec2(30.,13.); float h=abs(sin(p.x*3.14159+uT*.6))*abs(sin(p.y*3.14159-uT*.4)); float sc=.5+.5*sin(vUv.y*70.-uT*4.); float ed=smoothstep(0.,.06,vUv.x)*smoothstep(1.,.94,vUv.x)*smoothstep(0.,.1,vUv.y)*smoothstep(1.,.9,vUv.y); vec3 c=vec3(.2,.55,1.4)*(.28+.3*sc+.5*pow(1.-h,8.)); gl_FragColor=vec4(c*(1.-ed*.5),.3+.2*sc); }' });
  const ff = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), ffMat); ff.position.set(bx, by, bz + 6); root.add(ff); CE.ffMat = ffMat;
  // luces de guía del atraque (corredor luminoso)
  for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const z = bz - 150 - i * 90; B.box('glow', bx + s * (BW / 2 + 30), by, z, 8, 8, 8, i % 2 ? glowC(0.5, 1.2, 3.2) : glowC(3, 2.2, 0.9)); B.box('dark', bx + s * (BW / 2 + 30), by - 18, z, 3, 28, 3, PAL.steel); }
  CE.runway = []; for (let i = 0; i < 4; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(64, [[0, 'rgba(255,240,200,1)'], [0.35, 'rgba(255,200,100,0.5)'], [1, 'rgba(255,160,40,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2.5, 2, 1.2) })); sp.scale.setScalar(70); root.add(sp); CE.runway.push(sp); }
  // luces de posición
  const nav = [[-960, -20, -940], [960, -20, -940], [-960, -20, 1500], [960, -20, 1500], [0, brY + 240, -650], [0, yy + 910, 700]];
  nav.forEach((p, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(64, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, color: i % 2 ? new THREE.Color(0.4, 4, 0.7) : new THREE.Color(4, 0.5, 0.5) })); sp.scale.setScalar(120); sp.position.set(...p); root.add(sp); CE.anim.blink.push({ sp, ph: i * 0.9 }); });
  // emblemas gigantes
  const embMat = new THREE.MeshBasicMaterial({ map: emblemTexture(1024), transparent: true, toneMapped: false, depthWrite: false, color: new THREE.Color(1.6, 1.4, 1.0), side: THREE.DoubleSide });
  const embTop = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), embMat); embTop.rotation.x = -Math.PI / 2; embTop.position.set(0, surfTop(-1150, 0) + 10, -1150); root.add(embTop);
  const nameTop = new THREE.Mesh(new THREE.PlaneGeometry(900, 120), new THREE.MeshBasicMaterial({ map: textTexture('CONSEJO INTERGALÁCTICO', '#ffe08a', 2048, 256, 'bold 150px Orbitron,sans-serif'), transparent: true, toneMapped: false, depthWrite: false, color: new THREE.Color(1.5, 1.4, 1.1), side: THREE.DoubleSide }));
  nameTop.rotation.x = -Math.PI / 2; nameTop.position.set(0, surfTop(-1650, 0) + 9, -1650); root.add(nameTop);
  const embFront = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), embMat); embFront.position.set(0, cb + 365, 700 + 236 - 20); embFront.rotation.y = 0; root.add(embFront);
  // halo giratorio sobre la proa
  const haloG = new THREE.Group(); haloG.position.set(0, surfTop(-1150, 0) + 330, -1150);
  const haloM = new THREE.Mesh(new THREE.TorusGeometry(230, 4, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 1.0), toneMapped: false })); haloM.rotation.x = Math.PI / 2; haloG.add(haloM);
  const haloM2 = new THREE.Mesh(new THREE.TorusGeometry(190, 2, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 1.6, 3.4), toneMapped: false })); haloM2.rotation.x = Math.PI / 2; haloM2.rotation.y = 0.3; haloG.add(haloM2);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; const pil = new THREE.Mesh(new THREE.CylinderGeometry(3, 5, 330, 6), new THREE.MeshStandardMaterial({ color: 0x8a8fa0, metalness: 0.8, roughness: 0.4 })); pil.position.set(Math.cos(a) * 200, -165, Math.sin(a) * 200); haloG.add(pil); }
  root.add(haloG); CE.halo = haloG;
  // construir lotes
  const bm = B.build(MATS, { hull: 60, dark: 60, gold: 60, glow: 40 }); root.add(bm); CE.batch = bm;
  // llamas de motor
  const flameMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(0.3, 0.55, 1.6) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vUv; uniform float uT; uniform vec3 uC; void main(){ float y=vUv.y; float f=pow(1.-y,1.5); float fl=.85+.15*sin(uT*40.+y*18.)+.1*sin(uT*23.+y*7.); vec3 c=mix(vec3(2.4),uC,smoothstep(0.,.45,y))*f*fl; gl_FragColor=vec4(c,f*.9); }' });
  CE.flameMat = flameMat;
  const glowTex = radialTex(128, [[0, 'rgba(210,235,255,1)'], [0.25, 'rgba(80,150,255,0.6)'], [1, 'rgba(20,60,255,0)']]);
  engines.forEach(e => {
    const len = e[3] > 90 ? 1500 : 1000, cg = new THREE.CylinderGeometry(e[3] * 0.1, e[3] * 0.92, len, 16, 1, true); cg.rotateX(Math.PI / 2); const fm = new THREE.Mesh(cg, flameMat); fm.position.set(e[0], e[1], e[2] + len / 2 + 4); root.add(fm);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2.2, 2.4, 3) })); sp.scale.setScalar(e[3] * 5.5); sp.position.set(e[0], e[1], e[2] + 30); root.add(sp); CE.anim.sprites.push(sp);
  });
  // flota de escolta
  CE.fleet = [];
  for (let i = 0; i < 6; i++) { const m = CE.buildFighter(1.0, 'frigate'); S.scene.add(m); CE.fleet.push({ m, R: 5200 + i * 700, a: i * 1.05, w: 0.012 + (i % 3) * 0.004, y: (i - 3) * 260, kind: 'frigate' }); }
  for (let i = 0; i < 16; i++) { const m = CE.buildFighter(1.6, 'fighter'); S.scene.add(m); CE.fleet.push({ m, R: 3800 + (i % 4) * 650, a: i * 0.4, w: 0.04 + (i % 5) * 0.01, y: Math.sin(i * 1.7) * 700, kind: 'fighter' }); }
  S.scene.add(root);
  CE.addHullWalls();
};

// geometría de colisión del casco (campo de contención)
CE.repel = function (dt) {
  const l = CE.tmp || (CE.tmp = new THREE.Vector3()); l.copy(F.pos).sub(CE.POS);
  if (Math.abs(l.z) > 2740 + 400 || l.length() > 7000) return;
  // zona de atraque y flujo hacia ella: excluida
  const s = sec(clamp(l.z, -2700, 2700)), pad = 55;
  const ty = l.y >= 0 ? s[1] + pad : -(s[2] - pad), hwp = s[0] + pad;
  const v = Math.pow(Math.abs(l.x) / hwp, PEXP) + Math.pow(Math.abs(l.y) / ty, PEXP);
  const inside = v < 1 && Math.abs(l.z) < 2700 + 50;
  // también rodea el pilón/anillo con un cilindro grueso aproximado
  const pyl = (Math.abs(Math.abs(l.x) - 830) < 150 && l.z > -1000 && l.z < 1500 && Math.abs(l.y + 20) < 190);
  const rg = (Math.abs(l.z - 2000) < 100 && Math.abs(Math.hypot(l.x, l.y) - 900) < 90);
  if (CE.docking) return;
  if (inside) { const f = 1 / Math.pow(Math.max(v, 0.0005), 1 / PEXP); l.x *= f * 1.01; l.y *= f * 1.01; F.pos.copy(CE.POS).add(l); F.vel.multiplyScalar(0.3); CE.warn('Campo de contención del Consejo: casco inaccesible.'); }
  else if (pyl || rg) { F.vel.multiplyScalar(Math.exp(-dt * 3)); CE.warn('Zona restringida del Consejo.'); if (pyl) { F.pos.x += Math.sign(l.x) * 200 * dt; } else { const o = Math.hypot(l.x, l.y); F.pos.x += l.x / o * 200 * dt; F.pos.y += l.y / o * 200 * dt; } }
};
CE.warn = function (m) { if (CE._w) return; CE._w = 1; UI.toast(m, 2600); setTimeout(() => CE._w = 0, 5000); };
CE.addHullWalls = function () { };

// ---------- animación ----------
CE.updateSpace = function (dt) {
  if (!CE.group) return; const t = (CE.t = (CE.t || 0) + dt);
  CE.group.visible = G.loc === 'space'; if (G.loc !== 'space') { CE.fleet.forEach(f => f.m.visible = false); return; }
  if (CE.ring) CE.ring.rotation.z += dt * 0.02;
  if (CE.halo) CE.halo.rotation.y += dt * 0.35;
  CE.flameMat.uniforms.uT.value = t; CE.ffMat.uniforms.uT.value = t;
  CE.anim.sprites.forEach((s, i) => { const k = 1 + Math.sin(t * 30 + i) * 0.05 + Math.sin(t * 17 + i * 2) * 0.04; s.material.opacity = 0.9 * k; });
  CE.anim.blink.forEach(b => { b.sp.material.opacity = Math.sin(t * 2.2 + b.ph) > 0.2 ? 1 : 0.08; });
  CE.runway.forEach((sp, i) => { const u = ((t * 0.5 + i / 4) % 1); sp.position.set(CE.BAY.x + Math.sin(i * 3 + t * 0.2) * 0, CE.BAY.y, CE.BAY.z - 100 - u * 1900); sp.material.opacity = Math.sin(u * Math.PI); });
  const fd = F.pos.distanceTo(CE.POS);
  CE.fleet.forEach(f => {
    if (f.chase) return;
    f.a += f.w * dt; const x = Math.cos(f.a) * f.R, z = Math.sin(f.a) * f.R; f.m.position.set(CE.POS.x + x, CE.POS.y + f.y, CE.POS.z + z);
    f.m.rotation.y = Math.atan2(Math.sin(f.a), -Math.cos(f.a));
    f.m.visible = fd < 90000 && !f.dead;
  });
};

// ---------- aproximación, prompt y atraque ----------
CE.bayWorld = function () { return CE.POS.clone().add(CE.BAY); };
CE.spaceLogic = function (dt) {
  if (!CE.group || G.loc !== 'space' || G.hyper) return;
  if (CE.docking) { CE.updateDock(dt); return; }
  if (G.busy) return;
  CE.repel(dt);
  const bay = CE.bayWorld(), d = F.pos.distanceTo(bay), dc = F.pos.distanceTo(CE.POS);
  if (dc < 24000 && !CE.seenOnce && !G.busy) { CE.seenOnce = true; Bot.setEmotion('surprised', 3); Bot.say('¡Mira eso! Es la nave del Consejo Intergaláctico: cinco kilómetros de justicia, oro y cañones. Ahí se juzga a todos. Acércate a su bahía de atraque… si no tienes nada que ocultar.', 9500); }
  const dir = _v3.subVectors(bay, F.pos).normalize(), closing = F.vel.dot(dir);
  if (UI.promptOpen && UI.promptPlanet === CE.body) { F.vel.multiplyScalar(Math.exp(-dt * 2.4)); if (d > 4500) UI.hidePrompt(); return; }
  if (!UI.promptOpen && !G.declined.council && d < 3300 && (closing > 10 || d < 1800) && F.state === 'flying') { UI.showPrompt(CE.body); CE.promptText(); }
  if (G.declined.council && dc > 6000) delete G.declined.council;
  else if (G.declined.council && d < 2300) { F.pos.addScaledVector(dir, -(2300 - d) * Math.min(1, dt * 3)); F.vel.addScaledVector(dir, -Math.max(0, closing) * Math.min(1, dt * 5)); }
};
CE.promptText = function () { $('prName').textContent = '¿SOLICITAR ATRAQUE EN LA NAVE DEL CONSEJO?'; $('prSub').textContent = G.law && G.law.wantedLevel() >= 3 ? '⚠ Eres un fugitivo: si atracas, serás arrestado' : CE.body.tipo; };
CE.accept = function () { UI.hidePrompt(); CE.startDock(); };
CE.startDock = function () {
  if (G.busy || G.hyper || CE.docking) return;
  const bay = CE.bayWorld(); const S0 = F.pos.clone(), PA = bay.clone().add(new THREE.Vector3(0, 0, -1500)), PB = bay.clone().add(new THREE.Vector3(0, 0, -60)), PC = bay.clone().add(new THREE.Vector3(0, 0, 520));
  const dirS = F.vel.length() > 20 ? F.vel.clone().normalize() : new THREE.Vector3(-Math.sin(F.yaw), 0, -Math.cos(F.yaw));
  const L1 = S0.distanceTo(PA);
  CE.docking = { t: 0, dur: clamp(8 + L1 / 900, 10, 20), S: S0, A: PA, B: PB, C: PC, c1: S0.clone().addScaledVector(dirS, L1 * 0.35), c2: PA.clone().add(new THREE.Vector3(0, 0, -L1 * 0.35)), toast: 0 };
  Pl.seated = Pl.seated; UI.toast('Atraque automático · el Consejo toma el control de la nave.', 5000); if (G.law) G.law.onApproach();
  A.play('click');
};
const _bz = (a, b, c, d, t, o) => { const u = 1 - t; return o.set(u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x, u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y, u * u * u * a.z + 3 * u * u * t * b.z + 3 * u * t * t * c.z + t * t * t * d.z); };
const _dp = new THREE.Vector3(), _dp2 = new THREE.Vector3();
CE.updateDock = function (dt) {
  const D = CE.docking; D.t += dt; const u = clamp(D.t / D.dur, 0, 1), split = 0.62;
  let p;
  if (u < split) { const k = u / split, e = k * k * (3 - 2 * k) * 0.35 + k * 0.65; _bz(D.S, D.c1, D.c2, D.A, e, _dp); }
  else { const k = (u - split) / (1 - split), e = 1 - (1 - k) * (1 - k); _dp.copy(D.A).lerp(D.B, clamp(e * 1.6, 0, 1)); if (e > 0.625) _dp.copy(D.B).lerp(D.C, (e - 0.625) / 0.375); }
  const prev = F.pos.clone(); F.pos.copy(_dp); const v = _dp2.copy(_dp).sub(prev).multiplyScalar(1 / Math.max(dt, 1e-3));
  if (v.length() > 5) { const yaw = Math.atan2(-v.x, -v.z), pit = Math.asin(clamp(v.y / v.length(), -1, 1)); F.yaw += wrapAngle(yaw - F.yaw) * Math.min(1, dt * 2.5); F.tyaw = F.yaw; F.pitch += (pit - F.pitch) * Math.min(1, dt * 2.5); F.tpitch = F.pitch; F.vel.copy(v); }
  F.roll *= Math.exp(-dt * 2); A.engine(0.35, false);
  if (u > 0.2 && D.toast === 0) { D.toast = 1; Bot.say('Autopilotos sincronizados con el Consejo. Mantén las manos quietas, viajero.', 5000); }
  if (u > 0.9 && D.toast === 1) { D.toast = 2; CE.finishDock(); }
};
CE.finishDock = async function () {
  if (G.busy) return; G.busy = true; await UI.fade(1, 700, 'ATRACANDO EN LA NAVE DEL CONSEJO');
  CE.docking = null; F.vel.set(0, 0, 0); G.busy = false; await G.councilInt.enter();
};
CE.undock = async function () {
  // salida desde el interior: aparece frente a la boca del hangar
  F.pos.copy(CE.bayWorld()).add(new THREE.Vector3(0, 0, -520)); F.yaw = F.tyaw = 0; F.pitch = F.tpitch = 0; F.roll = 0; F.vel.set(0, 0, -150); G.declined.council = true;
};
// al instalarse el motor de naves, patrullas de la flota pueden emparejarse con la ley
window.addEventListener('load', () => { });

