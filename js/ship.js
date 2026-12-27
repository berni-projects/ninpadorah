/* ============================================================
   NINPHADORAH — ship.js
   La nave: interior caminable (Cabina, Sala de estar, Habitación,
   Esclusa), colisiones, puertas, mobiliario, pantallas y casco.
   Sistema de coordenadas local de la nave: x derecha, y arriba,
   z hacia atrás (el frente es -z).
   ============================================================ */
'use strict';

const Ship = G.shipInt = {
  scene: null, cam: null, group: null, ext: null,
  colliders: [], doors: [], interact: [], screens: {},
  rooms: {
    living:  { x0: -4, x1: 4,  z0: -4,   z1: 4,  name: 'SALA DE ESTAR' },
    cockpit: { x0: -3, x1: 3,  z0: -9.5, z1: -4, name: 'CABINA' },
    bedroom: { x0: 4,  x1: 9,  z0: -3,   z1: 3,  name: 'HABITACIÓN' },
    airlock: { x0: -9, x1: -4, z0: -3,   z1: 3,  name: 'ESCLUSA' }
  },
  seat: new THREE.Vector3(0, 0, -6.6),
  suitStandVisible: true, tvChannel: 0
};
const WALL_T = 0.22, ROOM_H = { living: 3.2, cockpit: 3.5, bedroom: 3.0, airlock: 3.0 };

// ---------- materiales ----------
const M = Ship.M = {};
function initMaterials() {
  const bump = noiseTex(256, 18, 3, 4);
  const pan1 = panelTex('#7d8794', '#4d5663', 512), pan2 = panelTex('#3b4350', '#262c36', 512), pan3 = panelTex('#a99f94', '#7a7168', 512);
  const floorT = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#2b3038'; g.fillRect(0, 0, w, h); const r = mulberry32(5);
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.04})`; g.fillRect(r() * w, r() * h, r() * 4, r() * 2); }
    g.strokeStyle = '#1b1f26'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
    g.strokeStyle = 'rgba(255,200,80,0.55)'; g.lineWidth = 2; g.setLineDash([14, 10]); g.strokeRect(10, 10, w - 20, h - 20);
  });
  const woodT = canvasTex(512, 512, (g, w, h) => {
    const r = mulberry32(11); for (let i = 0; i < 8; i++) { const c = 95 + r() * 30; g.fillStyle = `rgb(${c},${c * 0.68},${c * 0.45})`; g.fillRect(0, i * h / 8, w, h / 8); }
    for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(40,20,5,${r() * 0.15})`; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 6); g.stroke(); }
    g.strokeStyle = 'rgba(25,12,4,0.7)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * h / 8); g.lineTo(w, i * h / 8); g.stroke(); }
  });
  const fabricT = noiseTex(128, 90, 8, 2);
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6, metalness: 0.1 }, o));
  M.wall = std({ map: pan1, roughness: 0.55, metalness: 0.35 });
  M.wallWarm = std({ map: pan3, roughness: 0.7, metalness: 0.1 });
  M.wallDark = std({ map: pan2, roughness: 0.45, metalness: 0.5 });
  M.floor = std({ map: floorT, roughness: 0.35, metalness: 0.6 });
  M.wood = std({ map: woodT, roughness: 0.55, metalness: 0.0 });
  M.ceil = std({ map: pan1, roughness: 0.7, metalness: 0.2, color: 0xcfd6e2 });
  M.fabricTeal = std({ color: 0x2a8b8f, roughness: 0.9, metalness: 0 });
  M.fabricRed = std({ color: 0xa8403a, roughness: 0.9, metalness: 0 });
  M.fabricPurple = std({ color: 0x6b4a9a, roughness: 0.9, metalness: 0 });
  M.fabricCream = std({ color: 0xe8dcc4, roughness: 0.95, metalness: 0 });
  M.metal = std({ color: 0xb8c0cc, roughness: 0.25, metalness: 0.9 });
  M.metalDark = std({ color: 0x2a2f38, roughness: 0.35, metalness: 0.8 });
  M.black = std({ color: 0x111317, roughness: 0.4, metalness: 0.3 });
  M.white = std({ color: 0xf2f2f2, roughness: 0.3, metalness: 0.1 });
  M.marble = std({ color: 0xe6e8ee, roughness: 0.15, metalness: 0.15 });
  M.plant = std({ color: 0x3a8a3a, roughness: 0.8 });
  M.pot = std({ color: 0xb8643a, roughness: 0.8 });
  M.glass = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.18 });
  M.emitWhite = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 1.5 });
  M.emitWarm = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffc88a, emissiveIntensity: 1.4 });
  M.emitBlue = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x5ac8ff, emissiveIntensity: 1.7 });
  M.emitRed = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff3a3a, emissiveIntensity: 1.7 });
  M.emitGreen = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x4aff8a, emissiveIntensity: 1.7 });
  M.emitPurple = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xb86aff, emissiveIntensity: 1.5 });
  M.rug = std({ map: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3a2a4a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) { g.strokeStyle = ['#e8b84a', '#2a8b8f', '#b8403a'][i % 3]; g.lineWidth = 6; g.strokeRect(14 + i * 14, 14 + i * 14, w - 28 - i * 28, h - 28 - i * 28); }
  }), roughness: 1 });
}

// ---------- helpers de construcción ----------
function uvScaleBox(geo, w, h, d, tile) {
  const uv = geo.attributes.uv, t = tile || 1.6;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
}
function bx(w, h, d, mat, x, y, z, o) {
  o = o || {}; const g = new THREE.BoxGeometry(w, h, d); if (!o.noUV) uvScaleBox(g, w, h, d, o.tile);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false;
  if (o.parent !== false) (o.parent || Ship.group).add(m); return m;
}
function cyl(rt, rb, h, mat, x, y, z, seg, o) {
  o = o || {}; const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), mat); m.position.set(x, y, z);
  m.castShadow = o.cast !== false; m.receiveShadow = true; (o.parent || Ship.group).add(m); return m;
}
function sph(r, mat, x, y, z, sx, sy, sz, o) {
  o = o || {}; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat); m.position.set(x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1);
  m.castShadow = true; m.receiveShadow = true; (o.parent || Ship.group).add(m); return m;
}
function addCollider(x0, x1, z0, z1, tag) { const c = { x0, x1, z0, z1, on: true, tag }; Ship.colliders.push(c); return c; }
function colBox(cx, cz, w, d) { return addCollider(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2); }

