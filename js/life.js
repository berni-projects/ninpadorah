/* ============================================================
   NINPHADORAH — life.js
   Habitantes (con rutina diaria y personalidad), fauna, enemigos
   y partículas de impacto.
   ============================================================ */
'use strict';

const npcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide });
const npcGlow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
const ghostMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, transparent: true, opacity: 0.62, emissive: 0x331122, side: THREE.DoubleSide, depthWrite: false });
const ghostGlow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });

function geoFromProto(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(m.col, 3));
  g.setIndex(new THREE.BufferAttribute(m.idx, 1)); g.computeBoundingSphere(); return g;
}
function meshFromParts(parts, ghost) {
  const grp = new THREE.Group(); if (!parts.length) return grp;
  const pr = protoFromParts(parts);
  if (pr.solid) { const m = new THREE.Mesh(geoFromProto(pr.solid), ghost ? ghostMat : npcMat); m.castShadow = !ghost; grp.add(m); }
  if (pr.glow) { const m = new THREE.Mesh(geoFromProto(pr.glow), ghost ? ghostGlow : npcGlow); grp.add(m); }
  return grp;
}

// ============ HUMANOIDES ============
function buildHumanoid(spec, rng, opt) {
  opt = opt || {};
  const Hs = spec.h * (0.94 + rng() * 0.12), W = spec.w * (0.95 + rng() * 0.1), H = Hs;
  const ex = spec.ex || [], has = k => ex.includes(k);
  const skin = vary(C(spec.skin), rng, 0.12), skin2 = spec.skin2 ? C(spec.skin2) : skin.clone().multiplyScalar(0.7), eye = C(spec.eye), cloth = vary(C(spec.cloth), rng, 0.35), dark = cloth.clone().multiplyScalar(0.45);
  const B = { root: [], torso: [], head: [], legs: [[], []], arms: [[], [], [], []], wings: [[], []] };
  let hipY = 0.47 * H; const shY = 0.30 * H, bodyR = 0.112 * H * W;
  const ghost = has('ghost'), trash = has('trashbot'), seuss = has('seuss');
  const detailed = !ghost && !trash && !seuss, lo = !!opt.parts;   // cuerpo articulado y detallado (los especiales conservan su modelo)
  const flags = { hipY, ghost, robe: has('robe') || has('silverRobe') || has('fiberRobe') || has('cape') && false, arms: spec.arms || 2, walk: !ghost, float: ghost };
  const legLen = (seuss ? 0.58 : 0.47) * H; flags.hipY = hipY = legLen;
  // piernas
  if (!ghost && !detailed) for (let i = 0; i < 2; i++) {
    if (trash) { B.legs[i].push(pt(geoBox(0.1 * H * W, 0.22 * H, 0.26 * H), dark, [0, -0.11 * H, 0])); continue; }
    const pc = seuss ? C(['#ff4a8a', '#4affd0', '#ffd24a'][i % 3]) : (has('bicolor') && i === 0 ? skin2 : cloth.clone().multiplyScalar(0.8));
    B.legs[i].push(pt(geoCyl(0.062 * H * W, 0.07 * H * W, legLen * 0.92, 7), pc, [0, -legLen * 0.46, 0]));
    B.legs[i].push(pt(geoBox(0.09 * H * W, 0.04 * H, 0.18 * H), dark, [0, -legLen + 0.02 * H, 0.04 * H]));
  }
  // torso
  const tH = (seuss ? 0.36 : 0.31) * H;
  if (trash) { B.torso.push(pt(geoBox(0.3 * H * W, 0.34 * H, 0.22 * H), cloth, [0, 0.17 * H, 0])); B.torso.push(pt(geoBox(0.18 * H, 0.1 * H, 0.02 * H), C('#40ff9a'), [0, 0.2 * H, 0.115 * H], null, null, 1.2)); }
  else if (!detailed) {
    B.torso.push(pt(geoCyl(bodyR, bodyR * 0.88, tH, 9), has('translucent') ? skin : cloth, [0, tH / 2, 0], [1, 1, 0.78]));
    B.torso.push(pt(geoSph(bodyR * 1.05, 9, 6), has('translucent') ? skin : cloth, [0, tH - 0.01 * H, 0], [1.08, 0.5, 0.8]));
    B.torso.push(pt(geoCyl(bodyR * 0.9, bodyR * 0.95, 0.04 * H, 9), dark, [0, 0.01 * H, 0], [1, 1, 0.8]));
  }
  // cuello y cabeza
  const hr = (has('bigEyes') ? 0.1 : 0.09) * H;
  if (!trash && !detailed) B.head.push(pt(geoCyl(0.03 * H, 0.035 * H, 0.05 * H, 6), skin, [0, -0.005 * H, 0]));
  if (trash) { B.head.push(pt(geoBox(0.2 * H, 0.14 * H, 0.16 * H), cloth.clone().multiplyScalar(1.1), [0, 0.07 * H, 0])); B.head.push(pt(geoSph(0.045 * H, 8, 6), eye, [0, 0.08 * H, 0.085 * H], null, null, 2.2)); B.head.push(pt(geoCyl(0.008 * H, 0.008 * H, 0.1 * H, 4), dark, [0.06 * H, 0.19 * H, 0])); B.head.push(pt(geoSph(0.014 * H, 5, 4), C('#ff3a3a'), [0.06 * H, 0.245 * H, 0], null, null, 2)); }
  else if (!detailed) {
    B.head.push(pt(geoSph(hr, 12, 9), has('bicolor') ? skin : skin, [0, hr * 0.95, 0], [0.95, 1.08, 1]));
    if (has('bicolor')) B.head.push(pt(geoSph(hr * 1.01, 8, 7, 0, Math.PI, 0, Math.PI), skin2, [0, hr * 0.95, 0], [0.95, 1.08, 1], [0, Math.PI / 2, 0]));
    B.head.push(pt(geoCone(0.016 * H, 0.03 * H, 4), skin.clone().multiplyScalar(0.92), [0, hr * 0.95, hr * 1.0], null, [Math.PI / 2, 0, 0]));
    if (!has('blind')) { const er = hr * (has('bigEyes') ? 0.3 : 0.15), g = (has('eyeGlow') || has('glowFace') || has('cyber') || ghost) ? 2.4 : 0.0; [-1, 1].forEach(s => { if (g) B.head.push(pt(geoSph(er, 7, 6), eye, [s * hr * 0.42, hr * 1.05, hr * 0.84], [1, 1.15, 0.5], null, g)); else { B.head.push(pt(geoSph(er * 1.1, 7, 6), C('#f4f4f4'), [s * hr * 0.42, hr * 1.05, hr * 0.84], [1, 1.1, 0.5])); B.head.push(pt(geoSph(er * 0.62, 6, 5), eye.clone().multiplyScalar(0.8), [s * hr * 0.42, hr * 1.05, hr * 0.93], [1, 1, 0.5])); B.head.push(pt(geoSph(er * 0.3, 5, 4), C('#080808'), [s * hr * 0.42, hr * 1.05, hr * 0.97], [1, 1, 0.5])); } }); }
    B.head.push(pt(geoBox(0.06 * H, 0.008 * H, 0.01 * H), skin.clone().multiplyScalar(0.55), [0, hr * 0.62, hr * 0.92]));
  }
  // brazos
  const nArms = flags.arms; const armLen = 0.40 * H;
  for (let i = 0; !detailed && i < nArms; i++) {
    const c = has('bicolor') && i % 2 === 0 ? skin2 : (has('mech') && i === 1 ? C('#9aa0b0') : skin), sleeve = cloth;
    B.arms[i].push(pt(geoCyl(0.046 * H * W, 0.054 * H * W, armLen * 0.5, 7), sleeve, [0, -armLen * 0.22, 0]));
    B.arms[i].push(pt(geoCyl(0.036 * H * W, 0.045 * H * W, armLen * 0.5, 7), has('mech') && i === 1 ? C('#8a90a0') : c, [0, -armLen * 0.68, 0]));
    B.arms[i].push(pt(geoSph(0.05 * H, 7, 6), has('mech') && i === 1 ? C('#8a90a0') : c, [0, -armLen * 0.96, 0], has('rockHands') ? [1.9, 1.9, 1.9] : [1, 1.1, 0.8]));
    if (ghost) B.arms[i].forEach(p => { }); 
  }
  // ---- cuerpo detallado y articulado (piernas con rodilla y bota, torso, rostro con mandíbula y párpados, brazos con codo y manos) ----
  const J = [0, hr * 0.62, -hr * 0.1];                       // pivote de la mandíbula
  B.fore = [[], [], [], []]; B.shin = [[], []]; B.foot = [[], []]; B.jaw = []; B.lids = [];
  const roleD = opt.role || 'adulto', helmRole = roleD === 'soldado' || roleD === 'oficial' || roleD === 'guardia' || roleD === 'guerrero' || roleD === 'clanguerrero' || roleD === 'clancapitan' || roleD === 'clanjefe';
  if (detailed) {
    const L = legLen, pants = cloth.clone().lerp(C('#3b2f26'), 0.5).multiplyScalar(0.85), boot = C('#2a211c'), sole = C('#15110f'), leather = C('#5a4030'), skinD = skin.clone().multiplyScalar(0.82);
    const sc2 = (c, k) => c.clone().multiplyScalar(k);
    // piernas: cadera, muslo, rodilla, espinilla, bota
    for (let i = 0; i < 2; i++) {
      const pc = has('bicolor') && i === 0 ? skin2 : pants;
      B.legs[i].push(pt(geoSph(0.07 * H * W, 8, 6), pc, [0, 0, 0], [1, 0.9, 1]));
      B.legs[i].push(pt(geoCyl(0.067 * H * W, 0.05 * H * W, L * 0.5, 9), pc, [0, -L * 0.25, 0]));
      B.shin[i].push(pt(geoSph(0.05 * H * W, 8, 6), pc, [0, 0, 0]));
      B.shin[i].push(pt(geoCyl(0.05 * H * W, 0.038 * H * W, L * 0.46, 9), pc, [0, -L * 0.23, 0]));
      B.shin[i].push(pt(geoCyl(0.046 * H * W, 0.05 * H * W, 0.12 * H, 9), boot, [0, -L * 0.46 + 0.045 * H, 0]));
      B.shin[i].push(pt(geoTor(0.05 * H * W, 0.008 * H, 4, 10), leather, [0, -L * 0.46 + 0.1 * H, 0], null, [Math.PI / 2, 0, 0]));
      B.foot[i].push(pt(geoBox(0.088 * H * W, 0.045 * H, 0.17 * H), boot, [0, -0.002 * H, 0.045 * H]));
      B.foot[i].push(pt(geoSph(0.047 * H * W, 8, 6), boot, [0, -0.004 * H, 0.118 * H], [0.95, 0.72, 1.1]));
      B.foot[i].push(pt(geoBox(0.092 * H * W, 0.014 * H, 0.2 * H), sole, [0, -0.026 * H, 0.05 * H]));
    }
    // torso: pelvis, cintura, pecho, hombros, cinturón, cuello de la prenda
    const tc = has('translucent') ? skin : cloth;
    B.torso.push(pt(geoSph(bodyR * 1.0, 9, 6), pants, [0, -0.005 * H, 0], [1.15, 0.6, 0.85]));
    B.torso.push(pt(geoCyl(bodyR * 0.9, bodyR * 0.86, tH * 0.5, 10), tc, [0, tH * 0.25, 0], [1, 1, 0.8]));
    B.torso.push(pt(geoCyl(bodyR * 1.12, bodyR * 0.9, tH * 0.6, 10), tc, [0, tH * 0.7, 0], [1, 1, 0.78]));
    if (!lo) [-1, 1].forEach(s => B.torso.push(pt(geoSph(bodyR * 0.46, 7, 5), sc2(tc, 1.06), [s * bodyR * 0.5, tH * 0.74, bodyR * 0.5], [1, 0.8, 0.65])));
    B.torso.push(pt(geoSph(bodyR * 1.05, 9, 6), tc, [0, tH - 0.012 * H, 0], [1.3, 0.45, 0.8]));
    B.torso.push(pt(geoCyl(bodyR * 0.93, bodyR * 0.93, 0.035 * H, 10), leather, [0, tH * 0.1, 0], [1, 1, 0.8]));
    if (!lo) { B.torso.push(pt(geoBox(0.034 * H, 0.03 * H, 0.012 * H), C('#d8b45a'), [0, tH * 0.1, bodyR * 0.76])); if (rng() < 0.55) B.torso.push(pt(geoBox(0.05 * H, 0.05 * H, 0.03 * H), leather, [bodyR * 0.8, tH * 0.04, bodyR * 0.3])); }
    B.torso.push(pt(geoTor(bodyR * 0.52, 0.014 * H, 4, 12), sc2(tc, 0.78), [0, tH * 1.0, 0], null, [Math.PI / 2, 0, 0]));
    if (!lo && rng() < 0.4 && !has('robe') && !has('silverRobe') && !has('fiberRobe') && !helmRole) B.torso.push(pt(geoCyl(bodyR * 0.95, bodyR * 1.35, 0.17 * H, 12), sc2(cloth, 0.92), [0, -0.05 * H, 0], [1, 1, 0.9]));
    // cuello y cabeza
    B.head.push(pt(geoCyl(0.032 * H, 0.038 * H, 0.06 * H, 8), skin, [0, 0, 0]));
    B.head.push(pt(geoSph(hr, 14, 10), skin, [0, hr * 1.0, -hr * 0.04], [0.96, 1.06, 1.04]));
    B.head.push(pt(geoSph(hr * 0.78, 10, 8), skin, [0, hr * 0.78, hr * 0.3], [0.95, 0.9, 0.85]));
    B.head.push(pt(geoBox(hr * 1.3, hr * 0.13, hr * 0.3), sc2(skin, 0.86), [0, hr * 1.24, hr * 0.78], null, [-0.15, 0, 0]));
    B.head.push(pt(geoBox(hr * 0.16, hr * 0.5, hr * 0.2), skin, [0, hr * 0.98, hr * 0.92], null, [0.2, 0, 0]));
    B.head.push(pt(geoSph(hr * 0.17, 7, 5), sc2(skin, 0.94), [0, hr * 0.78, hr * 1.04], [1.1, 0.85, 1]));
    [-1, 1].forEach(s => { B.head.push(pt(geoSph(hr * 0.19, 6, 5), sc2(skin, 0.96), [s * hr * 0.98, hr * 0.92, -hr * 0.02], [0.5, 1, 0.8])); B.head.push(pt(geoSph(hr * 0.1, 5, 4), sc2(skin, 0.9), [s * hr * 0.64, hr * 0.66, hr * 0.85], [1, 0.8, 0.6])); });
    if (!has('blind')) {
      const er = hr * (has('bigEyes') ? 0.3 : 0.15), g = (has('eyeGlow') || has('glowFace') || has('cyber')) ? 2.4 : 0.0;
      [-1, 1].forEach(s => {
        const ex0 = s * hr * 0.42, ey = hr * 1.05, ez = hr * 0.84;
        if (g) B.head.push(pt(geoSph(er, 7, 6), eye, [ex0, ey, ez], [1, 1.15, 0.5], null, g));
        else {
          B.head.push(pt(geoSph(er * 1.1, 8, 6), C('#f4f4f4'), [ex0, ey, ez], [1, 1.1, 0.5]));
          B.head.push(pt(geoSph(er * 0.62, 7, 5), eye.clone().multiplyScalar(0.8), [ex0, ey, hr * 0.93], [1, 1, 0.5]));
          B.head.push(pt(geoSph(er * 0.3, 5, 4), C('#080808'), [ex0, ey, hr * 0.975], [1, 1, 0.5]));
          if (!lo) B.lids.push(pt(geoSph(er * 1.32, 7, 5), skin, [ex0, ey, ez + hr * 0.02], [1.05, 0.95, 0.55]));
        }
      });
    }
    B.head.push(pt(geoBox(hr * 0.5, hr * 0.1, hr * 0.2), C('#2a0f12'), [0, hr * 0.6, hr * 0.86]));
    B.head.push(pt(geoBox(hr * 0.46, hr * 0.05, hr * 0.1), sc2(skin, 0.74), [0, hr * 0.67, hr * 0.92]));
    // mandíbula (se abre al hablar)
    B.jaw.push(pt(geoSph(hr * 0.55, 9, 7), skin, [0, hr * 0.4, hr * 0.5], [0.95, 0.75, 0.85]));
    B.jaw.push(pt(geoBox(hr * 0.44, hr * 0.05, hr * 0.1), sc2(skin, 0.74), [0, hr * 0.54, hr * 0.9]));
    // pelo
    const HAIRBLOCK = ['translucent', 'scales', 'fins', 'bark', 'moss', 'fur', 'hood', 'cap', 'engHelmet', 'bandana', 'goggles', 'glowFace', 'mech', 'cyber', 'laserVisor', 'blind', 'halo'];
    if (!helmRole && !ex.some(k => HAIRBLOCK.includes(k)) && rng() < 0.82) {
      const HC = ['#1a1410', '#3a2616', '#5a3a1c', '#8a5a28', '#c8a050', '#a83a1a', '#d8d8dc', '#101018'], old = roleD === 'anciano', hc = C(old ? '#e4e4ea' : HC[(rng() * HC.length) | 0]), hcv = vary(hc, rng, 0.1);
      const style = old ? 0 : ((rng() * 6) | 0);
      B.head.push(pt(geoSph(hr * 1.07, 12, 8, 0, TAU, 0, 1.15), hcv, [0, hr * 1.02, -hr * 0.05], [0.98, 1.07, 1.07]));
      B.head.push(pt(geoSph(hr * 1.0, 10, 8), hcv, [0, hr * 0.88, -hr * 0.3], [0.99, 0.95, 0.88]));
      if (style === 1) B.head.push(pt(geoCyl(hr * 0.86, hr * 0.7, 0.2 * H, 9), hcv, [0, hr * 0.15, -hr * 0.55]));
      else if (style === 2) { B.head.push(pt(geoSph(hr * 0.28, 7, 5), hcv, [0, hr * 1.1, -hr * 1.12])); B.head.push(pt(geoCone(hr * 0.3, hr * 1.9, 6), hcv, [0, hr * 0.3, -hr * 1.2], null, [Math.PI + 0.15, 0, 0])); }
      else if (style === 3) B.head.push(pt(geoSph(hr * 0.42, 8, 6), hcv, [0, hr * 2.0, -hr * 0.1]));
      else if (style === 4 && !lo) for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; B.head.push(pt(geoCone(hr * 0.16, hr * 0.7, 4), hcv, [Math.cos(a) * hr * 0.6, hr * 1.95, Math.sin(a) * hr * 0.6], null, [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5])); }
      else if (style === 5) B.head.push(pt(geoBox(hr * 0.2, hr * 0.5, hr * 1.5), hcv, [0, hr * 2.0, -hr * 0.1]));
      if (!lo) [-1, 1].forEach(s => B.head.push(pt(geoBox(hr * 0.4, hr * 0.07, hr * 0.12), hcv, [s * hr * 0.42, hr * 1.3, hr * 0.8], null, [-0.15, 0, -s * 0.12])));
    }
    // brazos: hombro, brazo, codo, antebrazo, puño y mano con dedos
    for (let i = 0; i < nArms; i++) {
      const side = i % 2 ? 1 : -1, sleeveC = cloth, longS = (i + (hipY > 0 ? 0 : 0)) % 2 === 0 ? rng() < 0.4 : rng() < 0.4;
      const forC = has('bicolor') && i % 2 === 0 ? skin2 : (has('mech') && i === 1 ? C('#9aa0b0') : (longS ? sc2(cloth, 0.95) : skin));
      const handC = has('bicolor') && i % 2 === 0 ? skin2 : (has('mech') && i === 1 ? C('#8a90a0') : skin);
      B.arms[i].push(pt(geoSph(0.058 * H, 8, 6), sleeveC, [0, 0, 0], [1, 0.9, 1]));
      B.arms[i].push(pt(geoCyl(0.05 * H * W, 0.042 * H * W, armLen * 0.5, 9), sleeveC, [0, -armLen * 0.25, 0]));
      B.fore[i].push(pt(geoSph(0.04 * H * W, 8, 6), sleeveC, [0, 0, 0]));
      B.fore[i].push(pt(geoCyl(0.042 * H * W, 0.032 * H * W, armLen * 0.46, 9), forC, [0, -armLen * 0.23, 0]));
      if (!lo || i < 2) B.fore[i].push(pt(geoTor(0.034 * H * W, 0.008 * H, 4, 10), sc2(dark, 1.2), [0, -armLen * 0.43, 0], null, [Math.PI / 2, 0, 0]));
      if (has('rockHands')) B.fore[i].push(pt(geoSph(0.05 * H, 7, 6), handC, [0, -armLen * 0.46, 0], [1.9, 1.9, 1.9]));
      else {
        B.fore[i].push(pt(geoBox(0.05 * H * W, 0.05 * H, 0.027 * H), handC, [0, -armLen * 0.51, 0]));
        B.fore[i].push(pt(geoBox(0.048 * H * W, 0.055 * H, 0.02 * H), sc2(handC, 0.97), [0, -armLen * 0.51 - 0.05 * H, 0.006 * H], null, [0.28, 0, 0]));
        if (!lo) B.fore[i].push(pt(geoBox(0.014 * H, 0.04 * H, 0.016 * H), sc2(handC, 0.95), [-side * 0.03 * H, -armLen * 0.51 - 0.012 * H, 0.014 * H], null, [0.3, 0, -side * 0.35]));
      }
    }
  }
  // ---- extras ----
  const ear = (s) => B.head.push(pt(geoCone(hr * 0.5, hr * 1.5, 5), skin.clone().multiplyScalar(0.95), [s * hr * 1.0, hr * 1.05, 0], [1, 1, 0.4], [0, 0, -s * 1.1]));
  ex.forEach(name => {
    const rr = rng;
    switch (name) {
      case 'robe': case 'silverRobe': case 'fiberRobe': { const rc = name === 'silverRobe' ? C('#c9ccd6') : name === 'fiberRobe' ? C('#fafaff') : cloth.clone().multiplyScalar(1.05); B.torso.push(pt(geoCyl(bodyR * 0.9, bodyR * 2.0, hipY + tH * 0.75, 12), rc, [0, -hipY / 2 + tH * 0.35, 0], [1, 1, 0.9])); B.torso.push(pt(geoTor(bodyR * 0.95, 0.012 * H, 4, 14), dark, [0, tH * 0.1, 0], null, [Math.PI / 2, 0, 0])); if (name === 'fiberRobe') for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; B.torso.push(pt(geoBox(0.006 * H, hipY * 0.9, 0.006 * H), [C('#7af0ff'), C('#ff7ae8'), C('#ffe27a')][i % 3], [Math.cos(a) * bodyR * 1.45, -hipY * 0.38, Math.sin(a) * bodyR * 1.3], null, null, 2.2)); } flags.robe = true; break; }
      case 'hood': B.head.push(pt(geoSph(hr * 1.2, 9, 7, 0, TAU, 0, 2.1), cloth.clone().multiplyScalar(0.9), [0, hr * 1.0, -hr * 0.12], [1, 1.05, 1.0])); B.head.push(pt(geoCone(hr * 0.8, hr * 1.2, 7), cloth.clone().multiplyScalar(0.9), [0, hr * 0.2, -hr * 1.0], null, [-2.6, 0, 0])); break;
      case 'glowFace': { const g2 = 2.0; [-1, 1].forEach(s => { B.head.push(pt(geoSph(hr * 0.1, 6, 5), eye, [s * hr * 0.6, hr * 0.7, hr * 0.8], [1, 1, 0.4], null, g2)); B.head.push(pt(geoBox(hr * 0.06, hr * 0.5, hr * 0.02), eye, [s * hr * 0.2, hr * 1.5, hr * 0.7], null, [0, 0, s * 0.3], g2)); }); B.head.push(pt(geoSph(hr * 0.14, 6, 5), eye, [0, hr * 1.35, hr * 0.82], [1, 0.6, 0.4], null, g2)); B.torso.push(pt(geoSph(0.02 * H, 6, 5), eye, [0, tH * 0.75, bodyR * 0.8], null, null, 2)); break; }
      case 'gills': [-1, 1].forEach(s => { for (let k = 0; k < 3; k++) B.head.push(pt(geoBox(0.006 * H, 0.03 * H, 0.012 * H), dark, [s * hr * 0.95, -0.005 * H - k * 0.011 * H, hr * 0.1], null, [0, 0, s * 0.2])); }); break;
      case 'fins': B.head.push(pt(geoCone(hr * 0.45, hr * 1.9, 4), skin2, [0, hr * 1.6, -hr * 0.6], [0.3, 1, 1], [-0.5, 0, 0])); [0, 1].forEach(i => B.arms[i].push(pt(geoBox(0.004 * H, armLen * 0.35, 0.05 * H), skin2, [0, -armLen * 0.7, -0.03 * H]))); break;
      case 'scales': for (let i = 0; i < 18; i++) { const a = rr() * TAU, y = rr() * tH; B.torso.push(pt(geoSph(0.014 * H, 5, 4), skin2, [Math.cos(a) * bodyR * 0.95, y, Math.sin(a) * bodyR * 0.8], [1, 0.5, 1], [0, -a, 0])); } B.head.push(pt(geoBox(hr * 1.2, hr * 0.12, hr * 1.2), skin2, [0, hr * 1.85, 0])); break;
      case 'eyeGlow': break;
      case 'bark': for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1; B.torso.push(pt(geoCone(0.022 * H, 0.07 * H, 4), C('#5a4630'), [s * bodyR * (0.5 + rr() * 0.6), tH * (0.7 + rr() * 0.3), (rr() - 0.5) * bodyR], null, [rr(), 0, s * 0.8])); } B.head.push(pt(geoCone(0.022 * H, 0.08 * H, 4), C('#5a4630'), [hr * 0.3, hr * 1.9, 0], null, [0, 0, -0.3])); break;
      case 'moss': for (let i = 0; i < 6; i++) B.torso.push(pt(geoSph(0.028 * H, 6, 5), C(['#3a8a3a', '#6aa83a'][i % 2]), [(rr() - 0.5) * bodyR * 2, tH * (0.6 + rr() * 0.4), (rr() - 0.3) * bodyR], [1, 0.5, 1])); B.head.push(pt(geoSph(hr * 0.9, 7, 5), C('#4a9a3a'), [0, hr * 1.7, -hr * 0.2], [1, 0.4, 1])); break;
      case 'fur': for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.torso.push(pt(geoSph(0.04 * H, 6, 5), C('#f4f8ff'), [Math.cos(a) * bodyR * 1.0, tH * (0.8 + (i % 3) * 0.06), Math.sin(a) * bodyR * 0.85])); } B.head.push(pt(geoSph(hr * 1.12, 8, 6, 0, TAU, 0, 1.4), C('#f4f8ff'), [0, hr * 1.05, -hr * 0.08])); [-1, 1].forEach(s => B.head.push(pt(geoSph(hr * 0.3, 6, 5), C('#f4f8ff'), [s * hr * 0.85, hr * 1.7, 0]))); break;
      case 'membranes': [0, 1].forEach(i => { const s = i ? 1 : -1; B.arms[i].push(pt(geoBox(0.004 * H, armLen * 1.15, 0.2 * H), cloth.clone().multiplyScalar(1.1), [-s * 0.02 * H, -armLen * 0.55, -0.02 * H], null, [0, 0, s * 0.12])); }); break;
      case 'mech': B.torso.push(pt(geoBox(0.14 * H, 0.14 * H, 0.03 * H), C('#8a90a0'), [0.04 * H, tH * 0.65, bodyR * 0.8])); B.head.push(pt(geoBox(hr * 1.3, hr * 0.3, hr * 0.3), C('#ff3ad2'), [0, hr * 1.05, hr * 0.88], null, null, 2.4)); B.arms[1].push(pt(geoCyl(0.04 * H, 0.04 * H, 0.04 * H, 8), C('#ff3ad2'), [0, -armLen * 0.45, 0], null, [0, 0, 0], 2)); B.torso.push(pt(geoSph(0.05 * H, 8, 6), C('#8a90a0'), [-bodyR * 1.15, tH * 0.95, 0])); break;
      case 'neon': [0.3, 0.6].forEach(k => B.torso.push(pt(geoBox(bodyR * 2.1, 0.008 * H, 0.008 * H), C(['#ff3ad2', '#3affea'][k > 0.4 ? 1 : 0]), [0, tH * k, bodyR * 0.8], null, null, 2.4))); break;
      case 'bicolor': break; case 'bigEyes': break; case 'blind': break; case 'tall': break;
      case 'webbed': [0, 1].forEach(i => B.arms[i].push(pt(geoCyl(0.045 * H, 0.045 * H, 0.004 * H, 8), skin.clone().multiplyScalar(0.8), [0, -armLen * 1.0, 0], [1, 1, 1], [0, 0, 0]))); break;
      case 'laserVisor': B.head.push(pt(geoBox(hr * 1.6, hr * 0.14, hr * 0.2), C('#ff3a3a'), [0, hr * 1.05, hr * 0.9], null, null, 2.5)); B.torso.push(pt(geoTor(0.03 * H, 0.006 * H, 4, 10), C('#ffee88'), [0, tH * 0.7, bodyR * 0.85], null, null, 1.5)); break;
      case 'twinMark': break;
      case 'rockHands': break;
      case 'beard': B.head.push(pt(geoSph(hr * 0.75, 7, 5), C('#6a4a32'), [0, hr * 0.25, hr * 0.55], [1, 1.1, 0.8])); break;
      case 'bigEars': ear(-1); ear(1); break;
      case 'scarf': B.torso.push(pt(geoTor(bodyR * 0.8, 0.02 * H, 4, 12), C('#e8c878'), [0, tH * 0.95, 0], null, [Math.PI / 2, 0, 0])); B.torso.push(pt(geoBox(0.06 * H, 0.3 * H, 0.008 * H), C('#e8c878'), [0.03 * H, tH * 0.6, -bodyR * 1.0], null, [0.2, 0, 0.05])); break;
      case 'sailCape': B.torso.push(pt(geoBox(0.34 * H, 0.38 * H, 0.006 * H), C('#e8d8a8'), [0, tH * 0.55, -bodyR * 1.15], null, [-0.3, 0, 0])); break;
      case 'cap': B.head.push(pt(geoSph(hr * 1.5, 12, 7, 0, TAU, 0, 1.55), vary(C(['#ff4ad2', '#ffb04a', '#7affd8', '#b86aff'][(rng() * 4) | 0]), rng, 0.1), [0, hr * 1.75, 0], [1, 0.62, 1], null, 0.3)); for (let i = 0; i < 4; i++) { const a = rr() * TAU; B.head.push(pt(geoSph(hr * 0.2, 5, 4), C('#fff4e0'), [Math.cos(a) * hr * 0.9, hr * 2.2, Math.sin(a) * hr * 0.9], [1, 0.5, 1], null, 0.5)); } break;
      case 'goggles': [-1, 1].forEach(s => B.head.push(pt(geoCyl(hr * 0.26, hr * 0.26, hr * 0.15, 8), C('#a8e8ff'), [s * hr * 0.4, hr * 1.55, hr * 0.78], null, [Math.PI / 2, 0, 0], 1.3))); B.head.push(pt(geoTor(hr * 1.0, hr * 0.06, 4, 14), dark, [0, hr * 1.5, 0], null, [Math.PI / 2, 0, 0])); break;
      case 'engHelmet': B.head.push(pt(geoSph(hr * 1.12, 10, 6, 0, TAU, 0, 1.3), C('#e8802a'), [0, hr * 1.05, 0])); B.head.push(pt(geoBox(hr * 0.4, hr * 0.1, hr * 0.4), C('#ffd24a'), [0, hr * 2.0, hr * 0.5], null, null, 0.6)); break;
      case 'translucent': for (let i = 0; i < 5; i++) B.torso.push(pt(geoBox(0.006 * H, tH * 0.7, 0.006 * H), eye.clone(), [(i - 2) * bodyR * 0.35, tH * 0.5, bodyR * 0.72], null, [0, 0, (i - 2) * 0.12], 2.3)); [0, 1].forEach(i => B.arms[i].push(pt(geoBox(0.006 * H, armLen * 0.9, 0.006 * H), eye.clone(), [0.0, -armLen * 0.5, 0.03 * H], null, null, 2.0))); B.head.push(pt(geoSph(hr * 0.5, 6, 5), eye.clone(), [0, hr * 0.9, 0], null, null, 1.0)); break;
      case 'heavy': B.torso.push(pt(geoBox(bodyR * 2.6, 0.08 * H, bodyR * 1.9), dark, [0, tH * 0.95, 0])); break;
      case 'bigThroat': B.head.push(pt(geoSph(hr * 0.6, 8, 6), skin.clone().multiplyScalar(1.1), [0, -hr * 0.25, hr * 0.15], [1, 1, 0.9], null, 0.0)); break;
      case 'cape': B.torso.push(pt(geoBox(bodyR * 2.3, hipY + tH * 0.6, 0.012 * H), cloth.clone().multiplyScalar(0.8), [0, -hipY * 0.38 + tH * 0.1, -bodyR * 0.95], null, [0.08, 0, 0])); break;
      case 'tattoo': for (let i = 0; i < 6; i++) { B.arms[i % 2].push(pt(geoSph(0.01 * H, 4, 3), C('#3a7aff'), [(rr() - 0.5) * 0.04 * H, -armLen * (0.6 + rr() * 0.3), 0.03 * H], null, null, 0.8)); } B.torso.push(pt(geoBox(0.1 * H, 0.1 * H, 0.004 * H), C('#2a5acc'), [0, tH * 0.5, bodyR * 0.82], null, null, 0.4)); break;
      case 'bandana': B.head.push(pt(geoTor(hr * 1.02, hr * 0.12, 4, 14), C('#d83a3a'), [0, hr * 1.5, 0], null, [Math.PI / 2, 0, 0])); break;
      case 'cyber': B.head.push(pt(geoBox(hr * 0.5, hr * 0.7, hr * 0.14), C('#4a4a58'), [hr * 0.9, hr * 1.1, 0])); B.head.push(pt(geoSph(hr * 0.2, 6, 5), C('#ffcc44'), [hr * 0.42, hr * 1.05, hr * 0.85], [1, 1, 0.5], null, 2.6)); break;
      case 'halo': B.head.push(pt(geoTor(hr * 1.1, hr * 0.06, 6, 20), C('#fff2a0'), [0, hr * 2.7, 0], null, [Math.PI / 2, 0, 0], 2.6)); break;
      case 'wingsFeather': for (let s = 0; s < 2; s++) for (let k = 0; k < 6; k++) B.wings[s].push(pt(geoBox(0.02 * H, (0.35 + k * 0.05) * H, 0.1 * H), C('#ffffff'), [(s ? 1 : -1) * (0.12 + k * 0.05) * H, 0.1 * H * (1 - k * 0.1), 0], null, [0, 0, (s ? -1 : 1) * (0.5 + k * 0.12)], 0.4)); break;
      case 'ghost': { B.torso.length = 0; B.torso.push(pt(geoCone(bodyR * 2.2, hipY + tH, 12), C('#c8c8d8'), [0, -hipY / 2 + tH / 2, 0], null, null, 0.2)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.torso.push(pt(geoCone(0.03 * H, 0.2 * H, 3), C('#c8c8d8'), [Math.cos(a) * bodyR * 1.9, -hipY * 0.9, Math.sin(a) * bodyR * 1.9], null, [Math.PI, 0, 0], 0.1)); } B.head.push(pt(geoSph(hr * 0.36, 5, 4), C('#050005'), [-hr * 0.4, hr * 0.7, hr * 0.78], [1, 1.4, 0.5])); B.head.push(pt(geoSph(hr * 0.36, 5, 4), C('#050005'), [hr * 0.4, hr * 0.7, hr * 0.78], [1, 1.4, 0.5])); B.head.push(pt(geoCone(hr * 0.35, hr * 0.9, 5), C('#050005'), [0, hr * 0.15, hr * 0.8], [1.4, 1, 0.4], [Math.PI, 0, 0])); break; }
      case 'seuss': { const sc = [C('#ff4a8a'), C('#4a9aff'), C('#ffd24a'), C('#4affb0')]; B.head.push(pt(geoCyl(hr * 0.75, hr * 0.85, hr * 2.3, 10), sc[0], [0, hr * 2.6, 0])); B.head.push(pt(geoTor(hr * 0.82, hr * 0.12, 4, 14), sc[1], [0, hr * 1.6, 0], null, [Math.PI / 2, 0, 0])); B.head.push(pt(geoCyl(hr * 1.6, hr * 1.6, 0.012 * H, 14), sc[0], [0, hr * 1.5, 0])); for (let i = 0; i < 4; i++) B.torso.push(pt(geoTor(bodyR * 1.0, 0.015 * H, 4, 14), sc[(i + 1) % 4], [0, tH * (0.2 + i * 0.22), 0], null, [Math.PI / 2, 0, 0])); B.torso.push(pt(geoSph(0.06 * H, 8, 6), sc[2], [0, tH * 0.15, -bodyR * 1.3], [1, 1, 1.5])); break; }
      case 'trashbot': { const tc = new THREE.Color().setHSL(rng(), 0.4, 0.4); B.torso.push(pt(geoBox(0.28 * H, 0.26 * H, 0.26 * H), tc, [0, tH + 0.14 * H, -0.18 * H], null, [0.1, rng(), 0.1])); B.torso.push(pt(geoBox(0.02, 0.3 * H, 0.02), dark, [0.12 * H, tH + 0.14 * H, -0.18 * H])); break; }
    }
  });
  // ---- variedad individual: mochilas, bandas, bastones, cascos ----
  if (!ghost && !trash && !seuss) {
    const role = opt.role || 'adulto';
    if (role === 'adulto' || role === 'comerciante') {
      if (rng() < 0.38) B.torso.push(pt(geoBox(0.2 * H * W, 0.22 * H, 0.09 * H), vary(dark, rng, 0.3), [0, tH * 0.55, -bodyR * 1.0]));
      if (rng() < 0.3) B.torso.push(pt(geoBox(0.012 * H, tH * 1.05, bodyR * 2.05), vary(C(['#d8a43a', '#c0463a', '#3a7ac0', '#8ad060'][(rng() * 4) | 0]), rng, 0.1), [bodyR * 0.45, tH * 0.5, 0.0], null, [0, 0, 0.5]));
      if (rng() < 0.25) B.torso.push(pt(geoBox(bodyR * 1.9, 0.03 * H, bodyR * 1.6), C('#5a3e28'), [0, tH * 0.1, 0]));
    }
    if (role === 'comerciante') { B.torso.push(pt(geoBox(0.26 * H * W, 0.26 * H, 0.14 * H), C('#a8783a'), [0, tH * 0.55, -bodyR * 1.15])); B.head.push(pt(geoSph(hr * 1.25, 10, 5, 0, TAU, 0, 1.2), C('#e8d090'), [0, hr * 1.3, 0], [1.25, 0.5, 1.25])); }
    if (role === 'anciano') { B.arms[1] && B.arms[1].push(pt(geoCyl(0.012 * H, 0.014 * H, 0.82 * H, 5), C('#6a4a32'), [0.0, -armLen * 0.9 + 0.1 * H, 0.04 * H])); B.head.push(pt(geoSph(hr * 0.7, 7, 5), C('#e8e8ee'), [0, hr * 0.3, hr * 0.5], [1, 1.2, 0.8])); }
    if (role === 'guerrero') B.torso.push(pt(geoBox(bodyR * 2.3, 0.05 * H, bodyR * 1.8), C('#b02a2a'), [0, tH * 0.78, 0], null, [0, 0, 0.35]));
    if (role === 'soldado' || role === 'oficial') {
      const off = role === 'oficial', navy = C(off ? '#3a1e2a' : '#2b3556'), gold = C('#d4aa4c');
      B.head.push(pt(geoSph(hr * 1.17, 10, 7, 0, TAU, 0, 1.5), C('#1b2238'), [0, hr * 1.02, 0]));
      B.head.push(pt(geoBox(hr * 1.55, hr * 0.26, hr * 0.3), C('#7ae8ff'), [0, hr * 0.98, hr * 0.97], null, null, 2.4));
      B.head.push(pt(geoBox(hr * 0.16, hr * (off ? 0.9 : 0.5), hr * 1.5), gold, [0, hr * 1.95, -hr * 0.05]));
      B.torso.push(pt(geoBox(bodyR * 2.3, tH * 0.64, bodyR * 1.85), navy, [0, tH * 0.55, 0]));
      B.torso.push(pt(geoBox(bodyR * 2.45, tH * 0.09, bodyR * 1.95), gold, [0, tH * 0.9, 0]));
      B.torso.push(pt(geoBox(bodyR * 2.45, tH * 0.06, bodyR * 1.95), gold, [0, tH * 0.2, 0]));
      B.torso.push(pt(geoBox(0.07 * H, 0.07 * H, 0.02 * H), C('#f0d078'), [0, tH * 0.62, bodyR * 0.96], null, null, 0.9));
      [-1, 1].forEach(s => B.torso.push(pt(geoSph(0.075 * H * (off ? 1.25 : 1), 7, 5), off ? gold : navy.clone().multiplyScalar(1.3), [s * bodyR * 1.25, tH * 0.92, 0], [1, 0.7, 1.15])));
      if (off) B.torso.push(pt(geoBox(bodyR * 2.2, hipY + tH * 0.6, 0.012 * H), C('#a8242e'), [0, -hipY * 0.38 + tH * 0.1, -bodyR * 0.98], null, [0.08, 0, 0]));
      if (B.arms[1]) {   // lanza reglamentaria: asta con anillos dorados, punta de energía y borla
        const ay = -armLen * 0.95, wood = C('#5a4030');
        B.arms[1].push(pt(geoBox(0.022 * H, 0.022 * H, 1.2 * H), wood, [0, ay, 0.45 * H]));
        B.arms[1].push(pt(geoBox(0.034 * H, 0.034 * H, 0.05 * H), gold, [0, ay, 0.2 * H])); B.arms[1].push(pt(geoBox(0.034 * H, 0.034 * H, 0.05 * H), gold, [0, ay, 0.78 * H]));
        B.arms[1].push(pt(geoCone(0.036 * H, 0.17 * H, 4), C('#dfe6f4'), [0, ay, 1.13 * H], null, [Math.PI / 2, 0, 0]));
        B.arms[1].push(pt(geoCone(0.016 * H, 0.2 * H, 4), C('#6ae0ff'), [0, ay, 1.17 * H], null, [Math.PI / 2, 0, 0], 2.6));
        B.arms[1].push(pt(geoBox(0.05 * H, 0.05 * H, 0.04 * H), off ? C('#a8242e') : C('#2b6ad8'), [0, ay, 0.98 * H]));
        B.arms[1].push(pt(geoBox(0.025 * H, 0.025 * H, 0.1 * H), C('#6a7a8a'), [0, ay, -0.14 * H]));
      }
    }
    // ---- CLAN SERTITNIEV: guerreros con hacha, capitanes con espada y cuernos, el Jefe con corona de astas y hacha colosal, herreros con martillo ----
    if (role === 'clanguerrero' || role === 'clancapitan' || role === 'clanjefe') {
      const cap = role === 'clancapitan', jefe = role === 'clanjefe', iron = C(jefe ? '#2a2220' : '#3a3634'), fur = C(jefe ? '#cfc8bc' : cap ? '#6a4a38' : '#5a5048'), rust = C('#a8461e'), bone = C('#e8dcc0'), red = C('#8a1810'), leather = C('#3a2a20'), steel = C('#aab0b8');
      B.head.push(pt(geoSph(hr * 1.14, 10, 7, 0, TAU, 0, jefe ? 1.1 : 1.45), iron, [0, hr * 1.04, 0]));
      B.head.push(pt(geoBox(hr * 0.2, hr * 0.7, hr * 1.2), iron, [0, hr * 1.12, hr * 0.15])); B.head.push(pt(geoBox(hr * 0.7, hr * 0.16, hr * 0.12), C('#101010'), [0, hr * 1.0, hr * 1.02]));   // cresta y visera
      B.head.push(pt(geoBox(hr * 0.5, hr * 0.12, hr * 0.12), C('#ff5a1a'), [0, hr * 1.0, hr * 1.04], null, null, 2.2));
      if (jefe) {   // corona de astas
        for (let k = 0; k < 4; k++) [-1, 1].forEach(s => { const L = hr * (0.9 + k * 0.28); B.head.push(pt(geoCone(hr * 0.1, L, 4), bone, [s * hr * (0.5 + k * 0.16), hr * (1.5 + k * 0.5), -hr * 0.05 * k], null, [0.1 * k, 0, -s * (0.5 + k * 0.15)])); });
        B.head.push(pt(geoBox(hr * 1.9, hr * 0.14, hr * 0.16), C('#d8a83a'), [0, hr * 1.5, hr * 0.55], null, [0.4, 0, 0], 0.5));
      } else [-1, 1].forEach(s => { const L = hr * (cap ? 1.9 : 1.35); B.head.push(pt(geoCone(hr * 0.16, L, 5), bone, [s * hr * 1.0, hr * 1.35, 0], null, [0, 0, -s * 0.85])); B.head.push(pt(geoCone(hr * 0.1, L * 0.6, 5), bone, [s * hr * (1.0 + L * 0.5), hr * (1.35 + L * 0.5), 0], null, [0, 0, -s * 0.2])); });
      B.torso.push(pt(geoBox(bodyR * 2.3, tH * 0.66, bodyR * 1.9), leather, [0, tH * 0.55, 0]));
      B.torso.push(pt(geoBox(bodyR * 2.4, tH * 0.1, bodyR * 2.0), iron, [0, tH * 0.88, 0])); B.torso.push(pt(geoBox(bodyR * 2.4, tH * 0.08, bodyR * 2.0), rust, [0, tH * 0.22, 0], null, null, 0.2));
      for (let k = 0; k < 3; k++) B.torso.push(pt(geoBox(bodyR * 2.0, 0.012 * H, 0.012 * H), red, [0, tH * (0.42 + k * 0.1), bodyR * 0.97]));
      [-1, 1].forEach(s => { B.torso.push(pt(geoSph(0.11 * H * (jefe ? 1.5 : cap ? 1.25 : 1.05), 8, 6), fur, [s * bodyR * 1.3, tH * 0.92, 0], [1.15, 0.8, 1.3])); if (cap || jefe) B.torso.push(pt(geoCone(0.035 * H, 0.14 * H, 4), steel, [s * bodyR * 1.45, tH * 1.04, 0])); });
      B.torso.push(pt(geoTor(bodyR * 1.25, 0.05 * H * (jefe ? 1.4 : 1), 5, 12), fur, [0, tH * 0.98, 0], [1, 0.8, 1.1], [Math.PI / 2, 0, 0]));   // collar de piel
      for (let k = 0; k < 5; k++) B.torso.push(pt(geoCone(0.012 * H, 0.04 * H, 4), bone, [(k - 2) * bodyR * 0.3, tH * 0.8 - Math.abs(k - 2) * 0.012 * H, bodyR * 1.0], null, [Math.PI, 0, 0]));   // collar de colmillos
      if (cap || jefe) B.torso.push(pt(geoBox(bodyR * (jefe ? 2.6 : 2.2), hipY + tH * 0.55, 0.012 * H), jefe ? C('#6a0e0e') : red, [0, -hipY * 0.36 + tH * 0.12, -bodyR * 1.0], null, [0.1, 0, 0]));   // capa
      if (B.arms[1]) {   // armas verticales empuñadas (toda la pieza queda en el brazo para no partirse con el codo)
        const ay = -armLen * 0.95, wood = C('#4a3022'), gold = C('#d8a83a');
        if (jefe) {   // hacha colosal de dos manos
          B.arms[1].push(pt(geoBox(0.03 * H, 1.0 * H, 0.03 * H), wood, [0, ay + 0.2 * H, 0.05 * H])); B.arms[1].push(pt(geoBox(0.05 * H, 0.05 * H, 0.05 * H), gold, [0, ay - 0.04 * H, 0.05 * H])); B.arms[1].push(pt(geoBox(0.05 * H, 0.05 * H, 0.05 * H), gold, [0, ay + 0.3 * H, 0.05 * H]));
          B.arms[1].push(pt(geoBox(0.018 * H, 0.3 * H, 0.32 * H), steel, [0, ay + 0.58 * H, 0.2 * H])); B.arms[1].push(pt(geoBox(0.022 * H, 0.17 * H, 0.2 * H), C('#ff5a1a'), [0, ay + 0.58 * H, 0.22 * H], null, null, 1.6)); B.arms[1].push(pt(geoCone(0.03 * H, 0.22 * H, 4), steel, [0, ay + 0.8 * H, 0.05 * H])); B.arms[1].push(pt(geoCone(0.028 * H, 0.2 * H, 4), steel, [0, ay + 0.58 * H, -0.12 * H], null, [-Math.PI / 2, 0, 0]));
        } else if (cap) {   // sable
          B.arms[1].push(pt(geoBox(0.024 * H, 0.14 * H, 0.024 * H), leather, [0, ay + 0.0 * H, 0.04 * H])); B.arms[1].push(pt(geoBox(0.02 * H, 0.03 * H, 0.1 * H), rust, [0, ay + 0.08 * H, 0.04 * H]));
          B.arms[1].push(pt(geoBox(0.012 * H, 0.52 * H, 0.05 * H), steel, [0, ay + 0.36 * H, 0.05 * H], null, [0.08, 0, 0])); B.arms[1].push(pt(geoCone(0.026 * H, 0.1 * H, 4), steel, [0, ay + 0.68 * H, 0.07 * H], null, [0.08, 0, 0]));
        } else {   // hacha de guerra de doble filo
          B.arms[1].push(pt(geoBox(0.024 * H, 0.7 * H, 0.024 * H), wood, [0, ay + 0.17 * H, 0.04 * H])); B.arms[1].push(pt(geoBox(0.034 * H, 0.05 * H, 0.034 * H), rust, [0, ay + 0.04 * H, 0.04 * H]));
          B.arms[1].push(pt(geoBox(0.014 * H, 0.2 * H, 0.2 * H), steel, [0, ay + 0.46 * H, 0.14 * H])); B.arms[1].push(pt(geoCone(0.024 * H, 0.14 * H, 4), steel, [0, ay + 0.46 * H, -0.08 * H], null, [-Math.PI / 2, 0, 0]));
        }
      }
      if (B.arms[0] && !jefe) { const ay = -armLen * 0.9; B.arms[0].push(pt(geoCyl(0.16 * H, 0.16 * H, 0.022 * H, 12), C('#5a3a24'), [-0.07 * H, ay, 0.08 * H], null, [0, 0, Math.PI / 2])); B.arms[0].push(pt(geoCyl(0.07 * H, 0.07 * H, 0.03 * H, 8), iron, [-0.085 * H, ay, 0.08 * H], null, [0, 0, Math.PI / 2])); B.arms[0].push(pt(geoTor(0.16 * H, 0.012 * H, 4, 14), iron, [-0.075 * H, ay, 0.08 * H], null, [0, Math.PI / 2, 0])); }   // escudo redondo
    }
    if (role === 'clanherrero') {
      const leather = C('#4a3022'), steel = C('#9aa0a8');
      B.head.push(pt(geoBox(hr * 1.5, hr * 0.28, hr * 0.5), C('#3a3430'), [0, hr * 1.15, hr * 0.55])); [-1, 1].forEach(s => B.head.push(pt(geoCyl(hr * 0.26, hr * 0.26, hr * 0.2, 8), C('#c8a050'), [s * hr * 0.42, hr * 1.2, hr * 0.85], null, [Math.PI / 2, 0, 0], 0.8)));   // gafas de forja
      B.torso.push(pt(geoBox(bodyR * 2.2, tH * 0.8, bodyR * 0.2), leather, [0, tH * 0.45, bodyR * 0.95])); B.torso.push(pt(geoBox(bodyR * 2.2, hipY * 0.7, bodyR * 0.14), leather, [0, -hipY * 0.15, bodyR * 0.92]));   // mandil
      if (B.arms[1]) { const ay = -armLen * 0.95; B.arms[1].push(pt(geoBox(0.024 * H, 0.55 * H, 0.024 * H), C('#5a3a28'), [0, ay + 0.14 * H, 0.04 * H])); B.arms[1].push(pt(geoBox(0.1 * H, 0.09 * H, 0.1 * H), steel, [0, ay + 0.43 * H, 0.04 * H])); B.arms[1].push(pt(geoBox(0.05 * H, 0.02 * H, 0.05 * H), C('#ff5a1a'), [0, ay + 0.49 * H, 0.04 * H], null, null, 1.4)); }
    }
    if (role === 'guardia' || role === 'guerrero') {
      B.head.push(pt(geoSph(hr * 1.13, 10, 6, 0, TAU, 0, 1.35), C('#8a909c'), [0, hr * 1.05, 0]));
      B.torso.push(pt(geoBox(bodyR * 2.2, tH * 0.55, bodyR * 1.7), C('#7a808e'), [0, tH * 0.58, 0]));
      if (B.arms[1]) { B.arms[1].push(pt(geoCyl(0.011 * H, 0.011 * H, 1.1 * H, 5), C('#6a4a32'), [0.0, -armLen * 0.9 + 0.3 * H, 0.04 * H])); B.arms[1].push(pt(geoCone(0.02 * H, 0.09 * H, 4), C('#d8dce8'), [0.0, -armLen * 0.9 + 0.9 * H, 0.04 * H])); }
    }
  }
  // los accesorios que cuelgan por debajo del codo (armas, bastones, membranas) pasan al antebrazo para doblarse con él
  const shiftY = (p, dy) => { p.m.elements[13] += dy; return p; };
  if (detailed) for (let i = 0; i < nArms; i++) for (let k = B.arms[i].length - 1; k >= 0; k--) { const p = B.arms[i][k]; if (p.m.elements[13] < -armLen * 0.5 - 1e-4) { B.arms[i].splice(k, 1); B.fore[i].push(shiftY(p, armLen * 0.5)); } }
  if (opt.parts) {
    // modelo rígido para los aliens estáticos: se vuelve a unir todo en la pierna / el brazo / la cabeza
    if (detailed) {
      for (let i = 0; i < nArms; i++) B.fore[i].forEach(p => B.arms[i].push(shiftY(p, -armLen * 0.5)));
      for (let i = 0; i < 2; i++) { B.shin[i].forEach(p => B.legs[i].push(shiftY(p, -hipY * 0.5))); B.foot[i].forEach(p => B.legs[i].push(shiftY(p, -hipY * 0.96))); }
      B.jaw.forEach(p => B.head.push(p));
    }
    return { B, hipY, tH, H, W, bodyR, armLen, nArms, flags, hr };
  }
  // ensamblado
  const g = new THREE.Group(); const R = {};
  R.root = meshFromParts(B.root, ghost); g.add(R.root);
  R.hips = new THREE.Group(); R.hips.position.y = hipY; g.add(R.hips);
  R.torso = meshFromParts(B.torso, ghost); R.hips.add(R.torso);
  R.head = meshFromParts(B.head, ghost); R.head.position.y = tH + 0.01 * H; R.hips.add(R.head);
  if (detailed) {
    R.jaw = new THREE.Group(); R.jaw.position.set(J[0], J[1], J[2]); B.jaw.forEach(p => { p.m.elements[13] -= J[1]; p.m.elements[14] -= J[2]; }); R.jaw.add(meshFromParts(B.jaw, false)); R.head.add(R.jaw);
    R.lids = meshFromParts(B.lids, false); R.lids.visible = false; R.head.add(R.lids);
  }
  R.legs = [0, 1].map(i => { const l = new THREE.Group(); l.position.set((i ? 1 : -1) * 0.055 * H * W, 0, 0); l.add(meshFromParts(B.legs[i], ghost)); R.hips.add(l); return l; });
  if (detailed) {
    R.shins = []; R.feet = [];
    R.legs.forEach((l, i) => { const s = new THREE.Group(); s.position.y = -hipY * 0.5; s.add(meshFromParts(B.shin[i], false)); l.add(s); R.shins.push(s); const f = new THREE.Group(); f.position.y = -hipY * 0.46; f.add(meshFromParts(B.foot[i], false)); s.add(f); R.feet.push(f); });
  }
  R.arms = []; for (let i = 0; i < nArms; i++) { const a = new THREE.Group(); const side = i % 2 ? 1 : -1, row = i >> 1; a.position.set(side * (bodyR * 1.15 + 0.03 * H * W), tH * (0.93 - row * 0.28), 0); a.add(meshFromParts(B.arms[i], ghost)); R.hips.add(a); R.arms.push(a); }
  if (detailed) { R.fore = []; R.arms.forEach((a, i) => { const f = new THREE.Group(); f.position.y = -armLen * 0.5; f.add(meshFromParts(B.fore[i], false)); a.add(f); R.fore.push(f); }); }
  R.wings = []; if (has('wingsFeather')) [0, 1].forEach(s => { const w = new THREE.Group(); w.position.set((s ? 1 : -1) * 0.05 * H, tH * 0.8, -bodyR); w.add(meshFromParts(B.wings[s], ghost)); R.hips.add(w); R.wings.push(w); });
  g.traverse(o => { if (o.isMesh) o.frustumCulled = true; });
  return { group: g, R, H, flags, hr, tH };
}
G.buildHumanoid = buildHumanoid;

