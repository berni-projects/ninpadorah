/* ============================================================
   NINPHADORAH — ui.js
   Pantalla de título artística, HUD, mapa galáctico con hiper
   viaje, pausa, arcade y utilidades de interfaz.
   ============================================================ */
'use strict';

G.settings = { sens: 1, view: 5, vol: 0.8, mus: 0.5, voice: true, bloom: true, key: '', retro: 0.8, dyn: true, style: 1, q: 3, fps: false };   // style: 0 = original · 1 = años 60 · 2 = años 80
try { Object.assign(G.settings, JSON.parse(localStorage.getItem('ninpha_settings') || '{}')); } catch (e) { }
if (G.settings.styleV !== 2) { G.settings.styleV = 2; G.settings.style = 1; if (!(G.settings.retro > 0.02)) G.settings.retro = 0.8; try { localStorage.setItem('ninpha_settings', JSON.stringify(G.settings)); } catch (e) { } }   // la estética retro (años 60) es la predeterminada, también para quien tenía otra guardada
function saveSettings() { try { localStorage.setItem('ninpha_settings', JSON.stringify(G.settings)); } catch (e) { } }

const UI = G.ui = { dialogOpen: false, mapOpen: false, promptOpen: false, _toasts: [] };

// ---------------------------------------------------------------------
// ESTÉTICA: original · años 60 · años 80 (selector en Opciones)
// ---------------------------------------------------------------------
const STYLE_NAMES = ['ORIGINAL', 'RETROFUTURISMO · AÑOS 60', 'RETROFUTURISMO · AÑOS 80'];
UI.applyStyle = function () {
  const S0 = G.settings, st = S0.style == null ? 1 : S0.style, on = st > 0 && S0.retro > 0.02, b = document.body;
  b.classList.toggle('retro', on && st === 1); b.classList.toggle('r80', on && st === 2);
  const sel = document.getElementById('sStyle'); if (sel) sel.value = st;
  if (G.post && G.post.setRetro) { G.post.setRetro(st > 0 ? S0.retro : 0); G.post.u.kind.value = st === 2 ? 1 : 0; }
};
UI.setStyle = function (n, quiet) {
  G.settings.style = n; if (n > 0 && G.settings.retro < 0.02) { G.settings.retro = 0.8; const r = document.getElementById('sRetro'); if (r) r.value = 0.8; }
  UI.applyStyle(); saveSettings();
  if (quiet) return;
  let el = document.getElementById('styleNote'); if (!el) { el = document.createElement('div'); el.id = 'styleNote'; el.style.cssText = 'position:fixed;left:50%;bottom:9vh;transform:translateX(-50%);z-index:200;padding:10px 28px;font:700 16px var(--f1);letter-spacing:.3em;color:var(--ink);background:var(--panel);border:2px solid var(--line);pointer-events:none;transition:opacity .5s;white-space:nowrap'; document.body.appendChild(el); }
  el.textContent = '[' + (n + 1) + ']  ' + STYLE_NAMES[n]; el.style.opacity = 1; clearTimeout(UI._styleT); UI._styleT = setTimeout(() => { el.style.opacity = 0; }, 1800);
};
UI.fpsShow = function (on) {
  let el = document.getElementById('fpsBox');
  if (!on) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'fpsBox'; el.style.cssText = 'position:fixed;right:10px;bottom:8px;z-index:300;padding:3px 9px;font:700 13px monospace;color:#bfe;background:rgba(0,0,0,.55);pointer-events:none'; document.body.appendChild(el);
    let n = 0, t0 = performance.now(); (function loop(t) { n++; if (t - t0 >= 500) { el.textContent = Math.round(n * 1000 / (t - t0)) + ' FPS' + (G.post && G.post.dynRes && G.post.renderer ? ' · x' + G.post.renderer.getPixelRatio().toFixed(2) : ''); n = 0; t0 = t; } requestAnimationFrame(loop); })(t0); }
  el.style.display = '';
};
// (las estéticas ya no tienen teclas: se cambian solo en Pausa → Opciones → Estética)

