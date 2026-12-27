/* ============================================================
   NINPHADORAH — dims.js
   Las cuatro dimensiones (El Cielo, El Infierno, Tierra de las
   Entidades, G-88), el Liminal Space y las cuatro entidades
   cósmicas supremas (un ojo flotante con tres anillos).
   ============================================================ */
'use strict';

// ---------- terrenos de dimensiones ----------
const fbd = (x, y, o) => Noise.fbm2(x, y, o || 4, 2.0, 0.5);
SHAPES.clouds = (w, x, z) => { const T = w.T; return T.A * (0.7 * fbd(x * T.S, z * T.S, 4) + 0.25 * fbd(x * T.S * 3.2 + 5, z * T.S * 3.2, 3)); };
SHAPES.volcanic = (w, x, z) => {
  const T = w.T; let h = T.A * (0.45 * fbd(x * T.S, z * T.S, 5) + 0.5 * (Noise.ridged2(x * T.S * 1.3, z * T.S * 1.3, 4, 2, 0.5) - 0.5)) - 14; const C0 = 1100, ci = Math.floor(x / C0), cj = Math.floor(z / C0);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = ci + i, b = cj + j; if (hash2(a, b, w.seed) > 0.55) continue;
    const px = (a + 0.2 + hash2(a, b, w.seed + 1) * 0.6) * C0, pz = (b + 0.2 + hash2(a, b, w.seed + 2) * 0.6) * C0, R = 240 + hash2(a, b, w.seed + 3) * 200, H = 90 + hash2(a, b, w.seed + 4) * 80;
    const d = Math.hypot(x - px, z - pz); if (d > R * 1.2) continue; const f = Math.max(0, 1 - d / R); let cone = H * Math.pow(f, 1.25); if (d < R * 0.15) cone -= H * 0.3 * (1 - d / (R * 0.15)); h = Math.max(h, cone - 18);
  }
  return h;
};
SHAPES.seuss = (w, x, z) => { const T = w.T; return T.A * (Math.sin(x * 0.013) * Math.cos(z * 0.011) + 0.6 * Math.sin((x * 0.7 + z * 0.9) * 0.021) + 0.3 * Math.sin(x * 0.05 + z * 0.04)) + 3 * fbd(x * 0.01, z * 0.01, 2); };
SHAPES.glitch = (w, x, z) => {
  const T = w.T, base = T.A * fbd(x * T.S, z * T.S, 4), q = Math.round(base / 7) * 7; let h = lerp(base, q, 0.85); const bx = Math.floor(x / 36), bz = Math.floor(z / 36), r = hash2(bx, bz, w.seed);
  if (r < 0.1) h += (hash2(bx, bz, w.seed + 5) - 0.3) * 14; if (hash2(Math.floor(x / 12), Math.floor(z / 700), w.seed + 8) < 0.04) h += 3; return h;
};
SHAPES.liminal = () => 0;

