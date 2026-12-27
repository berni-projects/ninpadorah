/* ============================================================
   NINPHADORAH — main.js
   Bucle principal, entrada, jugador, vuelo, aterrizaje,
   transiciones, hiper viaje, cámaras y renderizado.
   ============================================================ */
'use strict';

const Input = G.input = { keys: {}, pressed: {}, mdx: 0, mdy: 0, lmb: false, rmb: false, lmbP: false, rmbP: false, locked: false };
G.state = 'boot'; G.loc = 'space'; G.world = null; G.busy = false;
G.perm = {}; G.visited = {}; G.declined = {}; G.heldWorlds = {};
const F = G.fly = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: -0.19, pitch: 0, roll: 0, tyaw: -0.19, tpitch: 0, state: 'flying', boost: false, visible: true, t: 0, groundY: 0, warp: 0, shake: 0 };
const Pl = G.player = {
  where: 'inside', local: new THREE.Vector3(0.6, 0, 0.8), yaw: 0, pitch: 0, vel: new THREE.Vector3(), seated: false, suit: false, health: 100, sprinting: false,
  worldPos: new THREE.Vector3(), onGround: true, fallStart: 0, inWater: false, eyeH: 1.65, bob: 0, stepD: 0, lamp: false, vy: 0, wary: 0,
  weapon: { drawn: false, heat: 0, locked: 0, ads: 0, flash: 0, recoil: 0 }
};
const _qShip = new THREE.Quaternion(), _qLook = new THREE.Quaternion(), _eu = new THREE.Euler(0, 0, 0, 'YXZ'), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
let canvasEl = null, clock = new THREE.Clock(), gameTime = 0, tutStep = 0, lastBaseFov = 72;
const nextFrame = () => new Promise(r => requestAnimationFrame(r));
const sleepMs = ms => new Promise(r => setTimeout(r, ms));

// =====================================================================
// ENTRADA
// =====================================================================
function initInput() {
  canvasEl = G.post.renderer.domElement; G.post.renderer.domElement.preserveDrawingBuffer;
  window.addEventListener('keydown', e => {
    if (UI.arcadeOn) return;
    const typing = document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA');
    if (typing && document.activeElement.id !== 'sKey') { if (e.code === 'Escape') { G.dialogue && G.dialogue.close(); e.preventDefault(); } return; }
    if (typing) return;
    if (e.code === 'F1') { e.preventDefault(); $('help').classList.toggle('hidden'); return; }
    if (e.code === 'F2') { e.preventDefault(); document.body.classList.toggle('photo'); return; }
    if (e.code === 'Escape' && document.body.classList.contains('photo')) document.body.classList.remove('photo');
    if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
    if (!Input.keys[e.code]) Input.pressed[e.code] = true; Input.keys[e.code] = true;
  });
  window.addEventListener('keyup', e => { Input.keys[e.code] = false; });
  window.addEventListener('blur', () => { Input.keys = {}; });
  document.addEventListener('mousemove', e => { if (Input.locked) { Input.mdx += e.movementX; Input.mdy += e.movementY; } });
  document.addEventListener('mousedown', e => { if (!Input.locked) return; if (e.button === 0) { Input.lmb = true; Input.lmbP = true; } if (e.button === 2) { Input.rmb = true; Input.rmbP = true; } });
  document.addEventListener('mouseup', e => { if (e.button === 0) Input.lmb = false; if (e.button === 2) Input.rmb = false; });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerlockchange', () => {
    Input.locked = document.pointerLockElement === canvasEl;
    if (!Input.locked) { Input.lmb = Input.rmb = false; if (G.state === 'play' && !UI.dialogOpen && !UI.mapOpen && !UI.arcadeOn && !G.busy && !G.suppressPause) UI.pause(); }
  });
  canvasEl.addEventListener('click', () => { if (G.state === 'play' && !Input.locked && !UI.dialogOpen && !UI.mapOpen) G.requestLock(); });
  document.addEventListener('wheel', () => { });
}
G.requestLock = function () { if (G.state !== 'play' || UI.dialogOpen || UI.mapOpen || UI.arcadeOn) return; try { const p = canvasEl.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
const pressed = (c) => { if (Input.pressed[c]) { Input.pressed[c] = false; return true; } return false; };
const down = (c) => !!Input.keys[c];

// =====================================================================
// ARRANQUE
// =====================================================================
async function boot() {
  UI.initTitle(); UI.boot(0.05, 'INICIANDO MOTORES GRÁFICOS');
  await nextFrame();
  G.post.init($('game')); UI.boot(0.15, 'CALIBRANDO EL HIPERESPACIO'); await nextFrame();
  S.init(); G.post.setScenes({ base: S.scene, baseCam: S.cam }); UI.boot(0.4, 'GENERANDO 23 MUNDOS'); await nextFrame();
  Ship.build(); Ship.buildExterior(); UI.boot(0.65, 'ENSAMBLANDO LA NAVE'); await nextFrame();
  G.council.initSpace(); UI.boot(0.72, 'LEVANDO LA NAVE DEL CONSEJO'); await nextFrame(); G.clanShip.initSpace(); UI.boot(0.74, 'FORJANDO LA FORTALEZA SERTITNIEV'); await nextFrame();
  Bot.build(); Ship.group.add(Bot.obj); Bot.placeNear(0.5, 1, 1.2); buildGun(); buildEva(); UI.boot(0.85, 'DESPERTANDO A R0-BOT'); await nextFrame();
  G.onResize = (w, h) => { S.cam.aspect = w / h; S.cam.updateProjectionMatrix(); Ship.cam.aspect = w / h; Ship.cam.updateProjectionMatrix(); if (G.world) { G.world.cam.aspect = w / h; G.world.cam.updateProjectionMatrix(); } gun.cam.aspect = w / h; gun.cam.updateProjectionMatrix(); };
  initInput(); UI.initMap(); UI.initMenus(); G.dialogue && G.dialogue.init();
  // primera renderización para compilar shaders
  F.pos.set(0, 0, 0); G.fly.visible = true; updateCameras(0.016); S.update(0.016, S.cam.position, F.vel);
  G.post.setScenes({ base: S.scene, baseCam: S.cam, ship: Ship.scene, shipCam: Ship.cam }); G.post.render(0.016);
  UI.boot(1, 'LISTO'); $('bootmsg').textContent = 'TODO LISTO PARA EL VIAJE'; $('bootbar').style.opacity = 0.0;
  const b = $('btnStart'); b.disabled = false; b.textContent = 'Comenzar viaje'; b.onclick = async () => { b.disabled = true; A.init(); await UI.briefing(); Input.keys = {}; Input.pressed = {}; startGame(); };
  requestAnimationFrame(loop); debugRun().catch(e => console.error('DBG', e));
}
async function startGame(slot) {
  A.init(); A.vol.master = G.settings.vol; A.vol.music = G.settings.mus; A.setVolumes(); A.setMood(A.moods.menu);
  $('title').style.transition = 'opacity 1.4s'; $('title').style.opacity = 0; await sleepMs(1300); $('title').classList.add('hidden'); UI.stopTitle();
  $('hud').classList.remove('hidden');
  resetStart(); G.state = 'play'; A.setMood(A.moods.ship); A.setDrone([55, 82.4, 110], 0.05, 'sine'); UI.keysHelp();
  G.requestLock();
  if (slot != null) { await G.save.load(slot); return; }
  await sleepMs(900);
  UI.toast('Bienvenido a bordo de la NINPHADORAH.', 4200); setTimeout(() => UI.toast('Pulsa F1 en cualquier momento para ver los controles.', 4200), 1800);
  setTimeout(() => { Bot.setEmotion('happy', 3); Bot.say('¡Hola, viajero! Soy R0-BOT. Pulsa T para hablar conmigo. Para pilotar, entra a la Cabina (puerta al frente) y siéntate: tecla E.', 8000); }, 3200);
}
function resetStart() {
  if (G.cosmic) G.cosmic.reset(); if (G.war) G.war.reset(); G.loc = 'space'; G.world = null; F.pos.set(0, 0, 0); F.vel.set(0, 0, 0); F.yaw = F.tyaw = -Math.atan2(5000, 26000); F.pitch = F.tpitch = 0.03; F.roll = 0; F.state = 'flying';
  Pl.where = 'inside'; Pl.local.set(0.6, 0, 0.8); Pl.yaw = 0; Pl.pitch = 0; Pl.seated = false; Pl.suit = false; Pl.health = 100;
  Bot.attach('ship', Ship.group); Bot.placeNear(-0.6, 1, 1.4);
  G.post.setScenes({ base: S.scene, baseCam: S.cam, ship: Ship.scene, shipCam: Ship.cam });
}

// =====================================================================
// JUGADOR
// =====================================================================
Pl.heal = function (n) { Pl.health = Math.min(100, Pl.health + n); };
Pl.hurt = function (n, src) { if (Pl.health <= 0) return; Pl.health -= n; UI.damageFlash(); A.play('hit'); if (Pl.health <= 0) die(); };
async function die() {
  if (G.law && G.law.onPlayerDeath()) { Pl.health = Math.max(Pl.health, 1); return; }
  if (G.busy) return; G.busy = true; A.play('scream'); await UI.fade(1, 900, 'PIERDES EL CONOCIMIENTO…'); await sleepMs(900);
  Pl.health = 100; Pl.weapon.drawn = false;
  if (Pl.where === 'outside' && F.state === 'landed') { enterShipNow(); } else { Pl.where = 'inside'; }
  Pl.local.set(-6.5, 0, 0); Pl.yaw = -Math.PI / 2; Pl.pitch = 0; Pl.seated = false;
  await UI.fade(0, 900, ''); UI.toast('Despiertas en la esclusa de la nave. R0-BOT te cuida.', 4000); G.busy = false;
}
Pl.toggleSeat = function () {
  if (Pl.seated) { Pl.seated = false; Pl.local.set(Ship.seat.x, 0, Ship.seat.z + 1.15); A.play('click'); if (F.state === 'flying') UI.toast('Has dejado los mandos. La nave sigue su inercia.', 2600); }
  else { if (G.hyper) return; Pl.seated = true; Pl.local.set(Ship.seat.x, 0, Ship.seat.z + 0.05); Pl.yaw = 0; Pl.pitch = 0; A.play('ok'); UI.toast(F.state === 'flying' ? 'Mandos: Y avanzar · G/H lados · S frenar · SHIFT impulso · F aterrizar · M mapa' : 'Nave aterrizada. Pulsa F para despegar.', 5200); }
};
Pl.toggleSuit = function () {
  Pl.suit = !Pl.suit; A.play('suit'); UI.toast(Pl.suit ? 'Te pones el traje de astronauta. Ya puedes salir de la nave.' : 'Te quitas el traje de astronauta.', 3800);
  if (Pl.suit) { Bot.setEmotion('happy', 2); Bot.say('Te queda genial. Recuerda: para salir, la Esclusa está a la izquierda de la sala de estar.', 5500); }
};
// ---- EVA: paseo espacial con el traje (la nave queda a la deriva) ----
const eva = { scene: null, cam: null };
function buildEva() {
  eva.scene = new THREE.Scene(); eva.cam = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2500);
  eva.scene.environment = Ship.env; eva.sun = new THREE.DirectionalLight(0xfff2e0, 1.5); eva.scene.add(eva.sun); eva.scene.add(new THREE.HemisphereLight(0x8898c0, 0x101018, 0.18));
  eva.lamp = new THREE.SpotLight(0xfff4e0, 0, 120, 0.5, 0.45, 1.2); eva.scene.add(eva.lamp); eva.scene.add(eva.lamp.target);
}
Pl.eva = false; Pl.spos = new THREE.Vector3(); Pl.svel = new THREE.Vector3();
async function startEVA() {
  if (G.busy || G.hyper) return; G.busy = true; Ship.toggleDoor(Ship.hatch, true); A.play('door'); await UI.fade(1, 450);
  Pl.seated = false; F.vel.set(0, 0, 0); F.tyaw = F.yaw; F.tpitch = F.pitch;
  _eu.set(F.pitch, F.yaw, F.roll, 'YXZ'); _qShip.setFromEuler(_eu);
  Pl.spos.copy(F.pos).add(_v1.set(-17.5, 1.2, -4.5).applyQuaternion(_qShip)); Pl.svel.set(0, 0, 0);
  const d = _v2.subVectors(F.pos, Pl.spos); Pl.yaw = Math.atan2(-d.x, -d.z); Pl.pitch = Math.asin(clamp(d.y / d.length(), -1, 1));
  Pl.eva = true; Pl.where = 'outside'; Pl.weapon.drawn = false; Pl.onGround = false;
  eva.scene.add(Ship.ext); Ship.ext.visible = true; Bot.placeNear(-6.0, 1, 0.8);
  Ship.toggleDoor(Ship.hatch, false); await UI.fade(0, 650); G.busy = false;
  UI.toast('Paseo espacial · W A S D propulsores · ESPACIO subir · CTRL bajar · SHIFT impulso · E volver a la nave', 7000);
  if (!G.firstEva) { G.firstEva = true; Bot.say('Traje sellado: aire para horas. No te alejes demasiado, el cable de seguridad tiene límite.', 6500); }
}
async function endEVA() {
  if (G.busy) return; G.busy = true; A.play('door'); await UI.fade(1, 450);
  Pl.eva = false; Pl.where = 'inside'; Pl.local.set(-7.4, 0, 0); Pl.yaw = -Math.PI / 2; Pl.pitch = 0; Pl.svel.set(0, 0, 0);
  if (Ship.ext.parent) Ship.ext.parent.remove(Ship.ext);
  Bot.placeNear(-6.0, 1, 0.8); G.post.setScenes({ base: S.scene, baseCam: S.cam, ship: Ship.scene, shipCam: Ship.cam });
  await UI.fade(0, 500); G.busy = false;
}
function evaHatchDist() { _eu.set(F.pitch, F.yaw, F.roll, 'YXZ'); _qShip.setFromEuler(_eu); return Pl.spos.distanceTo(_v1.set(-10.9, 0.5, 0).applyQuaternion(_qShip).add(F.pos)); }
function updateEVA(dt) {
  const k = down, sens = 0.0022 * G.settings.sens;
  if (!G.dialogOpenLook) { Pl.yaw -= Input.mdx * sens; Pl.pitch = clamp(Pl.pitch - Input.mdy * sens, -1.5, 1.5); }
  Input.mdx = Input.mdy = 0;
  const sy = Math.sin(Pl.yaw), cy = Math.cos(Pl.yaw), sp = Math.sin(Pl.pitch), cp = Math.cos(Pl.pitch);
  const fwd = _v1.set(-sy * cp, sp, -cy * cp), right = _v2.set(cy, 0, -sy), up = _v3.set(0, 1, 0);
  const boost = k('ShiftLeft') || k('ShiftRight'), acc = boost ? 26 : 9, max = boost ? 34 : 10;
  let fx = 0, fz = 0, fy = 0; if (k('KeyW')) fz += 1; if (k('KeyS')) fz -= 1; if (k('KeyA')) fx -= 1; if (k('KeyD')) fx += 1; if (k('Space')) fy += 1; if (k('ControlLeft') || k('KeyC')) fy -= 1;
  const any = fx || fz || fy;
  if (any) { Pl.svel.addScaledVector(fwd, fz * acc * dt).addScaledVector(right, fx * acc * dt).addScaledVector(up, fy * acc * dt); } else Pl.svel.multiplyScalar(Math.exp(-dt * 0.9));
  const s = Pl.svel.length(); if (s > max) Pl.svel.multiplyScalar(lerp(1, max / s, Math.min(1, dt * 3)));
  Pl.spos.addScaledVector(Pl.svel, dt);
  // casco de la nave: sólido
  _eu.set(F.pitch, F.yaw, F.roll, 'YXZ'); _qShip.setFromEuler(_eu); const inv = _qShip.clone().invert();
  const l = _v1.copy(Pl.spos).sub(F.pos).applyQuaternion(inv);
  if (l.x > -11.6 && l.x < 11.6 && l.y > -1.6 && l.y < 4.6 && l.z > -15.2 && l.z < 9.4) {
    const m = [l.x + 11.6, 11.6 - l.x, l.y + 1.6, 4.6 - l.y, l.z + 15.2, 9.4 - l.z], i = m.indexOf(Math.min(...m));
    if (i === 0) l.x = -11.6; else if (i === 1) l.x = 11.6; else if (i === 2) l.y = -1.6; else if (i === 3) l.y = 4.6; else if (i === 4) l.z = -15.2; else l.z = 9.4;
    Pl.spos.copy(l).applyQuaternion(_qShip).add(F.pos); Pl.svel.multiplyScalar(0.3);
  }
  // cable de seguridad
  const dist = Pl.spos.distanceTo(F.pos);
  if (dist > 260) { const d = _v2.subVectors(F.pos, Pl.spos).normalize(); Pl.svel.addScaledVector(d, (dist - 260) * dt * 0.8); if (!Pl.cableMsg) { Pl.cableMsg = 1; UI.toast('El cable de seguridad te frena. Vuelve hacia la nave.', 3000); setTimeout(() => Pl.cableMsg = 0, 6000); } }
  Pl.sprinting = false; Pl.vel.set(0, 0, 0);
}
Pl.tryExit = function () {
  if (G.loc === 'space' && F.state === 'flying') {
    if (!Pl.suit) { UI.toast('Necesitas el traje de astronauta para salir al espacio. Está en la Habitación.', 3800); A.play('error'); Bot.say('Sin traje no puedes salir. Está en la habitación, junto al armario.', 4200); return; }
    startEVA(); return;
  }
  if (F.state !== 'landed') { UI.toast('No puedes salir de la nave mientras no hayas aterrizado.', 3800); A.play('error'); return; }
  if (G.world && (G.world.kind === 'council' || G.world.kind === 'clan')) { exitShip(); return; }
  if (!Pl.suit) { UI.toast('Necesitas el traje de astronauta. Está en la Habitación.', 3800); A.play('error'); Bot.say('El traje está en la habitación, junto al armario.', 4200); return; }
  exitShip();
};
async function exitShip() {
  if (G.busy) return; G.busy = true; Ship.toggleDoor(Ship.hatch, true); A.play('door'); await UI.fade(1, 450);
  const w = G.world, s = w.landedShip; const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  // posición de salida: local (-14.6, 0, 0) -> mundo
  const lx = -14.8, lz = 0; Pl.worldPos.set(s.x + lx * c + lz * sn, 0, s.z - lx * sn + lz * c); Pl.worldPos.y = w.groundY(Pl.worldPos.x, Pl.worldPos.z);
  Pl.where = 'outside'; Pl.yaw = s.yaw + Math.PI / 2; Pl.pitch = 0; Pl.vy = 0; Pl.vel.set(0, 0, 0); Pl.seated = false;
  Bot.attach('world', w.scene); Bot.placeNear(Pl.worldPos.x + 1.2, Pl.worldPos.y + 1.2, Pl.worldPos.z + 1);
  G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null });
  Ship.toggleDoor(Ship.hatch, false); G.social.onExitShip(); if (G.cart) G.cart.onExitShip();
  await UI.fade(0, 650); G.busy = false;
  if (!G.firstExit) { G.firstExit = true; Bot.say('Atmósfera analizada. Mejor no te quites el traje. Pulsa T cerca de alguien para hablar, y P para sacar el arma.', 7000); }
}
function enterShipNow() {
  const w = G.world; Pl.where = 'inside'; Pl.local.set(-7.4, 0, 0); Pl.yaw = -Math.PI / 2; Pl.pitch = 0; Pl.weapon.drawn = false;
  Bot.attach('ship', Ship.group); Bot.placeNear(-6.0, 1, 0.8);
  G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: Ship.scene, shipCam: Ship.cam });
  G.social.onEnterShip(); if (G.cart) G.cart.onEnterShip();
}
async function enterShip() {
  if (G.busy) return; G.busy = true; A.play('door'); await UI.fade(1, 450); enterShipNow(); await UI.fade(0, 500); G.busy = false;
}