// Animación compartida de humanoides articulados: marcha con rodillas y pies, brazos con codos, balanceo de caderas,
// respiración, parpadeo, mandíbula al hablar, gestos, miedo, trabajo, apuntar y celebrar.
// S: { ph, mv, phase, talking, scared, working, aim, swing(0..1 | null), cheer, headYaw, headPitch }
G.animHum = function (R, F, S, dt, t) {
  const mv = S.mv, ph = S.ph, sw = Math.sin(ph) * 0.7 * mv, art = !!R.shins;
  const st = R.st || (R.st = { bt: 1 + Math.random() * 3, bc: 0, jaw: 0, sway: Math.random() * 6 });
  const scared = S.scared > 0 ? 1 : 0, idle = 1 - Math.min(1, mv * 2.5), kd = Math.min(1, dt * 8);
  // piernas
  R.legs[0].rotation.x = sw; R.legs[1].rotation.x = -sw;
  if (art) {
    const k0 = mv * 0.95 * Math.max(0, -Math.cos(ph)) + 0.05 + scared * 0.35, k1 = mv * 0.95 * Math.max(0, Math.cos(ph)) + 0.05 + scared * 0.35;
    R.shins[0].rotation.x = k0; R.shins[1].rotation.x = k1;
    R.feet[0].rotation.x = -(sw + k0) * 0.85; R.feet[1].rotation.x = -(-sw + k1) * 0.85;
  }
  // cadera, tronco y respiración
  const hy = F.hipY, bob = Math.abs(Math.sin(ph)) * 0.075 * hy * mv - (art ? 0.025 * hy * mv + scared * 0.07 * hy : 0) + (S.cheer ? Math.abs(Math.sin(t * 9)) * 0.1 * hy : 0);
  R.hips.position.y = hy + bob;
  const swayI = Math.sin(t * 0.55 + st.sway) * 0.035 * idle;
  R.hips.rotation.z = Math.sin(ph) * 0.045 * mv + swayI; R.hips.rotation.y = Math.sin(ph) * 0.07 * mv;
  R.torso.rotation.y = -Math.sin(ph) * 0.16 * mv; R.torso.rotation.z = -R.hips.rotation.z * 0.7; R.torso.rotation.x = 0.06 * mv + scared * 0.12 + Math.sin(t * 1.6 + st.sway) * 0.012;
  const br = Math.sin(t * 1.7 + st.sway); R.torso.scale.set(1 + br * 0.01, 1 + br * 0.014, 1 + br * 0.012);
  // brazos
  const spd = Math.sin(t * 3.5), tk = S.talking ? 1 : 0;
  R.arms.forEach((a, i) => {
    const side = i % 2 ? 1 : -1, row = i >> 1, fac = 1 - row * 0.5, mine = i < 2;
    let ax = sw * 0.8 * side * fac, az = side * (0.08 + scared * 1.8), fx = -(0.18 + 0.12 * mv), ay = 0;
    ax += Math.sin(t * 1.2 + i + st.sway) * 0.04 * idle;
    if (mv > 0.05) fx -= 0.9 * mv * Math.max(0, -ax) / 0.6;
    if (S.working) { ax = -0.9 + Math.sin(t * 3.5 + i) * 0.5 * (mine ? 1 : 0.4); fx = -1.25 + Math.sin(t * 3.5 + i + 1) * 0.5 * (mine ? 1 : 0.4); }
    if (S.talking && mine) { ax = -0.5 + Math.sin(t * 3.1 + i * 2.2) * 0.28; fx = -0.95 + Math.sin(t * 4.3 + i) * 0.45; az = side * (0.18 + Math.sin(t * 2.3 + i) * 0.08); }
    if (scared) fx = -0.5 + Math.sin(t * 14 + i) * 0.25;
    if (S.aim > 0.02 && mine) { if (i === 1) { ax = lerp(ax, -1.45, S.aim); fx = lerp(fx, -0.12, S.aim); az = lerp(az, -0.12, S.aim); } else { ax = lerp(ax, -1.2, S.aim); fx = lerp(fx, -0.55, S.aim); az = lerp(az, 0.2, S.aim); } }
    if (S.swing != null && S.swing > 0 && i === 1) { ax = -0.7 - 1.5 * Math.sin((1 - S.swing) * Math.PI); fx = -0.25; }
    if (S.cheer && mine) { ax = -2.6 + Math.sin(t * 9 + i) * 0.4; fx = -0.2 + Math.sin(t * 9 + i) * 0.3; az = side * 0.35; }
    a.rotation.x = ax; a.rotation.z = az; a.rotation.y = ay;
    if (R.fore) R.fore[i].rotation.x = fx;
  });
  // cabeza: mirada, asentir, mandíbula y parpadeo
  const hyaw = S.headYaw != null ? S.headYaw : Math.sin(t * 0.6 + S.phase) * 0.25;
  R.head.rotation.y += (hyaw - R.head.rotation.y) * Math.min(1, dt * 5);
  const hp = (S.headPitch || 0) + (S.talking ? Math.sin(t * 5.2) * 0.05 : 0) - scared * 0.1 + Math.sin(t * 0.8 + st.sway) * 0.02;
  R.head.rotation.x += (hp - R.head.rotation.x) * Math.min(1, dt * 6);
  if (R.jaw) { const open = S.talking ? 0.1 + Math.abs(Math.sin(t * 13 + S.phase)) * 0.22 : (scared ? 0.25 : 0); st.jaw += (open - st.jaw) * kd; R.jaw.rotation.x = st.jaw; }
  if (R.lids) { st.bt -= dt; if (st.bt <= 0) { st.bc = 0.13; st.bt = 2 + Math.random() * 4; } if (st.bc > 0) { st.bc -= dt; R.lids.visible = true; } else R.lids.visible = false; }
};

