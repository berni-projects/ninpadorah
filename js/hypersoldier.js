/* ============================================================
   NINPHADORAH — hypersoldier.js   (G.hs)
   HIPERSOLDADO. Si el Consejo te condena a muerte, o el Clan te
   quema en el asado, el bando CONTRARIO al que te mató te saca de la
   tumba y te reconstruye en una armadura de guerra (distinta en cada
   bando). Todos en el bando que te mató te temen.
     Consejo  → EXOARMADURA CENTINELA-X  (escudo, riel, drones, impacto orbital)
     Clan     → ARMADURA PIEL DE CENIZA  (púas, fuego, magma, rugido de guerra)
   Teclas: U panel del traje · Z cambiar arma · X modo de guerra ·
           I habilidad (impacto / rugido) · V golpe de fuerza · R visor ·
           ESPACIO en el aire = propulsor.
   Estado persistente en G.war.S.hs (se guarda con la partida).
   ============================================================ */
'use strict';
G.hs = (function () {
  const HS = { rt: null, busy: false }, W = G.war, Pl = G.player, CI = G.councilInt, V = THREE.Vector3;
  const $ = id => document.getElementById(id);
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const esc = s => String(s).replace(/</g, '&lt;');
  const sleep = ms => new Promise(r => setTimeout(r, G.noFade ? 1 : ms));
  const S = () => W.S.hs;
  HS.on = () => !!W.S.hs;

  // ---------- los dos trajes ----------
  const TEAM = {
    council: {
      key: 'council', suit: 'EXOARMADURA CENTINELA-X', short: 'CENTINELA', col: '#5ad2ff', col2: '#ffe08a', maker: 'Cuerpo de Exhumación del Consejo',
      taken: 0.4, speed: 1.45, jump: 2.0, dmg: 3.2, shield: 120, shRegen: 12, energy: 100, enRegen: 15, hpRegen: 1.8, lava: 0.15,
      pal: { body: 0xe6ecf8, dark: 0x25364f, acc: 0xffd24a, glove: 0xdfe8f6 }, glow: [0.25, 0.95, 1.0],
      mode: { n: 'MODO CENTINELA', d: 'Sobrecarga de 12 s: ×1,5 de daño, ×1,6 de cadencia, la mitad de daño recibido y el escudo se recarga al instante.', cd: 35, en: 35 },
      skill: { n: 'IMPACTO ORBITAL', d: 'Los propulsores te lanzan al cielo; al caer revientas el suelo (130 de daño y aturdimiento en 10 m).', cd: 14, en: 30 },
      weapons: [
        { id: 'pulse', n: 'Pistola de pulso Gauss-II', d: 'Sin sobrecalentamiento, el triple de daño y el doble de cadencia.', rof: 2.2, cd: 0, en: 0 },
        { id: 'rail', n: 'Fusil de riel Aegis', d: 'Proyectil hipersónico: atraviesa a todos los enemigos en línea (140 de daño).', rof: 1, cd: 0.6, en: 7 },
        { id: 'stun', n: 'Pulso aturdidor', d: 'Onda de choque de 11 m: 60 de daño y 4 s de aturdimiento.', rof: 1, cd: 6, en: 24 },
        { id: 'drones', n: 'Salva de microdrones', d: 'Hasta 6 misiles guiados contra los enemigos de enfrente (70 de daño cada uno).', rof: 1, cd: 9, en: 30 }
      ],
      fear: ['¡Un Centinela! ¡Que los dioses nos amparen!', '¡Corred, perros, corred!', 'Dicen que no sangra… ¡Que no sangra!', '¡Es el muerto del Consejo! ¡Ha vuelto!', 'No me mates… ¡tengo hijos! ¡Y deudas!'],
      frame: 'council'
    },
    clan: {
      key: 'clan', suit: 'ARMADURA PIEL DE CENIZA', short: 'CENIZA', col: '#ff6a2a', col2: '#ffd28a', maker: 'herreros de la fortaleza Sertitniev',
      taken: 0.32, speed: 1.35, jump: 1.8, dmg: 3.8, shield: 60, shRegen: 6, energy: 100, enRegen: 12, hpRegen: 3.2, lava: 0,
      pal: { body: 0x1b1412, dark: 0x3a0f08, acc: 0xff3a10, glove: 0x2a2220 }, glow: [1.0, 0.38, 0.05],
      mode: { n: 'FURIA BERSERKER', d: 'Sobrecarga de 12 s: ×2 de daño, ×1,3 de velocidad y cadencia, y recuperas 5 de vida por segundo.', cd: 35, en: 35 },
      skill: { n: 'RUGIDO DE GUERRA', d: 'Onda de 28 m: 25 de daño, 5 s de aturdimiento y todos los enemigos huyen despavoridos.', cd: 14, en: 30 },
      weapons: [
        { id: 'pulse', n: 'Pistola de brasa Rompehuesos', d: 'Sin sobrecalentamiento, el triple de daño y el doble de cadencia.', rof: 2.2, cd: 0, en: 0 },
        { id: 'spikes', n: 'Ametralladora de púas «Muelamuelas»', d: 'Ráfaga de púas de hierro con tres veces la cadencia.', rof: 3.4, cd: 0, en: 0.7 },
        { id: 'flame', n: 'Lanzallamas «Aliento de Dragón»', d: 'Cono de fuego de 15 m que abrasa todo lo que toca.', rof: 3, cd: 0, en: 2.2 },
        { id: 'magma', n: 'Granada de magma', d: 'Proyectil al punto de mira: explosión de 9 m (150 de daño).', rof: 1, cd: 4, en: 18 }
      ],
      fear: ['¡Un hipersoldado del Clan! ¡Que alguien avise al Emperador!', '¡Me rindo! ¡Me rindo!', 'Mamá… quiero irme a casa…', '¡Retirada! ¡Retirada!', '¡Es el condenado! ¡Lo ejecutamos y volvió peor!'],
      frame: 'clan'
    }
  };
  HS.TEAM = TEAM;
  const VIS = [['NORMAL', ''], ['TÉRMICA', 'grayscale(1) sepia(1) hue-rotate(-50deg) saturate(6) contrast(1.4) brightness(1.1)'], ['NOCTURNA', 'grayscale(.4) sepia(1) hue-rotate(70deg) saturate(3) brightness(1.9) contrast(1.15)'], ['TÁCTICA', 'contrast(1.25) saturate(.45) hue-rotate(160deg)']];
  const OPTS = [['shield', 'Escudo de energía', 'Absorbe el daño antes que tu cuerpo y se recarga si no te golpean.'], ['regen', 'Autorreparación', 'Nanobots que cierran tus heridas poco a poco.'], ['jet', 'Propulsor dorsal', 'Mantén ESPACIO en el aire para volar (gasta energía).'], ['radar', 'Radar de amenazas', 'Mapa circular con todos los enemigos cercanos.'], ['mark', 'Señalizadores', 'Marcas sobre los enemigos con su distancia (y nombre en visor TÁCTICA).'], ['scan', 'Escáner de objetivo', 'Nombre y vida de lo que tienes en la mira.'], ['hud', 'Visor del casco', 'Marco del casco, brújula, constantes y datos de misión.']];

  // ---------- estado de ejecución (no se guarda) ----------
  function initRt() { const hs = S(), T = TEAM[hs.team]; HS.rt = { shield: T.shield, energy: T.energy, sinceHit: 9, od: 0, wcd: [0, 0, 0, 0], cdX: 0, cdI: 0, cdV: 0, slam: false, slamT: 0, scanT: 0, fearT: 4, hudT: 0, beams: [], rings: [], warn: 0, scanRef: null, foeCount: 0 }; }
  const rt = () => HS.rt;
  const tm = () => { const hs = S(); return hs ? TEAM[hs.team] : null; };

  // ---------- enemigos ----------
  function sideOfNpc(n, w) {
    if (w.kind === 'clan') return (n.clanType && n.clanType !== 'preso') ? 'clan' : null;
    if (w.kind === 'council') return (n.captive || n.kind === 'preso') ? null : 'council';
    return null;
  }
  const isCombatant = n => n.isFighter || n.armed || n.clanType === 'guerrero' || n.clanType === 'capitan' || n.clanType === 'jefe' || !!n.info;
  function worldFoes(combatOnly) {
    const w = G.world, hs = S(), out = []; if (!w || !hs) return out;
    if (w.kind === 'council' || w.kind === 'clan') {
      for (const n of CI.state().npcs) { if (n.dead > 0 || n.untouchable || !n.mesh || n.hidden) continue; if (sideOfNpc(n, w) !== hs.feared) continue; if (combatOnly && !isCombatant(n)) continue; out.push(n); }
    } else if (w.life) {
      for (const u of (w.life.fighters || [])) if (u.side === hs.feared && !(u.dead > 0)) out.push(u);
      if (hs.feared === 'council' && w.life.soldiers) for (const n of w.life.soldiers) if (!(n.dead > 0) && n.mesh) out.push(n);
      for (const c of (w.life.creatures || [])) if (c.hostile && !(c.dead > 0) && c.mesh && c.mesh.visible) out.push(c);
    }
    return out;
  }
  const cen = n => new V(n.pos.x, n.pos.y + (n.H || (n.info && n.info.height) || 1.8) * 0.55, n.pos.z);
  function dmg(ref, d) {
    const w = G.world; if (!w || !ref || ref.dead > 0) return;
    if (ref.isCN || ref.isFighter || w.kind === 'council' || w.kind === 'clan') ref.hurt(d, Pl.worldPos, 'player');
    else if (w.life) w.life.damage(ref, d, ref.info ? 'creature' : 'npc');
    if (ref.dead > 0 && !ref._hsk) { ref._hsk = 1; const hs = S(); if (hs) { hs.kills++; W.S.kills++; } }
  }
  const dm = () => { const r = rt(), hs = S(); if (!r || !hs) return 1; return r.od > 0 ? (hs.team === 'council' ? 1.5 : 2) : 1; };
  Pl.hsHit = function (hit) { const hs = S(); if (hs && hit.ref && hit.ref.dead > 0 && !hit.ref._hsk) { hit.ref._hsk = 1; hs.kills++; W.S.kills++; } };

  // ---------- efectos ----------
  function addObj(o, life, kind) { const r = rt(); if (!r || !G.world) return; G.world.scene.add(o); r[kind].push({ o, life, max: life, w: G.world }); }
  function beam(a, b, rgb, life) {
    const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    addObj(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(rgb[0], rgb[1], rgb[2]), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false })), life, 'beams');
  }
  function ring(pos, rgb, r, life) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(rgb[0], rgb[1], rgb[2]), transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(pos.x, pos.y + 0.2, pos.z); m.userData.r = r; addObj(m, life, 'rings');
  }
  function fxUpdate(dt) {
    const r = rt(); if (!r) return;
    for (const k of ['beams', 'rings']) {
      for (let i = r[k].length - 1; i >= 0; i--) {
        const e = r[k][i]; e.life -= dt; const f = clamp(e.life / e.max, 0, 1);
        if (k === 'rings') { const s = 0.5 + (1 - f) * e.o.userData.r; e.o.scale.set(s, s, s); }
        e.o.material.opacity = f * (k === 'rings' ? 0.9 : 1);
        if (e.life <= 0 || e.w !== G.world) { if (e.w && e.w.scene) e.w.scene.remove(e.o); e.o.geometry.dispose(); e.o.material.dispose(); r[k].splice(i, 1); }
      }
    }
  }
  function spark(p, col, n) { const w = G.world; if (w && w.life && w.life.sparks) w.life.sparks.burst(p, col, n); }
  function aim() { const cam = G.world.cam, o = cam.position.clone(), d = new V(0, 0, -1).applyQuaternion(cam.quaternion), m = o.clone().addScaledVector(d, 0.6).add(new V(0.18, -0.13, 0).applyQuaternion(cam.quaternion)); return { o, d, m }; }
  function wallT(o, d, max) {
    const w = G.world; if (w.kind === 'council' || w.kind === 'clan') { const r = CI.rayWall(o, d, max); return r ? r.t : max; }
    for (let t = 2; t < max; t += 2.5) { const x = o.x + d.x * t, z = o.z + d.z * t; if (o.y + d.y * t < Math.max(w.heightAt(x, z), w.waterLevel)) return t; }
    return max;
  }
  function bigBoom(p, col, rgb, r) { spark(p, col, 60); spark(p.clone().add(new V(0, 1, 0)), 0xffffff, 24); ring(p, rgb, r, 0.7); A.play('boom'); }

  // ---------- armas especiales ----------
  const FIRE = {
    rail(T) { const { o, d, m } = aim(), R = 120, wt = wallT(o, d, R); let n = 0; for (const f of worldFoes(true)) { const c = cen(f), t = c.clone().sub(o).dot(d); if (t < 0.5 || t > wt) continue; if (o.clone().addScaledVector(d, t).distanceTo(c) < 0.55 + (f.H || 1.8) * 0.28) { dmg(f, 140 * dm()); spark(c, 0x9ae8ff, 18); n++; } } const end = o.clone().addScaledVector(d, wt); beam(m, end, [1.5, 4.5, 6], 0.22); spark(end, 0x9ae8ff, 14); A.tone(1500, 0.3, 'sawtooth', 0.18, null, 0, 160); A.noiseBurst(0.2, 0.3, 'bandpass', 4000, 500); },
    stun(T) { const P = Pl.worldPos.clone(); P.y += 0.9; ring(Pl.worldPos, [1, 3, 4], 11, 0.6); spark(P, 0x6ae0ff, 50); A.tone(180, 0.5, 'sine', 0.3, null, 0, 40); A.noiseBurst(0.5, 0.35, 'lowpass', 1500, 100); for (const f of worldFoes(true)) { if (Math.hypot(f.pos.x - P.x, f.pos.z - P.z) > 11) continue; dmg(f, 60 * dm()); f.stun = 4; spark(cen(f), 0x6ae0ff, 14); } },
    drones(T) { const { o, d, m } = aim(); const list = worldFoes(true).map(f => { const c = cen(f), v = c.clone().sub(o), dist = v.length(); return { f, c, dist, dot: v.normalize().dot(d) }; }).filter(x => x.dist < 80 && x.dot > 0.35).sort((a, b) => a.dist - b.dist).slice(0, 6); list.forEach((x, i) => { const mid = m.clone().lerp(x.c, 0.5).add(new V((Math.random() - 0.5) * 6, 2 + Math.random() * 2, (Math.random() - 0.5) * 6)); beam(m, mid, [1, 3, 4], 0.35 + i * 0.05); beam(mid, x.c, [1, 3, 4], 0.35 + i * 0.05); setTimeout(() => { if (G.world && !(x.f.dead > 0)) { dmg(x.f, 70 * dm()); spark(x.c, 0xff9a4a, 22); A.play('hit'); } }, 260 + i * 90); }); A.tone(700, 0.6, 'sawtooth', 0.12, null, 0, 1800); if (!list.length) UI.toast('Sin objetivos al frente.', 1200); },
    spikes(T) { const w = G.world, { o, d, m } = aim(); d.x += (Math.random() - 0.5) * 0.03; d.y += (Math.random() - 0.5) * 0.03; d.normalize(); const hit = w.life ? w.life.raycast(o, d, 120) : null, wt = wallT(o, d, 120); let t = hit ? hit.t : 120; if (wt < t) t = wt; const p = o.clone().addScaledVector(d, t); beam(m, p, [3, 1, 0.3], 0.07); spark(p, 0xffaa55, 8); if (hit && hit.kind !== 'terrain' && hit.t <= wt) { w.life.damage(hit.ref, 20 * dm(), hit.kind); Pl.hsHit(hit); } A.noiseBurst(0.08, 0.25, 'bandpass', 2400, 600); A.tone(150, 0.08, 'square', 0.1, null, 0, 60); },
    flame(T) { const { o, d } = aim(); for (let k = 0; k < 4; k++) { const p = o.clone().addScaledVector(d, 3 + Math.random() * 11); p.x += (Math.random() - 0.5) * 2; p.y += (Math.random() - 0.5) * 1.6; p.z += (Math.random() - 0.5) * 2; spark(p, k % 2 ? 0xff7a20 : 0xffd040, 7); } for (const f of worldFoes(true)) { const c = cen(f), v = c.clone().sub(o), dist = v.length(); if (dist > 15 || v.normalize().dot(d) < 0.78) continue; dmg(f, 9 * dm()); spark(c, 0xff6a10, 6); } A.noiseBurst(0.14, 0.22, 'lowpass', 2200, 500); },
    magma(T) { const w = G.world, { o, d, m } = aim(), hit = w.life ? w.life.raycast(o, d, 70) : null, wt = wallT(o, d, 70); let t = hit ? hit.t : 70; if (wt < t) t = wt; const p = o.clone().addScaledVector(d, Math.max(2, t)); beam(m, p, [4, 1.5, 0.3], 0.25); bigBoom(p, 0xff6a10, [3, 1, 0.2], 9); for (const f of worldFoes(true)) { const dd = Math.hypot(f.pos.x - p.x, f.pos.z - p.z); if (dd < 9) dmg(f, 150 * dm() * (1 - dd / 12)); } }
  };
  Pl.hsFire = function () {
    const hs = S(), r = rt(); if (!hs || !r || Pl.where !== 'outside' || !G.world) return false;
    const T = TEAM[hs.team], wd = T.weapons[hs.wep]; if (wd.id === 'pulse') return false;
    if (r.wcd[hs.wep] > 0) return true;
    if (r.energy < wd.en) { if (r.warn <= 0) { r.warn = 1.2; UI.toast('Energía insuficiente.', 900); A.play('error'); } return true; }
    r.energy -= wd.en; r.wcd[hs.wep] = wd.cd; FIRE[wd.id](T); const w = Pl.weapon; w.flash = 1; w.recoil = 1; Pl.pitch += 0.006; return true;
  };

  // ---------- habilidades ----------
  function useMode() {
    const hs = S(), r = rt(), T = tm(); if (!hs || !r || r.cdX > 0 || r.od > 0) return; if (r.energy < T.mode.en) { UI.toast('Energía insuficiente (' + T.mode.en + ').', 1400); A.play('error'); return; }
    r.energy -= T.mode.en; r.od = 12; r.cdX = T.mode.cd; if (hs.team === 'council') r.shield = T.shield; UI.warnBig(T.mode.n); setTimeout(() => UI.warnBig(''), 1800); A.play('warpend'); A.tone(90, 1.2, 'sawtooth', 0.2, null, 0, 360);
  }
  function useSkill() {
    const hs = S(), r = rt(), T = tm(); if (!hs || !r || r.cdI > 0 || Pl.where !== 'outside' || !G.world) return; if (r.energy < T.skill.en) { UI.toast('Energía insuficiente (' + T.skill.en + ').', 1400); A.play('error'); return; }
    r.energy -= T.skill.en; r.cdI = T.skill.cd;
    if (hs.team === 'council') { Pl.vy = 17; Pl.onGround = false; Pl.fallStart = Pl.worldPos.y; r.slam = true; r.slamT = 0.45; A.noiseBurst(0.7, 0.4, 'bandpass', 300, 3000); A.tone(120, 0.6, 'sawtooth', 0.2, null, 0, 600); }
    else {
      const P = Pl.worldPos; ring(P, [4, 1.2, 0.2], 28, 0.9); A.play('scream'); A.tone(60, 1.4, 'sawtooth', 0.35, null, 0, 30); UI.warnBig('¡¡RUGIDO!!'); setTimeout(() => UI.warnBig(''), 1100);
      for (const f of worldFoes(false)) { if (Math.hypot(f.pos.x - P.x, f.pos.z - P.z) > 28) continue; if (isCombatant(f)) dmg(f, 25 * dm()); f.stun = 5; f._hsFleeT = 6; spark(cen(f), 0xff6a10, 10); }
    }
  }
  function slamLand() {
    const r = rt(), P = Pl.worldPos.clone(); r.slam = false; bigBoom(P, 0x9ae8ff, [1, 3, 4], 12);
    for (const f of worldFoes(true)) { if (Math.hypot(f.pos.x - P.x, f.pos.z - P.z) < 10) { dmg(f, 130 * dm()); f.stun = 3; } }
  }
  function useMelee() {
    const hs = S(), r = rt(); if (!hs || !r || r.cdV > 0 || Pl.where !== 'outside' || !G.world) return; r.cdV = 1.0;
    const { o, d } = aim(); let best = null, bd = 4; for (const f of worldFoes(true)) { const c = cen(f), v = c.clone().sub(o), dist = v.length(); if (dist < bd && v.normalize().dot(d) > 0.2) { bd = dist; best = f; } }
    A.noiseBurst(0.18, 0.3, 'bandpass', 1200, 300); Pl.weapon.recoil = 1;
    if (best) { dmg(best, 170 * dm()); best.stun = Math.max(best.stun || 0, 1.5); const k = 3.2, dx = best.pos.x - Pl.worldPos.x, dz = best.pos.z - Pl.worldPos.z, dd = Math.hypot(dx, dz) || 1, c = G.world.collide ? G.world.collide(best.pos.x + dx / dd * k, best.pos.z + dz / dd * k, 0.5) : { x: best.pos.x + dx / dd * k, z: best.pos.z + dz / dd * k }; best.pos.x = c.x; best.pos.z = c.z; spark(cen(best), 0xffffff, 20); A.play('boom'); UI.damageFlash && 0; }
  }

  // ---------- el traje en la mano: modelo del arma ----------
  const MAPK = { 0x59606c: 'body', 0x14171c: 'dark', 0xff6a10: 'acc', 0xeeeeee: 'glove' };
  function dress(team) {
    const g = G.gun && G.gun.group; if (!g) return; if (!HS._mats) { HS._mats = []; g.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material !== G.gun.glowMat && !HS._mats.some(x => x.m === o.material)) HS._mats.push({ m: o.material, c: o.material.color.getHex() }); }); }
    const pal = team ? TEAM[team].pal : null; HS._mats.forEach(x => { if (!pal) x.m.color.setHex(x.c); else { const k = MAPK[x.c]; if (k) x.m.color.setHex(pal[k]); } });
    if (!HS._extra) { HS._extra = []; const mk = (geo, x, y, z, rx) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.4, metalness: 0.8 })); m.position.set(x, y, z); if (rx) m.rotation.x = rx; m.visible = false; g.add(m); HS._extra.push(m); return m; }; mk(new THREE.BoxGeometry(0.085, 0.07, 0.19), 0.02, -0.12, 0.2, 1.1); mk(new THREE.BoxGeometry(0.02, 0.02, 0.2), 0.065, -0.095, 0.2, 1.1); mk(new THREE.BoxGeometry(0.1, 0.03, 0.06), 0.02, -0.07, 0.1, 0.2); }
    HS._extra.forEach((m, i) => { m.visible = !!team; if (team) m.material.color.setHex(i === 1 ? TEAM[team].pal.acc : TEAM[team].pal[i === 0 ? 'dark' : 'body']); });
    HS._dressed = team || null;
  }
  Pl.hsGlow = function (gun) { const T = tm(); if (!T) return; const k = 0.75 + 0.25 * Math.sin(performance.now() * 0.006), h = Pl.weapon.heat; gun.glowMat.emissive.setRGB(T.glow[0] * k + h * 0.3, T.glow[1] * k, T.glow[2] * k); };

  // ---------- ganchos de la guerra ----------
  (function patchWar() {
    const fm = W.fallMul, lm = W.lavaMul, ht = W.hostileTo;
    W.fallMul = () => HS.on() ? 0 : fm(); W.lavaMul = () => HS.on() ? tm().lava : lm();
    W.hostileTo = side => (HS.on() && side === S().feared) ? false : ht(side);     // el bando que te mató no se atreve
    const h1 = Pl.hurt;
    Pl.hurt = function (n, src) {
      const hs = S(), r = rt(); if (!hs || !r || Pl.health <= 0) return h1.call(Pl, n, src);
      const T = TEAM[hs.team]; n *= T.taken * (r.od > 0 && hs.team === 'council' ? 0.5 : 1); r.sinceHit = 0;
      if (hs.opt.shield && r.shield > 0) { const ab = Math.min(r.shield, n); r.shield -= ab; n -= ab; if (ab > 0.5) { A.tone(900, 0.06, 'sine', 0.06); } }
      if (n < 0.05) return; return h1.call(Pl, n, src);
    };
  })();

  // ---------- miedo: el bando que te mató huye ----------
  function fear(dt) {
    const w = G.world, hs = S(), r = rt(); if (!w || !hs || !(w.kind === 'council' || w.kind === 'clan') || Pl.where !== 'outside') return;
    const P = Pl.worldPos, T = tm(); let near = null, nd = 14;
    for (const n of CI.state().npcs) {
      if (n.dead > 0 || n.untouchable || !n.mesh || sideOfNpc(n, w) !== hs.feared) continue;
      const dx = n.pos.x - P.x, dz = n.pos.z - P.z, d = Math.hypot(dx, dz);
      if (d < 46 || n._hsFleeT > 0) {
        if (n._spd0 == null) n._spd0 = n.speed; n.speed = 0; n.hostile = false; n.alerted = 0; n.scared = 2; n.talking = false; n.fireCd = Math.max(n.fireCd || 0, 1.5);
        if (n._hsFleeT > 0) n._hsFleeT -= dt;
        if (!(n.stun > 0) && !n.mode) { const sp = (d < 12 ? 4.2 : 2.6) * dt, c = w.collide(n.pos.x + dx / (d || 1) * sp, n.pos.z + dz / (d || 1) * sp, 0.5); n.pos.x = c.x; n.pos.z = c.z; n.yaw = Math.atan2(dx, dz); n.mesh.position.x = n.pos.x; n.mesh.position.z = n.pos.z; n.mesh.rotation.y = n.yaw; }
        if (d < nd) { nd = d; near = n; }
      } else if (n._spd0 != null) { n.speed = n._spd0; n._spd0 = null; }
    }
    r.fearT -= dt; if (near && r.fearT <= 0 && nd < 14 && !UI.dialogOpen) { r.fearT = 6 + Math.random() * 4; UI.subtitle((near.name || 'Alguien') + ': ' + T.fear[(Math.random() * T.fear.length) | 0], 2600); A.talkBlip(1.4); }
  }
  function unfear() { const w = G.world; if (!w || !(w.kind === 'council' || w.kind === 'clan')) return; for (const n of CI.state().npcs) if (n._spd0 != null) { n.speed = n._spd0; n._spd0 = null; } }

  // ---------- HUD del casco ----------
  function buildHud() {
    if ($('hsHud')) return; const st = document.createElement('style');
    st.textContent = `
#hsHud{position:absolute;inset:0;pointer-events:none;z-index:4;font-family:var(--f1);color:var(--c);--c:#5ad2ff;--c2:#ffe08a}
#hsHud.hidden{display:none}#hsHud.council{--c:#5ad2ff;--c2:#ffe08a}#hsHud.clan{--c:#ff6a2a;--c2:#ffd28a}
#hsFrame{position:absolute;inset:0}
#hsHud.council #hsFrame{background:radial-gradient(ellipse at center,transparent 62%,rgba(8,34,60,.5) 100%),repeating-linear-gradient(0deg,rgba(90,210,255,.035) 0 1px,transparent 1px 4px);box-shadow:inset 0 0 100px rgba(90,210,255,.18)}
#hsHud.clan #hsFrame{background:radial-gradient(ellipse at center,transparent 55%,rgba(70,8,0,.6) 100%);box-shadow:inset 0 0 120px rgba(255,80,20,.2)}
#hsFrame i{position:absolute;width:46px;height:46px;border:2px solid var(--c);opacity:.85}
#hsFrame i:nth-child(1){left:14px;top:14px;border-right:0;border-bottom:0}#hsFrame i:nth-child(2){right:14px;top:14px;border-left:0;border-bottom:0}
#hsFrame i:nth-child(3){left:14px;bottom:14px;border-right:0;border-top:0}#hsFrame i:nth-child(4){right:14px;bottom:14px;border-left:0;border-top:0}
#hsHud.clan #hsFrame i{border-color:#ff3a10;border-width:3px}
#hsFrame b{position:absolute;left:0;right:0;height:22px;background:#150402}
#hsHud.council #hsFrame b{display:none}#hsFrame b.t{top:0}#hsFrame b.bt{bottom:0}
#hsCompass{position:absolute;left:50%;top:62px;transform:translateX(-50%);width:440px;height:34px;overflow:hidden;font-size:11px;letter-spacing:.1em;text-shadow:0 0 6px #000;mask-image:linear-gradient(90deg,transparent,#000 22%,#000 78%,transparent)}
#hsCompass span{position:absolute;top:2px;transform:translateX(-50%);color:var(--c)}#hsCompass span.m{top:14px;font-size:15px;color:var(--c2);font-weight:700}
#hsCompass::after{content:'▼';position:absolute;left:50%;top:-6px;transform:translateX(-50%);color:#fff;font-size:10px}
#hsBars{position:absolute;right:22px;bottom:22px;width:300px;text-align:right;font-size:11px;letter-spacing:.2em;text-shadow:0 0 6px #000}
#hsBars .bar{height:9px;margin:2px 0 7px;border:1px solid var(--c);background:rgba(0,0,0,.45);position:relative}#hsBars .bar i{display:block;height:100%;background:var(--c);box-shadow:0 0 8px var(--c)}
#hsBars .bar.en i{background:var(--c2);box-shadow:0 0 8px var(--c2)}#hsBars .wp{font-size:15px;color:#fff;letter-spacing:.12em;margin-bottom:6px}#hsBars .wp small{display:block;color:var(--c);font-size:10px}
#hsBars .ab{display:flex;gap:6px;justify-content:flex-end;margin-top:2px}#hsBars .ab span{border:1px solid var(--c);padding:3px 7px;background:rgba(0,0,0,.5);color:#fff;font-size:11px;letter-spacing:.1em}#hsBars .ab span.cd{opacity:.45;color:var(--c)}#hsBars .ab span.on{background:var(--c);color:#000}
#hsRadar{position:absolute;right:22px;bottom:200px;width:150px;height:150px;border-radius:50%;border:1px solid var(--c);background:rgba(0,12,18,.55);box-shadow:0 0 14px var(--c) inset}
#hsInfo{position:absolute;right:22px;top:18px;text-align:right;font-size:11px;letter-spacing:.18em;line-height:1.55;text-shadow:0 0 6px #000}#hsInfo b{color:#fff;font-size:13px}#hsInfo em{font-style:normal;color:var(--c2)}
#hsTarget{position:absolute;left:50%;top:58%;transform:translateX(-50%);text-align:center;font-size:12px;letter-spacing:.2em;color:#fff;text-shadow:0 0 6px #000;display:none}#hsTarget .bar{width:160px;height:6px;margin:4px auto 0;border:1px solid var(--c);background:rgba(0,0,0,.5)}#hsTarget .bar i{display:block;height:100%;background:#ff4a4a}
#hsMarks{position:absolute;inset:0;overflow:hidden}#hsMarks div{position:absolute;transform:translate(-50%,-100%);font-size:10px;letter-spacing:.1em;color:#ff6a5a;text-shadow:0 0 5px #000;white-space:nowrap}
#hsRes{position:fixed;inset:0;z-index:70;background:#000;color:#fff;font-family:var(--f2);overflow:hidden;opacity:0;transition:opacity .8s}#hsRes.on{opacity:1}
#hsRes .sky{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 20%,#1a2a44 0,#05080f 60%,#000 100%)}#hsRes.clan .sky{background:radial-gradient(ellipse at 50% 85%,#4a1206 0,#0d0302 60%,#000 100%)}
#hsRes .fog{position:absolute;left:-20%;right:-20%;height:38%;bottom:6%;background:radial-gradient(ellipse at center,rgba(150,170,200,.28),transparent 70%);animation:hsfog 14s linear infinite alternate}#hsRes.clan .fog{background:radial-gradient(ellipse at center,rgba(200,90,40,.3),transparent 70%)}#hsRes .fog.f2{bottom:-4%;animation-duration:19s;opacity:.7}
@keyframes hsfog{from{transform:translateX(-6%)}to{transform:translateX(6%)}}
#hsRes .mound{position:absolute;left:50%;bottom:10%;width:520px;height:74px;margin-left:-260px;border-radius:50%;background:#0b0907;box-shadow:0 -6px 30px #000 inset}
#hsRes .stone{position:absolute;left:50%;bottom:calc(10% + 36px);width:150px;height:210px;margin-left:-75px;border-radius:75px 75px 4px 4px;background:linear-gradient(#5b6068,#2c3036);box-shadow:0 0 40px #000;text-align:center;padding-top:44px;color:#14171c;transition:transform 1.2s}
#hsRes .stone small{display:block;font-size:12px;letter-spacing:.3em}#hsRes .stone b{display:block;font:700 15px var(--f1);margin:10px 0}#hsRes .stone i{font-size:11px;font-style:normal}
#hsRes .stone.shake{animation:hsshake .12s linear infinite}#hsRes .stone.up{transform:translateY(-300px) rotate(8deg);opacity:0;transition:transform 1.4s,opacity 1.4s}
@keyframes hsshake{0%{transform:translate(0,0)}25%{transform:translate(-3px,2px)}50%{transform:translate(2px,-3px)}75%{transform:translate(-2px,-1px)}100%{transform:translate(0,0)}}
#hsRes .beam{position:absolute;left:50%;top:0;bottom:10%;width:240px;margin-left:-120px;opacity:0;background:linear-gradient(90deg,transparent,rgba(120,220,255,.5),transparent);transition:opacity 1.4s;filter:blur(6px)}#hsRes.clan .beam{background:linear-gradient(90deg,transparent,rgba(255,110,40,.55),transparent)}#hsRes .beam.on{opacity:1}
#hsRes .cap{position:absolute;left:50%;top:14%;transform:translateX(-50%);width:min(780px,90vw);text-align:center;font-size:22px;line-height:1.4;text-shadow:0 0 12px #000;transition:opacity .5s;opacity:0}#hsRes .cap.on{opacity:1}
#hsRes .load{position:absolute;left:50%;top:48%;transform:translateX(-50%);width:min(560px,90vw);display:none;font:12px var(--f1);letter-spacing:.2em}#hsRes .load .bar{height:12px;border:1px solid var(--c);margin:8px 0}#hsRes .load .bar i{display:block;height:100%;width:0;background:var(--c);transition:width .4s}#hsRes .load div.l{opacity:.85;margin:3px 0}
#hsRes .card{position:absolute;inset:0;display:none;align-items:center;justify-content:center;gap:34px;background:rgba(0,0,0,.82);flex-wrap:wrap;padding:20px}
#hsRes .card .info{max-width:480px}#hsRes .card h2{font:700 26px var(--f1);letter-spacing:.2em;margin:0 0 4px;color:var(--c)}#hsRes .card h3{font:400 13px var(--f1);letter-spacing:.3em;color:var(--c2);margin:0 0 12px}
#hsRes .card ul{list-style:none;padding:0;margin:8px 0;font-size:17px;line-height:1.5}#hsRes .card li b{color:var(--c2)}#hsRes .card .go{margin-top:14px;font:12px var(--f1);letter-spacing:.3em;color:#fff;animation:hsblink 1.2s infinite}
@keyframes hsblink{50%{opacity:.3}}
#hsRes{--c:#5ad2ff;--c2:#ffe08a}#hsRes.clan{--c:#ff6a2a;--c2:#ffd28a}`;
    document.head.appendChild(st);
    const poly = () => { const n = 40, pts = []; for (let i = 0; i <= n; i++) pts.push((i / n * 100).toFixed(1) + '% ' + (i % 2 ? 100 : 30) + '%'); return 'polygon(0 0,100% 0,' + pts.reverse().join(',') + ')'; };
    const el = document.createElement('div'); el.id = 'hsHud'; el.className = 'hidden';
    el.innerHTML = '<div id="hsFrame"><i></i><i></i><i></i><i></i><b class="t"></b><b class="bt"></b></div><div id="hsMarks"></div><div id="hsCompass"></div><div id="hsInfo"></div><div id="hsTarget"></div><canvas id="hsRadar" width="150" height="150"></canvas><div id="hsBars"></div>';
    ($('hud') || document.body).appendChild(el);
    const t = el.querySelector('b.t'), b = el.querySelector('b.bt'); t.style.clipPath = poly(true); b.style.clipPath = 'polygon(0 100%,100% 100%,100% 0,' + Array.from({ length: 41 }, (_, i) => (100 - i * 2.5).toFixed(1) + '% ' + (i % 2 ? 0 : 70) + '%').join(',') + ')';
    HS._poly = true;
  }
  const rg = () => { const c = $('hsRadar'); return c ? c.getContext('2d') : null; };
  function hudUpdate(dt) {
    const hs = S(), r = rt(), el = $('hsHud'); if (!el) return;
    const show = !!hs && hs.opt.hud && G.state === 'play' && Pl.where === 'outside' && G.world && !G.busy && !HS.busy;
    el.classList.toggle('hidden', !show); if (!show) return; el.className = hs.team; if (r.hudT > 0) { r.hudT -= dt; return; } r.hudT = 0.1;
    const T = TEAM[hs.team], w = G.world, P = Pl.worldPos;
    el.querySelector('#hsFrame').style.display = '';
    // brújula
    const hd = ((-Pl.yaw * 180 / Math.PI) % 360 + 360) % 360; let ch = ''; for (let a = -75; a <= 75; a += 5) { const ang = ((Math.round(hd / 5) * 5 + a) % 360 + 360) % 360, x = 220 + (Math.round(hd / 5) * 5 + a - hd) / 150 * 440; if (ang % 45 === 0) ch += `<span class="m" style="left:${x}px">${{ 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' }[ang]}</span>`; else if (ang % 15 === 0) ch += `<span style="left:${x}px">${ang}</span>`; else ch += `<span style="left:${x}px">·</span>`; } $('hsCompass').innerHTML = ch;
    // barras
    const hpP = clamp(Pl.health, 0, 100), shP = r.shield / T.shield * 100, enP = r.energy / T.energy * 100, wd = T.weapons[hs.wep];
    const cdw = r.wcd[hs.wep] > 0 ? ` · RECARGA ${r.wcd[hs.wep].toFixed(1)}s` : '';
    const ab = (k, n, cd, on) => `<span class="${on ? 'on' : cd > 0 ? 'cd' : ''}">${k} ${n}${cd > 0 ? ' ' + Math.ceil(cd) : ''}</span>`;
    $('hsBars').innerHTML = `<div class="wp">${esc(wd.n)}<small>ARMA ${hs.wep + 1}/4 (Z)${cdw}</small></div>INTEGRIDAD<div class="bar"><i style="width:${hpP}%;background:${hpP < 30 ? '#ff3a3a' : ''}"></i></div>ESCUDO${hs.opt.shield ? '' : ' (OFF)'}<div class="bar"><i style="width:${hs.opt.shield ? shP : 0}%"></i></div>ENERGÍA<div class="bar en"><i style="width:${enP}%"></i></div><div class="ab">${ab('X', T.mode.n.split(' ')[1], r.cdX, r.od > 0)}${ab('I', T.skill.n.split(' ')[0], r.cdI)}${ab('V', 'GOLPE', r.cdV)}</div>`;
    const foes = worldFoes(false), near = foes.filter(f => Math.hypot(f.pos.x - P.x, f.pos.z - P.z) < 60); r.foeCount = near.length; HS.near = near;
    $('hsInfo').innerHTML = `<b>${T.suit}</b><br>TEMIDO POR EL <em>${W.SIDE[hs.feared].short}</em><br>AMENAZAS CERCA: <em>${near.length}</em> · ABATIDOS: <em>${hs.kills}</em><br>VISOR ${VIS[hs.vis][0]} (R) · PANEL (U)<br>POS ${P.x.toFixed(0)}, ${P.z.toFixed(0)} · ALT ${P.y.toFixed(0)} m${r.od > 0 ? '<br><em>' + T.mode.n + ' ' + r.od.toFixed(0) + 's</em>' : ''}`;
    // radar
    const cv = $('hsRadar'); cv.style.display = hs.opt.radar ? '' : 'none';
    if (hs.opt.radar) {
      const g = rg(), R = 70, sc = 70 / R, ca = Math.cos(Pl.yaw), sa = Math.sin(Pl.yaw); g.clearRect(0, 0, 150, 150); g.strokeStyle = 'rgba(160,255,255,.25)'; for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(75, 75, i * 23, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(75, 0); g.lineTo(75, 150); g.moveTo(0, 75); g.lineTo(150, 75); g.stroke();
      for (const f of foes) { const dx = f.pos.x - P.x, dz = f.pos.z - P.z, lx = dx * ca - dz * sa, lz = dx * sa + dz * ca, px = 75 + lx * sc, pz = 75 + lz * sc; if (Math.hypot(px - 75, pz - 75) > 72) continue; g.fillStyle = f.info ? '#c8d86a' : '#ff5a4a'; g.beginPath(); g.arc(px, pz, 2.6, 0, TAU); g.fill(); }
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(75, 69); g.lineTo(80, 81); g.lineTo(70, 81); g.fill();
    }
    // señalizadores
    let mk = ''; if (hs.opt.mark) { const cam = w.cam, vv = new V(), W2 = window.innerWidth, H2 = window.innerHeight; near.sort((a, b) => Math.hypot(a.pos.x - P.x, a.pos.z - P.z) - Math.hypot(b.pos.x - P.x, b.pos.z - P.z)).slice(0, 10).forEach(f => { vv.set(f.pos.x, f.pos.y + (f.H || 1.8) + 0.3, f.pos.z).project(cam); if (vv.z > 1 || Math.abs(vv.x) > 1 || Math.abs(vv.y) > 1) return; mk += `<div style="left:${((vv.x * 0.5 + 0.5) * W2).toFixed(0)}px;top:${((-vv.y * 0.5 + 0.5) * H2).toFixed(0)}px">▼ ${hs.vis === 3 && f.name ? esc(f.name) + ' · ' : ''}${Math.hypot(f.pos.x - P.x, f.pos.z - P.z).toFixed(0)} m</div>`; }); } $('hsMarks').innerHTML = mk;
    // escáner de objetivo
    const tg = $('hsTarget'); let ts = ''; if (hs.opt.scan && w.life) { const { o, d } = aim(), h = w.life.raycast(o, d, 120); if (h && h.kind !== 'terrain' && h.ref) { const f = h.ref; f._hm = Math.max(f._hm || 0, f.hp || 0); ts = `${esc(f.name || (f.info && f.info.name) || f.kind || 'OBJETIVO')} · ${h.t.toFixed(0)} m<div class="bar"><i style="width:${f._hm ? clamp(f.hp / f._hm, 0, 1) * 100 : 100}%"></i></div>`; } } tg.style.display = ts ? 'block' : 'none'; tg.innerHTML = ts;
  }
  function visor() { const hs = S(), cv = G.post && G.post.renderer && G.post.renderer.domElement; if (!cv) return; const want = hs && Pl.where === 'outside' && G.world ? VIS[hs.vis][1] : ''; if (HS._f !== want) { cv.style.filter = want; HS._f = want; } }

  // ---------- bucle ----------
  HS.update = function (dt) {
    const hs = S(); buildHud();
    if (!hs) { if (HS._dressed) dress(null); if (Pl.speedMul) { Pl.speedMul = Pl.jumpMul = Pl.dmgMul = Pl.rofMul = Pl.heatMul = undefined; unfear(); } HS.rt = null; hudUpdate(dt); visor(); return; }
    if (!HS.rt) initRt(); const r = rt(), T = TEAM[hs.team]; dt = Math.min(dt, 0.1);
    if (HS._dressed !== hs.team) dress(hs.team);
    // temporizadores
    r.sinceHit += dt; r.warn -= dt; r.cdX = Math.max(0, r.cdX - dt); r.cdI = Math.max(0, r.cdI - dt); r.cdV = Math.max(0, r.cdV - dt); r.wcd = r.wcd.map(x => Math.max(0, x - dt)); if (r.od > 0) r.od -= dt;
    // multiplicadores del traje
    const od = r.od > 0, wd = T.weapons[hs.wep];
    Pl.speedMul = T.speed * (od ? (hs.team === 'council' ? 1.15 : 1.3) : 1); Pl.jumpMul = T.jump; Pl.dmgMul = T.dmg * dm(); Pl.heatMul = 0.12; Pl.rofMul = wd.rof * (od ? (hs.team === 'council' ? 1.6 : 1.3) : 1);
    if (Pl.health > 0 && Pl.where === 'outside') {
      // regeneración
      if (hs.opt.shield && r.sinceHit > 3) r.shield = Math.min(T.shield, r.shield + T.shRegen * dt * (od ? 4 : 1));
      if (hs.opt.regen && Pl.health < 100 && r.sinceHit > (hs.team === 'clan' ? 1 : 4)) Pl.health = Math.min(100, Pl.health + T.hpRegen * dt);
      if (od && hs.team === 'clan' && Pl.health < 100) Pl.health = Math.min(100, Pl.health + 5 * dt);
      r.energy = Math.min(T.energy, r.energy + T.enRegen * dt);
      // propulsor
      const space = G.input.keys.Space && !UI.dialogOpen && !G.busy;
      if (hs.opt.jet && space && !Pl.onGround && !Pl.inWater && r.energy > 2 && !r.slam) { Pl.vy = Math.min(Pl.vy + 24 * dt, 7.5); r.energy -= 26 * dt; if (Math.random() < dt * 14) { spark(Pl.worldPos.clone().add(new V(0, 0.2, 0)), hs.team === 'council' ? 0x6ae0ff : 0xff7a20, 5); A.noiseBurst(0.1, 0.07, 'lowpass', 1800, 400); } Pl.fallStart = Pl.worldPos.y; }
      // impacto orbital
      if (r.slam) { r.slamT -= dt; if (Pl.vy < 0) Pl.vy -= 38 * dt; if (r.slamT <= 0 && Pl.onGround) slamLand(); else if (r.slamT < -6) r.slam = false; }
      fear(dt);
    }
    fxUpdate(dt); hudUpdate(dt); visor();
  };
  const wu = W.update; W.update = function (dt) { wu.apply(W, arguments); try { HS.update(dt); } catch (e) { if (!HS._err) { HS._err = 1; console.error('HIPERSOLDADO', e); } } };

  // ---------- teclas ----------
  window.addEventListener('keydown', e => {
    if (e.repeat || !HS.on() || G.state !== 'play' || G.busy || UI.mapOpen || UI.arcadeOn || UI.dialogOpen || HS.busy) return;
    const ae = document.activeElement; if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
    const hs = S(); if (!hs || Pl.where !== 'outside' && e.code !== 'KeyU') return;
    if (e.code === 'KeyU') HS.panel();
    else if (e.code === 'KeyZ') { hs.wep = (hs.wep + 1) % 4; A.play('draw'); UI.toast('Arma: ' + TEAM[hs.team].weapons[hs.wep].n, 1400); }
    else if (e.code === 'KeyR') { hs.vis = (hs.vis + 1) % 4; A.play('click'); UI.toast('Visor: ' + VIS[hs.vis][0], 1200); }
    else if (e.code === 'KeyX') useMode();
    else if (e.code === 'KeyI') useSkill();
    else if (e.code === 'KeyV') useMelee();
  });

  // ---------- panel del traje ----------
  let panelOpen = false;
  function panelBody() {
    const hs = S(), r = rt() || (initRt(), rt()), T = TEAM[hs.team];
    const stat = (n, v) => `<tr><td>${n}</td><td><b style="color:var(--cy)">${v}</b></td></tr>`;
    let h = `<div class="cols"><div class="col"><h4>${T.suit}</h4><table>${stat('Daño recibido', '−' + Math.round((1 - T.taken) * 100) + ' %') + stat('Velocidad', '×' + T.speed) + stat('Salto', '×' + T.jump) + stat('Fuerza (daño del arma base)', '×' + T.dmg) + stat('Escudo', T.shield) + stat('Energía', T.energy) + stat('Caídas', 'inmune') + stat('Lava', T.lava ? 'resistes ' + Math.round((1 - T.lava) * 100) + ' %' : 'inmune') + stat('Temido por', W.SIDE[hs.feared].name) + stat('Abatidos', hs.kills)}</table>
    <h4>Visor del casco (R)</h4><div style="display:flex;gap:6px;flex-wrap:wrap">${VIS.map((v, i) => `<span class="btn2 ${hs.vis === i ? 'council' : ''}" data-hs="vis" data-v="${i}">${v[0]}</span>`).join('')}</div>
    <h4>Sistemas del traje</h4>${OPTS.map(o => `<div class="row"><span class="nm"><b>${o[1]}</b><small>${o[2]}</small></span><span class="rt"><span class="btn2 ${hs.opt[o[0]] ? 'council' : ''}" data-hs="opt" data-v="${o[0]}">${hs.opt[o[0]] ? 'ACTIVO' : 'APAGADO'}</span></span></div>`).join('')}</div>
    <div class="col"><h4>Armas (Z cambia)</h4>${T.weapons.map((w, i) => `<div class="row"><span class="nm"><b>${i + 1}. ${w.n}</b><small>${w.d}${w.cd ? ' · recarga ' + w.cd + ' s' : ''}${w.en ? ' · energía ' + w.en : ''}</small></span><span class="rt"><span class="btn2 ${hs.wep === i ? 'council' : ''}" data-hs="wep" data-v="${i}">${hs.wep === i ? 'EN MANO' : 'EQUIPAR'}</span></span></div>`).join('')}
    <h4>Habilidades</h4>
    <div class="row"><span class="nm"><b>X · ${T.mode.n}</b><small>${T.mode.d} (energía ${T.mode.en}, enfriamiento ${T.mode.cd} s)</small></span><span class="rt">${r.cdX > 0 ? `<span class="pr">${Math.ceil(r.cdX)} s</span>` : ''}</span></div>
    <div class="row"><span class="nm"><b>I · ${T.skill.n}</b><small>${T.skill.d} (energía ${T.skill.en}, enfriamiento ${T.skill.cd} s)</small></span><span class="rt">${r.cdI > 0 ? `<span class="pr">${Math.ceil(r.cdI)} s</span>` : ''}</span></div>
    <div class="row"><span class="nm"><b>V · Golpe de fuerza</b><small>Puñetazo servoasistido a menos de 4 m: 170 de daño y lanza al enemigo por los aires. Enfriamiento 1 s.</small></span></div>
    <div class="row"><span class="nm"><b>ESPACIO en el aire · Propulsor</b><small>Vuelo corto con el propulsor dorsal; gasta energía (26 por segundo).</small></span></div>
    <p style="color:var(--dim)">Todos en el ${W.SIDE[hs.feared].name} te temen: no se atreven a atacarte, huyen y se rinden. Pero si los atacas… no tendrán piedad.</p></div></div>`;
    return h;
  }
  function wirePanel(m) {
    m.querySelectorAll('[data-hs]').forEach(b => b.onclick = () => {
      const hs = S(), k = b.dataset.hs, v = b.dataset.v; if (!hs) return;
      if (k === 'vis') hs.vis = +v; else if (k === 'wep') hs.wep = +v; else if (k === 'opt') hs.opt[v] = hs.opt[v] ? 0 : 1; A.play('click'); W.setModalContent({ html: panelBody() });
    });
  }
  HS.panel = function () {
    if (!HS.on() || G.busy) return false; if (!rt()) initRt();
    const hs = S(), T = TEAM[hs.team]; const ok = W.modal({ title: T.suit, sub: 'Hipersoldado · ' + esc(T.maker), html: panelBody(), keys: ['KeyU'], foot: 'U / Esc: cerrar', onRender: wirePanel, onClose: () => { panelOpen = false; } }); panelOpen = !!ok; return ok;
  };

  // ============================================================
  //  LA RESURRECCIÓN
  // ============================================================
  const HELMET = {
    council: '<svg viewBox="0 0 200 240" width="220"><defs><linearGradient id="hc1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f8ff"/><stop offset="1" stop-color="#8fa4c4"/></linearGradient></defs><path d="M100 8C50 8 22 44 22 98v66c0 20 14 36 34 44l22 24h44l22-24c20-8 34-24 34-44V98C178 44 150 8 100 8z" fill="url(#hc1)" stroke="#5ad2ff" stroke-width="3"/><path d="M42 92h116l-10 52c-4 14-16 20-48 20s-44-6-48-20z" fill="#06202e" stroke="#5ad2ff" stroke-width="3"/><path d="M52 104h96" stroke="#5ad2ff" stroke-width="3" opacity=".8"/><path d="M100 8v36" stroke="#ffd24a" stroke-width="6"/><path d="M70 196l-10 26M130 196l10 26" stroke="#5ad2ff" stroke-width="4"/><circle cx="46" cy="150" r="8" fill="#ffd24a"/><circle cx="154" cy="150" r="8" fill="#ffd24a"/></svg>',
    clan: '<svg viewBox="0 0 200 240" width="220"><path d="M34 70L8 8l46 30C70 22 84 16 100 16s30 6 46 22l46-30-26 62c10 14 14 30 14 48v40c0 22-14 40-36 48l-18 22H74l-18-22c-22-8-36-26-36-48v-40c0-18 4-34 14-48z" fill="#241a17" stroke="#ff6a2a" stroke-width="3"/><path d="M44 104l112 0-8 30-20 8-28-14-28 14-20-8z" fill="#ff3a10"/><path d="M58 150l12 16 12-12 18 14 18-14 12 12 12-16" fill="none" stroke="#ff6a2a" stroke-width="4"/><path d="M92 28l8 36 8-36" fill="#ff6a2a"/><path d="M70 196l-8 30h76l-8-30" fill="#14100e" stroke="#ff6a2a" stroke-width="3"/></svg>'
  };
  const LINES = {
    clan: {
      sentencia: ['Culpable. La sentencia se cumple al amanecer… y se cumple.', 'Un ataúd sin nombre. Una fosa común detrás del Tribunal.', 'Pero el Clan Sertitniev paga bien por los muertos con rencor.', 'Hacen falta cuatro hombres para sacarte de la tierra. Les sobran dos.', '«Aún sirve», dice la Jarl de Guerra. «Que le pongan hierro donde falta carne.»', 'Te cosen en ceniza y acero. Te enseñan un espejo. No te reconoces… y te encanta.'],
      asado: []
    },
    council: {
      asado: ['Cenizas en el asado. El Clan comió bien esa noche.', 'Lo que sobra de ti lo entierran en un páramo, bajo una losa sin nombre.', 'Pero el Consejo tiene un Cuerpo de Exhumación con mucho presupuesto y poca moral.', '«Sujeto recuperable. Dañado… pero útil», anota la doctora Veyra.', 'Te abren, te cosen en acero y cristal, te llenan de nanobots.', '«El Clan te mató. Ahora tú serás su pesadilla.»'],
      sentencia: []
    }
  };
  async function cinematic(team, cause) {
    const T = TEAM[team], nm = (Pl.name || 'NINPHADORAH').toUpperCase(), killer = W.enemyOf(team);
    const LT = LINES[team], lines = LT[cause] && LT[cause].length ? LT[cause] : (LT.asado.length ? LT.asado : LT.sentencia);
    const el = document.createElement('div'); el.id = 'hsRes'; el.className = team;
    el.innerHTML = `<div class="sky"></div><div class="fog"></div><div class="fog f2"></div><div class="beam"></div><div class="mound"></div><div class="stone"><small>AQUÍ YACE</small><b>${esc(nm)}</b><i>† ${killer === 'clan' ? 'quemado por el Clan' : 'ajusticiado por el Consejo'}</i></div><div class="cap"></div><div class="load"><div class="lt">${esc(T.suit)}</div><div class="bar"><i></i></div><div class="ls"></div></div><div class="card"></div>`;
    document.body.appendChild(el); el.offsetWidth; el.classList.add('on');
    let skip = null; const onKey = e => { if (['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (skip) skip(); } }; const onClk = () => { if (skip) skip(); };
    window.addEventListener('keydown', onKey, true); el.addEventListener('click', onClk);
    const wait = ms => new Promise(r => { const t = setTimeout(done, G.noFade ? 1 : ms); function done() { clearTimeout(t); skip = null; r(); } skip = done; });
    const cap = el.querySelector('.cap'), stone = el.querySelector('.stone'), beamEl = el.querySelector('.beam');
    try {
      await UI.fade(0, 400, ''); A.setDrone([40, 55, 82.4], 0.08, 'sawtooth');
      for (let i = 0; i < lines.length; i++) {
        cap.textContent = lines[i]; cap.classList.add('on'); A.talkBlip(0.6);
        if (i === 2) { stone.classList.add('shake'); A.tone(46, 3.2, 'sawtooth', 0.18, null, 0, 30); }
        if (i === 3) { beamEl.classList.add('on'); A.play('portal'); }
        if (i === 4) { A.play('boom'); }
        if (HS.holdLine === i) await new Promise(() => { });
        await wait(3600); cap.classList.remove('on'); await wait(500);
      }
      stone.classList.remove('shake'); stone.classList.add('up'); A.play('warpend'); beamEl.classList.add('on'); await wait(1500);
      // instalación del traje
      const ld = el.querySelector('.load'), bar = ld.querySelector('i'), ls = ld.querySelector('.ls'); ld.style.display = 'block';
      const MODS = team === 'council' ? ['Esqueleto de titanio reforzado', 'Escudo de energía de cuatro fases', 'Propulsor dorsal y estabilizadores', 'Visor táctico con radar y escáner', 'Fusil de riel Aegis', 'Microdrones guiados', 'Reanimación del sujeto'] : ['Esqueleto de hierro negro', 'Piel de ceniza ignífuga', 'Propulsor dorsal a vapor', 'Visor de guerra con radar y escáner', 'Ametralladora de púas', 'Lanzallamas «Aliento de Dragón»', 'Reanimación del sujeto'];
      for (let i = 0; i < MODS.length; i++) { bar.style.width = Math.round((i + 1) / MODS.length * 100) + '%'; ls.innerHTML += `<div class="l">▸ ${MODS[i]} … OK</div>`; A.play('ok'); A.tone(200 + i * 60, 0.4, 'square', 0.05); await wait(900); }
      await wait(600);
      // ficha
      ld.style.display = 'none'; const card = el.querySelector('.card'); card.style.display = 'flex';
      card.innerHTML = `<div>${HELMET[team]}</div><div class="info"><h3>HAS VUELTO · HIPERSOLDADO</h3><h2>${T.suit}</h2><ul>
        <li><b>Resistencia:</b> recibes un ${Math.round((1 - T.taken) * 100)} % menos de daño + escudo de ${T.shield}</li>
        <li><b>Cuerpo:</b> velocidad ×${T.speed} · salto ×${T.jump} · fuerza ×${T.dmg} · caídas sin daño</li>
        <li><b>Armas:</b> ${T.weapons.map(w => w.n.replace(/ «.*»/, '')).join(' · ')}</li>
        <li><b>Habilidades:</b> ${T.mode.n} (X) · ${T.skill.n} (I) · golpe de fuerza (V) · propulsor (ESPACIO en el aire)</li>
        <li><b>Casco:</b> brújula, radar, señalizadores, escáner de objetivo, visores térmico, nocturno y táctico (R)</li>
        <li><b>Temido:</b> todo el ${W.SIDE[killer].name} huye de ti. Pulsa <b>U</b> para abrir el panel del traje.</li></ul><div class="go">PULSA ESPACIO PARA DESPERTAR</div></div>`;
      A.play('ok'); A.tone(392, 1.2, 'triangle', 0.15, A.rev); A.tone(587, 1.6, 'triangle', 0.12, A.rev, 0.2);
      await wait(1500); await new Promise(r => { skip = r; if (G.noFade && !HS.hold) r(); });
    } finally {
      window.removeEventListener('keydown', onKey, true); UI.fade(1, 10, ''); el.classList.remove('on'); await sleep(800); el.remove();
    }
  }
  HS.resurrect = async function (team, cause) {
    if (HS.busy || !TEAM[team]) return; HS.busy = true; G.busy = true; UI.hidePrompt && UI.hidePrompt(); Pl.weapon.drawn = false; G.input.keys = {};
    try {
      A.play('error'); await UI.fade(1, 900, 'MUERES…');
      UI.warnBig(''); if (document.exitPointerLock) document.exitPointerLock();
      await cinematic(team, cause);
      // el nuevo bando
      const s = W.S, feared = W.enemyOf(team);
      if (s.side !== team) { s.side = null; const d0 = W.deploy; W.deploy = async () => { }; setTimeout(() => { W.deploy = d0; }, 3000); W.join(team); }
      s.hs = { team, feared, cause, kills: 0, wep: 0, vis: 0, opt: { shield: 1, regen: 1, jet: 1, radar: 1, mark: 1, scan: 1, hud: 1 } }; HS.rt = null; initRt(); Pl.health = 100;
      s.log.push('Resucitaste como hipersoldado ' + (team === 'council' ? 'del Consejo' : 'del Clan'));
      G.busy = false;
      if (G.world && (G.world.kind === 'council' || G.world.kind === 'clan')) await G.leaveWorldToSpace(); else await UI.fade(0, 900, '');
      UI.toast('HIPERSOLDADO · ' + TEAM[team].suit + ' · Pulsa U para ver el traje. El ' + W.SIDE[feared].name + ' te teme.', 9000);
      Bot.setEmotion('surprised', 4); Bot.say(team === 'council' ? '¡Estás… estás hecho de metal! Y brillas. No sé si abrazarte o pedirte un autógrafo.' : '¡Hueles a ceniza y a hierro caliente! Estás aterrador… y me encanta.', 9000);
    } catch (e) { console.error('RESURRECCION', e); G.busy = false; const el = $('hsRes'); if (el) el.remove(); UI.fade(0, 300, ''); }
    HS.busy = false;
  };

  // ---------- pruebas ----------
  if (W.dbg) Object.assign(W.dbg, {
    hsres: async v => { await HS.resurrect(v === 'clan' ? 'clan' : 'council', v === 'clan' ? 'sentencia' : 'asado'); console.log('DBGHS resurrect', JSON.stringify(W.S.hs)); },
    hsset: async v => { const team = v === 'clan' ? 'clan' : 'council'; W.S.hs = { team, feared: W.enemyOf(team), cause: 'dbg', kills: 0, wep: 0, vis: 0, opt: { shield: 1, regen: 1, jet: 1, radar: 1, mark: 1, scan: 1, hud: 1 } }; if (!W.S.side) { const d0 = W.deploy; W.deploy = async () => { }; W.join(team); setTimeout(() => { W.deploy = d0; }, 3000); } HS.rt = null; initRt(); console.log('DBGHS set', team); },
    lrec: async v => { G.law.S.rec.killed = +v || 0; console.log('DBGHS rec', G.law.S.rec.killed, G.councilInt && 'ok'); },
    hshold: async v => { if (v === '' || v === undefined) HS.hold = true; else HS.holdLine = +v; console.log('DBGHS hold', HS.hold, HS.holdLine); },
    hswep: async v => { S().wep = +v || 0; console.log('DBGHS wep', S().wep); },
    hsfire: async v => { const n = +v || 1; for (let i = 0; i < n; i++) { Pl.weapon.drawn = true; Pl.weapon.heat = 0; const w = Pl.weapon; Pl.hsFire && Pl.hsFire() || console.log('DBGHS fire pulse'); if (rt()) rt().wcd = [0, 0, 0, 0]; } console.log('DBGHS fired', JSON.stringify({ en: rt().energy, kills: S().kills })); },
    hsx: async () => { useMode(); console.log('DBGHS od', rt().od); }, hsi: async () => { useSkill(); }, hsv: async () => { useMelee(); },
    hsvis: async v => { S().vis = +v || 0; },
    hspanel: async () => { console.log('DBGHS panel', HS.panel()); },
    hsstat: async () => { const r = rt(), l = worldFoes(false); console.log('DBGHS', JSON.stringify({ hs: W.S.hs, side: W.S.side, hp: Pl.health, sh: r && Math.round(r.shield), en: r && Math.round(r.energy), foes: l.length, mul: [Pl.speedMul, Pl.jumpMul, Pl.dmgMul, Pl.rofMul], hostCl: W.hostileTo('clan'), hostCo: W.hostileTo('council') })); },
    hsfoes: async () => { const l = worldFoes(false); console.log('DBGHS foes', l.length, l.sort((a, b) => Math.hypot(a.pos.x - Pl.worldPos.x, a.pos.z - Pl.worldPos.z) - Math.hypot(b.pos.x - Pl.worldPos.x, b.pos.z - Pl.worldPos.z)).slice(0, 6).map(f => (f.name || f.kind) + '@' + Math.hypot(f.pos.x - Pl.worldPos.x, f.pos.z - Pl.worldPos.z).toFixed(0) + ' (' + f.pos.x.toFixed(0) + ',' + f.pos.z.toFixed(0) + ') hp' + Math.round(f.hp) + (f.dead > 0 ? 'D' : '')).join(' | ')); }
  });
  return HS;
})();