// movimiento dentro de la nave
function stepSound(vol, f) { A.play('step', { vol, f }); }
function updateInside(dt) {
  const k = down, look = (Input.mdx || Input.mdy);
  const sens = 0.0022 * G.settings.sens * (Pl.weapon.ads ? 0.55 : 1);
  if (Pl.seated && F.state === 'flying' && !G.hyper) {
    F.tyaw -= Input.mdx * sens * 1.1; F.tpitch = clamp(F.tpitch - Input.mdy * sens * 1.1, -1.4, 1.4);
    Pl.yaw += ((Ship.lookYaw != null ? Ship.lookYaw : 0) - Pl.yaw) * Math.min(1, dt * 4); Pl.pitch += ((Ship.lookPitch != null ? Ship.lookPitch : 0.04) - Pl.pitch) * Math.min(1, dt * 4);
  } else if (!G.dialogOpenLook) {
    Pl.yaw -= Input.mdx * sens; Pl.pitch = clamp(Pl.pitch - Input.mdy * sens, -1.45, 1.45);
    if (Pl.seated) { Pl.yaw = clamp(Pl.yaw, -1.9, 1.9); Pl.pitch = clamp(Pl.pitch, -1.0, 0.9); }
  }
  Input.mdx = Input.mdy = 0;
  if (Pl.seated) { Pl.local.set(Ship.seat.x, 0, Ship.seat.z + 0.05); Pl.eyeH += (1.22 - Pl.eyeH) * Math.min(1, dt * 8); return; }
  Pl.eyeH += (1.65 - Pl.eyeH) * Math.min(1, dt * 8);
  let fx = 0, fz = 0; if (k('KeyW')) fz += 1; if (k('KeyS')) fz -= 1; if (k('KeyA')) fx -= 1; if (k('KeyD')) fx += 1;
  const sp = (k('ShiftLeft') || k('ShiftRight')) ? 4.6 : 2.7; Pl.sprinting = sp > 3;
  const len = Math.hypot(fx, fz) || 1; fx /= len; fz /= len;
  const sy = Math.sin(Pl.yaw), cy = Math.cos(Pl.yaw);
  const wx = (-sy * fz + cy * fx) * sp, wz = (-cy * fz - sy * fx) * sp;
  Pl.vel.x += (wx - Pl.vel.x) * Math.min(1, dt * 10); Pl.vel.z += (wz - Pl.vel.z) * Math.min(1, dt * 10);
  const nx = Pl.local.x + Pl.vel.x * dt, nz = Pl.local.z + Pl.vel.z * dt;
  const c = Ship.collide(nx, nz, 0.3); const moved = Math.hypot(c.x - Pl.local.x, c.z - Pl.local.z); Pl.local.x = c.x; Pl.local.z = c.z;
  Pl.stepD += moved; Pl.bob += moved * 2.4; if (Pl.stepD > 1.5) { Pl.stepD = 0; stepSound(Pl.sprinting ? 1.4 : 1, 900); }
}
function updateOutside(dt) {
  const w = G.world, grav = 9.8 * w.grav, k = down;
  const sens = 0.0022 * G.settings.sens * (Pl.weapon.ads ? 0.5 : 1);
  if (!G.dialogOpenLook) { Pl.yaw -= Input.mdx * sens; Pl.pitch = clamp(Pl.pitch - Input.mdy * sens, -1.45, 1.45); }
  Input.mdx = Input.mdy = 0;
  let fx = 0, fz = 0; if (!G.law.lockMove) { if (k('KeyW')) fz += 1; if (k('KeyS')) fz -= 1; if (k('KeyA')) fx -= 1; if (k('KeyD')) fx += 1; }
  const heavy = w.grav > 1.5, sprint = (k('ShiftLeft') || k('ShiftRight')) && !Pl.weapon.ads; Pl.sprinting = sprint;
  const wl = w.waterLevel, h = w.heightAt(Pl.worldPos.x, Pl.worldPos.z);
  const inWater = Pl.worldPos.y < wl - 0.2 && wl > -9000; Pl.inWater = inWater;
  let sp = (sprint ? 7.4 : 4.1) / Math.pow(w.grav, 0.45) * (inWater ? 0.55 : 1) * (Pl.weapon.ads ? 0.55 : 1) * (Pl.weapon.drawn ? 0.92 : 1) * (Pl.speedMul || 1);
  const len = Math.hypot(fx, fz) || 1; fx /= len; fz /= len;
  const sy = Math.sin(Pl.yaw), cy = Math.cos(Pl.yaw);
  let wx = (-sy * fz + cy * fx) * sp, wz = (-cy * fz - sy * fx) * sp;
  if (w.cfg.wind) { wx += 0.9; }
  Pl.vel.x += (wx - Pl.vel.x) * Math.min(1, dt * (Pl.onGround ? 9 : 2)); Pl.vel.z += (wz - Pl.vel.z) * Math.min(1, dt * (Pl.onGround ? 9 : 2));
  let nx = Pl.worldPos.x + Pl.vel.x * dt, nz = Pl.worldPos.z + Pl.vel.z * dt;
  const col = w.collide(nx, nz, 0.45); nx = col.x; nz = col.z;
  const nh = w.heightAt(nx, nz);
  if (Pl.onGround && nh - Pl.worldPos.y > 0.85 && !inWater) { nx = Pl.worldPos.x; nz = Pl.worldPos.z; Pl.vel.x = Pl.vel.z = 0; }
  const moved = Math.hypot(nx - Pl.worldPos.x, nz - Pl.worldPos.z); Pl.worldPos.x = nx; Pl.worldPos.z = nz;
  const gh = w.heightAt(nx, nz);
  // vertical
  if (inWater) {
    const target = wl - 1.0 + Math.sin(gameTime * 2) * 0.08; Pl.vy += (target - Pl.worldPos.y) * 6 * dt; Pl.vy *= Math.exp(-dt * 2.5);
    if (k('Space')) Pl.vy += 12 * dt; if (gh > Pl.worldPos.y - 0.2) { Pl.worldPos.y = Math.max(Pl.worldPos.y, gh); Pl.vy = Math.max(0, Pl.vy); }
    Pl.worldPos.y += Pl.vy * dt; Pl.onGround = false; Pl.fallStart = Pl.worldPos.y;
    if (moved > 0.01 && Math.random() < dt * 4) A.noiseBurst(0.25, 0.08, 'lowpass', 1200, 300);
  } else {
    if (Pl.onGround) {
      Pl.worldPos.y += (gh - Pl.worldPos.y) * Math.min(1, dt * 18);
      if (gh - Pl.worldPos.y < -0.6) { Pl.onGround = false; Pl.fallStart = Pl.worldPos.y; }
      if (k('Space') && !Pl.noJump) { Pl.vy = 4.4 / Math.pow(w.grav, 0.5) * (Pl.jumpMul || 1); Pl.onGround = false; Pl.fallStart = Pl.worldPos.y; A.play('jump'); }
    } else {
      Pl.vy -= grav * dt; Pl.worldPos.y += Pl.vy * dt;
      if (Pl.worldPos.y <= gh) {
        const fall = Pl.fallStart - gh; Pl.worldPos.y = gh; Pl.onGround = true; Pl.vy = 0; A.play('land');
        const lim = heavy ? 2.0 : 9.5; if (fall > lim) Pl.hurt(Math.min(100, (fall - lim) * (heavy ? 45 : 8)) * (G.war ? G.war.fallMul() : 1));
      }
    }
    Pl.noJump = false;
  }
  // lava
  if (w.lavaLevel > -9000 && Pl.worldPos.y < w.lavaLevel + 0.5 && gh < w.lavaLevel) { Pl.hurt(55 * dt * (G.war ? G.war.lavaMul() : 1)); if (!Pl.lavaMsg) { Pl.lavaMsg = 1; UI.toast('¡La lava te quema! Sal de ahí.', 2500); setTimeout(() => Pl.lavaMsg = 0, 5000); } }
  Pl.stepD += moved; Pl.bob += moved * 2.2;
  if (Pl.onGround && Pl.stepD > (sprint ? 2.0 : 1.55)) { Pl.stepD = 0; stepSound(sprint ? 1.2 : 0.9, w.cfg.mirror ? 2200 : w.def.id === 'chronos9' ? 400 : 700); }
  Pl.eyeH = 1.7;
}