// ============ CRIATURAS ============
const KINDS = {
  // flyers
  bird: { t: 'flyer', wings: 2, body: [0.5, 0.4, 0.9], span: 2.2, speed: 11 }, hawk4: { t: 'flyer', wings: 4, body: [0.5, 0.35, 1.0], span: 2.4, speed: 12 },
  condor: { t: 'flyer', wings: 2, body: [0.6, 0.5, 1.1], span: 3.2, speed: 13 }, owl: { t: 'flyer', wings: 2, body: [0.7, 0.8, 0.7], span: 1.6, speed: 7 }, bat: { t: 'flyer', wings: 2, body: [0.4, 0.4, 0.7], span: 2.4, speed: 9 },
  songbird: { t: 'flyer', wings: 2, body: [0.45, 0.45, 0.8], span: 1.5, speed: 8 }, raven: { t: 'flyer', wings: 2, body: [0.5, 0.45, 0.9], span: 1.8, speed: 9 }, hummer: { t: 'flyer', wings: 2, body: [0.4, 0.4, 0.8], span: 1.5, speed: 6, hover: 1 },
  dragonfly: { t: 'flyer', wings: 4, body: [0.18, 0.18, 1.2], span: 1.6, speed: 7, hover: 1 },
  // floaters
  manta: { t: 'floater', shape: 'manta', speed: 3 }, jelly: { t: 'floater', shape: 'jelly', speed: 1.5 }, whale: { t: 'floater', shape: 'whale', speed: 2.5 }, leviathan: { t: 'floater', shape: 'whale', speed: 1.2 }, swarm: { t: 'swarm' },
  // walkers
  cat6: { t: 'walker', legs: 6, body: [0.4, 0.45, 1.1], speed: 2.4 }, bear6: { t: 'walker', legs: 6, body: [0.55, 0.6, 1.2], speed: 1.8 }, tank8: { t: 'walker', legs: 8, body: [0.9, 0.5, 1.4], speed: 1.0, flat: 1 },
  fox: { t: 'walker', legs: 4, body: [0.28, 0.32, 0.75], speed: 2.8 }, wolf: { t: 'walker', legs: 4, body: [0.3, 0.38, 0.9], speed: 3.0 }, antelope: { t: 'walker', legs: 4, body: [0.28, 0.4, 0.9], speed: 4.0, tall: 1 },
  goat: { t: 'walker', legs: 4, body: [0.3, 0.38, 0.8], speed: 2.2 }, deer: { t: 'walker', legs: 4, body: [0.3, 0.42, 0.9], speed: 3, tall: 1 }, hound: { t: 'walker', legs: 4, body: [0.3, 0.36, 0.85], speed: 3.2 },
  lizard: { t: 'walker', legs: 4, body: [0.2, 0.18, 0.9], speed: 2.5, low: 1 }, salamander: { t: 'walker', legs: 4, body: [0.2, 0.16, 0.8], speed: 1.8, low: 1 }, sunlizard: { t: 'walker', legs: 4, body: [0.18, 0.16, 0.7], speed: 2.6, low: 1 }, seagecko: { t: 'walker', legs: 4, body: [0.16, 0.14, 0.6], speed: 2.6, low: 1 },
  frog: { t: 'walker', legs: 4, body: [0.45, 0.4, 0.6], speed: 1.6, hop: 1 }, crab: { t: 'walker', legs: 6, body: [0.4, 0.2, 0.45], speed: 2.0, side: 1 }, beetle: { t: 'walker', legs: 6, body: [0.3, 0.2, 0.5], speed: 1.8, low: 1 },
  mechbug: { t: 'walker', legs: 6, body: [0.3, 0.2, 0.5], speed: 2.8, low: 1 }, dungbeetle: { t: 'walker', legs: 6, body: [0.5, 0.35, 0.7], speed: 1.4, low: 1 }, turtle: { t: 'walker', legs: 4, body: [0.5, 0.3, 0.7], speed: 0.9, flat: 1 },
  rodent: { t: 'walker', legs: 4, body: [0.15, 0.15, 0.3], speed: 3.8, low: 1 }, scorpion: { t: 'walker', legs: 6, body: [0.28, 0.14, 0.55], speed: 2.6, low: 1, tail: 1 }, blindhunter: { t: 'walker', legs: 4, body: [0.28, 0.42, 1.0], speed: 4.5 },
  armored: { t: 'walker', legs: 6, body: [0.45, 0.4, 0.9], speed: 2.2, flat: 1 }, flamingo: { t: 'walker', legs: 2, body: [0.22, 0.3, 0.5], speed: 1.6, long: 1 },
  slug: { t: 'crawler', speed: 0.5 }, sandworm: { t: 'worm', speed: 2.4, segs: 12 }, worm: { t: 'worm', speed: 1.0, segs: 7 }, dolphin: { t: 'swimmer', speed: 7 },
  // dimensiones
  wingeye: { t: 'wingeye', speed: 4 }, ghost: { t: 'ghostc', speed: 3.2 }, seussBeast: { t: 'walker', legs: 4, body: [0.45, 0.6, 0.8], speed: 2.2, tall: 1, seuss: 1 }, trashRoller: { t: 'walker', legs: 4, body: [0.4, 0.3, 0.6], speed: 2, low: 1 }
};
G.KINDS = KINDS;
function buildCreature(kind, color, size, glow, rng) {
  const K = KINDS[kind] || KINDS.bird; const col = C(color), dark = col.clone().multiplyScalar(0.45), light = col.clone().lerp(new THREE.Color(1, 1, 1), 0.35); const s = size || 1; const g = glow || 0;
  const B = { body: [], legs: [], wings: [[], [], [], []], tail: [] }; const info = { type: K.t, speed: (K.speed || 2) * (0.85 + rng() * 0.3), radius: 0.5 * s, legs: [], wings: [], K, color };
  const grp = new THREE.Group(); let eyeCol = g > 0.3 ? C('#ffffff') : C('#101010');
  const add = (list, geo, c, pos, scl, rot, gl) => list.push(pt(geo, c, pos, scl, rot, gl || 0));
  if (K.t === 'walker') {
    const [bx, by, bz] = K.body.map(v => v * s), legL = (K.low ? 0.16 : K.long ? 0.9 : K.tall ? 0.8 : K.flat ? 0.3 : 0.55) * s * (K.legs >= 6 ? 0.8 : 1);
    const cy = legL + by * 0.8;
    add(B.body, geoSph(1, 10, 8), col, [0, cy, 0], [bx, by, bz], null, g * 0.2);
    add(B.body, geoSph(1, 8, 6), light, [0, cy - by * 0.2, bz * 0.05], [bx * 0.85, by * 0.7, bz * 0.7], null, 0);
    const hs = Math.max(bx, by) * 0.62, hz = bz * 0.95, hy = cy + by * (K.long ? 2.2 : K.tall ? 0.9 : 0.45);
    if (K.long) add(B.body, geoCyl(0.04 * s, 0.05 * s, 0.9 * s, 5), col, [0, cy + by + 0.35 * s, hz * 0.5], null, [0.3, 0, 0]);
    else if (K.tall) add(B.body, geoCyl(0.07 * s, 0.1 * s, 0.5 * s, 6), col, [0, cy + by * 0.7, hz * 0.7], null, [0.6, 0, 0]);
    add(B.body, geoSph(1, 9, 7), col, [0, hy, hz * (K.long ? 0.85 : 1.1)], [hs, hs * 0.9, hs * 1.05]);
    add(B.body, geoCone(hs * 0.45, hs * 1.0, 6), light, [0, hy - hs * 0.15, hz * 1.1 + hs * 0.9], null, [Math.PI / 2, 0, 0]);
    [-1, 1].forEach(sd => { add(B.body, geoSph(hs * 0.16, 6, 5), eyeCol, [sd * hs * 0.5, hy + hs * 0.2, hz * 1.1 + hs * 0.7], null, null, g > 0.3 ? 2.4 : 0); if (K.tall || K.t === 'walker' && !K.low && !K.flat) add(B.body, geoCone(hs * 0.2, hs * 0.8, 4), dark, [sd * hs * 0.45, hy + hs * 0.95, hz * 1.05], null, [-0.2, 0, sd * 0.3]); });
    if (K.flat) add(B.body, geoSph(1, 10, 6, 0, TAU, 0, 1.6), dark, [0, cy + by * 0.4, 0], [bx * 1.1, by * 0.8, bz * 1.05]);
    if (K.tail) { for (let i = 0; i < 4; i++) add(B.body, geoSph(0.07 * s * (1 - i * 0.12), 5, 4), col, [0, cy + by * 0.4 + i * 0.16 * s, -bz * (1.0 + i * 0.2)], null, null, 0); add(B.body, geoCone(0.05 * s, 0.2 * s, 4), dark, [0, cy + by * 0.4 + 0.7 * s, -bz * 1.5], null, [-2.2, 0, 0], g * 0.6); }
    else add(B.body, geoCone(0.08 * s, 0.5 * s, 5), dark, [0, cy, -bz * 1.15], null, [-1.9, 0, 0]);
    if (K.seuss) { for (let i = 0; i < 6; i++) add(B.body, geoSph(0.18 * s, 6, 5), C(['#ff4a8a', '#4affd0', '#ffd24a', '#b86aff'][i % 4]), [(i % 2 ? 1 : -1) * 0.3 * s, cy + by * (0.4 + i * 0.12), -0.1 * s * i]); }
    const mk = rng();
    if (mk < 0.4) for (let i = 0; i < 7; i++) add(B.body, geoSph(0.09 * s * (0.6 + rng()), 5, 4), dark, [(rng() - 0.5) * bx * 1.4, cy + by * (0.5 + rng() * 0.42), (rng() - 0.5) * bz * 1.5], [1, 0.45, 1]);
    else if (mk < 0.72) for (let i = 0; i < 4; i++) add(B.body, geoSph(1, 6, 4), dark, [0, cy + by * 0.86, -bz * 0.55 + i * bz * 0.4], [bx * 0.8, by * 0.14, 0.05 * s]);
    if (!K.low && !K.flat && rng() < 0.5) [-1, 1].forEach(sd => add(B.body, geoCone(hs * 0.28, hs * 0.9, 4), light, [sd * hs * 0.6, hy + hs * 0.75, hz * 1.0], null, [0, 0, -sd * 0.5]));
    const n = K.legs, rows = Math.max(1, Math.round(n / 2)); info.legs = [];
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, row = i >> 1, z = rows === 1 ? 0 : lerp(bz * 0.7, -bz * 0.7, row / (rows - 1)); const lp = [];
      add(lp, geoCyl(0.045 * s, 0.06 * s, legL, 5), col, [0, -legL / 2, 0]); add(lp, geoSph(0.06 * s, 5, 4), dark, [0, -legL, 0.02 * s], [1, 0.6, 1.4]);
      const lg = new THREE.Group(); lg.position.set(side * bx * (K.side ? 0.9 : 0.75), legL, z); lg.add(meshFromParts(lp)); grp.add(lg); info.legs.push(lg);
    }
    info.bodyMesh = meshFromParts(B.body); grp.add(info.bodyMesh); info.radius = Math.max(bx, bz) * 1.1 + 0.2; info.height = cy + by + hs; info.hop = K.hop; info.hostile = false;
  } else if (K.t === 'flyer' || K.t === 'wingeye') {
    if (K.t === 'wingeye') {
      const r = 0.5 * s; add(B.body, geoSph(r, 14, 10), C('#f8f8ff'), [0, 0, 0]); add(B.body, geoSph(r * 0.52, 12, 9), C(color), [0, 0, r * 0.62], [1, 1, 0.5], null, 0.6); add(B.body, geoSph(r * 0.24, 8, 6), C('#050508'), [0, 0, r * 0.84], [1, 1, 0.4]); add(B.body, geoSph(r * 0.06, 5, 4), C('#ffffff'), [r * 0.08, r * 0.08, r * 0.9], null, null, 2);
      for (let w = 0; w < 2; w++) for (let k = 0; k < 6; k++) B.wings[w].push(pt(geoBox(0.025 * s, 0.12 * s, (0.55 - k * 0.04) * s), C('#ffffff'), [(w ? 1 : -1) * (0.05 * k) * s, 0.0, -(0.1 + k * 0.1) * s * 0.0], null, [0, (w ? -1 : 1) * (0.2 + k * 0.1), (w ? -1 : 1) * 0.15], 0.35));
      info.eye = true; info.radius = 0.8 * s;
    } else {
      const [bx, by, bz] = K.body.map(v => v * s * (K.t === 'flyer' && K.span > 2.5 ? 1.3 : 1));
      add(B.body, geoSph(1, 9, 7), col, [0, 0, 0], [bx, by, bz], null, g * 0.2); add(B.body, geoSph(1, 8, 6), col.clone().lerp(new THREE.Color(1, 1, 1), 0.2), [0, 0, bz * 0.95], [bx * 0.55, by * 0.55, bx * 0.7]); add(B.body, geoCone(bx * 0.18, bz * 0.45, 5), C('#e8b84a'), [0, -by * 0.1, bz * 1.35], null, [Math.PI / 2, 0, 0]);
      add(B.body, geoCone(bx * 0.6, bz * 1.1, 4), dark, [0, 0, -bz * 1.35], [1, 0.25, 1], [-Math.PI / 2, 0, 0], g * 0.4); [-1, 1].forEach(sd => add(B.body, geoSph(bx * 0.09, 5, 4), eyeCol, [sd * bx * 0.28, by * 0.15, bz * 1.15], null, null, g > 0.3 ? 2.4 : 0));
      const sp = K.span * s * 0.5; const nw = K.wings;
      for (let w = 0; w < 2; w++) for (let q = 0; q < nw / 2; q++) { const L = sp * (1 - q * 0.25); B.wings[w + q * 2].push(pt(geoBox(L, 0.03 * s, bz * (1.0 - q * 0.2)), q ? light : dark, [(w ? 1 : -1) * L / 2, 0, -q * bz * 0.5], null, null, g * 0.3)); }
      info.radius = Math.max(bx, bz) + 0.3 * s;
    }
    info.bodyMesh = meshFromParts(B.body); grp.add(info.bodyMesh);
    const wingN = K.t === 'wingeye' ? 2 : K.wings; info.wings = [];
    for (let w = 0; w < wingN; w++) { const wg = new THREE.Group(); wg.position.set((w % 2 ? 1 : -1) * 0.2 * s, 0, 0); wg.add(meshFromParts(B.wings[w])); grp.add(wg); info.wings.push(wg); wg.userData.side = w % 2 ? 1 : -1; }
    info.height = 1;
  } else if (K.t === 'floater') {
    if (K.shape === 'manta') { const W = 2.2 * s; add(B.body, geoSph(1, 12, 8), col, [0, 0, 0], [W, 0.22 * s, W * 0.7], null, g * 0.2); add(B.body, geoCone(0.1 * s, 3 * s, 4), dark, [0, 0, -W * 0.7 - 1.3 * s], null, [-Math.PI / 2, 0, 0]); for (let i = 0; i < 6; i++) add(B.body, geoSph(0.06 * s, 5, 4), C('#ffffff'), [(i - 2.5) * 0.5 * s, 0.2 * s, W * 0.1], null, null, 2); info.radius = W; }
    else if (K.shape === 'jelly') { add(B.body, geoSph(1, 12, 8, 0, TAU, 0, 1.6), col, [0, 0.6 * s, 0], [0.8 * s, 0.7 * s, 0.8 * s], null, g * 0.8); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; add(B.body, geoCyl(0.02 * s, 0.01 * s, 1.4 * s, 4), light, [Math.cos(a) * 0.5 * s, -0.1 * s, Math.sin(a) * 0.5 * s], null, null, g * 1.2); } add(B.body, geoSph(0.3 * s, 8, 6), light, [0, 0.6 * s, 0], null, null, g * 1.5); info.radius = 0.9 * s; }
    else { add(B.body, geoSph(1, 14, 10), col, [0, 0, 0], [1.2 * s, 0.9 * s, 3.2 * s]); add(B.body, geoSph(1, 12, 8), col.clone().lerp(new THREE.Color(1, 1, 1), 0.3), [0, -0.5 * s, 0.4 * s], [1.0 * s, 0.5 * s, 2.6 * s]); add(B.body, geoCone(0.8 * s, 2.6 * s, 4), dark, [0, 0, -3.8 * s], [1, 0.4, 1], [-Math.PI / 2, 0, 0]); [-1, 1].forEach(sd => { add(B.body, geoBox(1.6 * s, 0.1 * s, 0.8 * s), dark, [sd * 1.6 * s, -0.4 * s, 0.6 * s], null, [0, 0, sd * -0.35]); add(B.body, geoSph(0.12 * s, 6, 5), C('#ffffff'), [sd * 0.95 * s, 0.25 * s, 2.2 * s], null, null, 0.6); }); info.radius = 3.4 * s; }
    info.bodyMesh = meshFromParts(B.body); grp.add(info.bodyMesh);
  } else if (K.t === 'worm' || K.t === 'crawler') {
    const n = K.segs || 5; info.segs = [];
    for (let i = 0; i < n; i++) { const r = (K.t === 'crawler' ? 0.3 : 0.6 + (1 - Math.abs(i / n - 0.4)) * 0.5) * s * (1 - i / n * 0.5); const sg = meshFromParts([pt(geoSph(r, 8, 6), i % 2 ? col : col.clone().multiplyScalar(0.8), [0, 0, 0], [1, 0.85, 1], null, g * 0.3)]); grp.add(sg); info.segs.push({ m: sg, r }); if (i === 0) { const ey = meshFromParts([pt(geoSph(r * 0.18, 5, 4), eyeCol, [r * 0.4, r * 0.4, r * 0.7], null, null, g > 0.3 ? 2 : 0), pt(geoSph(r * 0.18, 5, 4), eyeCol, [-r * 0.4, r * 0.4, r * 0.7], null, null, g > 0.3 ? 2 : 0)]); sg.add(ey); } }
    info.radius = 1.2 * s; info.trail = []; info.n = n;
  } else if (K.t === 'swimmer') {
    add(B.body, geoSph(1, 12, 8), col, [0, 0, 0], [0.4 * s, 0.4 * s, 1.5 * s]); add(B.body, geoCone(0.15 * s, 0.6 * s, 5), col, [0, 0, 1.8 * s], null, [Math.PI / 2, 0, 0]); add(B.body, geoBox(0.04 * s, 0.6 * s, 0.4 * s), dark, [0, 0.55 * s, 0], null, [-0.4, 0, 0]); add(B.body, geoBox(0.9 * s, 0.05 * s, 0.4 * s), dark, [0, 0, -1.5 * s]); [-1, 1].forEach(sd => add(B.body, geoBox(0.5 * s, 0.04 * s, 0.3 * s), dark, [sd * 0.4 * s, -0.2 * s, 0.5 * s], null, [0, 0, sd * -0.5]));
    info.bodyMesh = meshFromParts(B.body); grp.add(info.bodyMesh); info.radius = 1.4 * s;
  } else if (K.t === 'swarm') {
    const N = 40, pos = new Float32Array(N * 3); const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: new THREE.Color(col.r * 3, col.g * 3, col.b * 3), size: 0.35, sizeAttenuation: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    const pts = new THREE.Points(gg, pm); pts.frustumCulled = false; grp.add(pts); info.points = pts; info.radius = 2; info.N = N; info.seeds = Array.from({ length: N }, () => [rng() * 6, rng() * 6, rng() * 6]);
    const li = new THREE.PointLight(col.getHex(), 2.4, 24, 2); grp.add(li); info.light = li;
  } else if (K.t === 'ghostc') {
    const sp = { name: 'Espectro', h: 2.4 * s * 0.8, w: 0.9, skin: '#c8c8d8', eye: '#ff2a2a', ex: ['ghost'], cloth: '#2a0a0a', pitch: 0.5 };
    const hum = buildHumanoid(sp, rng); grp.add(hum.group); info.hum = hum; info.radius = 0.9; info.height = hum.H;
  }
  if (grp && info.bodyMesh) { }
  info.group = grp; info.K = K; info.scale = s; info.hp = 20 + s * 25 * (K.legs >= 6 ? 1.3 : 1); info.maxHp = info.hp; info.glow = g;
  return info;
}
G.buildCreature = buildCreature;

