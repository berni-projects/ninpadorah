/* ============================================================
   NINPHADORAH — fx.js
   Fenómenos especiales de cada planeta (la "característica
   especial" de las fichas del PDF) y de las dimensiones.
   ============================================================ */
'use strict';

const FX = G.FX = {};
const DRONES = {
  longnight: [[98, 146.8, 196, 293.7], 0.05, 'sine'], quantum: [[40, 60, 120.5], 0.07, 'sawtooth'], blackhole: [[36, 54, 72.5], 0.08, 'sine'], rogue: [[55, 82.5], 0.05, 'sine'], mycelium: [[73.4, 110, 146.8], 0.05, 'sine'],
  infierno: [[41.2, 61.7, 82.4], 0.07, 'sawtooth'], cielo: [[261.6, 329.6, 392, 523.3], 0.035, 'sine'], g88: [[55, 58, 110], 0.06, 'square'], liminal: [[130.8, 196, 261.6], 0.05, 'sine'], timestorm: [[65.4, 98], 0.05, 'sine'], healingfog: [[110, 164.8], 0.04, 'sine'], twin: [[130.8, 196], 0.04, 'sine'], selflit: [[220, 277.2, 329.6], 0.03, 'sine'], entidades: [[329.6, 392, 493.9], 0.04, 'triangle']
};
G.fx = {
  attach(w) {
    const key = w.cfg.fx || w.def.id; w.interacts = w.interacts || []; w.fxm = (FX[key] ? FX[key](w) : {}) || {}; w.fxKey = key;
    const d = DRONES[key]; if (d) A.setDrone(d[0], d[1], d[2]); else A.setDrone([65.4, 98, 130.8], 0.03, 'sine');
    G.fx.firstMsg(w);
  },
  firstMsg(w) { },
  flash(r, g, b, a) { G.post.u.flash.value.set(r, g, b, a || 1); }
};
// objetos por aldea (perlas, etc.)
function villageObjects(w, key, build, dist) {
  const done = new Set(); let acc = 0;
  return function (dt, pp) { acc += dt; if (acc < 1.0) return; acc = 0; const v = w.villageNear(pp.x, pp.z, dist || 120); if (v && !done.has(v.id)) { done.add(v.id); build(v); } };
}
function pp(w) { return G.player.where === 'inside' ? G.fly.pos : G.player.worldPos; }
function once(key, fn) { G.fxOnce = G.fxOnce || {}; if (G.fxOnce[key]) return; G.fxOnce[key] = 1; fn(); }

