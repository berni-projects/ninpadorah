/* ============================================================
   NINPHADORAH — audio.js
   Audio 100 % procedural (WebAudio): música generativa, motores,
   ambientes, efectos y voz opcional (SpeechSynthesis).
   ============================================================ */
'use strict';
const A = G.audio = {
  ctx: null, master: null, music: null, sfx: null, amb: null, rev: null,
  on: true, voice: true, vol: { master: 0.8, music: 0.5, sfx: 0.8 },
  _engine: null, _wind: null, _drone: [], _musicTimer: null, _mood: null, _noiseBuf: null
};

A.init = function () {
  if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const c = A.ctx = new AC();
  A.master = c.createGain(); A.master.gain.value = A.vol.master;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  A.master.connect(comp); comp.connect(c.destination);
  A.music = c.createGain(); A.music.gain.value = A.vol.music; A.music.connect(A.master);
  A.sfx = c.createGain(); A.sfx.gain.value = A.vol.sfx; A.sfx.connect(A.master);
  A.amb = c.createGain(); A.amb.gain.value = 0.55; A.amb.connect(A.master);
  // reverb sintética
  const len = c.sampleRate * 3.2, ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  A.rev = c.createConvolver(); A.rev.buffer = ir;
  const rg = c.createGain(); rg.gain.value = 0.55; A.rev.connect(rg); rg.connect(A.master);
  A.music.connect(A.rev);
  // ruido
  const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  A._noiseBuf = nb;
  A._startEngine(); A._startWind();
};
A.setVolumes = function () {
  if (!A.ctx) return;
  A.master.gain.value = A.on ? A.vol.master : 0; A.music.gain.value = A.vol.music; A.sfx.gain.value = A.vol.sfx;
};
A._noise = function (loop) { const s = A.ctx.createBufferSource(); s.buffer = A._noiseBuf; s.loop = !!loop; return s; };
A.tone = function (f, dur, type, gain, dest, when, slideTo) {
  if (!A.ctx) return; const c = A.ctx, t = c.currentTime + (when || 0);
  const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || A.sfx); o.start(t); o.stop(t + dur + 0.05);
};
A.noiseBurst = function (dur, gain, fType, f0, f1, dest, when) {
  if (!A.ctx) return; const c = A.ctx, t = c.currentTime + (when || 0);
  const n = A._noise(false), flt = c.createBiquadFilter(), g = c.createGain();
  flt.type = fType || 'lowpass'; flt.frequency.setValueAtTime(f0 || 1000, t); if (f1) flt.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(gain || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(flt); flt.connect(g); g.connect(dest || A.sfx); n.start(t, Math.random()); n.stop(t + dur + 0.05);
};
A.play = function (name, p) {
  if (!A.ctx || !A.on) return; p = p || {};
  switch (name) {
    case 'click': A.tone(880, 0.07, 'square', 0.06); A.tone(1320, 0.06, 'square', 0.04, null, 0.04); break;
    case 'open': A.tone(440, 0.12, 'sine', 0.12, null, 0, 880); A.tone(660, 0.15, 'sine', 0.08, null, 0.08, 1320); break;
    case 'close': A.tone(880, 0.12, 'sine', 0.1, null, 0, 440); break;
    case 'error': A.tone(180, 0.18, 'sawtooth', 0.12); A.tone(140, 0.22, 'sawtooth', 0.12, null, 0.12); break;
    case 'ok': A.tone(660, 0.1, 'triangle', 0.15); A.tone(990, 0.18, 'triangle', 0.15, null, 0.09); break;
    case 'door': A.noiseBurst(0.5, 0.25, 'bandpass', 600, 200); A.tone(120, 0.5, 'sawtooth', 0.05, null, 0, 70); A.tone(1200, 0.08, 'square', 0.05); break;
    case 'suit': A.noiseBurst(0.9, 0.3, 'highpass', 500, 4000); A.tone(300, 0.6, 'sine', 0.08, null, 0.1, 600); break;
    case 'step': A.noiseBurst(0.07, 0.10 * (p.vol || 1), 'lowpass', p.f || 700, 200); break;
    case 'jump': A.noiseBurst(0.12, 0.12, 'lowpass', 900, 300); break;
    case 'land': A.noiseBurst(0.2, 0.22, 'lowpass', 500, 120); A.tone(70, 0.2, 'sine', 0.2, null, 0, 40); break;
    case 'shot': A.noiseBurst(0.18, 0.35, 'bandpass', 3000, 400); A.tone(900, 0.16, 'sawtooth', 0.2, null, 0, 90); A.tone(200, 0.2, 'square', 0.1, A.rev, 0, 60); break;
    case 'hit': A.noiseBurst(0.1, 0.25, 'bandpass', 1500, 400); A.tone(240, 0.1, 'square', 0.08, null, 0, 120); break;
    case 'overheat': A.tone(300, 0.4, 'sawtooth', 0.1, null, 0, 80); break;
    case 'draw': A.noiseBurst(0.18, 0.12, 'highpass', 2000, 5000); A.tone(500, 0.1, 'square', 0.05, null, 0, 900); break;
    case 'warp': A.noiseBurst(2.6, 0.5, 'bandpass', 80, 5000); A.tone(60, 2.6, 'sawtooth', 0.2, null, 0, 1000); break;
    case 'warpend': A.noiseBurst(1.5, 0.4, 'bandpass', 4000, 90); A.tone(900, 1.4, 'sawtooth', 0.12, null, 0, 50); break;
    case 'land_ship': A.noiseBurst(1.2, 0.3, 'lowpass', 900, 100); A.tone(80, 1.2, 'sine', 0.2, null, 0, 35); break;
    case 'portal': A.tone(220, 2.0, 'sine', 0.25, A.rev, 0, 880); A.tone(330, 2.0, 'sine', 0.2, A.rev, 0.1, 1320); A.noiseBurst(1.8, 0.2, 'bandpass', 400, 3000); break;
    case 'scream': A.tone(900, 0.9, 'sawtooth', 0.14, A.rev, 0, 300); A.tone(1210, 0.9, 'sawtooth', 0.1, A.rev, 0.03, 420); A.noiseBurst(0.9, 0.12, 'bandpass', 1500, 600, A.rev); break;
    case 'glitch': for (let i = 0; i < 5; i++) A.tone(100 + Math.random() * 3000, 0.05, 'square', 0.1, null, i * 0.04); break;
    case 'pearl': A.tone(1568, 0.7, 'sine', 0.12, A.rev); A.tone(2093, 0.9, 'sine', 0.08, A.rev, 0.05); break;
    case 'eye': A.tone(520, 0.4, 'sine', 0.06, A.rev, 0, 780); break;
    case 'meteor': A.noiseBurst(1.2, 0.3, 'bandpass', 3000, 200); break;
    case 'boom': A.noiseBurst(1.5, 0.6, 'lowpass', 400, 40); A.tone(55, 1.3, 'sine', 0.4, null, 0, 25); break;
    case 'dream': A.tone(432, 3, 'sine', 0.12, A.rev, 0, 216); A.tone(648, 3, 'sine', 0.08, A.rev, 0.3, 324); break;
    case 'chime': A.tone(p.f || 880, 1.4, 'sine', 0.1, A.rev); break;
  }
};
// blips de conversación
A.talkBlip = function (pitch, mood) {
  if (!A.ctx || !A.on) return;
  const f = (220 + Math.random() * 260) * (pitch || 1);
  A.tone(f, 0.06, mood === 'robot' ? 'square' : 'triangle', 0.05, A.sfx, 0, f * (0.8 + Math.random() * 0.5));
};
// ---------- motor de nave ----------
A._startEngine = function () {
  const c = A.ctx, n = A._noise(true), f = c.createBiquadFilter(), g = c.createGain();
  f.type = 'lowpass'; f.frequency.value = 200; g.gain.value = 0;
  const o = c.createOscillator(), og = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 40; og.gain.value = 0;
  const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = 30;
  n.connect(f); f.connect(g); g.connect(A.amb); o.connect(og); og.connect(f); o2.connect(og);
  n.start(); o.start(); o2.start();
  A._engine = { f, g, o, og };
};
A.engine = function (level, boost) {
  if (!A._engine) return; const t = A.ctx.currentTime, e = A._engine;
  e.g.gain.setTargetAtTime(level * 0.55, t, 0.15); e.og.gain.setTargetAtTime(level * 0.12, t, 0.15);
  e.f.frequency.setTargetAtTime(120 + level * 700 + (boost ? 600 : 0), t, 0.2); e.o.frequency.setTargetAtTime(38 + level * 40 + (boost ? 30 : 0), t, 0.2);
};
A._startWind = function () {
  const c = A.ctx, n = A._noise(true), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
  f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.7; g.gain.value = 0;
  lfo.frequency.value = 0.11; lg.gain.value = 250; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
  n.connect(f); f.connect(g); g.connect(A.amb); n.start(); A._wind = { f, g };
};
A.wind = function (level) { if (A._wind) A._wind.g.gain.setTargetAtTime(level * 0.35, A.ctx.currentTime, 0.8); };
// ---------- drones de ambiente ----------
A.setDrone = function (freqs, gain, type) {
  if (!A.ctx) return; const c = A.ctx, t = c.currentTime;
  A._drone.forEach(d => { d.g.gain.setTargetAtTime(0, t, 1.0); setTimeout(() => { try { d.o.stop(); } catch (e) { } }, 4000); });
  A._drone = [];
  (freqs || []).forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter();
    o.type = type || 'sine'; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 12;
    fl.type = 'lowpass'; fl.frequency.value = 900; g.gain.value = 0; g.gain.setTargetAtTime(gain / (1 + i * 0.4), t, 2.2);
    o.connect(fl); fl.connect(g); g.connect(A.amb); g.connect(A.rev); o.start(); A._drone.push({ o, g });
  });
};
// ---------- música generativa ----------
const SCALES = { pent: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10], lyd: [0, 2, 4, 6, 7, 9, 11], phr: [0, 1, 4, 5, 7, 8, 10], whole: [0, 2, 4, 6, 8, 10] };
A.setMood = function (mood) {
  // mood: {root, scale, tempo, wave, density, oct}
  A._mood = mood; if (!A.ctx) return;
  if (A._musicTimer) clearInterval(A._musicTimer);
  let step = 0;
  const tick = () => {
    if (!A.ctx || !A._mood || !A.on) return;
    const m = A._mood, sc = SCALES[m.scale] || SCALES.pent;
    if (Math.random() < m.density) {
      const deg = sc[Math.floor(Math.random() * sc.length)] + 12 * (Math.floor(Math.random() * (m.oct || 2)));
      const f = m.root * Math.pow(2, deg / 12);
      A.tone(f, 1.8 + Math.random() * 2, m.wave || 'sine', 0.09, A.music, 0);
      if (Math.random() < 0.3) A.tone(f * 1.5, 2.4, 'sine', 0.04, A.music, 0.05);
    }
    if (step % 8 === 0) { // acorde pad lento
      const f = m.root / 2;
      A.tone(f, 7, 'triangle', 0.07, A.music, 0); A.tone(f * Math.pow(2, sc[2] / 12), 7, 'sine', 0.05, A.music, 0.3);
    }
    step++;
  };
  A._musicTimer = setInterval(tick, 60000 / (m => m.tempo || 50)(mood));
};
A.moods = {
  menu: { root: 174.6, scale: 'lyd', tempo: 36, wave: 'sine', density: 0.7, oct: 3 },
  ship: { root: 196, scale: 'pent', tempo: 38, wave: 'sine', density: 0.55, oct: 2 },
  space: { root: 110, scale: 'whole', tempo: 30, wave: 'sine', density: 0.5, oct: 3 },
  liminal: { root: 261.6, scale: 'lyd', tempo: 28, wave: 'sine', density: 0.4, oct: 3 },
  cielo: { root: 293.6, scale: 'lyd', tempo: 44, wave: 'triangle', density: 0.8, oct: 3 },
  infierno: { root: 65.4, scale: 'phr', tempo: 34, wave: 'sawtooth', density: 0.45, oct: 2 },
  entidades: { root: 329.6, scale: 'pent', tempo: 90, wave: 'square', density: 0.9, oct: 2 },
  g88: { root: 98, scale: 'whole', tempo: 100, wave: 'square', density: 0.8, oct: 3 }
};
A.moodForPlanet = function (p) {
  const r = mulberry32(hashStr(p.id)); const names = ['pent', 'minor', 'lyd', 'phr', 'whole'];
  return { root: 110 * Math.pow(2, Math.floor(r() * 7) / 12 + (p.cfg.dark ? -0.5 : 0)), scale: names[Math.floor(r() * 5)], tempo: 34 + r() * 22, wave: ['sine', 'triangle'][Math.floor(r() * 2)], density: 0.5 + r() * 0.3, oct: 2 };
};
// ---------- voz ----------
A.speak = function (text, pitch, rate) {
  if (!A.voice || !A.on || !window.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\*[^*]*\*/g, ''));
    u.lang = 'es-ES'; u.pitch = clamp(pitch || 1, 0.1, 2); u.rate = rate || 1.0; u.volume = 0.9 * A.vol.master;
    const vs = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)); if (vs.length) u.voice = vs[Math.floor(Math.abs(pitch * 10)) % vs.length];
    speechSynthesis.speak(u);
  } catch (e) { }
};
A.stopSpeak = function () { try { speechSynthesis.cancel(); } catch (e) { } };
