/* ============================================================
   NINPHADORAH — robot.js
   R0-BOT: el compañero que te sigue a todas partes.
   ============================================================ */
'use strict';

const Bot = G.bot = {
  obj: null, frame: 'ship', pos: new THREE.Vector3(0, 0.3, 1.5), vel: new THREE.Vector3(),
  yaw: 0, local: new THREE.Vector3(), speaking: 0, emotion: 'happy', _emoT: 0, _eye: null, path: [], idleT: 0, chatT: 25, hover: 0,
  name: 'R0-BOT'
};

Bot.build = function () {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xe9edf4, roughness: 0.28, metalness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1d222c, roughness: 0.4, metalness: 0.7 });
  const accent = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.4, metalness: 0.4 });
  // cuerpo
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 20), white); body.scale.set(1, 1.1, 0.95); body.position.y = 0.0; body.castShadow = true; g.add(body);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.02, 8, 36), accent); belt.rotation.x = Math.PI / 2; belt.position.y = -0.06; g.add(belt);
  // cabeza/visor
  const head = new THREE.Group(); head.position.y = 0.34; g.add(head); Bot.head = head;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 18), white); skull.scale.set(1.15, 0.95, 1.0); skull.castShadow = true; head.add(skull);
  const visorMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; visorMat.map = tex; visorMat.color.setScalar(1.6);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.205, 24, 14, -0.9, 1.8, 0.8, 1.35), visorMat); visor.scale.set(1.17, 0.96, 1.02); visor.rotation.y = Math.PI / 2 * 0 + Math.PI; head.add(visor);
  visor.rotation.y = 0;
  Bot._eye = { c, ctx, tex };
  // antena
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6), dark); ant.position.set(0.08, 0.28, 0); head.add(ant);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff3a2a, emissiveIntensity: 3 })); bulb.position.set(0.08, 0.4, 0); head.add(bulb); Bot.bulb = bulb;
  // orejas
  [-1, 1].forEach(s => { const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 14), dark); ear.rotation.z = Math.PI / 2; ear.position.set(s * 0.23, 0, 0); head.add(ear); const e2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x5ac8ff, emissiveIntensity: 2 })); e2.rotation.z = Math.PI / 2; e2.position.set(s * 0.24, 0, 0); head.add(e2); });
  // brazos articulados: hombro con hombrera, brazo, codo, antebrazo con puño y pinza de tres dedos
  Bot.arms = []; Bot.fore = []; Bot.claws = [];
  [-1, 1].forEach(s => {
    const a = new THREE.Group(); a.position.set(s * 0.3, 0.05, 0); g.add(a);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), white); sh.scale.set(1, 0.9, 1); a.add(sh);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 8, 0, TAU, 0, 1.3), accent); pad.position.set(s * 0.012, 0.022, 0); pad.scale.set(1, 0.7, 1.1); a.add(pad);
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.075, 4, 8), dark); up.position.y = -0.085; a.add(up);
    const fa = new THREE.Group(); fa.position.y = -0.16; a.add(fa);
    fa.add(new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), white));
    const lo = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.07, 4, 8), white); lo.position.y = -0.075; fa.add(lo);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.009, 6, 14), accent); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.13; fa.add(cuff);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), accent); palm.position.y = -0.155; palm.scale.set(1, 0.9, 0.8); fa.add(palm);
    const claws = [];
    [[-0.022, 0], [0.022, 0], [0, 0.026]].forEach(([fx, fz]) => { const f = new THREE.Group(); f.position.set(fx, -0.18, fz); const fg = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.035, 3, 6), dark); fg.position.y = -0.02; f.add(fg); fa.add(f); claws.push(f); });
    a.rotation.z = s * 0.25; Bot.arms.push(a); Bot.fore.push(fa); Bot.claws.push(claws);
  });
  // detalles del cuerpo: núcleo luminoso, paneles, rejillas, anillo giroscópico, mochila, collar y radar
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.3, 2.2), toneMapped: false });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), coreMat); core.rotation.x = Math.PI / 2; core.position.set(0, 0.03, 0.262); g.add(core); Bot.core = core;
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.01, 6, 20), dark); coreRing.position.set(0, 0.03, 0.258); g.add(coreRing);
  [-1, 0, 1].forEach(k => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), k === 0 ? accent : new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 2.2, 0.9), toneMapped: false })); b.position.set(k * 0.045, -0.06, 0.262); g.add(b); });
  [0.12, 0.2].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(0.078 - (y * y) * 0.7) * 1.0, 0.004, 4, 30), dark); r.rotation.x = Math.PI / 2; r.position.y = y; r.scale.set(1, 0.95, 1); g.add(r); });
  [-1, 1].forEach(s => { for (let k = 0; k < 3; k++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.07), dark); v.position.set(s * 0.255, -0.12 + k * 0.03, 0.06); v.rotation.y = s * 0.3; g.add(v); } });
  const ringG = new THREE.Group(); ringG.rotation.set(0.35, 0, 0.12); g.add(ringG); Bot.ring = ringG;
  const gy = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.011, 6, 56), new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a10, emissiveIntensity: 0.9, roughness: 0.4, metalness: 0.5 })); gy.rotation.x = Math.PI / 2; ringG.add(gy);
  [0, 1, 2].forEach(k => { const n = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.6, 2.6), toneMapped: false })); const a = k / 3 * TAU; n.position.set(Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38); ringG.add(n); });
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.1), dark); pack.position.set(0, -0.02, -0.27); pack.castShadow = true; g.add(pack);
  [-1, 1].forEach(s => { const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.08, 10), white); ex.rotation.x = Math.PI / 2; ex.position.set(s * 0.07, -0.08, -0.34); g.add(ex); const l = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), accent); l.position.set(s * 0.07, 0.08, -0.325); g.add(l); });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 24), dark); collar.rotation.x = Math.PI / 2; collar.position.y = 0.27; g.add(collar);
  const dishG = new THREE.Group(); dishG.position.set(-0.09, 0.3, 0); head.add(dishG); Bot.dish = dishG;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6), dark); stem.position.y = 0.04; dishG.add(stem);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 6, 0, TAU, 0, 1.3), white); dish.rotation.x = -0.9; dish.position.y = 0.09; dishG.add(dish);
  const feed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), accent); feed.position.set(0, 0.115, 0.025); dishG.add(feed);
  [-1, 1].forEach(s => { const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.3, 2.2), toneMapped: false })); br.position.set(s * 0.1, 0.09, 0.17); br.rotation.set(0, -s * 0.5, s * 0.18); head.add(br); });
  // propulsores laterales
  Bot.sideJets = [];
  [-1, 1].forEach(s => { const th = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.07, 10), dark); th.position.set(s * 0.2, -0.27, -0.02); g.add(th); const jt = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.005, 0.14, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1.2, 2.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); jt.position.set(s * 0.2, -0.37, -0.02); g.add(jt); Bot.sideJets.push(jt); });
  // propulsores
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.1, 16), dark); base.position.y = -0.33; g.add(base);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.01, 0.2, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1.2, 2.4), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); jet.position.y = -0.47; g.add(jet); Bot.jet = jet;
  const glow = new THREE.PointLight(0x7ac8ff, 0.9, 4, 2); glow.position.y = -0.45; g.add(glow); Bot.glow = glow;
  g.scale.setScalar(1.0);
  Bot.obj = g; Bot.drawEye();
  return g;
};
Bot.setEmotion = function (e, t) { Bot.emotion = e; Bot._emoT = t || 0; Bot.drawEye(); };
Bot.drawEye = function () {
  const { c, ctx, tex } = Bot._eye, w = c.width, h = c.height; const e = Bot.emotion, sp = Bot.speaking;
  ctx.fillStyle = '#04141c'; ctx.fillRect(0, 0, w, h);
  const gr = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6); gr.addColorStop(0, '#0a3a4a'); gr.addColorStop(1, '#020a10'); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#7af0ff'; ctx.shadowColor = '#7af0ff'; ctx.shadowBlur = 18;
  const ey = h * 0.45, ex = w * 0.28, rw = 26, rh = Bot._blink > 0 ? 3 : e === 'surprised' ? 34 : e === 'sleepy' ? 6 : 28;
  const draw = (x, flip) => {
    ctx.beginPath();
    if (e === 'happy') { ctx.arc(x, ey + 8, 28, Math.PI, 0); ctx.lineWidth = 12; ctx.strokeStyle = '#7af0ff'; ctx.stroke(); }
    else if (e === 'sad') { ctx.moveTo(x - 26, ey - 10 * flip); ctx.quadraticCurveTo(x, ey + 24, x + 26, ey + 10 * flip); ctx.lineWidth = 12; ctx.strokeStyle = '#7af0ff'; ctx.stroke(); }
    else if (e === 'angry') { ctx.moveTo(x - 24, ey - 20 * flip); ctx.lineTo(x + 24, ey + 6 * flip); ctx.lineTo(x + 24, ey + 28); ctx.lineTo(x - 24, ey + 28); ctx.fill(); }
    else if (e === 'think') { ctx.arc(x, ey, 20, 0, TAU); ctx.fill(); ctx.fillStyle = '#04141c'; ctx.beginPath(); ctx.arc(x + 8, ey - 6, 8, 0, TAU); ctx.fill(); ctx.fillStyle = '#7af0ff'; }
    else { ctx.ellipse(x, ey, rw, rh, 0, 0, TAU); ctx.fill(); }
  };
  draw(ex, 1); draw(w - ex, -1);
  ctx.shadowBlur = 0; ctx.fillStyle = '#7af0ff';
  if (sp > 0) { const mh = 4 + Math.abs(Math.sin(performance.now() * 0.025)) * 16; ctx.fillRect(w / 2 - 32, h * 0.82, 64, mh * 0.5); }
  else if (e === 'happy') { ctx.beginPath(); ctx.arc(w / 2, h * 0.76, 14, 0.15, Math.PI - 0.15); ctx.lineWidth = 5; ctx.strokeStyle = '#7af0ff'; ctx.stroke(); }
  tex.needsUpdate = true;
};
Bot.say = function (text, ms) { if (!text) return; G.ui.botSay(text, ms || 5200); Bot.speaking = Math.min(3.0, 0.6 + text.length * 0.035); A.talkBlip(1.3, 'robot'); A.speak && A.voice && A.speak(text, 1.7, 1.1); };