// Pared con aberturas. axis 'x': corre en x, z=fixed. axis 'z': corre en z, x=fixed.
function wall(axis, fixed, from, to, h, openings, mat, opt) {
  opt = opt || {};
  openings = (openings || []).slice().sort((a, b) => a.c - b.c);
  const segs = []; let cur = from;
  const put = (a, b, y0, y1, solidFloor) => {
    if (b - a < 0.01 || y1 - y0 < 0.01) return;
    const len = b - a, hh = y1 - y0, mid = (a + b) / 2, my = (y0 + y1) / 2;
    if (axis === 'x') bx(len, hh, WALL_T, mat, mid, my, fixed); else bx(WALL_T, hh, len, mat, fixed, my, mid);
    if (solidFloor) { if (axis === 'x') addCollider(a, b, fixed - WALL_T / 2, fixed + WALL_T / 2); else addCollider(fixed - WALL_T / 2, fixed + WALL_T / 2, a, b); }
    // estilo: costillas verticales y línea luminosa en los tramos lisos de pared (a ambos lados)
    if (y0 === 0 && Math.abs(y1 - h) < 1e-6 && len > 0.9) {
      const T = WALL_T + 0.08, glow = (mat === M.wallDark) ? M.emitBlue : M.emitWarm;
      if (axis === 'x') bx(len - 0.1, 0.03, T, glow, mid, 1.5, fixed, { noUV: true, cast: false }); else bx(T, 0.03, len - 0.1, glow, fixed, 1.5, mid, { noUV: true, cast: false });
      const n = Math.max(1, Math.round(len / 1.3));
      for (let i = 0; i <= n; i++) {
        const p = a + 0.06 + (len - 0.12) * i / n;
        if (axis === 'x') bx(0.1, hh, T + 0.04, M.metalDark, p, my, fixed, { noUV: true }); else bx(T + 0.04, hh, 0.1, M.metalDark, fixed, my, p, { noUV: true });
      }
    }
  };
  openings.forEach(o => {
    const a = o.c - o.w / 2, b = o.c + o.w / 2;
    put(cur, a, 0, h, true);
    put(a, b, o.y1, h, false);            // dintel
    if (o.y0 > 0) put(a, b, 0, o.y0, true); // alféizar
    if (o.door) {
      const col = axis === 'x' ? addCollider(a, b, fixed - 0.12, fixed + 0.12) : addCollider(fixed - 0.12, fixed + 0.12, a, b);
      const d = { axis, fixed, c: o.c, w: o.w, h: o.y1, open: 0, target: 0, col, name: o.name, panels: [], timer: 0, hatch: !!o.hatch };
      for (let s = -1; s <= 1; s += 2) {
        const pw = o.w / 2 + 0.02;
        const p = axis === 'x' ? bx(pw, o.y1, 0.12, M.wallDark, o.c + s * pw / 2, o.y1 / 2, fixed) : bx(0.12, o.y1, pw, M.wallDark, fixed, o.y1 / 2, o.c + s * pw / 2);
        // franja luminosa en el panel
        const stripe = axis === 'x' ? bx(pw * 0.9, 0.06, 0.14, M.emitBlue, 0, 1.0, 0, { parent: p, cast: false, noUV: true }) : bx(0.14, 0.06, pw * 0.9, M.emitBlue, 0, 1.0, 0, { parent: p, cast: false, noUV: true });
        p.userData.s = s; p.userData.base = p.position.clone(); d.panels.push(p);
      }
      // marco
      if (axis === 'x') { bx(0.12, o.y1, 0.34, M.metalDark, a - 0.06, o.y1 / 2, fixed); bx(0.12, o.y1, 0.34, M.metalDark, b + 0.06, o.y1 / 2, fixed); bx(o.w + 0.24, 0.12, 0.34, M.metalDark, o.c, o.y1 + 0.05, fixed); }
      else { bx(0.34, o.y1, 0.12, M.metalDark, fixed, o.y1 / 2, a - 0.06); bx(0.34, o.y1, 0.12, M.metalDark, fixed, o.y1 / 2, b + 0.06); bx(0.34, 0.12, o.w + 0.24, M.metalDark, fixed, o.y1 + 0.05, o.c); }
      Ship.doors.push(d);
    } else {
      // marco de ventana
      const fm = M.metalDark, wy = (o.y0 + o.y1) / 2, wh = o.y1 - o.y0;
      if (axis === 'x') { bx(o.w + 0.2, 0.1, 0.3, fm, o.c, o.y0, fixed); bx(o.w + 0.2, 0.1, 0.3, fm, o.c, o.y1, fixed); bx(0.1, wh, 0.3, fm, a, wy, fixed); bx(0.1, wh, 0.3, fm, b, wy, fixed); }
      else { bx(0.3, 0.1, o.w + 0.2, fm, fixed, o.y0, o.c); bx(0.3, 0.1, o.w + 0.2, fm, fixed, o.y1, o.c); bx(0.3, wh, 0.1, fm, fixed, wy, a); bx(0.3, wh, 0.1, fm, fixed, wy, b); }
    }
    cur = b;
  });
  put(cur, to, 0, h, true);
}
// zócalo y franja decorativa
function trim(axis, fixed, from, to, side, y, hh, mat) {
  const len = to - from, mid = (from + to) / 2;
  if (axis === 'x') bx(len, hh, 0.04, mat, mid, y, fixed + side * (WALL_T / 2 + 0.02), { cast: false, noUV: true });
  else bx(0.04, hh, len, mat, fixed + side * (WALL_T / 2 + 0.02), y, mid, { cast: false, noUV: true });
}
function room(name, x0, x1, z0, z1, h, floorMat, ceilMat) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  bx(w + WALL_T, 0.2, d + WALL_T, floorMat, cx, -0.1, cz, { tile: 2.5 });
  bx(w + WALL_T, 0.2, d + WALL_T, ceilMat || M.ceil, cx, h + 0.1, cz, { tile: 2.5 });
}
function lightStrip(x, y, z, w, d, mat) { bx(w, 0.05, d, mat || M.emitWhite, x, y, z, { cast: false, noUV: true }); }
function pointLight(x, y, z, color, intensity, dist) {
  const l = new THREE.PointLight(color, intensity * 0.42, dist, 2); l.position.set(x, y, z); Ship.group.add(l); return l;
}
// carteles / pósters
function poster(w, h, x, y, z, ry, drawFn) {
  const t = canvasTex(256, Math.round(256 * h / w), drawFn); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
  m.position.set(x, y, z); m.rotation.y = ry; Ship.group.add(m);
  const fr = bx(w + 0.08, h + 0.08, 0.03, M.metalDark, 0, 0, -0.025, { parent: m, noUV: true });
  return m;
}
function label3D(text, x, y, z, ry, w, h, color) {
  const t = canvasTex(512, 128, (g, cw, ch) => { g.clearRect(0, 0, cw, ch); g.fillStyle = 'rgba(8,14,22,0.9)'; g.fillRect(0, 0, cw, ch); g.strokeStyle = color || '#5ac8ff'; g.lineWidth = 4; g.strokeRect(4, 4, cw - 8, ch - 8); g.fillStyle = color || '#5ac8ff'; g.font = 'bold 54px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cw / 2, ch / 2); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w || 1.4, h || 0.35), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.material.color.setScalar(1.4);
  m.position.set(x, y, z); m.rotation.y = ry; Ship.group.add(m); return m;
}

// ---------- pantallas dinámicas ----------
function makeScreen(id, w, h, pw, ph, x, y, z, rx, ry, drawFn, emissive) {
  const c = document.createElement('canvas'); c.width = pw; c.height = ph; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const mat = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); mat.color.setScalar(emissive || 1.3);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0);
  Ship.group.add(m);
  const s = { id, mesh: m, c, g, t, draw: drawFn, pw, ph, acc: 0, rate: 0.1 }; Ship.screens[id] = s; return s;
}
const TV_CH = ['DOCUMENTAL ESTELAR', 'CARTA DE AJUSTE', 'NOTICIAS GALÁCTICAS', 'SYNTHWAVE 88', 'APAGADA'];
function drawTV(g, w, h, t, S) {
  const ch = Ship.tvChannel;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  if (ch === 0) {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#04061a'); gr.addColorStop(1, '#1a0a30'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = mulberry32(9); for (let i = 0; i < 160; i++) { const x = (r() * w + t * 6 * (0.3 + r())) % w, y = r() * h; g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(x, y, 1 + r() * 1.5, 1 + r() * 1.5); }
    const pg = g.createRadialGradient(w * 0.62, h * 0.55, 5, w * 0.62, h * 0.55, h * 0.4); pg.addColorStop(0, '#ffd9a0'); pg.addColorStop(0.55, '#d0642a'); pg.addColorStop(1, '#2a0a10'); g.fillStyle = pg; g.beginPath(); g.arc(w * 0.62, h * 0.55, h * 0.34, 0, TAU); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, h - 40, w, 40); g.fillStyle = '#fff'; g.font = '20px sans-serif'; g.fillText('«Los mundos nacen, brillan y se apagan…»', 16, h - 14);
  } else if (ch === 1) {
    const cs = ['#fff', '#ee0', '#0ee', '#0e0', '#e0e', '#e00', '#00e']; cs.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 7, 0, w / 7 + 1, h * 0.7); });
    g.fillStyle = '#111'; g.fillRect(0, h * 0.7, w, h * 0.3); g.fillStyle = '#ddd'; g.font = 'bold 28px monospace'; g.fillText('SIN SEÑAL — ' + String(Math.floor(t * 10) % 100).padStart(2, '0'), 20, h * 0.86);
  } else if (ch === 2) {
    g.fillStyle = '#0b1a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff3a3a'; g.fillRect(0, 0, w, 44); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.fillText('ÚLTIMA HORA  ·  RED GALÁCTICA', 14, 30);
    g.font = 'bold 34px sans-serif'; g.fillText('Un viajero cruza el borde del espacio…', 18, h * 0.35); g.font = '24px sans-serif'; g.fillStyle = '#9fd0ff';
    ['Mareas de 40 m en Zefiria', 'Tormentas temporales en Chronos-9', 'Los Gemelos de Solis celebran su conjunción'].forEach((s, i) => g.fillText('• ' + s, 24, h * 0.5 + i * 36));
    g.fillStyle = '#000'; g.fillRect(0, h - 34, w, 34); g.fillStyle = '#ffd24a'; g.font = '20px sans-serif'; const txt = 'EL TIEMPO EN OMEGA-VORTEX: UNA HORA = SIETE AÑOS     ·     PRÓXIMO ECLIPSE EN ORBIS-GEMINA     ·     '; g.fillText(txt + txt, -((t * 70) % (txt.length * 10.5)), h - 12);
  } else if (ch === 3) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a0a3a'); gr.addColorStop(0.5, '#a02a7a'); gr.addColorStop(0.5, '#0a0420'); gr.addColorStop(1, '#2a0a5a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffb04a'; g.beginPath(); g.arc(w / 2, h * 0.42, h * 0.2, 0, TAU); g.fill();
    g.strokeStyle = '#ff4ad2'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const y = h * 0.5 + Math.pow(((i + t * 0.8) % 12) / 12, 2.2) * h * 0.5; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let i = -10; i <= 10; i++) { g.beginPath(); g.moveTo(w / 2 + i * 6, h * 0.5); g.lineTo(w / 2 + i * 60, h); g.stroke(); }
  } else { g.fillStyle = '#050607'; g.fillRect(0, 0, w, h); }
  // línea de escaneo
  g.fillStyle = 'rgba(255,255,255,0.04)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
}
function drawArcade(g, w, h, t) {
  g.fillStyle = '#05010f'; g.fillRect(0, 0, w, h);
  const r = mulberry32(3); for (let i = 0; i < 40; i++) { g.fillStyle = '#fff'; g.fillRect(r() * w, (r() * h + t * 30) % h, 1, 1); }
  const dx = Math.sin(t * 1.3) * 18;
  for (let row = 0; row < 3; row++) for (let c = 0; c < 6; c++) { const x = 14 + c * 22 + dx, y = 14 + row * 18 + (Math.floor(t * 0.7) % 4) * 3; g.fillStyle = ['#ff4a8a', '#4affd0', '#ffd24a'][row]; g.fillRect(x, y, 14, 9); g.fillRect(x + 2, y + 9, 3, 3); g.fillRect(x + 9, y + 9, 3, 3); }
  g.fillStyle = '#4aa8ff'; g.fillRect(w / 2 + Math.sin(t * 0.9) * 40 - 7, h - 20, 14, 8); g.fillRect(w / 2 + Math.sin(t * 0.9) * 40 - 2, h - 26, 4, 6);
  g.fillStyle = '#fff'; g.font = '10px monospace'; g.fillText('NINPHA-INVADERS  HI 009900', 8, h - 4);
}