// ============ chispas ============
class Sparks {
  constructor(scene) {
    this.N = 220; this.pos = new Float32Array(this.N * 3); this.col = new Float32Array(this.N * 3); this.vel = new Float32Array(this.N * 3); this.life = new Float32Array(this.N); this.i = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, sizeAttenuation: true })); this.pts.frustumCulled = false; scene.add(this.pts);
    for (let i = 0; i < this.N; i++) this.pos[i * 3 + 1] = -9999;
  }
  burst(p, color, n) { const c = new THREE.Color(color); for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.N; this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z; this.vel[i * 3] = (Math.random() - 0.5) * 6; this.vel[i * 3 + 1] = Math.random() * 5; this.vel[i * 3 + 2] = (Math.random() - 0.5) * 6; this.life[i] = 0.5 + Math.random() * 0.5; this.col[i * 3] = c.r * 3; this.col[i * 3 + 1] = c.g * 3; this.col[i * 3 + 2] = c.b * 3; } }
  update(dt) { for (let i = 0; i < this.N; i++) { if (this.life[i] <= 0) { this.pos[i * 3 + 1] = -9999; continue; } this.life[i] -= dt; this.vel[i * 3 + 1] -= 12 * dt; this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt; const f = clamp(this.life[i] * 2, 0, 1); } this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.color.needsUpdate = true; }
}