// ---------------------------------------------------------------------
// TÍTULO — arte procedural 2D animado
// ---------------------------------------------------------------------
UI.initTitle = function () {
  const cv = $('titleCanvas'), g = cv.getContext('2d'); let W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  let mx = 0, my = 0, tmx = 0, tmy = 0, t0 = performance.now(), running = true;
  const rnd = mulberry32(2024);
  const layers = [[420, 0.25, 0.6], [200, 0.55, 1.0], [70, 1.1, 1.8]].map(([n, par, sz]) => ({ par, pts: Array.from({ length: n }, () => ({ x: rnd(), y: rnd(), s: (0.4 + rnd() * sz), p: rnd() * 6, c: [[200, 220, 255], [255, 240, 220], [255, 200, 160], [170, 200, 255]][(rnd() * 4) | 0] })) }));
  let neb = null, planetTex = null;
  function buildArt() {
    neb = document.createElement('canvas'); neb.width = W; neb.height = H; const n = neb.getContext('2d');
    const blobs = [[0.18, 0.28, 0.5, '110,40,200'], [0.78, 0.22, 0.55, '30,100,230'], [0.5, 0.45, 0.4, '230,70,160'], [0.88, 0.62, 0.4, '20,170,190'], [0.1, 0.7, 0.45, '255,130,50']];
    blobs.forEach(([x, y, r, c]) => { const gr = n.createRadialGradient(x * W, y * H, 0, x * W, y * H, r * Math.max(W, H)); gr.addColorStop(0, `rgba(${c},0.30)`); gr.addColorStop(0.5, `rgba(${c},0.09)`); gr.addColorStop(1, `rgba(${c},0)`); n.fillStyle = gr; n.fillRect(0, 0, W, H); });
    // polvo (ruido)
    const img = n.getImageData(0, 0, W, H); const d = img.data;
    Noise.seed(77);
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
      const v = Noise.fbm2(x / W * 3.2, y / H * 3.2, 4, 2, 0.5) * 0.5 + 0.5, k = 0.45 + v * 1.0;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const i = ((y + dy) * W + (x + dx)) * 4; if (i < d.length) { d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; d[i + 3] = Math.min(255, d[i + 3] * (0.6 + v)); } }
    }
    n.putImageData(img, 0, 0);
    // textura del planeta
    planetTex = document.createElement('canvas'); planetTex.width = 640; planetTex.height = 320; const p = planetTex.getContext('2d'); const pi = p.createImageData(640, 320);
    for (let y = 0; y < 320; y++) for (let x = 0; x < 640; x++) {
      const nx = x / 640, ny = y / 320, h = Noise.fbm2(nx * 16, ny * 8, 6, 2, 0.5), band = Math.sin(ny * 30 + h * 4) * 0.5 + 0.5, i = (y * 640 + x) * 4;
      const land = h > 0.05; let r, gg, b;
      if (land) { r = 30 + 60 * (h + 0.3); gg = 50 + 70 * (h + 0.25); b = 40 + 40 * (h + 0.2); } else { r = 4 + 8 * band; gg = 16 + 26 * band; b = 50 + 60 * band + h * 50; } const cl = Math.max(0, Noise.fbm2(nx * 9 + 5, ny * 5, 4, 2, 0.5) - 0.1) * 380; r += cl; gg += cl; b += cl;
      pi.data[i] = r; pi.data[i + 1] = gg; pi.data[i + 2] = b; pi.data[i + 3] = 255;
    }
    p.putImageData(pi, 0, 0);
  }
  function resize() { W = cv.width = Math.floor(window.innerWidth * DPR); H = cv.height = Math.floor(window.innerHeight * DPR); buildArt(); }
  resize(); window.addEventListener('resize', () => { if (running) resize(); });
  window.addEventListener('mousemove', e => { tmx = (e.clientX / window.innerWidth - 0.5); tmy = (e.clientY / window.innerHeight - 0.5); });
  const shooters = []; let nextShoot = 2;
  const kS = st => (G.settings.style === st ? Math.max(0, Math.min(1, G.settings.retro || 0)) : 0);   // intensidad del decorado según la estética elegida
  function drawShip(x, y, s, ang) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
    // estela
    const tr = g.createLinearGradient(-300, 0, 0, 0); tr.addColorStop(0, 'rgba(90,200,255,0)'); tr.addColorStop(1, 'rgba(160,230,255,.9)'); g.fillStyle = tr; g.beginPath(); g.moveTo(0, -3); g.lineTo(-300, 0); g.lineTo(0, 3); g.fill();
    g.fillStyle = '#0a0f1c'; g.strokeStyle = 'rgba(160,220,255,.9)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(30, 0); g.lineTo(6, -7); g.lineTo(-10, -22); g.lineTo(-16, -22); g.lineTo(-12, -6); g.lineTo(-22, -5); g.lineTo(-22, 5); g.lineTo(-12, 6); g.lineTo(-16, 22); g.lineTo(-10, 22); g.lineTo(6, 7); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ffb25a'; g.beginPath(); g.arc(-22, 0, 3, 0, TAU); g.fill();
    const gl = g.createRadialGradient(-24, 0, 0, -24, 0, 26); gl.addColorStop(0, 'rgba(120,200,255,.9)'); gl.addColorStop(1, 'rgba(120,200,255,0)'); g.fillStyle = gl; g.fillRect(-60, -30, 60, 60);
    g.restore();
  }
  function frame(now) {
    if (!running) return; requestAnimationFrame(frame);
    const t = (now - t0) / 1000; mx += (tmx - mx) * 0.04; my += (tmy - my) * 0.04;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#02030a'; g.fillRect(0, 0, W, H);
    // nebulosa
    g.globalAlpha = 0.9 + Math.sin(t * 0.3) * 0.08; g.drawImage(neb, -mx * 30 * DPR - 20, -my * 20 * DPR - 20, W + 40, H + 40); g.globalAlpha = 1;
    // estrellas con paralaje
    layers.forEach(L => L.pts.forEach(s => {
      const x = ((s.x + t * 0.002 * L.par) % 1) * W - mx * 80 * L.par * DPR, y = s.y * H - my * 50 * L.par * DPR, tw = 0.6 + 0.4 * Math.sin(t * 2 + s.p);
      g.fillStyle = `rgba(${s.c[0]},${s.c[1]},${s.c[2]},${0.35 + 0.65 * tw})`; const r = s.s * DPR * (L.par > 1 ? 1.3 : 1); g.fillRect(x, y, r, r);
      if (L.par > 1 && s.s > 1.4) { g.fillStyle = `rgba(${s.c[0]},${s.c[1]},${s.c[2]},.18)`; g.fillRect(x - r * 4, y + r * 0.4, r * 9, 1); g.fillRect(x + r * 0.4, y - r * 4, 1, r * 9); }
    }));
    // estrellas fugaces
    nextShoot -= 1 / 60; if (nextShoot < 0) { shooters.push({ x: Math.random() * W, y: Math.random() * H * 0.5, vx: (Math.random() * 0.5 + 0.7) * W * 0.5, vy: H * 0.2, l: 0 }); nextShoot = 2 + Math.random() * 4; }
    for (let i = shooters.length - 1; i >= 0; i--) { const s = shooters[i]; s.l += 1 / 60; s.x += s.vx / 60; s.y += s.vy / 60; const a = Math.max(0, 1 - s.l / 0.9); const gr = g.createLinearGradient(s.x, s.y, s.x - s.vx * 0.12, s.y - s.vy * 0.12); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; g.lineWidth = 2 * DPR; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 0.12, s.y - s.vy * 0.12); g.stroke(); if (s.l > 0.9) shooters.splice(i, 1); }
    // luna con anillo
    const mxp = W * 0.82 - mx * 60 * DPR, myp = H * 0.2 - my * 40 * DPR, mr = Math.min(W, H) * 0.07;
    g.save(); g.translate(mxp, myp); g.rotate(-0.35);
    g.strokeStyle = 'rgba(255,220,180,.35)'; g.lineWidth = mr * 0.22; g.beginPath(); g.ellipse(0, 0, mr * 1.9, mr * 0.45, 0, Math.PI, TAU); g.stroke();
    const mg = g.createRadialGradient(-mr * 0.4, -mr * 0.4, mr * 0.1, 0, 0, mr); mg.addColorStop(0, '#ffe8c8'); mg.addColorStop(0.6, '#b8803a'); mg.addColorStop(1, '#2a1408'); g.fillStyle = mg; g.beginPath(); g.arc(0, 0, mr, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(0, 0, mr * 1.9, mr * 0.45, 0, 0, Math.PI); g.stroke(); g.restore();
    // planeta gigante (horizonte)
    const pr = Math.max(W, H) * 0.78, pcx = W * 0.5 - mx * 90 * DPR, pcy = H * 0.78 + pr - my * 40 * DPR + Math.sin(t * 0.2) * 4;
    g.save();
    const glow = g.createRadialGradient(pcx, pcy, pr * 0.97, pcx, pcy, pr * 1.09); glow.addColorStop(0, 'rgba(90,200,255,.9)'); glow.addColorStop(0.12, 'rgba(60,140,255,.38)'); glow.addColorStop(1, 'rgba(60,100,255,0)'); g.fillStyle = glow; g.beginPath(); g.arc(pcx, pcy, pr * 1.09, 0, TAU); g.fill();
    g.beginPath(); g.arc(pcx, pcy, pr, 0, TAU); g.clip();
    g.drawImage(planetTex, pcx - pr + ((t * 6) % 640) / 640 * pr * 2 * 0 - pr * 0.0, pcy - pr, pr * 2, pr * 2);
    g.globalCompositeOperation = 'multiply'; const sh = g.createLinearGradient(pcx - pr, pcy - pr, pcx + pr * 0.3, pcy - pr * 0.3); sh.addColorStop(0, 'rgba(255,255,255,1)'); sh.addColorStop(0.4, 'rgba(120,150,210,1)'); sh.addColorStop(1, 'rgba(6,10,26,1)'); g.fillStyle = sh; g.fillRect(pcx - pr, pcy - pr, pr * 2, pr * 2);
    g.globalCompositeOperation = 'lighter'; const rim = g.createRadialGradient(pcx, pcy, pr * 0.93, pcx, pcy, pr); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(120,220,255,.7)'); g.fillStyle = rim; g.fillRect(pcx - pr, pcy - pr, pr * 2, pr * 2);
    // estilo años 80: rejilla de neón en perspectiva sobre la superficie
    { const k = kS(2); if (k > 0.02) {
      const hy = pcy - pr, span = H - hy; g.lineWidth = 1.2 * DPR;
      for (let i = -26; i <= 26; i++) { const gr = g.createLinearGradient(0, hy, 0, H); gr.addColorStop(0, 'rgba(255,61,240,0)'); gr.addColorStop(1, `rgba(255,61,240,${0.6 * k})`); g.strokeStyle = gr; g.beginPath(); g.moveTo(pcx + i * W * 0.004, hy); g.lineTo(pcx + i * W * 0.085, H); g.stroke(); }
      const off = (t * 0.25) % 1;
      for (let j = 0; j < 11; j++) { const f = (j + off) / 11, y = hy + span * f * f; g.strokeStyle = `rgba(90,224,255,${(0.08 + 0.55 * f) * k})`; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      const hg = g.createLinearGradient(0, hy - 4 * DPR, 0, hy + 12 * DPR); hg.addColorStop(0, 'rgba(255,61,240,0)'); hg.addColorStop(0.45, `rgba(255,120,240,${0.8 * k})`); hg.addColorStop(1, 'rgba(90,224,255,0)'); g.fillStyle = hg; g.fillRect(0, hy - 4 * DPR, W, 16 * DPR);
    } }
    // estilo Era Espacial: franja de horizonte crema-naranja sobre la superficie del planeta
    { const k = kS(1); if (k > 0.02) {
      const hy = pcy - pr, hg = g.createLinearGradient(0, hy - 2 * DPR, 0, hy + 46 * DPR); hg.addColorStop(0, `rgba(255,236,190,${0.75 * k})`); hg.addColorStop(0.12, `rgba(255,150,60,${0.45 * k})`); hg.addColorStop(0.5, `rgba(224,65,47,${0.16 * k})`); hg.addColorStop(1, 'rgba(224,65,47,0)'); g.fillStyle = hg; g.fillRect(0, hy - 2 * DPR, W, 48 * DPR);
    } }
    // luces de ciudades en el lado oscuro
    for (let i = 0; i < 90; i++) { const a = 1.85 + (i * 0.37) % 1.2, rr = pr * (0.93 + ((i * 0.131) % 0.07)), x = pcx + Math.cos(a + 0.3) * rr * (0.4 + ((i * 0.53) % 1) * 0.6), y = pcy - Math.abs(Math.sin(a)) * rr * (0.92 + ((i * 0.071) % 0.08)); g.fillStyle = `rgba(255,${180 + (i % 5) * 15},90,${0.15 + 0.2 * Math.abs(Math.sin(t * 2 + i))})`; g.fillRect(x, y, 2 * DPR, 2 * DPR); }
    g.restore();
    // amanecer detrás del planeta
    g.globalCompositeOperation = 'lighter'; const sun = g.createRadialGradient(W * 0.16 - mx * 60 * DPR, H * 0.9, 0, W * 0.16 - mx * 60 * DPR, H * 0.9, W * 0.55); sun.addColorStop(0, 'rgba(255,230,190,.55)'); sun.addColorStop(0.15, 'rgba(255,170,90,.22)'); sun.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { const a = -0.45 - i * 0.12 + Math.sin(t * 0.3 + i) * 0.015; g.save(); g.translate(W * 0.16 - mx * 60 * DPR, H * 0.9); g.rotate(a); const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(255,220,170,.10)'); gr.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = gr; g.fillRect(0, -6 * DPR * (1 + i), W, 12 * DPR * (1 + i)); g.restore(); }
    g.globalCompositeOperation = 'source-over';
    // Era Espacial: órbitas atómicas con «sputniks» y destellos de estrella de cuatro puntas
    { const k = kS(1); if (k > 0.02) {
      const ox = W * 0.5 - mx * 30 * DPR, oy = H * 0.40 - my * 20 * DPR, rx = W * 0.47, ry = H * 0.15;
      [[-0.42, 0, '#f6e9c9'], [0.42, 2.1, '#ff9a4a'], [0, 4.2, '#3fd6c8']].forEach(([rot, ph, col]) => {
        g.save(); g.translate(ox, oy); g.rotate(rot); g.strokeStyle = col; g.globalAlpha = 0.38 * k; g.lineWidth = 1.6 * DPR; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke();
        const a = t * 0.18 + ph, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry; g.globalAlpha = k;
        g.fillStyle = col; g.beginPath(); g.arc(ex, ey, 5 * DPR, 0, TAU); g.fill();
        g.strokeStyle = col; g.lineWidth = 1.2 * DPR; for (let q = 0; q < 6; q++) { const aa = q * Math.PI / 3 + t * 0.3; g.beginPath(); g.moveTo(ex + Math.cos(aa) * 7 * DPR, ey + Math.sin(aa) * 7 * DPR); g.lineTo(ex + Math.cos(aa) * 13 * DPR, ey + Math.sin(aa) * 13 * DPR); g.stroke(); }
        g.restore();
      });
      layers[2].pts.forEach((s, i) => { if (i % 3) return; const x = ((s.x + t * 0.002 * layers[2].par) % 1) * W - mx * 80 * layers[2].par * DPR, y = s.y * H - my * 50 * DPR, r = (5 + 7 * Math.abs(Math.sin(t * 1.4 + s.p))) * DPR * s.s * 0.6; g.fillStyle = `rgba(255,236,190,${0.8 * k})`; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); });
    } }
    // nave
    const sp = ((t * 0.03) % 1.4) - 0.2; drawShip(W * sp - mx * 40 * DPR, H * (0.42 + Math.sin(t * 0.5) * 0.02) - my * 30 * DPR, DPR * 0.9, -0.08 + Math.sin(t * 0.5) * 0.02);
    // viñeta
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
  requestAnimationFrame(frame);
  UI.stopTitle = () => { running = false; };
  UI.resumeTitle = () => { if (!running) { running = true; resize(); requestAnimationFrame(frame); } };
  // letras del logo
  
};
UI.boot = function (p, msg) { $('bootbar').firstElementChild.style.width = Math.round(p * 100) + '%'; if (msg) $('bootmsg').textContent = msg; };

// ---------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------
UI.toast = function (msg, ms) {
  console.log('TOAST', msg); const box = $('toasts'); const t = el('div', 'toast', msg); box.appendChild(t); ms = ms || 3200;
  while (box.children.length > 4) box.removeChild(box.firstChild);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 700); }, ms);
};
UI.botSay = function (txt, ms) {
  const b = $('botbubble'); b.innerHTML = '<b>R0-BOT</b>' + txt; b.classList.remove('hidden'); clearTimeout(UI._botT); UI._botT = setTimeout(() => b.classList.add('hidden'), ms || 5000);
};
UI.subtitle = function (txt, ms) { const s = $('subtitle'); s.textContent = txt; clearTimeout(UI._subT); UI._subT = setTimeout(() => s.textContent = '', ms || 3000); };
UI.hint = function (txt) { const h = $('hint'); if (txt) { if (h.dataset.t !== txt) { h.innerHTML = txt; h.dataset.t = txt; } h.classList.remove('hidden'); } else { h.classList.add('hidden'); h.dataset.t = ''; } };
UI.talkHint = function (txt) { const h = $('talkhint'); if (txt) { if (h.dataset.t !== txt) { h.innerHTML = txt; h.dataset.t = txt; } h.classList.remove('hidden'); } else { h.classList.add('hidden'); h.dataset.t = ''; } };
UI.warnBig = function (txt) { const w = $('warnBig'); if (txt) { w.textContent = txt; w.classList.remove('hidden'); } else w.classList.add('hidden'); };
UI.setTop = function (name, sub, small) { $('tiName').textContent = name || ''; $('tiSub').textContent = sub || ''; $('tiSmall').textContent = small || ''; };
UI.damageFlash = function () { const d = $('damage'); d.style.opacity = 1; setTimeout(() => d.style.opacity = 0, 160); };
UI.fade = function (to, ms, text) {
  if (G.noFade) { ms = 1; } const f = $('fade'), ft = $('fadeText'); f.style.transition = `opacity ${ms || 600}ms`; f.style.opacity = to; if (text !== undefined) { ft.textContent = text; ft.style.opacity = to ? 1 : 0; } else if (!to) ft.style.opacity = 0;
  return new Promise(r => setTimeout(r, ms || 600));
};
UI.keysHelp = function () { $('keys').innerHTML = G.ui.keysVisible === false ? '<span class="kbd">F1</span> controles' : ''; };
UI.updateBars = function () {
  const P = G.player; $('hpBar').style.width = clamp(P.health, 0, 100) + '%'; $('hpBar').style.background = P.health < 30 ? 'linear-gradient(90deg,#ff3a3a,#ff9a3a)' : '';
  const hw = $('heatWrap'); if (P.weapon.drawn) { hw.classList.remove('hidden'); $('heatBar').style.width = Math.min(100, P.weapon.heat * 100) + '%'; } else hw.classList.add('hidden');
};