// ---------- construcción del interior ----------
Ship.build = function () {
  initMaterials();
  Ship.scene = new THREE.Scene();
  Ship.cam = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.03, 120);
  Ship.group = new THREE.Group(); Ship.scene.add(Ship.group);
  Ship.scene.add(Ship.cam);
  const hemi = new THREE.HemisphereLight(0xc8d4e8, 0x3a3028, 0.26); Ship.scene.add(hemi); Ship.hemi = hemi;
  // sol que entra por ventanas
  const sun = new THREE.DirectionalLight(0xfff0dc, 3.0); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 60; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Ship.scene.add(sun); Ship.scene.add(sun.target); Ship.sun = sun;
  buildEnvMap();

  const L = Ship.rooms;
  // ---- suelos / techos ----
  room('living', L.living.x0, L.living.x1, L.living.z0, L.living.z1, ROOM_H.living, M.floor);
  room('cockpit', L.cockpit.x0, L.cockpit.x1, L.cockpit.z0, L.cockpit.z1, ROOM_H.cockpit, M.floor);
  room('bedroom', L.bedroom.x0, L.bedroom.x1, L.bedroom.z0, L.bedroom.z1, ROOM_H.bedroom, M.wood);
  room('airlock', L.airlock.x0, L.airlock.x1, L.airlock.z0, L.airlock.z1, ROOM_H.airlock, M.floor);
  // tragaluz en el techo de la sala (hueco): rehacemos el techo con apertura -> se cubre con vidrio
  // ---- paredes ----
  const hL = ROOM_H.living, hC = ROOM_H.cockpit, hB = ROOM_H.bedroom;
  // Sala de estar
  wall('x', L.living.z0, L.living.x0, L.living.x1, hL, [{ c: 0, w: 1.6, y0: 0, y1: 2.35, door: true, name: 'Cabina' }], M.wall);
  wall('x', L.living.z1, L.living.x0, L.living.x1, hL, [{ c: -1.6, w: 3.6, y0: 0.9, y1: 2.6 }], M.wall);
  wall('z', L.living.x0, L.living.z0, L.living.z1, hL, [{ c: 0, w: 1.6, y0: 0, y1: 2.35, door: true, name: 'Esclusa' }], M.wallWarm);
  wall('z', L.living.x1, L.living.z0, L.living.z1, hL, [{ c: 0, w: 1.6, y0: 0, y1: 2.35, door: true, name: 'Habitación' }], M.wallWarm);
  // Cabina
  // visor panorámico: ventanas laterales amplias y parabrisas casi de pared a pared
  wall('z', L.cockpit.x0, L.cockpit.z0, L.cockpit.z1, hC, [{ c: -7.2, w: 3.0, y0: 0.9, y1: 3.2 }], M.wallDark);
  wall('z', L.cockpit.x1, L.cockpit.z0, L.cockpit.z1, hC, [{ c: -7.2, w: 3.0, y0: 0.9, y1: 3.2 }], M.wallDark);
  wall('x', L.cockpit.z0, L.cockpit.x0, L.cockpit.x1, hC, [{ c: 0, w: 5.8, y0: 1.0, y1: 3.25 }], M.wallDark);
  // Habitación
  wall('x', L.bedroom.z0, L.bedroom.x0, L.bedroom.x1, hB, [], M.wallWarm);
  wall('x', L.bedroom.z1, L.bedroom.x0, L.bedroom.x1, hB, [{ c: 7.2, w: 2.2, y0: 0.9, y1: 2.5 }], M.wallWarm);
  wall('z', L.bedroom.x1, L.bedroom.z0, L.bedroom.z1, hB, [{ c: 0, w: 4.2, y0: 0.8, y1: 2.5 }], M.wallWarm);
  // Esclusa
  wall('x', L.airlock.z0, L.airlock.x0, L.airlock.x1, hB, [], M.wallDark);
  wall('x', L.airlock.z1, L.airlock.x0, L.airlock.x1, hB, [], M.wallDark);
  wall('z', L.airlock.x0, L.airlock.z0, L.airlock.z1, hB, [{ c: 0, w: 2.0, y0: 0, y1: 2.4, door: true, name: 'Escotilla exterior', hatch: true }], M.wallDark);

  buildLiving(); buildCockpit(); buildBedroom(); buildAirlock(); styleInterior();
  Ship.doorByName = n => Ship.doors.find(d => d.name === n);
  Ship.hatch = Ship.doorByName('Escotilla exterior');
  Ship.hatch.col.on = true;
  Ship.doors.forEach(d => { if (d.hatch) return; const px = d.axis === 'x' ? d.c : d.fixed, pz = d.axis === 'x' ? d.fixed : d.c; Ship.interact.push({ id: 'door_' + d.name, pos: new THREE.Vector3(px, 1.2, pz), r: 2.3, door: d, label: () => (d.target ? 'Cerrar puerta' : 'Abrir puerta') + ' · ' + d.name, act: () => Ship.toggleDoor(d) }); });
};
// molduras luminosas en el techo (cada habitación con su color) y guías en el suelo
function styleInterior() {
  const cove = (r, h, mat) => {
    const w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, i = 0.16;
    bx(w - 0.3, 0.05, 0.07, mat, cx, h - 0.1, r.z0 + i, { noUV: true, cast: false }); bx(w - 0.3, 0.05, 0.07, mat, cx, h - 0.1, r.z1 - i, { noUV: true, cast: false });
    bx(0.07, 0.05, d - 0.3, mat, r.x0 + i, h - 0.1, cz, { noUV: true, cast: false }); bx(0.07, 0.05, d - 0.3, mat, r.x1 - i, h - 0.1, cz, { noUV: true, cast: false });
    // franja oscura bajo la moldura para dar profundidad
    bx(w - 0.2, 0.12, 0.1, M.metalDark, cx, h - 0.2, r.z0 + 0.1, { noUV: true, cast: false }); bx(w - 0.2, 0.12, 0.1, M.metalDark, cx, h - 0.2, r.z1 - 0.1, { noUV: true, cast: false });
  };
  const R = Ship.rooms;
  cove(R.living, ROOM_H.living, M.emitWarm); cove(R.cockpit, ROOM_H.cockpit, M.emitBlue); cove(R.bedroom, ROOM_H.bedroom, M.emitPurple); cove(R.airlock, ROOM_H.airlock, M.emitWarm);
  // guías de suelo: de la sala a la cabina, a la esclusa y a la habitación
  bx(0.06, 0.012, 1.7, M.emitBlue, 0, 0.011, -3.1, { noUV: true, cast: false });
  bx(2.6, 0.012, 0.06, M.emitWarm, -2.7, 0.011, 0.0, { noUV: true, cast: false }); bx(1.2, 0.012, 0.06, M.emitPurple, 4.6, 0.011, 0.0, { noUV: true, cast: false });
  bx(0.06, 0.012, 1.4, M.emitWarm, -6.5, 0.011, -2.0, { noUV: true, cast: false });
}
function buildEnvMap() {
  // entorno de estudio sintético para reflejos PBR
  const es = new THREE.Scene();
  es.background = new THREE.Color(0x101828);
  const mk = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
  mk(0xfff0dd, 0.8, 0, 8, 0, 8, 8); mk(0x5ac8ff, 0.7, -9, 2, 0, 5, 5); mk(0xffb06a, 0.7, 9, 1, 2, 5, 5); mk(0x8a6aff, 0.5, 0, 1, 9, 6, 3); mk(0xffffff, 0.35, 0, 1, -9, 6, 3);
  const pm = new THREE.PMREMGenerator(P.renderer); Ship.env = pm.fromScene(es, 0.04).texture; pm.dispose();
  Ship.scene.environment = Ship.env;
}