// ============ rutinas ============
const JOBS = {
  aethelgard: ['tallando agujas de obsidiana', 'tejiendo puentes de luz', 'afinando los árboles de vidrio'], thalassia: ['cultivando perlas de memoria', 'pastoreando medusas', 'cuidando las cúpulas de coral'],
  ignis: ['forjando hierro meteórico', 'vigilando los tubos de lava', 'cosechando cactus de obsidiana'], sylvaria: ['tejiendo lianas', 'hablando con el bosque', 'recolectando hongos'],
  chronos9: ['calibrando relojes solares', 'excavando búnkeres', 'recolectando savia cristalina'], borealis: ['contando historias junto al géiser', 'tallando hielo', 'cazando búhos de nieve'],
  aetheris: ['inflando globos de seda', 'pescando esporas', 'cartografiando corrientes'], ferrum: ['soldando piezas nuevas', 'reciclando chatarra', 'consultando el zumbido del núcleo'],
  umbra7: ['reparando las murallas del viento', 'cuidando girasoles negros', 'vigilando la franja'], vespera: ['alimentando faroles de esporas', 'recogiendo néctar de sauce', 'remando entre raíces'],
  gemina: ['apuntando el láser al planeta hermano', 'puliendo lentes', 'registrando conjunciones'], kharak: ['esculpiendo la pared del cañón', 'engrasando teleféricos', 'midiendo la profundidad'],
  nebula3: ['avivando la chimenea volcánica', 'escuchando la oscuridad', 'recogiendo raíces minerales'], aurelia: ['plegando pabellones', 'afinando velas de trineo', 'escuchando la hierba'],
  crystallis: ['puliendo espejos', 'cosechando agua en cápsulas', 'hablando con destellos'], mycelia: ['cuidando esporas', 'excavando tallos', 'soñando en voz alta'],
  pyros: ['contando estrellas fugaces', 'reparando escudos deflectores', 'vigilando el anillo'], lumina: ['avivando la luz de las flores', 'domando insectos luminosos', 'pintando con luz'],
  gravitas: ['apilando piedra basáltica', 'cargando roca', 'afirmando cimientos'], harmonia: ['ensayando armonías', 'afinando cañas', 'cantando en el anfiteatro'],
  chronos0: ['descifrando inscripciones', 'catalogando ruinas', 'copiando glifos'], zefiria: ['remendando velas', 'leyendo las mareas', 'pescando'],
  omega: ['observando el disco de acreción', 'calculando dilataciones', 'meditando'],
  cielo: ['cantando himnos de luz', 'vigilando los ojos'], infierno: ['acechando', 'rondando la lava'], entidades: ['inventando rimas', 'torciendo casas'], g88: ['transportando residuos', 'compactando basura']
};
function schedule(npc, hr) {
  const h = (hr + npc.off + 24) % 24;
  if (h >= 22.0 || h < 6.0) return { k: 'sleep', t: npc.home, a: 'durmiendo en su casa' };
  if (h < 7.5) return { k: 'home', t: npc.homeNear, a: 'desayunando y preparándose' };
  if (h < 12) return { k: 'work', t: npc.work, a: npc.job };
  if (h < 13.5) return { k: 'lunch', t: npc.lunch, a: 'almorzando en la plaza' };
  if (h < 17.5) return { k: 'work', t: npc.work, a: npc.job };
  if (h < 21) return { k: 'leisure', t: npc.leisure, a: pick(Math.random, ['charlando con vecinos', 'paseando', 'descansando en la plaza']) };
  return { k: 'home', t: npc.home, a: 'volviendo a casa' };
}