// ---------- configuraciones ----------
const DIM_CFG = {
  cielo: { terrain: { shape: 'clouds', A: 26, S: 0.0028, water: -1e4 }, grav: 0.6, day: 24, fixedTime: 12, cloud: 1.0, ambMul: 0.85, ground: ['#bcd8f4', '#e4f0ff', '#fff0c8', '#8cb4e4'], sky: ['#2c84e8', '#9ad0ff'], fog: ['#a8d4ff', 0.0006], sun: '#fff6d8', fx: 'cielo',
    flora: [{ t: 'cloudPuff', c: ['#ffffff', '#e6f0ff'], d: 1.5, s: 1.8, glow: 0.12 }, { t: 'lightColumn', c: ['#ffffff', '#fff0b0'], d: 0.45, s: 1.3, glow: 0.3 }, { t: 'floatRuin', c: ['#f4f4ff', '#ffeaa0'], d: 0.3, s: 1.3, glow: 0.2 }, { t: 'starFlower', c: ['#fff2a0', '#ffffff'], d: 0.9, s: 1.3, glow: 1 }],
    arch: { k: 'pavilion', c: ['#ffffff', '#bfe0ff'], glow: '#fff2a0' }, fauna: [{ k: 'wingeye', c: '#6cb8ff', s: 1.5, n: 12, glow: 1 }], villageP: 0.5 },
  infierno: { terrain: { shape: 'volcanic', A: 70, S: 0.003, water: -1e4, lava: -12 }, grav: 1, day: 24, fixedTime: 21, ambMul: 2.4, sunI: 0.5, ground: ['#2e1410', '#54201a', '#8a3a26', '#180a08'], sky: ['#240404', '#b82210'], fog: ['#6a1208', 0.0017], sun: '#ff4a1a', fx: 'infierno', starsky: false, cloud: 0.9, lava: { c: '#ff3a08', c2: '#ffb040' },
    flora: [{ t: 'obelisk', c: ['#16100e', '#ff5a1a'], d: 0.6, s: 1, glow: 0 }, { t: 'thornShrub', c: ['#2a0a08', '#ff6a2a'], d: 1.1, s: 1.4, glow: 0.5 }, { t: 'lichen', c: ['#ff3a1a', '#ffaa2a'], d: 1.4, s: 1, glow: 1 }, { t: 'boulder', c: ['#1a0e0c', '#3a1e18'], d: 1, s: 1.8 }],
    arch: { k: 'bunker', c: ['#3a1410', '#1a0a08'], glow: '#ff5a1a' }, fauna: [{ k: 'ghost', c: '#d8d8e8', s: 1, n: 9, hostile: 1, glow: 1 }], villageP: 0.45 },
  entidades: { terrain: { shape: 'seuss', A: 24, S: 0.003, water: -1e4 }, grav: 0.8, day: 24, fixedTime: 10.5, cloud: 0.5, ambMul: 1.3, wind: 15, ground: ['#ff9ad0', '#8affd8', '#ffe27a', '#b86aff'], sky: ['#ff8ad0', '#ffe8b0'], fog: ['#ffc6e8', 0.0009], sun: '#fff0d0', fx: 'entidades',
    flora: [{ t: 'truffula', c: ['#ff9a4a', '#ff4a9a'], d: 0.9, s: 1.5, glow: 0.05 }, { t: 'candyPlant', c: ['#ff4a6a', '#ffffff'], d: 1.4, s: 1.4, glow: 0.2 }, { t: 'truffula', c: ['#4affd0', '#4a9aff'], d: 0.7, s: 1.3 }, { t: 'starFlower', c: ['#ff4a8a', '#ffe27a'], d: 0.9, s: 1.5, glow: 0.6 }],
    arch: { k: 'wobble', c: ['#ff4a8a', '#4a9aff'], glow: '#ffe27a' }, fauna: [{ k: 'seussBeast', c: '#ff7ac8', s: 1.4, n: 7, glow: 0.2 }], villageP: 0.7 },
  g88: { terrain: { shape: 'glitch', A: 30, S: 0.0036, water: -1e4 }, grav: 1, day: 24, fixedTime: 14, ambMul: 1.0, cloud: 0.2, ground: ['#102018', '#183428', '#2a5a40', '#06100c'], sky: ['#031810', '#0c4a2a'], fog: ['#041c10', 0.0017], sun: '#7affb0', fx: 'g88',
    flora: [{ t: 'trashPile', c: ['#3a4a40', '#6a5a4a'], d: 1.4, s: 1.6, glow: 0.3 }, { t: 'glitchBlock', c: ['#102a1c', '#40ff9a'], d: 0.8, s: 1.2 }, { t: 'cableVine', c: ['#0a0a10', '#40ff9a'], d: 0.8, s: 1.4, glow: 0.8 }, { t: 'signPost', c: ['#1a1a1a', '#0a2a1a'], d: 0.5, s: 1.2, glow: 0.8 }],
    arch: { k: 'trashhouse', c: ['#2a3a30', '#4a4038'], glow: '#40ff9a' }, fauna: [], villageP: 0.8 }
};
G.dims = {
  cfgFor(id) { return DIM_CFG[id]; },
  setup(w) {
    const id = w.def.id;
    if (id === 'cielo') w.hooks = { color(w, x, z, h, s, c) { const k = 0.5 + 0.5 * fbd(x * 0.012, z * 0.012, 2); c.lerp(new THREE.Color(0.55, 0.78, 1.0), 0.28 * (1 - k)); c.lerp(new THREE.Color(1, 0.9, 0.55), 0.18 * k); } };
    else if (id === 'infierno') w.hooks = { color(w, x, z, h, s, c) { const v = Noise.ridged2(x * 0.02, z * 0.02, 3, 2, 0.5); if (v > 0.86) { const k = (v - 0.86) * 9; c.r += k * 1.5; c.g += k * 0.25; } if (h < -9) c.multiplyScalar(0.4); } };
    else if (id === 'entidades') { const pal = ['#ff9ad0', '#8affd8', '#ffe27a', '#b86aff', '#ff7a5a'].map(C); w.hooks = { color(w, x, z, h, s, c) { const idx = ((Math.floor((x * 0.012 + Math.sin(z * 0.006) * 4)) % 5) + 5) % 5; const stripe = Math.sin((x + z) * 0.09) > 0 ? 1 : 0.72; c.copy(pal[idx]).multiplyScalar(stripe); } }; }
    else if (id === 'g88') w.hooks = { color(w, x, z, h, s, c) { const bx = Math.floor(x / 20), bz = Math.floor(z / 20), r = hash2(bx, bz, 7); if (r < 0.07) c.set(['#ff2ad2', '#2affea', '#7aff2a', '#ffee2a'][(r * 100 | 0) % 4]).convertSRGBToLinear().multiplyScalar(0.7); else c.multiplyScalar(0.75 + 0.5 * hash2(bx, bz, 9)); if (((z * 0.12) % 1 + 1) % 1 < 0.05) c.multiplyScalar(1.6); } };
    if (w.kind === 'liminal') w.exposure = 1.0;
  }
};

