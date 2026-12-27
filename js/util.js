/* ============================================================
   NINPHADORAH — util.js
   Utilidades: RNG, ruido, color, texturas procedurales
   ============================================================ */
'use strict';
const G = window.G = { dbg: {} };

// ---------- matemáticas ----------
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const rad = d => d * Math.PI / 180;
const wrapAngle = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

// ---------- RNG determinista ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function hash2(x, y, seed) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];
const rr = (rng, a, b) => a + (b - a) * rng();

// ---------- Simplex noise (2D / 3D) ----------
const Noise = (function () {
  const perm = new Uint8Array(512), permMod12 = new Uint8Array(512);
  const grad3 = new Float32Array([1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1]);
  function seed(s) {
    const r = mulberry32(s), p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
    for (let i = 0; i < 512; i++) { perm[i] = p[i & 255]; permMod12[i] = perm[i] % 12; }
  }
  seed(1337);
  const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
  const F3 = 1 / 3, G3 = 1 / 6;
  function n2(xin, yin) {
    let n0, n1, n2;
    const s = (xin + yin) * F2, i = Math.floor(xin + s), j = Math.floor(yin + s);
    const t = (i + j) * G2, x0 = xin - (i - t), y0 = yin - (j - t);
    const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
    const ii = i & 255, jj = j & 255;
    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 < 0) n0 = 0; else { const g = permMod12[ii + perm[jj]] * 3; t0 *= t0; n0 = t0 * t0 * (grad3[g] * x0 + grad3[g + 1] * y0); }
    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 < 0) n1 = 0; else { const g = permMod12[ii + i1 + perm[jj + j1]] * 3; t1 *= t1; n1 = t1 * t1 * (grad3[g] * x1 + grad3[g + 1] * y1); }
    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 < 0) n2 = 0; else { const g = permMod12[ii + 1 + perm[jj + 1]] * 3; t2 *= t2; n2 = t2 * t2 * (grad3[g] * x2 + grad3[g + 1] * y2); }
    return 70 * (n0 + n1 + n2);
  }
  function n3(xin, yin, zin) {
    let n0, n1, n2, n3;
    const s = (xin + yin + zin) * F3;
    const i = Math.floor(xin + s), j = Math.floor(yin + s), k = Math.floor(zin + s);
    const t = (i + j + k) * G3;
    const x0 = xin - (i - t), y0 = yin - (j - t), z0 = zin - (k - t);
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
      else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
    } else {
      if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
      else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
      else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    }
    const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
    const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
    const x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
    if (t0 < 0) n0 = 0; else { const g = permMod12[ii + perm[jj + perm[kk]]] * 3; t0 *= t0; n0 = t0 * t0 * (grad3[g] * x0 + grad3[g + 1] * y0 + grad3[g + 2] * z0); }
    let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
    if (t1 < 0) n1 = 0; else { const g = permMod12[ii + i1 + perm[jj + j1 + perm[kk + k1]]] * 3; t1 *= t1; n1 = t1 * t1 * (grad3[g] * x1 + grad3[g + 1] * y1 + grad3[g + 2] * z1); }
    let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
    if (t2 < 0) n2 = 0; else { const g = permMod12[ii + i2 + perm[jj + j2 + perm[kk + k2]]] * 3; t2 *= t2; n2 = t2 * t2 * (grad3[g] * x2 + grad3[g + 1] * y2 + grad3[g + 2] * z2); }
    let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
    if (t3 < 0) n3 = 0; else { const g = permMod12[ii + 1 + perm[jj + 1 + perm[kk + 1]]] * 3; t3 *= t3; n3 = t3 * t3 * (grad3[g] * x3 + grad3[g + 1] * y3 + grad3[g + 2] * z3); }
    return 32 * (n0 + n1 + n2 + n3);
  }
  function fbm2(x, y, oct, lac, gain) {
    let a = 1, f = 1, s = 0, m = 0;
    for (let o = 0; o < oct; o++) { s += a * n2(x * f, y * f); m += a; a *= gain; f *= lac; }
    return s / m;
  }
  function ridged2(x, y, oct, lac, gain) {
    let a = 1, f = 1, s = 0, m = 0;
    for (let o = 0; o < oct; o++) { s += a * (1 - Math.abs(n2(x * f, y * f))); m += a; a *= gain; f *= lac; }
    return s / m;
  }
  return { seed, n2, n3, fbm2, ridged2 };
})();