G.NPC = class NPC {
  constructor(life, v, idx, bld, rng, spec) {
    this.life = life; this.w = life.w; this.v = v; this.spec = spec; this.rng = rng; this.id = v.id + '#' + idx;
    this.name = makeName(rng); this.pers = pick(rng, PERSONALITIES); this.off = (rng() - 0.5) * 1.6;
    const pc = v.cx, pz = v.cz; this.home = bld ? { x: bld.door.x, z: bld.door.z } : { x: pc + 20, z: pz + 20 };
    this.homeNear = { x: this.home.x + (rng() - 0.5) * 3, z: this.home.z + (rng() - 0.5) * 3 };
    const a = rng() * TAU, d = 8 + rng() * 18; this.work = { x: pc + Math.cos(a) * d, z: pz + Math.sin(a) * d };
    const a2 = rng() * TAU; this.lunch = { x: pc + Math.cos(a2) * 6, z: pz + Math.sin(a2) * 6 }; const a3 = rng() * TAU; this.leisure = { x: pc + Math.cos(a3) * (10 + rng() * 14), z: pz + Math.sin(a3) * (10 + rng() * 14) };
    const rl = idx % 11; this.role = rl === 3 || rl === 8 ? 'niño' : rl === 5 ? 'anciano' : rl === 1 || rl === 7 ? 'guardia' : rl === 9 ? 'comerciante' : 'adulto';
    this.job = pick(rng, JOBS[this.w.def.id] || JOBS.cielo);
    this.warrior = !!(G.social && G.social.isWarrior(v, this.w.def.id));
    if (this.warrior && (this.role === 'adulto' || this.role === 'guardia') && idx % 3 !== 2) this.role = 'guerrero';
    if (this.role === 'guerrero') this.job = pick(rng, ['afilando lanzas', 'entrenando con la lanza', 'montando guardia con orgullo', 'forjando escudos', 'vigilando las murallas']);
    else if (this.role === 'niño') this.job = pick(rng, ['jugando a perseguirse', 'saltando por la plaza', 'recogiendo piedras brillantes', 'inventando un juego']);
    else if (this.role === 'anciano') this.job = pick(rng, ['contando historias de antaño', 'descansando con su bastón', 'recordando tiempos mejores']);
    else if (this.role === 'guardia') this.job = pick(rng, ['vigilando la aldea', 'patrullando el perímetro', 'montando guardia']);
    else if (this.role === 'comerciante') this.job = pick(rng, ['vendiendo provisiones', 'regateando en la plaza', 'ordenando su puesto']);
    this.pos = new THREE.Vector3(); this.yaw = rng() * TAU; this.speedMul = 0.85 + rng() * 0.3;
    this.hp = this.role === 'guerrero' ? 70 : this.role === 'guardia' ? 55 : 40; this.dead = 0; this.scared = 0; this.talking = false; this.inside = false; this.phase = rng() * 6; this.state = 'idle'; this.target = null; this.act = '';
    const built = buildHumanoid(spec, rng, { role: this.role }); this.mesh = built.group; this.B = built; this.mesh.visible = false; this.w.group.add(this.mesh); this.moving = 0;
    const rs = this.role === 'niño' ? 0.62 : this.role === 'anciano' ? 0.93 : this.role === 'guardia' ? 1.06 : this.role === 'guerrero' ? 1.1 : 1; this.mesh.scale.setScalar(rs);
    if (this.role === 'niño') this.speedMul *= 1.25;
    this.radius = 0.55; this.H = built.H * rs; this.canTalk = true;
    // posición inicial según horario
    const hr = this.hour(); const s = schedule(this, hr); this.sched = s;
    this.pos.set(s.t.x + (rng() - 0.5) * 2, 0, s.t.z + (rng() - 0.5) * 2); this.pos.y = this.w.heightAt(this.pos.x, this.pos.z); this.inside = s.k === 'sleep'; this.act = s.a;
  }
  hour() { const w = this.w; return w.cfg.fixedTime != null ? w.rtime : w.time; }
  dispose() { this.w.group.remove(this.mesh); disposeObj(this.mesh); }
  update(dt, t, pp) {
    const w = this.w; if (this.dead > 0) { this.dead += dt; this.mesh.rotation.x = Math.min(1.5, this.dead * 3); this.mesh.position.y -= dt * 0.02; if (this.dead > 8) this.mesh.visible = false; return; }
    this.scared = Math.max(0, this.scared - dt);
    const hr = this.hour(); const s = schedule(this, hr); this.sched = s; if (!this.scared) this.act = s.a;
    let tx, tz, spd = 1.25 * this.speedMul;
    const dPlayer = pp ? Math.hypot(pp.x - this.pos.x, pp.z - this.pos.z) : 999;
    const ov = G.social ? G.social.override(this, dt, pp, dPlayer) : null;
    if (this.talking) { tx = this.pos.x; tz = this.pos.z; spd = 0; }
    else if (ov) { tx = ov.tx; tz = ov.tz; spd = ov.spd; if (ov.act) this.act = ov.act; }
    else if (this.scared > 0) { const ax = this.pos.x - this.scareFrom.x, az = this.pos.z - this.scareFrom.z, l = Math.hypot(ax, az) || 1; tx = this.pos.x + ax / l * 20; tz = this.pos.z + az / l * 20; spd = 4.2; }
    else { tx = s.t.x; tz = s.t.z; }
    const dx = tx - this.pos.x, dz = tz - this.pos.z, dist = Math.hypot(dx, dz);
    if (s.k === 'sleep' && dist < 1.6 && !this.scared && !ov) { this.inside = true; } else if (ov || s.k !== 'sleep' || dist > 3) this.inside = false;
    this.moving += ((dist > 1.1 && spd > 0 ? 1 : 0) - this.moving) * Math.min(1, dt * 6);
    if (dist > 1.1 && spd > 0 && !this.inside) {
      const ls = this.talking ? 0 : spd; this.pos.x += dx / dist * ls * dt; this.pos.z += dz / dist * ls * dt;
      const c = w.collide(this.pos.x, this.pos.z, 0.5); this.pos.x = c.x; this.pos.z = c.z;
      const ty = Math.atan2(dx, dz); this.yaw += wrapAngle(ty - this.yaw) * Math.min(1, dt * 6);
    }
    if (this.talking && pp) { const ty = Math.atan2(pp.x - this.pos.x, pp.z - this.pos.z); this.yaw += wrapAngle(ty - this.yaw) * Math.min(1, dt * 6); }
    else if (ov && ov.face) { const ty = Math.atan2(ov.face.x - this.pos.x, ov.face.z - this.pos.z); this.yaw += wrapAngle(ty - this.yaw) * Math.min(1, dt * 9); }
    const gh = w.heightAt(this.pos.x, this.pos.z); this.pos.y += (Math.max(gh, w.waterLevel - 0.3) - this.pos.y) * Math.min(1, dt * 10);
    // visibilidad
    const vis = !this.inside && dPlayer < 240; this.mesh.visible = vis; if (!vis) return;
    this.mesh.position.copy(this.pos); this.mesh.rotation.y = this.yaw;
    this.animate(dt, t, dPlayer, pp);
  }
  animate(dt, t, dPlayer, pp) {
    const R = this.B.R, F0 = this.B.flags, ph = this.phase + t * (4.2 + this.moving * 3) * (this.scared > 0 ? 1.5 : 1), mv = this.moving, sw = Math.sin(ph) * 0.7 * mv;
    if (F0.ghost) { R.hips.position.y = this.B.flags.hipY + 0.15 + Math.sin(t * 1.4 + this.phase) * 0.14; R.hips.rotation.z = Math.sin(t + this.phase) * 0.06; R.head.rotation.y = Math.sin(t * 0.7) * 0.4; return; }
    const working = this.sched && this.sched.k === 'work' && mv < 0.2 && this.scared <= 0;
    // la cabeza sigue al jugador cuando está cerca
    let headYaw = null; if (pp && dPlayer < 9 && !this.scared) headYaw = clamp(wrapAngle(Math.atan2(pp.x - this.pos.x, pp.z - this.pos.z) - this.yaw), -1.0, 1.0);
    G.animHum(R, F0, { ph, mv, phase: this.phase, talking: this.talking, scared: this.scared, working, swing: this.swing > 0 ? this.swing / 0.45 : null, headYaw, headPitch: headYaw != null ? 0.05 : 0 }, dt, t);
    if (R.wings && R.wings.length) R.wings.forEach((wg, i) => { wg.rotation.z = (i ? -1 : 1) * (0.2 + Math.sin(t * 2 + this.phase) * 0.15); });
  }
  hurt(d, from, by) {
    if (this.dead) return; this.hp -= d; this.scared = 14; this.scareFrom = from.clone(); this.talking = false; if (G.dialogue && G.dialogue.cur && G.dialogue.cur.ref === this) G.dialogue.close();
    const combat = this.role === 'guerrero' || this.role === 'guardia';
    UI.subtitle(this.name + ': ' + pick(Math.random, combat ? ['¡Te arrepentirás!', '¡A las armas!', '¡Aquí tienes tu merecido!'] : ['¡Ay! ¿Por qué?', '¡Detente, violento!', '¡Socorro!', '¡Guardias!', '¡Aléjate de mí!']), 2200); A.talkBlip(1.8);
    const byPlayer = !by || by.incited || (by.fol && by.fol.mode);
    if (byPlayer) G.player.wary = 160;
    if (G.social) G.social.onHurt(this, by, byPlayer);
    if (byPlayer && G.law) G.law.onVillagerHit(this, this.hp <= 0);
    if (this.hp <= 0) { this.dead = 0.01; if (byPlayer) UI.toast('Has matado a un habitante. Los demás no te perdonarán pronto.', 4000); this.life.alarm(this.pos, 70, true); if (G.social) G.social.onDeath(this); } else this.life.alarm(this.pos, 30, true);
  }
};
const NPC = G.NPC;

