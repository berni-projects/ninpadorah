/* ============================================================
   NINPHADORAH — props.js
   Constructores procedurales de flora, rocas y arquitectura.
   Cada constructor devuelve una lista de "partes" {geo,m,color,glow}
   que luego se fusionan en geometrías por chunk.
   ============================================================ */
'use strict';

const Props = G.props = {};
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function mat4(pos, scl, rot) {
  _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0, 'YXZ'); _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(_v.set(pos[0], pos[1], pos[2]), _q, _s.set(scl ? scl[0] : 1, scl ? scl[1] : 1, scl ? scl[2] : 1));
}
// color con variación leve
function vary(c, rng, amt) { const k = (rng() - 0.5) * (amt || 0.15); const o = c.clone(); const hsl = {}; o.getHSL(hsl); o.setHSL(hsl.h + k * 0.15, clamp(hsl.s + k * 0.3, 0, 1), clamp(hsl.l * (1 + k), 0, 1)); return o; }
const GEO = {};
function geoCyl(rt, rb, h, seg) { const k = `c${rt.toFixed(2)}_${rb.toFixed(2)}_${h.toFixed(2)}_${seg}`; return GEO[k] || (GEO[k] = new THREE.CylinderGeometry(rt, rb, h, seg, 1)); }
function geoCone(r, h, seg) { return geoCyl(0.001, r, h, seg); }
function geoSph(r, wseg, hseg, ps, pl, ts, tl) { const k = `s${r.toFixed(2)}_${wseg}_${hseg}_${ps || 0}_${ts || 0}_${tl || 0}`; return GEO[k] || (GEO[k] = new THREE.SphereGeometry(r, wseg || 8, hseg || 6, ps || 0, pl || TAU, ts || 0, tl || Math.PI)); }
function geoIco(r, d) { const k = `i${r.toFixed(2)}_${d}`; return GEO[k] || (GEO[k] = new THREE.IcosahedronGeometry(r, d || 0)); }
function geoBox(w, h, d) { const k = `b${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`; return GEO[k] || (GEO[k] = new THREE.BoxGeometry(w, h, d)); }
function geoTor(r, t, a, b) { const k = `t${r.toFixed(2)}_${t.toFixed(2)}_${a}_${b}`; return GEO[k] || (GEO[k] = new THREE.TorusGeometry(r, t, a, b)); }
function geoPlane(w, h) { const k = `p${w.toFixed(2)}_${h.toFixed(2)}`; return GEO[k] || (GEO[k] = new THREE.PlaneGeometry(w, h)); }
function pt(geo, color, pos, scl, rot, glow) { return { geo, m: mat4(pos || [0, 0, 0], scl, rot), color, glow: glow || 0 }; }
G.pt = pt; G.geoCyl = geoCyl; G.geoSph = geoSph; G.geoBox = geoBox; G.geoCone = geoCone; G.geoIco = geoIco; G.geoTor = geoTor; G.geoPlane = geoPlane; G.vary = vary;