// =====================================================================
// NAVE: vuelo
// =====================================================================
function flightUpdate(dt) {
  if (F.state === 'landed') { F.vel.set(0, 0, 0); return; }
  const inSpace = G.loc === 'space', k = down;
  const seated = Pl.seated && Pl.where === 'inside' && !G.busy && !G.hyper && F.state === 'flying';
  if (F.state === 'flying') {
    // orientación suavizada
    const dy = wrapAngle(F.tyaw - F.yaw); F.yaw += dy * Math.min(1, dt * 4.2); F.pitch += (F.tpitch - F.pitch) * Math.min(1, dt * 4.2);
    F.roll += (clamp(-dy * 0.8, -0.45, 0.45) - F.roll) * Math.min(1, dt * 3);
    if (!seated) F.tyaw = F.yaw;  // sin piloto, mantiene rumbo
    const sy = Math.sin(F.yaw), cy = Math.cos(F.yaw), sp = Math.sin(F.pitch), cp = Math.cos(F.pitch);
    const fwd = _v1.set(-sy * cp, sp, -cy * cp), right = _v2.set(cy, 0, -sy);
    const wm = G.war ? G.war.shipMul() : 1, base = (inSpace ? 650 : 95) * wm, boost = (inSpace ? 5200 : 420) * wm, accel = (inSpace ? 520 : 85) * wm;
    F.boost = seated && (k('ShiftLeft') || k('ShiftRight')) && k('KeyY');
    const maxS = F.boost ? boost : base;
    if (seated) {
      let thrust = 0; if (k('KeyY')) thrust = 1; if (k('KeyS')) { F.vel.multiplyScalar(Math.exp(-dt * 2.6)); }
      if (thrust) { F.vel.addScaledVector(fwd, accel * (F.boost ? 6 : 1) * dt); }
      let side = 0; if (k('KeyG')) side -= 1; if (k('KeyH')) side += 1; if (side) F.vel.addScaledVector(right, side * accel * 0.7 * dt);
      if (k('Space') && !inSpace) F.vel.y += accel * 0.5 * dt; if ((k('ControlLeft')) && !inSpace) F.vel.y -= accel * 0.5 * dt;
    }
    const spd = F.vel.length(); if (spd > maxS) F.vel.multiplyScalar(lerp(1, maxS / spd, Math.min(1, dt * (F.boost ? 1 : 2.2))));
    F.vel.multiplyScalar(Math.exp(-dt * (inSpace ? (seated && k('KeyY') ? 0.02 : 0.28) : 0.9)));
    F.pos.addScaledVector(F.vel, dt);
    A.engine(clamp(F.vel.length() / maxS, 0.05, 1) * (seated && k('KeyY') ? 1 : 0.4), F.boost);
    if (!inSpace) {
      const w = G.world, gy = w.groundY(F.pos.x, F.pos.z), min = gy + 3.4 + 1.9;
      if (F.pos.y < min) { F.pos.y = min; if (F.vel.y < 0) F.vel.y *= -0.1; F.shake = 0.3; }
      const top = w.cfg.ceiling || 4800; if (F.pos.y > top - 600) { UI.warnBig('SALIENDO DE LA ATMÓSFERA'); } else if (!G.hyper) UI.warnBig(G.warnKeep || '');
      if (F.pos.y > top && !G.busy) leaveWorldToSpace();
    }
  } else if (F.state === 'landing') {
    const LD = F.landDur || 3.6; F.t += dt; const k0 = smooth(0, 1, F.t / LD);
    F.pos.y = lerp(F.landFrom, F.landTo, k0 * k0 * (3 - 2 * k0)); if (F.landXZ) { const ks = k0 * k0 * (3 - 2 * k0); F.pos.x = lerp(F.landXZ.x0, F.landXZ.x, ks); F.pos.z = lerp(F.landXZ.z0, F.landXZ.z, ks); F.vel.multiplyScalar(Math.exp(-dt * 4)); F.pos.y = Math.max(F.pos.y, G.world.groundY(F.pos.x, F.pos.z) + 1.9 + 14 * (1 - k0)); } else { F.pos.x += F.vel.x * dt; F.pos.z += F.vel.z * dt; F.vel.multiplyScalar(Math.exp(-dt * 1.8)); }
    F.pitch += (0 - F.pitch) * Math.min(1, dt * 3); F.roll += (0 - F.roll) * Math.min(1, dt * 3); F.tyaw = F.yaw; F.tpitch = 0; F.shake = (1 - k0) * 0.15;
    A.engine(0.5 * (1 - k0) + 0.1, false);
    if (F.t >= LD) { F.state = 'landed'; F.landDur = 0; F.landXZ = null; F.vel.set(0, 0, 0); F.pos.y = F.landTo; F.shake = 0; A.play('land_ship'); A.engine(0, false); G.world.addLandedShip(F.pos.clone(), F.yaw); G.world.interacts = G.world.interacts || []; UI.toast('Nave aterrizada. Para salir: Habitación → traje → Esclusa. F para despegar.', 5600); if (!G.landedTold) { G.landedTold = true; Bot.say('Aterrizaje perfecto. El traje está en la habitación. La esclusa, a la izquierda de la sala.', 6500); } }
  } else if (F.state === 'takeoff') {
    F.t += dt; const k0 = clamp(F.t / 4, 0, 1); F.pos.y = F.landFrom + (30 * k0 * k0); F.shake = 0.1 + k0 * 0.1; A.engine(0.8, false);
    if (F.t >= 4) { F.state = 'flying'; const sy = Math.sin(F.yaw), cy = Math.cos(F.yaw); F.vel.set(-sy * 30, 4, -cy * 30); A.engine(0.5, false); }
  }
  F.shake *= Math.exp(-dt * 1.5);
}
function tryLandOrTakeoff() {
  if (Pl.where !== 'inside' || G.busy || G.hyper) return;
  if (G.world && G.world.kind === 'council' && F.state === 'landed') { G.law.requestUndock(); return; }
  if (G.world && G.world.kind === 'clan' && F.state === 'landed') { if (G.cart && !G.cart.canTakeOff()) return; G.clanInt.requestUndock(); return; }
  if (F.state === 'landed') { if (G.cart && !G.cart.canTakeOff()) return; takeOff(); return; }
  if (F.state !== 'flying') return;
  if (G.loc === 'space') { UI.toast('No hay suelo firme: el aterrizaje solo funciona dentro de un planeta.', 4200); A.play('error'); Bot.setEmotion('think', 2); Bot.say('Estamos en pleno espacio. Para aterrizar tienes que entrar primero en un planeta.', 5000); return; }
  const w = G.world, h = w.heightAt(F.pos.x, F.pos.z), alt = F.pos.y - (Math.max(h, w.waterLevel)) - 1.9;
  if (alt > 160) { UI.toast('Demasiado alto para aterrizar. Desciende (apunta hacia abajo con el ratón).', 4200); A.play('error'); return; }
  // zona de aterrizaje: si aquí no hay suelo firme (agua, lava, abismo) o hay una aldea, el piloto automático busca la más cercana
  let tx = F.pos.x, tz = F.pos.z, th = h, moved = false;
  const okSpot = (x, z) => w.isFirm(x, z, 9) && !w.villageNear(x, z, 75);
  if (!okSpot(tx, tz)) {
    let found = null;
    for (let rad = 40; rad <= 4000 && !found; rad += 40) { const n = Math.max(8, Math.floor(rad / 16)); for (let i = 0; i < n; i++) { const a = i / n * TAU + rad * 0.37, x = F.pos.x + Math.cos(a) * rad, z = F.pos.z + Math.sin(a) * rad; if (okSpot(x, z)) { found = { x, z }; break; } } }
    if (!found) { for (let rad = 40; rad <= 6000 && !found; rad += 60) { const n = Math.max(8, Math.floor(rad / 20)); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = F.pos.x + Math.cos(a) * rad, z = F.pos.z + Math.sin(a) * rad; const hh = w.heightAt(x, z); if (hh > w.maxWater + 0.3 && hh > w.lavaLevel + 1 && !w.villageNear(x, z, 75)) { found = { x, z }; break; } } } }
    if (found) { tx = found.x; tz = found.z; th = w.heightAt(tx, tz); moved = true; }
    else { UI.toast('No se encuentra ninguna zona de aterrizaje en este mundo.', 4200); A.play('error'); return; }
  }
  F.landXZ = moved ? { x: tx, z: tz, x0: F.pos.x, z0: F.pos.z } : null; F.landDur = moved ? clamp(3.6 + Math.hypot(tx - F.pos.x, tz - F.pos.z) / 110, 3.6, 40) : 3.6;
  F.state = 'landing'; F.t = 0; F.landFrom = F.pos.y; F.landTo = th + 1.9; F.vel.multiplyScalar(0.4); A.play('click'); UI.toast(moved ? 'Piloto automático: buscando zona de aterrizaje segura…' : 'Iniciando aterrizaje…', 2600);
}
function takeOff() {
  const w = G.world; if (Pl.where !== 'inside') return; w.removeLandedShip(); F.state = 'takeoff'; F.t = 0; F.landFrom = F.pos.y; A.play('warpend'); UI.toast('Despegando…', 2000);
}

// =====================================================================
// ESPACIO: prompts, barreras, límite
// =====================================================================
function spaceLogic(dt) {
  G.council.spaceLogic(dt); G.clanShip.spaceLogic(dt);
  if (G.hyper || G.busy || G.council.docking || G.clanShip.docking) return;
  let blocked = false;
  for (const p of PLANETS) {
    const to = _v3.subVectors(p.pos, F.pos), d = to.length(), dir = to.multiplyScalar(1 / d), prompt = p.R * 2.15;
    if (d < p.R * 3.6 === false) { if (G.declined[p.id] && d > p.R * 3.6) delete G.declined[p.id]; continue; }
    const closing = F.vel.dot(dir);
    if (UI.promptOpen && UI.promptPlanet === p) {
      F.vel.multiplyScalar(Math.exp(-dt * 3.2)); if (d < p.R * 1.7) F.pos.addScaledVector(dir, -(p.R * 1.7 - d) * Math.min(1, dt * 4)); blocked = true;
      if (d > prompt * 1.35) { UI.hidePrompt(); }
    } else if (!UI.promptOpen && !G.declined[p.id] && d < prompt && (closing > 12 || d < p.R * 1.8) && F.state === 'flying') {
      UI.showPrompt(p);
    } else if (G.declined[p.id] && d < prompt * 0.96) {
      // barrera: empujar hacia afuera
      const over = prompt * 0.96 - d; F.pos.addScaledVector(dir, -over * Math.min(1, dt * 3)); if (closing > 0) F.vel.addScaledVector(dir, -closing * Math.min(1, dt * 5)); G.warnKeep = ''; if (!p._warned) { p._warned = 1; UI.toast('Campo de seguridad activado: rechazaste la entrada a ' + p.name + '.', 3200); setTimeout(() => p._warned = 0, 6000); }
    }
    if (p.twinPos) { const dt2 = F.pos.distanceTo(p.twinPos); if (dt2 < p.twinR * 1.45) { const o = _v1.subVectors(F.pos, p.twinPos).normalize(); F.pos.copy(p.twinPos).addScaledVector(o, p.twinR * 1.45); F.vel.multiplyScalar(0.5); if (!p._twWarned) { p._twWarned = 1; UI.toast('Mundo hermano de Orbis-Gemina: acceso restringido.', 3000); setTimeout(() => p._twWarned = 0, 8000); } } }
  }
  if (S.bh) { const d = F.pos.distanceTo(S.bh.pos); if (d < 12000) { const o = _v1.subVectors(F.pos, S.bh.pos).normalize(); F.pos.copy(S.bh.pos).addScaledVector(o, Math.max(d, 11000)); F.vel.addScaledVector(o, 30); if (!S._bhW) { S._bhW = 1; UI.toast('⚠ HORIZONTE DE SUCESOS: la gravedad es letal. Aléjate.', 4200); setTimeout(() => S._bhW = 0, 8000); } } }
  // límite del espacio
  const r = F.pos.length();
  if (r > SPACE_LIMIT * 0.9 && r <= SPACE_LIMIT) UI.warnBig('ABANDONANDO EL ESPACIO CONOCIDO');
  else if (r <= SPACE_LIMIT * 0.9 && G.loc === 'space') { if (!UI.promptOpen) UI.warnBig(''); }
  if (r > SPACE_LIMIT && !G.busy) { UI.warnBig(''); enterLiminal(); }
}

// =====================================================================
// TRANSICIONES
// =====================================================================
async function enterWorld(def, kind, opts) {
  G.busy = true; UI.hidePrompt(); UI.warnBig(''); A.play('warpend'); if (Pl.where === 'outside' && G.loc === 'space' && G.cosmic && G.cosmic.on) { Pl.eva = false; Pl.where = 'inside'; } else if (Pl.where === 'outside') { Pl.weapon.drawn = false; enterShipNow(); }
  await UI.fade(1, 900, kind === 'planet' ? 'ENTRANDO EN ' + def.name.toUpperCase() : def.name.toUpperCase());
  if (G.world) { G.world.dispose(); G.world = null; }
  const w = kind === 'liminal' ? G.makeLiminal() : new G.World(def, kind); G.world = w; if (G.dims && G.dims.setup) G.dims.setup(w);
  w.firstFrames = 12; w.cam.aspect = window.innerWidth / window.innerHeight; w.cam.updateProjectionMatrix();
  G.loc = 'world'; F.visible = true; Pl.where = 'inside';
  const sp = (opts && opts.spawn) || w.findSpawn(0, 0);
  F.pos.set(sp.x, sp.y + (opts && opts.alt != null ? opts.alt : 260), sp.z); F.vel.set(0, 0, 0); F.yaw = F.tyaw = Math.random() * TAU; F.pitch = F.tpitch = -0.12; F.roll = 0;
  F.state = 'flying'; G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: Ship.scene, shipCam: Ship.cam });
  if (!(opts && opts.keepVel)) F.vel.set(-Math.sin(F.yaw) * 40, 0, -Math.cos(F.yaw) * 40);
  w.setFocus(F.pos); w.requestChunks(F.pos.x, F.pos.z, 260);
  let guard = 0; while ((w.buildQueue.length > 0) && guard++ < 400) { w.processQueue(30); if (guard % 3 === 0) await nextFrame(); }
  UI.setTop(def.name.toUpperCase(), def.tipo || '', '');
  if (def.cfg) { A.setMood(A.moodForPlanet(def)); } if (kind === 'dimension' || kind === 'liminal') A.setMood(A.moods[def.id] || A.moods.liminal);
  if (G.fx) G.fx.attach(w); if (G.Life) w.life = new G.Life(w);
  applyWorldPost(w);
  if (opts && opts.restore) opts.restore(w);
  Bot.setEmotion('surprised', 2);
  await UI.fade(0, 1100, ''); G.busy = false;
  if (kind === 'planet') G.visited[def.id] = true;
  if (kind === 'planet' && !(opts && opts.quiet)) { setTimeout(() => { if (G.world === w) { Bot.setEmotion('happy', 3); Bot.say(`${def.name}: ${def.tipo}. ${def.esp}`, 9000); } }, 1800); }
  if (opts && opts.then) opts.then(w);
}
G.enterPlanet = function (p) { enterWorld(p, 'planet'); };
G.travelToDimension = function (id) {
  const d = DIM_BY_ID[id]; if (!d) return; if (!ENTITIES.every(e => G.perm[e.id]) && !(G.cosmic && G.cosmic.on)) { UI.toast('Las entidades aún no te han dado su permiso.', 3000); return; }
  if (G.world && G.world.kind === 'liminal') { A.play('portal'); }
  enterWorld(Object.assign({ cfg: G.dims.cfgFor(id) }, d), 'dimension', { alt: 220 });
};
async function enterLiminal() {
  if (G.busy) return; G.busy = true; UI.hidePrompt(); A.play('portal'); UI.toast('Has cruzado el límite del espacio conocido…', 3000);
  await UI.fade(1, 1400, '. . .'); await sleepMs(300); G.busy = false;
  const w = await enterWorldLiminal();
}
async function enterWorldLiminal(restore) {
  const def = { id: 'liminal', name: 'LIMINAL SPACE', tipo: 'Lo que hay más allá', cfg: {} };
  G.busy = true; if (G.world) { G.world.dispose(); G.world = null; }
  const w = G.makeLiminal(); G.world = w; G.loc = 'world'; w.cam.aspect = window.innerWidth / window.innerHeight; w.cam.updateProjectionMatrix();
  F.pos.set(0, w.groundLevel + 1.9, 0); F.vel.set(0, 0, 0); F.yaw = F.tyaw = 0; F.pitch = F.tpitch = 0; F.roll = 0; F.state = 'landed'; Pl.where = 'inside'; Pl.seated = false; Pl.local.set(0, 0, 1.5);
  w.addLandedShip(F.pos.clone(), F.yaw); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: Ship.scene, shipCam: Ship.cam });
  Bot.attach('ship', Ship.group); Bot.placeNear(0.8, 1, 2);
  w.setFocus(F.pos); if (G.fx) G.fx.attach(w); if (G.Life) w.life = new G.Life(w); A.setMood(A.moods.liminal); A.setDrone([130.8, 196, 261.6], 0.06, 'sine'); applyWorldPost(w);
  UI.setTop('LIMINAL SPACE', 'Un lugar completamente blanco', ''); Bot.setEmotion('sad', 6);
  if (restore) restore(w);
  await UI.fade(0, restore ? 900 : 1800, ''); G.busy = false; G.visited.liminal = true;
  if (restore) return w;
  Bot.say('…Mis mapas están en blanco. No sé dónde estamos. No me gusta esto.', 7000);
  setTimeout(() => UI.toast('Sal de la nave con el traje. Habla con las entidades pulsando T.', 5200), 2500);
}
G.returnToLiminal = function () { if (G.world && G.world.kind === 'dimension') { G.busy = true; UI.fade(1, 900, 'REGRESANDO…').then(() => enterWorldLiminal()); } };
async function leaveWorldToSpace() {
  if (G.busy || !G.world) return; G.busy = true; const w = G.world, def = w.def; A.play('warp');
  await UI.fade(1, 900, 'SALIENDO AL ESPACIO');
  if (Pl.where === 'outside') enterShipNow();
  w.dispose(); G.world = null; G.loc = 'space'; F.visible = true; Pl.seated = Pl.seated && true;
  if (w.kind === 'planet') { const dir = def.pos.clone().normalize(); if (dir.lengthSq() < 0.1) dir.set(0, 0, 1); F.pos.copy(def.pos).addScaledVector(dir, def.R * 3.0); G.declined[def.id] = true; F.yaw = F.tyaw = Math.atan2(F.pos.x - def.pos.x, F.pos.z - def.pos.z) + Math.PI; }
  else if (w.kind === 'council') { G.council.undock(); }
  else if (w.kind === 'clan') { G.clanShip.undock(); }
  else { const a = Math.random() * TAU; F.pos.set(Math.cos(a) * SPACE_LIMIT * 0.8, 0, Math.sin(a) * SPACE_LIMIT * 0.8); F.yaw = F.tyaw = Math.atan2(-F.pos.x, -F.pos.z) + Math.PI; }
  if (w.kind !== 'council' && w.kind !== 'clan') { F.pitch = F.tpitch = 0; F.vel.set(0, 0, 0); } F.state = 'flying'; S.sunDirU.value.copy(SUN_DIR);
  G.post.setScenes({ base: S.scene, baseCam: S.cam, ship: Ship.scene, shipCam: Ship.cam }); A.setMood(A.moods.space); A.setDrone([55, 82.4, 110], 0.05, 'sine'); A.wind(0);
  Bot.attach('ship', Ship.group); applySpacePost(); UI.setTop('', '', ''); UI.warnBig('');
  await UI.fade(0, 1200, ''); G.busy = false;
}
G.leaveWorldToSpace = leaveWorldToSpace;
async function enterPlanetFromPrompt() { const p = UI.promptPlanet; if (!p) return; if (p === G.council.body) { G.council.accept(); return; } if (p === G.clanShip.body) { G.clanShip.accept(); return; } UI.hidePrompt(); G.enterPlanet(p); }
function declinePrompt() { const p = UI.promptPlanet; if (!p) return; G.declined[p.id] = true; UI.hidePrompt(); A.play('close'); UI.toast('Entrada cancelada. La nave no se acercará más a ' + p.name + '.', 3200); }