// ---- marcadores de planetas (espacio) ----
const _pv = new THREE.Vector3();
UI.updateMarkers = function () {
  const box = $('markers');
  if (G.loc !== 'space' || G.state !== 'play' || !G.fly.visible) { if (box.innerHTML) box.innerHTML = ''; return; }
  const cam = S.cam; let html = '';
  const list = UI.bodies().map(p => ({ p, d: p.pos.distanceTo(cam.position) })).sort((a, b) => a.d - b.d).slice(0, 7);
  for (const { p, d } of list) {
    _pv.copy(p.pos).project(cam); if (_pv.z > 1 || Math.abs(_pv.x) > 1.05 || Math.abs(_pv.y) > 1.05) continue;
    const x = (_pv.x * 0.5 + 0.5) * window.innerWidth, y = (-_pv.y * 0.5 + 0.5) * window.innerHeight;
    const ang = p.R / d; if (ang > 0.25) continue;
    html += `<div class="marker" style="left:${x}px;top:${y}px">${p.name.toUpperCase()}<small>${UI.fmtDist(d - p.R)}</small></div>`;
  }
  box.innerHTML = html;
};
UI.bodies = function () { let a = PLANETS; if (G.council && G.council.body) a = a.concat([G.council.body]); if (G.clanShip && G.clanShip.body) a = a.concat([G.clanShip.body]); return a; };
UI.fmtDist = function (m) { return m > 1000 ? (m / 1000).toFixed(m > 20000 ? 0 : 1) + ' km' : Math.round(m) + ' m'; };