// ---- SALA DE ESTAR ----
function buildLiving() {
  const L = Ship.rooms.living, h = ROOM_H.living;
  // iluminación techo
  [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([x, z]) => lightStrip(x, h - 0.02, z, 2.4, 0.18, M.emitWarm));
  const l1 = pointLight(-1.5, 2.7, 0.5, 0xffd7a8, 7, 12), l2 = pointLight(2, 2.7, 1.5, 0xffc890, 5, 10);
  Ship.livingLights = [l1, l2];
  // zócalo / franja
  trim('x', L.z1, L.x0, L.x1, -1, 0.07, 0.14, M.metalDark); trim('x', L.z0, L.x0, L.x1, 1, 0.07, 0.14, M.metalDark);
  trim('z', L.x0, L.z0, L.z1, 1, 0.07, 0.14, M.metalDark); trim('z', L.x1, L.z0, L.z1, -1, 0.07, 0.14, M.metalDark);
  // tragaluz
  const sky = bx(2.0, 0.06, 1.6, M.glass, 0, h + 0.0, -2.0, { cast: false, noUV: true }); sky.visible = true;
  bx(2.2, 0.08, 0.12, M.metalDark, 0, h + 0.02, -2.8); bx(2.2, 0.08, 0.12, M.metalDark, 0, h + 0.02, -1.2);
  // alfombra
  const rug = bx(3.4, 0.03, 2.6, M.rug, 2.3, 0.015, 0.5, { cast: false, tile: 3.4 });
  // ---- sofá enfrente de la TV ----
  const sx = 2.3, sz = -0.6;
  bx(2.6, 0.38, 1.0, M.fabricTeal, sx, 0.31, sz, { noUV: true });                         // base
  bx(2.6, 0.18, 0.92, M.fabricTeal, sx, 0.6, sz + 0.04, { noUV: true });                   // asiento
  [-0.88, 0, 0.88].forEach(o => bx(0.84, 0.14, 0.82, M.fabricTeal, sx + o, 0.72, sz + 0.08, { noUV: true }));
  bx(2.6, 0.62, 0.26, M.fabricTeal, sx, 0.95, sz - 0.36, { noUV: true });                  // respaldo
  [-0.88, 0, 0.88].forEach(o => bx(0.82, 0.5, 0.18, M.fabricTeal, sx + o, 1.0, sz - 0.2, { noUV: true }));
  bx(0.22, 0.5, 1.0, M.fabricTeal, sx - 1.32, 0.64, sz, { noUV: true }); bx(0.22, 0.5, 1.0, M.fabricTeal, sx + 1.32, 0.64, sz, { noUV: true });
  [-1.2, 1.2].forEach(o => { cyl(0.04, 0.04, 0.12, M.metal, sx + o, 0.06, sz - 0.4, 8); cyl(0.04, 0.04, 0.12, M.metal, sx + o, 0.06, sz + 0.4, 8); });
  const pil = bx(0.4, 0.4, 0.14, M.fabricRed, sx - 0.9, 0.95, sz + 0.0, { noUV: true }); pil.rotation.set(-0.3, 0.3, 0.3);
  colBox(sx, sz, 2.7, 1.1);
  // mesa de centro
  bx(1.1, 0.06, 0.6, M.glass, sx, 0.42, sz + 1.3, { noUV: true }); bx(1.1, 0.04, 0.6, M.metalDark, sx, 0.44, sz + 1.3, { noUV: true, cast: false });
  [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]].forEach(([a, b]) => cyl(0.025, 0.025, 0.4, M.metal, sx + a, 0.2, sz + 1.3 + b, 8));
  cyl(0.05, 0.04, 0.12, M.white, sx + 0.3, 0.52, sz + 1.3, 12);  // taza
  colBox(sx, sz + 1.3, 1.1, 0.6);
  // ---- TV pared trasera ----
  const tvx = 2.3, tvz = L.z1 - 0.14;
  bx(2.3, 1.35, 0.1, M.black, tvx, 1.55, tvz, { noUV: true });
  makeScreen('tv', 2.14, 1.2, 640, 360, tvx, 1.55, tvz - 0.06, 0, Math.PI, drawTV, 1.25);
  bx(2.6, 0.5, 0.35, M.wood, tvx, 0.5, L.z1 - 0.3, { tile: 1 }); colBox(tvx, L.z1 - 0.3, 2.6, 0.4);   // mueble TV
  bx(0.3, 0.14, 0.2, M.metalDark, tvx - 0.8, 0.82, L.z1 - 0.3, { noUV: true });
  Ship.interact.push({ id: 'tv', pos: new THREE.Vector3(tvx, 1.0, tvz - 0.5), r: 3.4, label: () => 'Cambiar canal: ' + TV_CH[Ship.tvChannel], act: () => { Ship.tvChannel = (Ship.tvChannel + 1) % TV_CH.length; A.play('click'); G.ui.toast('Canal: ' + TV_CH[Ship.tvChannel]); } });
  // ---- cocina (pared izquierda) ----
  const kx = L.x0 + 0.42;
  bx(0.7, 0.9, 2.6, M.wood, kx, 0.45, 2.5, { tile: 1 }); bx(0.76, 0.06, 2.66, M.marble, kx, 0.93, 2.5, { noUV: true });
  colBox(kx, 2.5, 0.76, 2.66);
  bx(0.7, 0.7, 2.6, M.wood, kx, 2.15, 2.5, { tile: 1 }); // alacenas
  for (let i = 0; i < 4; i++) bx(0.03, 0.4, 0.04, M.metal, kx + 0.36, 2.15, 1.5 + i * 0.66, { noUV: true });
  bx(0.46, 0.04, 0.5, M.metalDark, kx + 0.04, 0.96, 3.3, { noUV: true });                       // fregadero
  cyl(0.02, 0.02, 0.28, M.metal, kx - 0.2, 1.1, 3.3, 8); const fc = cyl(0.015, 0.015, 0.2, M.metal, kx - 0.08, 1.24, 3.3, 8); fc.rotation.z = Math.PI / 2;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const b = cyl(0.09, 0.09, 0.012, M.emitRed, kx - 0.02 + i * 0.2, 0.965, 1.8 + j * 0.25, 20); b.material = M.metalDark; const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.01, 6, 20), M.emitRed); ring.rotation.x = Math.PI / 2; ring.position.set(kx - 0.02 + i * 0.2, 0.975, 1.8 + j * 0.25); Ship.group.add(ring); }
  // nevera
  const fz = 1.0; bx(0.85, 2.0, 0.85, M.metal, L.x0 + 0.5, 1.0, -1.7, { noUV: true }); bx(0.04, 0.9, 0.04, M.metalDark, L.x0 + 0.95, 1.2, -1.45, { noUV: true });
  bx(0.02, 0.4, 0.5, M.emitBlue, L.x0 + 0.93, 1.5, -1.9, { noUV: true, cast: false });
  colBox(L.x0 + 0.5, -1.7, 0.85, 0.85);
  Ship.interact.push({ id: 'fridge', pos: new THREE.Vector3(L.x0 + 1.2, 1.0, -1.7), r: 1.6, label: () => 'Abrir la nevera', act: () => { A.play('open'); const m = pick(Math.random, ['Sacas una soda cósmica. Sabe a menta y a futuro.', 'Tomas un bocadillo de algas luminiscentes (receta Thalassia).', 'Un yogur de Aurelia. Con notas musicales, literalmente.', 'Hay una nota: "No comas el pastel verde. —R0-BOT"']); G.ui.toast(m); G.player.heal(25); } });
  // mesa de comer + sillas
  const tx = -1.6, tz = 2.6;
  cyl(0.55, 0.55, 0.05, M.wood, tx, 0.74, tz, 28); cyl(0.07, 0.1, 0.72, M.metalDark, tx, 0.36, tz, 12); cyl(0.3, 0.3, 0.03, M.metalDark, tx, 0.015, tz, 20);
  colBox(tx, tz, 1.1, 1.1);
  [[-0.8, 0], [0.8, 0]].forEach(([a, b], i) => { const cx = tx + a; bx(0.42, 0.06, 0.42, M.fabricRed, cx, 0.46, tz + b, { noUV: true }); bx(0.42, 0.5, 0.06, M.fabricRed, cx + (a < 0 ? -0.2 : 0.2), 0.74, tz + b, { noUV: true }).rotation.y = Math.PI / 2; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([p, q]) => cyl(0.02, 0.02, 0.44, M.metal, cx + p * 0.18, 0.22, tz + b + q * 0.18, 6)); });
  // ---- arcade ----
  const ax = 3.0, az = L.z0 + 0.5;
  bx(0.85, 1.9, 0.75, M.black, ax, 0.95, az, { noUV: true }); bx(0.85, 0.06, 0.95, M.metalDark, ax, 0.9, az + 0.2, { noUV: true }).rotation.x = 0;
  bx(0.7, 0.1, 0.9, M.emitPurple, ax, 1.9, az + 0.05, { noUV: true, cast: false });
  makeScreen('arcade', 0.62, 0.48, 192, 144, ax, 1.32, az + 0.385, -0.15, 0, drawArcade, 1.4);
  cyl(0.03, 0.03, 0.12, M.emitRed, ax - 0.15, 0.98, az + 0.5, 8); cyl(0.04, 0.04, 0.02, M.emitBlue, ax + 0.1, 0.96, az + 0.48, 10); cyl(0.04, 0.04, 0.02, M.emitGreen, ax + 0.2, 0.96, az + 0.5, 10);
  colBox(ax, az, 0.9, 0.8);
  Ship.interact.push({ id: 'arcade', pos: new THREE.Vector3(ax, 1.0, az + 0.9), r: 1.8, label: () => 'Jugar NINPHA-INVADERS', act: () => G.ui.arcade() });
  // ---- librería ----
  const bsx = -2.7, bsz = L.z0 + 0.3;
  bx(1.5, 2.2, 0.38, M.wood, bsx, 1.1, bsz, { tile: 1 }); colBox(bsx, bsz, 1.5, 0.4);
  const rb = mulberry32(21);
  for (let s = 0; s < 4; s++) { bx(1.46, 0.03, 0.36, M.wood, bsx, 0.42 + s * 0.5, bsz + 0.01, { noUV: true }); let bxp = -0.68; while (bxp < 0.66) { const bw = 0.04 + rb() * 0.06, bh = 0.25 + rb() * 0.18; bx(bw, bh, 0.24, new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(rb(), 0.5, 0.4), roughness: 0.8 }), bsx + bxp + bw / 2, 0.45 + s * 0.5 + bh / 2, bsz + 0.06, { noUV: true }); bxp += bw + 0.005; } }
  const gl = sph(0.14, new THREE.MeshStandardMaterial({ color: 0x3a6aa8, roughness: 0.3, metalness: 0.2 }), bsx + 0.4, 2.05 + 0.16, bsz + 0.08); cyl(0.04, 0.06, 0.04, M.metal, bsx + 0.4, 2.1, bsz + 0.08, 10);
  Ship.interact.push({ id: 'books', pos: new THREE.Vector3(bsx, 1.2, bsz + 0.8), r: 1.8, label: () => 'Hojear un libro', act: () => { const t = pick(Math.random, ['«Atlas de los 23 Mundos» — "Cada planeta guarda un secreto en su lado más callado."', '«Manual del Piloto Novato» — "Pulsa Y para avanzar. G y H para los costados. F para aterrizar."', '«Ecos de Harmonia» — una colección de partituras que no se pueden tocar sin llorar.', '«Cuentos de Thalassia» — escritos en perlas. Esta copia es solo un resumen.', '«Sobre lo que hay más allá» — las páginas están en blanco. O eso parece.']); G.ui.toast(t, 5200); } });
  // ---- plantas ----
  plant(L.x1 - 0.5, L.z1 - 0.5, 1.0); plant(L.x1 - 0.5, L.z0 + 0.5, 0.75); plant(-0.4, L.z1 - 0.45, 0.8);
  // ---- arte / pósters ----
  poster(1.0, 0.7, L.x1 - 0.14, 1.9, 1.9, -Math.PI / 2, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#102a5a'); gr.addColorStop(1, '#ff7a4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center'; g.fillText('AETHELGARD', w / 2, h / 2); g.font = '16px sans-serif'; g.fillText('la noche de cuarenta años', w / 2, h / 2 + 26); });
  poster(0.7, 1.0, L.x1 - 0.14, 1.7, -2.3, -Math.PI / 2, (g, w, h) => { g.fillStyle = '#1a0a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#4affd0'; g.beginPath(); g.arc(w / 2, h * 0.38, w * 0.28, 0, TAU); g.fill(); g.fillStyle = '#ff4ad2'; g.fillRect(w * 0.2, h * 0.7, w * 0.6, 6); g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('LUMINA', w / 2, h * 0.9); });
  label3D('SALA DE ESTAR', 0, 2.95, L.z0 + 0.14, 0, 1.6, 0.28, '#ffd7a8');
  // compuerta de nave piso
  // sol / lámpara de pie
  cyl(0.02, 0.02, 1.7, M.metalDark, -3.4, 0.85, -0.7, 8); cyl(0.2, 0.28, 0.3, M.fabricCream, -3.4, 1.75, -0.7, 16); cyl(0.1, 0.1, 0.03, M.metalDark, -3.4, 0.015, -0.7, 14);
  pointLight(-3.4, 1.75, -0.7, 0xffb878, 2.0, 5);
  // estación del robot
  cyl(0.5, 0.55, 0.06, M.metalDark, 3.4, 0.03, 3.0, 24); cyl(0.46, 0.46, 0.02, M.emitBlue, 3.4, 0.065, 3.0, 24);
  Ship.botDock = new THREE.Vector3(3.4, 0, 3.0);
  // vigas del techo
  bx(8, 0.12, 0.2, M.metalDark, 0, h - 0.1, 0, { noUV: true }); bx(8, 0.12, 0.2, M.metalDark, 0, h - 0.1, 3.1, { noUV: true });
}
function plant(x, z, s) {
  cyl(0.2 * s, 0.14 * s, 0.35 * s, M.pot, x, 0.175 * s, z, 14);
  const r = mulberry32(Math.floor(x * 100 + z * 10));
  for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.2 * s, 10, 8), M.plant); l.scale.set(0.5, 1.8 + r(), 0.2); l.position.set(x + (r() - 0.5) * 0.25 * s, 0.7 * s + r() * 0.3 * s, z + (r() - 0.5) * 0.25 * s); l.rotation.set((r() - 0.5) * 0.9, r() * 6, (r() - 0.5) * 0.9); l.castShadow = true; Ship.group.add(l); }
  colBox(x, z, 0.45 * s, 0.45 * s);
}