// ============ CRIATURAS (instancias) ============
class Creature {
  constructor(life, def, pos, rng) {
    this.life = life; this.w = life.w; this.def = def; this.rng = rng; const jc = new THREE.Color(def.c || '#999999'); jc.offsetHSL((rng() - 0.5) * 0.05, (rng() - 0.5) * 0.12, (rng() - 0.5) * 0.12);
    this.info = buildCreature(def.k, '#' + jc.getHexString(), (def.s || 1) * (0.82 + rng() * 0.4), def.glow || 0, rng); this.kind = def.k; this.hostile = !!def.hostile || this.info.type === 'ghostc';
    this.pos = pos.clone(); this.anchor = pos.clone(); this.yaw = rng() * TAU; this.t0 = rng() * 100; this.state = 'wander'; this.timer = 0; this.dir = new THREE.Vector3(); this.hp = this.info.hp; this.dead = 0; this.cool = 0; this.vy = 0; this.alt = 0;
    this.mesh = this.info.group; this.w.group.add(this.mesh); this.talkable = this.info.type === 'wingeye'; this.name = this.info.type === 'wingeye' ? 'Ojo con Alas' : this.info.type === 'ghostc' ? 'Fantasma' : null;
    this.alt = this.info.type === 'flyer' ? 14 + rng() * 28 : this.info.type === 'floater' ? (this.info.K.shape === 'whale' ? 60 + rng() * 60 : this.info.K.shape === 'jelly' ? 3 + rng() * 6 : 10 + rng() * 14) : this.info.type === 'wingeye' ? 3 + rng() * 14 : this.info.type === 'ghostc' ? 0.6 : 0;
    this.pers = pick(rng, PERSONALITIES); this.phase = rng() * 6; this.aggro = false; this.speed = this.info.speed;
    this.hist = [];
  }
  dispose() { this.w.group.remove(this.mesh); disposeObj(this.mesh); }
  update(dt, t, pp) {
    const w = this.w, I = this.info, T = I.type;
    if (this.dead > 0) { this.dead += dt; this.mesh.rotation.z = Math.min(1.5, this.dead * 2); this.pos.y = Math.max(w.heightAt(this.pos.x, this.pos.z), this.pos.y - dt * 8); this.mesh.position.copy(this.pos); if (this.dead > 45) this.mesh.visible = false; return; }
    const dPlayer = pp ? Math.hypot(pp.x - this.pos.x, pp.z - this.pos.z) : 999; this.cool -= dt; this.timer -= dt;
    // IA: decide dirección
    const hostile = this.hostile && G.player.where === 'outside' && dPlayer < (T === 'ghostc' ? 70 : 38);
    let speed = this.speed; let tx = this.pos.x, tz = this.pos.z;
    if (this.talking) speed = 0;
    else if (hostile) { tx = pp.x; tz = pp.z; speed *= 1.35; this.aggro = true; if (dPlayer < (T === 'ghostc' ? 1.6 : 2.0) && this.cool <= 0) { this.cool = 1.1; G.player.hurt(T === 'ghostc' ? 14 : 11); if (T === 'ghostc') A.play('scream'); } }
    else {
      if (this.timer <= 0) { this.timer = 3 + this.rng() * 6; const a = this.rng() * TAU, d = 10 + this.rng() * (T === 'flyer' ? 80 : 30); this.dest = { x: this.anchor.x + Math.cos(a) * d, z: this.anchor.z + Math.sin(a) * d }; if (this.rng() < (T === 'walker' ? 0.35 : 0)) this.dest = null; }
      if (this.dest) { tx = this.dest.x; tz = this.dest.z; }
      if (!hostile && this.life.fleeFromPlayer && dPlayer < 12 && T === 'walker' && !this.def.hostile) { tx = this.pos.x + (this.pos.x - pp.x); tz = this.pos.z + (this.pos.z - pp.z); speed *= 1.6; }
    }
    const dx = tx - this.pos.x, dz = tz - this.pos.z, dist = Math.hypot(dx, dz);
    const stopD = hostile ? 1.5 : 1.2;
    if (dist > stopD && speed > 0) { const ty = Math.atan2(dx, dz); this.yaw += wrapAngle(ty - this.yaw) * Math.min(1, dt * (T === 'flyer' ? 2 : 4)); const sp = speed * (T === 'walker' && this.info.hop ? (0.4 + Math.max(0, Math.sin(t * 5 + this.phase)) * 1.5) : 1); this.pos.x += Math.sin(this.yaw) * sp * dt; this.pos.z += Math.cos(this.yaw) * sp * dt; this.moving = 1; } else this.moving = 0;
    const gh = w.heightAt(this.pos.x, this.pos.z), wl = w.waterLevel;
    if (T === 'walker' || T === 'crawler' || T === 'worm') {
      // evitar agua/lava profunda
      if (gh < wl - 0.8 && !this.def.aquatic) { this.pos.x -= Math.sin(this.yaw) * speed * dt * 2; this.pos.z -= Math.cos(this.yaw) * speed * dt * 2; this.yaw += 2 * dt; }
      this.pos.y += (Math.max(gh, wl) - this.pos.y) * Math.min(1, dt * 8);
    } else if (T === 'flyer') {
      const ty = Math.max(gh, wl) + this.alt + Math.sin(t * 0.6 + this.phase) * 3; this.pos.y += (ty - this.pos.y) * Math.min(1, dt * 1.2);
      if (!this.dest || dist < 6) { this.yaw += dt * 0.5 * (this.phase > 3 ? 1 : -1); this.pos.x += Math.sin(this.yaw) * speed * dt; this.pos.z += Math.cos(this.yaw) * speed * dt; }
      const ax = this.pos.x - this.anchor.x, az = this.pos.z - this.anchor.z; if (ax * ax + az * az > 120 * 120) this.dest = { x: this.anchor.x, z: this.anchor.z };
    } else if (T === 'floater') { const ty = Math.max(gh, wl) + this.alt + Math.sin(t * 0.4 + this.phase) * 2.5; this.pos.y += (ty - this.pos.y) * Math.min(1, dt * 0.8); const ax = this.pos.x - this.anchor.x, az = this.pos.z - this.anchor.z; if (ax * ax + az * az > 200 * 200) this.dest = { x: this.anchor.x, z: this.anchor.z }; }
    else if (T === 'swimmer') { const jump = Math.max(0, Math.sin(t * 0.9 + this.phase)); this.pos.y = wl + Math.pow(jump, 3) * 4 - 0.3; this.mesh.rotation.x = -Math.cos(t * 0.9 + this.phase) * 0.7 * (jump > 0.05 ? 1 : 0); }
    else if (T === 'wingeye') { const ty = Math.max(gh, wl) + this.alt + Math.sin(t * 1.1 + this.phase) * 1.2; this.pos.y += (ty - this.pos.y) * Math.min(1, dt * 1.5); const ax = this.pos.x - this.anchor.x, az = this.pos.z - this.anchor.z; if (ax * ax + az * az > 70 * 70) this.dest = { x: this.anchor.x, z: this.anchor.z }; }
    else if (T === 'ghostc') { this.pos.y += (Math.max(gh, wl) + 0.6 + Math.sin(t * 2 + this.phase) * 0.25 - this.pos.y) * Math.min(1, dt * 4); }
    // visibilidad
    const vis = dPlayer < 200; this.mesh.visible = vis; if (!vis) return;
    this.mesh.position.copy(this.pos); if (T !== 'swimmer') this.mesh.rotation.y = this.yaw; else this.mesh.rotation.y = this.yaw;
    this.animate(dt, t, pp, dPlayer);
  }
  animate(dt, t, pp, dPlayer) {
    const I = this.info, T = I.type, mv = this.moving, ph = t * (T === 'walker' ? 5 + this.speed : 8) + this.phase;
    if (T === 'walker') { I.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0) + (i >> 1) * 1.3) * 0.7 * mv; }); I.bodyMesh.position.y = Math.abs(Math.sin(ph)) * 0.04 * mv + (I.hop ? Math.max(0, Math.sin(t * 5 + this.phase)) * 0.5 * mv : 0); I.bodyMesh.rotation.z = Math.sin(ph) * 0.03 * mv; I.bodyMesh.rotation.x = Math.max(0, Math.sin(t * 0.5 + this.phase * 2)) * 0.22 * (1 - Math.min(1, mv * 2)); }
    else if (T === 'flyer') { const f = (I.K.hover ? 28 : 7) * (I.K.span > 2.5 ? 0.6 : 1); I.wings.forEach((w, i) => { w.rotation.z = w.userData.side * Math.sin(t * f + this.phase + (i >> 1) * 0.3) * 0.7; }); this.mesh.rotation.z = Math.sin(t * 0.8 + this.phase) * 0.15; this.mesh.rotation.x = Math.sin(t * 1.4 + this.phase) * 0.06; }
    else if (T === 'wingeye') { I.wings.forEach(w => { w.rotation.z = w.userData.side * (0.2 + Math.sin(t * 4 + this.phase) * 0.5); }); if (pp) { const dx = pp.x - this.pos.x, dz = pp.z - this.pos.z, dy = pp.y + 1.5 - this.pos.y; if (dPlayer < 60 || this.talking) { this.mesh.rotation.y = Math.atan2(dx, dz); this.mesh.rotation.x = -Math.atan2(dy, Math.hypot(dx, dz)); } else this.mesh.rotation.x = 0; } }
    else if (T === 'floater') { const sh = I.K.shape; if (sh === 'manta') { this.mesh.rotation.z = Math.sin(t * 0.7 + this.phase) * 0.18; this.mesh.scale.y = 1 + Math.sin(t * 1.4 + this.phase) * 0.12; } else if (sh === 'jelly') { this.mesh.scale.set(1 + Math.sin(t * 1.8 + this.phase) * 0.08, 1 - Math.sin(t * 1.8 + this.phase) * 0.1, 1 + Math.sin(t * 1.8 + this.phase) * 0.08); } else { this.mesh.rotation.z = Math.sin(t * 0.3 + this.phase) * 0.05; } }
    else if (T === 'worm') { I.trail.unshift(this.pos.clone()); if (I.trail.length > 400) I.trail.pop(); const gap = Math.max(4, Math.round(I.radius * 5)); I.segs.forEach((s, i) => { const p = I.trail[Math.min(I.trail.length - 1, i * gap)] || this.pos; s.m.position.set(p.x - this.pos.x, p.y - this.pos.y + s.r * 0.35 + Math.sin(t * 3 - i * 0.7) * s.r * 0.3, p.z - this.pos.z); }); this.mesh.rotation.y = 0; }
    else if (T === 'crawler') { I.segs.forEach((s, i) => { s.m.position.set(0, s.r * 0.5, -i * s.r * 1.2); s.m.scale.set(1, 0.7 + Math.sin(t * 2 - i * 0.6) * 0.15, 1); }); }
    else if (T === 'swarm') { const pa = I.points.geometry.attributes.position.array; for (let i = 0; i < I.N; i++) { const s = I.seeds[i]; pa[i * 3] = Math.sin(t * 0.7 + s[0]) * 3 + Math.sin(t * 1.9 + s[1]) * 0.8; pa[i * 3 + 1] = 2.5 + Math.sin(t * 0.6 + s[1]) * 2 + Math.sin(t * 2.3 + s[2]) * 0.5; pa[i * 3 + 2] = Math.cos(t * 0.8 + s[2]) * 3 + Math.cos(t * 1.7 + s[0]) * 0.8; } I.points.geometry.attributes.position.needsUpdate = true; I.light.position.set(0, 2.5, 0); I.points.position.set(0, 0, 0); }
    else if (T === 'ghostc') { const R = I.hum.R; R.hips.position.y = I.hum.flags.hipY + 0.2 + Math.sin(t * 1.5 + this.phase) * 0.18; R.torso.rotation.z = Math.sin(t * 2 + this.phase) * 0.12; R.arms.forEach((a, i) => a.rotation.x = -1.2 + Math.sin(t * 2 + i) * 0.3); R.head.rotation.y = Math.sin(t) * 0.3; if (pp && dPlayer < 70) { this.yaw = Math.atan2(pp.x - this.pos.x, pp.z - this.pos.z); } }
  }
  hurt(d, from) { if (this.dead) return; this.hp -= d; if (!this.def.hostile && this.info.type === 'walker') { this.dest = { x: this.pos.x + (this.pos.x - from.x) * 3, z: this.pos.z + (this.pos.z - from.z) * 3 }; this.timer = 6; } if (this.info.type !== 'walker') this.hostile = this.hostile; if (this.hp <= 0) { this.dead = 0.01; if (G.social) G.social.onKill(this); this.life.sparks.burst(this.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xffaa44, 30); A.play('boom'); } }
}