Bot.attach = function (frame, parent) {
  Bot.frame = frame; if (Bot.obj.parent) Bot.obj.parent.remove(Bot.obj); parent.add(Bot.obj);
};
Bot.placeNear = function (x, y, z) { Bot.pos.set(x, y, z); Bot.obj.position.copy(Bot.pos); Bot.vel.set(0, 0, 0); };

// camino dentro de la nave (grafo de salas)
const DOOR_NODES = { cockpit: new THREE.Vector3(0, 0, -4.0), bedroom: new THREE.Vector3(4.0, 0, 0), airlock: new THREE.Vector3(-4.0, 0, 0) };
Bot.shipPath = function (from, to) {
  const rf = Ship.roomAt(from.x, from.z) || 'living', rt = Ship.roomAt(to.x, to.z) || 'living';
  const pts = [];
  if (rf !== 'living') { pts.push(DOOR_NODES[rf].clone().add(new THREE.Vector3(rf === 'cockpit' ? 0 : rf === 'bedroom' ? 0.8 : -0.8, 0, rf === 'cockpit' ? -0.9 : 0))); pts.push(DOOR_NODES[rf].clone().add(new THREE.Vector3(rf === 'cockpit' ? 0 : rf === 'bedroom' ? -0.9 : 0.9, 0, rf === 'cockpit' ? 0.9 : 0))); }
  if (rt !== 'living' && rt !== rf) { pts.push(DOOR_NODES[rt].clone().add(new THREE.Vector3(rt === 'cockpit' ? 0 : rt === 'bedroom' ? -0.9 : 0.9, 0, rt === 'cockpit' ? 0.9 : 0))); pts.push(DOOR_NODES[rt].clone().add(new THREE.Vector3(rt === 'cockpit' ? 0 : rt === 'bedroom' ? 0.8 : -0.8, 0, rt === 'cockpit' ? -0.9 : 0))); }
  return pts;
};
Bot.update = function (dt, t) {
  const o = Bot.obj, P = G.player;
  Bot._emoT > 0 && (Bot._emoT -= dt) <= 0 && Bot.setEmotion('happy');
  if (Bot.speaking > 0) { Bot.speaking -= dt; if (((t * 12) | 0) % 2 === 0) Bot.drawEye(); if (Bot.speaking <= 0) Bot.drawEye(); }
  let target = new THREE.Vector3(), speed = 3.2, hoverH = 1.0;
  if (Bot.frame === 'ship') {
    const pl = P.local; const want = new THREE.Vector3(pl.x, 0, pl.z);
    // objetivo: detrás-derecha del jugador
    const back = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    want.addScaledVector(back, 1.7); want.x += Math.cos(P.yaw) * 0.9; want.z -= Math.sin(P.yaw) * 0.9;
    // dentro del habitáculo: si el punto cae en un collider, usa la posición del jugador desplazada
    const col = Ship.collide(want.x, want.z, 0.35); want.x = col.x; want.z = col.z;
    const room = Ship.roomAt(pl.x, pl.z), bRoom = Ship.roomAt(Bot.pos.x, Bot.pos.z);
    if (room && bRoom && room !== bRoom) {
      const wps = Bot.shipPath(Bot.pos, want);
      // abre puertas por el camino
      const dd = Ship.nearestDoor(Bot.pos.x, Bot.pos.z, 2.2); if (dd && !dd.hatch && !dd.target) Ship.toggleDoor(dd, true);
      target.copy(wps.length ? wps[0] : want);
      // avanza el camino si ya llegó a un nodo
      for (let i = 0; i < wps.length; i++) { if (Bot.pos.distanceTo(wps[i]) > 0.6 + (Bot.pos.y - 0) * 0) { target.copy(wps[i]); break; } if (i === wps.length - 1) target.copy(want); }
    } else target.copy(want);
    hoverH = 0.95 + 0.0; speed = P.sprinting ? 4.6 : 3.2;
    if (P.seated) { target.set(-1.3, 0, -6.0); }
  } else {
    const pw = P.worldPos, w = G.world;
    const back = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    target.set(pw.x, 0, pw.z).addScaledVector(back, 2.3); target.x += Math.cos(P.yaw) * 1.4; target.z -= Math.sin(P.yaw) * 1.4;
    const gh = w ? w.groundY(target.x, target.z) : 0; target.y = gh;
    hoverH = 1.2 + (P.sprinting ? 0.1 : 0); speed = P.sprinting ? 7 : 4.4;
    // teletransporte si se queda muy atrás
    if (Bot.pos.distanceTo(new THREE.Vector3(pw.x, Bot.pos.y, pw.z)) > 45) Bot.pos.set(target.x, gh + 1.2, target.z);
  }
  // movimiento horizontal suavizado
  const dx = target.x - Bot.pos.x, dz = target.z - Bot.pos.z, dist = Math.hypot(dx, dz);
  const stop = Bot.frame === 'ship' ? 0.15 : 0.5;
  let sp = dist > stop ? Math.min(speed * (0.35 + Math.min(dist, 4) / 4 * 0.9), speed * 1.4) : 0;
  const desired = new THREE.Vector3(dist > 1e-3 ? dx / dist * sp : 0, 0, dist > 1e-3 ? dz / dist * sp : 0);
  Bot.vel.x += (desired.x - Bot.vel.x) * Math.min(1, dt * 5); Bot.vel.z += (desired.z - Bot.vel.z) * Math.min(1, dt * 5);
  Bot.pos.x += Bot.vel.x * dt; Bot.pos.z += Bot.vel.z * dt;
  if (Bot.frame === 'ship') {
    const c = Ship.collide(Bot.pos.x, Bot.pos.z, 0.3); Bot.pos.x = c.x; Bot.pos.z = c.z;
    // si el robot queda separado más de 1 sala, sigue por path; atasco → teletransporte discreto
    const pl = P.local; const d2 = Math.hypot(Bot.pos.x - pl.x, Bot.pos.z - pl.z);
    Bot._stuck = (Bot._stuck || 0) + (sp > 0.5 && Math.hypot(Bot.vel.x, Bot.vel.z) < 0.15 ? dt : -dt * 2); if (Bot._stuck < 0) Bot._stuck = 0;
    if (Bot._stuck > 2.5 || d2 > 14) { Bot.pos.set(pl.x - Math.sin(P.yaw) * -1.2 + 0.6, 0, pl.z + 1.2); const c2 = Ship.collide(Bot.pos.x, Bot.pos.z, 0.3); Bot.pos.x = c2.x; Bot.pos.z = c2.z; Bot._stuck = 0; }
    Bot.local.copy(Bot.pos);
  }
  // altura: flotar
  const baseY = Bot.frame === 'ship' ? 0 : (G.world ? G.world.groundY(Bot.pos.x, Bot.pos.z) : 0);
  const wantY = baseY + hoverH + Math.sin(t * 2.2) * 0.05;
  Bot.pos.y += (wantY - Bot.pos.y) * Math.min(1, dt * 5);
  o.position.copy(Bot.pos);
  // orientación: mira al jugador (o hacia donde va)
  const look = Bot.frame === 'ship' ? new THREE.Vector3(P.local.x, 0, P.local.z) : new THREE.Vector3(P.worldPos.x, 0, P.worldPos.z);
  let tx = look.x - Bot.pos.x, tz = look.z - Bot.pos.z;
  if (Math.hypot(Bot.vel.x, Bot.vel.z) > 0.8 && Math.hypot(tx, tz) > 3.5) { tx = Bot.vel.x; tz = Bot.vel.z; }
  const ty = Math.atan2(tx, tz);
  Bot.yaw += wrapAngle(ty - Bot.yaw) * Math.min(1, dt * 6); o.rotation.y = Bot.yaw;
  o.rotation.x = Bot.vel.z * 0.02 * Math.cos(Bot.yaw) - Bot.vel.x * 0.02 * Math.sin(Bot.yaw) * 0; o.rotation.z = -Bot.vel.x * 0.015;
  // animaciones
  const emo = Bot.emotion, spk = Bot.speaking > 0, mvB = Math.min(1, Math.hypot(Bot.vel.x, Bot.vel.z) / 3);
  Bot.head.rotation.y = Math.sin(t * 0.7) * 0.12; Bot.head.rotation.x = Math.sin(t * 1.1) * 0.05 + (spk ? Math.sin(t * 14) * 0.05 : 0) + (emo === 'sad' ? 0.18 : 0) + mvB * 0.06;
  Bot.head.rotation.z = Math.sin(t * 0.9) * 0.03 + (emo === 'think' ? 0.14 : 0);
  const droop = emo === 'sad' ? -0.18 : 0, lift = emo === 'surprised' ? 0.5 : 0;
  Bot.arms[0].rotation.z = -0.25 - Math.sin(t * 2.0) * 0.08 + droop - lift - (spk ? 0.5 + Math.sin(t * 8) * 0.3 : 0);
  Bot.arms[1].rotation.z = 0.25 + Math.sin(t * 2.0 + 1) * 0.08 - droop + lift;
  Bot.arms[0].rotation.x = Math.sin(t * 1.3) * 0.06 - mvB * 0.25; Bot.arms[1].rotation.x = Math.sin(t * 1.3 + 2) * 0.06 - mvB * 0.25;
  Bot.fore[0].rotation.x = -0.3 - Math.sin(t * 2.2) * 0.1 - (spk ? 0.5 + Math.sin(t * 8 + 1) * 0.4 : 0) - (emo === 'happy' && spk ? 0.4 : 0); Bot.fore[1].rotation.x = -0.3 - Math.sin(t * 2.2 + 1) * 0.1;
  Bot.claws.forEach((cl, i) => cl.forEach((f, k) => { f.rotation.x = 0.25 + Math.sin(t * 2.6 + i * 1.7 + k) * 0.18 + (spk ? Math.abs(Math.sin(t * 9 + i)) * 0.3 : 0); f.rotation.z = (k === 0 ? 1 : k === 1 ? -1 : 0) * 0.15; }));
  if (Bot.ring) Bot.ring.rotation.y += dt * (1.1 + mvB * 1.6); if (Bot.dish) Bot.dish.rotation.y = t * (spk ? 3.5 : 1.3);
  if (Bot.core) { const k = 1 + Math.sin(t * 3) * 0.35 + (spk ? 0.5 : 0); Bot.core.material.color.setRGB(0.35 * k, 1.3 * k, 2.2 * k); }
  if (Bot.sideJets) Bot.sideJets.forEach((j, i) => j.scale.set(1, 0.7 + Math.sin(t * 38 + i) * 0.2 + mvB * 0.6, 1));
  // parpadeo del visor
  Bot._blinkT = (Bot._blinkT == null ? 2 : Bot._blinkT) - dt;
  if (Bot._blinkT <= 0 && !Bot._blink) { Bot._blink = 0.13; Bot._blinkT = 2.5 + Math.random() * 4; Bot.drawEye(); }
  else if (Bot._blink > 0) { Bot._blink -= dt; if (Bot._blink <= 0) { Bot._blink = 0; Bot.drawEye(); } }
  o.scale.setScalar(1 + Math.sin(t * 1.9) * 0.008);
  Bot.bulb.material.emissiveIntensity = 1.5 + Math.sin(t * 5) * 1.5;
  Bot.jet.scale.set(1, 0.8 + Math.sin(t * 40) * 0.2 + Math.hypot(Bot.vel.x, Bot.vel.z) * 0.1, 1);
  // comentarios ocasionales
  Bot.chatT -= dt;
  if (Bot.chatT <= 0 && G.state === 'play' && !G.ui.dialogOpen) { Bot.chatT = 55 + Math.random() * 60; Bot.idleComment(); }
};
Bot.idleComment = function () {
  const w = G.world, lines = [];
  if (G.loc === 'space') lines.push('Todos los sistemas en verde. Hermosa vista, ¿no?', 'Recuerda: con M puedes abrir el mapa y hacer un hiper viaje.', 'Dicen que en el borde del espacio hay algo… No tengo datos. Es raro.', 'Si me preguntas, T para hablar conmigo. Sé casi todo.');
  else if (w && w.kind === 'planet') { const p = w.def; lines.push(`Estamos en ${p.name}. ${p.esp}`, 'Mis sensores detectan vida cerca. Sé amable.', 'Pulsa T cerca de un habitante para hablarle.'); }
  else if (w && w.kind === 'dimension') lines.push('…', 'Mis bases de datos están… vacías aquí. No me gusta.', 'Algo está mal con esta realidad. Mis sensores no concuerdan.');
  else if (w && w.kind === 'liminal') lines.push('No sé dónde estamos. Mi mapa está en blanco.', '…Esas cosas me observan. Estoy asustado.');
  if (!lines.length) return;
  Bot.setEmotion('think', 2); Bot.say(pick(Math.random, lines), 5000);
};