// ---- hiper viaje ----
G.hyperTravel = async function (p) {
  if (G.busy || G.hyper) return;
  if (G.world && G.world.kind === 'council' && (G.law.lockdown || G.law.jailed() || G.law.trialOn)) { UI.toast('No puedes partir ahora: el Consejo no lo permite.', 3000); return; }
  if (G.loc === 'world') { await leaveWorldToSpace(); G.law.onUndocked(); }
  G.law.onHyperStart();
  const start = F.pos.clone(), dir = new THREE.Vector3().subVectors(p.pos, F.pos), dist = dir.length(); dir.normalize();
  const end = p.pos.clone().addScaledVector(dir, -(p.R * 3.4)); const yawT = Math.atan2(-dir.x, -dir.z), pitchT = Math.asin(clamp(dir.y, -1, 1));
  G.hyper = { t: 0, start, end, dur: clamp(2.6 + dist / 160000, 3, 5.5), yaw: yawT, pitch: pitchT, target: p, ysYaw0: F.yaw }; Pl.seated = Pl.seated; UI.hidePrompt();
  A.play('warp'); UI.toast('HIPER VIAJE → ' + p.name.toUpperCase(), 3500); F.vel.set(0, 0, 0); F.state = 'flying';
};
function hyperUpdate(dt) {
  const h = G.hyper; h.t += dt; const u = h.t / h.dur;
  F.yaw += wrapAngle(h.yaw - F.yaw) * Math.min(1, dt * 3); F.tyaw = F.yaw; F.pitch += (h.pitch - F.pitch) * Math.min(1, dt * 3); F.tpitch = F.pitch;
  const spool = smooth(0, 0.22, u), out = 1 - smooth(0.82, 1.0, u), k = smooth(0.2, 0.86, u);
  F.warp = spool * out; F.pos.copy(h.start).lerp(h.end, k); F.vel.copy(h.end).sub(h.start).multiplyScalar((k * (1 - k)) * 4 / h.dur * 0.5 * spool);
  A.engine(0.6 * F.warp, true); F.shake = 0.15 * F.warp;
  if (u >= 1) { G.hyper = null; F.warp = 0; F.vel.set(0, 0, 0); G.declined[h.target.id] = false; A.play('warpend'); Bot.setEmotion('surprised', 2); Bot.say('Hemos llegado a ' + h.target.name + '. ¡Qué belleza!', 4500); }
}
G.perm = G.perm || {};

// =====================================================================
// ARMA (primera persona)
// =====================================================================
let gun = G.gun = {};
function buildGun() {
  gun.scene = new THREE.Scene(); gun.cam = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.01, 10); gun.scene.add(gun.cam);
  gun.scene.add(new THREE.HemisphereLight(0xbfd6ff, 0x302820, 0.7)); const dl = new THREE.DirectionalLight(0xffffff, 1.1); dl.position.set(1, 2, 1); gun.scene.add(dl);
  gun.scene.environment = Ship.env;
  const g = new THREE.Group(); gun.group = g;
  const mb = new THREE.MeshStandardMaterial({ color: 0x59606c, roughness: 0.38, metalness: 0.85 }), md = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.45, metalness: 0.6 }), mo = new THREE.MeshStandardMaterial({ color: 0xff6a10, roughness: 0.5, metalness: 0.3 });
  const glow = new THREE.MeshStandardMaterial({ color: 0, emissive: 0x4ae0ff, emissiveIntensity: 3 }); gun.glowMat = glow;
  const add = (geo, m, x, y, z, rx) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; g.add(o); return o; };
  add(new THREE.BoxGeometry(0.05, 0.075, 0.26), mb, 0, 0, 0); add(new THREE.BoxGeometry(0.052, 0.03, 0.2), md, 0, 0.05, -0.02);
  add(new THREE.CylinderGeometry(0.014, 0.018, 0.18, 12), md, 0, 0.004, -0.2, Math.PI / 2); add(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 12), glow, 0, 0.004, -0.1, Math.PI / 2);
  add(new THREE.BoxGeometry(0.04, 0.1, 0.05), md, 0, -0.08, 0.07, 0.25); add(new THREE.BoxGeometry(0.045, 0.012, 0.12), mo, 0, 0.03, 0.02);
  add(new THREE.SphereGeometry(0.014, 8, 6), glow, 0, 0.045, 0.06);
  const mf = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 4, 5), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); mf.position.set(0, 0.004, -0.32); g.add(mf); gun.flash = mf;
  // manos (guantes del traje)
  const glove = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.6 }); const hand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.1), glove); hand.position.set(0, -0.09, 0.06); g.add(hand);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.4, 10), glove); arm.position.set(0.02, -0.14, 0.26); arm.rotation.x = 1.1; g.add(arm);
  gun.scene.add(g); g.visible = false;
}
function updateGun(dt) {
  const w = Pl.weapon, W = G.world;
  const want = Pl.weapon.drawn && Pl.where === 'outside'; gun.group.visible = want;
  if (!want) { w.ads = 0; return; }
  w.ads += ((Input.rmb ? 1 : 0) - w.ads) * Math.min(1, dt * 11); w.heat = Math.max(0, w.heat - dt * (w.locked > 0 ? 0.28 : 0.4)); w.locked = Math.max(0, w.locked - dt); w.recoil *= Math.exp(-dt * 12); w.flash *= Math.exp(-dt * 25);
  const bobx = Math.sin(Pl.bob) * 0.006 * (1 - w.ads), boby = Math.abs(Math.cos(Pl.bob)) * 0.006 * (1 - w.ads);
  const px = lerp(0.2, 0.0, w.ads) + bobx, py = lerp(-0.17, -0.1, w.ads) + boby, pz = lerp(-0.34, -0.26, w.ads) + w.recoil * 0.05;
  gun.group.position.set(px, py, pz); gun.group.rotation.x = w.recoil * 0.12; gun.flash.material.opacity = clamp(w.flash, 0, 1); gun.glowMat.emissiveIntensity = 2.4 + w.heat * 5;
  gun.glowMat.emissive.setRGB(0.3 + w.heat * 0.9, 0.85 - w.heat * 0.5, 1.0 - w.heat * 0.8); if (Pl.hsGlow) Pl.hsGlow(gun);
  if (Input.lmb && w.locked <= 0 && !UI.dialogOpen) { if (!w._cool || performance.now() - w._cool > 135 / (Pl.rofMul || 1)) { w._cool = performance.now(); fireGun(); } }
  gun.cam.fov = lastBaseFov; gun.cam.updateProjectionMatrix();
}
const tracers = [];
function fireGun() {
  const w = Pl.weapon, W = G.world; if (!W) return;
  if (Pl.hsFire && Pl.hsFire()) return;   // hipersoldado: armas especiales del traje
  w.heat += 0.085 * (Pl.heatMul != null ? Pl.heatMul : 1); w.flash = 1; w.recoil = 1; A.play('shot'); if (W.cfg.fx === 'acoustic') setTimeout(() => A.play('chime', { f: 330 }), 220);
  if (w.heat >= 1) { w.locked = 1.6; w.heat = 1; A.play('overheat'); UI.toast('¡Arma sobrecalentada!', 1500); }
  Pl.pitch += 0.012 * (1 - w.ads * 0.5); Pl.yaw += (Math.random() - 0.5) * 0.004;
  const cam = W.cam; const origin = cam.position.clone(), dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
  dir.x += (Math.random() - 0.5) * 0.012 * (1 - w.ads * 0.8); dir.y += (Math.random() - 0.5) * 0.012 * (1 - w.ads * 0.8); dir.normalize();
  let hit = W.life ? W.life.raycast(origin, dir, 260) : null; let dist = hit ? hit.t : 260;
  // terreno
  const tHit = rayTerrain(W, origin, dir, dist); if (tHit != null && tHit < dist) { dist = tHit; hit = { t: tHit, kind: 'terrain' }; }
  const point = origin.clone().addScaledVector(dir, dist);
  const start = origin.clone().addScaledVector(dir, 0.6).add(new THREE.Vector3(0.18, -0.13, 0).applyQuaternion(cam.quaternion)); spawnTracer(W, start, point);
  if (W.life && W.life.sparks) W.life.sparks.burst(point, hit && hit.kind !== 'terrain' ? 0xff8a4a : 0x9ae8ff, hit && hit.kind !== 'terrain' ? 18 : 10);
  if (hit && hit.kind !== 'terrain') { A.play('hit'); W.life.damage(hit.ref, 26 * (Pl.dmgMul || 1), hit.kind); if (Pl.hsHit) Pl.hsHit(hit); }
  else if (W.fxm && W.fxm.onShot) W.fxm.onShot(point);
  if (W.life && W.life.alarm) W.life.alarm(origin, 40);
}
function rayTerrain(W, o, d, maxD) {
  let t = 1; const step = 1.5; let prev = false;
  for (; t < maxD; t += step * (1 + t / 60)) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; const gh = Math.max(W.heightAt(x, z), W.waterLevel); if (y < gh) { return t - 0.5; } }
  return null;
}
function spawnTracer(W, a, b) {
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]); const m = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(1.5, 3, 4), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
  W.scene.add(m); tracers.push({ m, life: 0.09, scene: W.scene });
}

// =====================================================================
// INTERACCIÓN
// =====================================================================
let curInteract = null, curTalk = null;
function findInteract() {
  curInteract = null; const list = []; let eye;
  if (Pl.where === 'inside') {
    eye = _v1.set(Pl.local.x, Pl.local.y + Pl.eyeH, Pl.local.z); const dir = _v2.set(-Math.sin(Pl.yaw) * Math.cos(Pl.pitch), Math.sin(Pl.pitch), -Math.cos(Pl.yaw) * Math.cos(Pl.pitch));
    let best = 1e9;
    for (const it of Ship.interact) {
      if (Pl.seated && it.id !== 'seat' && !it.seated) continue;
      if (it.id === 'suit' && false) continue;
      const to = _v3.subVectors(it.pos, eye), d = to.length(); if (d > it.r) continue;
      const dotv = to.normalize().dot(dir); const ok = dotv > (it.id === 'seat' ? 0.1 : 0.62) || d < 0.9; if (!ok) continue;
      const score = d - dotv * 1.2; if (score < best) { best = score; curInteract = it; }
    }
  } else if (Pl.eva) {
    if (!G.busy && evaHatchDist() < 7) curInteract = { id: 'ship', label: () => 'Entrar en la nave', act: () => endEVA() };
  } else if (G.world) {
    eye = G.world.cam.position; const dir = _v2.set(0, 0, -1).applyQuaternion(G.world.cam.quaternion); let best = 1e9;
    for (const it of (G.world.interacts || [])) { if (it.enabled && !it.enabled()) continue; const to = _v3.subVectors(it.pos, eye), d = to.length(); if (d > it.r) continue; const dotv = to.normalize().dot(dir); if (dotv < 0.35 && d > 2.5) continue; const score = d - dotv; if (score < best) { best = score; curInteract = it; } }
    if (!curInteract && G.cart) curInteract = G.cart.interactCart();
    if (!curInteract && G.world.landedShip) { const s = G.world.landedShip, c = Math.cos(s.yaw), sn = Math.sin(s.yaw), lx = -13.2; const hx = s.x + lx * c, hz = s.z - lx * sn; if (Math.hypot(Pl.worldPos.x - hx, Pl.worldPos.z - hz) < 5.5) curInteract = { id: 'ship', label: () => 'Entrar en la nave', act: () => enterShip() }; }
    if (!curInteract && G.cart) curInteract = G.cart.interactHarvest();
  }
  const hint = curInteract && !G.busy ? `<span class="kbd">E</span> ${curInteract.label()}` : '';
  UI.hint(hint && !UI.dialogOpen ? hint : '');
}
function findTalk() {
  curTalk = G.dialogue ? G.dialogue.findTarget() : null;
  UI.talkHint(curTalk && !UI.dialogOpen && !G.busy ? `<span class="kbd">T</span> Hablar con <b>${curTalk.name}</b>${G.dialogue.nearN > 2 ? ` <small>(+${G.dialogue.nearN - 1} cerca: elegir)</small>` : ''}` : '');
}

