/* ============================================================
   NINPHADORAH — cabin.js
   Cabina inmersiva: gran pantalla colgada del techo (navegación,
   sistemas, registro, carta estelar y AVISO DE ENTRADA A PLANETA con
   botones), botonera interactiva en la consola, holograma del planeta
   más cercano, pantallas de pared y luces de alerta.
   Teclas con el piloto sentado: V = cambiar página de la pantalla.
   ============================================================ */
'use strict';
G.cabin = (function () {
  const C = { page: 0, light: 1, alert: false, holo: true, shield: true, log: [], flash: {}, t: 0 };
  const T = THREE, TAU = Math.PI * 2, V3 = T.Vector3;
  const $ = id => document.getElementById(id);
  const PAGES = ['NAVEGACIÓN', 'SISTEMAS', 'REGISTRO DE A BORDO', 'CARTA ESTELAR'];
  const clampf = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---------- paleta según la estética elegida (teclas 1·2·3) ----------
  function pal() {
    const st = G.settings && G.settings.style != null ? G.settings.style : 1;
    if (st === 1) return { st, bg0: '#082a2c', bg1: '#041416', fg: '#f6e9c9', ac: '#ff7a2e', warm: '#f4b83a', ok: '#8fe08a', bad: '#e0412f', dim: '#7fb5aa', line: 'rgba(246,233,201,.35)', head: '"Righteous","Trebuchet MS",sans-serif', body: '"Josefin Sans","Trebuchet MS",sans-serif', r: 16 };
    if (st === 2) return { st, bg0: '#12062e', bg1: '#04030f', fg: '#7aeaff', ac: '#ff3df0', warm: '#ffa23c', ok: '#6affb0', bad: '#ff5a6a', dim: '#7a78b8', line: 'rgba(122,234,255,.35)', head: '"Orbitron","Segoe UI",sans-serif', body: '"Share Tech Mono","Consolas",monospace', r: 0 };
    return { st, bg0: '#062433', bg1: '#02080e', fg: '#9fe8ff', ac: '#5ae0ff', warm: '#ffb25a', ok: '#6affb0', bad: '#ff5a6a', dim: '#5d86a0', line: 'rgba(90,224,255,.35)', head: '"Orbitron","Segoe UI",sans-serif', body: '"Rajdhani","Segoe UI",sans-serif', r: 6 };
  }
  // ---------- utilidades de dibujo ----------
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function tx(g, s, x, y, size, col, al, font) { size = Math.max(size, 18); g.font = size + 'px ' + font; g.fillStyle = col; g.textAlign = al || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
  function bar(g, P, x, y, w, h, v, col) { rr(g, x, y, w, h, Math.min(P.r, h / 2)); g.fillStyle = 'rgba(0,0,0,.45)'; g.fill(); g.strokeStyle = P.line; g.lineWidth = 2; g.stroke(); const ww = Math.max(0, (w - 6) * clampf(v, 0, 1)); if (ww > 0) { rr(g, x + 3, y + 3, ww, h - 6, Math.min(P.r, (h - 6) / 2)); g.fillStyle = col; g.fill(); } }
  function panel(g, P, x, y, w, h, title) { rr(g, x, y, w, h, P.r + 4); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill(); g.strokeStyle = P.line; g.lineWidth = 2; g.stroke(); if (title) { tx(g, title, x + 16, y + 20, 15, P.dim, 'left', P.head); g.fillStyle = P.line; g.fillRect(x + 14, y + 34, w - 28, 1.5); } }
  function key(g, P, k, label, x, y, w, h, on, col) { rr(g, x, y, w, h, P.r + 2); g.fillStyle = on ? (col || P.ac) : 'rgba(0,0,0,.4)'; g.fill(); g.strokeStyle = col || P.ac; g.lineWidth = 2; g.stroke(); rr(g, x + 8, y + h / 2 - 15, 38, 30, Math.max(3, P.r / 2)); g.fillStyle = on ? 'rgba(0,0,0,.35)' : (col || P.ac); g.fill(); tx(g, k, x + 27, y + h / 2 + 1, 17, on ? '#fff' : '#000', 'center', P.head); tx(g, label, x + 56, y + h / 2 + 1, 17, on ? '#000' : P.fg, 'left', P.body); }
  function bg(g, P, w, h, t) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, P.bg0); gr.addColorStop(1, P.bg1); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = P.st === 2 ? 'rgba(255,61,240,.10)' : 'rgba(255,255,255,.05)'; g.lineWidth = 1; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  }
  function header(g, P, w, title, t) {
    g.fillStyle = P.st === 1 ? P.ac : 'rgba(0,0,0,.45)'; g.fillRect(0, 0, w, 62); if (P.st !== 1) { g.fillStyle = P.line; g.fillRect(0, 60, w, 2); }
    tx(g, 'NINPHADORAH', 26, 31, 30, P.st === 1 ? '#2a0f06' : P.fg, 'left', P.head); tx(g, '· ' + title, 262, 33, 21, P.st === 1 ? '#2a0f06' : P.warm, 'left', P.head);
    const F = G.fly, W = G.law && G.law.wantedLevel ? G.law.wantedLevel() : 0;
    const clk = G.loc === 'space' ? 'ESPACIO PROFUNDO' : (G.world ? G.world.def.name.toUpperCase() + ' · ' + G.ui.clockStr() : '');
    tx(g, clk, w - 26, 24, 17, P.st === 1 ? '#2a0f06' : P.fg, 'right', P.body);
    tx(g, (W > 0 ? '★'.repeat(Math.min(5, W)) + ' BÚSQUEDA   ' : '') + (F ? (F.state === 'landed' ? 'ATERRIZADA' : F.state.toUpperCase()) : ''), w - 26, 47, 14, W > 0 ? (Math.floor(t * 3) % 2 ? '#fff' : P.bad) : (P.st === 1 ? '#5a2a10' : P.dim), 'right', P.body);
  }
  function radar(g, P, cx, cy, R, t, big) {
    const F = G.fly; g.save(); g.strokeStyle = P.line; g.lineWidth = 2; for (let i = 1; i <= 4; i++) { g.beginPath(); g.arc(cx, cy, R * i / 4, 0, TAU); g.stroke(); }
    g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
    const sw = g.createConicGradient ? g.createConicGradient(t * 1.6 - 0.9, cx, cy) : null; if (sw) { sw.addColorStop(0, 'rgba(0,0,0,0)'); sw.addColorStop(0.14, P.st === 1 ? 'rgba(143,224,138,.5)' : P.st === 2 ? 'rgba(255,61,240,.4)' : 'rgba(90,224,255,.4)'); sw.addColorStop(0.145, 'rgba(0,0,0,0)'); g.fillStyle = sw; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); }
    if (G.loc === 'space' && F) G.ui.bodies().forEach(p => { const d = new V3().subVectors(p.pos, F.pos), ca = Math.cos(-F.yaw), sa = Math.sin(-F.yaw), lx = d.x * ca - d.z * sa, lz = d.x * sa + d.z * ca, sc = R / 160000, px = cx + lx * sc, pz = cy + lz * sc; if (Math.hypot(px - cx, pz - cy) < R - 4) { g.fillStyle = p.id === 'council' ? '#ff5a6a' : p.id === 'clan' ? '#ff8a2a' : P.warm; g.beginPath(); g.arc(px, pz, (p.id === 'council' || p.id === 'clan' ? 8 : 5), 0, TAU); g.fill(); if (big) tx(g, p.name, px + 10, pz - 8, 14, P.fg, 'left', P.body); } });
    g.fillStyle = P.ok; g.beginPath(); g.moveTo(cx, cy - 14); g.lineTo(cx + 10, cy + 11); g.lineTo(cx, cy + 6); g.lineTo(cx - 10, cy + 11); g.fill(); g.restore();
  }
  const KEYS = [['KeyM', 'M', 'MAPA GALÁCTICO'], ['KeyF', 'F', null], ['KeyY', 'Y', 'AVANZAR'], ['KeyS', 'S', 'FRENAR'], ['KeyV', 'V', 'PÁGINA'], ['KeyB', 'B', 'R0-BOT'], ['KeyJ', 'J', 'DIARIO DE GUERRA']];
  const isDown = c => !!(G.input && G.input.keys && G.input.keys[c]);

  // ---------- páginas de la pantalla del techo (lienzo 1280×720) ----------
  function pageNav(g, P, w, h, t) {
    const F = G.fly; header(g, P, w, PAGES[0], t);
    panel(g, P, 24, 80, 330, 400, 'TELEMETRÍA'); const sp = F.vel.length();
    tx(g, 'VELOCIDAD', 44, 128, 15, P.dim, 'left', P.body); tx(g, Math.round(sp) + ' m/s', 330, 128, 30, P.fg, 'right', P.head); bar(g, P, 44, 146, 286, 18, sp / 1400, P.ac);
    const rumbo = ((Math.round((-F.yaw * 180 / Math.PI) % 360) + 360) % 360); tx(g, 'RUMBO', 44, 200, 15, P.dim, 'left', P.body); tx(g, rumbo + '°', 330, 200, 30, P.fg, 'right', P.head);
    g.save(); g.translate(86, 276); g.strokeStyle = P.line; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.stroke(); g.rotate(F.yaw); g.strokeStyle = P.warm; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 36); g.lineTo(0, -36); g.stroke(); tx(g, 'N', 0, -56, 14, P.fg, 'center', P.head); g.restore();
    tx(g, 'POSICIÓN', 160, 252, 14, P.dim, 'left', P.body); tx(g, Math.round(F.pos.x) + ' · ' + Math.round(F.pos.y) + ' · ' + Math.round(F.pos.z), 160, 276, 20, P.fg, 'left', P.body);
    let n = null; if (G.loc === 'space') { n = G.space.nearestPlanet(F.pos); tx(g, 'MÁS CERCANO', 44, 340, 14, P.dim, 'left', P.body); tx(g, n.p.name.toUpperCase(), 44, 372, 26, P.warm, 'left', P.head); tx(g, G.ui.fmtDist(n.d), 330, 372, 24, P.fg, 'right', P.body); tx(g, 'LÍMITE DEL ESPACIO', 44, 420, 14, P.dim, 'left', P.body); tx(g, G.ui.fmtDist(SPACE_LIMIT - F.pos.length()), 330, 420, 22, P.fg, 'right', P.body); bar(g, P, 44, 438, 286, 14, 1 - (SPACE_LIMIT - F.pos.length()) / SPACE_LIMIT, P.bad); }
    else if (G.world) { tx(g, 'ALTITUD', 44, 340, 14, P.dim, 'left', P.body); tx(g, Math.round(F.pos.y - G.world.groundY(F.pos.x, F.pos.z)) + ' m', 330, 346, 28, P.fg, 'right', P.head); tx(g, 'SECTOR', 44, 396, 14, P.dim, 'left', P.body); tx(g, G.world.def.name.toUpperCase(), 330, 400, 22, P.warm, 'right', P.head); }
    panel(g, P, 374, 80, 532, 400, 'RADAR DE LARGO ALCANCE'); radar(g, P, 640, 288, 168, t, true);
    panel(g, P, 926, 80, 330, 400, 'SISTEMAS'); sysBars(g, P, 946, 120, 290, t);
    // botones
    const f = KEYS.map((k, i) => { const x = 24 + (i % 4) * 314, y = 500 + Math.floor(i / 4) * 100; return [k, x, y]; });
    f.forEach(([k, x, y]) => { const lab = k[0] === 'KeyF' ? (F.state === 'landed' ? 'DESPEGAR' : 'ATERRIZAR') : k[2]; key(g, P, k[1], lab, x, y, 296, 80, isDown(k[0]) || C.flash[k[0]] > 0); });
    // cuarto hueco: página actual
    key(g, P, '▲', PAGES[C.page], 24 + 3 * 314, 600, 296, 80, false, P.warm);
  }
  function sysBars(g, P, x, y, w, t) {
    const items = [['ENERGÍA', 0.86 + 0.08 * Math.sin(t * 0.4), P.ok], ['ESCUDOS', C.shield ? 0.96 + 0.04 * Math.sin(t * 2) : 0, P.ac], ['CASCO', 1, P.ok], ['COMBUSTIBLE', 0.74 + 0.02 * Math.sin(t * 0.2), P.warm], ['SOPORTE VITAL', 0.97, P.ok], ['TEMP. NÚCLEO', 0.52 + 0.1 * Math.sin(t * 0.7), P.warm]];
    items.forEach((it, i) => { tx(g, it[0], x, y + i * 58, 15, P.dim, 'left', P.body); tx(g, Math.round(it[1] * 100) + '%', x + w, y + i * 58, 17, P.fg, 'right', P.head); bar(g, P, x, y + 12 + i * 58, w, 18, it[1], it[1] < 0.3 ? P.bad : it[2]); });
  }
  function pageSys(g, P, w, h, t) {
    header(g, P, w, PAGES[1], t);
    panel(g, P, 24, 80, 600, 600, 'PLANO DE LA NAVE · EN VIVO');
    const R = Ship.rooms, ox = 324, oy = 380, sc = 29, pl = G.player.local, bl = G.bot && G.bot.local;
    const names = { cockpit: 'CABINA', living: 'SALA', bedroom: 'HABITACIÓN', airlock: 'ESCLUSA' };
    for (const k in R) { const r = R[k]; const x = ox + r.x0 * sc, y = oy + r.z0 * sc, ww = (r.x1 - r.x0) * sc, hh = (r.z1 - r.z0) * sc; rr(g, x, y, ww, hh, P.r); g.fillStyle = k === (Ship.roomAt(pl.x, pl.z)) ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.3)'; g.fill(); g.strokeStyle = P.fg; g.lineWidth = 2; g.stroke(); tx(g, names[k] || k.toUpperCase(), x + ww / 2, y + hh / 2, 14, P.dim, 'center', P.head); }
    g.fillStyle = P.ok; g.beginPath(); g.arc(ox + pl.x * sc, oy + pl.z * sc, 7 + Math.sin(t * 5) * 1.5, 0, TAU); g.fill(); tx(g, 'TÚ', ox + pl.x * sc + 12, oy + pl.z * sc - 10, 13, P.ok, 'left', P.head);
    if (bl) { g.fillStyle = P.warm; g.beginPath(); g.arc(ox + bl.x * sc, oy + bl.z * sc, 6, 0, TAU); g.fill(); tx(g, 'R0', ox + bl.x * sc + 10, oy + bl.z * sc - 9, 13, P.warm, 'left', P.head); }
    panel(g, P, 644, 80, 612, 360, 'ESTADO'); sysBars(g, P, 666, 128, 566, t);
    panel(g, P, 644, 460, 612, 220, 'CABINA');
    [['L', 'LUCES: ' + (C.light === 1 ? 'NORMAL' : C.light === 0.35 ? 'TENUES' : 'APAGADAS'), C.light !== 1], ['', 'ALERTA ROJA: ' + (C.alert ? 'ACTIVA' : 'NO'), C.alert], ['', 'ESCUDOS: ' + (C.shield ? 'ACTIVOS' : 'APAGADOS'), C.shield], ['', 'HOLOGRAMA: ' + (C.holo ? 'ENCENDIDO' : 'APAGADO'), C.holo]].forEach((o, i) => { tx(g, '■', 670, 512 + i * 40, 20, o[2] ? (o[0] === '' && o[1].startsWith('ALERTA') ? P.bad : P.ok) : P.dim, 'left', P.body); tx(g, o[1], 706, 512 + i * 40, 21, P.fg, 'left', P.body); });
    tx(g, 'Botonera de la consola: mira un botón y pulsa E', 670, 660, 15, P.dim, 'left', P.body);
  }
  function pageLog(g, P, w, h, t) {
    header(g, P, w, PAGES[2], t); panel(g, P, 24, 80, 1232, 600, 'MENSAJES RECIENTES');
    const L = C.log.slice(-11); if (!L.length) tx(g, 'Sin novedades a bordo. Buen viaje.', 60, 140, 24, P.dim, 'left', P.body);
    L.forEach((e, i) => { const y = 126 + i * 47, age = (C.t - e.t); tx(g, e.hh, 52, y, 17, P.warm, 'left', P.head); const s = e.s.length > 92 ? e.s.slice(0, 90) + '…' : e.s; tx(g, s, 150, y, 22, age < 6 ? P.fg : P.dim, 'left', P.body); });
    if (Math.floor(t * 2) % 2) tx(g, '█', 52, 126 + Math.min(L.length, 11) * 47, 20, P.ac, 'left', P.body);
  }
  function pageChart(g, P, w, h, t) {
    header(g, P, w, PAGES[3], t); const F = G.fly;
    panel(g, P, 24, 80, 640, 600, 'MUNDOS MÁS CERCANOS'); panel(g, P, 684, 80, 572, 600, 'ORIENTACIÓN');
    if (G.loc !== 'space') { tx(g, 'Disponible solo en el espacio.', 60, 140, 22, P.dim, 'left', P.body); radar(g, P, 970, 380, 230, t, false); return; }
    const L = G.ui.bodies().map(p => ({ p, d: F.pos.distanceTo(p.pos) })).sort((a, b) => a.d - b.d).slice(0, 8);
    L.forEach((o, i) => { const y = 136 + i * 66, d = new V3().subVectors(o.p.pos, F.pos), br = ((Math.atan2(-d.x, -d.z) - F.yaw) + TAU * 2) % TAU; const v = o.p.view || {}; const gr = g.createRadialGradient(62, y - 6, 3, 66, y, 24); gr.addColorStop(0, v.c || '#fff'); gr.addColorStop(0.5, v.b || '#8ab'); gr.addColorStop(1, v.a || '#234'); g.fillStyle = gr; g.beginPath(); g.arc(66, y, 24, 0, TAU); g.fill();
      tx(g, o.p.name.toUpperCase(), 108, y - 8, 22, i === 0 ? P.warm : P.fg, 'left', P.head); tx(g, (o.p.tipo || '').slice(0, 44), 108, y + 16, 15, P.dim, 'left', P.body); tx(g, G.ui.fmtDist(o.d), 640, y - 8, 21, P.fg, 'right', P.body);
      g.save(); g.translate(600, y + 14); g.rotate(br); g.fillStyle = P.ac; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.fill(); g.restore(); });
    radar(g, P, 970, 390, 230, t, true);
  }
  function pagePrompt(g, P, w, h, t) {
    const F = G.fly, p = G.ui.promptPlanet; g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(0, 62, w, h - 62);
    const bl = Math.floor(t * 2.4) % 2, X = 90, Y = 100, WW = w - 180, HH = 560;
    rr(g, X, Y, WW, HH, P.r + 10); g.fillStyle = P.st === 1 ? 'rgba(8,48,50,.96)' : 'rgba(2,14,24,.96)'; g.fill(); g.strokeStyle = bl ? P.warm : P.ac; g.lineWidth = 6; g.stroke();
    tx(g, (bl ? '▲ ' : '△ ') + 'AVISO DE NAVEGACIÓN', X + 40, Y + 46, 24, P.warm, 'left', P.head);
    // planeta rotando
    const v = (p && p.view) || {}, pcx = X + 190, pcy = Y + 270, pr = 130; g.save(); g.beginPath(); g.arc(pcx, pcy, pr, 0, TAU); g.clip();
    const gr = g.createLinearGradient(pcx - pr, pcy - pr, pcx + pr, pcy + pr); gr.addColorStop(0, v.c || '#e8f4ff'); gr.addColorStop(0.45, v.b || '#6aa0d8'); gr.addColorStop(1, v.a || '#10203a'); g.fillStyle = gr; g.fillRect(pcx - pr, pcy - pr, pr * 2, pr * 2);
    g.globalAlpha = 0.28; for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; const yy = pcy - pr + ((i * 31 + t * 9) % (pr * 2)); g.fillRect(pcx - pr, yy, pr * 2, 14 + (i % 3) * 8); } g.globalAlpha = 1;
    const sh = g.createRadialGradient(pcx - pr * 0.5, pcy - pr * 0.5, pr * 0.2, pcx, pcy, pr * 1.25); sh.addColorStop(0, 'rgba(255,255,255,.15)'); sh.addColorStop(0.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.78)'); g.fillStyle = sh; g.fillRect(pcx - pr, pcy - pr, pr * 2, pr * 2); g.restore();
    g.strokeStyle = v.atmos || P.fg; g.globalAlpha = 0.6; g.lineWidth = 4; g.beginPath(); g.arc(pcx, pcy, pr + 5, 0, TAU); g.stroke(); g.globalAlpha = 1;
    g.save(); g.translate(pcx, pcy); g.rotate(t * 0.5); g.strokeStyle = P.line; g.setLineDash([10, 12]); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, pr + 28, 0, TAU); g.stroke(); g.restore();
    // textos
    const title = ($('prName') && $('prName').textContent) || '¿ENTRAR?', sub = ($('prSub') && $('prSub').textContent) || '';
    const wrap = (s, mx, size, x, y, lh, col, font) => { g.font = size + 'px ' + font; const ws = s.split(' '); let ln = ''; ws.forEach(wd => { const t2 = ln ? ln + ' ' + wd : wd; if (g.measureText(t2).width > mx && ln) { tx(g, ln, x, y, size, col, 'left', font); y += lh; ln = wd; } else ln = t2; }); tx(g, ln, x, y, size, col, 'left', font); return y + lh; };
    let y2 = wrap(title, WW - 420, 40, X + 400, Y + 130, 50, P.fg, P.head); y2 = wrap(sub, WW - 420, 28, X + 400, y2 + 6, 36, P.dim, P.body);
    if (p && p.pos) { const d = F.pos.distanceTo(p.pos), cs = F.vel.dot(new V3().subVectors(p.pos, F.pos).normalize()); [['DISTANCIA', G.ui.fmtDist(d)], ['VELOCIDAD DE APROXIMACIÓN', Math.max(0, Math.round(cs)) + ' m/s'], ['NAVE', 'FRENADO AUTOMÁTICO']].forEach((o, i) => { tx(g, o[0], X + 400, y2 + 30 + i * 36, 15, P.dim, 'left', P.body); tx(g, o[1], X + WW - 40, y2 + 30 + i * 36, 22, P.fg, 'right', P.head); }); }
    // botones
    const act = C.flash.Enter > 0, no = C.flash.KeyN > 0;
    rr(g, X + 400, Y + HH - 150, 300, 96, P.r + 8); g.fillStyle = act ? '#fff' : (P.ok); g.globalAlpha = act ? 1 : (0.82 + 0.18 * Math.sin(t * 5)); g.fill(); g.globalAlpha = 1; tx(g, 'ENTER', X + 440, Y + HH - 110, 20, '#04200c', 'left', P.head); tx(g, 'ENTRAR ▶', X + 440, Y + HH - 78, 32, '#04200c', 'left', P.head);
    rr(g, X + 730, Y + HH - 150, 270, 96, P.r + 8); g.fillStyle = no ? '#fff' : P.bad; g.fill(); tx(g, 'N', X + 770, Y + HH - 110, 20, '#2a0600', 'left', P.head); tx(g, 'CANCELAR ✕', X + 770, Y + HH - 78, 30, '#2a0600', 'left', P.head);
    tx(g, 'M · ver el mapa galáctico', X + 400, Y + HH - 28, 17, P.dim, 'left', P.body);
  }
  function drawCeil(g, w, h, t) {
    const P = pal(); bg(g, P, w, h, t);
    [pageNav, pageSys, pageLog, pageChart][C.page](g, P, w, h, t);
    if (G.ui.promptOpen) pagePrompt(g, P, w, h, t);
    g.fillStyle = 'rgba(0,0,0,.10)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
    if (G.player.seated && Math.floor(t * 1.5) % 2 === 0 && !G.ui.promptOpen) { tx(g, 'V · CAMBIAR PÁGINA', w - 26, h - 16, 14, P.dim, 'right', P.body); }
  }
  function drawWall(which) {
    return (g, w, h, t) => { const P = pal(); g.save(); g.scale(w / 1280, h / 720); bg(g, P, 1280, 720, t); (which === 0 ? pageSys : pageLog)(g, P, 1280, 720, t); g.restore(); };
  }

  // ---------- construcción 3D ----------
  const mat = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r == null ? 0.5 : r, metalness: m == null ? 0.6 : m });
  const emis = (c, k) => { const m = new T.MeshBasicMaterial({ color: c, toneMapped: false }); m.color.multiplyScalar(k || 2); return m; };
  const box = (w, h, d, m, x, y, z, par) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); (par || Ship.group).add(o); return o; };
  function makeScreen(id, w, h, pw, ph, drawFn, em, rate) {
    const c = document.createElement('canvas'); c.width = pw; c.height = ph; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    const m = new T.MeshBasicMaterial({ map: t, toneMapped: false }); m.color.setScalar(em || 1.2); const mesh = new T.Mesh(new T.PlaneGeometry(w, h), m);
    Ship.screens[id] = { id, mesh, c, g, t, draw: drawFn, pw, ph, acc: 0, rate: rate || 0.1 }; return mesh;
  }
  function labelTex(txts, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#05080c'; g.fillRect(0, 0, w, h); txts.forEach((s, i) => { tx(g, s, (i + 0.5) * w / txts.length, h / 2, 22, '#cfe8ff', 'center', 'Arial Narrow, Arial, sans-serif'); }); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }

  C.build = function () {
    if (C.built) return; C.built = true; const dark = mat(0x222a34, 0.45, 0.7), dark2 = mat(0x151b23, 0.6, 0.4), chrome = mat(0xaab4c2, 0.25, 0.9);
    // -- monitor colgado del techo --
    // -- monitor en la esquina superior derecha de la cabina, orientado hacia el piloto --
    const EYE = new V3(0, 1.22, -6.55), SP = EYE.clone().add(new V3(1.7, 1.02, -2.2)), grp = new T.Group(); grp.position.copy(SP); Ship.group.add(grp); grp.lookAt(EYE); C.ceilGroup = grp;
    C.lookYaw = -Math.atan2(SP.x - EYE.x, EYE.z - SP.z); C.lookPitchV = Math.atan2(SP.y - 1.22, Math.hypot(SP.x - EYE.x, SP.z - EYE.z));
    box(1.04, 0.64, 0.08, dark, 0, 0, 0, grp); box(1.1, 0.03, 0.1, chrome, 0, 0.33, 0, grp); box(1.1, 0.03, 0.1, chrome, 0, -0.33, 0, grp);
    const scr = makeScreen('ceil', 0.96, 0.54, 1280, 720, drawCeil, 1.0, 0.06); scr.position.z = 0.065; grp.add(scr);
    box(0.96, 0.016, 0.03, emis(0x5ae0ff, 2.2), 0, -0.29, 0.055, grp);
    [-0.6, 0.6].forEach(x => { const r = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.9, 10), chrome); r.position.set(SP.x + x * 0.55, 3.0, SP.z - 0.04); Ship.group.add(r); box(0.12, 0.05, 0.12, dark2, SP.x + x * 0.55, 3.49, SP.z - 0.04); });
    
    const hz = new T.Mesh(new T.PlaneGeometry(0.96, 0.54), new T.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.06, blending: T.AdditiveBlending, depthWrite: false })); hz.position.set(0, 0, 0.1); grp.add(hz);
    C.ceilLight = new T.PointLight(0x7ac8ff, 0.5, 3.2, 2); C.ceilLight.position.set(1.6, 2.4, -7.2); Ship.group.add(C.ceilLight);
    // -- botonera de la consola --
    C.btns = []; const defs = [['LUCES', 0xffd070, () => { C.light = C.light === 1 ? 0.35 : C.light === 0.35 ? 0.05 : 1; }, () => 'Luces de la cabina: ' + (C.light === 1 ? 'normales' : C.light === 0.35 ? 'tenues' : 'apagadas')],
      ['ALERTA', 0xff4040, () => { C.alert = !C.alert; if (C.alert) A.play('error'); }, () => C.alert ? 'Desactivar alerta roja' : 'Activar alerta roja'],
      ['PANTALLA', 0x5ae0ff, () => { C.nextPage(); }, () => 'Pantalla del techo: ' + PAGES[(C.page + 1) % PAGES.length]],
      ['REGISTRO', 0x9aff9a, () => { C.page = 2; }, () => 'Pantalla: registro de a bordo'],
      ['ESCUDOS', 0x8a7aff, () => { C.shield = !C.shield; }, () => C.shield ? 'Apagar escudos' : 'Encender escudos'],
      ['HOLO', 0xff7aff, () => { C.holo = !C.holo; }, () => C.holo ? 'Apagar holograma' : 'Encender holograma']];
    const bz = -8.18, byy = 1.075; box(2.6, 0.04, 0.22, dark2, 0, byy - 0.04, bz + 0.05).rotation.x = 0.22;
    const strip = new T.Mesh(new T.PlaneGeometry(2.46, 0.09), new T.MeshBasicMaterial({ map: labelTex(defs.map(d => d[0]), 1024, 40), toneMapped: false })); strip.position.set(0, byy - 0.015, bz + 0.17); strip.rotation.x = -1.15; Ship.group.add(strip);
    defs.forEach((d, i) => { const x = -1.025 + i * 0.41, m = emis(d[1], 1.6), b = box(0.2, 0.05, 0.14, m, x, byy + 0.01, bz); b.rotation.x = 0.22; b.userData = { base: d[1] }; C.btns.push(b);
      Ship.interact.push({ id: 'cab' + i, seated: true, pos: new V3(x, byy, bz), r: 3.4, label: d[3], act: () => { d[2](); A.play('click'); C.flash['b' + i] = 0.35; } }); });
    // -- holograma del planeta cercano --
    const hx = 1.75, hz2 = -5.25; box(0.46, 0.8, 0.46, dark, hx, 0.4, hz2); box(0.52, 0.06, 0.52, chrome, hx, 0.83, hz2); box(0.34, 0.012, 0.34, emis(0x5ae0ff, 2.5), hx, 0.865, hz2);
    Ship.colliders.push({ x0: hx - 0.3, x1: hx + 0.3, z0: hz2 - 0.3, z1: hz2 + 0.3, on: true });
    const hg = new T.Group(); hg.position.set(hx, 1.38, hz2); Ship.group.add(hg); C.holoG = hg;
    const wm = new T.MeshBasicMaterial({ color: 0x66ddff, wireframe: true, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); wm.color.multiplyScalar(1.7); C.holoMat = wm;
    const globe = new T.Mesh(new T.SphereGeometry(0.27, 18, 12), wm); hg.add(globe); C.globe = globe;
    const core = new T.Mesh(new T.SphereGeometry(0.2, 18, 12), new T.MeshBasicMaterial({ color: 0x66ddff, transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); hg.add(core); C.holoCore = core;
    [0.38, 0.46].forEach((r, i) => { const rg = new T.Mesh(new T.TorusGeometry(r, 0.004, 6, 64), wm); rg.rotation.x = Math.PI / 2 + i * 0.5; rg.rotation.y = i; hg.add(rg); (C.rings = C.rings || []).push(rg); });
    const moon = new T.Mesh(new T.SphereGeometry(0.03, 8, 8), emis(0xffd070, 2)); hg.add(moon); C.moon = moon;
    const hl = new T.PointLight(0x66ddff, 0.9, 3, 2); hl.position.set(hx, 1.4, hz2); Ship.group.add(hl); C.holoLight = hl;
    // -- pantallas en la pared trasera de la cabina --
    [[-1.95, 0], [1.95, 1]].forEach(([x, wi]) => { const s = makeScreen('wall' + wi, 1.3, 0.73, 640, 360, drawWall(wi), 0.8, 0.25); s.position.set(x, 1.85, -4.13); s.rotation.y = Math.PI; Ship.group.add(s); box(1.4, 0.82, 0.05, dark, x, 1.85, -4.1); box(1.3, 0.02, 0.02, emis(0x5ae0ff, 2), x, 1.42, -4.14); });
    // -- haces de cables en el techo + indicadores parpadeantes --
    for (let i = 0; i < 4; i++) { const cv = new T.CatmullRomCurve3([new V3(-2.6 + i * 0.08, 3.46, -8.8), new V3(-1.2, 3.38 - i * 0.02, -8.2), new V3(0, 3.44, -7.0 + i * 0.05), new V3(1.2, 3.38, -6.0), new V3(2.6 - i * 0.08, 3.46, -5.0)]); const tb = new T.Mesh(new T.TubeGeometry(cv, 30, 0.022, 6), mat([0x222222, 0x3a2a14, 0x14283a, 0x2a1414][i], 0.8, 0.1)); Ship.group.add(tb); }
    C.leds = []; for (let i = 0; i < 10; i++) { const m = emis([0x66ff99, 0xffaa44, 0xff4444, 0x55ccff][i % 4], 2); const b = box(0.04, 0.04, 0.04, m, -1.8 + i * 0.4, 3.45, -8.6, null); b.userData.ph = i * 1.7; C.leds.push(b); }
    // -- gancho de actualización, mensajes y pausa de DOM --
    const u0 = Ship.update; Ship.update = function (dt, t) { u0.apply(this, arguments); try { C.update(dt, t); } catch (e) { if (!C._err) { C._err = 1; console.error('CABIN', e); } } };
    const t0 = G.ui.toast; G.ui.toast = function (m) { try { const d = new Date(); C.log.push({ s: String(m).replace(/<[^>]+>/g, ''), t: C.t, hh: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }); if (C.log.length > 40) C.log.shift(); } catch (e) { } return t0.apply(this, arguments); };
    window.addEventListener('keydown', e => {
      if (e.repeat) return; const Pl = G.player;
      if (e.code === 'KeyV' && Pl.seated && Pl.where === 'inside' && !G.busy && !G.ui.dialogOpen) { C.vDown = performance.now(); }
      if (G.ui.promptOpen && Pl.seated) { if (e.code === 'Enter' || e.code === 'NumpadEnter') C.flash.Enter = 0.5; if (e.code === 'KeyN' || e.code === 'Backspace') C.flash.KeyN = 0.5; }
      if (e.code in { KeyM: 1, KeyF: 1, KeyY: 1, KeyS: 1, KeyB: 1, KeyJ: 1 }) C.flash[e.code] = 0.25;
    }, true);
    window.addEventListener('keyup', e => { if (e.code === 'KeyV' && C.vDown) { if (performance.now() - C.vDown < 300) { C.nextPage(); A.play('click'); } C.vDown = 0; } }, true);
    const hint = document.createElement('div'); hint.id = 'ceilHint'; hint.className = 'hidden'; hint.innerHTML = '<b>▲ PANTALLA DE NAVEGACIÓN</b><span id="ceilHintTxt"></span><i><kbd>ENTER</kbd> entrar · <kbd>N</kbd> cancelar · la pantalla está arriba a la derecha</i>'; ($('hud') || document.body).appendChild(hint);
  };
  C.nextPage = function () { C.page = (C.page + 1) % PAGES.length; };

  const _c = new T.Color();
  C.update = function (dt, t) {
    C.t = t; const Pl = G.player;
    for (const k in C.flash) if (C.flash[k] > 0) C.flash[k] -= dt;
    // botones
    C.btns.forEach((b, i) => { const on = (i === 1 && C.alert) || (i === 4 && C.shield) || (i === 5 && C.holo) || (i === 0 && C.light === 1) || C.flash['b' + i] > 0; b.material.color.setHex(b.userData.base).multiplyScalar(on ? 1.5 : 0.28); });
    // luces de cabina
    const cl = Ship.cockpitLight, base = 4.5;
    if (cl) { if (C.alert) { cl.color.setHex(0xff2a2a); cl.intensity = base * (0.5 + 0.7 * Math.abs(Math.sin(t * 3.2))); } else { cl.color.setHex(0x7ac8ff); cl.intensity = base * C.light; } }
    if (Ship.hemi) Ship.hemi.intensity = 0.26 * (0.4 + 0.6 * C.light);
    C.ceilLight.intensity = (C.alert ? 0.2 : 0.5) * (0.5 + 0.5 * C.light); C.ceilLight.color.setHex(C.alert ? 0xff4a3a : 0x7ac8ff);
    C.leds.forEach(l => { l.visible = Math.sin(t * 3 + l.userData.ph) > -0.3; });
    // holograma
    const hg = C.holoG; hg.visible = C.holo && G.loc === 'space'; C.holoLight.visible = hg.visible;
    if (hg.visible) { C.globe.rotation.y += dt * 0.6; C.rings.forEach((r, i) => { r.rotation.z += dt * (0.4 + i * 0.3); }); C.moon.position.set(Math.cos(t * 1.3) * 0.46, Math.sin(t * 0.9) * 0.1, Math.sin(t * 1.3) * 0.46);
      C._hT = (C._hT || 0) - dt; if (C._hT <= 0) { C._hT = 0.6; const F = G.fly; if (F && G.space) { const n = G.space.nearestPlanet(F.pos), v = n.p.view || {}; _c.set(v.b || '#66ddff'); C.holoMat.color.copy(_c).lerp(new T.Color(0x66ddff), 0.35).multiplyScalar(1.7); C.holoCore.material.color.copy(_c); C.holoLight.color.copy(_c); } } }
    // aviso del prompt: se muestra en la pantalla del techo si estás sentado
    const on = G.ui.promptOpen && Pl.seated && Pl.where === 'inside';
    const lk = false; Ship.lookPitch = lk ? C.lookPitchV : null; Ship.lookYaw = lk ? C.lookYaw : null;
    const fv = lk ? 40 : 72; if (Math.abs(Ship.cam.fov - fv) > 0.05) { Ship.cam.fov += (fv - Ship.cam.fov) * Math.min(1, dt * 8); Ship.cam.updateProjectionMatrix(); }   // al mirar la pantalla la cámara hace zoom para leerla entera   // al aparecer el aviso (o mantener V) levantas la vista hacia la pantalla del techo
    document.body.classList.toggle('ceilPrompt', !!on); const h = $('ceilHint'); if (h) { h.classList.toggle('hidden', !on); if (on) { const n = $('prName'); const el = $('ceilHintTxt'); if (el && n && el.textContent !== n.textContent) el.textContent = n.textContent; } }
    if (on && !C._pOn) { C.page = C.page; A.play('ok'); } C._pOn = on;
  };
  const b0 = Ship.build; Ship.build = function () { const r = b0.apply(this, arguments); try { C.build(); } catch (e) { console.error('CABIN build', e); } return r; };
  return C;
})();