// ============ fauna: variantes y manadas ============
function expandFauna(w) {
  const base = w.cfg.fauna || []; if (w.kind !== 'planet' || !base.length) return base;
  const out = base.slice(), rng = mulberry32((w.seed || 1) + 777);
  const WALK = ['fox', 'rodent', 'goat', 'lizard', 'frog', 'beetle', 'deer', 'hound', 'cat6', 'crab', 'turtle', 'antelope'], FLY = ['bird', 'songbird', 'raven', 'owl', 'bat', 'dragonfly', 'hummer'];
  const walk = base.find(d => KINDS[d.k] && KINDS[d.k].t === 'walker'), fly = base.find(d => KINDS[d.k] && KINDS[d.k].t === 'flyer');
  const ref = base[0], rc = new THREE.Color(ref.c || '#88aa88');
  const tint = (dh, dl) => { const c = rc.clone(); c.offsetHSL(dh, 0.05, dl); return '#' + c.getHexString(); };
  const have = new Set(base.map(d => d.k));
  const pickK = list => { const l = list.filter(k => !have.has(k)); const k = l[(rng() * l.length) | 0] || list[(rng() * list.length) | 0]; have.add(k); return k; };
  if (walk) for (let i = 0; i < 3; i++) out.push({ k: pickK(WALK), c: tint((rng() - 0.5) * 0.4, (rng() - 0.5) * 0.2), s: 0.8 + rng() * 0.7, n: 3 + ((rng() * 3) | 0), glow: walk.glow || 0, extra: 1 });
  if (walk || fly) for (let i = 0; i < 2; i++) out.push({ k: pickK(FLY), c: tint((rng() - 0.5) * 0.5, (rng() - 0.5) * 0.25), s: 0.7 + rng() * 0.6, n: 3 + ((rng() * 3) | 0), glow: (fly || walk).glow || 0, extra: 1 });
  return out;
}
function herdSize(K, fa) {
  const t = K.t;
  if (t === 'walker') return fa.hostile ? 2 : (K.legs >= 8 || (K.body && K.body[2] > 1.1)) ? 2 : 3 + ((Math.random() * 3) | 0);
  if (t === 'flyer') return 3 + ((Math.random() * 4) | 0);
  if (t === 'swimmer' || (t === 'floater' && K.shape === 'jelly')) return 3;
  return 1;
}

// ============ Life: gestor ============
G.Life = class {
  constructor(world) {
    this.w = world; this.npcs = []; this.creatures = []; this.villages = new Map(); this.vpos = new Map(); this.sparks = new Sparks(world.scene); this.t = 0; this.acc = 0; this.fleeFromPlayer = true;
    world.rtime = world.time; this.spawnAcc = 0; this.initCreatures = false;
  }
  focus() { return G.player.where === 'inside' ? G.fly.pos : G.player.worldPos; }
  update(dt) {
    this.t += dt; const w = this.w; w.rtime = w.cfg.fixedTime != null ? (w.rtime + dt * 24 / w.dayLen) % 24 : w.time;
    const f = this.focus(), pp = G.player.where === 'outside' ? G.player.worldPos : null;
    this.acc += dt; if (this.acc > 0.6) { this.acc = 0; this.manage(f); }
    const ppv = pp || (G.player.where === 'inside' ? null : null);
    for (const n of this.npcs) n.update(dt, this.t, ppv);
    for (const c of this.creatures) c.update(dt, this.t, ppv || f);
    this.sparks.update(dt);
    if (G.player.wary > 0) G.player.wary -= dt;
    this.cleanup();
  }
  cleanup() { for (let i = this.creatures.length - 1; i >= 0; i--) { const c = this.creatures[i]; if (c.dead > 46) { c.dispose(); this.creatures.splice(i, 1); } } for (let i = this.npcs.length - 1; i >= 0; i--) { const n = this.npcs[i]; if (n.dead > 9) { n.dispose(); this.npcs.splice(i, 1); } } }
  manage(f) {
    const w = this.w, spec = w.def.species; const VCs = VC;
    // aldeas -> habitantes
    if (spec && !w.cfg.noVillage && !(G.cosmic && G.cosmic.depopulated(w.def.id))) {
      const ci = Math.floor(f.x / VCs), cj = Math.floor(f.z / VCs);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const v = w.villageAt(ci + i, cj + j); if (!v) continue; const d = Math.hypot(f.x - v.cx, f.z - v.cz);
        if (d < 300 && !this.villages.has(v.id)) {
          const rng = mulberry32(v.seed); const list = []; const nb = Math.max(1, v.blds.length);
          const count = clamp(Math.round(nb * 1.15), 10, 24);
          for (let k = 0; k < count; k++) { const n = new NPC(this, v, k, v.blds[k % nb], rng, spec); if (G.social && G.social.gone[n.id]) { n.dispose(); continue; } this.npcs.push(n); list.push(n); }
          this.villages.set(v.id, list); this.vpos.set(v.id, v);
          if (G.social && G.social.isWarrior(v, w.def.id)) { const bn = G.social.makeBanner(v, w); if (bn) { w.group.add(bn); (this.banners = this.banners || new Map()).set(v.id, bn); } }
        }
      }
      for (const [id, v] of this.vpos) if (Math.hypot(f.x - v.cx, f.z - v.cz) > 480 && this.villages.has(id)) { this.villages.get(id).forEach(n => { n.dispose(); const ix = this.npcs.indexOf(n); if (ix >= 0) this.npcs.splice(ix, 1); }); this.villages.delete(id); this.vpos.delete(id); if (this.banners && this.banners.has(id)) { const bn = this.banners.get(id); w.group.remove(bn); disposeObj(bn); this.banners.delete(id); } }
    }
    // fauna (más especies, manadas y bandadas)
    if (!this.faunaDefs) this.faunaDefs = expandFauna(w);
    const CAP = 84; let spawned = 0;
    for (const fa of this.faunaDefs) {
      if (spawned >= 3 || this.creatures.length >= CAP) break;
      const K = KINDS[fa.k] || KINDS.bird, herd = herdSize(K, fa);
      const have = this.creatures.filter(c => c.def === fa && !c.dead).length, want = Math.min(Math.ceil((fa.n || 3) * 1.8), 22) * (w.cfg.faunaMul || 1);
      if (have + 1 <= want && this.canSpawnMore(fa)) {
        const p = this.findSpawn(fa, f);
        if (p) { const n = Math.min(herd, Math.max(1, Math.ceil(want - have)), CAP - this.creatures.length); const anchor = p.clone(); for (let i = 0; i < n; i++) { const q = i ? new THREE.Vector3(p.x + (Math.random() - 0.5) * 14, p.y, p.z + (Math.random() - 0.5) * 14) : p; if (i) q.y = Math.max(w.heightAt(q.x, q.z), w.waterLevel) + (K.t === 'walker' ? 0 : p.y - Math.max(w.heightAt(p.x, p.z), w.waterLevel)); const c = new Creature(this, fa, q, mulberry32((Math.random() * 1e9) | 0)); if (herd > 1) c.anchor = anchor; this.creatures.push(c); } spawned++; }
      }
    }
    for (const c of this.creatures) { const d = Math.hypot(c.pos.x - f.x, c.pos.z - f.z); if (d > 380 && c.dead === 0) { c.dispose(); this.creatures.splice(this.creatures.indexOf(c), 1); break; } }
  }
  canSpawnMore() { return true; }
  findSpawn(fa, f) {
    const w = this.w, K = KINDS[fa.k] || KINDS.bird;
    for (let tries = 0; tries < 8; tries++) {
      const a = Math.random() * TAU, d = 40 + Math.random() * 210, x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d, h = w.heightAt(x, z), wl = w.waterLevel;
      const water = K.t === 'swimmer' || (K.t === 'floater' && K.shape === 'whale' && w.waterBase > -9000);
      if (water) { if (h < wl - 3) return new THREE.Vector3(x, wl, z); continue; }
      if (K.t === 'flyer' || K.t === 'floater' || K.t === 'wingeye' || K.t === 'swarm') { if (w.cfg.abyss != null || h > -1e3) return new THREE.Vector3(x, Math.max(h, wl), z); continue; }
      if (h > wl + 0.8 && h > w.lavaLevel + 2 && (w.cfg.abyss == null || h > -60) && w.slopeAt(x, z) < 0.6) return new THREE.Vector3(x, h, z);
    }
    return null;
  }
  // --- API combate ---
  raycast(o, d, maxD) {
    let best = null;
    const test = (center, r, ref, kind) => { const oc = _lv.subVectors(o, center), b = oc.dot(d), c = oc.dot(oc) - r * r, disc = b * b - c; if (disc < 0) return; const t = -b - Math.sqrt(disc); if (t > 0.2 && t < (best ? best.t : maxD)) best = { t, ref, kind }; };
    for (const n of this.npcs) { if (!n.mesh.visible || n.dead) continue; _lc.set(n.pos.x, n.pos.y + n.H * 0.55, n.pos.z); test(_lc, n.H * 0.32, n, 'npc'); _lc.set(n.pos.x, n.pos.y + n.H * 0.22, n.pos.z); test(_lc, n.H * 0.22, n, 'npc'); }
    for (const c of this.creatures) { if (!c.mesh.visible || c.dead) continue; _lc.set(c.pos.x, c.pos.y + (c.info.height || 1) * 0.5, c.pos.z); test(_lc, Math.max(0.5, c.info.radius), c, 'creature'); }
    return best;
  }
  damage(ref, dmg, kind) { const from = G.player.where === 'outside' ? G.player.worldPos : G.fly.pos; ref.hurt(dmg, from); if (kind === 'creature' && ref.hostile) ref.aggro = true; }
  addNPC(n) { this.npcs.push(n); }
  alarm(pos, r, strong) { for (const n of this.npcs) { if (n.dead) continue; const d = Math.hypot(n.pos.x - pos.x, n.pos.z - pos.z); if (d < r && !n.scared && (strong || d < r * 0.5)) { n.scared = strong ? 12 : 6; n.scareFrom = pos.clone(); } } }
  talkables() {
    const out = []; const f = this.focus();
    for (const n of this.npcs) if (!n.dead && n.mesh.visible && !n.inside) out.push({ kind: 'npc', ref: n, name: n.name, pos: new THREE.Vector3(n.pos.x, n.pos.y + n.H * 0.85, n.pos.z) });
    for (const c of this.creatures) if (c.talkable && !c.dead) out.push({ kind: 'eye', ref: c, name: c.name, pos: c.pos });
    return out;
  }
};
const _lv = new THREE.Vector3(), _lc = new THREE.Vector3();