// ---------- Aethelgard: noche de cuarenta años + sinfonía ----------
FX.longnight = w => {
  let t = 0, next = 2; w.skyU.uAurora.value = 0.5; const scale = [392, 440, 523, 587, 659, 784, 880];
  return { update(dt) { t += dt; next -= dt; if (next < 0) { next = 2.5 + Math.random() * 6; const f = pick(Math.random, scale); A.play('chime', { f }); if (Math.random() < 0.4) setTimeout(() => A.play('chime', { f: f * 1.5 }), 300); } w.glowMat.color.setScalar(1 + 0.3 * Math.sin(t * 0.8) + 0.1 * Math.sin(t * 2.3)); }, onShot() { A.play('chime', { f: 1046 }); } };
};
// ---------- Thalassia: perlas de memoria ----------
const MEMORIES = ['«El día en que el primer leviatán cantó, nuestras abuelas dejaron de temer al abismo.»', '«Los cultivadores de perlas prometen: lo que se guarda aquí, no se pierde.»', '«Mi cúpula nació de una semilla de coral que mi madre sembró en una tormenta.»', '«Las medusas telepáticas nos enseñaron que defenderse es también una forma de mentir.»', '«Aquí no hay tierra firme. Por eso nos aferramos unos a otros.»'];
FX.pearls = w => {
  const upd = villageObjects(w, 'pearl', v => {
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * TAU + 0.5, x = v.cx + Math.cos(a) * 3.5, z = v.cz + Math.sin(a) * 3.5, y = v.h + 1.1;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff4ff, emissive: 0xaaddff, emissiveIntensity: 1.6, roughness: 0.15, metalness: 0.4 })); m.position.set(x, y, z); w.scene.add(m);
      const l = new THREE.PointLight(0xaaddff, 1.8, 10, 2); l.position.copy(m.position); w.scene.add(l); m.userData.l = l; (w._pearls = w._pearls || []).push(m);
      w.interacts.push({ pos: m.position, r: 3.2, label: () => 'Escuchar la perla de memoria', act: () => { A.play('pearl'); G.ui.toast(pick(Math.random, MEMORIES), 6500); G.fx.flash(0.7, 0.9, 1, 0.25); } });
    }
  });
  return { update(dt) { upd(dt, pp(w)); const t = w.uTime.value; (w._pearls || []).forEach((m, i) => { m.position.y += Math.sin(t * 1.5 + i) * 0.002; m.userData.l.intensity = 1.6 + Math.sin(t * 2 + i) * 0.5; }); } };
};
// ---------- Ignis-V: objetos metálicos levitan en los polos ----------
FX.levitate = w => {
  const items = []; const mat = new THREE.MeshStandardMaterial({ color: 0x8a8a96, roughness: 0.3, metalness: 0.95 }); const geos = [new THREE.BoxGeometry(0.8, 0.5, 0.5), new THREE.CylinderGeometry(0.15, 0.15, 1.8, 6), new THREE.BoxGeometry(1.5, 0.12, 0.8), new THREE.OctahedronGeometry(0.5)];
  for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(geos[i % 4], mat); m.castShadow = true; w.scene.add(m); items.push({ m, s: Math.random() * 6, x: 0, z: 0, init: false }); }
  return { update(dt) { const p = pp(w), t = w.uTime.value; items.forEach(it => { const d = Math.hypot(it.x - p.x, it.z - p.z); if (!it.init || d > 80) { const a = Math.random() * TAU, r = 6 + Math.random() * 60; it.x = p.x + Math.cos(a) * r; it.z = p.z + Math.sin(a) * r; it.init = true; } const gh = w.heightAt(it.x, it.z); if (gh < w.lavaLevel + 1) { it.m.visible = false; return; } it.m.visible = true; const polar = Math.abs(it.z) > 2200; const ty = gh + (polar ? 1.0 + Math.sin(t * 1.2 + it.s) * 0.12 : 0.2); it.m.position.set(it.x, ty, it.z); it.m.rotation.y += dt * (polar ? 0.6 : 0); if (!polar) it.m.rotation.x = 0.2; }); if (Math.abs(p.z) > 2200) once('polar', () => G.ui.toast('Región polar: tu núcleo magnético hace levitar los objetos metálicos a un metro del suelo.', 6000)); } };
};
// ---------- Sylvaria: red neuronal fúngica ----------
FX.mycelium = w => { let t = 0, nt = 60; return { update(dt) { t += dt; nt -= dt; const k = Math.pow(Math.max(0, Math.sin(t * 1.1)), 4); w.glowMat.color.setScalar(1 + k * 0.9); if (nt < 0) { nt = 70 + Math.random() * 60; G.ui.toast('Sientes un latido recorrer todo el bosque: el planeta entero piensa.', 5000); A.play('dream'); } } }; };
// ---------- Chronos-9: tormentas de arena temporales ----------
FX.timestorm = w => {
  let t = 0, inside = 0, cool = 0; const st = (x, z) => { const n = Noise.fbm2(x * 0.0005 + t * 0.0012, z * 0.0005, 3, 2, 0.5) * 0.5 + 0.5; return smooth(0.55, 0.72, n) * (1 - smooth(2500, 5200, Math.abs(z))); };
  return { update(dt) { t += dt; const p = pp(w), s = st(p.x, p.z); w.fogMul = 1 + s * 6; w.storm = s; if (w.pcfg) { w.pcfg.wind = 5 + s * 45; w.pcfg.a = 0.35 + s * 0.45; } A.wind(0.15 + s * 0.7); cool -= dt;
    if (s > 0.7 && G.player.where === 'outside') { inside += dt; if (inside > 5 && cool <= 0) { cool = 50; inside = 0; w.dayCount += 3; G.fx.flash(1, 0.9, 0.7, 1); A.play('warpend'); G.ui.toast('⌛ Atravesaste una distorsión gravitacional: han pasado TRES DÍAS.', 6500); G.bot.setEmotion('surprised', 3); G.bot.say('¡Mis relojes se volvieron locos! Dicen que pasaron tres días…', 5500); } } else inside = Math.max(0, inside - dt); if (s > 0.35) once('storm', () => G.ui.toast('Una tormenta de arena se acerca. Atravesarla en el ecuador provoca saltos temporales.', 5200)); },
    post(u) { const s = w.storm || 0; u.tint.value.set(1 + s * 0.1, 1 - s * 0.06, 1 - s * 0.2); } };
};
// ---------- Aetheris: el abismo de gas ----------
FX.abyssgas = w => ({ update(dt) { const P = G.player; if (P.where === 'outside' && P.worldPos.y < w.waterLevel - 0.6) once('gas', () => G.ui.toast('Has caído en el gas denso: te sostiene como si fuera agua. Salta (ESPACIO) para subir.', 5500)); } });
// ---------- Ferrum-X: la computadora cuántica ----------
FX.quantum = w => { let nt = 10; return { update(dt) { nt -= dt; if (nt < 0) { nt = 8 + Math.random() * 14; A.play('glitch'); } w.glowMat.color.setScalar(1 + 0.25 * Math.sin(w.uTime.value * 7)); } }; };
// ---------- Umbra-7: franja del terminador ----------
FX.tidal = w => ({
  update() { const p = pp(w), zt = clamp(p.z / 4500, -1.4, 1.4), hot = smooth(0.35, 1.0, zt), cold = smooth(0.35, 1.0, -zt); w.fogMul = 1 + (hot + cold) * 2.5; const f = w.scene.fog.color; f.lerp(hot > cold ? new THREE.Color(0.9, 0.25, 0.1) : new THREE.Color(0.55, 0.75, 1.0), Math.max(hot, cold) * 0.6); w._tz = [hot, cold]; if (hot > 0.5) once('hot', () => G.ui.toast('Lado diurno: un desierto calcinado. Solo la franja de 300 km es habitable.', 5000)); if (cold > 0.5) once('cold', () => G.ui.toast('Lado nocturno: un páramo congelado. Regresa a la franja del terminador.', 5000)); },
  post(u) { const [h, c] = w._tz || [0, 0]; u.tint.value.set(1 + h * 0.2 - c * 0.15, 1 - h * 0.08 + c * 0.0, 1 - h * 0.2 + c * 0.2); }
});
// ---------- Vespera: niebla curativa ----------
FX.healingfog = w => { let acc = 0; return { update(dt) { const P = G.player; if (P.where === 'outside') { P.health = Math.min(100, P.health + dt * 4); acc += dt; if (P.health < 100 && acc > 2.5) { acc = 0; once('heal', () => G.ui.toast('La niebla de Vespera acelera la regeneración de cualquier herida.', 5000)); } } } }; };
// ---------- Orbis-Gemina: láseres entre mundos ----------
FX.twin = w => {
  const beams = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.6, 1.2), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); w.skyRoot.add(m); beams.push(m); }
  const tw = new THREE.Vector3(1500, 1900, -2200);
  return { update(dt) { const t = w.uTime.value; beams.forEach((m, i) => { const a = new THREE.Vector3(Math.cos(i * 2 + 1) * 1400, -120, Math.sin(i * 2 + 1) * 1400 - 600); const d = tw.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.material.opacity = 0.18 + 0.22 * Math.max(0, Math.sin(t * 1.4 + i * 2)); }); } };
};
// ---------- Kharak-Dûn: clima por profundidad ----------
FX.depthclimate = w => ({
  update() { const p = pp(w), y = G.player.where === 'inside' ? G.fly.pos.y : G.player.worldPos.y, depth = clamp((70 - y) / 200, 0, 1.3); w.fogMul = 1 + depth * 3.2; const f = w.scene.fog.color; f.lerp(new THREE.Color(0.1, 0.3, 0.3), clamp(depth * 0.8, 0, 0.85)); w.exposure *= (1 - 0.35 * clamp(depth, 0, 1)); w._depth = depth; if (depth > 0.9) once('deep', () => G.ui.toast('Fondo del cañón: la presión y el clima cambian por completo. El aire es denso y húmedo.', 5500)); },
  post(u) { const d = clamp(w._depth || 0, 0, 1); u.tint.value.set(1 - d * 0.15, 1 + d * 0.05, 1 + d * 0.1); }
});
// ---------- Aurelia / Harmonia: viento y música ----------
FX.wind = w => { let nt = 1; return { update(dt) { const P = G.player; nt -= dt; if (P.where === 'outside' && Math.hypot(P.vel.x, P.vel.z) > 1.5 && nt < 0) { nt = 0.5 + Math.random() * 0.9; A.play('chime', { f: pick(Math.random, [392, 440, 523, 587, 659]) }); } w.uWind.value = 1.1; } }; };
FX.acoustic = w => { let nt = 2; return { update(dt) { nt -= dt; if (nt < 0) { nt = 1.5 + Math.random() * 3; const sc = [261.6, 293.7, 329.6, 392, 440, 523.3]; A.play('chime', { f: pick(Math.random, sc) }); } w.uWind.value = 0.8; }, onShot() { setTimeout(() => A.play('shot'), 450); setTimeout(() => A.play('chime', { f: 392 }), 700); G.ui.subtitle('(el eco recorre el planeta…)', 2400); } };
};
// ---------- Crystallis: lluvias estacionales y espejo ----------
FX.mirror = w => {
  let t = 70, lvl = -6, raining = false; const orig = w.pcfg ? Object.assign({}, w.pcfg) : null; if (w.waterMesh) w.waterMesh.material.uniforms.uMirror.value = 1;
  return { update(dt) { t += dt; const cyc = t % 260, wantRain = cyc > 40 && cyc < 80; if (wantRain && !raining) { raining = true; G.ui.toast('Comienzan las lluvias estacionales sobre Crystallis…', 4500); if (w.pcfg) Object.assign(w.pcfg, { fall: -40, size: 1.2, a: 0.55, n: w.pcfg.n, wind: 3 }); A.wind(0.6); } if (!wantRain && raining) { raining = false; if (orig) Object.assign(w.pcfg, orig); G.ui.toast('Una fina capa de agua cubre todo el planeta: un espejo perfecto que refleja las estrellas.', 6000); }
    const wet = cyc > 60 && cyc < 235; lvl += ((wet ? 1.25 : -6) - lvl) * Math.min(1, dt * 0.4); w.mirrorWater = lvl > -3 ? lvl : null; } };
};
// ---------- Mycelia: sueños lúcidos compartidos ----------
FX.dream = w => {
  let t = 90, d = 0, on = false; const ov = $('dream');
  return { update(dt) { t += dt; const cyc = t % 170, want = cyc > 120 && cyc < 148; if (want && !on) { on = true; G.ui.toast('El aire sin filtro te adormece… sueños lúcidos compartidos.', 5000); A.play('dream'); G.bot.setEmotion('surprised', 4); G.bot.say('¿Tú también ves lo mismo que yo? Estamos soñando juntos…', 6000); } if (!want && on) { on = false; } d += ((on ? 1 : 0) - d) * Math.min(1, dt * 0.6); ov.style.opacity = d * 0.8; }, post(u) { u.dream.value = d; u.sat.value = 1.1 + d * 0.5; u.tint.value.set(1 + d * 0.1, 1 - d * 0.1, 1 + d * 0.2); } };
};
// ---------- Pyros-Delta: lluvia de meteoritos, también de día ----------
FX.meteors = w => {
  let nt = 4; const streaks = []; const light = new THREE.PointLight(0xffaa66, 0, 260, 2); w.scene.add(light); let lightT = 0;
  const mk = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3, 2), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })); const a = Math.random() * TAU, e = 0.3 + Math.random() * 0.9; const start = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(3200); const dir = new THREE.Vector3(Math.cos(a + 1.2 + Math.random()), -0.35, Math.sin(a + 1.2 + Math.random())).normalize(); m.scale.set(8, 420, 1); m.userData = { start, dir, life: 0 }; w.skyRoot.add(m); streaks.push(m); };
  return { update(dt) { nt -= dt; if (nt < 0) { nt = 4 + Math.random() * 7; const n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) setTimeout(mk, i * 250); if (Math.random() < 0.4) A.play('meteor'); if (Math.random() < 0.28) { const p = pp(w), a = Math.random() * TAU, d = 120 + Math.random() * 280, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = w.heightAt(x, z); setTimeout(() => { light.position.set(x, y + 6, z); lightT = 0.9; if (w.life) w.life.sparks.burst(new THREE.Vector3(x, y + 1, z), 0xffaa44, 70); setTimeout(() => A.play('boom'), d / 343 * 1000); G.fx.flash(1, 0.75, 0.4, clamp(0.18 - d / 2000, 0, 0.2)); }, 900); } }
    for (let i = streaks.length - 1; i >= 0; i--) { const m = streaks[i], u = m.userData; u.life += dt; m.position.copy(u.start).addScaledVector(u.dir, u.life * 1700); m.lookAt(m.parent.position.clone().add(new THREE.Vector3(0, 0, 0))); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u.dir.clone().negate().add(m.position.clone().normalize().multiplyScalar(0.0)).normalize()); m.material.opacity = Math.max(0, 1 - u.life / 1.1); if (u.life > 1.1) { w.skyRoot.remove(m); m.geometry.dispose(); m.material.dispose(); streaks.splice(i, 1); } }
    lightT = Math.max(0, lightT - dt); light.intensity = lightT * 90; } };
};
// ---------- Lumina: toda la luz proviene de los seres vivos ----------
FX.selflit = w => {
  const ls = [new THREE.PointLight(0x4affd0, 1.6, 40, 2), new THREE.PointLight(0xff4ad2, 1.3, 34, 2), new THREE.PointLight(0x7a8aff, 1.3, 34, 2)]; ls.forEach(l => w.scene.add(l));
  return { update(dt) { const p = pp(w), t = w.uTime.value; ls.forEach((l, i) => { l.position.set(p.x + Math.cos(t * 0.4 + i * 2.1) * 8, p.y + 3 + Math.sin(t * 0.7 + i) * 1.5, p.z + Math.sin(t * 0.35 + i * 2.1) * 8); l.intensity = (1.3 + Math.sin(t * 2 + i * 3) * 0.4); }); w.glowMat.color.setScalar(1.0 + 0.25 * Math.sin(t * 1.3)); } };
};
// ---------- Gravitas-Prime ----------
FX.heavy = w => ({ update() { if (G.player.where === 'outside') once('heavy', () => G.ui.toast('Gravedad 2.8 G: cada paso pesa. Caer desde más de 2 metros es letal.', 6000)); } });
// ---------- Chronos-Zero: el monolito que borra la memoria ----------
FX.monolith = w => {
  const sp = w.findSpawn(260, 160); const g = new THREE.Group(); const y = w.heightAt(sp.x, sp.z) + 9;
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.6, 15, 0.9), new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.08, metalness: 1, envMapIntensity: 2 })); body.castShadow = true; g.add(body);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(3.75, 15.15, 0.97), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.8, 2.2), wireframe: true, transparent: true, opacity: 0.35 })); g.add(edge); g.position.set(sp.x, y, sp.z); w.scene.add(g);
  const l = new THREE.PointLight(0xaac8ff, 3, 40, 2); l.position.set(0, 0, 3); g.add(l);
  w.interacts.push({ pos: g.position, r: 9, label: () => 'Tocar el monolito flotante', act: async () => { G.fx.flash(1, 1, 1, 1); A.play('warpend'); G.ui.toast('El monolito vibra… Un blanco. ¿Qué estabas haciendo?', 5000); if (G.dialogue) { /* limpia memoria de conversaciones */ } G.bot.setEmotion('think', 5); setTimeout(() => G.bot.say('¿Quién…? Ah, sí, soy R0-BOT. ¿Qué estábamos haciendo? Se me borró algo reciente.', 7000), 1200); G.ui.toast('Tu memoria reciente se desvanece. (Tus diálogos se reinician.)', 4000); document.querySelectorAll('.toast').forEach(t => t.remove()); } });
  return { update(dt) { g.rotation.y += dt * 0.12; g.position.y = y + Math.sin(w.uTime.value * 0.6) * 0.6; } };
};
// ---------- Zefiria: mareas ----------
FX.tides = w => { let last = 0; return { update(dt) { const lv = w.waterLevel, hi = lv > 15; if (hi !== w._hi) { w._hi = hi; if (G.player.where === 'outside') G.ui.toast(hi ? 'Marea alta: las islas se hunden hasta convertirse en bajíos.' : 'Marea baja: el mar descubre nuevos terrenos.', 4200); } } }; };
// ---------- Omega-Vortex ----------
FX.blackhole = w => ({ update() { w.glowMat.color.setScalar(1 + Math.sin(w.uTime.value * 0.5) * 0.1); once('omega', () => G.ui.toast('Dilatación temporal: una hora aquí equivale a siete años en el resto de la galaxia.', 6500)); } });
// ---------- Nébula-3 ----------
FX.rogue = w => ({ update() { once('rogue', () => G.ui.toast('No hay sol: este planeta vaga solo entre las estrellas. Enciende la linterna con L.', 5500)); } });
FX.aurora = w => ({ update() { w.skyU.uAurora.value = 1; } });
FX.cielo = w => ({ update(dt) { w.glowMat.color.setScalar(1 + 0.15 * Math.sin(w.uTime.value * 1.2)); } });

