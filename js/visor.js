/* ============================================================
   NINPHADORAH — visor.js
   · Casco de astronauta: cristal curvo, bisel, vaho al respirar, secuencia
     de arranque, HUD holográfico con inercia (los textos «flotan» en el
     visor y se retrasan al girar la cabeza) e información de traje.
   · Cascos de hipersoldado: visor distinto por bando (Consejo = cristal
     limpio y retícula circular · Clan = bisel agrietado, brasas y mira
     cuadrada) con más datos que el casco normal: estado del traje por
     zonas, flechas de amenaza, bajas, comunicaciones y modo de visor.
   ============================================================ */
'use strict';
G.visor = (function () {
  const Vz = { lag: { x: 0, y: 0 }, last: null, on: false, t: 0 };
  const $ = id => document.getElementById(id), Pl = () => G.player;
  const clampv = (x, a, b) => Math.max(a, Math.min(b, x));
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

  function buildHelmet() {
    const h = $('helmet'); if (!h || h.dataset.v) return; h.dataset.v = 1;
    h.innerHTML = '<div class="hv-glass"></div><div class="hv-fog"></div><div class="hv-drops"></div><div class="hv-rim"></div>' +
      '<div class="hv-brow"><i></i><i></i><i></i><b>NIN-EVA MK·II</b></div><div class="hv-chin">' + '<span></span>'.repeat(9) + '</div>' +
      '<div class="hv-side l"><u></u><u></u><u></u></div><div class="hv-side r"><u></u><u></u><u></u></div>' +
      '<div class="hv-boot"><b></b><span>SISTEMAS DEL CASCO<br>VISOR · ONLINE<br>O₂ · SELLADO CORRECTO</span></div>';
    const hud = $('hud'); const i = document.createElement('div'); i.id = 'visorInfo'; hud.appendChild(i); const c = document.createElement('div'); c.id = 'visorCompass'; hud.appendChild(c);
    // los mensajes y subtítulos se «teclean» en el visor
    const sub = $('subtitle'); if (sub) new MutationObserver(() => { if (!sub.textContent) return; sub.classList.remove('hvType'); void sub.offsetWidth; sub.classList.add('hvType'); }).observe(sub, { childList: true, characterData: true, subtree: true });
  }
  function envTemp(w) { const id = w.def.id, base = (hash(id) % 100) - 55, day = Math.sin(((w.time || 12) - 6) / 24 * Math.PI * 2); return Math.round(base + day * 14); }
  function astro(dt) {
    const p = Pl(), w = G.world, vis = $('helmet') && !$('helmet').classList.contains('hidden'), hsOn = !!(G.hs && G.hs.on && G.hs.on()) && !!document.getElementById('hsHud') && !$('hsHud').classList.contains('hidden');
    const on = !!(p.suit && p.where === 'outside' && G.state === 'play' && w);
    document.body.classList.toggle('visorOn', on); document.body.classList.toggle('hsOn', hsOn);
    const h = $('helmet'); if (on && !Vz.on && h) { h.classList.remove('booting'); void h.offsetWidth; h.classList.add('booting'); if (G.audio) G.audio.play('ok'); } Vz.on = on; if (!on) { Vz.last = null; return; }
    // inercia del HUD: al girar la cabeza los textos se retrasan un poco, como proyectados en el cristal
    if (Vz.last) { let dy = p.yaw - Vz.last.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const dp = p.pitch - Vz.last.p; Vz.lag.x = Vz.lag.x * 0.78 + clampv(-dy * 260, -60, 60) * 0.22 * 2.2; Vz.lag.y = Vz.lag.y * 0.78 + clampv(dp * 260, -40, 40) * 0.22 * 2.2; }
    Vz.last = { y: p.yaw, p: p.pitch }; document.body.style.setProperty('--hx', Vz.lag.x.toFixed(1) + 'px'); document.body.style.setProperty('--hy', Vz.lag.y.toFixed(1) + 'px');
    // vaho: respiración lenta + esfuerzo
    const wp = p.worldPos, sp = Vz.lp ? Math.hypot(wp.x - Vz.lp.x, wp.z - Vz.lp.z) / Math.max(dt, 0.001) : 0; Vz.lp = { x: wp.x, z: wp.z }; Vz.sp = (Vz.sp || 0) * 0.85 + sp * 0.15;
    const breath = 0.5 + 0.5 * Math.sin(Vz.t * (2.2 + Vz.sp * 0.12)), fog = 0.02 + 0.08 * breath + clampv(Vz.sp * 0.012, 0, 0.18);
    if (h) h.style.setProperty('--fog', fog.toFixed(3));
    if (hsOn) return;
    // datos del traje
    const hp = clampv(p.health, 0, 100), bpm = Math.round(66 + (100 - hp) * 0.7 + Vz.sp * 4), tmp = envTemp(w), o2 = 100 - Math.floor((Vz.t / 60) % 3) * 0 - (Vz.sp > 6 ? 1 : 0);
    const warn = tmp < -40 || tmp > 55 ? ' style="color:#ffb040"' : '';
    $('visorInfo').innerHTML = `<div><small>O₂</small><b>${o2} %</b></div><div><small>TEMP. EXT.</small><b${warn}>${tmp} °C</b></div><div><small>GRAVEDAD</small><b>${(w.grav || 1).toFixed(2)} G</b></div><div><small>PULSO</small><b ${hp < 40 ? 'style="color:#ff5a4a"' : ''}>${bpm} lpm</b></div><div><small>TRAJE</small><b>${hp < 40 ? 'DAÑADO' : 'SELLADO'}</b></div><div><small>HORA</small><b>${G.ui.clockStr()}</b></div><div><small>COORD.</small><b>${wp.x.toFixed(0)}, ${wp.z.toFixed(0)}</b></div>`;
    const hd = ((-p.yaw * 180 / Math.PI) % 360 + 360) % 360; let ch = ''; const b5 = Math.round(hd / 5) * 5;
    for (let a = -60; a <= 60; a += 5) { const ang = ((b5 + a) % 360 + 360) % 360, x = 190 + (b5 + a - hd) / 120 * 380; const N = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' }[ang]; ch += N ? `<span class="m" style="left:${x}px">${N}</span>` : ang % 15 === 0 ? `<span style="left:${x}px">${ang}</span>` : `<span style="left:${x}px">·</span>`; }
    $('visorCompass').innerHTML = ch;
  }

  // ---------- extras de los cascos de hipersoldado ----------
  const COMMS = {
    council: ['CANAL TÁCTICO 7 · ENLACE CON EL CONSEJO', 'IFF ACTIVO · ALIADOS IDENTIFICADOS', 'ESCÁNER DE AMENAZAS · SIN INTERFERENCIAS', 'CENTINELA-X · TODOS LOS SISTEMAS EN VERDE'],
    clan: ['TAMBORES DE GUERRA · EL CLAN ESCUCHA', 'LA CENIZA RECUERDA · QUE ARDA TODO', 'FORJA DE LA FORTALEZA · ARMADURA AL ROJO', 'SANGRE POR SANGRE · SIN PIEDAD']
  };
  function hsExtras(dt) {
    const hud = $('hsHud'); if (!hud) return; let X = $('hsX');
    if (!X) { X = document.createElement('div'); X.id = 'hsX'; X.innerHTML = '<div class="vfx"></div><div class="kills"></div><div class="suit"></div><div class="front"></div><div class="thr"></div><div class="lock"></div><div class="comms"></div><div class="vtag"></div>'; hud.appendChild(X); X.dataset.team = ''; }
    const W = G.war, hs = W && W.S && W.S.hs, show = !hud.classList.contains('hidden') && !!hs; X.style.display = show ? '' : 'none'; if (!show) return;
    const HS = G.hs, T = HS.TEAM[hs.team], r = HS.rt, p = Pl(); if (!r) return;
    if (X.dataset.team !== hs.team) { X.dataset.team = hs.team; X.querySelector('.vfx').innerHTML = hs.team === 'clan' ? Array.from({ length: 16 }, (_, i) => `<s class="ember" style="left:${(i * 6.4 + (i * 37 % 9)) % 100}%;animation-delay:${(i * 0.7) % 6}s;animation-duration:${4 + (i % 5)}s"></s>`).join('') : ''; }
    X.className = 'vis' + hs.vis;
    const hp = clampv(p.health, 0, 100), shP = Math.round(r.shield / T.shield * 100), enP = Math.round(r.energy / T.energy * 100), bpm = Math.round(62 + (100 - hp) * 0.8 + (r.od > 0 ? 38 : 0) + (r.sinceHit < 3 ? 22 : 0));
    const zone = (hp2) => hp < hp2 ? ' low' : '';
    X.querySelector('.suit').innerHTML = `<h5>${hs.team === 'clan' ? 'PIEL DE CENIZA' : 'ESTADO DEL TRAJE'}</h5><div class="fig"><i class="h${zone(25)}"></i><i class="t${zone(50)}"></i><i class="a1${zone(35)}"></i><i class="a2${zone(35)}"></i><i class="l1${zone(40)}"></i><i class="l2${zone(40)}"></i></div><div class="rows"><div>ESCUDO <b>${hs.opt.shield ? shP + ' %' : 'OFF'}</b></div><div>INTEGRIDAD <b>${Math.round(hp)} %</b></div><div>ENERGÍA <b>${enP} %</b></div><div>PULSO <b>${bpm}</b></div><div>NÚCLEO <b>${r.od > 0 ? 'SOBRECARGA' : 'ESTABLE'}</b></div></div><div style="clear:both"></div>`;
    X.querySelector('.kills').innerHTML = hs.team === 'clan' ? `<small>CRÁNEOS RECLAMADOS</small><b>☠ ${hs.kills}</b>` : `<small>BAJAS CONFIRMADAS</small><b>✦ ${hs.kills}</b>`;
    const wh = $('warHud'), fr = X.querySelector('.front'); const wt = wh && wh.style.display !== 'none' && wh.querySelector('.ttl'); fr.style.display = wt ? 'block' : 'none'; if (wt) fr.textContent = wt.textContent;
    Vz.ct = (Vz.ct || 0) + dt; const L = COMMS[hs.team], i0 = Math.floor(Vz.ct / 5) % L.length; X.querySelector('.comms').innerHTML = [0, 1, 2].map(k => `<div>${k ? '' : '▸ '}${L[(i0 + k) % L.length]}</div>`).join('');
    X.querySelector('.vtag').innerHTML = `VISOR ${['NORMAL', 'TÉRMICO', 'NOCTURNO', 'TÁCTICO'][hs.vis]}<small>R · CAMBIAR</small>`;
    // flechas de amenaza hacia los enemigos cercanos (más datos que el casco normal)
    const near = (HS.near || []).slice().sort((a, b) => Math.hypot(a.pos.x - p.worldPos.x, a.pos.z - p.worldPos.z) - Math.hypot(b.pos.x - p.worldPos.x, b.pos.z - p.worldPos.z)).slice(0, 6), fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw), Wd = innerWidth, Ht = innerHeight; let ar = '';
    near.forEach(f => { const dx = f.pos.x - p.worldPos.x, dz = f.pos.z - p.worldPos.z, rel = Math.atan2(rx * dx + rz * dz, fx * dx + fz * dz), d = Math.hypot(dx, dz), x = Wd / 2 + Math.sin(rel) * Wd * 0.40, y = Ht / 2 - Math.cos(rel) * Ht * 0.38; ar += `<s style="left:${(x - 11).toFixed(0)}px;top:${(y - 11).toFixed(0)}px;transform:rotate(${rel.toFixed(2)}rad);opacity:${clampv(1.1 - d / 70, 0.35, 1).toFixed(2)}"></s>`; });
    X.querySelector('.thr').innerHTML = ar;
    X.querySelector('.lock').style.opacity = near.length ? 0.9 : 0.35;
  }
  setInterval(() => { try { if (G.state !== 'play' && G.state !== 'paused') return; Vz.t += 0.066; buildHelmet(); astro(0.066); hsExtras(0.066); } catch (e) { if (!Vz._e) { Vz._e = 1; console.error('VISOR', e); } } }, 66);
  return Vz;
})();