// ---- CABINA ----
function buildCockpit() {
  const L = Ship.rooms.cockpit, h = ROOM_H.cockpit;
  lightStrip(0, h - 0.02, -6.7, 0.25, 4.4, M.emitBlue); lightStrip(-2.6, h - 0.02, -6.7, 0.12, 4.0, M.emitWhite); lightStrip(2.6, h - 0.02, -6.7, 0.12, 4.0, M.emitWhite);
  Ship.cockpitLight = pointLight(0, 2.6, -6.2, 0x7ac8ff, 4.5, 10); pointLight(0, 1.2, -8.6, 0x4a9aff, 2.5, 6);
  // consola frontal
  const cz = -8.55;
  bx(5.9, 0.9, 0.9, M.wallDark, 0, 0.45, cz - 0.3, { tile: 1 });
  const slope = bx(5.9, 0.08, 0.85, M.metalDark, 0, 1.0, cz + 0.03, { noUV: true }); slope.rotation.x = 0.22;
  colBox(0, cz - 0.15, 5.9, 1.1);
  // botones y paneles
  const rb = mulberry32(31);
  for (let i = 0; i < 46; i++) { const mats = [M.emitBlue, M.emitGreen, M.emitRed, M.emitWarm, M.emitPurple]; const b = bx(0.07, 0.025, 0.07, mats[Math.floor(rb() * 5)], -2.6 + rb() * 1.5 + (i % 2) * 3.7, 1.04 + (cz - 0 - 0.1) * 0.0, cz + 0.2 + rb() * 0.35, { noUV: true, cast: false }); b.rotation.x = 0.22; b.position.y = 1.03 + (b.position.z - (cz + 0.03)) * -0.22; }
  // pantallas laterales + central
  makeScreen('nav', 1.7, 0.96, 800, 450, 0, 1.06, cz + 0.16, -1.15, 0, null, 1.35);
  makeScreen('radarL', 0.9, 0.55, 360, 220, -1.95, 1.05, cz + 0.16, -1.15, 0.0, (g, w, h, t) => drawSideScreen(g, w, h, t, 0), 1.2);
  makeScreen('radarR', 0.9, 0.55, 360, 220, 1.95, 1.05, cz + 0.16, -1.15, 0.0, (g, w, h, t) => drawSideScreen(g, w, h, t, 1), 1.2);
  // asiento del piloto
  const sz = Ship.seat.z;
  bx(0.75, 0.15, 0.7, M.black, 0, 0.5, sz, { noUV: true }); bx(0.7, 0.9, 0.18, M.black, 0, 1.0, sz + 0.36, { noUV: true }).rotation.x = 0.12;
  bx(0.35, 0.2, 0.15, M.black, 0, 1.55, sz + 0.42, { noUV: true });
  bx(0.1, 0.25, 0.6, M.metalDark, -0.4, 0.68, sz, { noUV: true }); bx(0.1, 0.25, 0.6, M.metalDark, 0.4, 0.68, sz, { noUV: true });
  cyl(0.05, 0.08, 0.5, M.metal, 0, 0.25, sz, 10); cyl(0.3, 0.3, 0.04, M.metalDark, 0, 0.02, sz, 20);
  bx(0.62, 0.04, 0.5, M.emitBlue, 0, 0.58, sz - 0.02, { noUV: true, cast: false });
  // palanca
  cyl(0.03, 0.03, 0.34, M.metal, 0.5, 0.82, sz - 0.3, 8); sph(0.06, M.emitRed, 0.5, 1.0, sz - 0.3);
  Ship.interact.push({ id: 'seat', pos: new THREE.Vector3(0, 1.0, sz - 0.3), r: 1.7, label: () => G.player.seated ? 'Levantarte del asiento' : 'Sentarte a pilotar', act: () => G.player.toggleSeat() });
  // butaca copiloto
  bx(0.7, 0.14, 0.65, M.black, -2.1, 0.45, sz + 0.2, { noUV: true }); bx(0.65, 0.8, 0.16, M.black, -2.1, 0.9, sz + 0.55, { noUV: true }); colBox(-2.1, sz + 0.3, 0.7, 0.8);
  label3D('CABINA', 0, 2.72, -4.14, 0, 1.2, 0.28, '#5ac8ff');
  label3D('F · ATERRIZAR / DESPEGAR', 2.87, 2.5, -4.75, -Math.PI / 2, 1.2, 0.24, '#8aff9a'); label3D('Y · AVANZAR   G / H · LADOS', -2.87, 2.5, -4.75, Math.PI / 2, 1.2, 0.24, '#8aff9a');
  // vigas
  for (let i = 0; i < 3; i++) bx(6, 0.14, 0.14, M.metalDark, 0, h - 0.07, -5.2 - i * 1.6, { noUV: true });
  // marco del parabrisas panorámico: dintel inclinado, montantes finos y bordes luminosos
  bx(5.9, 0.16, 0.4, M.metalDark, 0, 3.3, L.z0 + 0.02, { noUV: true }); bx(5.9, 0.12, 0.4, M.metalDark, 0, 0.98, L.z0 + 0.02, { noUV: true });
  bx(0.14, 2.25, 0.4, M.metalDark, -2.93, 2.12, L.z0 + 0.02, { noUV: true }); bx(0.14, 2.25, 0.4, M.metalDark, 2.93, 2.12, L.z0 + 0.02, { noUV: true });
  [-1.45, 1.45].forEach(x => { const mu = bx(0.07, 2.25, 0.22, M.metalDark, x, 2.12, L.z0 + 0.04, { noUV: true }); bx(0.015, 2.2, 0.03, M.emitBlue, x + Math.sign(x) * -0.04, 2.12, L.z0 + 0.15, { noUV: true, cast: false }); });
  bx(5.6, 0.025, 0.03, M.emitBlue, 0, 3.18, L.z0 + 0.16, { noUV: true, cast: false }); bx(5.6, 0.025, 0.03, M.emitBlue, 0, 1.06, L.z0 + 0.16, { noUV: true, cast: false });
  // marcos de las ventanas laterales
  [-1, 1].forEach(s => { const fx = s * (L.x1 - 0.02); bx(0.3, 0.12, 3.2, M.metalDark, fx, 3.26, -7.2, { noUV: true }); bx(0.3, 0.1, 3.2, M.metalDark, fx, 0.86, -7.2, { noUV: true }); bx(0.025, 0.025, 3.0, M.emitBlue, fx - s * 0.12, 3.14, -7.2, { noUV: true, cast: false }); });
  // consolas laterales bajo las ventanas
  [-1, 1].forEach(s => {
    const cx = s * 2.78; bx(0.4, 0.85, 2.7, M.wallDark, cx, 0.425, -7.2, { tile: 1 }); colBox(cx, -7.2, 0.4, 2.7);
    const sl = bx(0.36, 0.05, 2.5, M.metalDark, cx - s * 0.02, 0.88, -7.2, { noUV: true }); sl.rotation.z = s * -0.25;
    for (let i = 0; i < 12; i++) { const m2 = [M.emitBlue, M.emitGreen, M.emitWarm, M.emitPurple][i % 4]; bx(0.05, 0.02, 0.05, m2, cx - s * 0.04, 0.9, -8.3 + i * 0.2, { noUV: true, cast: false }); }
    bx(0.02, 0.05, 2.6, M.emitBlue, cx - s * 0.2, 0.55, -7.2, { noUV: true, cast: false });
  });
  // panel cenital sobre el piloto (interruptores) y arco de cabina
  bx(1.5, 0.08, 0.9, M.metalDark, 0, h - 0.12, -7.0, { noUV: true });
  for (let i = 0; i < 14; i++) { const m2 = [M.emitGreen, M.emitWarm, M.emitBlue, M.emitRed][i % 4]; bx(0.07, 0.02, 0.07, m2, -0.6 + (i % 7) * 0.2, h - 0.17, -7.2 + Math.floor(i / 7) * 0.3, { noUV: true, cast: false }); }
  bx(0.9, 0.04, 0.5, M.emitBlue, 0, h - 0.08, -7.0, { noUV: true, cast: false });
  const sz2 = Ship.seat.z;
  // reposacabezas y apoyabrazos luminosos del asiento
  bx(0.36, 0.22, 0.12, M.black, 0, 1.78, sz2 + 0.42, { noUV: true }); bx(0.5, 0.015, 0.015, M.emitBlue, 0, 1.52, sz2 + 0.3, { noUV: true, cast: false });
  [-0.4, 0.4].forEach(x => bx(0.02, 0.02, 0.5, M.emitBlue, x, 0.82, sz2, { noUV: true, cast: false }));
  // guías luminosas en el suelo hacia el asiento
  [-1.1, 1.1].forEach(x => bx(0.05, 0.015, 3.2, M.emitBlue, x, 0.012, -5.9, { noUV: true, cast: false }));
}
function drawSideScreen(g, w, h, t, which) {
  g.fillStyle = '#031018'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a5a6a'; g.lineWidth = 1;
  g.save(); g.translate(w / 2, h / 2);
  if (which === 0) { for (let i = 1; i <= 4; i++) { g.beginPath(); g.arc(0, 0, i * h / 9, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.moveTo(0, -h / 2); g.lineTo(0, h / 2); g.stroke();
    g.fillStyle = 'rgba(80,255,200,0.25)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, h * 0.46, t * 2, t * 2 + 0.6); g.fill();
    const pls = (G.nearPlanets || []); pls.slice(0, 6).forEach(q => { g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(q.x * h * 0.42, q.y * h * 0.42, 3, 0, TAU); g.fill(); });
    g.fillStyle = '#5affc8'; g.beginPath(); g.moveTo(0, -6); g.lineTo(5, 5); g.lineTo(-5, 5); g.fill();
  } else { g.strokeStyle = '#4aff9a'; g.lineWidth = 2; g.beginPath(); for (let x = -w / 2; x < w / 2; x += 3) { const y = Math.sin(x * 0.05 + t * 3) * 20 * Math.sin(x * 0.01 + t); x === -w / 2 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    g.fillStyle = '#4aff9a'; g.font = '13px monospace'; g.textAlign = 'left'; g.fillText('ESTRUCTURA 100%', -w / 2 + 10, -h / 2 + 18); g.fillText('ESCUDOS    ONLINE', -w / 2 + 10, -h / 2 + 36); g.fillText('SOPORTE VITAL OK', -w / 2 + 10, -h / 2 + 54);
    const r = mulberry32(7); for (let i = 0; i < 5; i++) { g.fillStyle = '#1a6a4a'; g.fillRect(-w / 2 + 10, h / 2 - 90 + i * 14, 90 * (0.4 + 0.5 * Math.abs(Math.sin(t + i))), 8); } }
  g.restore();
}

// ---- HABITACIÓN ----
function buildBedroom() {
  const L = Ship.rooms.bedroom, h = ROOM_H.bedroom;
  lightStrip(6.5, h - 0.02, 0, 3.6, 0.14, M.emitPurple); lightStrip(6.5, h - 0.02, -2, 3.6, 0.08, M.emitWarm);
  Ship.bedLight = pointLight(6.4, 2.6, 0, 0xc8a0ff, 5, 9); pointLight(7.9, 1.1, -2.3, 0xffb878, 2, 4);
  trim('x', L.z0, L.x0, L.x1, 1, 0.07, 0.14, M.metalDark); trim('x', L.z1, L.x0, L.x1, -1, 0.07, 0.14, M.metalDark);
  // alfombra
  bx(3.2, 0.03, 2.4, M.rug, 6.6, 0.015, 0.2, { cast: false, tile: 3 });
  // cama
  const bxp = 7.2, bzp = -1.6;
  bx(1.7, 0.3, 2.3, M.wood, bxp, 0.2, bzp - 0.2, { tile: 1 });
  bx(1.6, 0.26, 2.15, M.fabricCream, bxp, 0.48, bzp - 0.2, { noUV: true }); bx(1.62, 0.12, 1.2, M.fabricPurple, bxp, 0.64, bzp + 0.35, { noUV: true });
  [-0.4, 0.4].forEach(o => { const p = bx(0.6, 0.14, 0.4, M.white, bxp + o, 0.66, bzp - 1.05, { noUV: true }); p.rotation.x = -0.12; });
  bx(1.8, 1.0, 0.1, M.wood, bxp, 0.8, bzp - 1.38, { tile: 1 });
  colBox(bxp, bzp - 0.2, 1.8, 2.4);
  // mesita + lámpara
  bx(0.5, 0.5, 0.45, M.wood, bxp + 1.2, 0.25, bzp - 1.1, { tile: 0.6 }); cyl(0.16, 0.08, 0.28, M.fabricCream, bxp + 1.2, 0.68, bzp - 1.1, 14); colBox(bxp + 1.2, bzp - 1.1, 0.5, 0.45);
  // ventana ya está; escritorio con monitor
  const dx = 8.2, dz = 2.35;
  bx(1.5, 0.05, 0.7, M.wood, dx, 0.76, dz, { tile: 1 }); bx(0.05, 0.76, 0.65, M.metalDark, dx - 0.7, 0.38, dz, { noUV: true }); bx(0.05, 0.76, 0.65, M.metalDark, dx + 0.7, 0.38, dz, { noUV: true });
  colBox(dx, dz, 1.5, 0.7);
  bx(0.6, 0.36, 0.03, M.black, dx, 1.12, dz + 0.22, { noUV: true });
  makeScreen('desk', 0.56, 0.32, 280, 160, dx, 1.12, dz + 0.2, 0, Math.PI, (g, w, h, t) => { g.fillStyle = '#0a1420'; g.fillRect(0, 0, w, h); g.fillStyle = '#4affb0'; g.font = '12px monospace'; ['> DIARIO DE ABORDO', '> destino: lo desconocido', '> compañía: R0-BOT', '> estado: asombrado', '> ' + (Math.floor(t * 2) % 2 ? '_' : ' ')].forEach((s, i) => g.fillText(s, 10, 22 + i * 18)); }, 1.1);
  bx(0.4, 0.04, 0.2, M.black, dx, 0.8, dz - 0.1, { noUV: true });
  bx(0.45, 0.45, 0.45, M.fabricPurple, dx, 0.28, dz - 0.65, { noUV: true });
  // armario + maniquí con traje
  const wx = 8.4, wz = -2.6;
  bx(1.8, 2.3, 0.6, M.wood, wx, 1.15, wz + 0.05, { tile: 1 }); colBox(wx, wz - 0.1, 1.8, 0.7);
  bx(0.03, 2.1, 0.02, M.metal, wx, 1.15, wz + 0.22, { noUV: true });
  Ship.suitStand = suitStand(5.1, 2.35 - 5.4 * 0 + 0, 0);
  label3D('HABITACIÓN', 6.5, 2.72, L.z0 + 0.14, 0, 1.3, 0.28, '#c8a0ff');
  Ship.interact.push({ id: 'suit', pos: new THREE.Vector3(5.1, 1.2, 2.35), r: 1.8, label: () => G.player.suit ? 'Quitarte el traje de astronauta' : 'Ponerte el traje de astronauta', act: () => G.player.toggleSuit() });
  Ship.interact.push({ id: 'bed', pos: new THREE.Vector3(bxp, 0.8, bzp + 0.9), r: 1.8, label: () => 'Dormir (avanzar el reloj)', act: () => G.ui.sleep() });
  Ship.interact.push({ id: 'desk', pos: new THREE.Vector3(dx, 1.0, dz - 0.6), r: 1.5, label: () => 'Leer el diario', act: () => G.ui.diary() });
  // modelo de nave y trofeos
  bx(1.2, 0.04, 0.3, M.wood, 5.4, 1.5, -2.8, { tile: 0.6 }); const mdl = bx(0.35, 0.05, 0.14, M.white, 5.1, 1.55, -2.8, { noUV: true }); mdl.rotation.y = 0.5; bx(0.1, 0.05, 0.1, M.emitBlue, 5.4, 1.55, -2.8, { noUV: true });
  sph(0.1, new THREE.MeshStandardMaterial({ color: 0xff8a3a, roughness: 0.4 }), 5.8, 1.6, -2.8);
  poster(0.9, 0.65, 6.5, 1.9, L.z1 - 0.14, Math.PI, (g, w, h) => { g.fillStyle = '#0a0a1a'; g.fillRect(0, 0, w, h); const r = mulberry32(5); for (let i = 0; i < 90; i++) { g.fillStyle = '#fff'; g.fillRect(r() * w, r() * h, 1.5, 1.5); } g.strokeStyle = '#ffd24a'; g.beginPath(); g.moveTo(40, 120); g.lineTo(100, 70); g.lineTo(150, 100); g.lineTo(200, 50); g.stroke(); g.fillStyle = '#ffd24a'; [[40, 120], [100, 70], [150, 100], [200, 50]].forEach(p => { g.beginPath(); g.arc(p[0], p[1], 4, 0, TAU); g.fill(); }); g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText('Constelación del Viajero', 40, h - 14); });
}
function suitStand(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; Ship.group.add(g);
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f4f6, roughness: 0.45, metalness: 0.05 }), orange = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.5 });
  const visor = new THREE.MeshStandardMaterial({ color: 0xd8a64a, roughness: 0.05, metalness: 1.0, envMapIntensity: 2.5 });
  const add = (geo, mat, px, py, pz, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); if (sx) m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m; };
  cyl(0.28, 0.32, 0.05, M.metalDark, 0, 0.025, 0, 20, { parent: g }); cyl(0.03, 0.03, 0.4, M.metal, 0, 0.25, 0, 8, { parent: g });
  add(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.22, 0.42, 6, 14) : new THREE.CylinderGeometry(0.22, 0.22, 0.6, 14), white, 0, 1.18, 0);               // torso
  add(new THREE.BoxGeometry(0.34, 0.3, 0.1), orange, 0, 1.22, 0.2);
  add(new THREE.BoxGeometry(0.4, 0.5, 0.18), M.metalDark, 0, 1.2, -0.22);                                            // mochila
  [[-0.17, 1], [0.17, 1]].forEach(([o]) => { add(new THREE.CapsuleGeometry(0.1, 0.45, 5, 10), white, o, 0.58, 0); add(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), orange, o, 0.7, 0); });
  [[-0.34, -0.4], [0.34, 0.4]].forEach(([o, r]) => { const a = add(new THREE.CapsuleGeometry(0.075, 0.42, 5, 10), white, o, 1.18, 0.02); a.rotation.z = r * 0.55; add(new THREE.SphereGeometry(0.09, 10, 8), orange, o * 1.2, 0.93, 0.02); });
  add(new THREE.SphereGeometry(0.2, 18, 14), white, 0, 1.66, 0);                                                      // casco
  add(new THREE.SphereGeometry(0.15, 16, 12), visor, 0, 1.66, 0.09, 1, 0.85, 0.9);
  Ship.suitMeshes = g; return g;
}