// =====================================================================
// CÁMARAS
// =====================================================================
function updateCameras(dt) {
  const base = G.loc === 'space' ? S.cam : (G.world ? G.world.cam : S.cam);
  let fov = (G.loc === 'space' ? 72 : 75) + F.warp * 55; if (Pl.weapon.ads > 0.01 && Pl.where === 'outside') fov = lerp(fov, 42, Pl.weapon.ads);
  if (Pl.sprinting && Pl.where === 'outside') fov += 4; lastBaseFov = fov;
  if (Pl.where === 'inside') {
    _eu.set(F.pitch, F.yaw, F.state === 'flying' || F.state === 'landing' ? F.roll : 0, 'YXZ'); _qShip.setFromEuler(_eu);
    const shake = F.shake * 0.05; const bobY = Pl.seated ? 0 : Math.sin(Pl.bob * 2) * 0.012 * Math.min(1, Math.hypot(Pl.vel.x, Pl.vel.z) / 3);
    const eyeL = _v1.set(Pl.local.x + (Math.random() - 0.5) * shake, Pl.local.y + Pl.eyeH + bobY + (Math.random() - 0.5) * shake, Pl.local.z);
    _eu.set(Pl.pitch, Pl.yaw, 0, 'YXZ'); _qLook.setFromEuler(_eu);
    Ship.cam.position.copy(eyeL); Ship.cam.quaternion.copy(_qLook); Ship.cam.fov = fov; Ship.cam.updateProjectionMatrix();
    base.position.copy(eyeL).applyQuaternion(_qShip).add(F.pos); base.quaternion.copy(_qShip).multiply(_qLook); base.fov = fov; base.updateProjectionMatrix();
    // sol del interior
    const sd = G.loc === 'space' ? SUN_DIR : (G.world ? G.world.sunDir : SUN_DIR);
    const ld = _v2.copy(sd).applyQuaternion(_qShip.clone().invert()); Ship.sun.position.copy(ld).multiplyScalar(30); Ship.sun.target.position.set(0, 0, 0);
    const day = G.loc === 'space' ? 1 : (G.world ? clamp(G.world.sun.intensity / 2.5, 0, 1) : 1);
    Ship.sun.intensity = (G.loc === 'space' ? 1.3 : 1.1 * day * (G.world && G.world.cfg.dark ? 0.1 : 1)); Ship.sun.color.copy(G.loc === 'world' && G.world ? G.world.sun.color : new THREE.Color(1, 0.95, 0.88));
    if (G.world && G.world.kind === 'liminal') { Ship.sun.intensity = 1.5; Ship.hemi.intensity = 0.8; } else Ship.hemi.intensity = 0.26;
    G.shipQuat = _qShip;
  } else if (Pl.eva) {
    _eu.set(Pl.pitch, Pl.yaw, 0, 'YXZ'); _qLook.setFromEuler(_eu); _eu.set(F.pitch, F.yaw, F.roll, 'YXZ'); _qShip.setFromEuler(_eu);
    S.cam.position.copy(Pl.spos); S.cam.quaternion.copy(_qLook); S.cam.fov = fov; S.cam.updateProjectionMatrix();
    eva.cam.quaternion.copy(_qLook); eva.cam.fov = fov; eva.cam.aspect = S.cam.aspect; eva.cam.updateProjectionMatrix();
    Ship.ext.position.copy(F.pos).sub(Pl.spos); Ship.ext.quaternion.copy(_qShip); eva.sun.position.copy(SUN_DIR).multiplyScalar(100);
  } else {
    const w = G.world; const cam = w.cam; const eye = Pl.worldPos.y + Pl.eyeH + (Pl.onGround ? Math.sin(Pl.bob * 2) * 0.03 * Math.min(1, Math.hypot(Pl.vel.x, Pl.vel.z) / 4) : 0);
    cam.position.set(Pl.worldPos.x, eye, Pl.worldPos.z); _eu.set(Pl.pitch, Pl.yaw, 0, 'YXZ'); cam.quaternion.setFromEuler(_eu); cam.fov = fov; cam.updateProjectionMatrix();
  }
}

// =====================================================================
// POST-PROCESADO por ubicación
// =====================================================================
function applySpacePost() { const u = G.post.u; G.post.bloom.strength = 0.32; G.post.bloom.threshold = 1.0; G.post.bloom.radius = 0.55; u.exposure.value = 1.0; u.tint.value.set(1, 1, 1); u.glitch.value = 0; u.scan.value = 0; u.dream.value = 0; u.vig.value = 0.42; u.grain.value = 0.03; u.sat.value = 1.1; }
function applyWorldPost(w) {
  const u = G.post.u, c = w.cfg; G.post.bloom.strength = c.dark ? 0.8 : 0.4; G.post.bloom.threshold = c.dark ? 0.6 : 1.0; G.post.bloom.radius = 0.6; u.exposure.value = 1.0; u.tint.value.set(1, 1, 1); u.glitch.value = 0; u.scan.value = 0; u.dream.value = 0; u.grain.value = 0.035; u.sat.value = 1.1; u.vig.value = 0.45;
  if (w.def.id === 'g88') { u.scan.value = 1.0; }
  if (w.kind === 'liminal') { G.post.bloom.strength = 0.04; u.exposure.value = 0.85; u.vig.value = 0.2; }
  if (w.kind === 'council' || w.kind === 'clan') { G.post.bloom.strength = 0.4; G.post.bloom.threshold = 1.1; G.post.bloom.radius = 0.6; u.exposure.value = 0.95; u.vig.value = 0.4; u.grain.value = 0.025; }
}

// =====================================================================
// HUD (info superior)
// =====================================================================
function updateHud(dt) {
  const w = G.world;
  if (w && G.loc === 'world') {
    const px = Pl.where === 'inside' ? F.pos.x : Pl.worldPos.x, pz = Pl.where === 'inside' ? F.pos.z : Pl.worldPos.z;
    let sub = w.def.tipo || '';
    $('tiName').textContent = w.def.name.toUpperCase(); $('tiSub').textContent = sub;
    let small = 'HORA LOCAL ' + UI.clockStr() + (w.cfg.grav && w.grav !== 1 ? ' · GRAVEDAD ' + w.grav.toFixed(2) + 'G' : '');
    if (w.cfg.blackhole) small += ' · GALAXIA: +' + Math.floor(w.gameHours() * 7 / 24 * 365 / 365 * 1) + ' años';
    $('tiSmall').textContent = small;
  } else if (G.loc === 'space') { $('tiName').textContent = ''; $('tiSub').textContent = ''; $('tiSmall').textContent = ''; }
  UI.updateBars(); UI.updateFlightHud(); UI.updateMarkers();
  $('hud').classList.toggle('nosuit', !Pl.suit);
  const ch = $('crosshair'); ch.className = Pl.weapon.drawn && Pl.where === 'outside' ? (Pl.weapon.ads > 0.5 ? 'gun ads' : 'gun') : '';
  $('helmet').classList.toggle('hidden', !(Pl.suit && Pl.where === 'outside' && !(G.world && (G.world.kind === 'council' || G.world.kind === 'clan'))));
  ch.style.display = (UI.dialogOpen || G.busy) ? 'none' : '';
}

// =====================================================================
// BUCLE
// =====================================================================
function loop() {
  requestAnimationFrame(loop);
  let dt = Math.min(clock.getDelta(), 0.05); if (G.noFade) dt = 0.1; gameTime += dt;
  if (G.state === 'play') update(dt); else if (G.state === 'boot' || G.state === 'paused') idle(dt);
  // limpiar trazadores
  for (let i = tracers.length - 1; i >= 0; i--) { const t = tracers[i]; t.life -= dt; t.m.material.opacity = Math.max(0, t.life / 0.09); if (t.life <= 0) { t.scene.remove(t.m); t.m.geometry.dispose(); t.m.material.dispose(); tracers.splice(i, 1); } }
  G.post.render(dt);
}
function idle(dt) {
  // menú: la nave vuela suavemente por el espacio como telón de fondo
  if (G.state === 'boot') { F.yaw += dt * 0.01; updateCameras(dt); S.update(dt, S.cam.position, F.vel); Ship.update(dt, gameTime); Bot.update(dt, gameTime); }
  Input.mdx = Input.mdy = 0; Input.pressed = {};
}
function update(dt) {
  if (G.busy) { Input.mdx = Input.mdy = 0; }
  // ---- teclas de acción ----
  if (!G.busy && !UI.arcadeOn) {
    if (UI.mapOpen) { if (pressed('KeyM') || pressed('Escape')) UI.closeMap(); }
    else if (UI.dialogOpen) { /* diálogo gestiona sus teclas */ Input.pressed = {}; }
    else {
      if (UI.promptOpen) { if (pressed('Enter') || pressed('NumpadEnter')) enterPlanetFromPrompt(); else if (pressed('KeyN') || pressed('Backspace')) declinePrompt(); }
      if (pressed('KeyM') && (Pl.where === 'inside' || (G.cosmic && G.cosmic.on && !G.cosmic.S.inc))) UI.openMap(); else if (pressed('KeyM')) { UI.toast('El mapa solo está disponible desde la nave.', 2400); }
      if (pressed('KeyO') && G.cosmic && G.cosmic.on) G.cosmic.toggleMenu();
      if (pressed('KeyF')) tryLandOrTakeoff();
      if (pressed('KeyC') && G.cart && !(G.cosmic && G.cosmic.on) && !Pl.eva && !(Pl.where === 'inside' && Pl.seated)) G.cart.openPanel();
      if (pressed('KeyE')) { if (curInteract && !G.busy) curInteract.act(); }
      if (pressed('KeyT')) { const nearAll = G.dialogue.gather(); if (G.dialogue.shouldPick(nearAll)) G.dialogue.openPicker(nearAll); else if (curTalk) G.dialogue.open(curTalk); else if (G.law && G.law.talk()) { } else if (Pl.where === 'inside' && Bot.obj.position.distanceTo(_v1.set(Pl.local.x, 0.9, Pl.local.z)) < 12) G.dialogue.open(G.dialogue.botTarget()); else UI.toast('No hay nadie cerca con quien hablar.', 1800); }
      if (G.cosmic && G.cosmic.on) { pressed('KeyP'); /* sin armas */ } else if (pressed('KeyP')) { if (Pl.eva) UI.toast('No puedes usar el arma en el vacío.', 2000); else if (Pl.where === 'outside') { Pl.weapon.drawn = !Pl.weapon.drawn; A.play('draw'); } else UI.toast('Dentro de la nave no puedes sacar el arma.', 2200); }
      if (pressed('KeyL')) { if (!Pl.suit) UI.toast('La linterna está en el traje: póntelo primero (Habitación).', 2600); else { Pl.lamp = !Pl.lamp; A.play('click'); UI.toast(Pl.lamp ? 'Linterna del traje: ENCENDIDA' : 'Linterna del traje: apagada', 1400); } }
    }
  }
  Input.pressed = {};
  // ---- jugador ----
  if (!G.busy && !UI.dialogOpen && !UI.mapOpen && !UI.arcadeOn) {
    if (Pl.where === 'inside') updateInside(dt); else if (Pl.eva) { if (G.cosmic && G.cosmic.on) G.cosmic.fly(dt); else updateEVA(dt); } else if (G.world) { if (G.cosmic && G.cosmic.on) G.cosmic.walk(dt); else updateOutside(dt); }
  } else { Input.mdx = Input.mdy = 0; if (Pl.where === 'outside' && G.world && !UI.mapOpen) { /* gravedad cuando está ocupado */ } }
  // ---- nave ----
  if (G.hyper) hyperUpdate(dt); else if (!(G.cosmic && G.cosmic.on && G.loc === 'space' && Pl.eva) && (G.loc === 'space' || (G.world && G.world.kind !== 'liminal') || (G.world && G.world.kind === 'liminal'))) flightUpdate(dt);
  if (G.loc === 'space') spaceLogic(dt);
  if (G.shipWeap) G.shipWeap.update(dt);
  if (G.cart) G.cart.update(dt);
  // ---- cámaras / mundo ----
  updateCameras(dt);
  if (eva.lamp) { const on = Pl.eva && Pl.suit && Pl.lamp; eva.lamp.intensity = on ? 40 : 0; if (on) { const c = eva.cam; eva.lamp.position.copy(c.position); const d = _v1.set(0, 0, -1).applyQuaternion(c.quaternion); eva.lamp.target.position.copy(c.position).addScaledVector(d, 10); eva.lamp.target.updateMatrixWorld(); } }
  G.council.updateSpace(dt); G.clanShip.updateSpace(dt);
  if (G.loc === 'space') {
    S.update(dt, S.cam.position, Pl.eva ? Pl.svel : F.vel);
    const bl = G.post.u; bl.exposure.value += (1.0 - bl.exposure.value) * Math.min(1, dt * 2);
  } else if (G.world) {
    const w = G.world; const focus = Pl.where === 'inside' ? F.pos : Pl.worldPos; w.setFocus(focus);
    w.update(dt, focus, Pl.where === 'inside' ? Math.max(0, F.pos.y - w.groundY(F.pos.x, F.pos.z)) : 0);
    G.post.u.exposure.value += ((w.kind === 'liminal' ? 0.85 : w.exposure) - G.post.u.exposure.value) * Math.min(1, dt * 1.5);
    // linterna
    const dark = w.cfg.dark || w.sunAlt < -0.05; const lampOn = Pl.where === 'outside' && Pl.suit && Pl.lamp;
    w.lamp.intensity = lampOn ? (dark ? 26 : 14) : 0; if (lampOn) { const cam = w.cam; w.lamp.position.copy(cam.position); const d = _v1.set(0, 0, -1).applyQuaternion(cam.quaternion); w.lamp.target.position.copy(cam.position).addScaledVector(d, 10); w.lamp.target.updateMatrixWorld(); }
    // ambiente sonoro
    A.wind(Pl.where === 'outside' ? clamp(0.1 + (w.cfg.wind || 0) / 60 + (w.def.id === 'borealis' ? 0.3 : 0), 0, 0.9) : 0.0);
    if (w.cfg.fx === 'blackhole' || w.cfg.fx === 'dream' || w.cfg.fx === 'timestorm') { }
    // fuera: rampas, hotspots de nave
    if (Pl.where === 'outside') { if (Pl.worldPos.distanceTo(F.pos) > 99999) { } }
  }
  if (Pl.where === 'inside') { Ship.update(dt, gameTime); }
  Bot.update(dt, gameTime);
  G.social.update(dt);
  G.law.update(dt); if (G.war) G.war.update(dt);
  updateGun(dt);
  if (!G.busy) { findInteract(); findTalk(); }
  updateHud(dt);
  G.dialogue && G.dialogue.update(dt);
  tutorial(dt);
  // nodos de planetas cercanos para el radar de la cabina
  G.nearPlanets = G.loc === 'space' ? PLANETS.map(p => { const d = p.pos.clone().sub(F.pos); const ca = Math.cos(-F.yaw), sa = Math.sin(-F.yaw); const lx = d.x * ca - d.z * sa, lz = d.x * sa + d.z * ca; const m = 160000; return { x: lx / m, y: lz / m }; }) : [];
  // escena base
  const pst = G.post;
  pst.base.scene = G.loc === 'space' ? S.scene : (G.world ? G.world.scene : S.scene); pst.base.camera = G.loc === 'space' ? S.cam : (G.world ? G.world.cam : S.cam);
  pst.ship.scene = Pl.where === 'inside' && !G.dbgNoShip ? Ship.scene : null;
  if (Pl.eva) { pst.fp.scene = eva.scene; pst.fp.camera = eva.cam; } else { pst.fp.scene = Pl.weapon.drawn && Pl.where === 'outside' ? gun.scene : null; pst.fp.camera = gun.cam; }
  // efectos de post en vuelo
  const u = pst.u; u.warp.value = F.warp; u.aberr.value = 0.0012 + F.warp * 0.004 + (Pl.weapon.heat > 0.7 ? 0.001 : 0);
  if (G.world && G.world.fxm && G.world.fxm.post) G.world.fxm.post(u, dt);
  if (u.flash.value.w > 0) u.flash.value.w = Math.max(0, u.flash.value.w - dt * 0.8); if (G.cosmic) G.cosmic.update(dt);
}
G.dialogOpenLook = false;