// ---------- FLORA ----------
const TREE_P = {
  tree:        { th: 5.0, tr: 0.28, kind: 'ball', cs: 2.0, n: 3 },
  bigTree:     { th: 34, tr: 2.4, kind: 'ball', cs: 11, n: 5, buttress: 1 },
  frostTree:   { th: 6, tr: 0.2, kind: 'cone', cs: 2.0, n: 4 },
  darkTree:    { th: 11, tr: 0.7, kind: 'bare', cs: 3, n: 5 },
  dwarfTree:   { th: 1.7, tr: 0.55, kind: 'flat', cs: 2.2, n: 1 },
  glowTree:    { th: 8, tr: 0.35, kind: 'ball', cs: 2.6, n: 4, glow: 1 },
  spiralTree:  { th: 9, tr: 0.3, kind: 'spiral', cs: 2.8, n: 1 },
  palm:        { th: 7, tr: 0.22, kind: 'palm', cs: 3, n: 1 },
  willow:      { th: 6, tr: 0.45, kind: 'droop', cs: 3.4, n: 1 },
  mangrove:    { th: 4.5, tr: 0.35, kind: 'roots', cs: 2.2, n: 2 },
  horizTree:   { th: 5, tr: 0.45, kind: 'horiz', cs: 2.4, n: 2 },
  bamboo:      { th: 9, tr: 0.09, kind: 'cane' },
  cane:        { th: 7, tr: 0.2, kind: 'cane' }
};
function treeParts(type, c, rng, sc) {
  const o = TREE_P[type]; const s = sc || 1; const parts = []; const [c1, c2] = [C(c[0]), C(c[1])];
  const th = o.th * (0.75 + rng() * 0.5) * s, tr = o.tr * (0.85 + rng() * 0.3) * s;
  if (o.kind === 'cane') {
    const n = 1 + (rng() * 3 | 0);
    for (let i = 0; i < n; i++) {
      const h = th * (0.7 + rng() * 0.5), a = rng() * TAU, d = i ? 0.25 * s : 0;
      parts.push(pt(geoCyl(tr * 0.7, tr, h, 6), vary(c1, rng, 0.1), [Math.cos(a) * d, h / 2, Math.sin(a) * d], null, [(rng() - 0.5) * 0.1, 0, (rng() - 0.5) * 0.1], 0));
      for (let k = 1; k < 4; k++) parts.push(pt(geoTor(tr * 1.05, tr * 0.35, 4, 8), c2, [Math.cos(a) * d, h * k / 4, Math.sin(a) * d], null, [Math.PI / 2, 0, 0], o.glow || (type === 'cane' ? 0.15 : 0)));
      if (type === 'bamboo') parts.push(pt(geoSph(tr * 4, 6, 4), c2, [Math.cos(a) * d, h, Math.sin(a) * d], [1, 0.4, 1]));
    }
    return parts;
  }
  const bend = (rng() - 0.5) * 0.25 * th * 0.2;
  if (type === 'spiralTree') {
    for (let i = 0; i < 9; i++) { const t = i / 9, a = t * 8, r = 0.1 + t * 0.55; parts.push(pt(geoCyl(tr * (1 - t * 0.6), tr * (1 - (t - 0.12) * 0.6), th / 9 * 1.2, 6), c1, [Math.cos(a) * r, th * t + th / 18, Math.sin(a) * r], null, [0, 0, 0])); }
  } else {
    parts.push(pt(geoCyl(tr * 0.62, tr, th * 0.55, 7), vary(c1, rng, 0.1), [0, th * 0.275, 0], null, [0, 0, 0], 0));
    parts.push(pt(geoCyl(tr * 0.32, tr * 0.62, th * 0.5, 6), vary(c1, rng, 0.1), [bend, th * 0.78, 0], null, [0, 0, bend * 0.08], 0));
  }
  if (o.buttress) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; parts.push(pt(geoCone(tr * 0.7, th * 0.3, 5), c1, [Math.cos(a) * tr * 1.15, th * 0.15, Math.sin(a) * tr * 1.15], null, [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5])); }
  const top = [bend, th * 0.98, 0], g = o.glow || 0;
  switch (o.kind) {
    case 'ball': for (let i = 0; i < o.n; i++) { const a = rng() * TAU, d = i ? o.cs * s * 0.45 : 0; parts.push(pt(geoIco(o.cs * s * (0.62 + rng() * 0.3), 1), vary(c2, rng, 0.2), [top[0] + Math.cos(a) * d, top[1] + (rng() - 0.3) * o.cs * s * 0.4, Math.sin(a) * d], [1, 0.8, 1], [rng(), rng(), 0], g * 0.35)); } break;
    case 'cone': for (let i = 0; i < o.n; i++) { const t = i / o.n; parts.push(pt(geoCone(o.cs * s * (1.15 - t * 0.7), th * 0.38, 7), vary(c2, rng, 0.1), [top[0], th * (0.4 + t * 0.55), 0], null, [0, rng(), 0], g * 0.3)); } break;
    case 'flat': parts.push(pt(geoSph(o.cs * s, 8, 5), vary(c2, rng, 0.2), [0, th * 1.0, 0], [1.3, 0.35, 1.3], null, 0)); break;
    case 'bare': for (let i = 0; i < 6; i++) { const a = rng() * TAU, l = th * (0.25 + rng() * 0.25); parts.push(pt(geoCyl(tr * 0.12, tr * 0.28, l, 5), c1, [Math.cos(a) * l * 0.25, th * (0.7 + rng() * 0.25), Math.sin(a) * l * 0.25], null, [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9])); } break;
    case 'spiral': parts.push(pt(geoSph(o.cs * s, 8, 6), c2, [0, th + 0.4, 0], [1, 0.7, 1], null, 0.1)); break;
    case 'palm': for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; parts.push(pt(geoBox(0.32 * s, 0.05 * s, 3.4 * s), vary(c2, rng, 0.15), [top[0] + Math.cos(a) * 1.4 * s, top[1] - 0.05 * s, Math.sin(a) * 1.4 * s], null, [0.45, -a + Math.PI / 2, 0])); } parts.push(pt(geoSph(0.18 * s, 6, 5), c1, [top[0], top[1] - 0.15, 0.15], null, null)); break;
    case 'droop': parts.push(pt(geoSph(o.cs * s, 8, 6), vary(c2, rng, 0.1), [0, th * 1.0, 0], [1, 0.5, 1], null, g * 0.3)); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rd = o.cs * s * 0.9; parts.push(pt(geoCyl(0.03 * s, 0.05 * s, th * (0.5 + rng() * 0.35), 3), c2, [Math.cos(a) * rd, th * 0.75, Math.sin(a) * rd], null, null, 0.5)); } break;
    case 'roots': for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; parts.push(pt(geoCyl(tr * 0.1, tr * 0.28, th * 0.9, 4), c1, [Math.cos(a) * th * 0.28, th * 0.3, Math.sin(a) * th * 0.28], null, [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55])); } parts.push(pt(geoIco(o.cs * s, 1), c2, [0, th * 1.05, 0], [1.2, 0.6, 1.2])); break;
    case 'horiz': for (let i = 0; i < o.n; i++) { parts.push(pt(geoCyl(tr * 0.3, tr * 0.5, th * 0.8, 6), c1, [th * 0.25, th * 0.4 + i, 0], null, [0, 0, Math.PI / 2 - 0.15])); parts.push(pt(geoIco(o.cs * s * 0.7, 1), vary(c2, rng, 0.2), [th * 0.65, th * 0.42 + i, 0])); } break;
  }
  return parts;
}
function mushParts(c, rng, sc, glow, kind) {
  const s = sc || 1, [c1, c2] = [C(c[0]), C(c[1])], parts = [], h = (kind === 'giant' ? 28 : kind === 'black' ? 3.2 : 1.8) * s * (0.7 + rng() * 0.6), r = h * (kind === 'giant' ? 0.46 : 0.5);
  parts.push(pt(geoCyl(r * 0.28, r * 0.38, h, 7), kind === 'black' ? c1 : C('#e8dcc8'), [0, h / 2, 0], null, [(rng() - 0.5) * 0.1, 0, (rng() - 0.5) * 0.1], 0));
  parts.push(pt(geoSph(r, 10, 6), vary(c1, rng, 0.2), [0, h, 0], [1, 0.55, 1], null, kind === 'giant' ? 0.25 : (glow || 0) * 0.5));
  parts.push(pt(geoCyl(r * 0.95, r * 0.15, h * 0.05, 12), c2, [0, h * 0.995, 0], null, null, glow ? glow * 0.9 : 0));
  const dots = kind === 'giant' ? 14 : 5;
  for (let i = 0; i < dots; i++) { const a = rng() * TAU, d = rng() * r * 0.7, y = h + Math.sqrt(Math.max(0, r * r - d * d)) * 0.5; parts.push(pt(geoSph(r * 0.1, 5, 4), c2, [Math.cos(a) * d, y, Math.sin(a) * d], [1, 0.5, 1], null, glow || 0.4)); }
  if (kind === 'giant') { parts.push(pt(geoTor(r * 0.9, r * 0.05, 5, 22), c2, [0, h * 0.98, 0], null, [Math.PI / 2, 0, 0], 1.0)); }
  return parts;
}
function spireParts(c, rng, sc, glow) {
  const s = sc || 1, [c1, c2] = [C(c[0]), C(c[1])], parts = [], n = 2 + (rng() * 4 | 0);
  for (let i = 0; i < n; i++) {
    const a = rng() * TAU, d = i ? 0.5 + rng() * 1.4 : 0, h = (i ? 1.5 + rng() * 3.5 : 3.5 + rng() * 5) * s, r = (0.28 + rng() * 0.3) * s, tilt = i ? 0.2 + rng() * 0.5 : 0.05;
    const x = Math.cos(a) * d * s, z = Math.sin(a) * d * s;
    parts.push(pt(geoCyl(r * 0.85, r, h * 0.85, 6), vary(c1, rng, 0.15), [x, h * 0.42, z], null, [Math.sin(a) * tilt, a, -Math.cos(a) * tilt], glow ? glow * 0.55 : 0));
    parts.push(pt(geoCone(r * 0.85, h * 0.3, 6), vary(c2, rng, 0.1), [x + Math.sin(a) * tilt * h * 0.4, h * 0.95, z - Math.cos(a) * tilt * h * 0.4 * 0.0], null, [Math.sin(a) * tilt, a, -Math.cos(a) * tilt], glow ? glow * 1.2 : 0));
  }
  return parts;
}
function grassParts(c, rng, sc, tall) {
  const s = sc || 1, [c1, c2] = [C(c[0]), C(c[1])], parts = [], n = tall ? 5 : 7;
  for (let i = 0; i < n; i++) { const a = rng() * TAU, d = rng() * 0.35 * s, h = (tall ? 1.4 : 0.7) * s * (0.6 + rng() * 0.8); parts.push(pt(geoCone(0.07 * s, h, 3), rng() < 0.5 ? c1 : c2, [Math.cos(a) * d, h / 2, Math.sin(a) * d], null, [(rng() - 0.5) * 0.35, 0, (rng() - 0.5) * 0.35], 0)); }
  return parts;
}
function flowerParts(c, rng, sc, glow, kind) {
  const s = sc || 1, [c1, c2] = [C(c[0]), C(c[1])], parts = [];
  const h = (kind === 'carn' ? 4.2 : kind === 'sun' ? 2.0 : 1.0) * s * (0.8 + rng() * 0.5), R = (kind === 'carn' ? 2.8 : kind === 'sun' ? 0.55 : 0.28) * s;
  parts.push(pt(geoCyl(0.03 * s, 0.05 * s * (kind === 'carn' ? 3 : 1), h, 5), C('#2f6a2f'), [0, h / 2, 0], null, [(rng() - 0.5) * 0.15, 0, 0]));
  if (kind === 'carn') {
    parts.push(pt(geoSph(R * 0.7, 10, 8), c1, [0, h + R * 0.25, 0], [1, 0.9, 1], null, glow * 0.3));
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; parts.push(pt(geoCone(R * 0.2, R * 1.4, 4), c1, [Math.cos(a) * R * 0.6, h + R * 0.8, Math.sin(a) * R * 0.6], null, [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55])); parts.push(pt(geoCone(0.05 * s, 0.35 * s, 3), c2, [Math.cos(a) * R * 0.45, h + R * 0.5, Math.sin(a) * R * 0.45], null, [Math.PI, 0, 0])); }
    return parts;
  }
  const np = kind === 'bell' ? 0 : 7;
  if (kind === 'bell') parts.push(pt(geoCyl(R * 0.25, R, R * 1.4, 8), c1, [0, h + R * 0.2, 0], null, [Math.PI, 0, 0], glow));
  for (let i = 0; i < np; i++) { const a = i / np * TAU; parts.push(pt(geoSph(R * 0.5, 5, 4), vary(c1, rng, 0.1), [Math.cos(a) * R * 0.75, h, Math.sin(a) * R * 0.75], [1, 0.25, 0.6], [0, -a, 0], glow ? glow * 0.8 : 0)); }
  parts.push(pt(geoSph(R * 0.38, 6, 5), c2, [0, h + 0.02, 0], [1, 0.6, 1], null, glow ? 1 : 0));
  if (kind === 'sun') parts[parts.length - 1].color = C('#1a1208');
  if (kind === 'para') { parts.push(pt(geoSph(R * 1.8, 8, 4, 0, TAU, 0, 1.6), c1, [0, h + 0.8 * s, 0], [1, 0.45, 1], null, glow * 0.5)); }
  return parts;
}
function rockParts(c, rng, sc) {
  const s = sc || 1, c1 = C(c[0]), c2 = C(c[1]), parts = [], n = 1 + (rng() * 3 | 0);
  for (let i = 0; i < n; i++) {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const f = 0.72 + Math.abs(Math.sin(k * 12.9898 + i * 7.1 + rng() * 2)) * 0.5; p.setXYZ(k, p.getX(k) * f, p.getY(k) * f, p.getZ(k) * f); }
    g.computeVertexNormals();
    const r = (0.7 + rng() * 1.6) * s * (i ? 0.55 : 1), a = rng() * TAU, d = i ? r * 1.2 : 0;
    parts.push(pt(g, vary(rng() < 0.7 ? c1 : c2, rng, 0.25), [Math.cos(a) * d, r * 0.35, Math.sin(a) * d], [r, r * (0.55 + rng() * 0.4), r * (0.8 + rng() * 0.4)], [rng() * 6, rng() * 6, 0], 0));
  }
  return parts;
}
// Constructores por tipo ----------------------------------------------------
Props.flora = function (type, cols, rng, sc, glow) {
  const g = glow || 0, s = sc || 1, c = cols;
  switch (type) {
    case 'tree': case 'bigTree': case 'frostTree': case 'darkTree': case 'dwarfTree': case 'glowTree': case 'spiralTree': case 'palm': case 'willow': case 'mangrove': case 'horizTree': case 'bamboo': case 'cane':
      return treeParts(type, c, rng, s * (type === 'glowTree' ? 1 : 1));
    case 'glassTree': {
      const parts = [], c1 = C(c[0]), c2 = C(c[1]), h = 9 * s * (0.7 + rng() * 0.6);
      parts.push(pt(geoCyl(0.12 * s, 0.22 * s, h, 5), c1, [0, h / 2, 0], null, null, g * 0.55));
      for (let i = 0; i < 12; i++) { const t = 0.35 + i / 12 * 0.65, a = i * 2.4, l = (1 - t) * 3 * s + 0.6; parts.push(pt(geoBox(0.04 * s, 0.9 * s, 0.28 * s), vary(c2, rng, 0.1), [Math.cos(a) * l * 0.5, h * t, Math.sin(a) * l * 0.5], null, [0.5, -a, 0.2], g * 0.9)); }
      return parts;
    }
    case 'metalFern': case 'fern': {
      const parts = [], c1 = C(c[0]), c2 = C(c[1]), n = 7;
      for (let i = 0; i < n; i++) { const a = i / n * TAU + rng() * 0.3, l = (1.6 + rng()) * s; parts.push(pt(geoBox(0.2 * s, 0.025 * s, l), vary(i % 2 ? c1 : c2, rng, 0.12), [Math.cos(a) * l * 0.4, 0.5 * s + l * 0.12, Math.sin(a) * l * 0.4], null, [-0.7 + rng() * 0.2, -a + Math.PI / 2 * 0 + Math.PI / 2, 0], type === 'metalFern' ? 0.08 : 0)); }
      return parts;
    }
    case 'crystalSpire': return spireParts(c, rng, s, g);
    case 'saltCrystal': { const p = spireParts(c, rng, s * 0.8, 0); p.forEach(x => x.color = x.color.clone().multiplyScalar(1.2)); return p; }
    case 'mirrorShard': { const parts = [], c1 = C(c[0]), n = 2 + (rng() * 2 | 0); for (let i = 0; i < n; i++) { const h = (2 + rng() * 3) * s; parts.push(pt(geoBox(0.1 * s, h, 1.3 * s * (0.6 + rng() * 0.5)), c1.clone().multiplyScalar(1.3), [(rng() - 0.5) * 1.3, h * 0.5, (rng() - 0.5) * 1.3], null, [(rng() - 0.5) * 0.4, rng() * 6, (rng() - 0.5) * 0.4], 0.12)); } return parts; }
    case 'mushroom': return mushParts(c, rng, s, g, 'small');
    case 'giantMushroom': return mushParts(c, rng, s, g, 'giant');
    case 'blackMushroom': return mushParts(c, rng, s, g, 'black');
    case 'cactus': {
      const parts = [], c1 = C(c[0]), c2 = C(c[1]), h = 3.2 * s * (0.7 + rng() * 0.7);
      parts.push(pt(geoCyl(0.28 * s, 0.34 * s, h, 7), c1, [0, h / 2, 0], null, null, g * 0.1)); parts.push(pt(geoSph(0.28 * s, 7, 5), c1, [0, h, 0]));
      const na = 1 + (rng() * 3 | 0); for (let i = 0; i < na; i++) { const a = rng() * TAU, y = h * (0.35 + rng() * 0.4), ah = h * 0.35; parts.push(pt(geoCyl(0.14 * s, 0.17 * s, 0.8 * s, 6), c1, [Math.cos(a) * 0.6 * s, y, Math.sin(a) * 0.6 * s], null, [0, 0, 0], 0)); parts.push(pt(geoCyl(0.14 * s, 0.14 * s, ah, 6), c1, [Math.cos(a) * 0.85 * s, y + ah / 2 + 0.1, Math.sin(a) * 0.85 * s])); }
      for (let i = 0; i < 6; i++) parts.push(pt(geoCone(0.03 * s, 0.25 * s, 3), c2, [(rng() - 0.5) * 0.4 * s, h * (0.15 + rng() * 0.8), (rng() - 0.5) * 0.4 * s], null, [rng(), rng(), rng()], g * 0.3));
      return parts;
    }
    case 'thornShrub': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); for (let i = 0; i < 12; i++) { const a = rng() * TAU, h = (0.8 + rng() * 1.2) * s; parts.push(pt(geoCone(0.07 * s, h, 3), rng() < 0.4 ? c2 : c1, [Math.cos(a) * 0.3 * s, h * 0.45, Math.sin(a) * 0.3 * s], null, [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9])); } return parts; }
    case 'bulb': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); parts.push(pt(geoSph(0.4 * s, 8, 6), c1, [0, 0.3 * s, 0], [1, 0.8, 1], null, g * 0.6)); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; parts.push(pt(geoCone(0.08 * s, 0.6 * s, 4), c2, [Math.cos(a) * 0.35 * s, 0.35 * s, Math.sin(a) * 0.35 * s], null, [Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8], g)); } return parts; }
    case 'boulder': return rockParts(c, rng, s);
    case 'lichen': case 'mossPatch': case 'mold': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); const n = type === 'mold' ? 3 : 4; for (let i = 0; i < n; i++) { const a = rng() * TAU, d = rng() * 0.8 * s; parts.push(pt(geoSph((0.35 + rng() * 0.5) * s, 6, 4), rng() < 0.5 ? c1 : c2, [Math.cos(a) * d, 0.05, Math.sin(a) * d], [1, 0.22, 1], null, g * 0.8)); } if (type === 'mold') parts.push(pt(geoSph(0.5 * s, 6, 5), c2, [0, 0.4 * s, 0], [1, 1.2, 1], null, g)); return parts; }
    case 'creeper': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); for (let i = 0; i < 4; i++) { const a = i * 1.6 + rng(); parts.push(pt(geoBox(0.07 * s, 0.05 * s, 1.5 * s), c1, [Math.cos(a) * 0.5 * s, 0.05, Math.sin(a) * 0.5 * s], null, [0, -a + Math.PI / 2, 0])); parts.push(pt(geoSph(0.12 * s, 5, 4), c2, [Math.cos(a) * 1.2 * s, 0.1, Math.sin(a) * 1.2 * s], [1, 0.6, 1])); } return parts; }
    case 'tallGrass': return grassParts(c, rng, s, true);
    case 'reed': return grassParts(c, rng, s, true);
    case 'flower': return flowerParts(c, rng, s, g, 'simple');
    case 'carnFlower': return flowerParts(c, rng, s, g, 'carn');
    case 'glowFlower': return flowerParts(c, rng, s, 1, 'bell');
    case 'sunflowerBlack': return flowerParts(c, rng, s, 0, 'sun');
    case 'paleFlower': return flowerParts(c, rng, s, g, 'simple');
    case 'eclipseFlower': return flowerParts(c, rng, s, g, 'bell');
    case 'parachuteFlower': return flowerParts(c, rng, s, g, 'para');
    case 'flowerFloat': { const p = flowerParts(c, rng, s, g, 'simple'); p.forEach(x => { x.m.elements[13] += 1.5 * s; }); return p; }
    case 'lilypad': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); parts.push(pt(geoCyl(1.8 * s, 1.8 * s, 0.06, 14), c1, [0, 0.05, 0])); if (rng() < 0.6) parts.push(pt(geoSph(0.25 * s, 6, 5), c2, [0.3, 0.3, 0.2], [1, 0.8, 1], null, 0.4)); return parts; }
    case 'kelp': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); const h = 14 * s * (0.6 + rng() * 0.8); for (let i = 0; i < 4; i++) { const a = rng() * TAU; for (let k = 0; k < 6; k++) { const t = k / 6; parts.push(pt(geoBox(0.35 * s * (1 - t * 0.5), h / 6, 0.05 * s), k % 2 ? c1 : c2, [Math.cos(a) * 0.3 + Math.sin(t * 5 + i) * 0.4, h * t + h / 12, Math.sin(a) * 0.3], null, [0, a, Math.sin(t * 4 + i) * 0.2], g * 0.9)); } } return parts; }
    case 'coralBush': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); for (let i = 0; i < 7; i++) { const a = rng() * TAU, h = (0.8 + rng() * 1.6) * s; parts.push(pt(geoCyl(0.07 * s, 0.14 * s, h, 5), rng() < 0.5 ? c1 : c2, [Math.cos(a) * 0.4 * s, h * 0.45, Math.sin(a) * 0.4 * s], null, [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5])); parts.push(pt(geoSph(0.14 * s, 5, 4), c2, [Math.cos(a) * 0.4 * s + Math.sin(a) * 0.4, h * 0.95, Math.sin(a) * 0.4 * s], null, null, 0.2)); } return parts; }
    case 'vine': case 'hangVine': case 'silverIvy': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); const L = (type === 'hangVine' ? 7 : 2.2) * s; for (let i = 0; i < 5; i++) { const a = rng() * TAU; parts.push(pt(geoCyl(0.03 * s, 0.05 * s, L * (0.5 + rng() * 0.7), 4), c1, [Math.cos(a) * 0.4 * s, L * 0.35, Math.sin(a) * 0.4 * s], null, [(rng() - 0.5) * 0.4, 0, (rng() - 0.5) * 0.4])); for (let k = 0; k < 4; k++) parts.push(pt(geoSph(0.12 * s, 5, 4), c2, [Math.cos(a) * 0.4 * s + (rng() - 0.5) * 0.3, L * 0.1 + k * L * 0.18, Math.sin(a) * 0.4 * s + (rng() - 0.5) * 0.3], [1, 0.4, 1], null, g * 0.3)); } return parts; }
    case 'cableVine': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); for (let i = 0; i < 4; i++) { const a = rng() * TAU, h = (2 + rng() * 3) * s; parts.push(pt(geoCyl(0.05 * s, 0.08 * s, h, 5), c1, [Math.cos(a) * 0.5 * s, h / 2, Math.sin(a) * 0.5 * s], null, [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35])); parts.push(pt(geoBox(0.5 * s, 0.03, 0.9 * s), c2, [Math.cos(a) * 0.5 * s, h + 0.1, Math.sin(a) * 0.5 * s], null, [0.2, a, 0], g)); } return parts; }
    case 'scrapPile': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); for (let i = 0; i < 7; i++) parts.push(pt(geoBox((0.4 + rng()) * s, (0.2 + rng() * 0.6) * s, (0.4 + rng()) * s), rng() < 0.6 ? c1 : c2, [(rng() - 0.5) * 2 * s, 0.3 * s + rng() * 0.7 * s, (rng() - 0.5) * 2 * s], null, [rng() * 3, rng() * 3, rng() * 3], 0)); if (rng() < 0.4) parts.push(pt(geoBox(0.1, 0.1, 0.1), C('#ff3ad2'), [0, 1.1 * s, 0], null, null, 1.5)); return parts; }
    case 'sporeCloud': { const parts = [], c1 = C(c[0]); for (let i = 0; i < 5; i++) parts.push(pt(geoSph((0.5 + rng() * 0.7) * s, 6, 5), vary(c1, rng, 0.2), [(rng() - 0.5) * 2 * s, 3 + rng() * 2, (rng() - 0.5) * 2 * s], null, null, 0.25)); return parts; }
    case 'ruinColumn': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); const h = (6 + rng() * 14) * s, r = (0.7 + rng() * 0.5) * s; parts.push(pt(geoCyl(r, r * 1.1, h, 10), c1, [0, h / 2, 0], null, [(rng() - 0.5) * 0.08, 0, (rng() - 0.5) * 0.08])); parts.push(pt(geoBox(r * 2.6, r * 0.4, r * 2.6), c2, [0, h, 0])); parts.push(pt(geoBox(r * 2.4, r * 0.5, r * 2.4), c2, [0, r * 0.25, 0])); if (rng() < 0.5) parts.push(pt(geoCyl(r, r, h * 0.35, 10), c1, [r * 2.2, h * 0.1, 0], null, [0, 0, Math.PI / 2 - 0.1])); return parts; }
    case 'halophyte': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); for (let i = 0; i < 6; i++) { const a = rng() * TAU, h = (0.5 + rng() * 0.6) * s; parts.push(pt(geoBox(0.08 * s, h, 0.2 * s), c1, [Math.cos(a) * 0.25 * s, h / 2, Math.sin(a) * 0.25 * s], null, [Math.sin(a) * 0.4, a, 0])); parts.push(pt(geoSph(0.09 * s, 6, 5), c2, [Math.cos(a) * 0.3 * s + Math.sin(a) * 0.1, h, Math.sin(a) * 0.3 * s], null, null, 0.35)); } return parts; }
    case 'glowWorm': { const parts = [], c1 = C(c[0]); for (let i = 0; i < 6; i++) { const a = rng() * TAU, h = 1.5 + rng() * 2.5; parts.push(pt(geoCyl(0.012, 0.012, h, 3), c1, [Math.cos(a) * 0.4, 3.2 - h / 2 + 0.5, Math.sin(a) * 0.4], null, null, 1.5)); parts.push(pt(geoSph(0.05, 5, 4), c1, [Math.cos(a) * 0.4, 3.7 - h, Math.sin(a) * 0.4], null, null, 3)); } parts.push(pt(geoBox(1.6, 0.18, 1.6), C('#101018'), [0, 3.7, 0])); return parts; }
    case 'blackPlant': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); for (let i = 0; i < 7; i++) { const a = rng() * TAU, h = (0.8 + rng() * 1.4) * s; parts.push(pt(geoCone(0.1 * s, h, 4), rng() < 0.5 ? c1 : c2, [Math.cos(a) * 0.3 * s, h / 2, Math.sin(a) * 0.3 * s], [1, 1, 0.4], [Math.sin(a) * 0.5, a, -Math.cos(a) * 0.5])); } return parts; }
    // dimensiones
    case 'cloudPuff': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); for (let i = 0; i < 6; i++) parts.push(pt(geoIco((1.2 + rng() * 2.2) * s, 1), i % 2 ? c1 : c2, [(rng() - 0.5) * 5 * s, 0.8 + rng() * 1.6, (rng() - 0.5) * 5 * s], [1, 0.65, 1], [rng(), rng(), 0], 0.08)); return parts; }
    case 'lightColumn': { const parts = [], c1 = C(c[0]), c2 = C(c[1]), h = (10 + rng() * 18) * s; parts.push(pt(geoCyl(0.9 * s, 1.1 * s, h, 12), c1, [0, h / 2, 0], null, null, 0.05)); parts.push(pt(geoBox(2.8 * s, 0.6 * s, 2.8 * s), c2, [0, h, 0], null, null, 0.3)); parts.push(pt(geoBox(2.6 * s, 0.7 * s, 2.6 * s), c2, [0, 0.3 * s, 0], null, null, 0.1)); parts.push(pt(geoTor(1.3 * s, 0.06 * s, 5, 24), C('#fff2a0'), [0, h + 1.5 * s, 0], null, [Math.PI / 2, 0, 0], 2.0)); return parts; }
    case 'floatRuin': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); parts.push(pt(geoBox(6 * s, 0.8 * s, 6 * s), c1, [0, 14 * s, 0], null, [0.05, rng(), 0.05], 0.05)); for (let i = 0; i < 4; i++) parts.push(pt(geoCyl(0.4 * s, 0.5 * s, 4 * s, 8), c2, [(i % 2 ? 2 : -2) * s, 16.4 * s, (i > 1 ? 2 : -2) * s], null, null, 0.1)); parts.push(pt(geoCone(1.8 * s, 3.5 * s, 6), c1, [0, 11.4 * s, 0], null, [Math.PI, 0, 0])); return parts; }
    case 'volcano': { const parts = [], c1 = C(c[0]), c2 = C(c[1]), h = (60 + rng() * 70) * s; parts.push(pt(geoCyl(h * 0.08, h * 0.9, h, 10), c1, [0, h / 2, 0])); parts.push(pt(geoCyl(h * 0.07, h * 0.07, 4, 10), c2, [0, h + 0.5, 0], null, null, 3.0)); return parts; }
    case 'obelisk': { const parts = [], c1 = C(c[0]), c2 = C(c[1]), h = (14 + rng() * 22) * s; parts.push(pt(geoCyl(0.9 * s, 1.5 * s, h, 4), c1, [0, h / 2, 0], null, [0, rng(), 0])); parts.push(pt(geoCone(0.9 * s, 3 * s, 4), c2, [0, h + 1.5 * s, 0], null, null, 1.2)); return parts; }
    case 'truffula': { const parts = [], c1 = C(c[0]), c2 = C(c[1]), h = (8 + rng() * 9) * s; for (let i = 0; i < 6; i++) { const t = i / 6, sx = Math.sin(t * 3 + rng()) * 0.8; parts.push(pt(geoCyl(0.2 * s * (1 - t * 0.5), 0.26 * s * (1 - t * 0.4), h / 6 * 1.2, 6), c1, [sx * t * s, h * t + h / 12, Math.cos(t * 4) * 0.5 * t * s])); } parts.push(pt(geoSph(2.1 * s, 8, 6), c2, [Math.sin(1.0) * 0.8 * s, h + 1.5 * s, 0.2], [1, 1.2, 1])); parts.push(pt(geoSph(0.5 * s, 6, 5), C('#ff4a8a'), [0.8 * s, h + 3.4 * s, 0.2], null, null, 0.3)); return parts; }
    case 'candyPlant': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); const h = (2.5 + rng() * 3) * s; for (let i = 0; i < 6; i++) { const t = i / 6, a = t * 9; parts.push(pt(geoCyl(0.14 * s, 0.16 * s, h / 6 * 1.1, 6), i % 2 ? c1 : c2, [Math.cos(a) * 0.25 * s, h * t + h / 12, Math.sin(a) * 0.25 * s])); } parts.push(pt(geoSph(0.6 * s, 8, 6), c2, [0, h + 0.4 * s, 0], [1, 0.9, 1], null, 0.3)); return parts; }
    case 'trashPile': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); for (let i = 0; i < 12; i++) parts.push(pt(geoBox((0.4 + rng() * 1.2) * s, (0.3 + rng() * 0.9) * s, (0.4 + rng() * 1.2) * s), rng() < 0.5 ? c1 : c2, [(rng() - 0.5) * 3.2 * s, 0.4 * s + rng() * s, (rng() - 0.5) * 3.2 * s], null, [rng() * 3, rng() * 3, rng() * 3], rng() < 0.12 ? 1.2 : 0)); return parts; }
    case 'glitchBlock': { const parts = [], c1 = C(c[0]), c2 = C(c[1]), n = 3 + (rng() * 5 | 0); for (let i = 0; i < n; i++) { const w = 1 + rng() * 5, h = 1 + rng() * 9; parts.push(pt(geoBox(w * s, h * s, w * s * (0.5 + rng())), rng() < 0.3 ? c2 : c1, [(rng() - 0.5) * 6 * s, h * s / 2 + rng() * 3, (rng() - 0.5) * 6 * s], null, [0, rng() * 0.5, 0], rng() < 0.3 ? 1.0 : 0.1)); } return parts; }
    case 'signPost': { const parts = [], c1 = C(c[0]), c2 = C(c[1]); parts.push(pt(geoCyl(0.1, 0.12, 6, 6), c1, [0, 3, 0])); parts.push(pt(geoBox(4.4, 1.6, 0.2), c2, [0, 6.4, 0], null, null, 0.8)); return parts; }
    case 'starFlower': { const parts = [], c1 = C(c[0]), c2 = C(c[1]), h = 1.2 * s; parts.push(pt(geoCyl(0.04 * s, 0.06 * s, h, 5), C('#fff'), [0, h / 2, 0])); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; parts.push(pt(geoCone(0.2 * s, 0.7 * s, 4), c1, [Math.cos(a) * 0.35 * s, h + Math.sin(a) * 0.35 * s * 0, Math.sin(a) * 0.35 * s], null, [Math.PI / 2, 0, -a + Math.PI / 2], 0.6)); } parts.push(pt(geoSph(0.2 * s, 6, 5), c2, [0, h, 0], null, null, 1)); return parts; }
    default: return rockParts(c, rng, s);
  }
};