// ---- ESCLUSA ----
function buildAirlock() {
  const L = Ship.rooms.airlock, h = ROOM_H.airlock;
  lightStrip(-6.5, h - 0.02, 0, 0.2, 5.4, M.emitRed); lightStrip(-6.5, h - 0.02, 0, 3.4, 0.14, M.emitWhite);
  Ship.airlockLight = pointLight(-6.5, 2.5, 0, 0xff8a6a, 3.4, 8);
  trim('x', L.z0, L.x0, L.x1, 1, 0.07, 0.14, M.metalDark); trim('x', L.z1, L.x0, L.x1, -1, 0.07, 0.14, M.metalDark);
  // franjas de peligro en el suelo
  const warn = canvasTex(128, 32, (g, w, hh) => { g.fillStyle = '#e8b81a'; g.fillRect(0, 0, w, hh); g.fillStyle = '#111'; for (let i = -2; i < 10; i++) { g.beginPath(); g.moveTo(i * 20, hh); g.lineTo(i * 20 + 10, hh); g.lineTo(i * 20 + 30, 0); g.lineTo(i * 20 + 20, 0); g.fill(); } });
  const wm = new THREE.MeshStandardMaterial({ map: warn, roughness: 0.6 }); bx(0.5, 0.02, 5.4, wm, -7.6, 0.01, 0, { cast: false, noUV: true }); bx(0.5, 0.02, 5.4, wm, -5.4, 0.01, 0, { cast: false, noUV: true });
  // casilleros
  for (let i = 0; i < 4; i++) { bx(0.6, 2.0, 0.5, M.metalDark, -8.3 + i * 0.7, 1.0, L.z1 - 0.3, { noUV: true }); bx(0.5, 0.05, 0.02, M.emitBlue, -8.3 + i * 0.7, 1.7, L.z1 - 0.56, { noUV: true, cast: false }); }
  colBox(-7.3, L.z1 - 0.3, 2.8, 0.5);
  // banco + cascos
  bx(2.4, 0.08, 0.4, M.wood, -6.8, 0.45, L.z0 + 0.35, { tile: 0.8 }); colBox(-6.8, L.z0 + 0.35, 2.4, 0.4);
  for (let i = 0; i < 3; i++) { const hm = sph(0.15, new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.4 }), -7.5 + i * 0.7, 0.62, L.z0 + 0.35); sph(0.1, new THREE.MeshStandardMaterial({ color: 0xd8a64a, metalness: 1, roughness: 0.1 }), -7.5 + i * 0.7, 0.62, L.z0 + 0.46, 1, 0.8, 0.8); }
  // escotilla exterior (portón)
  const dx = L.x0 - 0.0; // puerta exterior en x=-9
  // panel de control
  bx(0.1, 0.5, 0.3, M.black, -8.85, 1.3, 1.45, { noUV: true }); bx(0.02, 0.2, 0.2, M.emitGreen, -8.78, 1.3, 1.45, { noUV: true, cast: false });
  label3D('ESCLUSA', -6.5, 2.7, L.z0 + 0.14, 0, 1.2, 0.28, '#ff8a6a');
  label3D('⚠ TRAJE OBLIGATORIO', -8.86, 2.3, 0, Math.PI / 2, 1.8, 0.28, '#ffd24a');
  Ship.interact.push({ id: 'hatch', pos: new THREE.Vector3(-8.2, 1.0, 0), r: 2.0, label: () => 'Salir de la nave', act: () => G.player.tryExit() });
}