// =====================================================================
// TUTORIAL (pistas suaves)
// =====================================================================
function tutorial(dt) {
  if (G.tutOff || G.busy) return; G.tutT = (G.tutT || 0) + dt; if (G.tutT < 6) return;
  const st = tutStep;
  if (st === 0 && Pl.where === 'inside') { UI.toast('Camina con W A S D. Pulsa E junto a las puertas para abrirlas.', 6000); tutStep = 1; G.tutT = 0; }
  else if (st === 1 && Ship.doorByName('Cabina').target) { tutStep = 2; G.tutT = 4; }
  else if (st === 1 && G.tutT > 30) { UI.toast('La puerta de la Cabina está al frente de la sala de estar. Acércate y pulsa E.', 5000); G.tutT = 0; }
  else if (st === 2 && Pl.seated) { tutStep = 3; G.tutT = 3; UI.toast('Sentado en el asiento: Y avanza, el ratón dirige, M abre el mapa.', 6000); }
  else if (st === 2 && G.tutT > 14) { UI.toast('Siéntate en el asiento del piloto con E para controlar la nave.', 5000); G.tutT = 0; }
  else if (st === 3 && F.vel.length() > 120) { tutStep = 4; G.tutT = 0; }
  else if (st === 4 && G.loc === 'space' && G.tutT > 10) { UI.toast('Apunta a un planeta y acércate: la nave te preguntará si quieres entrar.', 6500); tutStep = 5; G.tutT = 0; }
}