// ---------- carteles G-88 ----------
function signTexture(seed) {
  return canvasTex(256, 128, (g, w, h) => {
    const r = mulberry32(seed); g.fillStyle = '#020a06'; g.fillRect(0, 0, w, h); g.strokeStyle = '#40ff9a'; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10);
    g.font = 'bold 74px "Courier New",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,40,200,.8)'; g.fillText('G-88', w / 2 + (r() * 10 - 5), h / 2 + 2); g.fillStyle = 'rgba(40,255,240,.8)'; g.fillText('G-88', w / 2 - (r() * 10 - 5), h / 2 - 2); g.fillStyle = '#7affb0'; g.fillText('G-88', w / 2, h / 2);
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(2,10,6,${0.5 + r() * 0.5})`; g.fillRect(0, r() * h, w, 2 + r() * 6); }
    for (let i = 0; i < 70; i++) { g.fillStyle = ['#40ff9a', '#ff2ad2', '#2affea'][i % 3]; g.fillRect(r() * w, r() * h, 3 + r() * 14, 2); }
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}
// ---------- FX de dimensiones ----------
FX.g88 = w => {
  const tex = [signTexture(1), signTexture(2), signTexture(3)]; const signs = [];
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: tex[i % 3], toneMapped: false, side: THREE.DoubleSide, fog: false })); m.material.color.setScalar(1.8); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 12, 6), new THREE.MeshStandardMaterial({ color: 0x111111 })); post.position.y = -4.5; m.add(post); w.scene.add(m); signs.push({ m, x: 0, z: 0, init: false }); }
  let t = 0, spike = 0, nt = 3;
  return { update(dt) { t += dt; nt -= dt; const p = pp(w); signs.forEach(s => { const d = Math.hypot(s.x - p.x, s.z - p.z); if (!s.init || d > 180) { const a = Math.random() * TAU, r = 40 + Math.random() * 120; s.x = p.x + Math.cos(a) * r; s.z = p.z + Math.sin(a) * r; s.init = true; } const gh = w.heightAt(s.x, s.z); s.m.position.set(s.x, gh + 8.5, s.z); s.m.rotation.y = Math.atan2(p.x - s.x, p.z - s.z); s.m.visible = Math.sin(t * 17 + s.x) > -0.85; });
    if (nt < 0) { nt = 2 + Math.random() * 5; spike = 0.6 + Math.random() * 0.8; A.play('glitch'); }
    spike = Math.max(0, spike - dt * 1.5); w.skyU.uHor.value.offsetHSL(Math.sin(t * 40) * 0.003, 0, 0); w.glowMat.color.setScalar(1 + Math.sin(t * 31) * 0.15);
    w._gl = 0.06 + spike * 0.5; if (Math.random() < 0.01) { w.skyU.uZen.value.setRGB(Math.random() * 0.3, Math.random() * 0.8, Math.random() * 0.4); } },
    post(u) { u.glitch.value = w._gl || 0.06; u.scan.value = 1.0; u.aberr.value += (w._gl || 0) * 0.003; } };
};
FX.infierno = w => { let nt = 5, t = 0; return { update(dt) { t += dt; nt -= dt; if (nt < 0) { nt = 8 + Math.random() * 14; A.play('boom'); G.fx.flash(1, 0.4, 0.1, 0.18); } w.glowMat.color.setScalar(1 + Math.sin(t * 3) * 0.12 + Math.sin(t * 7.3) * 0.06); once('hell', () => { G.ui.toast('EL INFIERNO. Los fantasmas te acechan: dispárales (P) o huye.', 6000); G.bot.setEmotion('sad', 6); G.bot.say('Mis… mis sensores no entienden este lugar. Quiero volver.', 6000); }); } }; };
FX.entidades = w => { let t = 0; return { update(dt) { t += dt; w.uWind.value = 1.4; once('seuss', () => G.ui.toast('LA TIERRA DE LAS ENTIDADES: todo rima, todo se tuerce, todo tiene rayas.', 6000)); } }; };

// ---------- LIMINAL SPACE ----------
G.makeLiminal = function () {
  const def = { id: 'liminal', name: 'LIMINAL SPACE', tipo: 'Un lugar completamente blanco', cfg: { terrain: { shape: 'liminal', A: 1, S: 0.01, water: -1e4 }, ground: ['#ffffff', '#fcfcff', '#f6f6fb', '#e6e6ee'], sky: ['#ffffff', '#ffffff'], fog: ['#ffffff', 0.00022], sun: '#ffffff', fixedTime: 12, noVillage: true, flora: [], fauna: [], cloud: 0, ambMul: 1.5, sunI: 0.3, fx: 'liminal', particles: '', exposure: 1.0 } };
  const w = new G.World(def, 'liminal'); w.groundLevel = 0; w.viewR = 3; w.entities = []; w.fxExp = 1.35;
  buildLiminalEntities(w); return w;
};
function eyeTexture(color) {
  return canvasTex(256, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H); const c = new THREE.Color(color).getStyle(); const gr = g.createRadialGradient(128, 128, 10, 128, 128, 120); gr.addColorStop(0, '#000'); gr.addColorStop(0.28, '#000'); gr.addColorStop(0.3, color); gr.addColorStop(0.75, '#ffffff'); gr.addColorStop(0.8, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 122, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; g.beginPath(); g.moveTo(128 + Math.cos(a) * 40, 128 + Math.sin(a) * 40); g.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); g.stroke(); }
    g.fillStyle = '#000'; g.beginPath(); g.arc(128, 128, 36, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(112, 112, 9, 0, TAU); g.fill();
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}
function nameSprite(text, color) {
  const t = canvasTex(512, 128, (g, W, H) => { g.clearRect(0, 0, W, H); g.font = 'bold 56px Orbitron, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = color; g.shadowBlur = 24; g.fillStyle = color; g.fillText(text, W / 2, H / 2); }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(8, 2, 1); return s;
}
function buildEntity(E) {
  const g = new THREE.Group(), col = new THREE.Color(E.color), cl = C(E.color);
  const eye = new THREE.Group(); g.add(eye);
  const R = 1.7; const scl = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), new THREE.MeshStandardMaterial({ color: 0xe8ecf4, roughness: 0.25, metalness: 0.0, emissive: 0x808890, emissiveIntensity: 0.25 })); eye.add(scl);
  const iris = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 48, 24, Math.PI / 2 - 0.6, 1.2, Math.PI / 2 - 0.6, 1.2), new THREE.MeshBasicMaterial({ map: eyeTexture(E.color), transparent: true, toneMapped: false })); iris.material.color.setScalar(1.0); eye.add(iris);
  const veins = new THREE.Mesh(new THREE.SphereGeometry(R * 1.003, 24, 16), new THREE.MeshBasicMaterial({ color: cl, transparent: true, opacity: 0.12 })); eye.add(veins);
  const rings = []; [2.7, 3.35, 4.0].forEach((r, i) => { const grp = new THREE.Group(); const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07 + i * 0.015, 12, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(cl.r * 1.0, cl.g * 1.0, cl.b * 1.0), toneMapped: false })); grp.add(m); const m2 = new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 6, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.12, 0.2), toneMapped: false })); m2.scale.setScalar(1.0); grp.add(m2);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: new THREE.Color(cl.r * 3, cl.g * 3, cl.b * 3), toneMapped: false })); b.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); b.rotation.z = a; grp.add(b); }
    grp.rotation.set(i * 1.05, i * 0.7, i * 0.4); g.add(grp); rings.push(grp); });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(128, [[0, E.color + '30'], [0.4, E.color + '18'], [1, E.color + '00']]), blending: THREE.NormalBlending, depthWrite: false, transparent: true, fog: false })); glow.scale.setScalar(16); g.add(glow);
  const light = new THREE.PointLight(col.getHex(), 1.5, 60, 2); g.add(light);
  const label = nameSprite(E.name, E.color); label.position.set(0, 6.0, 0); label.scale.set(9, 2.2, 1); g.add(label);
  // párpados esféricos (parpadeo + carácter de cada entidad), cejas de energía y fragmentos orbitando
  const lidMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(cl.r * 0.3 + 0.1, cl.g * 0.3 + 0.1, cl.b * 0.3 + 0.1), roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide, emissive: col.clone().multiplyScalar(0.08) });
  const lidU = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 36, 16, 0, TAU, 0, Math.PI / 2), lidMat), lidL = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 36, 16, 0, TAU, Math.PI / 2, Math.PI / 2), lidMat);
  eye.add(lidU); eye.add(lidL);
  const browMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(cl.r * 2.2, cl.g * 2.2, cl.b * 2.2), toneMapped: false });
  const brows = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.TorusGeometry(R * 1.15, 0.06, 6, 24, 0.9), browMat); b.position.set(s * R * 0.62, R * 1.18, R * 0.7); b.rotation.set(0, 0, Math.PI / 2 - 0.45 + (s > 0 ? 0 : 0.9)); eye.add(b); return b; });
  const tone = { 'solemne': [0.55, 0.15, 0.0], 'melancólico': [0.45, 0.25, 0.22], 'juguetón': [0.95, 0.4, -0.16], 'severo': [0.4, 0.1, -0.24] }[E.tone] || [0.7, 0.2, 0];
  const shards = new THREE.Group(); const sMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(cl.r * 2.2, cl.g * 2.2, cl.b * 2.2), toneMapped: false }), shardList = [];
  for (let k = 0; k < 16; k++) { const sm = new THREE.Mesh(k % 3 === 0 ? new THREE.TetrahedronGeometry(0.2) : new THREE.OctahedronGeometry(0.12 + (k % 4) * 0.04), sMat); const a = k * 2.399, rr = 2.2 + (k % 5) * 0.55, yy = Math.sin(k * 1.7) * 1.6; sm.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr); sm.userData = { y0: yy, sp: 0.6 + (k % 4) * 0.35, ph: k }; shards.add(sm); shardList.push(sm); }
  g.add(shards);
  g.scale.setScalar(1.25);
  const bl = { t: 2 + Math.random() * 3, c: 0 };
  const upd = (t, dt, boost) => {
    bl.t -= dt; if (bl.t <= 0) { bl.c = 0.22; bl.t = 3 + Math.random() * 3.5; }
    let cl2 = 0; if (bl.c > 0) { bl.c -= dt; cl2 = Math.sin((1 - Math.max(0, bl.c) / 0.22) * Math.PI); }
    const open = tone[0] + Math.sin(t * 0.7 + E.ringSpeed[0]) * 0.06 + (boost > 1.05 ? 0.35 : 0);
    lidU.rotation.x = -open * 1.3 + cl2 * (open * 1.3); lidL.rotation.x = tone[1] * 1.3 - cl2 * tone[1] * 1.3;
    brows.forEach((b, i) => { b.position.y = R * 1.18 + Math.sin(t * 0.9 + i) * 0.05 + (boost > 1.05 ? 0.25 : 0) - tone[2] * 0.4; b.rotation.z = Math.PI / 2 - 0.45 + (i ? 0.9 : 0) + (i ? 1 : -1) * tone[2]; });
    shards.rotation.y += dt * 0.25 * boost; shards.rotation.x = Math.sin(t * 0.2) * 0.2;
    shardList.forEach(s => { s.rotation.x += dt * s.userData.sp; s.rotation.y += dt * s.userData.sp * 0.7; s.position.y = s.userData.y0 + Math.sin(t * s.userData.sp + s.userData.ph) * 0.35; });
    iris.material.color.setScalar(1.0 + Math.sin(t * 1.3 + E.ringSpeed[1]) * 0.12 + (boost > 1.05 ? 0.4 : 0));
  };
  return { def: E, group: g, eye, rings, glow, light, base: 0, upd, lids: [lidU, lidL] };
}
function buildLiminalEntities(w) {
  ENTITIES.forEach((E, i) => { const a = Math.PI / 4 + i * Math.PI / 2, r = 40; const e = buildEntity(E); e.group.scale.setScalar(2.1); e.group.position.set(Math.cos(a) * r, 11, Math.sin(a) * r); e.base = 11; e.ph = i * 1.7; w.scene.add(e.group); w.entities.push(e); });
  w.dims = {
    portals: [], onPermission(E, n) { const e = w.entities.find(x => x.def === E); if (e) { e.boost = 1; G.fx.flash(...new THREE.Color(E.color).toArray(), 0.35); } if (n === 4) this.openPortals(); },
    openPortals() {
      if (this.portals.length) return;
      DIMENSIONS.forEach((d, i) => this.addPortal(d, i));
      A.play('portal'); G.fx.flash(1, 1, 1, 0.6);
    },
    addPortal(d, i) {
      if (this.portals.some(p => p.d === d)) return; {
        // las dimensiones creadas por Ephtor (a partir de la 5.ª) forman un anillo exterior
        const a = i < 4 ? i * Math.PI / 2 : Math.PI / 4 + (i - 4) * 0.62, r = i < 4 ? 30 : 62, g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.rotation.y = -a + Math.PI / 2;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.28, 16, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(...C(d.color).toArray().map(v => v * 2.8)), toneMapped: false })); ring.position.y = 5; g.add(ring);
        const disc = new THREE.Mesh(new THREE.CircleGeometry(4.0, 48), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: C(d.color) } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: G.GLSL_NOISE + 'varying vec2 vU; uniform float uT; uniform vec3 uC; void main(){ float r=length(vU)*2.; float a=atan(vU.y,vU.x); float s=snoise(vec3(cos(a+uT*.6+r*3.)*r*2.,sin(a+uT*.6+r*3.)*r*2.,uT*.3))*.5+.5; vec3 c=mix(uC*.4,uC*2.5,s)*(1.+(1.-r)*1.5); gl_FragColor=vec4(c,(1.-smoothstep(.85,1.,r))*.92); }' })); disc.position.y = 5; g.add(disc);
        const lab = nameSprite(d.name, d.color); lab.position.set(0, 11, 0); lab.scale.set(12, 3, 1); g.add(lab); const li = new THREE.PointLight(new THREE.Color(d.color).getHex(), 2.5, 40, 2); li.position.y = 5; g.add(li);
        w.scene.add(g); this.portals.push({ g, disc, d });
        w.interacts.push({ pos: new THREE.Vector3(g.position.x, 3, g.position.z), r: 7, label: () => 'Cruzar a ' + d.name, act: () => { A.play('portal'); G.travelToDimension(d.id); } });
      }
    }
  };
  if (ENTITIES.every(e => G.perm[e.id])) w.dims.openPortals();
  if (G.cosmic && G.cosmic.addLiminalEphtor) G.cosmic.addLiminalEphtor(w);
}
FX.liminal = w => {
  let t = 0; w.skyU.uSunDir.value.set(0, 1, 0);
  return { update(dt) { t += dt; const P = pp(w); w.entities.forEach(e => { e.group.position.y = e.base + Math.sin(t * 0.7 + e.ph) * 0.8; const sp = (e.boost || 1); e.boost = Math.max(1, (e.boost || 1) - dt * 0.2); e.rings.forEach((r, i) => { const s = e.def.ringSpeed[i]; r.rotation.x += s * dt * 0.8 * sp; r.rotation.y += s * dt * 0.55 * sp; r.rotation.z += s * dt * 0.35 * sp; });
      const dx = P.x - e.group.position.x, dy = P.y + 1.6 - e.group.position.y, dz = P.z - e.group.position.z; e.eye.rotation.y += (Math.atan2(dx, dz) - e.eye.rotation.y) * Math.min(1, dt * 2); e.eye.rotation.x += (-Math.atan2(dy, Math.hypot(dx, dz)) - e.eye.rotation.x) * Math.min(1, dt * 2); e.light.intensity = 1.5 + Math.sin(t * 2 + e.ph) * 0.4; e.upd && e.upd(t, dt, sp); });
    if (w.dims) w.dims.portals.forEach(p => { p.disc.material.uniforms.uT.value = t; p.g.children[0].rotation.z += dt * 0.5; }); w.skyU.uSunDir.value.set(0, 1, 0); w.sun.intensity = 0.3; } };
};