// ---------- puertas ----------
Ship.toggleDoor = function (d, state) {
  if (d.hatch && d.open === 0 && state !== false && !G.player.suit && state === undefined) { G.ui.toast('No puedes salir sin el traje de astronauta.', 3500); A.play('error'); return; }
  d.target = state === undefined ? (d.target ? 0 : 1) : (state ? 1 : 0);
  d.timer = 0; A.play(d.target ? 'door' : 'close');
};
Ship.nearestDoor = function (x, z, maxd) {
  let best = null, bd = maxd;
  Ship.doors.forEach(d => { const px = d.axis === 'x' ? d.c : d.fixed, pz = d.axis === 'x' ? d.fixed : d.c; const dd = Math.hypot(px - x, pz - z); if (dd < bd) { bd = dd; best = d; } });
  return best;
};
Ship.update = function (dt, t) {
  // puertas
  Ship.doors.forEach(d => {
    d.open += (d.target - d.open) * Math.min(1, dt * 6);
    if (Math.abs(d.target - d.open) < 0.01) d.open = d.target;
    d.panels.forEach(p => { const sh = d.open * (d.w / 2 + 0.05); if (d.axis === 'x') p.position.x = p.userData.base.x + p.userData.s * sh; else p.position.z = p.userData.base.z + p.userData.s * sh; });
    d.col.on = d.open < 0.6;
    if (d.target && !d.hatch) { const px = d.axis === 'x' ? d.c : d.fixed, pz = d.axis === 'x' ? d.fixed : d.c; const pp = G.player.local; if (Math.hypot(px - pp.x, pz - pp.z) > 3.2 && Math.hypot(px - G.bot.local.x, pz - G.bot.local.z) > 3) { d.timer += dt; if (d.timer > 5) Ship.toggleDoor(d, false); } else d.timer = 0; }
  });
  // pantallas
  for (const id in Ship.screens) {
    const s = Ship.screens[id]; s.acc += dt; if (s.acc < s.rate) continue; s.acc = 0;
    if (id === 'nav') G.ui.drawNav(s.g, s.pw, s.ph, t); else if (id === 'tv') drawTV(s.g, s.pw, s.ph, t); else if (id === 'arcade') drawArcade(s.g, s.pw, s.ph, t); else if (s.draw) s.draw(s.g, s.pw, s.ph, t);
    s.t.needsUpdate = true;
  }
  if (Ship.suitMeshes) Ship.suitMeshes.visible = !G.player.suit;
};
// colisión círculo vs AABB
Ship.collide = function (x, z, r) {
  for (let k = 0; k < 3; k++) for (const c of Ship.colliders) {
    if (!c.on) continue;
    const nx = clamp(x, c.x0, c.x1), nz = clamp(z, c.z0, c.z1), dx = x - nx, dz = z - nz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      if (d2 > 1e-8) { const d = Math.sqrt(d2), p = (r - d) / d; x += dx * p; z += dz * p; }
      else { const l = x - c.x0, rr = c.x1 - x, tt = z - c.z0, bb = c.z1 - z, m = Math.min(l, rr, tt, bb); if (m === l) x = c.x0 - r; else if (m === rr) x = c.x1 + r; else if (m === tt) z = c.z0 - r; else z = c.z1 + r; }
    }
  }
  return { x, z };
};
Ship.roomAt = function (x, z) {
  for (const k in Ship.rooms) { const r = Ship.rooms[k]; if (x >= r.x0 - 0.1 && x <= r.x1 + 0.1 && z >= r.z0 - 0.1 && z <= r.z1 + 0.1) return k; }
  return null;
};