// ---------- ARQUITECTURA ----------
// devuelve { parts, radius, door:[x,z], height } en el origen local (+z frente). door: posición de la puerta relativa.
Props.building = function (kind, cols, rng, glowCol, sc) {
  const s = sc || 1, c1 = C(cols[0]), c2 = C(cols[1]), gc = C(glowCol), parts = [];
  const wall = (w, h, d, x, y, z, c, g) => parts.push(pt(geoBox(w, h, d), c || c1, [x, y, z], null, null, g || 0));
  const win = (x, y, z, rotY, w, h) => parts.push(pt(geoBox(w || 0.7, h || 0.9, 0.08), gc.clone().multiplyScalar(1), [x, y, z], null, [0, rotY || 0, 0], 1.6));
  const door = (z, h) => parts.push(pt(geoBox(1.3, h || 2.3, 0.1), c2.clone().multiplyScalar(0.5), [0, (h || 2.3) / 2, z], null, null, 0));
  let radius = 6 * s, doorZ = 4 * s, height = 6 * s;
  switch (kind) {
    case 'spire': { // aguja helicoidal de obsidiana blanca
      const H = (22 + rng() * 22) * s; radius = 5 * s; doorZ = 4.2 * s; height = H;
      const n = 12; for (let i = 0; i < n; i++) { const t = i / n, w = (5.2 - t * 3.6) * s; parts.push(pt(geoBox(w, H / n * 1.02, w), vary(c1, rng, 0.06), [0, H * t + H / n / 2, 0], null, [0, t * 2.6, 0], 0)); parts.push(pt(geoBox(w * 1.03, 0.14 * s, w * 1.03), gc, [0, H * t, 0], null, [0, t * 2.6, 0], 1.6)); }
      parts.push(pt(geoCone(1.4 * s, 5 * s, 4), vary(c1, rng, 0.06), [0, H + 2.2 * s, 0], null, [0, 2.6, 0], 0.3)); parts.push(pt(geoSph(0.5 * s, 8, 6), gc, [0, H + 5 * s, 0], null, null, 3));
      door(4.2 * s); parts.push(pt(geoBox(2.6 * s, 0.1, 2 * s), gc, [0, 0.06, 4.2 * s], null, null, 0.8)); break; }
    case 'coral': { radius = 8 * s; doorZ = 7 * s; height = 8 * s; parts.push(pt(geoSph(7 * s, 14, 8, 0, TAU, 0, Math.PI / 2), vary(c1, rng, 0.1), [0, 0, 0], [1, 0.8, 1])); parts.push(pt(geoCyl(7.4 * s, 7.8 * s, 0.7 * s, 16), c2, [0, 0.1, 0]));
      for (let i = 0; i < 12; i++) { const a = rng() * TAU, d = 2 + rng() * 5, r = (0.5 + rng() * 1.1) * s; parts.push(pt(geoSph(r, 6, 5), vary(i % 2 ? c1 : c2, rng, 0.2), [Math.cos(a) * d * s, 3.5 * s + rng() * 2, Math.sin(a) * d * s], [1, 1.5, 1], null, 0.15)); }
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; parts.push(pt(geoCyl(0.28 * s, 0.4 * s, 4 * s, 6), c2, [Math.cos(a) * 7.3 * s, 1.8 * s, Math.sin(a) * 7.3 * s], null, [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3], 0.3)); parts.push(pt(geoSph(0.4 * s, 6, 5), gc, [Math.cos(a) * 7.6 * s, 4 * s, Math.sin(a) * 7.6 * s], null, null, 2)); }
      parts.push(pt(geoBox(2.2 * s, 2.6 * s, 0.4 * s), gc, [0, 1.3 * s, 6.4 * s], null, null, 1.0)); break; }
    case 'bunker': { radius = 9 * s; doorZ = 6 * s; height = 5 * s; wall(12 * s, 3.4 * s, 10 * s, 0, 1.0 * s, 0, c1); wall(11 * s, 0.5 * s, 9 * s, 0, 3.0 * s, 0, c2); parts.push(pt(geoCyl(0.7 * s, 0.9 * s, 4 * s, 8), c2, [3.5 * s, 4 * s, -2 * s])); parts.push(pt(geoCyl(0.5 * s, 0.7 * s, 5 * s, 8), c2, [-3.5 * s, 4.5 * s, -2 * s])); parts.push(pt(geoSph(0.5 * s, 6, 5), gc, [3.5 * s, 6.1 * s, -2 * s], null, null, 2)); parts.push(pt(geoBox(2.6 * s, 2.6 * s, 0.5 * s), C('#554a46'), [0, 1.3 * s, 5.2 * s])); parts.push(pt(geoBox(2.2 * s, 0.15 * s, 0.6 * s), gc, [0, 2.5 * s, 5.5 * s], null, null, 1.5)); wall(0.3 * s, 3 * s, 8 * s, 4.5 * s, 1.6 * s, 0, gc, 0.5); break; }
    case 'canopy': { radius = 7 * s; doorZ = 4 * s; height = 24 * s; parts.push(pt(geoCyl(2.6 * s, 3.6 * s, 26 * s, 9), C('#5a4630'), [0, 13 * s, 0]));
      for (let i = 0; i < 12; i++) { const t = i / 12, a = t * 9; parts.push(pt(geoBox(2.4 * s, 0.25 * s, 1.0 * s), c2, [Math.cos(a) * 3.8 * s, 1 + t * 10 * s, Math.sin(a) * 3.8 * s], null, [0, -a, 0])); }
      parts.push(pt(geoCyl(4.8 * s, 4.8 * s, 0.4 * s, 12), c2, [0, 11.2 * s, 0])); parts.push(pt(geoCyl(3.4 * s, 3.4 * s, 2.8 * s, 10), c1, [0, 12.8 * s, 0])); parts.push(pt(geoSph(4.4 * s, 10, 6, 0, TAU, 0, Math.PI / 2), vary(c1, rng, 0.2), [0, 14 * s, 0], [1, 0.7, 1]));
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; parts.push(pt(geoCyl(0.05, 0.05, 7 * s, 3), C('#3a8a3a'), [Math.cos(a) * 4.7 * s, 8.5 * s, Math.sin(a) * 4.7 * s])); parts.push(pt(geoSph(0.18 * s, 5, 4), gc, [Math.cos(a) * 4.7 * s, 5 * s, Math.sin(a) * 4.7 * s], null, null, 1.5)); }
      door(4 * s); break; }
    case 'pyramid': case 'pyramidlow': { const low = kind === 'pyramidlow'; radius = 11 * s; doorZ = (low ? 9 : 8) * s; const H = (low ? 5.5 : 12) * s, B = (low ? 18 : 14) * s; height = H;
      for (let i = 0; i < 5; i++) { const t = i / 5, w = B * (1 - t * 0.85); parts.push(pt(geoBox(w, H / 5, w), vary(i % 2 ? c1 : c2, rng, 0.08), [0, H * t + H / 10 - (low ? 0 : 1), 0])); parts.push(pt(geoBox(w * 1.02, 0.12, w * 1.02), gc, [0, H * t + H / 5 - (low ? 0 : 1), 0], null, null, low ? 0.5 : 1.3)); }
      parts.push(pt(geoBox(2.2 * s, 2.6 * s, 0.4), c2.clone().multiplyScalar(0.4), [0, 1.3 * s, B * 0.5 * (low ? 0.97 : 0.97)])); if (!low) { parts.push(pt(geoCyl(0.2, 0.25, 9 * s, 6), c2, [B * 0.9, 4.5 * s, 3 * s])); parts.push(pt(geoBox(0.2, 4 * s, 3.4 * s), c1, [B * 0.9, 7 * s, 3 * s], null, [0, 0, 0.4])); parts.push(pt(geoTor(2.2 * s, 0.1, 4, 18), gc, [B * 0.9, 7 * s, 3 * s], null, [0, Math.PI / 2, 0], 1.5)); } break; }
    case 'igloo': { radius = 9 * s; doorZ = 9.5 * s; height = 6 * s; parts.push(pt(geoSph(7 * s, 14, 8, 0, TAU, 0, Math.PI / 2), c1, [0, 0, 0], [1, 0.85, 1], null, 0.05)); parts.push(pt(geoTor(7 * s, 0.35 * s, 5, 24), c2, [0, 0.4, 0], null, [Math.PI / 2, 0, 0])); parts.push(pt(geoCyl(2 * s, 2 * s, 5 * s, 10, 1, false, 0, Math.PI), c1, [0, 1.8 * s, 7.5 * s], [1, 1, 1], [Math.PI / 2, 0, 0]));
      parts.push(pt(geoSph(2.2 * s, 10, 6, 0, TAU, 0, Math.PI / 2), c1, [0, 0, 9.4 * s], [1, 0.9, 1])); parts.push(pt(geoBox(1.6 * s, 1.8 * s, 0.2), gc, [0, 0.9 * s, 11.2 * s], null, null, 1.0));
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; parts.push(pt(geoCyl(0.12 * s, 0.12 * s, 3 * s, 4), C('#7a5a3a'), [Math.cos(a) * 6.8 * s, 1.5 * s, Math.sin(a) * 6.8 * s], null, [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4])); } break; }
    case 'balloon': { radius = 6 * s; doorZ = 5 * s; height = 18 * s; wall(8 * s, 0.4 * s, 8 * s, 0, 0.2 * s, 0, c2); wall(5.4 * s, 3 * s, 5.4 * s, 0, 1.9 * s, 0, c1); parts.push(pt(geoCone(4.2 * s, 2.6 * s, 4), c2, [0, 4.8 * s, 0], null, [0, Math.PI / 4, 0])); door(2.7 * s); win(2.75 * s, 2 * s, 0, Math.PI / 2); win(-2.75 * s, 2 * s, 0, Math.PI / 2);
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, bx_ = Math.cos(a) * 3.2 * s, bz_ = Math.sin(a) * 3.2 * s; parts.push(pt(geoSph(2.6 * s, 10, 8), vary(i % 2 ? c1 : C('#e86a3a'), rng, 0.2), [bx_, 14 * s, bz_], [1, 1.25, 1], null, 0.08)); parts.push(pt(geoCyl(0.04, 0.04, 10.5 * s, 3), C('#3a2e22'), [bx_ * 0.8, 8.5 * s, bz_ * 0.8], null, [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12])); } break; }
    case 'skyscraper': { radius = 10 * s; doorZ = 8 * s; const H = (28 + rng() * 40) * s; height = H; const lv = 7; for (let i = 0; i < lv; i++) { const t = i / lv, w = (15 - t * 7 + (i % 2) * 1.5) * s, h = H / lv; wall(w, h, w * (0.8 + (i % 3) * 0.1), 0, h * (i + 0.5), 0, vary(i % 2 ? c1 : c2, rng, 0.15)); for (let k = 0; k < 6; k++) { const wy = h * (i + 0.5) + (rng() - 0.5) * h * 0.5; const side = (rng() * 4) | 0, ox = side === 0 ? w / 2 + 0.05 : side === 1 ? -w / 2 - 0.05 : (rng() - 0.5) * w * 0.8, oz = side === 2 ? w * 0.4 + 0.05 : side === 3 ? -w * 0.4 - 0.05 : (rng() - 0.5) * w * 0.7; parts.push(pt(geoBox(side < 2 ? 0.1 : 1.2, 0.5, side < 2 ? 1.2 : 0.1), rng() < 0.7 ? gc : C('#ff9a3a'), [ox, wy, oz], null, null, 1.6)); } }
      parts.push(pt(geoCyl(0.3, 0.3, 9 * s, 5), C('#2a2a2a'), [2 * s, H + 4 * s, 2 * s])); parts.push(pt(geoSph(0.4, 6, 5), C('#ff3a3a'), [2 * s, H + 8.5 * s, 2 * s], null, null, 2)); parts.push(pt(geoBox(3 * s, 3 * s, 0.3), c2.clone().multiplyScalar(0.4), [0, 1.5 * s, 6.2 * s])); parts.push(pt(geoCyl(0.7, 0.7, 14 * s, 6), C('#3a3030'), [-8 * s, 7 * s, 4 * s], null, [0, 0, 0.2])); break; }
    case 'windwall': { radius = 10 * s; doorZ = 7 * s; height = 11 * s; for (let i = 0; i < 4; i++) { const w = (16 - i * 3.5) * s; wall(w, 2.6 * s, 6 * s - i * 0.8 * s, 0, 1.3 * s + i * 2.6 * s, 0, i % 2 ? c1 : c2); parts.push(pt(geoBox(w * 1.01, 0.18 * s, 6 * s - i * 0.8 * s + 0.1, 0), gc, [0, 2.6 * s * (i + 1), 0], null, null, 0.7)); } parts.push(pt(geoCyl(0.18 * s, 0.22 * s, 6 * s, 6), C('#3a3a40'), [0, 13 * s, 0])); for (let k = 0; k < 3; k++) parts.push(pt(geoBox(0.2 * s, 3.8 * s, 0.7 * s), c2, [0, 14 * s, 0], null, [k * 2.1, 0, 0])); door(3.2 * s); break; }
    case 'stilt': { radius = 6 * s; doorZ = 5 * s; height = 8 * s; const lift = 3.2 * s; for (const [x, z] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) parts.push(pt(geoCyl(0.22 * s, 0.4 * s, lift + 2 * s, 6), C('#4a3a2a'), [x * s, (lift - 2 * s) / 2 + 0.5, z * s])); wall(7.4 * s, 0.35 * s, 7.4 * s, 0, lift, 0, c2); wall(5.6 * s, 3 * s, 5.6 * s, 0, lift + 1.7 * s, 0, c1); parts.push(pt(geoCone(4.6 * s, 3 * s, 4), c2, [0, lift + 4.6 * s, 0], null, [0, Math.PI / 4, 0])); win(2.82 * s, lift + 1.9 * s, 0, Math.PI / 2); parts.push(pt(geoSph(0.3 * s, 6, 5), gc, [0, lift + 6.3 * s, 0], null, null, 2.4)); parts.push(pt(geoBox(1.6 * s, 0.1, 3.4 * s), c2, [0, lift * 0.5, 4.8 * s], null, [0.5, 0, 0])); door(2.8 * s); break; }
    case 'observatory': { radius = 7 * s; doorZ = 5 * s; const H = 20 * s; height = H; parts.push(pt(geoCyl(2.2 * s, 3.2 * s, H, 10), c1, [0, H / 2, 0], null, [0.1, 0, 0])); parts.push(pt(geoSph(3.4 * s, 12, 8, 0, TAU, 0, Math.PI / 2), c2, [0.9 * s, H - 0.5, 0], [1, 1, 1])); parts.push(pt(geoCyl(0.5 * s, 0.5 * s, 7 * s, 8), C('#2a2f3a'), [2.2 * s, H + 2.8 * s, 0], null, [0, 0, -0.9])); parts.push(pt(geoSph(0.4 * s, 6, 5), gc, [4.7 * s, H + 5.2 * s, 0], null, null, 3)); parts.push(pt(geoTor(3.3 * s, 0.1, 4, 24), gc, [0, H * 0.5, 0], null, [Math.PI / 2, 0, 0], 1.4)); door(3.2 * s); break; }
    case 'cliff': { radius = 9 * s; doorZ = 7 * s; const H = (24 + rng() * 14) * s; height = H; wall(12 * s, H, 9 * s, 0, H / 2, 0, vary(c1, rng, 0.1)); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { parts.push(pt(geoBox(1.1 * s, 1.5 * s, 0.1), gc, [(j - 1) * 3.4 * s, 4 * s + i * 3.4 * s, 4.55 * s], null, null, 1.3)); if (rng() < 0.5) parts.push(pt(geoBox(2 * s, 0.25 * s, 1.1 * s), c2, [(j - 1) * 3.4 * s, 3.2 * s + i * 3.4 * s, 5 * s])); } parts.push(pt(geoBox(2.4 * s, 3 * s, 0.4), c2.clone().multiplyScalar(0.4), [0, 1.5 * s, 4.6 * s])); parts.push(pt(geoCyl(0.08, 0.08, 20 * s, 4), C('#222'), [5 * s, H * 0.7, 6 * s], null, [0, 0, 1.2])); break; }
    case 'concentric': { radius = 10 * s; doorZ = 8.5 * s; height = 6 * s; for (let i = 0; i < 4; i++) { const r = (8 - i * 1.8) * s; parts.push(pt(geoSph(r, 12, 6, 0, TAU, 0, Math.PI / 2), i % 2 ? c1 : c2, [0, 0, 0], [1, 0.45 + i * 0.12, 1], null, i === 3 ? 0.8 : 0)); parts.push(pt(geoTor(r, 0.25 * s, 5, 24), gc, [0, 0.2, 0], null, [Math.PI / 2, 0, 0], 1.0)); } parts.push(pt(geoCyl(0.6 * s, 1 * s, 3 * s, 8), c2, [0, 4 * s, 0])); parts.push(pt(geoBox(2 * s, 2.3 * s, 0.3), gc, [0, 1.1 * s, 7.7 * s], null, null, 1.2)); break; }
    case 'tent': { radius = 6 * s; doorZ = 4.6 * s; height = 6 * s; parts.push(pt(geoCone(5 * s, 6 * s, 6), vary(c1, rng, 0.12), [0, 3 * s, 0], null, [0, rng(), 0])); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; parts.push(pt(geoCyl(0.07, 0.07, 6.2 * s, 4), C('#d8d0b8'), [Math.cos(a) * 2.5 * s, 3.1 * s, Math.sin(a) * 2.5 * s], null, [Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62])); } parts.push(pt(geoCyl(0.12, 0.12, 7.4 * s, 4), C('#e8e0c8'), [0, 3.7 * s, 0])); parts.push(pt(geoBox(1.8 * s, 2.4 * s, 0.1), c2, [0, 1.2 * s, 4.1 * s], null, [-0.25, 0, 0])); parts.push(pt(geoBox(0.2 * s, 5 * s, 3 * s), c2, [7 * s, 3.6 * s, 0], null, [0, 0, 0.15], 0)); parts.push(pt(geoBox(3.6 * s, 0.3 * s, 1.5 * s), C('#6a5a3a'), [7 * s, 0.5 * s, 0])); break; }
    case 'saltpalace': { radius = 12 * s; doorZ = 9 * s; height = 18 * s; wall(16 * s, 6 * s, 12 * s, 0, 3 * s, 0, c1); wall(10 * s, 8 * s, 8 * s, 0, 10 * s, 0, c2); parts.push(pt(geoCone(5.6 * s, 6 * s, 4), c1, [0, 17 * s, 0], null, [0, Math.PI / 4, 0])); for (const x of [-7, 7]) wall(3 * s, 12 * s, 3 * s, x * s, 6 * s, 5 * s, c2); for (const x of [-7, 7]) parts.push(pt(geoCone(2 * s, 4 * s, 4), c1, [x * s, 14 * s, 5 * s], null, [0, Math.PI / 4, 0])); for (let i = 0; i < 6; i++) parts.push(pt(geoBox(0.1, 3 * s, 2 * s), C('#dfe8ff'), [(i - 2.5) * 2.6 * s, 3 * s, 6.05 * s], null, null, 0.7)); parts.push(pt(geoBox(2.6 * s, 3.2 * s, 0.2), gc, [0, 1.6 * s, 6.1 * s], null, null, 1.0)); break; }
    case 'mushroomhouse': { radius = 6 * s; doorZ = 3.6 * s; const H = (12 + rng() * 10) * s; height = H; parts.push(pt(geoCyl(3 * s, 3.8 * s, H, 10), C('#e8dcc8'), [0, H / 2, 0])); parts.push(pt(geoSph(8 * s, 14, 8, 0, TAU, 0, Math.PI / 2), vary(c2, rng, 0.2), [0, H, 0], [1, 0.62, 1], null, 0.25)); for (let i = 0; i < 9; i++) { const a = rng() * TAU, d = rng() * 6 * s; parts.push(pt(geoSph(0.7 * s, 6, 5), c1, [Math.cos(a) * d, H + Math.sqrt(Math.max(0, 64 - d * d / s / s)) * s * 0.55, Math.sin(a) * d], [1, 0.4, 1], null, 0.6)); } parts.push(pt(geoBox(1.5 * s, 2.5 * s, 0.4), C('#5a3a2a'), [0, 1.25 * s, 3.55 * s])); for (let i = 0; i < 4; i++) win(Math.cos(i * 1.5 + 0.6) * 3.3 * s, 5 + i * 2 * s, Math.sin(i * 1.5 + 0.6) * 3.3 * s, -(i * 1.5 + 0.6) + Math.PI / 2, 1.0, 1.2); break; }
    case 'bunkerdome': { radius = 9 * s; doorZ = 7.3 * s; height = 8 * s; parts.push(pt(geoSph(7 * s, 14, 8, 0, TAU, 0, Math.PI / 2), c1, [0, 0, 0], [1, 0.8, 1])); parts.push(pt(geoTor(6.9 * s, 0.3 * s, 5, 28), c2, [0, 0.3, 0], null, [Math.PI / 2, 0, 0])); parts.push(pt(geoCyl(0.1 * s, 0.1 * s, 6 * s, 5), c2, [0, 8 * s, 0])); parts.push(pt(geoTor(2 * s, 0.1 * s, 4, 24), gc, [0, 9.5 * s, 0], null, [Math.PI / 2, 0, 0], 2.0)); parts.push(pt(geoTor(3.2 * s, 0.1 * s, 4, 24), gc, [0, 7 * s, 0], null, [Math.PI / 2, 0, 0], 1.2)); parts.push(pt(geoBox(2.2 * s, 2.6 * s, 0.6), c2.clone().multiplyScalar(0.5), [0, 1.3 * s, 6.1 * s])); break; }
    case 'pavilion': { radius = 8 * s; doorZ = 6 * s; height = 12 * s; wall(10 * s, 0.4 * s, 10 * s, 0, 0.2 * s, 0, C('#8a9ab8')); const cn = 6; for (let i = 0; i < cn; i++) { const a = i / cn * TAU, h = (7 + rng() * 5) * s; parts.push(pt(geoCyl(0.02, 1.4 * s, h, 5), vary(i % 2 ? c1 : c2, rng, 0.1), [Math.cos(a) * 3 * s, h / 2, Math.sin(a) * 3 * s], null, [Math.sin(a) * 0.12, a, -Math.cos(a) * 0.12], 0.9)); } parts.push(pt(geoCone(2.2 * s, 14 * s, 6), vary(c1, rng, 0.1), [0, 7 * s, 0], null, null, 1.2)); parts.push(pt(geoSph(0.5 * s, 8, 6), gc, [0, 14.4 * s, 0], null, null, 3)); break; }
    case 'instrument': { radius = 10 * s; doorZ = 6.5 * s; height = 14 * s; wall(8 * s, 3 * s, 7 * s, 0, 1.5 * s, 0, c1); for (let i = 0; i < 7; i++) { const h = (5 + i * 1.6 + rng() * 1.5) * s; parts.push(pt(geoCyl(0.4 * s, 0.4 * s, h, 8), i % 2 ? c1 : c2, [(i - 3) * 1.15 * s, 3 * s + h / 2, -1.5 * s], null, null, 0.2)); parts.push(pt(geoTor(0.36 * s, 0.07 * s, 5, 12), gc, [(i - 3) * 1.15 * s, 3 * s + h, -1.5 * s], null, [Math.PI / 2, 0, 0], 1.0)); } parts.push(pt(geoCone(3.6 * s, 6 * s, 10), c2, [-5.5 * s, 5 * s, 2 * s], null, [0, 0, Math.PI / 2 * 1.0], 0.1)); parts.push(pt(geoBox(2.2 * s, 2.4 * s, 0.3), gc, [0, 1.2 * s, 3.55 * s], null, null, 1.0)); break; }
    case 'ruincabin': { radius = 7 * s; doorZ = 4 * s; height = 6 * s; wall(6 * s, 3 * s, 5 * s, 0, 1.5 * s, 0, c1); parts.push(pt(geoCone(4.8 * s, 2.2 * s, 4), c2, [0, 4.1 * s, 0], null, [0, Math.PI / 4, 0])); door(2.5 * s); win(3.02 * s, 1.8 * s, 0, Math.PI / 2); for (let i = 0; i < 3; i++) { const a = rng() * TAU, h = (9 + rng() * 14) * s; parts.push(pt(geoCyl(0.9 * s, 1.1 * s, h, 9), C('#8a9094'), [Math.cos(a) * 6.4 * s, h / 2, Math.sin(a) * 6.4 * s], null, [(rng() - 0.5) * 0.1, 0, (rng() - 0.5) * 0.1])); } parts.push(pt(geoBox(1.2 * s, 0.5, 1.2 * s), gc, [2.4 * s, 1.0, 2.4 * s], null, null, 0.8)); break; }
    case 'openhouse': { radius = 7 * s; doorZ = 5 * s; height = 6 * s; const lift = 1.6 * s; for (const [x, z] of [[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]]) parts.push(pt(geoCyl(0.14 * s, 0.14 * s, lift + 3.4 * s, 5), c2, [x * s, (lift + 3.4 * s) / 2 - 0.8, z * s])); wall(7 * s, 0.25 * s, 7 * s, 0, lift, 0, c1); parts.push(pt(geoCone(5.8 * s, 2.8 * s, 4), C('#c8a050'), [0, lift + 4.4 * s, 0], null, [0, Math.PI / 4, 0])); wall(2.2 * s, 0.8 * s, 1 * s, -1.6 * s, lift + 0.6 * s, -2 * s, c2); parts.push(pt(geoBox(2 * s, 0.06, 2.6 * s), C('#d8c090'), [1.2 * s, lift + 0.15 * s, 0.4 * s])); parts.push(pt(geoBox(1.4 * s, 0.1, 3.4 * s), c2, [0, lift * 0.5, 4.6 * s], null, [0.4, 0, 0])); parts.push(pt(geoSph(0.25 * s, 6, 5), gc, [0, lift + 2.6 * s, 0], null, null, 2)); break; }
    case 'leadobs': { radius = 8 * s; doorZ = 7 * s; height = 6 * s; parts.push(pt(geoSph(6.5 * s, 14, 8, 0, TAU, 0, Math.PI / 2), c1, [0, -0.5, 0], [1, 0.7, 1])); parts.push(pt(geoTor(6.4 * s, 0.35 * s, 5, 28), c2, [0, 0.3, 0], null, [Math.PI / 2, 0, 0], 0.3)); parts.push(pt(geoSph(2.4 * s, 10, 6, 0, TAU, 0, Math.PI / 2), C('#a8d8ff'), [0, 3.5 * s, 0], null, null, 0.8)); parts.push(pt(geoCyl(0.14 * s, 0.14 * s, 5 * s, 5), c2, [3 * s, 5 * s, 0])); parts.push(pt(geoBox(2 * s, 2.4 * s, 0.4), c2, [0, 1.2 * s, 6 * s])); break; }
    case 'wobble': { radius = 7 * s; doorZ = 3.4 * s; height = 18 * s; const cs = ['#ff4a8a', '#4a9aff', '#ffd24a', '#4affb0', '#b86aff'].map(C); let y = 0, w0 = 6 * s, lean = 0, o = (rng() * 5) | 0; for (let i = 0; i < 4; i++) { const h = 3.6 * s; parts.push(pt(geoBox(w0, h, w0 * 0.9), cs[(i + o) % 5], [lean, y + h / 2, 0], null, [0, 0, (rng() - 0.5) * 0.14])); parts.push(pt(geoBox(w0 * 1.03, h * 0.16, w0 * 0.93), C('#ffffff'), [lean, y + h * 0.5, 0], null, [0, 0, 0], 0.1)); parts.push(pt(geoBox(1.3 * s, 1.5 * s, 0.1), C('#2a1a4a'), [lean + (rng() - 0.5) * w0 * 0.4, y + h * 0.6, w0 * 0.45 + 0.05])); parts.push(pt(geoBox(1.0 * s, 1.0 * s, 0.1), gc, [lean + w0 * 0.25, y + h * 0.7, w0 * 0.45 + 0.07], null, null, 1.2)); y += h * 0.93; w0 *= 0.84; lean += (rng() - 0.5) * 1.8 * s; } parts.push(pt(geoCone(w0 * 0.8, 8 * s, 4), cs[(o + 2) % 5], [lean, y + 4 * s, 0], null, [0.12, 0.8, 0.18])); parts.push(pt(geoSph(0.6 * s, 8, 6), gc, [lean + 0.5 * s, y + 8.3 * s, 0.3 * s], null, null, 1.5)); parts.push(pt(geoBox(1.5 * s, 2.5 * s, 0.2), C('#2a1a4a'), [0, 1.25 * s, 2.72 * s])); break; }
    case 'trashhouse': { radius = 7 * s; doorZ = 4.2 * s; height = 11 * s; for (let i = 0; i < 9; i++) { const w1 = (2 + rng() * 4) * s, h1 = (1.6 + rng() * 3) * s; parts.push(pt(geoBox(w1, h1, w1 * (0.6 + rng() * 0.6)), rng() < 0.5 ? c1 : c2, [(rng() - 0.5) * 6 * s, h1 / 2 + (i > 4 ? 3.2 * s : 0), (rng() - 0.5) * 5 * s], null, [0, rng() * 1.2, (rng() - 0.5) * 0.25], rng() < 0.2 ? 0.8 : 0)); } parts.push(pt(geoBox(5 * s, 0.4 * s, 3.4 * s), gc, [0, 7.4 * s, 0], null, null, 1.6)); parts.push(pt(geoBox(1.5 * s, 2.4 * s, 0.2), C('#001a0c'), [0, 1.2 * s, 3.3 * s], null, null, 0.2)); parts.push(pt(geoCyl(0.1, 0.1, 5 * s, 4), C('#222'), [3 * s, 8 * s, 0])); break; }    default: { radius = 6 * s; doorZ = 4 * s; height = 5 * s; wall(7 * s, 3.2 * s, 6 * s, 0, 1.6 * s, 0, c1); parts.push(pt(geoCone(5.4 * s, 2.4 * s, 4), c2, [0, 4.4 * s, 0], null, [0, Math.PI / 4, 0])); door(3 * s); win(3.52 * s, 1.8 * s, 0, Math.PI / 2); }
  }
  return { parts, radius, doorZ, height };
};
// props de plaza
Props.plaza = function (planetCfg, rng, cols, glowCol) {
  const c1 = C(cols[0]), c2 = C(cols[1]), gc = C(glowCol), parts = [];
  // fuente / monumento central
  parts.push(pt(geoCyl(2.4, 2.8, 0.7, 16), c2, [0, 0.35, 0])); parts.push(pt(geoCyl(0.5, 0.7, 3.4, 8), c1, [0, 2, 0])); parts.push(pt(geoSph(0.65, 8, 6), gc, [0, 3.9, 0], null, null, 2.6));
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; parts.push(pt(geoCyl(0.08, 0.1, 2.6, 5), c2, [Math.cos(a) * 5.2, 1.3, Math.sin(a) * 5.2])); parts.push(pt(geoSph(0.26, 6, 5), gc, [Math.cos(a) * 5.2, 2.8, Math.sin(a) * 5.2], null, null, 2.2)); }
  // puestos de mercado
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.6, x = Math.cos(a) * 9, z = Math.sin(a) * 9; parts.push(pt(geoBox(2.4, 0.9, 1.2), c2, [x, 0.45, z], null, [0, -a + Math.PI / 2, 0])); parts.push(pt(geoBox(3, 0.08, 1.8), vary(c1, rng, 0.3), [x, 2.4, z], null, [0.1, -a + Math.PI / 2, 0])); for (const dx of [-1.3, 1.3]) parts.push(pt(geoCyl(0.05, 0.05, 2.4, 4), c2, [x + Math.cos(-a + Math.PI / 2) * dx, 1.2, z + Math.sin(-a + Math.PI / 2) * dx])); }
  return parts;
};