// ---- HUD de vuelo ----
UI.updateFlightHud = function () {
  const h = $('flightHud'), F = G.fly, P = G.player;
  if (!(P.where === 'inside' && P.seated && F.state === 'flying')) { h.classList.add('hidden'); return; }
  h.classList.remove('hidden'); let alt = '';
  const sp = F.vel.length();
  let html = `<b>${Math.round(sp)}</b> m/s<br>`;
  if (G.loc === 'world') html += `ALTITUD ${Math.round(F.pos.y - G.world.groundY(F.pos.x, F.pos.z))} m<br>`;
  else { const n = S.nearestPlanet(F.pos); html += `MÁS CERCANO: ${n.p.name.toUpperCase()} · ${UI.fmtDist(n.d)}<br>`; const r = F.pos.length(); html += r > SPACE_LIMIT * 0.8 ? `<span class="warnL">BORDE DEL ESPACIO · ${UI.fmtDist(SPACE_LIMIT - r)}</span><br>` : `ORIGEN ${UI.fmtDist(r)}<br>`; }
  html += F.boost ? '<span style="color:#ffb25a">POST-COMBUSTIÓN</span>' : '';
  h.innerHTML = html;
};

// ---- pantalla de navegación de la cabina ----
UI.drawNav = function (g, w, h, t) {
  g.fillStyle = '#031019'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(60,200,255,.12)'; g.lineWidth = 1; for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const F = G.fly; g.fillStyle = '#5ae0ff'; g.font = 'bold 22px "Segoe UI",sans-serif'; g.fillText('NINPHADORAH · NAV', 20, 34);
  g.font = '18px monospace'; g.fillStyle = '#9fd8ff';
  const lines = [`VEL  ${Math.round(F.vel.length())} m/s`, `RUMBO ${((Math.round((-F.yaw * 180 / Math.PI) % 360) + 360) % 360)}°`, `POS  ${Math.round(F.pos.x)} ${Math.round(F.pos.y)} ${Math.round(F.pos.z)}`];
  if (G.loc === 'space') { const n = S.nearestPlanet(F.pos); lines.push(`CERCA ${n.p.name} ${UI.fmtDist(n.d)}`); lines.push(`LÍMITE ${UI.fmtDist(SPACE_LIMIT - F.pos.length())}`); }
  else if (G.world) { lines.push(`SECTOR ${G.world.def.name}`); lines.push(`ALT ${Math.round(F.pos.y - G.world.groundY(F.pos.x, F.pos.z))} m`); lines.push(`HORA ${UI.clockStr()}`); }
  lines.forEach((s, i) => g.fillText(s, 20, 76 + i * 26));
  lines.push(F.state === 'landed' ? 'ESTADO ATERRIZADA' : 'ESTADO ' + F.state.toUpperCase());
  g.fillText(lines[lines.length - 1], 20, 76 + (lines.length - 1) * 26);
  // radar circular
  const rx = w - 150, ry = h * 0.52, rr = 110; g.strokeStyle = 'rgba(90,224,255,.7)'; g.lineWidth = 2; for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(rx, ry, rr * i / 3, 0, TAU); g.stroke(); }
  g.beginPath(); g.moveTo(rx - rr, ry); g.lineTo(rx + rr, ry); g.moveTo(rx, ry - rr); g.lineTo(rx, ry + rr); g.stroke();
  g.fillStyle = 'rgba(90,224,255,.2)'; g.beginPath(); g.moveTo(rx, ry); g.arc(rx, ry, rr, t * 2, t * 2 + 0.8); g.fill();
  if (G.loc === 'space') UI.bodies().forEach(p => { const d = new THREE.Vector3().subVectors(p.pos, F.pos); const ca = Math.cos(-F.yaw), sa = Math.sin(-F.yaw); const lx = d.x * ca - d.z * sa, lz = d.x * sa + d.z * ca; const sc = rr / 160000, px = rx + lx * sc, pz = ry + lz * sc; if (Math.hypot(px - rx, pz - ry) < rr) { g.fillStyle = p.id === 'council' ? '#ff5a6a' : p.id === 'clan' ? '#ff8a2a' : '#ffd24a'; g.beginPath(); g.arc(px, pz, p.id === 'council' || p.id === 'clan' ? 6 : 4, 0, TAU); g.fill(); } });
  g.fillStyle = '#6affb0'; g.beginPath(); g.moveTo(rx, ry - 10); g.lineTo(rx + 7, ry + 8); g.lineTo(rx - 7, ry + 8); g.fill();
  // prompt activo
  if (UI.promptOpen && UI.promptPlanet) {
    g.fillStyle = 'rgba(2,20,34,.94)'; g.fillRect(20, h - 150, w - 40, 130); g.strokeStyle = Math.floor(t * 3) % 2 ? '#5ae0ff' : '#ffb25a'; g.lineWidth = 3; g.strokeRect(20, h - 150, w - 40, 130);
    g.fillStyle = '#fff'; g.font = 'bold 30px "Segoe UI",sans-serif'; g.fillText('¿QUIERES ENTRAR EN ' + UI.promptPlanet.name.toUpperCase() + '?', 40, h - 92); g.font = '20px "Segoe UI",sans-serif'; g.fillStyle = '#9fe8ff'; g.fillText('[ENTER] SÍ        [N] NO', 40, h - 48);
  }
  g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
};
UI.clockStr = function () { const w = G.world; if (!w) return '--:--'; const hr = w.time, hh = Math.floor(hr), mm = Math.floor((hr - hh) * 60); return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };

