/* ============================================================
   NINPHADORAH — court_luxury.js
   EL TRONO, LA CORTE Y LOS LUJOS del Jefe del Clan y del Emperador.
   · Sentarte en el trono (E junto al estrado; W/A/S/D para levantarte).
   · Una corte de cortesanos, bufones y guardias que pasea y te adula.
   · Menú de lujos: el Clan tiene unos pocos, de hierro y fuego; el
     Consejo muchos más (banquetes, balnearios, orquestas, fuegos…).
   Cada lujo cuesta (o rinde) monedas, cambia los indicadores del reino
   y tiene enfriamiento. Estado: W.S.chief.lux = { id: segundos }.
   ============================================================ */
'use strict';

(function () {
  const C = G.chief, W = G.war, CI = G.councilInt, Pl = G.player, V = THREE.Vector3;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/</g, '&lt;');
  const LX = C.lux = {};
  LX.seated = false; C.seated = false;

  // ---------- dónde está el trono en cada nave (todo plano: el estrado es sólido, así que te sientas por «teletransporte» suave) ----------
  const SEAT = {
    clan: { x: 0, y: 2.1, z: -276.6, standZ: -272, ix: 0, iy: 1.6, iz: -268, ir: 20, label: 'Sentarte en el trono del Jefe' },
    council: { x: 0, y: 4.6, z: -541.6, standZ: -539, ix: 0, iy: 3.2, iz: -538, ir: 12, label: 'Sentarte en el trono del Emperador' },
    tribunal: { x: 0, y: 11.8, z: -461, standZ: -457.2, ix: 0, iy: 11.2, iz: -456, ir: 8, label: 'Sentarte en el trono del Tribunal Supremo' }
  };
  LX.key = null;   // qué trono ocupas: null = el de la sala; 'tribunal' = el gran trono del Tribunal Supremo
  const seatNow = () => SEAT[LX.key || kind()];

  // ---------- el estrado del trono es transitable para todos (los dos bandos): rampa/escalones en lugar de bloque sólido ----------
  const DAIS = {
    clan: { rects: [[-15, -282, 15, -256, 0.56], [-11, -281.5, 11, -262.5, 1.11], [-6.5, -279.5, 6.5, -268.5, 1.66]], skirt: 1.6, old: [-15, -282, 15, -256], seat: [-3, -280.5, 3, -274.5] },
    council: { rects: [[-11, -551, 11, -537, 3.2]], skirt: 5.5, old: [-11, -551, 11, -537], seat: [-3.4, -548.6, 3.4, -542.4] }
  };
  function openDais(w) {
    const D0 = DAIS[w.kind]; if (!D0 || w._dais) return; w._dais = 1;
    const fn = (x, z) => { let h = 0; for (const [x0, z0, x1, z1, t] of D0.rects) { if (x >= x0 && x <= x1) { if (z >= z0 && z <= z1) h = Math.max(h, t); else if (z > z1 && z < z1 + D0.skirt) h = Math.max(h, t * (1 - (z - z1) / D0.skirt)); } } return h; };
    w.heightAt = fn; w.groundY = fn;
    const o = D0.old, s = D0.seat; for (const c of CI.state().colliders) if (c.x0 === o[0] && c.z0 === o[1] && c.x1 === o[2] && c.z1 === o[3]) { c.x0 = s[0]; c.z0 = s[1]; c.x1 = s[2]; c.z1 = s[3]; }   // solo queda sólido el sillón
  }
  (function patchFinish() { const fin = CI.finish; CI.finish = function (w) { const r = fin.apply(this, arguments); try { openDais(w); } catch (e) { console.error('DAIS', e); } return r; }; })();

  // ---------- lujos ----------
  // fx como en las audiencias; fx.$ negativo = coste. heal = recupera la salud. cd = enfriamiento en segundos
  const LUX = {
    clan: [
      { id: 'asado', n: 'Asado del Jefe', d: 'Un cuarto de jabalí de los cazaderos, recién salido del fuego. Recuperas toda la salud.', fx: { m: 2 }, cd: 120, heal: 1, say: 'Te sirven el mejor trozo ante todo el Salón. Nadie se atreve a mirar tu plato.', tone: 'feast' },
      { id: 'gaitas', n: 'Concierto de gaitas y tambores', d: 'Veinte tamborileros y cuatro gaiteros desafinados. Con mucho entusiasmo.', fx: { $: -40, m: 4, r: 1 }, cd: 150, say: 'El Salón retumba. Los vasos de cerveza bailan solos sobre las mesas.', tone: 'music' },
      { id: 'arena', n: 'Combates en tu honor', d: 'Los mejores guerreros se parten las costillas por tu aprobación.', fx: { $: -60, r: 4, m: 2, c: -2 }, cd: 200, say: 'Crujen huesos, rugen los palcos y alguien pierde un diente… que te dedican.', tone: 'fight' },
      { id: 'bano', n: 'Baño de pieles y aguardiente', d: 'Una tina humeante junto a la hoguera. Recuperas toda la salud.', fx: { m: 1 }, cd: 150, heal: 1, say: 'Vapor, aguardiente y silencio. Hasta los centinelas bajan la voz.', tone: 'bath' },
      { id: 'caza', n: 'Cacería de honor', d: 'Tus cazadores traen presas de los mundos vecinos y las depositan a tus pies.', fx: { c: 5, r: 2 }, cd: 240, say: 'Tres bestias abatidas, un cazador herido y cuatro canciones nuevas sobre ti.', tone: 'horn' },
      { id: 'tributo', n: 'Recibir tributos de las aldeas', d: 'Las aldeas desfilan con cestas, monedas y miradas al suelo.', fx: { $: 150, m: -3 }, cd: 300, say: 'Las cestas se apilan. La mitad estaba prometida a otro. Pero el Jefe es el Jefe.', tone: 'coin' },
      { id: 'estatua', n: 'Ordenar esculpir tu estatua', d: 'Un escultor de roca y un exceso de ego. Prestigio duradero.', fx: { $: -300, r: 6, m: 3 }, cd: 600, say: 'El escultor te saca la nariz mucho más grande. Nadie osa decírtelo.', tone: 'chime' },
      { id: 'bardo', n: 'Que el bardo cante tus gestas', d: 'Ciento cuarenta versos sobre ti, y cada vez eres más alto.', fx: { $: -20, m: 3, r: 2 }, cd: 120, say: 'En la balada ya has derribado una luna con un estornudo.', tone: 'music' }
    ],
    council: [
      { id: 'banquete', n: 'Banquete de nueve platos', d: 'Nebulosa glaseada, caviar de cometa y un postre que cambia de color. Recuperas toda la salud.', fx: { $: -120, m: 4, r: 2 }, cd: 120, heal: 1, say: 'Nueve platos, nueve brindis y un camarero que llora de emoción.', tone: 'feast' },
      { id: 'orquesta', n: 'Orquesta de cámara de Lyra', d: 'Cuarenta instrumentos que ni se pueden nombrar, bajo una cúpula de cristal.', fx: { $: -80, m: 5, r: 1 }, cd: 150, say: 'Las cuerdas hacen vibrar el aire. Los vitrales cantan una octava por debajo.', tone: 'music' },
      { id: 'danza', n: 'Bailarines del Anillo Estelar', d: 'Danzas de gravedad cero ante los ventanales. Aplauden hasta los guardias.', fx: { $: -100, m: 6, r: 1 }, cd: 180, say: 'Giran sin tocar el suelo mientras las estrellas pasan detrás de ellos.', tone: 'chime' },
      { id: 'balneario', n: 'Balneario de gravedad cero', d: 'Flotas en agua tibia rodeado de burbujas luminosas. Recuperas toda la salud.', fx: { $: -90, m: 3 }, cd: 150, heal: 1, say: 'Flotas. Piensas en nada. Una burbuja te susurra que eres un buen Emperador.', tone: 'bath' },
      { id: 'sommelier', n: 'Cata con el sommelier galáctico', d: 'Siete vinos, tres siglos y un olor a madera de planeta extinto.', fx: { $: -70, m: 3, r: 2 }, cd: 150, say: '«Notas de supernova, final largo». Asientes como si lo hubieras entendido.', tone: 'chime' },
      { id: 'masaje', n: 'Masaje imperial de cuatro manos', d: 'Diez masajistas, cuarenta manos y una paciencia infinita. Recuperas toda la salud.', fx: { $: -60, m: 2 }, cd: 120, heal: 1, say: 'Las preocupaciones del reino se deshacen entre nudos de espalda.', tone: 'bath' },
      { id: 'planetario', n: 'Planetario privado del Observatorio', d: 'Un astrónomo te cuenta qué mundos ya son tuyos, y cuáles lo serán.', fx: { m: 2, r: 1 }, cd: 120, say: 'Millones de estrellas giran sobre tu cabeza. Ninguna se atreve a apagarse.', tone: 'chime' },
      { id: 'galeria', n: 'Galería de arte requisado', d: 'Obras maestras de veinte culturas, «temporalmente prestadas» al Consejo.', fx: { $: -200, r: 5, m: 2 }, cd: 300, say: 'Un cuadro llora, otro se mueve y un tercero tiene tu cara. Cuidado: es el espejo.', tone: 'chime' },
      { id: 'regata', n: 'Regata de naves nobles', d: 'Los yates de la aristocracia compiten alrededor de la ciudadela.', fx: { $: -150, r: 4, m: 4 }, cd: 240, say: 'Velas solares abiertas, destellos dorados y un duque que choca contra un asteroide.', tone: 'horn' },
      { id: 'fuegos', n: 'Fuegos artificiales sobre el Tribunal', d: 'Una tormenta de color en pleno vacío. Las estrellas aplauden en silencio.', fx: { $: -180, m: 8, r: 2 }, cd: 300, say: 'El espacio se tiñe de oro y púrpura. Los jueces olvidan por un instante sus sentencias.', tone: 'boom' },
      { id: 'sastre', n: 'Sastre imperial', d: 'Una capa nueva, una corona de repuesto y tres medidas que no cuadran.', fx: { $: -250, r: 3, m: 1 }, cd: 400, say: 'La capa cae sobre tus hombros con un siseo de seda estelar. Te sienta fatal… y a todos les encanta.', tone: 'chime' },
      { id: 'jardin', n: 'Paseo por los jardines colgantes', d: 'Cascadas, mariposas de cristal y una mesa de té en el aire.', fx: { m: 3, c: 2 }, cd: 120, heal: 1, say: 'Las mariposas se posan en tu corona. Un jardinero te ofrece té. Lo aceptas.', tone: 'bath' },
      { id: 'bufones', n: 'Los bufones de la corte', d: 'Seis bufones, un pavo real y un chiste sobre el Fiscal.', fx: { $: -30, m: 4 }, cd: 90, say: 'Te ríes tanto que se te cae la corona. Los cortesanos se ríen mucho más tarde, por si acaso.', tone: 'music' },
      { id: 'criocamara', n: 'Cámara de criostasis de belleza', d: 'Veinte minutos a -200 °. Salís diez años más joven y bastante morado.', fx: { $: -140, r: 2, m: 2 }, cd: 240, heal: 1, say: 'Sales fresco como un recién nacido. Un recién nacido de cristal, pero fresco.', tone: 'bath' },
      { id: 'carruaje', n: 'Paseo en el carruaje volador', d: 'Seis alicornios mecánicos te pasean por la Gran Avenida entre vítores.', fx: { $: -300, r: 6, m: 4 }, cd: 480, say: 'Pétalos de oro caen sobre la multitud. Alguien intenta recogerlos; los guardias lo evitan con tacto.', tone: 'horn' },
      { id: 'corona', n: 'Corona de platino y estrellas', d: 'La joya más cara del Consejo. Pesa lo que pesan las decisiones.', fx: { $: -600, r: 8, m: 3 }, cd: 900, say: 'Seis siglos de orfebrería sobre tu cabeza. Se te inclina el cuello. A todos les encanta.', tone: 'chime' }
    ]
  };
  LX.LIST = LUX;

  // ---------- trono ----------
  const kind = () => C.side();
  LX.throne = function (w) {
    if (!w || w._throne) return; w._throne = 1; const S = SEAT[w.kind === 'council' ? 'council' : 'clan'];
    CI.interact({ pos: new V(S.ix, S.iy, S.iz), r: S.ir, label: () => LX.seated ? 'Pedir un lujo a la corte' : S.label, enabled: () => C.isChief() && C.side() === (w.kind === 'council' ? 'council' : 'clan') && !G.busy && !(LX.seated && LX.key === 'tribunal'), act: () => { if (!LX.seated) LX.sit(); LX.menu(); } });
    if (w.kind === 'council') {   // el gran trono del Tribunal Supremo (al fondo del escenario)
      const T = SEAT.tribunal;
      CI.interact({ pos: new V(T.ix, T.iy, T.iz), r: T.ir, label: () => LX.seated && LX.key === 'tribunal' ? (C.bench && C.bench.pending() ? 'Abrir la sesión del Tribunal' : 'Pedir un lujo a la corte') : T.label, enabled: () => C.isCouncilChief() && !G.busy, act: () => { if (!LX.seated || LX.key !== 'tribunal') { if (LX.seated) LX.stand(); LX.sit('tribunal'); if (C.bench && C.bench.pending()) { setTimeout(() => C.bench.session(), 900); return; } } if (C.bench && C.bench.pending() && LX.seated) return C.bench.session(); LX.menu(); } });
    }
  };
  LX.sit = function (key) {
    LX.key = key || null; const S = seatNow(); if (!S || !C.isChief() || G.busy) { LX.key = null; return; } LX.seated = C.seated = true; Pl.weapon.drawn = false; Pl.worldPos.set(S.x, S.y, S.z); Pl.vel.set(0, 0, 0); Pl.vy = 0; Pl.yaw = LX.yaw != null ? LX.yaw : Math.PI; Pl.pitch = -0.05;
    UI.toast(LX.key === 'tribunal' ? 'Presides el Tribunal Supremo desde tu trono. Las audiencias se celebran aquí: tú decides. Pulsa E para pedir un lujo; W/A/S/D para levantarte.' : 'Te sientas en el trono. Mira a tu corte. Pulsa E para pedir un lujo; W/A/S/D para levantarte.', 5600); A.play('ok');
  };
  LX.stand = function () {
    if (!LX.seated) return; const S = seatNow(); LX.seated = C.seated = false; LX.key = null; Pl.worldPos.set(S.x, G.world.heightAt(S.x, S.standZ), S.standZ); Pl.vel.set(0, 0, 0); Pl.vy = 0; Pl.onGround = true; Pl.yaw = Math.PI; Pl.pitch = 0;
  };
  LX.update = function (dt) {
    const c = W.S.chief; if (c && c.lux) for (const k in c.lux) if (c.lux[k] > 0) c.lux[k] -= dt;
    if (!LX.seated) return;
    if (!C.isChief() || !G.world || G.world.kind !== kind() || Pl.where !== 'outside') { LX.seated = C.seated = false; LX.key = null; return; }
    const S = seatNow(), K = G.input && G.input.keys || {};
    if (!G.busy && !UI.dialogOpen && (K.KeyW || K.KeyA || K.KeyS || K.KeyD)) { LX.stand(); return; }
    Pl.worldPos.set(S.x, S.y, S.z); Pl.vel.set(0, 0, 0); Pl.vy = 0;
  };

  // ---------- menú de lujos ----------
  let flashEl = null;
  function flash(col) {
    if (!flashEl) { flashEl = document.createElement('div'); flashEl.style.cssText = 'position:fixed;inset:0;z-index:29;pointer-events:none;opacity:0;transition:opacity .35s'; document.body.appendChild(flashEl); }
    flashEl.style.background = 'radial-gradient(ellipse at 50% 55%,' + col + ',rgba(0,0,0,0) 70%)'; flashEl.style.opacity = '0.8'; setTimeout(() => { flashEl.style.opacity = '0'; }, 500);
  }
  const TONES = { feast: [262, 330, 392, 523], music: [330, 392, 440, 494, 659], fight: [110, 98, 110, 82], bath: [196, 262, 330], horn: [196, 294, 392], coin: [988, 1319, 1568], chime: [523, 659, 784, 1047], boom: [82, 196, 440, 880, 1320] };
  function playTone(k) { (TONES[k] || TONES.chime).forEach((f, i) => setTimeout(() => A.tone(f, 0.55, k === 'fight' || k === 'boom' ? 'sawtooth' : 'triangle', 0.07, null, 0, f * 0.98), i * 140)); }
  function html() {
    const c = W.S.chief, list = LUX[kind()], g = C.cfg(); C.useCfg();
    let h = `<p>${kind() === 'council' ? 'Desde tu trono dorado, el Tribunal entero espera tu capricho.' : 'Sentado en el trono de astas y huesos, el Clan espera tu capricho.'} Cada lujo cuesta (o rinde) monedas y cambia el humor de tu reino. <span style="color:var(--dim)">Tienes <b>${G.cart ? G.cart.coins : 0} ¢</b> · ${list.length} lujos disponibles.</span></p>`;
    h += list.map(l => { const cd = (c.lux && c.lux[l.id]) || 0, ok = cd <= 0 && C.canPay(l.fx), cost = l.fx.$ || 0; const eff = Object.keys(l.fx).filter(k => k !== '$').map(k => (l.fx[k] > 0 ? '+' : '') + l.fx[k] + ' ' + ({ m: g.stats[0], r: g.stats[1], c: g.stats[2], h: g.stats[3] }[k])).join(' · ');
      return `<div class="row"><span class="nm"><b>${esc(l.n)}</b><small>${esc(l.d)}</small><small style="color:#ffcf8a">${esc(eff)}${l.heal ? ' · salud completa' : ''}${cost ? ' · ' + (cost < 0 ? 'cuesta ' + (-cost) : 'rinde ' + cost) + ' ¢' : ''}</small></span><span class="rt">${cd > 0 ? `<span class="pr">${Math.ceil(cd)} s</span>` : ''}<span class="btn2 ${ok ? 'clan' : 'off'}" data-lx="${l.id}">DISFRUTAR</span></span></div>`; }).join('');
    return h;
  }
  LX.menu = function () {
    if (!C.isChief()) return false;
    return W.modal({ title: kind() === 'council' ? 'LA CORTE DEL EMPERADOR' : 'LA CORTE DEL JEFE', sub: kind() === 'council' ? 'Lujos del Consejo Intergaláctico' : 'Placeres del Clan Sertitniev', html: html(), keys: ['KeyK'], foot: 'Esc: cerrar · K: gobernar', buttons: [{ t: 'GOBERNAR (K)', cls: 'clan', f: () => { W.closeModal(); setTimeout(() => C.openPanel(), 80); } }], onRender: wire, onClose: () => { } });
  };
  function wire(m) {
    m.querySelectorAll('[data-lx]').forEach(b => b.onclick = () => {
      if (b.classList.contains('off')) return; const l = LUX[kind()].find(x => x.id === b.dataset.lx), c = W.S.chief; if (!l || (c.lux[l.id] || 0) > 0 || !C.canPay(l.fx)) return;
      C.applyFx(l.fx); c.lux[l.id] = l.cd; c.enjoyed = (c.enjoyed || 0) + 1; c.log.unshift('Lujo: ' + l.n); if (l.heal) { Pl.health = 100; UI.damageFlash && 0; }
      UI.subtitle(l.say, 6000); playTone(l.tone); flash(kind() === 'council' ? 'rgba(255,224,138,.55)' : 'rgba(255,140,40,.55)'); UI.toast(l.n.toUpperCase() + (l.heal ? ' · salud al máximo' : ''), 3000); C.refreshHud();
      W.setModalContent({ html: html() });
    });
  }
  window.addEventListener('keydown', e => { if (e.code === 'KeyE' && LX.seated && !G.busy && !UI.dialogOpen && G.state === 'play') { /* el interactuar de la corte ya abre el menú; esto es un respaldo */ } });

  // ---------- la corte: cortesanos que pasean y te adulan ----------
  const FLAT_CLAN = ['¡Larga vida al Jefe!', 'Hoy has comido más que ningún Jefe antes. Los antiguos lloran de orgullo.', 'Te presento mis respetos y mi segunda mejor hacha.', 'Dicen que el Consejo tiembla al oír tu nombre. Yo creo que es el reflujo.'];
  const FLAT_COUNCIL = ['Majestad, la nave brilla más cuando pasáis.', 'Permitidme deciros que esa corona os favorece enormemente.', 'Los informes dicen que el pueblo os adora. Los informes los escribo yo.', '¿Una copa de nebulosa, Majestad? Por favor, aceptadla: me dan una comisión.', 'El ministro de Hacienda os manda saludos y una factura. Ya hablaremos de la factura.', 'Excelencia, un brindis: por vos, por el Consejo… y por mí.'];
  const JOKES = ['¿Cuántos jueces hacen falta para cambiar una bombilla? Tres: uno la cambia, otro la condena y otro la absuelve.', 'Majestad, el Fiscal ha perdido el sombrero… por tercera vez esta semana. En el Tribunal.', '¡Me han dicho que un Emperador no se ríe! Así que mirad cómo me rio yo.'];
  LX.court = function (w) {
    if (!w || w._court) return; w._court = 1; const CN = G.cnpc, rng = mulberry32((Date.now() & 0xffffff) >>> 0), put = (o) => CI.npc(w, o);
    if (w.kind === 'council') {
      const area = [-22, -536, 22, -498];
      for (let i = 0; i < 14; i++) { const x = -20 + (i % 7) * 6.5, z = -500 - Math.floor(i / 7) * 14 - rng() * 8; put({ kind: 'civ', role: 'adulto', x, z, yaw: rng() * 6, seed: 9100 + i, name: (i % 3 === 0 ? 'Duque ' : i % 3 === 1 ? 'Condesa ' : 'Chambelán ') + CN.makeName(rng), lines: FLAT_COUNCIL, state: 'wander', area, speed: 0.9, cloth: ['#d4aa4c', '#7a1426', '#2b3556', '#8a70b8'][i % 4] }); }
      put({ kind: 'civ', role: 'adulto', x: 6, z: -520, yaw: 2, seed: 9150, name: 'Bufón Pimpín', lines: JOKES, state: 'wander', area: [-12, -530, 12, -515], speed: 1.6, cloth: '#e8802a' });
      put({ kind: 'civ', role: 'adulto', x: -14, z: -542, yaw: 0.4, seed: 9151, name: 'Arpista de la corte', lines: ['Un arpa no es un lujo. Es una opinión con cuerdas.', '¿Algo de Lyra, Majestad? ¿O preferís mi repertorio de lamentos?'] });
      put({ kind: 'civ', role: 'adulto', x: 14, z: -542, yaw: -0.4, seed: 9152, name: 'Violonchelista imperial', lines: ['Toco para vos, Majestad. Y para el techo, que ya me conoce.'] });
    } else {
      const area = [-14, -252, 14, -236];
      const mk = [['civil', 'Bardo'], ['civil', 'Cocinero real'], ['civil', 'Cantinera'], ['civil', 'Tamborilero'], ['guerrero', ''], ['guerrero', ''], ['capitan', ''], ['herrero', '']];
      mk.forEach(([t, ti], i) => G.clanInt.npc(w, { type: t, x: -10 + i * 3, z: -248 + (i % 3) * 5, yaw: rng() * 6, seed: 9200 + i, state: 'wander', area, speed: 0.9, name: ti ? ti + ' ' + G.clan.makeName(rng) : undefined, lines: FLAT_CLAN }));
    }
    // el CONSEJERO: de pie junto al trono; es quien te trae los problemas y las audiencias
    const adv = w.kind === 'council'
      ? put({ kind: 'civ', role: 'adulto', x: 5.2, z: -541.5, y: 3.2, yaw: 0, seed: 9170, name: 'Chambelán Lord Vexil', lines: ['Majestad, estoy a vuestra derecha, como siempre. Y a vuestra izquierda, por si acaso.'], cloth: '#7a1426' })
      : G.clanInt.npc(w, { type: 'civil', x: 4.4, z: -273.5, y: 1.66, yaw: 0, seed: 9171, name: 'Consejero Bjorn el Cano', lines: ['Aquí estoy, Jefe. Hablo poco, escucho mucho y aconsejo cuando me lo piden… o cuando no.'] });
    adv.y = adv.pos.y = w.heightAt(adv.pos.x, adv.pos.z); adv._counselor = true; adv._home = { x: adv.pos.x, z: adv.pos.z }; adv.state = 'idle'; adv.route = null; C.counselor = adv;
    adv.talk = function () { const c = W.S.chief; if (c && c.q.length && C.talk && !C.talk.on) { C.talk.run(this); return; } this.say(c ? 'Nada urgente, ' + (w.kind === 'council' ? 'Majestad' : 'Jefe') + '. Cuando haya un asunto, yo mismo os lo traeré. ¿Repasamos la guerra?' : '…'); if (c) C.openPanel('guerra'); };
  };
  C.court = LX.court;  C.dressThrone = LX.throne;
  W.dbg && Object.assign(W.dbg, {
    lsit: () => { LX.sit(); console.log('DBGLSIT', LX.seated); },
    lseat: v => { const a = String(v).split('/').map(Number), S = SEAT[kind()]; S.x = a[0]; S.y = a[1]; S.z = a[2]; LX.yaw = a[3]; console.log('DBGLSEAT', JSON.stringify(S)); },
    ldais: () => { const w = G.world, pts = w.kind === 'clan' ? [[0, -250], [0, -257], [0, -266], [0, -272], [0, -277]] : [[0, -530], [0, -534], [0, -538], [0, -545]]; console.log('DBGLDAIS', w.kind, pts.map(p => p.join(',') + ':' + w.heightAt(p[0], p[1]).toFixed(2) + (w.collide(p[0], p[1], 0.45).z === p[1] ? '' : '*')).join(' ')); },
    lstand: () => { LX.stand(); console.log('DBGLSTAND', LX.seated); },
    lmenu: () => console.log('DBGLMENU', LX.menu()),
    lthrone: () => { const w = G.world; LX.throne(w); LX.court(w); console.log('DBGLTHRONE', w && w.kind); },
    lbuy: v => { const e = document.querySelector('#warModal [data-lx="' + v + '"]'); console.log('DBGLBUY', v, !!e); e && e.click(); }
  });
})();