// ---------- color ----------
const C = (hex) => new THREE.Color(hex).convertSRGBToLinear();     // sRGB -> lineal
const Clin = (r, g, b) => new THREE.Color(r, g, b);
function mixHex(a, b, t) { return new THREE.Color(a).lerp(new THREE.Color(b), t); }

// ---------- texturas procedurales ----------
function canvasTex(w, h, draw, opts) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (opts) Object.assign(t, opts);
  return t;
}
// textura de ruido de gris (para bump / roughness)
function noiseTex(size, scale, seed, octaves) {
  const t = canvasTex(size, size, (g) => {
    const img = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      // ruido tileable aprox. vía 4D → usamos mezcla toroidal
      const u = x / size, v = y / size;
      const a = u * TAU, b = v * TAU;
      const r = scale / TAU;
      const nx = Math.cos(a) * r, ny = Math.sin(a) * r, nz = Math.cos(b) * r + seed, nw = Math.sin(b) * r;
      let val = 0, amp = 1, f = 1, m = 0;
      for (let o = 0; o < (octaves || 4); o++) { val += amp * Noise.n3(nx * f + nw * f * 0.7, ny * f + nw * f * 0.3, nz * f); m += amp; amp *= 0.5; f *= 2; }
      val = (val / m) * 0.5 + 0.5;
      const i = (y * size + x) * 4; const c = clamp(val, 0, 1) * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = c; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
  t.encoding = THREE.LinearEncoding;
  return t;
}
function panelTex(base, line, size) {
  size = size || 512;
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = mulberry32(77);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.035})`; g.fillRect(r() * w, r() * h, r() * 5 + 1, r() * 2 + 1); }
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * w, r() * h, r() * 3 + 1, r() * 3 + 1); }
    g.strokeStyle = line; g.lineWidth = 2;
    const n = 4; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); }
    g.fillStyle = line; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { for (const [dx, dy] of [[8, 8], [w / n - 8, 8], [8, h / n - 8], [w / n - 8, h / n - 8]]) { g.beginPath(); g.arc(i * w / n + dx, j * h / n + dy, 2.2, 0, TAU); g.fill(); } }
  });
}
function radialTex(size, stops) {
  const t = canvasTex(size, size, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    stops.forEach(s => gr.addColorStop(s[0], s[1]));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// ---------- Polyfill de CapsuleGeometry (r128 no la trae) ----------
if (!THREE.CapsuleGeometry) {
  THREE.CapsuleGeometry = class extends THREE.LatheGeometry {
    constructor(radius = 1, length = 1, capSeg = 4, radSeg = 8) {
      const pts = [];
      for (let i = 0; i <= capSeg; i++) { const a = -Math.PI / 2 + (i / capSeg) * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * radius + 0.0001, Math.sin(a) * radius - length / 2)); }
      for (let i = 0; i <= capSeg; i++) { const a = (i / capSeg) * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * radius + 0.0001, Math.sin(a) * radius + length / 2)); }
      super(pts, radSeg);
    }
  };
}

// ---------- misc ----------
const $ = (id) => document.getElementById(id);
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function disposeObj(o) {
  o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) { (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture && !m[k].userData.keep) m[k].dispose(); m.dispose(); }); } });
}
// merge de geometrías simples (posición, normal, color por vértice) para reducir draw calls
function mergeGeos(list) {
  // list: [{geo, matrix?, color?}]
  let vc = 0, ic = 0;
  const gs = list.map(it => { const g = it.geo.index ? it.geo : it.geo; return g; });
  gs.forEach(g => { vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; });
  const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), col = new Float32Array(vc * 3), uv = new Float32Array(vc * 2);
  const idx = new Uint32Array(ic);
  let vo = 0, io = 0;
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  list.forEach((it, k) => {
    const g = gs[k], m = it.matrix || new THREE.Matrix4(), c = it.color || new THREE.Color(1, 1, 1);
    nm.getNormalMatrix(m);
    const p = g.attributes.position, nn = g.attributes.normal, uu = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
      if (nn) { n.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = n.x; nor[(vo + i) * 3 + 1] = n.y; nor[(vo + i) * 3 + 2] = n.z; }
      col[(vo + i) * 3] = c.r; col[(vo + i) * 3 + 1] = c.g; col[(vo + i) * 3 + 2] = c.b;
      if (uu) { uv[(vo + i) * 2] = uu.getX(i); uv[(vo + i) * 2 + 1] = uu.getY(i); }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo;
    else for (let i = 0; i < p.count; i++) idx[io + i] = vo + i;
    vo += p.count; io += g.index ? g.index.count : p.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