// =====================================================================
// ---- depuración por URL: #auto,seat,planet=id,land,... ----
async function waitGame(s) { const t0 = gameTime; while (gameTime - t0 < s) await nextFrame(); }
async function debugRun() {
  const cmds = location.hash.replace('#', '').split(',').filter(Boolean); if (!cmds.includes('auto')) return;
  A.init(); $('title').classList.add('hidden'); UI.stopTitle(); $('hud').classList.remove('hidden'); resetStart(); G.state = 'play'; G.tutOff = true; UI.keysHelp();
  await runCmds(cmds);
}
G.runCmds = runCmds;
async function runCmds(cmds) {
  for (const c of cmds) {
    const [k, v] = c.split('='); console.log('DBGCMD', c, Math.round(performance.now()), Math.round(gameTime * 10) / 10);
    if (k === 'village') { const w = G.world; let best = null, bd = 1e12; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const vv = w.villageAt(i, j); if (vv) { const dd = Math.hypot(vv.cx, vv.cz); if (dd < bd) { bd = dd; best = vv; } } } console.log('DBGVILLAGE', best ? [Math.round(best.cx), Math.round(best.cz), best.blds.length].join(',') : 'none'); if (best) { const h = +v || 55; F.pos.set(best.cx + 40, best.h + h, best.cz + 80); F.yaw = F.tyaw = 0.45; F.pitch = F.tpitch = -0.35; F.vel.set(0, 0, 0); G.dbgVillage = best; await waitGame(3); } }
    if (k === 'tovillage') { const b = G.dbgVillage; Pl.worldPos.set(b.cx + 12, 0, b.cz + 10); Pl.worldPos.y = G.world.groundY(Pl.worldPos.x, Pl.worldPos.z); Pl.yaw = Math.atan2(-12, -10) + Math.PI; Pl.pitch = 0; }    if (k === 'out') { const w = G.world; Pl.suit = true; Pl.where = 'outside'; Pl.onGround = true; Bot.attach('world', w.scene); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null }); Pl.worldPos.set(F.pos.x, w.groundY(F.pos.x, F.pos.z), F.pos.z); }
    if (k === 'look') { const a = v.split('/').map(Number); Pl.yaw = a[0]; Pl.pitch = a[1]; }    if (k === 'talk') { const w = G.world; let tg = null; if (v === 'bot') tg = G.dialogue.botTarget(); else if (v === 'npc') { const l = w.life.talkables().filter(x => x.kind === 'npc').sort((a, b) => a.pos.distanceTo(w.cam.position) - b.pos.distanceTo(w.cam.position)); tg = l[0]; if (tg) { Pl.worldPos.set(tg.ref.pos.x + 3.2, tg.ref.pos.y, tg.ref.pos.z); Pl.yaw = Math.PI / 2; Pl.pitch = 0.05; } } else if (v === 'entity') { tg = w.entities[0] && { kind: 'entity', name: w.entities[0].def.name, ref: w.entities[0], pos: w.entities[0].group.position }; } console.log('DBGTALK', tg ? tg.name : 'none', w.life ? w.life.npcs.length : -1); if (tg) G.dialogue.open(tg); }
    if (k === 'say') { await waitGame(1); const D = G.dialogue; await D.submit(decodeURIComponent(v)); await waitGame(4); console.log('DBGSAY', document.getElementById('dText').textContent); }    if (k === 'approach') { const p = PLANET_BY_ID[v]; const dir = new THREE.Vector3(0.2, 0.05, 1).normalize(); F.pos.copy(p.pos).addScaledVector(dir, p.R * 2.17); F.yaw = F.tyaw = 0.2; F.pitch = F.tpitch = -0.05; F.vel.set(-0.2 * 120, -6, -120); await waitGame(2); console.log('DBGPROMPT', UI.promptOpen, UI.promptPlanet && UI.promptPlanet.name, Math.round(F.vel.length())); }
    if (k === 'press') { Input.pressed[v] = true; await waitGame(0.5); }
    if (k === 'pos') { const w = G.world; console.log('DBGPOS', Pl.worldPos.x.toFixed(1), Pl.worldPos.y.toFixed(1), Pl.worldPos.z.toFixed(1), 'h', w.heightAt(Pl.worldPos.x, Pl.worldPos.z).toFixed(1), 'chunks', w.chunks.size, 'npcs', w.life.npcs.length, 'cre', w.life.creatures.length, 'cam', w.cam.position.y.toFixed(1), 'calls', G.post.renderer ? G.post.renderer.info.render.calls : '?', 'tris', G.post.renderer ? G.post.renderer.info.render.triangles : '?', 'camrot', w.cam.rotation.x.toFixed(2), w.cam.rotation.y.toFixed(2), 'wl', w.waterLevel, 'maxW', w.maxWater, 'vh', (w.villageNear(Pl.worldPos.x, Pl.worldPos.z, 200) || {}).h, 'time', w.time.toFixed(1)); }
    if (k === 'nan') { const w = G.world; w.life.creatures.forEach(c => { if (!isFinite(c.pos.x + c.pos.y + c.pos.z) || !isFinite(c.mesh.scale.x)) console.log('DBGNAN cre', c.def.k, c.pos.x, c.pos.y, c.pos.z); }); w.life.npcs.forEach(n => { if (!isFinite(n.pos.x + n.pos.y + n.pos.z)) console.log('DBGNAN npc', n.role, n.pos.x, n.pos.y); }); const kinds = {}; w.life.creatures.forEach(c => kinds[c.def.k] = (kinds[c.def.k] || 0) + 1); console.log('DBGKINDS', JSON.stringify(kinds)); }
    if (k === 'landat') { const w = G.world, a = v.split('/').map(Number); F.pos.set(a[0], w.groundY(a[0], a[1]) + 40, a[1]); F.vel.set(0, 0, 0); F.pitch = F.tpitch = 0; w.setFocus(F.pos); await waitGame(2); tryLandOrTakeoff(); console.log('DBGLAND start', F.state, F.landDur, 'firm', w.isFirm(a[0], a[1], 9)); await waitGame((F.landDur || 4) + 1); console.log('DBGLAND end', F.state, F.pos.x.toFixed(0), F.pos.z.toFixed(0), 'firm', w.isFirm(F.pos.x, F.pos.z, 9), 'h', w.heightAt(F.pos.x, F.pos.z).toFixed(1), 'wl', w.waterLevel); }
    if (k === 'eva') { await startEVA(); console.log('DBGEVA', Pl.eva, Pl.where, Pl.spos.x.toFixed(1), Pl.spos.y.toFixed(1), Pl.spos.z.toFixed(1), 'F', F.pos.x.toFixed(1), F.pos.y.toFixed(1), F.pos.z.toFixed(1)); }
    if (k === 'warvillage') { const w = G.world; let best = null, bd = 1e12; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const vv = w.villageAt(i, j); if (vv && (G.social.isWarrior(vv, w.def.id) !== (v === 'peace'))) { const dd = Math.hypot(vv.cx, vv.cz); if (dd < bd) { bd = dd; best = vv; } } } console.log('DBGWARV', best ? [Math.round(best.cx), Math.round(best.cz)].join(',') : 'none'); if (best) { F.pos.set(best.cx + 40, best.h + 55, best.cz + 80); F.yaw = F.tyaw = 0.45; F.pitch = F.tpitch = -0.35; F.vel.set(0, 0, 0); G.dbgVillage = best; } }
    if (k === 'simsoc') { const w = G.world; for (let i = 0; i < (+v || 5) * 20; i++) { w.life.update(0.05); G.social.update(0.05); } }
    if (k === 'hitnpc') { const life = G.world.life; let b = null, bd = 1e9; for (const n of life.npcs) { if (n.dead || n.inside) continue; const d = Math.hypot(n.pos.x - Pl.worldPos.x, n.pos.z - Pl.worldPos.z); if (d < bd) { bd = d; b = n; } } if (b) { life.damage(b, 5, 'npc'); console.log('DBGHIT', b.name, b.role, b.warrior, bd.toFixed(1)); } }
    if (k === 'soclog') { const life = G.world.life; const ch = life.npcs.filter(n => n.chasing).length; const roles = {}; life.npcs.forEach(n => roles[n.role] = (roles[n.role] || 0) + 1); console.log('DBGSOC', 'hp', Pl.health, 'chasers', ch, 'npcs', life.npcs.length, JSON.stringify(roles), 'alerts', Object.keys(G.social.alert).length, 'fol', G.social.followers.length, 'crew', G.social.crew.length, 'gifts', G.social.gifts); }
    if (k === 'socboard') { const life = G.world.life; let b = null, bd = 1e9; for (const n of life.npcs) { if (n.dead || n.inside || n.fol) continue; const d = Math.hypot(n.pos.x - Pl.worldPos.x, n.pos.z - Pl.worldPos.z); if (d < bd) { bd = d; b = n; } } if (b) { G.social.addFollower(b); const ok = G.social.board(b); console.log('DBGBOARD', b.name, b.role, ok, 'crew', G.social.crew.length, Object.keys(G.social.crewObjs).length); } }
    if (k === 'goin') { enterShipNow(); Pl.local.set(0.2, 0, -0.4); Pl.yaw = Math.PI; Pl.pitch = -0.05; G.fly.state = G.fly.state === 'landed' ? 'landed' : 'flying'; Ship.update(0.05, gameTime); G.social.update(0.1); console.log('DBGGOIN', Pl.where, Object.values(G.social.crewObjs).map(o => o.name + '@' + o.pos.x.toFixed(1) + ',' + o.pos.z.toFixed(1)).join(' ')); }
    if (k === 'soctalk') { const life = G.world.life; let b = null, bd = 1e9; for (const n of life.npcs) { if (n.dead || n.inside) continue; const d = Math.hypot(n.pos.x - Pl.worldPos.x, n.pos.z - Pl.worldPos.z); if (d < bd) { bd = d; b = n; } } if (b) { const acts = G.social.actions(b).map(a => a.id).join('/'); const res = []; for (const id of (v || 'gift/gift/follow').split('/')) { const r = G.social.act(b, id); res.push(id + ':' + r.text.slice(0, 40)); } console.log('DBGTALK', b.name, b.role, b.pers, 'acts', acts, '|', res.join(' | '), 'fol', !!b.fol, 'rel', G.social.rel[b.id]); } }
    if (k === 'landed') { const w = G.world; const sp = w.findSpawn(0, 0); F.pos.set(sp.x, w.groundY(sp.x, sp.z) + 1.9, sp.z); F.vel.set(0, 0, 0); F.state = 'landed'; w.addLandedShip(F.pos.clone(), F.yaw); }
    if (k === 'noship') G.dbgNoShip = true;
    if (k === 'sleep') await sleepMs(+v || 1000);
    if (k === 'lmb') Input.lmb = (+v !== 0);
    if (k === 'undock') { await G.law.requestUndock(); console.log('DBGUNDOCK', G.loc, F.state, F.pos.x.toFixed(0), F.pos.y.toFixed(0), F.pos.z.toFixed(0), 'yaw', F.yaw.toFixed(2), 'busy', G.busy, 'lvl', G.law.wantedLevel()); }
    if (k === 'dockapproach') { const bay = G.council.bayWorld(); F.pos.copy(bay).add(new THREE.Vector3(0, 0, -(+v || 3000))); F.yaw = F.tyaw = Math.PI; F.pitch = F.tpitch = 0; F.vel.set(0, 0, 230); F.state = 'flying'; }
    if (k === 'promptlog') console.log('DBGPROMPT', UI.promptOpen, UI.promptPlanet && UI.promptPlanet.name, 'dock', !!G.council.docking, 'loc', G.loc, 'pos', F.pos.x.toFixed(0), F.pos.y.toFixed(0), F.pos.z.toFixed(0));
    if (k === 'tocamp') { const w = G.world; let best = null, bd = 1e12; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const vv = w.villageAt(i, j); if (vv && vv.clan) { const d = Math.hypot(vv.clan.x - Pl.worldPos.x, vv.clan.z - Pl.worldPos.z); if (d < bd) { bd = d; best = vv.clan; } } } console.log('DBGCAMP', best ? [Math.round(best.x), Math.round(best.z), best.h.toFixed(1)].join(',') : 'none'); if (best) { const a = String(v || '34').split('/'), dd = +a[0] || 34, lat = +a[1] || 0, p = best.W(lat, dd); Pl.where = 'outside'; Pl.suit = true; Pl.onGround = true; Pl.worldPos.set(p.x, w.groundY(p.x, p.z), p.z); Pl.yaw = best.yaw + (+a[2] || 0); Pl.pitch = 0.05; F.pos.set(p.x, w.groundY(p.x, p.z) + 60, p.z); Bot.attach('world', w.scene); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null }); w.setFocus(Pl.worldPos); w.requestChunks(p.x, p.z, 0); let g = 0; while (w.buildQueue.length && g++ < 300) w.processQueue(25); G.dbgCamp = best; } }
    if (k === 'tobase') { const w = G.world; let best = null, bd = 1e12; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const vv = w.villageAt(i, j); if (vv && vv.base) { const d = Math.hypot(vv.base.x - Pl.worldPos.x, vv.base.z - Pl.worldPos.z); if (d < bd) { bd = d; best = vv.base; } } } console.log('DBGBASE', best ? [Math.round(best.x), Math.round(best.z), best.h.toFixed(1)].join(',') : 'none'); if (best) { const dd = +v || 34, p = best.W(0, dd); Pl.where = 'outside'; Pl.suit = true; Pl.onGround = true; Pl.worldPos.set(p.x, w.groundY(p.x, p.z), p.z); Pl.yaw = best.yaw; Pl.pitch = 0.05; F.pos.set(p.x, w.groundY(p.x, p.z) + 60, p.z); Bot.attach('world', w.scene); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null }); w.setFocus(Pl.worldPos); w.requestChunks(p.x, p.z, 0); let g = 0; while (w.buildQueue.length && g++ < 300) w.processQueue(25); G.dbgBase = best; } }
    if (k === 'cartout') { const Cc = G.cart; Cc.st = 'ready'; Pl.suit = true; Cc.onExitShip(); console.log('DBGCART out', Cc.st, Cc.held, Cc.pos.x.toFixed(1), Cc.pos.z.toFixed(1)); }
    if (k === 'cartclick') { const b = document.querySelector('#cartPanel [data-a=' + v + ']'); console.log('DBGCART click', !!b); b && b.click(); const Cc = G.cart; console.log('DBGCART done', Object.keys(Cc.done).join(','), 'coins', Cc.coins, 'items', Object.values(Cc.items).map(i => i.k + ':' + i.n).join(' ')); const pn = G.world.life.npcs.filter(n => Cc.done[n.id])[0]; if (pn) console.log('DBGCART again', JSON.stringify(Cc.tradeStatus(pn))); const pb = document.querySelector('#cartPanel [data-a=sell]'); pb && pb.click(); console.log('DBGCART after2', Object.keys(Cc.done).length, Cc.coins); }
    if (k === 'cartprices') console.log('DBGPRICE', G.world.def.id, G.cart.priceTable(G.world));
    if (k === 'hudlog') console.log('DBGHUD hp', Pl.health.toFixed(0), 'hostile', G.councilInt && G.world.life ? 0 : 0, Pl.suit, $('hud').className, getComputedStyle($('topinfo')).display);
    if (k === 'airview') { Pl.where = 'inside'; Pl.local.set(-6.6, 0, -0.3); const dx = -5.3 - Pl.local.x, dz = 1.7 - Pl.local.z; Pl.yaw = Math.atan2(-dx, -dz); Pl.pitch = -0.25; Ship.update(0.05, gameTime); }
    if (k === 'cartlog') { const Cc = G.cart; console.log('DBGCARTLOG', Cc.st, 'held', Cc.held, 'inScene', !!(Cc.group && Cc.group.parent), 'shipVis', Cc.shipGroup.visible, 'items', Object.keys(Cc.items).length, 'coins', Cc.coins, 'save', JSON.stringify(Cc.exportState()).length, 'poach', G.law.S.rec.poach, 'heat', G.law.S.heat, 'dist', Cc.lastDist, 'ls', G.world.landedShip ? G.world.landedShip.x.toFixed(0) + ',' + G.world.landedShip.z.toFixed(0) : 'null'); }
    if (k === 'cartcreature') { const Cc = G.cart, w = G.world; const c = w.life.creatures.find(c => c.mesh.visible && c.info.radius < 2); if (c) { c.hp = 1; w.life.damage(c, 99, 'creature'); Pl.worldPos.set(c.pos.x + 2, 0, c.pos.z + 2); Pl.worldPos.y = w.groundY(Pl.worldPos.x, Pl.worldPos.z); Pl.yaw = Math.atan2(-(c.pos.x - Pl.worldPos.x), -(c.pos.z - Pl.worldPos.z)); Cc.pos.set(Pl.worldPos.x + 1, Pl.worldPos.y, Pl.worldPos.z + 1); } console.log('DBGCRE', c ? c.kind + ' dead=' + c.dead : 'ninguna', w.life.creatures.length); }
    if (k === 'tofl') {   // se coloca junto a una planta recolectable, mirándola (v = tipo de flora opcional)
      const w = G.world; w.setFocus(F.pos); w.requestChunks(F.pos.x, F.pos.z, 0); let g = 0; while (w.buildQueue.length && g++ < 300) w.processQueue(25);
      let best = null, bd = 1e9; for (const list of w.floraReg.values()) for (const o of list) { if (v && v !== '1' && w.floraDefs[o.k].f.t !== v) continue; const d = Math.hypot(o.x - F.pos.x, o.z - F.pos.z); if (d < bd) { bd = d; best = o; } }
      Pl.suit = true; Pl.where = 'outside'; Pl.onGround = true; Bot.attach('world', w.scene); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null });
      if (best) { Pl.worldPos.set(best.x + 2.4, 0, best.z + 2.4); Pl.worldPos.y = w.groundY(Pl.worldPos.x, Pl.worldPos.z); Pl.yaw = Math.atan2(-(best.x - Pl.worldPos.x), -(best.z - Pl.worldPos.z)); Pl.pitch = 0.1; } console.log('DBGFL0', [...w.floraReg.entries()].slice(0, 6).map(([k, l]) => k + ':' + l.length + ':' + (w.chunks.get(k) ? w.chunks.get(k).lod : 'x')).join(' '), 'defs', w.floraDefs.length, 'fpos', F.pos.x.toFixed(0), F.pos.z.toFixed(0)); console.log('DBGFL', best ? w.floraDefs[best.k].f.t + ' ' + best.x.toFixed(1) + ',' + best.z.toFixed(1) : 'ninguna', w.floraReg.size);
    }
    if (k === 'cartfill') { const Cc = G.cart, w = G.world; const n = +v || 6; (w.floraDefs || []).forEach((fd, i) => { if (i >= n) return; const it = { k: fd.f.t + '@' + (i % 2 ? 'ignis' : w.def.id), name: fd.f.t, cat: ['wood', 'mineral', 'mushroom', 'flower', 'herb'][i % 5], planet: i % 2 ? 'ignis' : w.def.id, base: 20, w: 2, col: fd.f.c[1] }; Cc.items[it.k] = Object.assign({ n: 3 }, it); }); Cc.coins = 100; Cc.refresh(); console.log('DBGCART fill', Object.keys(Cc.items).length, Cc.totalW()); Cc.exportState(); }
    if (k === 'cartharvest') { const Cc = G.cart, w = G.world; const h = Cc.interactHarvest(true); console.log('DBGCART harvest', h ? h.label() : 'nada', Object.keys(Cc.items).length, Cc.totalW()); if (h) { const ck = Math.floor(Pl.worldPos.x / G.CS) + ',' + Math.floor(Pl.worldPos.z / G.CS), n0 = w.floraReg.get(ck).length; h.act(); console.log('DBGCART reg', n0, '->', w.floraReg.get(ck).length, 'cuts', w.wreck.cut.length, 'near after', !!w.nearestFlora(Pl.worldPos.x, Pl.worldPos.z, Pl.yaw, 0)); console.log('DBGCART after', Object.keys(Cc.items).map(k => k + ':' + Cc.items[k].n).join(' '), Cc.totalW()); } }
    if (k === 'carttrade') { const Cc = G.cart, w = G.world; const all = w.life.npcs.filter(n => Cc.canTrade(n)); console.log('DBGCART npcs', all.length, 'willing', all.filter(n => Cc.tradeStatus(n).ok).length, 'wish', all.filter(n => Cc.profile(n).wish).length); const list = (all.some(n => Cc.profile(n).wish) && +v === 2 ? all.filter(n => Cc.profile(n).wish) : all.filter(n => Cc.tradeStatus(n).ok)).sort((a, b) => Math.hypot(a.pos.x - Pl.worldPos.x, a.pos.z - Pl.worldPos.z) - Math.hypot(b.pos.x - Pl.worldPos.x, b.pos.z - Pl.worldPos.z)); const n = list[0]; console.log('DBGCART trade', n ? n.name + ' ' + n.role + ' ' + n.job : 'sin npc'); if (n && Cc.profile(n).wish) { const ws = Cc.profile(n).wish; Cc.items[ws.k] = { k: ws.k, name: ws.name, cat: ws.cat, planet: ws.planet, base: 20, diff: 3, w: 2, col: '#ffcc66', n: 2 }; Cc.refresh(); console.log('DBGCART wish', ws.name, ws.planet, ws.offer); } if (n) Cc.openTrade(n); }
    if (k === 'jailme') { G.law.S.jailed = true; G.law.S.sentence = { years: 5 }; G.councilInt.setCell(true); }
    if (k === 'serve') { await G.law.serveSentence(); console.log('DBGSERVE', G.law.S.jailed, G.law.S.priors, G.law.wantedLevel()); }
    if (k === 'npcview') {   // sale de la nave y se coloca frente al habitante más cercano a la aldea (v = distancia)
      const w = G.world; let b = null, bd0 = 1e12; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const vv = w.villageAt(i, j); if (vv) { const dd = Math.hypot(vv.cx, vv.cz); if (dd < bd0) { bd0 = dd; b = vv; } } }
      if (b) { F.pos.set(b.cx, b.h + 2, b.cz); w.setFocus(F.pos); for (let q = 0; q < 12; q++) w.update(0.1, F.pos, 0); w.life.manage && w.life.manage(F.pos); }
      Pl.suit = true; Pl.where = 'outside'; Pl.onGround = true; Bot.attach('world', w.scene); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null });
      let best = null, bd = 1e9; const cx = b ? b.cx : 0, cz = b ? b.cz : 0; for (const n of w.life.npcs) { if (n.dead || n.inside) continue; const d = Math.hypot(n.pos.x - cx, n.pos.z - cz); if (d < bd) { bd = d; best = n; } }
      if (best) { const dd = +v || 3.2; Pl.worldPos.set(best.pos.x + Math.sin(best.yaw) * dd, 0, best.pos.z + Math.cos(best.yaw) * dd); Pl.worldPos.y = w.groundY(Pl.worldPos.x, Pl.worldPos.z); Pl.yaw = Math.atan2(-(best.pos.x - Pl.worldPos.x), -(best.pos.z - Pl.worldPos.z)); Pl.pitch = 0.05; console.log('DBGNPC', best.name, best.role, best.mesh.visible, best.pos.x.toFixed(1), best.pos.z.toFixed(1)); } else console.log('DBGNPC none');
    }
    if (k === 'rmb') Input.rmb = (+v !== 0);
    if (k === 'fbase') {   // nave en vuelo sobre la base del Consejo más cercana (v = altura/distancia), apuntando hacia ella
      const w = G.world; let best = null, bd = 1e12; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const vv = w.villageAt(i, j); if (vv && vv.base) { const d = Math.hypot(vv.base.x, vv.base.z); if (d < bd) { bd = d; best = vv.base; } } }
      if (best) { const [fa, fd] = String(v || '60/70').split('/').map(Number), p = best.W(0, fd || 70); F.pos.set(p.x, best.h + (fa || 60), p.z); F.yaw = F.tyaw = Math.atan2(-(best.x - p.x), -(best.z - p.z)); F.pitch = F.tpitch = -0.5; F.vel.set(0, 0, 0); w.setFocus(F.pos); w.requestChunks(p.x, p.z, 0); let g = 0; while (w.buildQueue.length && g++ < 300) w.processQueue(25); w.life.manage && w.life.manage(F.pos); G.dbgBase = best; console.log('DBGBASE', Math.round(best.x), Math.round(best.z)); }
    }
    if (k === 'pfront') { const d = +v || 1500, fw = new THREE.Vector3(-Math.sin(F.yaw), 0, -Math.cos(F.yaw)); G.law.pursuers.forEach((p, i) => { p.m.position.copy(F.pos).addScaledVector(fw, d + i * 300); p.m.position.x += (i - 0.5) * 90; p.vel.set(0, 0, 0); }); console.log('DBGPF', G.law.pursuers.length); }
    if (k === 'wlog') console.log('DBGW', G.law.pursuers.length, 'heat', G.law.S.heat, 'hits', G.law.S.rec.hit, 'kills', G.law.S.rec.kills, 'killed', G.law.S.rec.killed, 'assaults', G.law.S.rec.assaults, 'baseParts', G.world && G.world.baseList ? G.world.baseList.map(b => b.parts ? Object.values(b.parts).filter(p => p.dead).length + '/' + Object.keys(b.parts).length : '?').join(',') : '-', 'destroyed', G.world && G.world.wreck ? G.world.wreck.b.size + '/' + G.world.wreck.holes.length : '-', 'alive npcs', G.world && G.world.life ? G.world.life.npcs.filter(n => !(n.dead > 0)).length : '-');
    if (k === 'fvil') {   // nave en vuelo sobre la aldea más cercana, apuntando hacia ella (v = altura)
      const w = G.world; let b = null, bd0 = 1e12; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const vv = w.villageAt(i, j); if (vv) { const dd = Math.hypot(vv.cx, vv.cz); if (dd < bd0) { bd0 = dd; b = vv; } } }
      const [fa, fd] = String(v || '90').split('/').map(Number);
      if (b) { F.pos.set(b.cx + 20, b.h + (fa || 90), b.cz + (fd != null && !isNaN(fd) ? fd : 260)); F.yaw = F.tyaw = 0; F.pitch = F.tpitch = -0.2; F.vel.set(0, 0, -40); w.setFocus(F.pos); for (let q = 0; q < 12; q++) w.update(0.1, F.pos, 80); }
    }
    if (k === 'botface') { const dx = Bot.pos.x - Pl.worldPos.x, dz = Bot.pos.z - Pl.worldPos.z; Pl.yaw = Math.atan2(-dx, -dz); Pl.pitch = 0.0; console.log('DBGBOT', Math.hypot(dx, dz).toFixed(2), Bot.pos.y.toFixed(2)); }
    if (k === 'botview') { const d = +v || 1.6; Pl.local.set(Bot.pos.x, 0, Bot.pos.z + d); Pl.yaw = 0; Pl.pitch = 0.1; Pl.seated = false; }
    if (k === 'entview') {   // en el Liminal Space: se coloca frente a la entidad v (0-3)
      const w = G.world, e = w.entities[+v || 0]; Pl.suit = true; Pl.where = 'outside'; Pl.onGround = true; Bot.attach('world', w.scene); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null });
      const p = e.group.position, a = Math.atan2(p.x, p.z); Pl.worldPos.set(p.x - Math.sin(a) * 15, 0, p.z - Math.cos(a) * 15); Pl.worldPos.y = w.groundY(Pl.worldPos.x, Pl.worldPos.z); Pl.yaw = Math.atan2(-(p.x - Pl.worldPos.x), -(p.z - Pl.worldPos.z)); Pl.pitch = 0.25;
      for (let q = 0; q < 15; q++) { gameTime += 0.1; update(0.1); }
      console.log('DBGENT0', G.state, G.loc, !!w.fxm, w.fxm && typeof w.fxm.update, w.fxKey, Pl.where);
      console.log('DBGENT', e.def.id, 'eyeY', e.eye.rotation.y.toFixed(2), 'lidU', e.lids[0].rotation.x.toFixed(2), 'lidL', e.lids[1].rotation.x.toFixed(2), 'scale', e.group.scale.x);
    }
    if (k === 'simy') { for (let i = 0; i < (+v || 10); i++) { gameTime += 0.1; update(0.1); if (i % 3 === 2) await sleepMs(60); } console.log('DBGSIMY', 'trialOn', G.court.on, 'busy', G.busy, 'z', Pl.worldPos.z.toFixed(1), 'x', Pl.worldPos.x.toFixed(1)); }
    if (k === 'trialquick') { G.court.quick = true; }
    if (k === 'sim') { for (let i = 0; i < (+v || 10); i++) { gameTime += 0.1; update(0.1); } }
    if (k === 'esctp') { const L = G.law, E = L.escort, p = L.PATH[+v]; if (E) { Pl.worldPos.set(p[0], 0, p[1]); E.i = +v + 1; E.guards.forEach(n => n.pos.set(p[0] + 1.5, 0, p[1] + 1.5)); } }
    if (k === 'crime') { const a = v.split('/'); G.law.crime(a[0], +a[1] || 0); }
    if (k === 'crimes') { const L = G.law, r = L.S.rec; const a = v.split('/').map(Number); r.killed += a[0] || 0; r.atk.ignis = (r.atk.ignis || 0) + (a[1] || 0); r.atk.kharak = (r.atk.kharak || 0) + (a[2] || 0); r.killedPl.ignis = (r.killedPl.ignis || 0) + (a[0] || 0); r.fled += a[3] || 0; r.threats += a[4] || 0; L.S.heat += a[5] || 0; L.S.good.gifts += 5; L.S.good.peace += 1; console.log('DBGCRIMES', JSON.stringify(L.S.rec), 'net', G.court.score(L.S).net.toFixed(1)); }
    if (k === 'wanted') { G.law.S.heat = [0, 20, 50, 90, 150, 200][+v || 0]; G.law.S.fugitive = (+v === 5); G.law.lastCrime = G.law.t; }
    if (k === 'trialauto') { G.court.auto = true; G.court.autoChoice = +v || 0; }
    if (k === 'trial') { const w = G.world; Pl.where = 'outside'; Pl.worldPos.set(0, 0, -330); Bot.attach('world', w.scene); G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null }); G.court.run({ arrested: true }); }
    if (k === 'arrestnow') { await G.law.arrest(v || 'prueba'); console.log('DBGARREST', G.world && G.world.kind, G.law.trialOn); }
    if (k === 'lawlog') { const L = G.law; console.log('DBGLAW', 'lvl', L.wantedLevel(), 'heat', L.S.heat.toFixed(0), 'fug', L.S.fugitive, 'jailed', L.S.jailed, 'res', L.S.resident, 'esc', !!L.escort, 'broke', L.escort && L.escort.broke, 'trial', L.trialOn, 'pursuers', L.pursuers.length, 'hp', Pl.health, 'where', Pl.where, 'pos', Pl.worldPos.x.toFixed(0), Pl.worldPos.z.toFixed(0), 'arrT', (L.arrestT || 0).toFixed(1), 'arresting', !!L.arresting, 'sol', G.world && G.world.life && G.world.life.soldiers ? G.world.life.soldiers.length + '/' + G.world.life.soldiers.filter(n => n.hostile).length + 'h/' + G.world.life.soldiers.filter(n => n.mode === 'escortWalk').length + 'w' : '-'); }
    if (k === 'spawnp') { for (let i = 0; i < (+v || 2); i++) G.law.spawnPursuer(); }
    if (k === 'squad') { G.law.dropSquad(G.world, +v || 3); }
    if (k === 'cview') { const a = (v || '0/200/-6000').split('/').map(Number); F.pos.copy(G.council.POS).add(new THREE.Vector3(a[0], a[1], a[2])); const d = G.council.POS.clone().add(new THREE.Vector3(a[3] || 0, a[4] || 0, a[5] || 0)).sub(F.pos); F.yaw = F.tyaw = Math.atan2(-d.x, -d.z); F.pitch = F.tpitch = Math.asin(d.y / d.length()); F.vel.set(0, 0, 0); console.log('DBGCVIEW', F.pos.x.toFixed(0), F.pos.y.toFixed(0), F.pos.z.toFixed(0)); }
    if (k === 'clview') { const a = (v || '0/300/-5000').split('/').map(Number); const CS = G.clanShip; F.pos.copy(CS.POS).add(new THREE.Vector3(a[0], a[1], a[2])); const d = CS.POS.clone().add(new THREE.Vector3(a[3] || 0, a[4] || 0, a[5] || 0)).sub(F.pos); F.yaw = F.tyaw = Math.atan2(-d.x, -d.z); F.pitch = F.tpitch = Math.asin(d.y / d.length()); F.vel.set(0, 0, 0); console.log('DBGCLVIEW', F.pos.x.toFixed(0), F.pos.y.toFixed(0), F.pos.z.toFixed(0)); }
    if (k === 'clanout') { await G.clanInt.requestUndock(); const d = F.pos.distanceTo(G.clanShip.POS); console.log('DBGCLANOUT', G.loc, F.state, d.toFixed(0)); }
    if (k === 'clan') { await G.clanInt.enter(); console.log('DBGCLAN', G.loc, G.world && G.world.kind, G.world && G.world.rooms.length, G.councilInt.state().colliders.length, G.councilInt.state().npcs.length); }
    if (k === 'ctp' && isNaN(+String(v).split('/')[0])) { const a = String(v).split('/'); const ok = G.clanInt.tp(a[0], a[1] != null && a[1] !== '' ? +a[1] : undefined, a[2] != null && a[2] !== '' ? +a[2] : undefined, +a[3] || 0, +a[4] || 0); console.log('DBGCTP', v, ok); }
    if (k === 'council') { await G.councilInt.enter(); console.log('DBGCOUNCIL', G.loc, G.world && G.world.kind, G.world && G.world.rooms.length, G.councilInt.state().colliders.length, G.councilInt.state().npcs.length); }
    if (k === 'cexit') { Pl.suit = true; exitShip(); }
    if (k === 'ctp' && !isNaN(+String(v).split('/')[0])) { const a = String(v).split('/').map(Number); Pl.where = 'outside'; Pl.weapon.drawn = false; Pl.worldPos.set(a[0], 0, a[1]); Pl.yaw = a[2] || 0; Pl.pitch = a[3] || 0; Pl.onGround = true; Bot.attach('world', G.world.scene); G.post.setScenes({ base: G.world.scene, baseCam: G.world.cam, ship: null }); }
    if (k === 'cinfo') { const w = G.world; console.log('DBGCINFO', 'calls', G.post.renderer.info.render.calls, 'tris', G.post.renderer.info.render.triangles, 'geos', G.post.renderer.info.memory.geometries, 'tex', G.post.renderer.info.memory.textures, 'room', w.def.tipo); }
    if (k === 'savesui') { G.save.open(); console.log('DBGSAVEUI', document.getElementById('saveList').innerText.replace(/\s+/g, ' ')); }
    if (k === 'save') { console.log('DBGSAVE', G.save.write(v || 1)); }
    if (k === 'load') { const ok = await G.save.load(v || 1); await sleepMs(1500); console.log('DBGLOAD', ok, G.loc, G.world && G.world.def && G.world.def.id, Pl.where, F.state, F.pos.x.toFixed(1), F.pos.y.toFixed(1), F.pos.z.toFixed(1), Pl.suit); }
    if (k === 'evaend') { await endEVA(); console.log('DBGEVAEND', Pl.eva, Pl.where); }
    if (k === 'evamove') { Pl.svel.set(0, 0, 0); Pl.spos.add(_v1.set(...v.split('/').map(Number))); const d = new THREE.Vector3().subVectors(F.pos, Pl.spos); Pl.yaw = Math.atan2(-d.x, -d.z); Pl.pitch = Math.asin(d.y / d.length()); }
    if (k === 'key') { window.dispatchEvent(new KeyboardEvent('keydown', { code: v, bubbles: true, cancelable: true })); await waitGame(0.3); }
    if (k === 'dom') { const e = document.getElementById(v); console.log('DBGDOM', v, e ? e.className + ' | ' + e.innerText.replace(/\s+/g, ' ').slice(0, 400) : 'null', 'near', G.dialogue.nearN, 'gather', G.dialogue.gather().length); }
    if (k === 'log') { console.log('DBGLOG', G.loc, G.world && G.world.def.name, Pl.where, F.state); }
    if (k === 'map') { UI.openMap(); await waitGame(1); }    if (k === 'fire') { for (let i = 0; i < +v; i++) { fireGun(); await waitGame(0.2); } }
    if (k === 'start') { await startGame(); }
    if (k === 'briefing') { UI.briefing((+v || 1) - 1); }
    if (k === 'hyper') { G.hyperTravel(PLANET_BY_ID[v]); await waitGame(8); }
    if (k === 'hp') console.log('DBGHP', Pl.health);
    if (k === 'lookship') { const s = G.world.landedShip; const dx = s.x - Pl.worldPos.x, dz = s.z - Pl.worldPos.z; Pl.yaw = Math.atan2(-dx, -dz); Pl.pitch = 0.15; Pl.worldPos.x -= dx * 0.0; }
    if (k === 'back') { const s = G.world.landedShip; const dx = s.x - Pl.worldPos.x, dz = s.z - Pl.worldPos.z, d = Math.hypot(dx, dz); Pl.worldPos.x -= dx / d * (+v); Pl.worldPos.z -= dz / d * (+v); Pl.worldPos.y = G.world.groundY(Pl.worldPos.x, Pl.worldPos.z); }
    if (k === 'nofade') G.noFade = true;
    if (k === 'shot') { await G.shot(); }
    if (k === 'seat') { Pl.local.set(0, 0, -6.55); Pl.seated = true; Pl.yaw = 0; }
    if (k === 'room') { const r = { living: [0.6, 0.8], cockpit: [0, -6.0], bedroom: [6.5, 0.5], airlock: [-6.5, 0] }[v]; Pl.local.set(r[0], 0, r[1]); }
    if (k === 'yaw') Pl.yaw = +v; if (k === 'pitch') Pl.pitch = +v;
    if (k === 'planet') { await enterWorld(PLANET_BY_ID[v], 'planet'); }
    if (k === 'dim') { G.perm = { atheron: 1, khaelith: 1, zephyra: 1, omnis: 1 }; G.travelToDimension(v); await sleepMs(8000); }
    if (k === 'liminal') { await enterWorldLiminal(); }
    if (k === 'warp') { const p = PLANET_BY_ID[v]; F.pos.copy(p.pos).addScaledVector(new THREE.Vector3(0, 0.2, 1).normalize(), p.R * 4.2); F.yaw = F.tyaw = 0; F.pitch = F.tpitch = -0.05; F.vel.set(0, 0, 0); }
    if (k === 'fyaw') { F.yaw = F.tyaw = +v; }
    if (k === 'fpitch') { F.pitch = F.tpitch = +v; }
    if (k === 'fpos') { const a = v.split('/').map(Number); F.pos.set(a[0], a[1], a[2]); }
    if (k === 'wait') await waitGame(+v);
    if (G.war && G.war.dbg[k]) await G.war.dbg[k](v);
    if (k === 'dump') console.log('DUMP', PLANETS.map(p => p.id + ':' + Math.round(p.pos.length()) + ' R' + p.R).join(' | '));
    if (k === 'land') { const w = G.world; const sp = w.findSpawn(0, 0); F.pos.set(sp.x, sp.y + 30, sp.z); F.vel.set(0, 0, 0); F.pitch = F.tpitch = 0; await waitGame(1.5); tryLandOrTakeoff(); await waitGame(5); }
    if (k === 'suit') Pl.suit = true;
    if (k === 'exit') { console.log('DBGSTATE', F.state, G.busy, !!G.world.landedShip); await exitShip(); console.log('DBGSTATE2', Pl.where, G.busy); }
    if (k === 'weapon') Pl.weapon.drawn = true;
    if (k === 'time') { if (G.world) G.world.time = +v; }
    if (k === 'walk') { const a = v.split('/').map(Number); Pl.worldPos.x += a[0]; Pl.worldPos.z += a[1]; Pl.worldPos.y = G.world.groundY(Pl.worldPos.x, Pl.worldPos.z); }
  }
}
G.shot = async function () {
  await nextFrame(); await nextFrame(); G.post.render(0.016);
  const d = G.post.renderer.domElement.toDataURL('image/jpeg', 0.88).split(',')[1]; const n = Math.ceil(d.length / 3000);
  for (let i = 0; i < n; i++) console.log('SHOT|' + i + '|' + n + '|' + d.substr(i * 3000, 3000));
  console.log('SHOTDONE');
};G.debugRun = debugRun;
G.ready = boot;
window.addEventListener('load', () => { try { boot(); } catch (e) { console.error(e); $('bootmsg').textContent = 'ERROR: ' + e.message; } });
G.dbg.F = F; G.dbg.Pl = Pl;
// botones del prompt
document.addEventListener('DOMContentLoaded', () => { $('prYes').onclick = () => enterPlanetFromPrompt(); $('prNo').onclick = () => declinePrompt(); });




