// ---------- CASCO EXTERIOR ----------
Ship.buildExterior = function () {
  const g = Ship.ext = new THREE.Group();
  const hullT = panelTex('#c7ced8', '#8a93a2', 512), bump = noiseTex(256, 16, 4, 4);
  const hull = new THREE.MeshStandardMaterial({ map: hullT, color: 0x7f8aa0, roughness: 0.38, metalness: 0.68, envMapIntensity: 0.75 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a414d, roughness: 0.5, metalness: 0.5, envMap: Ship.env });
  const accent = new THREE.MeshStandardMaterial({ color: 0xe8722a, roughness: 0.45, metalness: 0.3, envMap: Ship.env });
  const pts = [[0, -14.5], [2.2, -12.5], [3.8, -9.5], [4.3, -5.5], [10.6, -4.0], [10.8, 6.0], [7.5, 8.2], [-7.5, 8.2], [-10.8, 6.0], [-10.6, -4.0], [-4.3, -5.5], [-3.8, -9.5], [-2.2, -12.5]];
  const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1]));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: true, bevelSize: 1.3, bevelThickness: 1.0, bevelSegments: 8, curveSegments: 4 });
  geo.rotateX(-Math.PI / 2);  // shape (x,-z) → extruda hacia +y
  // reasignar UV mundo
  const pos = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 6 + pos.getY(i) / 9, pos.getZ(i) / 6 + pos.getY(i) / 9);
  const body = new THREE.Mesh(geo, hull); body.position.y = -0.2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const add = (m, parent) => { m.castShadow = true; m.receiveShadow = true; (parent || g).add(m); return m; };
  // cubierta superior: domo y antenas
  add(new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 12, 0, TAU, 0, Math.PI / 2), hull)).position.set(0, 3.5, 1.5);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8), dark)).position.set(6, 4.6, 3);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), M.emitRed)).position.set(6, 5.75, 3);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), dark)).position.set(-6, 4.3, 4);
  // canopy de cristal oscuro (cabina)
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0c2036, roughness: 0.04, metalness: 0.85, envMapIntensity: 2.2, transparent: true, opacity: 0.86 }));
  canopy.scale.set(3.3, 1.3, 4.6); canopy.position.set(0, 3.0, -8.2); g.add(canopy);
  const cx = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 40, Math.PI), dark); cx.scale.set(3.3, 1.3, 1); cx.position.set(0, 3.0, -5.7); cx.rotation.y = 0; g.add(cx);
  // aro naranja del parabrisas y nervios del cristal
  const cr = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 48, Math.PI), accent); cr.scale.set(3.3, 1.3, 1); cr.position.set(0, 3.0, -5.7); g.add(cr);
  [-0.55, 0.55].forEach(k => { const rib = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 5, 36, Math.PI), dark); rib.scale.set(4.6 * 0.835, 1.3 * 0.835, 1); rib.position.set(k * 3.3, 3.0, -8.2); rib.rotation.y = Math.PI / 2; g.add(rib); });
  // alas / aletas
  [-1, 1].forEach(s => {
    const wing = add(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 6.5), hull)); wing.position.set(s * 12.5, 0.9, 3.2); wing.rotation.z = s * -0.08; wing.rotation.y = s * -0.18;
    add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 3.2), accent)).position.set(s * 13.9, 2.0, 4.8);
    add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.5), M.emitBlue)).position.set(s * 12.4, 1.05, -0.2);
    // motores
    const eng = new THREE.Group(); eng.position.set(s * 6.5, 0.6, 8.3); g.add(eng);
    add(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 2.8, 20), dark), eng).rotation.x = Math.PI / 2;
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.9, 0.4, 20), M.emitBlue); noz.rotation.x = Math.PI / 2; noz.position.z = 1.5; eng.add(noz);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(128, [[0, 'rgba(160,220,255,1)'], [0.3, 'rgba(60,140,255,0.6)'], [1, 'rgba(20,60,255,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(2.2, 2.4, 3) }));
    glow.scale.setScalar(4.2); glow.position.set(0, 0, 2.2); eng.add(glow); g.userData['glow' + s] = glow;
  });
  // motor central
  add(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 2.2, 20), dark)).rotation.x = Math.PI / 2; g.children[g.children.length - 1].position.set(0, 0.9, 8.6);
  // patas de aterrizaje
  Ship.legs = [];
  [[-8, -2], [8, -2], [-6, 6], [6, 6]].forEach(([x, z]) => {
    const leg = new THREE.Group(); leg.position.set(x, -0.9, z); g.add(leg);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.1, 8), dark), leg).position.y = -0.4;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.16, 16), dark), leg).position.y = -1.0; Ship.legs.push(leg);
  });
  // ventanas luminosas laterales
  for (let i = 0; i < 6; i++) [-1, 1].forEach(s => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.9), M.emitWarm); w.position.set(s * 10.98, 1.3, -2.0 + i * 1.3); g.add(w); });
  // rampa de la escotilla (lado izquierdo)
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 2.2), dark); ramp.position.set(-12.9, -0.95, 0); ramp.rotation.z = 0.34; ramp.castShadow = true; g.add(ramp); Ship.ramp = ramp;
  for (let i = 0; i < 6; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 2.0), M.emitWarm); st.position.set(-11.0 - i * 0.78, -0.35 - i * 0.26, 0); st.rotation.z = 0.34; g.add(st); }
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 2.2), M.emitBlue); hatch.position.set(-10.9, 0.5, 0); g.add(hatch);
  // luces de navegación
  Ship.navLights = [];
  [[-13.5, 1.0, 6, M.emitRed], [13.5, 1.0, 6, M.emitGreen]].forEach(([x, y, z, m]) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), m); l.position.set(x, y, z); g.add(l); Ship.navLights.push(l); });
  // acentos
  add(new THREE.Mesh(new THREE.BoxGeometry(6, 0.1, 0.6), accent)).position.set(0, 3.55, -2);
  [-1, 1].forEach(s => add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 9), accent)).position.set(s * 9.5, 3.6, 2));
  // nombre
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 100, (cg, w, h) => { cg.clearRect(0, 0, w, h); cg.fillStyle = '#e8722a'; cg.font = 'bold 70px "Segoe UI", sans-serif'; cg.textAlign = 'center'; cg.fillText('NINPHADORAH', w / 2, 72); }), transparent: true }));
  nm.rotation.x = -Math.PI / 2; nm.position.set(3.5, 3.62, 4.8); g.add(nm);
  // ---- ESTILIZADO: líneas de panel, aletas, anillos de motor, luces ----
  const white = new THREE.MeshStandardMaterial({ color: 0xe9edf3, roughness: 0.35, metalness: 0.6, envMap: Ship.env });
  const lineM = new THREE.MeshStandardMaterial({ color: 0x1b212b, roughness: 0.6, metalness: 0.5 });
  // líneas de panel y franja central sobre el casco
  for (let i = 0; i < 9; i++) add(new THREE.Mesh(new THREE.BoxGeometry(17.5 - Math.abs(i - 4) * 0.5, 0.03, 0.07), lineM)).position.set(0, 3.53, -3.2 + i * 1.35);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 13), accent)).position.set(0, 3.55, 2.2);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 13), white)).position.set(0, 3.57, 2.2);
  [-1, 1].forEach(s => { add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 4.8), white)).position.set(s * 5.6, 3.54, 1.4); add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.14), accent)).position.set(s * 5.6, 3.57, -1.0); });
  // aleta dorsal y deriva doble de cola
  const fin = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 4.2), hull)); fin.position.set(0, 4.5, 6.2); fin.rotation.x = 0.25;
  const at = (m, x, y, z, rx, ry) => { m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); return m; };
  at(add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 4.3), accent)), 0, 5.65, 6.9, 0.25, 0);
  [-1, 1].forEach(s => { const tf = add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 2.6), hull)); tf.position.set(s * 4.2, 2.8, 7.2); tf.rotation.set(0.12, 0, s * -0.28); add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 2.7), M.emitBlue)).position.set(s * 4.9, 4.1, 7.0); });
  // nariz: antena sensora y luces de aterrizaje
  const spike = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.14, 3.2, 10), dark)); spike.rotation.x = Math.PI / 2; spike.position.set(0, 1.15, -15.6);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), M.emitRed)).position.set(0, 1.15, -17.25);
  [-1, 1].forEach(s => { add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), M.emitWhite)).position.set(s * 1.3, 0.35, -13.1); });
  const pod = add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), dark)); pod.position.set(0, -0.35, -11.5); pod.scale.set(1, 0.7, 1.4); add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), M.emitBlue)).position.set(0, -0.5, -12.4);
  // alas: borde de ataque luminoso, vainas y puntas
  [-1, 1].forEach(s => {
    at(add(new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.06, 0.1), M.emitBlue)), s * 12.4, 1.06, 0.1, 0, s * -0.18);
    const vp = add(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 3.2, 12), dark)); vp.rotation.x = Math.PI / 2; vp.position.set(s * 11.8, 0.55, 3.8); add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), M.emitWarm)).position.set(s * 11.8, 0.55, 2.1);
    at(add(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.5), accent)), s * 12.5, 1.08, 5.2, 0, s * -0.18);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 6.2), white)).position.set(s * 14.3, 0.95, 3.4);
  });
  // anillos luminosos y aletas de refrigeración en los motores
  [-1, 1].forEach(s => { [0, -0.9].forEach((dz, k) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.52 - k * 0.06, 0.07, 8, 28), k ? accent : M.emitBlue); ring.position.set(s * 6.5, 0.6, 7.6 + dz * 0.4 + k * 0.1); g.add(ring); }); });
  // bloques de color: panza oscura, paneles laterales naranja/oscuro y quillas
  add(new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.35, 12.5), dark)).position.set(0, -0.62, 1.4);
  add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 5), dark)).position.set(0, -0.6, -8.4);
  [-1, 1].forEach(s => {
    at(add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 5.4), accent)), s * 11.05, 1.1, -0.2);
    at(add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 3.2), dark)), s * 11.07, 1.4, 5.0);
    at(add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 0.3), dark)), s * 11.07, 1.0, 2.6);
    at(add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 4.2), dark)), s * 4.35, 1.3, -7.5);
    at(add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 4.0), M.emitBlue)), s * 4.52, 1.3, -7.5);
  });
  // tiras de luz inferiores y laterales
  [-1, 1].forEach(s => { add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 10), M.emitBlue)).position.set(s * 10.9, -0.25, 1); add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 14), accent)).position.set(s * 10.95, 0.8, 1); });
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return g;
};
// exterior colisión (OBB simplificado en coordenadas locales de la nave)
Ship.extBoxes = [{ x0: -11.0, x1: 11.0, z0: -5.3, z1: 8.5 }, { x0: -4.2, x1: 4.2, z0: -13.0, z1: -4.5 }];