// ---------------------------------------------------------------------
// PROMPT DE PLANETA
// ---------------------------------------------------------------------
UI.showPrompt = function (p) {
  UI.promptOpen = true; UI.promptPlanet = p; $('prName').textContent = '¿QUIERES ENTRAR EN ' + p.name.toUpperCase() + '?'; $('prSub').textContent = p.tipo; $('prompt').classList.remove('hidden'); A.play('ok');
};
UI.hidePrompt = function () { UI.promptOpen = false; UI.promptPlanet = null; $('prompt').classList.add('hidden'); };

// ---------------------------------------------------------------------
// MAPA GALÁCTICO
// ---------------------------------------------------------------------
const MAP = { cx: 0, cz: 0, scale: 0.0011, sel: null, tab: 'P', hover: null, drag: null, selDim: null };
UI.openMap = function () {
  if (UI.mapOpen) return; UI.mapOpen = true; $('map').classList.remove('hidden'); document.exitPointerLock && document.exitPointerLock();
  MAP.cx = G.loc === 'space' ? G.fly.pos.x * 0.5 : (G.world && G.world.def.pos ? G.world.def.pos.x * 0.5 : 0); MAP.cz = G.loc === 'space' ? G.fly.pos.z * 0.5 : (G.world && G.world.def.pos ? G.world.def.pos.z * 0.5 : 0); MAP.scale = Math.min(window.innerWidth * 0.6, window.innerHeight * 0.95) / (SPACE_LIMIT * 2.2);
  MAP.sel = null; MAP.tab = 'P'; UI.mapSidePanel(); $('tabP').classList.add('on'); $('tabD').classList.remove('on');
  $('mapSub').textContent = G.loc === 'space' ? 'ESPACIO PROFUNDO' : (G.world ? 'POSICIÓN: ' + G.world.def.name.toUpperCase() : '');
  UI.mapResize(); UI.mapDraw();
};
UI.closeMap = function () { if (!UI.mapOpen) return; UI.mapOpen = false; $('map').classList.add('hidden'); G.requestLock && G.requestLock(); };
UI.mapResize = function () { const c = $('mapCanvas'); c.width = window.innerWidth; c.height = window.innerHeight; };
UI.mapDraw = function () {
  if (!UI.mapOpen) return; requestAnimationFrame(UI.mapDraw);
  const c = $('mapCanvas'), g = c.getContext('2d'), W = c.width, H = c.height, t = performance.now() / 1000;
  g.clearRect(0, 0, W, H);
  const sx = x => (x - MAP.cx) * MAP.scale + (W - Math.min(380, W * 0.4)) / 2 - 10, sz = z => (z - MAP.cz) * MAP.scale + H / 2;
  // cuadrícula
  g.strokeStyle = 'rgba(60,160,255,.09)'; g.lineWidth = 1; const gs = 50000 * MAP.scale; const ox = sx(0) % gs, oy = sz(0) % gs;
  for (let x = ox; x < W; x += gs) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = oy; y < H; y += gs) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.strokeStyle = 'rgba(90,224,255,.16)'; for (let i = 1; i <= 4; i++) { g.beginPath(); g.arc(sx(0), sz(0), i * 100000 * MAP.scale, 0, TAU); g.stroke(); }
  // límite del espacio conocido
  g.setLineDash([14, 10]); g.strokeStyle = 'rgba(255,90,100,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(sx(0), sz(0), SPACE_LIMIT * MAP.scale, 0, TAU); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(255,120,130,.8)'; g.font = '12px "Orbitron",sans-serif'; g.fillText('LÍMITE DEL ESPACIO CONOCIDO  →  ???', sx(0) - 120, sz(0) - SPACE_LIMIT * MAP.scale - 8);
  // sol
  g.fillStyle = 'rgba(255,200,120,.9)'; const sa = Math.atan2(SUN_DIR.z, SUN_DIR.x); const sxp = sx(0) + Math.cos(sa) * (SPACE_LIMIT * MAP.scale + 26), szp = sz(0) + Math.sin(sa) * (SPACE_LIMIT * MAP.scale + 26); g.beginPath(); g.arc(sxp, szp, 8, 0, TAU); g.fill(); g.fillText('SOL', sxp + 12, szp + 4);
  // planetas
  MAP.hover = null; const mp = MAP.mouse || { x: -999, y: -999 };
  UI.bodies().forEach(p => {
    const x = sx(p.pos.x), y = sz(p.pos.z), r = Math.max(p.id === 'council' || p.id === 'clan' ? 9 : 6, p.R * MAP.scale);
    if (x < -50 || x > W + 50 || y < -50 || y > H + 50) return;
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r); gr.addColorStop(0, p.view.c); gr.addColorStop(0.5, p.view.b); gr.addColorStop(1, p.view.a);
    g.fillStyle = gr; g.shadowColor = p.view.atmos; g.shadowBlur = 16; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.shadowBlur = 0;
    const dy = (p.pos.y - (G.fly.pos.y || 0)); g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - clamp(dy * MAP.scale, -60, 60)); g.stroke();
    const hov = Math.hypot(mp.x - x, mp.y - y) < r + 10; if (hov) MAP.hover = p;
    if (MAP.sel === p) { g.strokeStyle = '#ffb25a'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.arc(x, y, r + 8 + Math.sin(t * 4) * 2, 0, TAU); g.stroke(); g.setLineDash([]); }
    g.fillStyle = hov || MAP.sel === p ? '#fff' : 'rgba(200,230,255,.8)'; g.font = (MAP.scale > 0.0007 ? '13px' : '11px') + ' "Orbitron",sans-serif'; g.textAlign = 'center'; g.fillText(p.name.toUpperCase(), x, y + r + 16); g.textAlign = 'left';
    if (p.n && G.visited[p.id]) { g.fillStyle = '#6affb0'; g.fillText('✓', x + r + 4, y - r); }
    if (G.war && p.n) { const st = G.war.statusOf(p.id), cc = st === 'clan' ? '#ff7a3a' : st === 'war' ? '#ffd24a' : '#5aa8ff'; g.strokeStyle = cc; g.lineWidth = st === 'war' ? 3 : 2; g.setLineDash(st === 'war' ? [4, 3] : []); g.beginPath(); g.arc(x, y, r + 4 + (st === 'war' ? Math.sin(t * 5) * 1.5 : 0), 0, TAU); g.stroke(); g.setLineDash([]); g.lineWidth = 1; if (st === 'war') { g.fillStyle = cc; g.font = '14px sans-serif'; g.fillText('\u2694', x - r - 18, y - r); } }
  });
  // nave
  const fx = sx(G.fly.pos.x), fz = sz(G.fly.pos.z); g.save(); g.translate(fx, fz); g.rotate(-G.fly.yaw); g.fillStyle = '#6affb0'; g.shadowColor = '#6affb0'; g.shadowBlur = 12; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.restore(); g.shadowBlur = 0;
  g.fillStyle = '#6affb0'; g.font = '11px "Orbitron",sans-serif'; g.fillText('NINPHADORAH', fx + 14, fz + 4);
  if (MAP.tab === 'D') { g.fillStyle = 'rgba(120,70,255,.08)'; g.fillRect(0, 0, W, H); }
};
UI.mapSidePanel = function () {
  const s = $('mapSide'), inWorld = G.loc === 'world';
  if (MAP.tab === 'D') {
    const np = ENTITIES.filter(e => G.perm[e.id]).length, all = np === 4;
    let h = `<h2>Dimensiones</h2><p style="color:var(--dim);margin-bottom:12px">Para cruzar necesitas el permiso de las <b>cuatro entidades cósmicas supremas</b>, en el Liminal Space. Permisos: <b style="color:${all ? '#6affb0' : '#ffb25a'}">${np}/4</b></p>`;
    DIMENSIONS.forEach(d => { h += `<div class="panel" style="padding:12px 14px;margin-bottom:10px;border-color:${d.color}55"><div style="font-family:var(--f1);color:${d.color};letter-spacing:.2em;font-size:14px">${d.name}</div><div style="font-size:15px;color:#b8d0e8;margin:4px 0 8px">${d.desc}</div><button class="big dimgo" data-d="${d.id}" ${all ? '' : 'disabled'} style="padding:9px;font-size:12px">${all ? 'CRUZAR' : 'BLOQUEADA'}</button></div>`; });
    if (G.world && G.world.kind === 'dimension') h += `<button class="big" id="btnToLiminal" style="margin-top:6px">VOLVER AL LIMINAL SPACE</button>`;
    s.innerHTML = h; s.querySelectorAll('.dimgo').forEach(b => b.onclick = () => { UI.closeMap(); G.travelToDimension(b.dataset.d); });
    const bl = $('btnToLiminal'); if (bl) bl.onclick = () => { UI.closeMap(); G.returnToLiminal(); };
    return;
  }
  const p = MAP.sel;
  if (!p) { s.innerHTML = '<h2>Selecciona un destino</h2><p style="color:var(--dim)">Haz clic sobre un planeta del mapa para ver su ficha y activar el hiper viaje.</p>' + (inWorld ? '<div class="actions"><button class="big" id="btnTakeoff">DESPEGAR AL ESPACIO</button></div>' : ''); const bt = $('btnTakeoff'); if (bt) bt.onclick = () => { UI.closeMap(); G.leaveWorldToSpace(); }; return; }
  const d = p.pos.distanceTo(G.fly.pos);
  s.innerHTML = `<h3>${p.name.toUpperCase()}</h3><div class="tipo">${p.custom ? 'CREADO POR EPHTOR' : p.n ? '#' + String(p.n).padStart(2, '0') : 'SEDE'} · ${p.tipo}</div>
   <dl><dt>DISTANCIA</dt><dd>${UI.fmtDist(d)} · radio ${UI.fmtDist(p.R)}</dd><dt>FAUNA</dt><dd>${p.fauna}</dd><dt>HABITANTES</dt><dd>${p.hab}</dd><dt>ARQUITECTURA</dt><dd>${p.arq}</dd><dt>FLORA</dt><dd>${p.flora}</dd><dt>CARACTERÍSTICA ESPECIAL</dt><dd>${p.esp}</dd>${G.cosmic && G.cosmic.on ? G.cosmic.mapLine(p) : ''}</dl>
   <div class="actions"><button class="big" id="btnHyper">⟡ HIPER VIAJE</button>${inWorld ? '<button class="big" id="btnTakeoff" style="background:linear-gradient(90deg,#444,#666)">Solo despegar al espacio</button>' : ''}</div>`;
  $('btnHyper').onclick = () => { UI.closeMap(); G.hyperTravel(p); };
  const bt = $('btnTakeoff'); if (bt) bt.onclick = () => { UI.closeMap(); G.leaveWorldToSpace(); };
};
UI.initMap = function () {
  const c = $('mapCanvas');
  c.addEventListener('mousedown', e => { MAP.drag = { x: e.clientX, y: e.clientY, cx: MAP.cx, cz: MAP.cz, moved: false }; c.style.cursor = 'grabbing'; });
  window.addEventListener('mouseup', () => { if (MAP.drag && !MAP.drag.moved && MAP.hover && MAP.tab === 'P') { MAP.sel = MAP.hover; UI.mapSidePanel(); A.play('click'); } MAP.drag = null; c.style.cursor = 'grab'; });
  window.addEventListener('mousemove', e => { MAP.mouse = { x: e.clientX, y: e.clientY }; if (MAP.drag) { const dx = e.clientX - MAP.drag.x, dy = e.clientY - MAP.drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) MAP.drag.moved = true; MAP.cx = MAP.drag.cx - dx / MAP.scale; MAP.cz = MAP.drag.cz - dy / MAP.scale; } });
  c.addEventListener('wheel', e => { e.preventDefault(); MAP.scale = clamp(MAP.scale * (e.deltaY < 0 ? 1.15 : 0.87), 0.00018, 0.01); }, { passive: false });
  $('tabP').onclick = () => { MAP.tab = 'P'; $('tabP').classList.add('on'); $('tabD').classList.remove('on'); UI.mapSidePanel(); };
  $('tabD').onclick = () => { MAP.tab = 'D'; $('tabD').classList.add('on'); $('tabP').classList.remove('on'); UI.mapSidePanel(); };
  window.addEventListener('resize', () => { if (UI.mapOpen) UI.mapResize(); });
};

