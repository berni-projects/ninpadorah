/* ============================================================
   NINPHADORAH — save.js
   Guardar / cargar partidas (localStorage): 3 ranuras + autoguardado.
   ============================================================ */
'use strict';

G.save = (function () {
  const SLOTS = ['auto', 1, 2, 3], VER = 1, key = s => 'ninpha_save_' + s;
  const $s = id => document.getElementById(id);

  function canSave() { return G.state !== 'boot' && !G.busy && !G.hyper && G.fly.state !== 'landing' && G.fly.state !== 'takeoff' && !(G.law && (G.law.trialOn || G.law.escort || G.law.arresting)) && !(G.council && G.council.docking) && !(G.clanShip && G.clanShip.docking); }

  function snapshot() {
    const w = G.world, F = G.fly, Pl = G.player;
    const loc = G.loc === 'space' || !w ? { t: 'space' } : (w.kind === 'liminal' ? { t: 'liminal' } : { t: w.kind, id: w.def.id });
    const v = x => [x.x, x.y, x.z];
    const p = { where: Pl.where, local: v(Pl.local), yaw: Pl.yaw, pitch: Pl.pitch, wpos: v(Pl.worldPos), suit: Pl.suit, health: Pl.health, lamp: Pl.lamp };
    if (Pl.eva) { p.where = 'inside'; p.local = [-7.4, 0, 0]; p.yaw = -Math.PI / 2; p.pitch = 0; }
    else if (Pl.seated) { p.local = [Ship.seat.x, 0, Ship.seat.z + 1.15]; }
    return {
      ver: VER, ts: Date.now(), loc,
      f: { pos: v(F.pos), yaw: F.yaw, pitch: F.pitch, state: F.state === 'landed' ? 'landed' : 'flying' },
      p, perm: G.perm, visited: G.visited, ent: G.entState, social: G.social.exportState(), law: G.law.exportState(), cart: G.cart ? G.cart.exportState() : null, war: G.war ? G.war.exportState() : null, cosmic: G.cosmic ? G.cosmic.exportState() : null,
      flags: { firstExit: !!G.firstExit, firstEva: !!G.firstEva, landedTold: !!G.landedTold }
    };
  }
  function read(slot) { try { const d = JSON.parse(localStorage.getItem(key(slot))); return d && d.ver === VER ? d : null; } catch (e) { return null; } }
  function write(slot) {
    if (!canSave()) { UI.toast('No se puede guardar ahora mismo.', 2200); return false; }
    try { localStorage.setItem(key(slot), JSON.stringify(snapshot())); return true; }
    catch (e) { UI.toast('No se pudo guardar (almacenamiento del navegador no disponible).', 3200); return false; }
  }
  function del(slot) { try { localStorage.removeItem(key(slot)); } catch (e) { } }

  function placeName(d) {
    if (d.loc.t === 'space') return 'En el espacio';
    if (d.loc.t === 'liminal') return 'Liminal Space';
    if (d.loc.t === 'council') return 'Nave del Consejo';
    if (d.loc.t === 'clan') return 'Fortaleza Sertitniev';
    if (d.loc.t === 'dimension') { const x = DIM_BY_ID[d.loc.id]; return 'Dimensión · ' + (x ? x.name : d.loc.id); }
    const pl = PLANETS.find(q => q.id === d.loc.id); return pl ? pl.name : d.loc.id;
  }
  function describe(d) {
    const dt = new Date(d.ts), pad = n => String(n).padStart(2, '0');
    const where = d.p.where === 'outside' ? 'a pie' : (d.f.state === 'landed' ? 'en la nave (aterrizada)' : 'en la nave');
    return placeName(d) + ' · ' + where + '<small>' + pad(dt.getDate()) + '/' + pad(dt.getMonth() + 1) + '/' + dt.getFullYear() + ' ' + pad(dt.getHours()) + ':' + pad(dt.getMinutes()) + ' · ' + Object.keys(d.visited || {}).length + ' mundos visitados</small>';
  }

  // ---- restaurar al jugador ----
  function applyPlayer(w, d) {
    const F = G.fly, Pl = G.player, p = d.p;
    Pl.suit = !!p.suit; Pl.health = Math.max(1, p.health || 100); Pl.lamp = !!p.lamp; Pl.seated = false; Pl.eva = false; Pl.weapon.drawn = false; Pl.vel.set(0, 0, 0); Pl.vy = 0;
    if (p.where === 'outside' && F.state === 'landed') {
      Pl.where = 'outside'; Pl.worldPos.set(p.wpos[0], p.wpos[1], p.wpos[2]); Pl.worldPos.y = Math.max(Pl.worldPos.y, w.groundY(Pl.worldPos.x, Pl.worldPos.z)); Pl.yaw = p.yaw; Pl.pitch = p.pitch; Pl.onGround = true;
      Bot.attach('world', w.scene); Bot.placeNear(Pl.worldPos.x + 1.2, Pl.worldPos.y + 1.2, Pl.worldPos.z + 1);
      G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: null });
    } else {
      Pl.where = 'inside'; Pl.local.set(p.local[0], p.local[1], p.local[2]); Pl.yaw = p.yaw; Pl.pitch = p.pitch;
      Bot.attach('ship', Ship.group); Bot.placeNear(Pl.local.x - 1.2, 1, Pl.local.z + 0.8);
      G.post.setScenes({ base: w.scene, baseCam: w.cam, ship: Ship.scene, shipCam: Ship.cam });
    }
  }
  function applyFlight(w, d) {
    const F = G.fly, f = d.f;
    F.pos.set(f.pos[0], f.pos[1], f.pos[2]); F.yaw = F.tyaw = f.yaw; F.pitch = F.tpitch = f.pitch; F.roll = 0; F.vel.set(0, 0, 0); F.t = 0;
    if (f.state === 'landed') { F.state = 'landed'; w.addLandedShip(F.pos.clone(), F.yaw); w.interacts = w.interacts || []; }
    else { F.state = 'flying'; F.vel.set(-Math.sin(F.yaw) * 30, 0, -Math.cos(F.yaw) * 30); }
  }

  async function load(slot) {
    const d = read(slot); if (!d) { UI.toast('Esa ranura está vacía.', 2000); return false; }
    if (G.busy || G.hyper) return false;
    if (G.state === 'boot') { $s('saves').classList.add('hidden'); await startGame(slot); return true; }
    const F = G.fly, Pl = G.player;
    // cerrar paneles
    $s('saves').classList.add('hidden'); $s('pause').classList.add('hidden'); $s('help').classList.add('hidden');
    if (G.state === 'paused') { G.state = 'play'; G.requestLock(); }
    // progreso
    G.perm = Object.assign({}, d.perm); G.visited = Object.assign({}, d.visited); G.declined = {};
    Object.keys(G.entState).forEach(k => { if (d.ent && d.ent[k]) Object.assign(G.entState[k], d.ent[k]); });
    G.social.importState(d.social); G.law.importState(d.law); if (G.cart) G.cart.importState(d.cart); if (G.war) G.war.importState(d.war); if (G.cosmic) G.cosmic.importState(d.cosmic);
    G.firstExit = d.flags.firstExit; G.firstEva = d.flags.firstEva; G.landedTold = d.flags.landedTold; G.tutOff = true;
    UI.hidePrompt(); Pl.eva = false;
    const quiet = { quiet: true };
    if (d.loc.t === 'planet') {
      const def = PLANETS.find(q => q.id === d.loc.id); if (!def) return false;
      await enterWorldFn(def, 'planet', Object.assign({ spawn: { x: d.f.pos[0], y: 0, z: d.f.pos[2] }, alt: d.f.pos[1], restore: w => { applyFlight(w, d); applyPlayer(w, d); } }, quiet));
    } else if (d.loc.t === 'dimension') {
      const dm = DIM_BY_ID[d.loc.id]; if (!dm) return false;
      await enterWorldFn(Object.assign({ cfg: G.dims.cfgFor(d.loc.id) }, dm), 'dimension', Object.assign({ spawn: { x: d.f.pos[0], y: 0, z: d.f.pos[2] }, alt: d.f.pos[1], restore: w => { applyFlight(w, d); applyPlayer(w, d); } }, quiet));
    } else if (d.loc.t === 'council') {
      G.busy = true; await UI.fade(1, 600, 'CARGANDO PARTIDA'); G.busy = false; await G.councilInt.enterRestore(w => { applyFlight(w, d); applyPlayer(w, d); if (G.law.S.jailed) G.councilInt.setCell(true); });
    } else if (d.loc.t === 'clan') {
      G.busy = true; await UI.fade(1, 600, 'CARGANDO PARTIDA'); G.busy = false; await G.clanInt.enterRestore(w => { applyFlight(w, d); applyPlayer(w, d); });
    } else if (d.loc.t === 'liminal') {
      G.busy = true; await UI.fade(1, 600, 'CARGANDO PARTIDA'); G.busy = false;
      await enterLiminalFn(w => { applyPlayer(w, d); });
    } else {
      // espacio abierto
      G.busy = true; await UI.fade(1, 700, 'CARGANDO PARTIDA');
      if (G.world) { G.world.dispose(); G.world = null; }
      if (Pl.where === 'outside') Pl.where = 'inside';
      G.loc = 'space'; F.visible = true; F.pos.set(d.f.pos[0], d.f.pos[1], d.f.pos[2]); F.yaw = F.tyaw = d.f.yaw; F.pitch = F.tpitch = d.f.pitch; F.roll = 0; F.vel.set(0, 0, 0); F.state = 'flying';
      S.sunDirU.value.copy(SUN_DIR); A.setMood(A.moods.space); A.setDrone([55, 82.4, 110], 0.05, 'sine'); A.wind(0); applySpacePostFn(); UI.setTop('', '', ''); UI.warnBig('');
      const fake = { scene: S.scene, cam: S.cam }; applyPlayer(fake, d); G.post.setScenes({ base: S.scene, baseCam: S.cam, ship: Ship.scene, shipCam: Ship.cam });
      await UI.fade(0, 900, ''); G.busy = false;
    }
    UI.toast('Partida cargada.', 2400);
    return true;
  }

  // ---- interfaz ----
  function refreshPanel() {
    const box = $s('saveList'); box.innerHTML = '';
    const inGame = G.state !== 'boot' && canSave();
    SLOTS.forEach(s => {
      const d = read(s), row = document.createElement('div'); row.className = 'saveRow';
      const info = document.createElement('div'); info.className = 'saveInfo';
      info.innerHTML = '<b>' + (s === 'auto' ? 'Autoguardado' : 'Ranura ' + s) + '</b><span>' + (d ? describe(d) : '<i>vacía</i>') + '</span>';
      row.appendChild(info);
      const mk = (txt, fn, off, cls) => { const b = document.createElement('button'); b.className = 'btn small' + (cls ? ' ' + cls : ''); b.textContent = txt; b.disabled = !!off; b.onclick = fn; row.appendChild(b); };
      if (s !== 'auto') mk('Guardar', () => { if (write(s)) { UI.toast('Partida guardada en la ranura ' + s + '.', 2200); refreshPanel(); } }, !inGame);
      mk('Cargar', () => load(s), !d);
      if (s !== 'auto') mk('Borrar', () => { del(s); refreshPanel(); }, !d, 'warn');
      box.appendChild(row);
    });
    $s('saveNote').textContent = inGame ? '' : (G.state === 'boot' ? '' : 'No se puede guardar durante transiciones, aterrizajes o hiper viajes.');
  }
  function open() { refreshPanel(); $s('saves').classList.remove('hidden'); }
  function close() { $s('saves').classList.add('hidden'); }

  $s('btnSaves').onclick = open; $s('btnSavesClose').onclick = close;
  $s('btnStartSaved').onclick = open;

  // autoguardado cada 90 s de juego
  setInterval(() => { if (G.state === 'play' && canSave() && !UI.dialogOpen && !UI.mapOpen) write('auto'); }, 90000);

  // referencias a funciones de main.js (declaradas allí como funciones globales)
  const enterWorldFn = (...a) => enterWorld(...a), enterLiminalFn = r => enterWorldLiminal(r), applySpacePostFn = () => applySpacePost();

  return { write, read, load, open, close, snapshot, del, SLOTS };
})();

