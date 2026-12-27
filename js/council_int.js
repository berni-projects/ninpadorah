/* ============================================================
   NINPHADORAH — council_int.js
   Interior de la nave del Consejo: mundo caminable (sin terreno),
   constructor de salas con muros/puertas/colisiones, luces dinámicas
   (pool de 8), navegación por puertas para los soldados, props.
   Las salas concretas están en council_rooms.js.
   ============================================================ */
'use strict';

G.councilInt = (function () {
  const CI = {}, CM = G.cm, TH = 0.8;
  const PAL = { floor: '#6a6e84', floorD: '#4a5062', wall: '#566078', wallL: '#7a8298', ceil: '#3e4560', navy: '#2b3556', navy2: '#1c2440', gold: '#d4aa4c', gold2: '#f0d078', crim: '#7a1426', crim2: '#a8242e', dark: '#171b26', steel: '#8a93a8', wood: '#6a4a2e', white: '#e6e8ee', green: '#3f8a4a', blue: '#3a6ac0' };
  CI.PAL = PAL; CI.TH = TH; CI.uTime = { value: 0 };
  const glowC = (r, g, b) => new THREE.Color(r, g, b);
  CI.glowC = glowC;
  const WARM = glowC(2.6, 2.2, 1.6), COOL = glowC(1.2, 2.0, 3.4), GOLDG = glowC(3.2, 2.4, 0.9);
  CI.WARM = WARM; CI.COOL = COOL; CI.GOLDG = GOLDG;

  // ---------- texturas / materiales ----------
  let M = null;
  function panelTex() {
    return canvasTex(512, 512, (g, w, h) => {
      const r = mulberry32(5); g.fillStyle = '#c4c9d6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4000; i++) { const v = r() < 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${r() * 0.04})`; g.fillRect(r() * w, r() * h, r() * 5 + 1, r() * 2 + 1); }
      const n = 4, cw = w / n; g.strokeStyle = 'rgba(20,24,38,0.75)'; g.lineWidth = 2;
      for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke(); g.beginPath(); g.moveTo(0, i * cw); g.lineTo(w, i * cw); g.stroke(); }
      for (let gx = 0; gx < n; gx++) for (let gy = 0; gy < n; gy++) {
        const x = gx * cw, y = gy * cw; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1; g.strokeRect(x + 4, y + 4, cw - 8, cw - 8);
        g.fillStyle = 'rgba(20,24,38,0.7)'; for (const [dx, dy] of [[9, 9], [cw - 9, 9], [9, cw - 9], [cw - 9, cw - 9]]) { g.beginPath(); g.arc(x + dx, y + dy, 2, 0, TAU); g.fill(); }
        const k = r(); if (k < 0.12) { g.fillStyle = 'rgba(30,34,50,0.75)'; g.fillRect(x + cw * 0.3, y + cw * 0.35, cw * 0.4, cw * 0.3); } else if (k < 0.22) { g.strokeStyle = 'rgba(20,24,38,0.6)'; for (let q = 0; q < 6; q++) { g.beginPath(); g.moveTo(x + cw * 0.2, y + cw * (0.3 + q * 0.08)); g.lineTo(x + cw * 0.8, y + cw * (0.3 + q * 0.08)); g.stroke(); } }
      }
      for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 100; const gr = g.createLinearGradient(x, y, x, y + l); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.2, 'rgba(10,8,6,' + (0.05 + r() * 0.07) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, 1 + r() * 2, l); }
    });
  }
  function tileTex() {
    return canvasTex(512, 512, (g, w, h) => {
      const r = mulberry32(9); g.fillStyle = '#b8bccb'; g.fillRect(0, 0, w, h); const n = 4, cw = w / n;
      for (let gx = 0; gx < n; gx++) for (let gy = 0; gy < n; gy++) {
        const x = gx * cw, y = gy * cw, t = r(); g.fillStyle = `rgba(${t < 0.5 ? '255,255,255' : '0,0,20'},${0.04 + r() * 0.06})`; g.fillRect(x, y, cw, cw);
        for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(255,255,255,${r() * 0.06})`; g.beginPath(); g.moveTo(x + r() * cw, y + r() * cw); g.lineTo(x + r() * cw, y + r() * cw); g.stroke(); }
        g.strokeStyle = 'rgba(20,24,38,0.8)'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, cw - 3, cw - 3); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1; g.strokeRect(x + 4, y + 4, cw - 8, cw - 8);
      }
      for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.04})`; g.fillRect(r() * w, r() * h, r() * 4 + 1, r() * 4 + 1); }
    });
  }
  function carpetTex() {
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#b02030'; g.fillRect(0, 0, w, h); const r = mulberry32(3);
      for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,200,200' : '40,0,0'},${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2, 2); }
      g.strokeStyle = 'rgba(240,200,100,0.85)'; g.lineWidth = 3; const n = 4, c = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i * c + c / 2, y = j * c + c / 2; g.beginPath(); g.moveTo(x, y - c * 0.4); g.lineTo(x + c * 0.4, y); g.lineTo(x, y + c * 0.4); g.lineTo(x - c * 0.4, y); g.closePath(); g.stroke(); g.beginPath(); g.arc(x, y, c * 0.12, 0, TAU); g.stroke(); }
    });
  }
  CI.mats = function () {
    if (M) return M;
    const pt = panelTex(), ft = tileTex(), ct = carpetTex();
    M = {
      hull: new THREE.MeshStandardMaterial({ vertexColors: true, map: pt, bumpMap: pt, bumpScale: 0.5, roughness: 0.58, metalness: 0.35, envMap: Ship.env, envMapIntensity: 0.22 }),
      floor: new THREE.MeshStandardMaterial({ vertexColors: true, map: ft, bumpMap: ft, bumpScale: 0.22, roughness: 0.3, metalness: 0.25, envMap: Ship.env, envMapIntensity: 0.4 }),
      carpet: new THREE.MeshStandardMaterial({ vertexColors: true, map: ct, roughness: 0.95, metalness: 0 }),
      deco: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66, metalness: 0.08, side: THREE.DoubleSide }),
      gold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 1, envMap: Ship.env, envMapIntensity: 1.3 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide }),
      glass: new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.2, depthWrite: false, envMap: Ship.env, envMapIntensity: 1.2, side: THREE.DoubleSide })
    };
    M.glow.onBeforeCompile = sh => {
      sh.uniforms.uTime = CI.uTime; sh.vertexShader = 'uniform float uTime; varying float vSh;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSh = 0.93 + 0.07*sin(uTime*2.0 + position.x*0.35 + position.z*0.31);');
      sh.fragmentShader = 'varying float vSh;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vSh;');
    };
    return M;
  };
  const UVS = { hull: 3.2, floor: 2.4, carpet: 2.4, deco: 4, gold: 4, glow: 4, glass: 4 };

  // ---------- estado de construcción ----------
  let ST = null;
  CI.state = () => ST;
  class Room {
    constructor(id, name, x0, z0, x1, z1, h, o) {
      this.id = id; this.name = name; this.x0 = x0; this.z0 = z0; this.x1 = x1; this.z1 = z1; this.h = h; this.o = o || {}; this.cx = (x0 + x1) / 2; this.cz = (z0 + z1) / 2; this.w = x1 - x0; this.d = z1 - z0;
      this.B = new CM.Batch(); this.doors = []; this.extra = new THREE.Group(); this.visible = true; this.adj = []; this.group = null; this.npcs = [];
    }
    inside(x, z, m) { m = m || 0; return x >= this.x0 - m && x <= this.x1 + m && z >= this.z0 - m && z <= this.z1 + m; }
    box(b, x, y, z, w, h, d, c, o) { this.B.box(b, x, y, z, w, h, d, c, o); return this; }
    cyl(b, x, y, z, rt, rb, h, seg, c, o) { this.B.cyl(b, x, y, z, rt, rb, h, seg, c, o); return this; }
    cone(b, x, y, z, r, h, seg, c, o) { this.B.cone(b, x, y, z, r, h, seg, c, o); return this; }
    sph(b, x, y, z, r, c, o) { this.B.sph(b, x, y, z, r, c, o); return this; }
    dome(b, x, y, z, r, c, o) { this.B.dome(b, x, y, z, r, c, o); return this; }
    tor(b, x, y, z, R, t, c, o) { this.B.tor(b, x, y, z, R, t, c, o); return this; }
  }
  CI.Room = Room;
  CI.begin = function () { CI.spots = {}; ST = { rooms: [], byId: {}, links: [], colliders: [], grid: new Map(), lights: [], anim: [], interacts: [], npcs: [], extras: [], tracks: [] }; return ST; };
  CI.room = function (id, name, x0, z0, x1, z1, h, o) { const R = new Room(id, name, x0, z0, x1, z1, h, o); ST.rooms.push(R); ST.byId[id] = R; return R; };
  CI.link = function (a, sa, b, sb, c, w, o) {
    a.doors.push({ side: sa, c, w, to: b, dh: (o && o.dh) || 7, o }); b.doors.push({ side: sb, c, w, to: a, dh: (o && o.dh) || 7, o });
    let x, z, nx = 0, nz = 0; if (sa === 'N') { x = c; z = a.z0; nz = -1; } else if (sa === 'S') { x = c; z = a.z1; nz = 1; } else if (sa === 'W') { x = a.x0; z = c; nx = -1; } else { x = a.x1; z = c; nx = 1; }
    a.adj.push({ to: b, x, z, nx, nz, w }); b.adj.push({ to: a, x, z, nx: -nx, nz: -nz, w });
  };
  CI.coll = function (x0, z0, x1, z1) { const c = { x0, z0, x1, z1 }; ST.colliders.push(c); gridAdd(c, x0, z0, x1, z1); return c; };
  CI.collC = function (x, z, r) { const c = { cx: x, cz: z, r }; ST.colliders.push(c); gridAdd(c, x - r, z - r, x + r, z + r); return c; };
  function gridAdd(c, x0, z0, x1, z1) { for (let i = Math.floor(x0 / 16); i <= Math.floor(x1 / 16); i++) for (let j = Math.floor(z0 / 16); j <= Math.floor(z1 / 16); j++) { const k = i + ',' + j; let l = ST.grid.get(k); if (!l) ST.grid.set(k, l = []); l.push(c); } }
  CI.window = function (R, side, c, w, sill, top) { R.doors.push({ side, c, w, dh: top, win: true, sill }); };
  CI.light = function (x, y, z, color, i, d) { const cc = (color instanceof THREE.Color ? color : C(color)).clone(), mx = Math.max(cc.r, cc.g, cc.b); if (mx > 1) cc.multiplyScalar(1 / mx); const L = { x, y, z, c: cc, i: (i == null ? 3 : i) * 0.3, d: d || 45 }; ST.lights.push(L); return L; };
  CI.anim = fn => ST.anim.push(fn);
  CI.interact = it => { ST.interacts.push(it); return it; };

  // ---------- cascarón de sala: suelo, techo, muros con puertas ----------
  function segs(a0, a1, gaps) { const out = []; let cur = a0; gaps.sort((p, q) => p[0] - q[0]); for (const g of gaps) { if (g[0] > cur) out.push([cur, g[0]]); cur = Math.max(cur, g[1]); } if (cur < a1) out.push([cur, a1]); return out; }
  CI.shell = function (R) {
    const o = R.o, h = R.h, fl = o.floor || PAL.floor, wl = o.wall || PAL.wall, wl2 = o.wallL || PAL.wallL, acc = o.accent || COOL, B = R.B;
    B.box(o.carpet ? 'carpet' : 'floor', R.cx, -0.3, R.cz, R.w, 0.6, R.d, fl, { j: 0 });
    if (!o.noCeil) B.box('hull', R.cx, h + 0.3, R.cz, R.w, 0.6, R.d, o.ceil || PAL.ceil, { j: 0 });
    const sides = { N: [R.x0, R.x1, R.z0, 1, 'x'], S: [R.x0, R.x1, R.z1 - TH, 1, 'x'], W: [R.z0, R.z1, R.x0, 1, 'z'], E: [R.z0, R.z1, R.x1 - TH, 1, 'z'] };
    for (const s of ['N', 'S', 'W', 'E']) {
      if (o.open && o.open.includes(s)) { if (s === 'S') CI.coll(R.x0, R.z1 - 2, R.x1, R.z1); continue; }
      const [a0, a1, p0, , ax] = sides[s], gaps = R.doors.filter(d => d.side === s).map(d => [d.c - d.w / 2, d.c + d.w / 2]), ss = segs(a0, a1, gaps.slice());
      for (const [s0, s1] of ss) {
        const len = s1 - s0, mid = (s0 + s1) / 2;
        if (ax === 'x') { B.box('hull', mid, h / 2, p0 + TH / 2, len, h, TH, wl, { j: 0.03 }); CI.coll(s0, p0, s1, p0 + TH); const inz = s === 'N' ? p0 + TH : p0; B.box('glow', mid, 0.14, inz + (s === 'N' ? 0.06 : -0.06), len, 0.12, 0.1, acc); B.box('glow', mid, h - 0.8, inz + (s === 'N' ? 0.06 : -0.06), len, 0.14, 0.1, acc); B.box('gold', mid, 0.5, inz + (s === 'N' ? 0.04 : -0.04), len, 0.5, 0.08, PAL.navy2); }
        else { B.box('hull', p0 + TH / 2, h / 2, mid, TH, h, len, wl, { j: 0.03 }); CI.coll(p0, s0, p0 + TH, s1); const inx = s === 'W' ? p0 + TH : p0; B.box('glow', inx + (s === 'W' ? 0.06 : -0.06), 0.14, mid, 0.1, 0.12, len, acc); B.box('glow', inx + (s === 'W' ? 0.06 : -0.06), h - 0.8, mid, 0.1, 0.14, len, acc); B.box('gold', inx + (s === 'W' ? 0.04 : -0.04), 0.5, mid, 0.08, 0.5, len, PAL.navy2); }
        // pilastras
        if (!o.noPil) for (let t = s0 + 4.5; t < s1 - 3; t += 9) { if (ax === 'x') { const pz = s === 'N' ? p0 + TH + 0.3 : p0 - 0.3; B.box('hull', t, h / 2, pz, 1.3, h, 0.6, wl2, { j: 0.05 }); B.box('gold', t, h - 0.4, pz, 1.7, 0.5, 0.8, PAL.gold); B.box('gold', t, 0.3, pz, 1.7, 0.6, 0.8, PAL.gold); } else { const px = s === 'W' ? p0 + TH + 0.3 : p0 - 0.3; B.box('hull', px, h / 2, t, 0.6, h, 1.3, wl2, { j: 0.05 }); B.box('gold', px, h - 0.4, t, 0.8, 0.5, 1.7, PAL.gold); B.box('gold', px, 0.3, t, 0.8, 0.6, 1.7, PAL.gold); } }
      }
      // dinteles y marcos de puerta
      for (const d of R.doors.filter(d => d.side === s)) {
        const dh = Math.min(d.dh, h - 0.5), lh = h - dh;
        if (d.win) { if (ax === 'x') { B.box('hull', d.c, d.sill / 2, p0 + TH / 2, d.w, d.sill, TH, wl); B.box('glass', d.c, (d.sill + dh) / 2, p0 + TH / 2, d.w, dh - d.sill, 0.15, '#9ac8ff'); CI.coll(d.c - d.w / 2, p0, d.c + d.w / 2, p0 + TH); } else { B.box('hull', p0 + TH / 2, d.sill / 2, d.c, TH, d.sill, d.w, wl); B.box('glass', p0 + TH / 2, (d.sill + dh) / 2, d.c, 0.15, dh - d.sill, d.w, '#9ac8ff'); CI.coll(p0, d.c - d.w / 2, p0 + TH, d.c + d.w / 2); } }
        if (ax === 'x') { B.box('hull', d.c, dh + lh / 2, p0 + TH / 2, d.w, lh, TH, wl, { j: 0.02 }); B.box('gold', d.c, dh + 0.18, p0 + TH / 2, d.w + 1.2, 0.36, TH + 0.5, PAL.gold); for (const q of [-1, 1]) { B.box('gold', d.c + q * (d.w / 2 + 0.3), dh / 2, p0 + TH / 2, 0.6, dh, TH + 0.5, PAL.gold); B.box('glow', d.c + q * (d.w / 2 - 0.05), dh / 2, p0 + TH / 2, 0.1, dh - 0.2, TH + 0.55, GOLDG); } }
        else { B.box('hull', p0 + TH / 2, dh + lh / 2, d.c, TH, lh, d.w, wl, { j: 0.02 }); B.box('gold', p0 + TH / 2, dh + 0.18, d.c, TH + 0.5, 0.36, d.w + 1.2, PAL.gold); for (const q of [-1, 1]) { B.box('gold', p0 + TH / 2, dh / 2, d.c + q * (d.w / 2 + 0.3), TH + 0.5, dh, 0.6, PAL.gold); B.box('glow', p0 + TH / 2, dh / 2, d.c + q * (d.w / 2 - 0.05), TH + 0.55, dh - 0.2, 0.1, GOLDG); } }
      }
    }
    // paneles de luz de techo + fuentes de luz
    if (!o.noCeil && !o.noPanels) {
      const nx = Math.max(1, Math.round(R.w / (o.lampStep || 10))), nz = Math.max(1, Math.round(R.d / (o.lampStep || 10)));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = R.x0 + (i + 0.5) * R.w / nx, z = R.z0 + (j + 0.5) * R.d / nz;
        B.box('glow', x, h - 0.04, z, Math.min(4.5, R.w / nx * 0.5), 0.1, Math.min(1.8, R.d / nz * 0.3), o.lamp || WARM); B.box('hull', x, h - 0.2, z, Math.min(5, R.w / nx * 0.55), 0.3, Math.min(2.2, R.d / nz * 0.34), PAL.dark);
        if (!o.noLights && (i + j) % (o.lightSkip || 2) === 0 && ST.lights.length < 400) CI.light(x, h - 2, z, o.lightC || WARM, o.lightI || 5.5, o.lightD || 38);
      }
    }
  };

  // ---------- rótulos, banderas, hologramas ----------
  CI.sign = function (R, text, x, y, z, yaw, w, h, color, font) {
    // lienzo de 1024 px (letra al doble) y ajuste automático para que el texto no se corte
    const f2 = (font || 'bold 70px Orbitron,sans-serif').replace(/(\d+(?:\.\d+)?)px/, (m0, n) => (n * 2) + 'px');
    const tex = G.council.textTexture(text, color || '#ffe08a', 1024, Math.max(64, Math.round(1024 * h / w)), f2);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })); const yw = yaw || 0; // separa el cartel 0,85 m de la pared (hacia donde mira) para que los pilares no lo tapen
    m.position.set(x + Math.sin(yw) * 0.85, y, z + Math.cos(yw) * 0.85); m.rotation.y = yw; R.extra.add(m); return m;
  };
  let EMB = null;
  CI.emblem = function (R, x, y, z, yaw, s, bright) {
    if (!EMB) EMB = new THREE.MeshBasicMaterial({ map: G.council.emblemTexture(512), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.35, 1.0) });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), EMB); m.position.set(x, y, z); m.rotation.y = yaw || 0; R.extra.add(m); return m;
  };
  CI.banner = function (R, x, y, z, yaw, w, h) {
    const B = R.B, c = Math.cos(yaw), s = Math.sin(yaw);
    B.box('deco', x, y, z, w, h, 0.08, PAL.crim, { ry: yaw }); B.box('gold', x, y + h / 2 - 0.1, z, w + 0.3, 0.22, 0.14, PAL.gold, { ry: yaw }); B.box('gold', x, y - h / 2, z, w + 0.1, 0.16, 0.12, PAL.gold, { ry: yaw });
    for (let i = 0; i < 5; i++) B.cone('gold', x + (i - 2) * (w / 5) * c * 0.8, y - h / 2 - 0.25, z - (i - 2) * (w / 5) * s * 0.8, 0.1, 0.3, 4, PAL.gold, { rx: Math.PI });
    CI.emblem(R, x + s * 0.06, y + h * 0.05, z + c * 0.06, yaw, Math.min(w, h) * 0.7); CI.emblem(R, x - s * 0.06, y + h * 0.05, z - c * 0.06, yaw + Math.PI, Math.min(w, h) * 0.7);
  };
  CI.hologram = function (R, x, y, z, rad, kind) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.0, 1.9), wireframe: true, transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * 0.55, 2), wm); g.add(core);
    const rg = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(rad * (0.8 + i * 0.12), 0.03 * rad, 6, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3 + i * 0.4, 1.2, 2.4 - i * 0.5), toneMapped: false, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); r.rotation.set(i * 1.0, i * 0.6, 0); g.add(r); rg.push(r); }
    const pl = []; for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(rad * (0.05 + (i % 3) * 0.03), 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6 + i * 0.2, 1.4, 0.6 + i * 0.3), toneMapped: false })); g.add(p); pl.push(p); }
    R.extra.add(g); CI.anim((dt, t) => { core.rotation.y += dt * 0.4; core.rotation.x += dt * 0.15; rg.forEach((r, i) => r.rotation.z += dt * (0.3 + i * 0.25)); pl.forEach((p, i) => { const a = t * (0.4 + i * 0.13) + i * 1.3, rr = rad * (0.7 + (i % 3) * 0.14); p.position.set(Math.cos(a) * rr, Math.sin(a * 0.7 + i) * rad * 0.3, Math.sin(a) * rr); }); });
    return g;
  };
  CI.forceField = function (R, x, y, z, w, h, yaw, color) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: CI.uTime, uC: { value: color || new THREE.Color(0.3, 0.8, 2.2) }, uW: { value: w } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; uniform float uT,uW; uniform vec3 uC; void main(){ float bars=smoothstep(.82,1.,abs(sin(vUv.x*uW*2.1))); float sc=.5+.5*sin(vUv.y*40.-uT*3.); float e=smoothstep(0.,.05,vUv.y)*smoothstep(1.,.95,vUv.y); gl_FragColor=vec4(uC*(.25+bars*1.3+sc*.25)*e,(.12+bars*.5+sc*.1)*e); }' }));
    m.position.set(x, y, z); m.rotation.y = yaw || 0; R.extra.add(m); return m;
  };

  // ---------- props ----------
  const P = CI.props = {};
  P.table = function (R, x, z, w, d, o) { o = o || {}; const h = o.h || 0.95, top = o.top || PAL.wood; R.box('deco', x, h - 0.06, z, w, 0.12, d, top, { j: 0.06 }); R.box('hull', x, h - 0.2, z, w - 0.3, 0.12, d - 0.3, PAL.dark); for (const sx of [-1, 1]) for (const sz of [-1, 1]) R.box('hull', x + sx * (w / 2 - 0.25), h / 2 - 0.1, z + sz * (d / 2 - 0.25), 0.16, h - 0.2, 0.16, PAL.steel); if (!o.noColl) CI.coll(x - w / 2, z - d / 2, x + w / 2, z + d / 2); };
  P.chair = function (R, x, z, yaw, o) { o = o || {}; const c = o.c || PAL.crim; R.box('deco', x, 0.5, z, 0.6, 0.1, 0.6, c, { ry: yaw }); const s = Math.sin(yaw), co = Math.cos(yaw); R.box('deco', x - s * 0.28, 0.85, z - co * 0.28, 0.6, 0.7, 0.1, c, { ry: yaw }); R.cyl('hull', x, 0.25, z, 0.05, 0.05, 0.5, 5, PAL.steel); R.cyl('hull', x, 0.02, z, 0.28, 0.28, 0.05, 8, PAL.dark); };
  P.crate = function (R, x, z, s, o) { o = o || {}; const h = o.h || s; R.box('hull', x, h / 2, z, s, h, s, o.c || PAL.navy, { ry: o.ry || 0, j: 0.12 }); R.box('gold', x, h / 2, z, s + 0.04, 0.12, s + 0.04, PAL.gold, { ry: o.ry || 0 }); R.box('glow', x, h * 0.75, z + s / 2 + 0.01, s * 0.3, 0.1, 0.02, o.g || COOL, { ry: o.ry || 0 }); if (!o.noColl) CI.coll(x - s / 2 - 0.1, z - s / 2 - 0.1, x + s / 2 + 0.1, z + s / 2 + 0.1); };
  P.pillar = function (R, x, z, r, h, o) { o = o || {}; R.cyl('hull', x, h / 2, z, r, r, h, 12, o.c || PAL.wallL); R.cyl('gold', x, 0.3, z, r * 1.3, r * 1.35, 0.6, 12, PAL.gold); R.cyl('gold', x, h - 0.3, z, r * 1.4, r * 1.3, 0.6, 12, PAL.gold); R.tor('glow', x, h * 0.55, z, r * 1.03, 0.05, o.g || GOLDG, { rx: Math.PI / 2, a: 4, s: 20 }); CI.collC(x, z, r * 1.1); };
  P.screen = function (R, x, y, z, w, h, yaw, col) { R.box('hull', x, y, z, w + 0.12, h + 0.12, 0.1, PAL.dark, { ry: yaw }); const s = Math.sin(yaw), c = Math.cos(yaw); R.box('glow', x + s * 0.06, y, z + c * 0.06, w, h, 0.03, col || COOL, { ry: yaw }); };
  P.plant = function (R, x, z, s, o) { o = o || {}; R.cyl('hull', x, 0.35 * s, z, 0.38 * s, 0.28 * s, 0.7 * s, 8, PAL.steel); R.cyl('deco', x, 0.8 * s, z, 0.05 * s, 0.08 * s, 0.9 * s, 5, '#4a3a22'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; R.cone('deco', x + Math.cos(a) * 0.3 * s, 1.35 * s, z + Math.sin(a) * 0.3 * s, 0.24 * s, 0.9 * s, 5, o.c || '#2f8a4a', { rz: Math.cos(a) * 0.5, rx: Math.sin(a) * 0.5 }); } if (o.glow) R.sph('glow', x, 1.9 * s, z, 0.11 * s, o.glow); };
  P.bench = function (R, x, z, w, yaw) { R.box('deco', x, 0.45, z, w, 0.14, 0.55, PAL.wood, { ry: yaw }); const s = Math.sin(yaw), c = Math.cos(yaw); for (const q of [-1, 1]) R.box('hull', x + c * q * (w / 2 - 0.3), 0.22, z - s * q * (w / 2 - 0.3), 0.14, 0.44, 0.5, PAL.steel, { ry: yaw }); };
  P.lampPost = function (R, x, z, h, col) { R.cyl('hull', x, h / 2, z, 0.05, 0.09, h, 6, PAL.dark); R.sph('glow', x, h + 0.1, z, 0.28, col || WARM); };
  P.console = function (R, x, z, w, d, yaw, col) { const s = Math.sin(yaw), c = Math.cos(yaw); R.box('hull', x, 0.55, z, w, 1.1, d, PAL.navy2, { ry: yaw }); R.box('hull', x - s * d * 0.35, 1.15, z - c * d * 0.35, w, 0.7, 0.1, PAL.dark, { ry: yaw, rx: -0.5 }); R.box('glow', x + s * (-d * 0.3) + 0, 1.2, z + c * (-d * 0.3) * 1, w * 0.9, 0.04, 0.4, col || COOL, { ry: yaw }); for (let i = 0; i < 6; i++) R.box('glow', x + c * (i - 2.5) * w / 7, 1.12, z - s * (i - 2.5) * w / 7, 0.16, 0.04, 0.16, i % 2 ? WARM : COOL, { ry: yaw }); const hw = Math.abs(c) * w / 2 + Math.abs(s) * d / 2, hd = Math.abs(s) * w / 2 + Math.abs(c) * d / 2; CI.coll(x - hw, z - hd, x + hw, z + hd); };
  P.statue = function (R, x, z, yaw, scale) { scale = scale || 1; R.box('gold', x, 0.6 * scale, z, 2.4 * scale, 1.2 * scale, 2.4 * scale, PAL.navy2); R.box('gold', x, 1.25 * scale, z, 2.7 * scale, 0.14, 2.7 * scale, PAL.gold); const rng = mulberry32(((x * 31 + z * 17) | 0) + 7), sp = G.cnpc.alienSpec(rng, { h: 2.3, hv: 0.8, robe: 'robe', ex: ['halo'] }); sp.skin = sp.skin2 = '#d4aa4c'; sp.cloth = '#c9a040'; sp.eye = '#fff0b0'; const r = G.cnpc.seat(R.B, sp, rng, x, 1.32 * scale, z, yaw, { seatY: 0.4 + sp.h * 0.5, scale: scale * 1.15, arm: -0.1 }); CI.collC(x, z, 1.5 * scale); return r; };

  // ---------- colisiones ----------
  CI.collide = function (x, z, r) {
    if (!ST) return { x, z };
    const i0 = Math.floor((x - r) / 16), i1 = Math.floor((x + r) / 16), j0 = Math.floor((z - r) / 16), j1 = Math.floor((z + r) / 16);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const l = ST.grid.get(i + ',' + j); if (!l) continue;
      for (const c of l) {
        if (c.off) continue;
        if (c.r != null) { const dx = x - c.cx, dz = z - c.cz, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { x = c.cx + dx / d * m; z = c.cz + dz / d * m; } }
        else { const nx = clamp(x, c.x0, c.x1), nz = clamp(z, c.z0, c.z1), ddx = x - nx, ddz = z - nz, d2 = ddx * ddx + ddz * ddz; if (d2 < r * r && d2 > 1e-8) { const d = Math.sqrt(d2), p = (r - d) / d; x += ddx * p; z += ddz * p; } else if (d2 <= 1e-8 && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) { const m = Math.min(x - c.x0, c.x1 - x, z - c.z0, c.z1 - z); if (m === x - c.x0) x = c.x0 - r; else if (m === c.x1 - x) x = c.x1 + r; else if (m === z - c.z0) z = c.z0 - r; else z = c.z1 + r; } }
      }
    }
    const w = G.world; if (w && w.landedShip) {
      const s = w.landedShip, dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw), sn = Math.sin(s.yaw); let lx = dx * c - dz * sn, lz = dx * sn + dz * c;
      for (const b of Ship.extBoxes) { const nx = clamp(lx, b.x0, b.x1), nz = clamp(lz, b.z0, b.z1), ddx = lx - nx, ddz = lz - nz, d2 = ddx * ddx + ddz * ddz; if (d2 < r * r && d2 > 1e-8) { const d = Math.sqrt(d2), p = (r - d) / d; lx += ddx * p; lz += ddz * p; } else if (d2 <= 1e-8 && lx > b.x0 && lx < b.x1 && lz > b.z0 && lz < b.z1) { const m = Math.min(lx - b.x0, b.x1 - lx, lz - b.z0, b.z1 - lz); if (m === lx - b.x0) lx = b.x0 - r; else if (m === b.x1 - lx) lx = b.x1 + r; else if (m === lz - b.z0) lz = b.z0 - r; else lz = b.z1 + r; } }
      x = s.x + lx * c + lz * sn; z = s.z - lx * sn + lz * c;
    }
    return { x, z };
  };
  // rayo contra colisionadores (para disparos): distancia hasta la primera pared
  CI.rayWall = function (o, d, maxD) {
    if (!ST) return null; let best = null;
    for (let t = 0.5; t < maxD; t += 0.7) { const x = o.x + d.x * t, z = o.z + d.z * t, y = o.y + d.y * t; if (y < 0 || y > 40) return { t }; const l = ST.grid.get(Math.floor(x / 16) + ',' + Math.floor(z / 16)); if (!l) continue; for (const c of l) { if (c.nohit) continue; if (c.r != null) { if (Math.hypot(x - c.cx, z - c.cz) < c.r && y < 10) return { t }; } else if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y < (c.hy || 14)) return { t }; } }
    return best;
  };

  // ---------- navegación por puertas ----------
  CI.roomAt = function (x, z) { if (!ST) return null; for (const R of ST.rooms) if (R.inside(x, z)) return R; return null; };
  function bfs(a, b) {
    const prev = new Map([[a, null]]), q = [a];
    while (q.length) { const r = q.shift(); if (r === b) break; for (const e of r.adj) if (!prev.has(e.to)) { prev.set(e.to, { from: r, e }); q.push(e.to); } }
    if (!prev.has(b)) return null;
    let node = b, hop = null; while (node !== a) { const p = prev.get(node); hop = p.e; node = p.from; } return hop;
  }
  CI.nextHop = function (from, to) {
    const ra = CI.roomAt(from.x, from.z), rb = CI.roomAt(to.x, to.z); if (!ra || !rb || ra === rb) return to;
    const e = bfs(ra, rb); if (!e) return to; const lat = e.nx !== 0 ? from.z - e.z : from.x - e.x, along = e.nx !== 0 ? (from.x - e.x) * e.nx : (from.z - e.z) * e.nz;
    const pre = { x: e.x - e.nx * 3.2, z: e.z - e.nz * 3.2 }, post = { x: e.x + e.nx * 3.5, z: e.z + e.nz * 3.5 };
    if (along < -0.5 && (Math.abs(lat) > e.w / 2 - 1.2 || along < -4.5)) return pre; return post;
  };

  // ---------- pool de luces ----------
  CI.initLights = function (w) {
    ST.pool = []; for (let i = 0; i < 8; i++) { const l = new THREE.PointLight(0xffffff, 0, 60, 1.6); w.scene.add(l); ST.pool.push({ l, cur: null, want: null, k: 0 }); } ST.lt = 0;
  };
  CI.updateLights = function (px, py, pz, dt) {
    ST.lt -= dt; if (ST.lt <= 0) {
      ST.lt = 0.25; const arr = []; for (const L of ST.lights) { const d2 = (L.x - px) * (L.x - px) + (L.z - pz) * (L.z - pz) + (L.y - py) * (L.y - py) * 0.2; if (d2 < 5400) arr.push([d2, L]); }
      arr.sort((a, b) => a[0] - b[0]); const top = arr.slice(0, 8).map(a => a[1]), free = ST.pool.filter(p => !top.includes(p.want));
      for (const p of ST.pool) if (p.want && !top.includes(p.want)) p.want = null;
      for (const L of top) if (!ST.pool.some(p => p.want === L)) { const p = free.shift(); if (p) p.want = L; }
    }
    for (const p of ST.pool) {
      if (p.want !== p.cur) { p.k -= dt * 4; if (p.k <= 0) { p.cur = p.want; p.k = 0; if (p.cur) p.l.position.set(p.cur.x, p.cur.y, p.cur.z), p.l.color.copy(p.cur.c), p.l.distance = p.cur.d; } } else if (p.cur) p.k = Math.min(1, p.k + dt * 4);
      p.l.intensity = p.cur ? p.cur.i * p.k : 0;
    }
  };

  // ---------- construir el mundo ----------
  CI.makeWorld = function () {
    const def = { id: 'council', name: 'NAVE DEL CONSEJO', tipo: 'Sede de la justicia intergaláctica', cfg: { terrain: { shape: 'flat', A: 1, S: 0.01, water: -1e4 }, ground: ['#222', '#333', '#444', '#111'], sky: ['#02030a', '#05070f'], fog: ['#04060c', 0.00035], sun: '#ffffff', dark: true, selfAmb: 0.5, ambMul: 1, noVillage: true, flora: [], fauna: [], cloud: 0, fixedTime: 12, starsky: true, exposure: 0.95, particles: '' } };
    const w = new G.World(def, 'council'); w.sun.castShadow = false; w.viewR = 2; w.npcGroup = new THREE.Group(); w.scene.add(w.npcGroup);
    w.scene.environment = null; w.fogBase = 0; w.rooms = ST.rooms; w.roomAt = CI.roomAt; w.nextHop = CI.nextHop;
    w.requestChunks = () => { }; w.processQueue = () => { }; w.heightAt = () => 0; w.groundY = () => 0; w.rawHeight = () => 0; w.isFirm = () => true; w.villageNear = () => null; w.villageAt = () => null; w.slopeAt = () => 0;
    w.collide = CI.collide; w.interacts = ST.interacts; w.firstFrames = 0; w.focus = new THREE.Vector3();
    w.update = function (dt, focus) { CI.update(w, dt, focus); };
    w.life = CI.makeLife(w);
    // el planeta visible por los ventanales
    const pm = S.makePlanetMesh({ id: 'consejo_vista', view: { a: '#2a6aa0', b: '#6ab0e0', c: '#ffffff', cloud: 0.5, atmos: '#7ac0ff', sea: true } }, 1500, 0.4); pm.position.set(-1200, 700, -2300); w.skyRoot.add(pm); w.viewPlanet = pm;
    return w;
  };
  // "Life" mínima compatible con el disparo del jugador y la ley
  CI.makeLife = function (w) {
    const L = { w, npcs: [], creatures: [], villages: new Map(), vpos: new Map(), soldiers: [], sparks: new Sparks(w.scene), banners: null,
      update(dt) { this.sparks.update(dt); }, talkables() { return []; }, focus() { return G.player.where === 'inside' ? G.fly.pos : G.player.worldPos; }, alarm() { }, addNPC() { },
      raycast(o, d, maxD) { let best = null; const test = (c, r, ref) => { const oc = _lv2.subVectors(o, c), b = oc.dot(d), cc = oc.dot(oc) - r * r, disc = b * b - cc; if (disc < 0) return; const t = -b - Math.sqrt(disc); if (t > 0.2 && t < (best ? best.t : maxD)) best = { t, ref, kind: 'csoldier' }; }; for (const n of ST.npcs) { if (!n.mesh.visible || n.dead || n.untouchable) continue; _lc2.set(n.pos.x, n.pos.y + n.H * 0.55, n.pos.z); test(_lc2, n.H * 0.32, n); _lc2.set(n.pos.x, n.pos.y + n.H * 0.22, n.pos.z); test(_lc2, n.H * 0.22, n); } const wl = CI.rayWall(o, d, best ? best.t : maxD); if (wl && (!best || wl.t < best.t)) best = { t: wl.t, kind: 'terrain' }; return best; },
      damage(ref, dmg, kind) { const from = G.player.where === 'outside' ? G.player.worldPos : G.fly.pos; ref.hurt(dmg, from, 'player'); } };
    return L;
  };
  const _lv2 = new THREE.Vector3(), _lc2 = new THREE.Vector3();

  CI.update = function (w, dt, focus) {
    CI.uTime.value += dt; w.uTime.value += dt; const P = G.player, pos = P.where === 'outside' ? P.worldPos : G.fly.pos; w.focus = pos;
    w.updateSky(dt); w.skyRoot.position.copy(w.cam.position); w.hemi.color.set(0x9aa8d8); w.hemi.groundColor.set(0x303448); w.hemi.intensity = ST.ambient != null ? ST.ambient : 0.3; w.sun.intensity = 0;
    if (w.viewPlanet) w.viewPlanet.children[0] && (w.viewPlanet.rotation.y += dt * 0.004);
    CI.updateLights(pos.x, pos.y + 1.6, pos.z, dt);
    // visibilidad por sala
    for (const R of ST.rooms) { const dx = Math.max(R.x0 - pos.x, 0, pos.x - R.x1), dz = Math.max(R.z0 - pos.z, 0, pos.z - R.z1), vis = Math.hypot(dx, dz) < (R.o.far || 85); if (vis !== R.group.visible) R.group.visible = vis; R.visible = vis; }
    const cur = CI.roomAt(pos.x, pos.z); if (cur !== ST.cur) { ST.cur = cur; if (cur) { w.def.tipo = cur.name; if (G.law) G.law.onRoom(cur); } }
    const t = w.uTime.value; for (const f of ST.anim) f(dt, t);
    if (w.life) w.life.update(dt); CI.refreshInteracts();
    const pp = P.where === 'outside' ? P.worldPos : null;
    for (const n of ST.npcs) n.update(dt, t, pp, pp ? Math.hypot(pp.x - n.pos.x, pp.z - n.pos.z) : 999);
    // enlazar hologramas / puntos de interacción de PNJ
  };

  // ---------- crear PNJ ----------
  CI.npc = function (w, o) { const n = new G.cnpc.CN(w, o); ST.npcs.push(n); if (o.talk !== false && !o.untalkable) CI.interact({ pos: new THREE.Vector3(), npc: n, r: 4.2, enabled: () => !n.dead && n.mesh.visible && !n.hostile, label: () => 'Hablar con ' + n.name + (n.armed ? ' (soldado)' : ''), act: () => n.talk(), track: n }); return n; };

  // ---------- ensamblar ----------
  CI.finish = function (w) {
    const mats = CI.mats();
    for (const R of ST.rooms) {
      CI.shell(R);
      R.group = new THREE.Group(); const meshes = R.B.build(mats, UVS); R.group.add(meshes); R.group.add(R.extra); R.meshes = meshes; w.scene.add(R.group);
    }
  };
  CI.refreshInteracts = function () { for (const it of ST.interacts) if (it.track) { const n = it.track; it.pos.set(n.pos.x, n.pos.y + n.H * 0.6, n.pos.z); } };

  return CI;
})();