// ---------------------------------------------------------------------
// PAUSA / OPCIONES / AYUDA
// ---------------------------------------------------------------------
UI.initMenus = function () {
  const S0 = G.settings;
  $('sVol').value = S0.vol; $('sMus').value = S0.mus; $('sSens').value = S0.sens; $('sView').value = S0.view; $('sVoice').checked = S0.voice; $('sBloom').checked = S0.bloom; $('sKey').value = S0.key || ''; $('sRetro').value = S0.retro; $('sDyn').checked = S0.dyn !== false; $('sQual').value = S0.q; $('sStyle').value = S0.style; $('sFps').checked = !!S0.fps;
  const apply = () => { S0.vol = +$('sVol').value; S0.mus = +$('sMus').value; S0.sens = +$('sSens').value; S0.view = +$('sView').value; S0.voice = $('sVoice').checked; S0.bloom = $('sBloom').checked; S0.key = $('sKey').value.trim(); S0.retro = +$('sRetro').value; S0.dyn = $('sDyn').checked; S0.fps = $('sFps').checked;
    A.vol.master = S0.vol; A.vol.music = S0.mus; A.voice = S0.voice; A.setVolumes(); G.post.bloom.enabled = S0.bloom && (!G.post.q || G.post.q.bloom); UI.applyStyle(); UI.fpsShow(S0.fps); G.post.dynRes.on = S0.dyn && !/trailer|norender|dbg/.test(location.hash); if (G.world) G.world.viewR = S0.view; saveSettings(); };
  ['sVol', 'sMus', 'sSens', 'sView', 'sVoice', 'sBloom', 'sKey', 'sRetro', 'sDyn', 'sFps'].forEach(id => $(id).addEventListener('input', apply)); apply();
  $('sStyle').addEventListener('change', () => { UI.setStyle(+$('sStyle').value, true); $('sStyle').blur(); });
  const setQ = (q, fromUser) => { S0.q = q; $('sQual').value = q; if (/trailer|norender|dbg/.test(location.hash)) return; const Q = G.post.setQuality(q, S0.bloom);
    if (fromUser) { S0.view = Q.view; $('sView').value = Q.view; if (G.world) G.world.viewR = Q.view; S0.dyn = true; $('sDyn').checked = true; G.post.dynRes.on = true; }
    saveSettings(); UI.toast && fromUser && UI.toast('Calidad gráfica: ' + Q.name); };
  $('sQual').addEventListener('change', () => { setQ(+$('sQual').value, true); $('sQual').blur(); }); setQ(S0.q == null ? 3 : S0.q, false);
  $('btnResume').onclick = () => UI.resume();
  $('btnHelp2').onclick = () => { $('help').classList.remove('hidden'); };
  $('btnHelp').onclick = () => { $('help').classList.remove('hidden'); };
  $('btnHelpClose').onclick = () => { $('help').classList.add('hidden'); };
  $('btnOpt').onclick = () => { $('pause').classList.remove('hidden'); UI.fromTitle = true; };
  $('btnQuit').onclick = () => location.reload();
};
UI.pause = function () { if (G.state !== 'play') return; G.state = 'paused'; $('pause').classList.remove('hidden'); document.exitPointerLock && document.exitPointerLock(); A.stopSpeak(); };
UI.resume = function () { try { document.activeElement && document.activeElement.blur && document.activeElement.blur(); } catch (e) { } $('pause').classList.add('hidden'); $('help').classList.add('hidden'); if (UI.fromTitle) { UI.fromTitle = false; return; } if (G.state === 'paused') { G.state = 'play'; G.requestLock(); } };

