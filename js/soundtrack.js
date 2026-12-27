/* ============================================================
   NINPHADORAH — soundtrack.js   (G.score)
   Banda sonora: el leitmotiv «Despegue» en Re menor (Dm/dórico), 85 BPM, 4/4.
   Melodía: D4 A4 Bb4 A4 F4 G4 E4 D4 (2,2,1,1,2,1,1,4 tiempos)
   Acordes (un compás cada uno): Dm · Bb · Gm · A(sus4)
   Sustituye a la música generativa de audio.js: A.setMood() ahora elige
   una ESCENA y el mismo tema se reorquesta:
     menu     todo: pad + arpegio + sub + metales + percusión electrónica
     explore  planetas / nave: piano eléctrico o arpa, eco, sin batería
     space    vacío espacial: pad, arpegio lejano, melodía rara en campanas
     dark     liminal / infierno / entidades: coro grave, sub, melodía escasa
     combat   130 BPM, bajo distorsionado, melodía staccato, batería
   El combate se detecta solo (batalla de guerra, daño al jugador, alarmas).
   ============================================================ */
'use strict';
G.score = (function () {
  const SC = {
    scene: null, want: 'menu', forced: null, combatT: 0, bar: 0, cycle: 0, t: 0, timer: null,
    bpm: 85, bus: null, echo: null, dist: null, an: null, on: true
  };
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  const MEL = [[62, 0, 2], [69, 2, 2], [70, 4, 1], [69, 5, 1], [65, 6, 2], [67, 8, 1], [64, 9, 1], [62, 10, 4]];   // [midi, tiempo, duración]
  const CH = [[57, 62, 65], [58, 62, 65], [58, 62, 67], [57, 62, 64]];     // Dm, Bb, Gm, Asus4 (cerrados, octava 4)
  const ROOT = [38, 34, 31, 33];                                            // D2, Bb1, G1, A1
  const SCENES = {
    menu:    { bpm: 85,  drums: 1, pad: 1,    arp: 1,    bass: 'sub',  lead: 'brass', every: 1, oct: 0 },
    explore: { bpm: 80,  drums: 0, pad: 0.7,  arp: 0.25, bass: 'sub',  lead: 'epiano', every: 2, oct: 0, harp: true },
    space:   { bpm: 72,  drums: 0, pad: 1,    arp: 0.55, bass: 'sub',  lead: 'bell',  every: 3, oct: 1 },
    dark:    { bpm: 66,  drums: 0, pad: 0.8,  arp: 0,    bass: 'sub',  lead: 'choir', every: 3, oct: -1 },
    combat:  { bpm: 130, drums: 2, pad: 0.45, arp: 1,    bass: 'dist', lead: 'stac',  every: 1, oct: 0 }
  };
  SC.SCENES = SCENES;

  // ---------- buses ----------
  function build() {
    const c = A.ctx; if (SC.bus || !c) return;
    SC.bus = c.createGain(); SC.bus.gain.value = 1; SC.bus.connect(A.music);
    // eco con realimentación para la melodía y el arpegio
    SC.echo = c.createDelay(2); SC.echo.delayTime.value = 0.7;
    const fb = c.createGain(); fb.gain.value = 0.38; const wet = c.createGain(); wet.gain.value = 0.5;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    SC.echo.connect(lp); lp.connect(fb); fb.connect(SC.echo); lp.connect(wet); wet.connect(SC.bus);
    SC.send = c.createGain(); SC.send.gain.value = 1; SC.send.connect(SC.echo);
    // distorsión para el bajo de combate
    SC.dist = c.createWaveShaper(); const n = 1024, cv = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(x * 9) * 0.7; } SC.dist.curve = cv; SC.dist.oversample = '2x';
    const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 900; SC.dist.connect(dl); dl.connect(SC.bus);
    SC.an = c.createAnalyser(); SC.an.fftSize = 2048; A.music.connect(SC.an);
  }

  // ---------- voces ----------
  // osc con envolvente ADSR simple; devuelve el nodo de ganancia
  function voice(o) {
    const c = A.ctx, t = o.t, g = c.createGain(), peak = o.g, atk = o.atk || 0.01, rel = o.rel || 0.2, dur = o.dur;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + atk);
    if (o.decay) g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * (o.sus != null ? o.sus : 0.0005)), t + atk + o.decay);
    else g.gain.setValueAtTime(peak, t + Math.max(atk, dur));
    const end = t + dur + rel; g.gain.exponentialRampToValueAtTime(0.0001, end);
    let out = g; if (o.filter) { const f = c.createBiquadFilter(); f.type = o.filter.type || 'lowpass'; f.Q.value = o.filter.q || 0.7; f.frequency.setValueAtTime(o.filter.f0, t); if (o.filter.f1) f.frequency.exponentialRampToValueAtTime(o.filter.f1, t + (o.filter.dt || dur)); g.connect(f); out = f; }
    (o.dest || [SC.bus]).forEach(d => out.connect(d));
    (o.parts || [{ type: o.type || 'sine', mul: 1, det: 0, a: 1 }]).forEach(p => {
      const os = c.createOscillator(); os.type = p.type || o.type || 'sine'; os.frequency.setValueAtTime(o.f * (p.mul || 1), t); os.detune.value = p.det || 0;
      if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib.hz; lg.gain.value = o.vib.cents; l.connect(lg); lg.connect(os.detune); l.start(t); l.stop(end + 0.05); }
      if (p.a != null && p.a !== 1) { const pg = c.createGain(); pg.gain.value = p.a; os.connect(pg); pg.connect(g); } else os.connect(g);
      os.start(t); os.stop(end + 0.05);
    });
    return g;
  }
  const SAW2 = [{ type: 'sawtooth', det: -9 }, { type: 'sawtooth', det: 9 }];
  const INST = {
    brass(f, t, d, v) { voice({ f, t, dur: d, g: 0.11 * v, atk: 0.07, rel: 0.25, parts: SAW2, filter: { f0: 500, f1: 2800, dt: 0.22, q: 2 }, vib: { hz: 5, cents: 9 }, dest: [SC.bus, SC.send] }); },
    epiano(f, t, d, v) { voice({ f, t, dur: d, g: 0.13 * v, atk: 0.006, decay: Math.max(1.2, d), sus: 0.02, rel: 0.4, parts: [{ type: 'sine' }, { type: 'sine', mul: 2, a: 0.28 }, { type: 'triangle', mul: 4, a: 0.05 }], dest: [SC.bus, SC.send] }); },
    harp(f, t, d, v) { voice({ f, t, dur: 0.1, g: 0.1 * v, atk: 0.004, decay: 1.4, sus: 0.001, rel: 0.4, parts: [{ type: 'triangle' }, { type: 'sine', mul: 2, a: 0.3 }], filter: { f0: 3400, f1: 700, dt: 1.2 }, dest: [SC.bus, SC.send] }); },
    bell(f, t, d, v) { voice({ f, t, dur: 0.05, g: 0.08 * v, atk: 0.003, decay: 2.8, sus: 0.0005, rel: 0.6, parts: [{ type: 'sine' }, { type: 'sine', mul: 2.76, a: 0.22 }, { type: 'sine', mul: 5.4, a: 0.1 }], dest: [SC.bus, SC.send] }); },
    choir(f, t, d, v) { voice({ f, t, dur: d, g: 0.07 * v, atk: 0.6, rel: 0.9, parts: [{ type: 'sawtooth', det: -12 }, { type: 'sawtooth', det: 0 }, { type: 'sawtooth', det: 12 }], filter: { f0: 520, f1: 900, dt: d, q: 5 }, vib: { hz: 4.6, cents: 14 }, dest: [SC.bus, SC.send] }); },
    stac(f, t, d, v) { voice({ f, t, dur: Math.min(d, 0.22), g: 0.11 * v, atk: 0.005, rel: 0.06, parts: [{ type: 'sawtooth' }, { type: 'square', det: 7, a: 0.5 }], filter: { f0: 3000, f1: 900, dt: 0.2, q: 3 }, dest: [SC.bus, SC.send] }); }
  };
  function pad(chord, t, d, v) {
    chord.forEach((m, i) => voice({ f: mf(m - 12), t, dur: d, g: 0.034 * v, atk: Math.min(1.4, d * 0.35), rel: 1.6, parts: SAW2, filter: { f0: 450, f1: 1100, dt: d, q: 0.8 }, dest: [SC.bus] }));
  }
  function sub(m, t, d, v, dist) {
    if (dist) { voice({ f: mf(m), t, dur: d, g: 0.2 * v, atk: 0.005, rel: 0.05, parts: [{ type: 'sawtooth' }, { type: 'square', mul: 0.5, a: 0.7 }], dest: [SC.dist] }); voice({ f: mf(m), t, dur: d, g: 0.2 * v, atk: 0.005, rel: 0.05, type: 'sine', dest: [SC.bus] }); }
    else { voice({ f: mf(m), t, dur: d, g: 0.26 * v, atk: 0.05, rel: 0.5, type: 'sine', dest: [SC.bus] }); voice({ f: mf(m + 12), t, dur: d, g: 0.045 * v, atk: 0.08, rel: 0.5, type: 'triangle', dest: [SC.bus] }); }
  }
  function pluck(f, t, v) { voice({ f, t, dur: 0.05, g: 0.045 * v, atk: 0.003, decay: 0.35, sus: 0.002, rel: 0.1, parts: [{ type: 'square' }, { type: 'triangle', mul: 2, a: 0.4 }], filter: { f0: 3200, f1: 800, dt: 0.3 }, dest: [SC.bus, SC.send] }); }
  // batería electrónica
  function kick(t, v) { const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); o.connect(g); g.connect(SC.bus); o.start(t); o.stop(t + 0.4); }
  function nz(t, dur, gain, type, f0, f1, dest) { A.noiseBurst(dur, gain, type, f0, f1, dest || SC.bus, t - A.ctx.currentTime); }
  function snare(t, v) { nz(t, 0.22, 0.22 * v, 'bandpass', 2200, 1100); const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(130, t + 0.1); g.gain.setValueAtTime(0.2 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14); o.connect(g); g.connect(SC.bus); o.start(t); o.stop(t + 0.2); }
  function hat(t, v, open) { nz(t, open ? 0.2 : 0.05, 0.08 * v, 'highpass', 7500, 9000); }

  // ---------- un compás ----------
  function playBar(t, beat) {
    const sc = SCENES[SC.scene], bar = SC.bar, ch = CH[bar], r = ROOT[bar], b4 = beat * 4, cyc = SC.cycle, combat = SC.scene === 'combat';
    // pad (acorde de todo el compás)
    if (sc.pad) pad(ch, t, b4 * 1.02, sc.pad);
    // bajo
    if (sc.bass === 'sub') sub(r, t, b4 * 0.96, 1, false);
    else for (let i = 0; i < 8; i++) { const on = i % 2 === 0 || (i === 7), m = r + (i === 3 || i === 6 ? 12 : 0); if (on || i === 3) sub(m, t + i * beat / 2, beat * 0.42, 0.85, true); }
    // arpegio
    if (sc.arp) {
      const tones = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24], steps = combat ? 16 : 8, dt = b4 / steps;
      const pat = combat ? [0, 1, 2, 3, 2, 1, 2, 3] : [0, 1, 2, 3, 2, 1, 3, 1];
      for (let i = 0; i < steps; i++) { const f = mf(tones[pat[i % pat.length]]); if (sc.harp) { if (i % 2 === 0) INST.harp(f, t + i * dt, dt, sc.arp * 0.8); } else pluck(f, t + i * dt, sc.arp * (i % 4 === 0 ? 1.15 : 0.8)); }
    }
    // batería
    if (sc.drums) {
      if (sc.drums === 1) { kick(t, 1); kick(t + 2 * beat, 1); kick(t + 2.5 * beat, 0.6); snare(t + beat, 1); snare(t + 3 * beat, 1); for (let i = 0; i < 8; i++) hat(t + i * beat / 2, i % 2 ? 0.7 : 1, i === 7); }
      else { [0, 0.75, 2, 2.5, 3.25].forEach(x => kick(t + x * beat, 1)); snare(t + beat, 1.1); snare(t + 3 * beat, 1.1); for (let i = 0; i < 16; i++) hat(t + i * beat / 4, i % 4 === 0 ? 1 : 0.6, i === 14); }
    }
    // melodía: el leitmotiv ocupa 14 tiempos; entra en el compás 0 y sigue en los 3 siguientes
    const base = bar === 0 && cyc % sc.every === 0;
    if (base) { SC.melody = { t0: t, beat }; }
    if (SC.melody) {
      const m = SC.melody, off = bar * 4;
      MEL.forEach(n => {
        if (n[1] >= off && n[1] < off + 4) {
          const f = mf(n[0] + 12 * (sc.oct || 0)), tt = m.t0 + n[1] * beat, d = n[2] * beat;
          if (sc.lead === 'epiano' && cyc % 4 === 2) INST.harp(f, tt, d, 1.5); else INST[sc.lead](f, tt, d, 1);
          if (sc.lead === 'brass') INST.epiano(f / 2, tt, d, 0.35);
        }
      });
      if (bar === 3) SC.melody = null;
    }
  }

  // ---------- planificador ----------
  function pickScene() {
    if (SC.forced) return SC.forced;
    if (SC.combatT > 0 && SC.want !== 'menu') return 'combat';
    return SC.want;
  }
  function tick() {
    const c = A.ctx; if (!c || !A.on || !SC.bus) return;
    if (c.state === 'suspended') return;
    const pl = G.player, now = c.currentTime;
    if (SC.t < now - 0.2) SC.t = now + 0.05;      // se quedó atrás (pestaña dormida)
    while (SC.t < now + 1.6) {
      const want = pickScene();
      if (want !== SC.scene) { SC.scene = want; if (want === 'combat') { SC.bar = 0; SC.melody = null; } }
      const sc = SCENES[SC.scene], beat = 60 / sc.bpm; SC.bpm = sc.bpm;
      SC.echo.delayTime.setTargetAtTime(beat * 0.75, now, 0.3);
      playBar(SC.t, beat);
      SC.t += beat * 4; SC.bar = (SC.bar + 1) % 4; if (SC.bar === 0) SC.cycle++;
    }
    // detección de combate
    let hot = false;
    try {
      const W = G.war, L = G.law || G.councilLaw;
      if (G.state === 'play' && !G.busy) {
        if (G.warBattle && G.warBattle.inWar && G.warBattle.inWar()) hot = true;
        if (SC.hurtAt && performance.now() - SC.hurtAt < 6000) hot = true;
        if (L && (L.shipAlarm || (L.escort))) hot = true;
        if (G.chief && G.chief.alarmT > 0) hot = true;
        if (W && W.S && W.S.over === 'council') hot = hot || false;
      }
    } catch (e) { }
    SC.combatT = hot ? 5 : Math.max(0, SC.combatT - 0.25);
  }
  SC.start = function () {
    if (!A.ctx) return; build(); if (SC.timer) return; SC.t = A.ctx.currentTime + 0.1; SC.timer = setInterval(tick, 250);
  };
  // escena por «mood» de audio.js
  SC.sceneFor = function (m) {
    if (!m) return 'explore';
    const k = Object.keys(A.moods || {}).find(n => A.moods[n] === m);
    if (k === 'menu') return 'menu';
    if (k === 'space') return 'space';
    if (k === 'ship' || k === 'cielo') return 'explore';
    if (k) return 'dark';     // liminal, infierno, entidades, g88
    return 'explore';          // planetas
  };
  // sustituye la música generativa
  A.setMood = function (mood) {
    A._mood = mood; if (A._musicTimer) { clearInterval(A._musicTimer); A._musicTimer = null; }
    const w = SC.sceneFor(mood); if (w !== SC.want) { SC.want = w; if (w === 'menu') { SC.bar = 0; SC.cycle = 0; SC.melody = null; } }
    if (A.ctx) SC.start();
  };
  const init0 = A.init; A.init = function () { init0.apply(A, arguments); SC.start(); };
  // el daño al jugador activa el combate
  const pl = G.player; if (pl && pl.hurt) { const h = pl.hurt; pl.hurt = function () { SC.hurtAt = performance.now(); return h.apply(this, arguments); }; }
  // al cargar partida / reiniciar vuelve a empezar el tema
  SC.level = function () { if (!SC.an) return 0; const d = new Float32Array(SC.an.fftSize); SC.an.getFloatTimeDomainData(d); let s = 0, pk = 0; for (const x of d) { s += x * x; pk = Math.max(pk, Math.abs(x)); } return { rms: Math.sqrt(s / d.length), peak: pk }; };

  // render sin conexión de una escena (para comprobar niveles sin altavoces)
  SC.render = async function (scene, bars) {
    const keep = { ctx: A.ctx, music: A.music, nb: A._noiseBuf, bus: SC.bus, echo: SC.echo, send: SC.send, dist: SC.dist, an: SC.an, forced: SC.forced, scene: SC.scene, bar: SC.bar, cycle: SC.cycle, melody: SC.melody, t: SC.t };
    const sr = 22050, sc = SCENES[scene], secs = bars * 4 * 60 / sc.bpm + 3, off = new OfflineAudioContext(2, Math.ceil(sr * secs), sr);
    const mg = off.createGain(); mg.gain.value = 0.5; mg.connect(off.destination);
    const nb = off.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    A.ctx = off; A.music = mg; A._noiseBuf = nb; SC.bus = null; SC.forced = scene; SC.bar = 0; SC.cycle = 0; SC.melody = null; SC.scene = scene;
    try { build(); SC.t = 0.05; const beat = 60 / sc.bpm; for (let i = 0; i < bars; i++) { playBar(SC.t, beat); SC.t += beat * 4; SC.bar = (SC.bar + 1) % 4; if (SC.bar === 0) SC.cycle++; } }
    finally { A.ctx = keep.ctx; A.music = keep.music; A._noiseBuf = keep.nb; SC.bus = keep.bus; SC.echo = keep.echo; SC.send = keep.send; SC.dist = keep.dist; SC.an = keep.an; SC.forced = keep.forced; SC.scene = keep.scene; SC.bar = keep.bar; SC.cycle = keep.cycle; SC.melody = keep.melody; SC.t = keep.t; }
    const buf = await off.startRendering(), d = buf.getChannelData(0); let s = 0, pk = 0; for (const x of d) { s += x * x; pk = Math.max(pk, Math.abs(x)); }
    return { secs: +buf.duration.toFixed(1), rms: +Math.sqrt(s / d.length).toFixed(4), peak: +pk.toFixed(3) };
  };
  if (G.war && G.war.dbg) Object.assign(G.war.dbg, {
    ost: async v => { SC.forced = v && SCENES[v] ? v : null; console.log('DBGOST forced', SC.forced, 'ctx', A.ctx && A.ctx.state); },
    ostrender: async () => { if (!A.ctx) A.init(); Object.keys(SCENES).forEach(k => SC.render(k, 8).then(r => console.log('DBGOST render', k, JSON.stringify(r)), e => console.log('DBGOST renderERR', k, e && e.message))); },
    ostlog: async () => { const l = SC.level(); console.log('DBGOST', JSON.stringify({ scene: SC.scene, want: SC.want, bar: SC.bar, cycle: SC.cycle, bpm: SC.bpm, combatT: SC.combatT, ctx: A.ctx && A.ctx.state, rms: l.rms && +l.rms.toFixed(4), peak: l.peak && +l.peak.toFixed(3) })); }
  });
  return SC;
})();