// ---------------------------------------------------------------------
// OBJETOS DE LA NAVE: arcade, dormir, diario
// ---------------------------------------------------------------------
UI.arcade = function () {
  const box = $('arcadeBox'), cv = $('arcadeCv'), g = cv.getContext('2d'); box.classList.remove('hidden'); document.exitPointerLock && document.exitPointerLock(); UI.arcadeOn = true;
  const st = { x: 160, bullets: [], aliens: [], dir: 1, score: 0, t: 0, over: false, keys: {}, cd: 0, level: 1 };
  function spawn() { st.aliens = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) st.aliens.push({ x: 30 + c * 32, y: 24 + r * 22, a: 1, r }); st.dir = 1; }
  spawn();
  const kd = e => { st.keys[e.code] = true; if (e.code === 'Escape') close(); e.preventDefault(); }, ku = e => { st.keys[e.code] = false; };
  window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
  let raf; function close() { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); box.classList.add('hidden'); UI.arcadeOn = false; G.requestLock(); UI.toast(`Puntaje final: ${st.score}`); }
  function loop() {
    raf = requestAnimationFrame(loop); st.t += 1 / 60;
    if (!st.over) {
      if (st.keys.ArrowLeft || st.keys.KeyA) st.x -= 3; if (st.keys.ArrowRight || st.keys.KeyD) st.x += 3; st.x = clamp(st.x, 12, 308);
      st.cd -= 1; if ((st.keys.Space) && st.cd <= 0) { st.bullets.push({ x: st.x, y: 214 }); st.cd = 14; A.tone(900, 0.08, 'square', 0.05); }
      st.bullets.forEach(b => b.y -= 5); st.bullets = st.bullets.filter(b => b.y > 0);
      let edge = false; const sp = 0.4 + (32 - st.aliens.length) * 0.03 + st.level * 0.1; st.aliens.forEach(a => { a.x += st.dir * sp; if (a.x > 300 || a.x < 12) edge = true; }); if (edge) { st.dir *= -1; st.aliens.forEach(a => a.y += 8); }
      st.bullets.forEach(b => st.aliens.forEach(a => { if (a.a && Math.abs(a.x - b.x) < 9 && Math.abs(a.y - b.y) < 8) { a.a = 0; b.y = -5; st.score += 10 * (4 - a.r); A.tone(200, 0.1, 'sawtooth', 0.06); } })); st.aliens = st.aliens.filter(a => a.a);
      if (!st.aliens.length) { st.level++; spawn(); }
      if (st.aliens.some(a => a.y > 200)) st.over = true;
    }
    g.fillStyle = '#05010f'; g.fillRect(0, 0, 320, 240); const r = mulberry32(5); for (let i = 0; i < 60; i++) { g.fillStyle = '#fff'; g.fillRect(r() * 320, (r() * 240 + st.t * 20) % 240, 1, 1); }
    st.aliens.forEach(a => { g.fillStyle = ['#ff4a8a', '#ffd24a', '#4affd0', '#4aa8ff'][a.r]; g.fillRect(a.x - 8, a.y - 5, 16, 9); g.fillRect(a.x - 6, a.y + 4, 3, 3); g.fillRect(a.x + 3, a.y + 4, 3, 3); g.fillStyle = '#000'; g.fillRect(a.x - 4, a.y - 2, 3, 3); g.fillRect(a.x + 1, a.y - 2, 3, 3); });
    g.fillStyle = '#6affb0'; g.fillRect(st.x - 10, 220, 20, 8); g.fillRect(st.x - 2, 214, 4, 6); st.bullets.forEach(b => { g.fillStyle = '#fff'; g.fillRect(b.x - 1, b.y, 2, 8); });
    g.fillStyle = '#ff9ae8'; g.font = '12px monospace'; g.fillText('PUNTOS ' + st.score + '   NIVEL ' + st.level, 8, 14); if (st.over) { g.fillStyle = '#ff4a4a'; g.font = 'bold 28px monospace'; g.fillText('GAME OVER', 88, 120); g.font = '12px monospace'; g.fillText('ESC para salir', 110, 142); }
  }
  loop();
};
UI.sleep = async function () {
  const P = G.player; await UI.fade(1, 800, 'DURMIENDO…'); P.health = 100;
  const w = G.world; if (w && !(w.cfg.fixedTime != null)) { w.time = (w.time + 8) % 24; }
  const dreams = ['Sueñas con un ojo gigante rodeado de tres anillos.', 'Sueñas que caminas sobre un mar de espejos.', 'Sueñas con una sinfonía que dura cuarenta años.', 'Sueñas con una puerta blanca sin pared.', 'Sueñas con tu casa. Ya no recuerdas dónde estaba.'];
  A.play('dream'); await new Promise(r => setTimeout(r, 1400)); await UI.fade(0, 900, ''); UI.toast(pick(Math.random, dreams) + ' Te sientes descansado.', 5000);
};
UI.diary = function () {
  const v = Object.keys(G.visited).length, np = ENTITIES.filter(e => G.perm[e.id]).length;
  UI.toast(`DIARIO · Mundos visitados: ${v}/23 · Permisos de las entidades: ${np}/4`, 5200);
  setTimeout(() => UI.toast(v === 0 ? '"Aún no he pisado ningún mundo. Esto promete."' : v < 8 ? '"Cada planeta me enseña algo nuevo. R0-BOT dice que exagero."' : '"He visto tantos mundos… ¿qué habrá en el borde del mapa?"', 5200), 600);
};







