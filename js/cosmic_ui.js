/* ============================================================
   NINPHADORAH — cosmic_ui.js
   Menú de poderes de Ephtor (tecla O) y la FORJA: formulario para
   crear y personalizar planetas y dimensiones, con vista previa.
   ============================================================ */
'use strict';

(function () {
  const K = G.cosmic, F = G.fly, Pl = G.player;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- catálogos ----------
  K.SHAPES = [['rolling', 'Colinas suaves'], ['smooth', 'Llanuras ondulantes'], ['ridged', 'Cordilleras'], ['spiky', 'Agujas'], ['islands', 'Islas'], ['archipelago', 'Archipiélago'], ['skyislands', 'Islas flotantes'], ['dunes', 'Dunas'], ['canyon', 'Cañones'], ['terraces', 'Terrazas'], ['swamp', 'Pantano'], ['tidal', 'Mareas'], ['craters', 'Cráteres'], ['flat', 'Llanura plana'], ['clouds', 'Nubes'], ['volcanic', 'Volcanes'], ['seuss', 'Fantasía torcida'], ['glitch', 'Glitch']];
  K.FLORA = [['none', '— ninguna —'], ['tree', 'Árbol'], ['palm', 'Palmera'], ['tallGrass', 'Hierba alta'], ['flower', 'Flor'], ['glowFlower', 'Flor luminosa'], ['starFlower', 'Flor estrella'], ['mushroom', 'Seta'], ['giantMushroom', 'Seta gigante'], ['cactus', 'Cactus'], ['thornShrub', 'Arbusto espinoso'], ['reed', 'Juncos'], ['bulb', 'Bulbo'], ['boulder', 'Roca'], ['lichen', 'Liquen'], ['glassTree', 'Árbol de cristal'], ['crystalSpire', 'Cristales'], ['metalFern', 'Helecho metálico'], ['kelp', 'Alga'], ['coralBush', 'Coral'], ['truffula', 'Trúfula'], ['candyPlant', 'Planta golosina'], ['cloudPuff', 'Nube sólida'], ['obelisk', 'Obelisco'], ['vine', 'Enredadera']];
  K.ARCH = [['canopy', 'Casas-dosel'], ['spire', 'Agujas'], ['coral', 'Coral'], ['bunker', 'Búnker'], ['pyramid', 'Pirámides'], ['igloo', 'Iglús'], ['balloon', 'Globos'], ['skyscraper', 'Rascacielos'], ['windwall', 'Muros de viento'], ['stilt', 'Palafitos'], ['observatory', 'Observatorios'], ['cliff', 'Acantilados'], ['concentric', 'Concéntricas'], ['tent', 'Tiendas'], ['saltpalace', 'Palacios de sal'], ['mushroomhouse', 'Casas-seta'], ['bunkerdome', 'Domos'], ['pavilion', 'Pabellones'], ['instrument', 'Instrumentos'], ['ruincabin', 'Cabañas en ruinas'], ['openhouse', 'Casas abiertas'], ['wobble', 'Torcidas'], ['trashhouse', 'Chatarra']];
  K.FAUNA = [['none', '— ninguna —'], ['bird', 'Ave'], ['condor', 'Cóndor'], ['owl', 'Búho'], ['bat', 'Murciélago'], ['dragonfly', 'Libélula'], ['manta', 'Mantarraya'], ['jelly', 'Medusa'], ['whale', 'Ballena'], ['swarm', 'Enjambre'], ['cat6', 'Felino'], ['bear6', 'Oso'], ['fox', 'Zorro'], ['wolf', 'Lobo'], ['antelope', 'Antílope'], ['deer', 'Ciervo'], ['goat', 'Cabra'], ['lizard', 'Lagarto'], ['salamander', 'Salamandra'], ['frog', 'Rana'], ['crab', 'Cangrejo'], ['beetle', 'Escarabajo'], ['turtle', 'Tortuga'], ['scorpion', 'Escorpión'], ['armored', 'Acorazado'], ['flamingo', 'Flamenco'], ['sandworm', 'Gusano de arena'], ['dolphin', 'Delfín'], ['wingeye', 'Ojo alado'], ['ghost', 'Fantasma'], ['seussBeast', 'Bestia fantástica']];
  const FX_OPTS = [['none', 'Ninguna'], ['g88', 'Glitch (G-88)'], ['infierno', 'Truenos de fuego'], ['entidades', 'Viento rimado'], ['cielo', 'Cielo celestial']];

  const BASE = () => ({
    kind: 'planet', name: '', preset: 'selva', R: 6500, shape: 'rolling', A: 36, grav: 1, day: 15, fixedTime: null,
    water: false, wc: ['#0b5f86', '#19b0b8'], lava: false, lc: ['#ff4a10', '#ffd060'],
    ground: ['#2f6a2a', '#4c9a3a', '#a8c870', '#3a3a2a'], sky: ['#2a78c8', '#bfe6ff'], fogC: '#a8d4b8', fogD: 0.0007, sun: '#fff3d6', atmos: '#7fc8ff', cloud: 0.5, rings: false,
    flora: [{ t: 'tree', c1: '#2a7a2a', c2: '#6acd4a' }, { t: 'tallGrass', c1: '#5aa83a', c2: '#c8e870' }, { t: 'flower', c1: '#ff8ac0', c2: '#ffe27a' }],
    arch: { k: 'canopy', c1: '#8a6a3a', c2: '#4a7a3a', glow: '#ffe9a0' }, fauna: [{ k: 'deer', c: '#b8905a', n: 5, hostile: false }, { k: 'bird', c: '#5ac0ff', n: 5, hostile: false }],
    pop: true, sp: { name: 'Ephorianos', h: 1.9, skin: '#e8c8a0', eye: '#ffd873', cloth: '#5a3a8a', pitch: 1.0, robe: true }, color: '#ffd873', desc: '', fx: 'none'
  });
  const mk = (over) => { const b = BASE(); for (const k of Object.keys(over)) b[k] = over[k]; return b; };
  K.PRESETS = {
    selva: { label: 'Selvático', spec: BASE() },
    oceano: { label: 'Oceánico', spec: mk({ preset: 'oceano', shape: 'islands', A: 30, water: true, grav: 0.9, ground: ['#2a6f73', '#4db3a8', '#d8f0d0', '#1d4a60'], sky: ['#2a7ab8', '#bfe8ff'], fogC: '#6ab4d8', fogD: 0.00055, atmos: '#6fc4ff', cloud: 0.5, flora: [{ t: 'kelp', c1: '#2bd6a0', c2: '#7affc8' }, { t: 'reed', c1: '#9ad8c0', c2: '#e8fff4' }, { t: 'coralBush', c1: '#ff8aa8', c2: '#ffb48a' }], arch: { k: 'coral', c1: '#ffb4c0', c2: '#ffe3d0', glow: '#7cfff0' }, fauna: [{ k: 'jelly', c: '#d7a8ff', n: 6, hostile: false }, { k: 'manta', c: '#9fe8ff', n: 4, hostile: false }], sp: { name: 'Abisales', h: 1.9, skin: '#3f9fb0', eye: '#ffe27a', cloth: '#e8d9a0', pitch: 0.85, robe: false } }) },
    desierto: { label: 'Desértico', spec: mk({ preset: 'desierto', shape: 'dunes', A: 30, grav: 0.95, day: 18, ground: ['#d8a860', '#e8c880', '#f6e2b0', '#8a5a30'], sky: ['#3a78c0', '#ffd8a0'], fogC: '#e8c890', fogD: 0.0007, sun: '#fff0d0', atmos: '#ffc080', cloud: 0.1, flora: [{ t: 'cactus', c1: '#4a7a3a', c2: '#8acb5a' }, { t: 'thornShrub', c1: '#8a6a2a', c2: '#d8b04a' }, { t: 'boulder', c1: '#8a5a30', c2: '#c8905a' }], arch: { k: 'tent', c1: '#e8d0a0', c2: '#a8602a', glow: '#ffcf7a' }, fauna: [{ k: 'lizard', c: '#c8a050', n: 6, hostile: false }, { k: 'scorpion', c: '#6a4a2a', n: 3, hostile: true }], sp: { name: 'Dunarios', h: 1.9, skin: '#c8905a', eye: '#2a1a0a', cloth: '#e8d0a0', pitch: 0.9, robe: true } }) },
    volcan: { label: 'Volcánico', spec: mk({ preset: 'volcan', shape: 'ridged', A: 80, lava: true, grav: 1.1, day: 13, ground: ['#26201f', '#4a3b36', '#7a6a60', '#14100f'], sky: ['#2a0f0a', '#ff7a38'], fogC: '#7a2a14', fogD: 0.0011, sun: '#ffb070', atmos: '#ff8a30', cloud: 0.3, flora: [{ t: 'lichen', c1: '#ff8a3a', c2: '#ffcc55' }, { t: 'cactus', c1: '#15121a', c2: '#403a52' }, { t: 'boulder', c1: '#2a2220', c2: '#5a4a42' }], arch: { k: 'bunker', c1: '#4a3b36', c2: '#2a2220', glow: '#ff7a2a' }, fauna: [{ k: 'salamander', c: '#3b3532', n: 6, hostile: false }, { k: 'bird', c: '#ff9a40', n: 4, hostile: false }], sp: { name: 'Forjadores', h: 1.85, skin: '#6c6865', eye: '#ff5a2a', cloth: '#3a2c28', pitch: 0.7, robe: false } }) },
    hielo: { label: 'Helado', spec: mk({ preset: 'hielo', shape: 'ridged', A: 50, grav: 0.9, day: 20, ground: ['#cfe6f4', '#e8f4ff', '#ffffff', '#7a9ab0'], sky: ['#3a6ab0', '#e0f0ff'], fogC: '#dcecf8', fogD: 0.0009, sun: '#f0f8ff', atmos: '#bfe0ff', cloud: 0.6, rings: true, flora: [{ t: 'crystalSpire', c1: '#bfe8ff', c2: '#ffffff' }, { t: 'boulder', c1: '#9ab8d0', c2: '#d8e8f4' }, { t: 'glassTree', c1: '#a8e8ff', c2: '#e6faff' }], arch: { k: 'igloo', c1: '#f4f8ff', c2: '#bcd0e8', glow: '#9fe8ff' }, fauna: [{ k: 'bear6', c: '#f0f4f8', n: 4, hostile: false }, { k: 'wolf', c: '#c8d4e0', n: 4, hostile: true }], sp: { name: 'Glaciares', h: 2.0, skin: '#cfe6f4', eye: '#2a6ab0', cloth: '#f4f8ff', pitch: 0.95, robe: true } }) },
    cristal: { label: 'Cristalino', spec: mk({ preset: 'cristal', shape: 'spiky', A: 46, grav: 0.45, day: 14, ground: ['#cfd4e6', '#aeb6d6', '#f2f4ff', '#2a2b3a'], sky: ['#05061a', '#2a2f66'], fogC: '#131637', fogD: 0.00085, sun: '#bfd6ff', atmos: '#8fb4ff', cloud: 0.25, flora: [{ t: 'glassTree', c1: '#a8e8ff', c2: '#e6faff' }, { t: 'metalFern', c1: '#9aa7c2', c2: '#ccd6ee' }, { t: 'crystalSpire', c1: '#9fb4ff', c2: '#e5ecff' }], arch: { k: 'spire', c1: '#ecebf5', c2: '#bfd0ff', glow: '#8fe8ff' }, fauna: [{ k: 'manta', c: '#9fe8ff', n: 4, hostile: false }, { k: 'beetle', c: '#c7d5ff', n: 8, hostile: false }], sp: { name: 'Nacarados', h: 2.3, skin: '#e9e4f0', eye: '#7ff6ff', cloth: '#d8d6ee', pitch: 1.25, robe: true } }) },
    alien: { label: 'Fantasía rosa', spec: mk({ preset: 'alien', shape: 'seuss', A: 24, grav: 0.8, day: 16, ground: ['#ff9ad0', '#8affd8', '#ffe27a', '#b86aff'], sky: ['#ff8ad0', '#ffe8b0'], fogC: '#ffc6e8', fogD: 0.0009, sun: '#fff0d0', atmos: '#ffb0e0', cloud: 0.5, flora: [{ t: 'truffula', c1: '#ff9a4a', c2: '#ff4a9a' }, { t: 'candyPlant', c1: '#ff4a6a', c2: '#ffffff' }, { t: 'starFlower', c1: '#ff4a8a', c2: '#ffe27a' }], arch: { k: 'wobble', c1: '#ff4a8a', c2: '#4a9aff', glow: '#ffe27a' }, fauna: [{ k: 'seussBeast', c: '#ff7ac8', n: 6, hostile: false }, { k: 'bird', c: '#4affd0', n: 4, hostile: false }], sp: { name: 'Rimadores', h: 2.0, skin: '#ffb0d8', eye: '#ffffff', cloth: '#ff4a6a', pitch: 1.4, robe: false } }) },
    rocoso: { label: 'Roca sin vida', spec: mk({ preset: 'rocoso', shape: 'craters', A: 25, grav: 0.6, day: 24, ground: ['#4a4a4e', '#6a6a70', '#9a9aa2', '#222226'], sky: ['#000004', '#10121c'], fogC: '#08090e', fogD: 0.0004, sun: '#ffffff', atmos: '#8890a8', cloud: 0, flora: [{ t: 'none', c1: '#888888', c2: '#aaaaaa' }, { t: 'none', c1: '#888888', c2: '#aaaaaa' }, { t: 'none', c1: '#888888', c2: '#aaaaaa' }], fauna: [{ k: 'none', c: '#888888', n: 3, hostile: false }, { k: 'none', c: '#888888', n: 3, hostile: false }], pop: false }) },
    // dimensiones
    eter: { label: 'Éter (dimensión de nubes)', dim: true, spec: mk({ preset: 'eter', kind: 'dim', shape: 'clouds', A: 26, grav: 0.5, fixedTime: 18, ground: ['#d8c4f4', '#f0e4ff', '#fff4d0', '#9c84d4'], sky: ['#3a2a8a', '#ffb0e0'], fogC: '#e0c0f0', fogD: 0.0006, sun: '#fff0d8', cloud: 0.9, color: '#c8a0ff', flora: [{ t: 'cloudPuff', c1: '#ffffff', c2: '#f0e4ff' }, { t: 'starFlower', c1: '#fff2a0', c2: '#ffffff' }, { t: 'none', c1: '#888888', c2: '#aaaaaa' }], arch: { k: 'pavilion', c1: '#ffffff', c2: '#d8c4f4', glow: '#fff2a0' }, fauna: [{ k: 'wingeye', c: '#c8a0ff', n: 8, hostile: false }, { k: 'none', c: '#888888', n: 3, hostile: false }] }) },
    abismo: { label: 'Abismo (dimensión oscura)', dim: true, spec: mk({ preset: 'abismo', kind: 'dim', shape: 'volcanic', A: 60, grav: 1.2, fixedTime: 0, lava: false, ground: ['#0a0a14', '#1a1430', '#3a2a5a', '#04040a'], sky: ['#000008', '#1a0a3a'], fogC: '#08041a', fogD: 0.0016, sun: '#7a5aff', cloud: 0.6, color: '#8a5aff', flora: [{ t: 'obelisk', c1: '#16101e', c2: '#8a5aff' }, { t: 'glowFlower', c1: '#5a3aff', c2: '#c8a0ff' }, { t: 'lichen', c1: '#5a3aff', c2: '#c8a0ff' }], arch: { k: 'bunker', c1: '#1a1430', c2: '#0a0a14', glow: '#8a5aff' }, fauna: [{ k: 'ghost', c: '#c8c0f0', n: 7, hostile: true }, { k: 'none', c: '#888888', n: 3, hostile: false }], fx: 'infierno', sp: { name: 'Sombras', h: 2.2, skin: '#8a80b0', eye: '#c8a0ff', cloth: '#0a0a14', pitch: 0.6, robe: true } }) }
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  const PLANET_PRESETS = Object.keys(K.PRESETS).filter(k => !K.PRESETS[k].dim), DIM_PRESETS = Object.keys(K.PRESETS);

  // ---------- DOM base ----------
  const root = document.createElement('div'); root.id = 'cosmicMenu'; root.className = 'cosmicOv hidden';
  root.innerHTML = '<div class="cm-box"><div class="cm-head"><div class="cm-title">✦ EPHTOR <small>forma cósmica · tres planetas de diámetro</small></div><div class="cm-tabs"><button data-t="poder" class="on">PODERES</button><button data-t="fe">RELIGIÓN</button><button data-t="crear">CREACIONES</button></div><button class="cm-x" data-a="close">✕</button></div><div class="cm-body" id="cmBody"></div><div class="cm-foot">O / Esc: cerrar · Los poderes de Ephtor no tienen consecuencias para la ley</div></div>';
  const forge = document.createElement('div'); forge.id = 'cosmicForge'; forge.className = 'cosmicOv hidden';
  document.body.appendChild(root); document.body.appendChild(forge);
  const body = root.querySelector('#cmBody');
  let page = 'poder';

  // ---------- abrir / cerrar ----------
  K.menuOpen = false;
  K.openMenu = function (pg) {
    if (!K.on || K.menuOpen || G.busy || UI.dialogOpen || UI.mapOpen || G.state !== 'play') return;
    K.menuOpen = true; UI.dialogOpen = true; K.setMode && K.setMode(null); document.exitPointerLock && document.exitPointerLock(); root.classList.remove('hidden'); A.play('click'); K.page(pg || page);
  };
  K.closeMenu = function (silent) {
    if (!K.menuOpen) return; closeForge(); K.menuOpen = false; root.classList.add('hidden'); UI.dialogOpen = false; setTimeout(() => G.requestLock && G.requestLock(), 30);
  };
  K.toggleMenu = () => { if (K.menuOpen) K.closeMenu(); else K.openMenu(); };
  window.addEventListener('keydown', e => {
    if (!K.menuOpen) return; const tg = (e.target && e.target.tagName) || '';
    if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!forge.classList.contains('hidden')) closeForge(); else K.closeMenu(); }
    else if (e.code === 'KeyO' && !/INPUT|TEXTAREA|SELECT/.test(tg)) { e.preventDefault(); e.stopPropagation(); if (!forge.classList.contains('hidden')) closeForge(); else K.closeMenu(); }
  }, true);
  root.addEventListener('mousedown', e => { if (e.target === root) K.closeMenu(); });

  // ---------- páginas ----------
  const here = () => G.loc === 'space' ? F.pos : (G.world && G.world.def.pos ? G.world.def.pos : F.pos);
  const dist = p => p.pos.distanceTo(here());
  const row = (nm, sub, btns) => `<div class="cm-row"><div class="cm-nm"><b>${nm}</b><small>${sub}</small></div><div class="cm-act">${btns}</div></div>`;
  const btn = (a, id, txt, cls) => `<button class="cm-b ${cls || ''}" data-a="${a}" data-p="${esc(id || '')}">${txt}</button>`;
  K.page = function (pg) {
    page = pg; root.querySelectorAll('.cm-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === pg));
    const inW = !!(G.world && G.world.life), list = PLANETS.slice().sort((a, b) => dist(a) - dist(b));
    let h = '';
    if (K.S.inc) { const q = PLANET_BY_ID[K.S.inc.pid]; root.querySelectorAll('.cm-tabs button').forEach(b => b.style.display = 'none'); body.innerHTML = `<div class="cm-sec">ENCARNADO</div><div class="cm-stat">Eres <b>${esc(K.S.inc.name)}</b>, campesino de ${esc(q ? q.name : '?')}.<small>Tus poderes cósmicos duermen mientras vives en este cuerpo: sin gigantismo, sin rayos, sin mapa ni hiperviaje. Puedes hablar con los habitantes, trabajar la tierra y vivir como uno más.</small></div><div class="cm-grid" style="margin-top:14px">${btn('leave', '', '☥ Abandonar este cuerpo y volver a ser Ephtor', 'warn')}</div>`; return; }
    root.querySelectorAll('.cm-tabs button').forEach(b => b.style.display = '');
    if (pg === 'poder') {
      h += `<div class="cm-sec">TU FORMA</div><div class="cm-grid">${btn('ships', '', '✸ Explotar todas las naves a la vista', 'warn')}${btn('smite', '', '⚡ Modo fulminar (clic = rayo)', inW ? 'warn' : 'off')}${btn('smiteall', '', '☠ Fulminar a todos aquí', inW ? 'warn' : 'off')}</div>`;
      h += `<div class="cm-sec">PLANETAS · ${list.length}</div>`;
      h += list.map(p => { const fe = K.S.faith[p.id], dead = K.S.depop[p.id]; return row(esc(p.name) + (p.custom ? ' <i>creado</i>' : ''), `${esc(p.tipo)} · ${UI.fmtDist(dist(p))}${fe ? ' · fe ' + Math.round(fe.pct) + ' %' : ''}${dead ? ' · sin vida' : ''}`, btn('boom', p.id, '✸ Explotar', 'warn') + (p.species || dead ? btn('kill', p.id, dead ? '↺ Repoblar' : '☠ Aniquilar vida', 'warn') + btn('prophet', p.id, '✦ Profeta') + (p.species && !dead ? btn('incarnate', p.id, '☥ Encarnar') : '') : '') + (p.custom ? btn('edit', p.id, '✎ Editar') : '')); }).join('');
    } else if (pg === 'fe') {
      const tt = K.totals();
      h += `<div class="cm-sec">LA RELIGIÓN DE EPHTOR</div><div class="cm-stat"><b>${(tt.believers / 1e6).toFixed(1)} M</b> fieles en <b>${tt.planets}</b> ${tt.planets === 1 ? 'mundo' : 'mundos'}<small>Elige un profeta en un planeta habitado: su voz irá convenciendo a los habitantes y, con el tiempo, la fe saltará al planeta habitado más cercano.</small></div>`;
      const pop = list.filter(p => p.species && !K.S.depop[p.id]);
      h += pop.map(p => { const f = K.S.faith[p.id], pct = f ? Math.round(f.pct) : 0; return row(esc(p.name), f && f.prophet ? 'Profeta: ' + esc(f.prophet) : 'Sin profeta · ' + (K.popOf(p) / 1e6).toFixed(1) + ' M de habitantes', `<div class="cm-bar"><i style="width:${pct}%"></i><span>${pct} %</span></div>` + btn('prophet', p.id, f && f.prophet ? '✦ Cambiar profeta' : '✦ Elegir profeta')); }).join('') || '<p class="cm-empty">No hay mundos habitados.</p>';
    } else {
      const cp = PLANETS.filter(p => p.custom), cd = DIMENSIONS.filter(d => d.custom);
      h += `<div class="cm-sec">CREAR</div><div class="cm-grid">${btn('newp', '', '＋ Crear un planeta')}${btn('newd', '', '＋ Crear una dimensión')}</div>`;
      h += `<div class="cm-sec">TUS PLANETAS · ${cp.length}</div>` + (cp.map(p => row(esc(p.name), esc(p.tipo) + ' · ' + UI.fmtDist(dist(p)), btn('edit', p.id, '✎ Personalizar') + btn('boom', p.id, '✸ Disolver', 'warn'))).join('') || '<p class="cm-empty">Aún no creaste ningún planeta.</p>');
      h += `<div class="cm-sec">TUS DIMENSIONES · ${cd.length}</div>` + (cd.map(d => row(`<span style="color:${esc(d.color)}">${esc(d.name)}</span>`, esc(d.desc || ''), btn('editd', d.id, '✎ Personalizar') + btn('god', d.id, '➤ Cruzar') + btn('deld', d.id, '✕ Borrar', 'warn'))).join('') || '<p class="cm-empty">Aún no creaste ninguna dimensión.</p>');
    }
    body.innerHTML = h; body.scrollTop = 0;
  };
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-t]'); if (t && t.closest('.cm-tabs')) { A.play('click'); K.page(t.dataset.t); return; }
    const b = e.target.closest('[data-a]'); if (!b || b.classList.contains('off')) return; const a = b.dataset.a, id = b.dataset.p, p = id ? PLANET_BY_ID[id] : null; A.play('click');
    if (a === 'close') K.closeMenu();
    else if (a === 'cine') K.contemplate();
    else if (a === 'incarnate' && p) K.incarnate(p);
    else if (a === 'leave') K.disincarnate();
    else if (a === 'ships') K.explodeShips();
    else if (a === 'smite') { K.closeMenu(true); setTimeout(() => { if (K.canSmite()) K.setMode('smite'); else UI.toast('Sal de la nave y mira a un habitante para fulminarlo.', 3000); }, 50); }
    else if (a === 'smiteall') K.smiteAll();
    else if (a === 'boom' && p) K.explodePlanet(p);
    else if (a === 'kill' && p) { K.annihilate(p, !!K.S.depop[p.id]); K.page(page); }
    else if (a === 'prophet' && p) { K.chooseProphet(p); if (K.menuOpen) K.page(page); }
    else if (a === 'newp') openForge('planet'); else if (a === 'newd') openForge('dim');
    else if (a === 'edit' && p) openForge('planet', p.id); else if (a === 'editd') openForge('dim', id);
    else if (a === 'deld') { K.deleteDim(id); K.page(page); }
    else if (a === 'god') { K.closeMenu(true); G.travelToDimension(id); }
  });

  // ---------- FORJA ----------
  const sel = (id, list, v) => `<select id="cf_${id}">${list.map(o => `<option value="${o[0]}"${o[0] === v ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>`;
  const col = (id, v) => `<input type="color" id="cf_${id}" value="${v}">`;
  const rng = (id, mn, mx, st, v) => `<input type="range" id="cf_${id}" min="${mn}" max="${mx}" step="${st}" value="${v}"><output id="cf_${id}_o">${v}</output>`;
  const chk = (id, v) => `<input type="checkbox" id="cf_${id}"${v ? ' checked' : ''}>`;
  const fld = (l, h) => `<div class="cf-f"><label>${l}</label><div>${h}</div></div>`;
  let FG = null;   // {kind, id, spec}
  function openForge(kind, id) {
    let spec;
    if (id) { const src = kind === 'dim' ? K.S.dims.find(x => x.id === id) : K.S.planets.find(x => x.id === id); if (!src) return; spec = clone(src.spec); }
    else { const ps = (kind === 'dim' ? DIM_PRESETS : PLANET_PRESETS), k0 = kind === 'dim' ? 'eter' : ps[0]; spec = clone(K.PRESETS[k0].spec); spec.kind = kind; spec.name = kind === 'dim' ? makeName(Math.random).toUpperCase() : makeName(Math.random); spec.preset = k0; }
    spec.kind = kind; FG = { kind, id: id || null, spec }; renderForge(); forge.classList.remove('hidden');
  }
  function closeForge() { forge.classList.add('hidden'); FG = null; }
  function renderForge() {
    const s = FG.spec, dim = FG.kind === 'dim', pre = (dim ? DIM_PRESETS : PLANET_PRESETS).map(k => [k, K.PRESETS[k].label]);
    let h = `<div class="cf-box"><div class="cf-head">${FG.id ? '✎ PERSONALIZAR' : '＋ CREAR'} ${dim ? 'DIMENSIÓN' : 'PLANETA'}<button class="cm-x" data-f="cancel">✕</button></div><div class="cf-main"><div class="cf-prev"><canvas id="cf_prev" width="260" height="300"></canvas><div class="cf-btns"><button class="cm-b go" data-f="make">${FG.id ? '✦ APLICAR CAMBIOS' : '✦ CREAR'}</button><button class="cm-b" data-f="cancel">Cancelar</button></div><small>${dim ? 'La dimensión aparecerá como portal en el Liminal Space y en el mapa (M → DIMENSIONES).' : 'El planeta nacerá delante de tu nave si estás en el espacio.'}</small></div><div class="cf-form">`;
    h += `<div class="cm-sec">IDENTIDAD</div>` + fld('Nombre', `<input type="text" id="cf_name" maxlength="22" value="${esc(s.name)}">`) + fld('Plantilla', sel('preset', pre, s.preset) + `<button class="cm-b" data-f="applypre" style="margin-left:8px">Aplicar</button>`);
    if (dim) h += fld('Color del portal', col('color', s.color)) + fld('Descripción', `<input type="text" id="cf_desc" maxlength="80" value="${esc(s.desc)}">`) + fld('Atmósfera especial', sel('fx', FX_OPTS, s.fx || 'none'));
    else h += fld('Tamaño (radio, km)', rng('R', 3000, 12000, 100, s.R)) + fld('Anillos', chk('rings', s.rings)) + fld('Color de la atmósfera', col('atmos', s.atmos));
    h += `<div class="cm-sec">TERRENO Y CLIMA</div>` + fld('Relieve', sel('shape', K.SHAPES, s.shape)) + fld('Altura del relieve', rng('A', 5, 120, 1, s.A)) + fld('Gravedad (G)', rng('grav', 0.2, 2.5, 0.05, s.grav)) + fld('Duración del día (min)', rng('day', 6, 40, 1, s.day))
      + fld('Siempre la misma hora', chk('fixedOn', s.fixedTime != null) + rng('fixedTime', 0, 24, 0.5, s.fixedTime != null ? s.fixedTime : 12))
      + fld('Océanos', chk('water', s.water) + col('wc0', s.wc[0]) + col('wc1', s.wc[1])) + fld('Lava', chk('lava', s.lava) + col('lc0', s.lc[0]) + col('lc1', s.lc[1])) + fld('Nubes', rng('cloud', 0, 1, 0.05, s.cloud));
    h += `<div class="cm-sec">COLORES</div>` + fld('Suelo (bajo · medio · alto · roca)', [0, 1, 2, 3].map(i => col('g' + i, s.ground[i])).join('')) + fld('Cielo (cénit · horizonte)', col('s0', s.sky[0]) + col('s1', s.sky[1])) + fld('Niebla', col('fogC', s.fogC) + rng('fogD', 0.0002, 0.002, 0.0001, s.fogD)) + fld('Sol', col('sun', s.sun));
    h += `<div class="cm-sec">VIDA</div>`;
    for (let i = 0; i < 3; i++) h += fld('Vegetación ' + (i + 1), sel('fl' + i + 't', K.FLORA, s.flora[i].t) + col('fl' + i + 'a', s.flora[i].c1) + col('fl' + i + 'b', s.flora[i].c2));
    for (let i = 0; i < 2; i++) h += fld('Fauna ' + (i + 1), sel('fa' + i + 'k', K.FAUNA, s.fauna[i].k) + col('fa' + i + 'c', s.fauna[i].c) + rng('fa' + i + 'n', 1, 12, 1, s.fauna[i].n) + '<label class="cf-in">hostil ' + chk('fa' + i + 'h', s.fauna[i].hostile) + '</label>');
    h += `<div class="cm-sec">HABITANTES</div>` + fld('Habitado', chk('pop', s.pop)) + fld('Especie', `<input type="text" id="cf_spn" maxlength="20" value="${esc(s.sp.name)}">`) + fld('Estatura (m)', rng('sph', 1.2, 3.2, 0.1, s.sp.h)) + fld('Piel · ojos · ropa', col('spskin', s.sp.skin) + col('speye', s.sp.eye) + col('spcloth', s.sp.cloth)) + fld('Voz (grave ↔ aguda)', rng('sppitch', 0.5, 1.6, 0.05, s.sp.pitch)) + fld('Túnica', chk('sprobe', s.sp.robe))
      + fld('Arquitectura', sel('ak', K.ARCH, s.arch.k) + col('aa', s.arch.c1) + col('ab', s.arch.c2) + col('ag', s.arch.glow));
    h += `</div></div></div>`; forge.innerHTML = h; drawPrev();
  }
  function readForm() {
    const s = FG.spec, v = id => { const e = document.getElementById('cf_' + id); return e ? (e.type === 'checkbox' ? e.checked : e.value) : null; }, num = id => +v(id);
    s.name = String(v('name') || '').replace(/[<>&"']/g, '').trim().slice(0, 22);
    if (FG.kind === 'dim') { s.color = v('color'); s.desc = String(v('desc') || '').replace(/[<>&"']/g, '').slice(0, 80); s.fx = v('fx'); } else { s.R = num('R'); s.rings = v('rings'); s.atmos = v('atmos'); }
    s.shape = v('shape'); s.A = num('A'); s.grav = num('grav'); s.day = num('day'); s.fixedTime = v('fixedOn') ? num('fixedTime') : null;
    s.water = v('water'); s.wc = [v('wc0'), v('wc1')]; s.lava = v('lava'); s.lc = [v('lc0'), v('lc1')]; s.cloud = num('cloud');
    s.ground = [v('g0'), v('g1'), v('g2'), v('g3')]; s.sky = [v('s0'), v('s1')]; s.fogC = v('fogC'); s.fogD = num('fogD'); s.sun = v('sun');
    for (let i = 0; i < 3; i++) s.flora[i] = { t: v('fl' + i + 't'), c1: v('fl' + i + 'a'), c2: v('fl' + i + 'b') };
    for (let i = 0; i < 2; i++) s.fauna[i] = { k: v('fa' + i + 'k'), c: v('fa' + i + 'c'), n: num('fa' + i + 'n'), hostile: v('fa' + i + 'h') };
    s.pop = v('pop'); s.sp = { name: String(v('spn') || 'Habitantes').replace(/[<>&"']/g, '').slice(0, 20), h: num('sph'), skin: v('spskin'), eye: v('speye'), cloth: v('spcloth'), pitch: num('sppitch'), robe: v('sprobe') };
    s.arch = { k: v('ak'), c1: v('aa'), c2: v('ab'), glow: v('ag') };
    forge.querySelectorAll('input[type=range]').forEach(r => { const o = document.getElementById(r.id + '_o'); if (o) o.textContent = r.value; });
    return s;
  }
  function drawPrev() {
    const cv = document.getElementById('cf_prev'); if (!cv || !FG) return; const g = cv.getContext('2d'), W = cv.width, H = cv.height, s = FG.spec, dim = FG.kind === 'dim';
    g.fillStyle = '#04030c'; g.fillRect(0, 0, W, H * 0.62); const r = mulberry32(7); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`; g.fillRect(r() * W, r() * H * 0.62, 1.4, 1.4); }
    const cx = W / 2, cy = H * 0.31, R = dim ? 54 : 30 + (s.R - 3000) / 9000 * 40;
    if (!dim) {
      if (s.rings) { g.save(); g.translate(cx, cy); g.rotate(-0.3); g.scale(1, 0.28); g.strokeStyle = 'rgba(230,210,170,.65)'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, R * 1.7, 0, TAU); g.stroke(); g.restore(); }
      const at = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.28); at.addColorStop(0, s.atmos + 'cc'); at.addColorStop(1, s.atmos + '00'); g.fillStyle = at; g.beginPath(); g.arc(cx, cy, R * 1.28, 0, TAU); g.fill();
      const gr = g.createRadialGradient(cx - R * 0.35, cy - R * 0.35, 2, cx, cy, R); gr.addColorStop(0, s.lava ? s.lc[0] : s.ground[2]); gr.addColorStop(0.5, s.ground[1]); gr.addColorStop(1, s.water ? s.wc[0] : s.ground[0]); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
      if (s.water) { g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip(); g.fillStyle = s.wc[0] + '99'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(cx + (r() - 0.5) * R, cy + (r() - 0.5) * R, R * 0.5, R * 0.18, r() * 3, 0, TAU); g.fill(); } g.restore(); }
      const sh = g.createRadialGradient(cx + R * 0.5, cy + R * 0.4, R * 0.2, cx + R * 0.5, cy + R * 0.4, R * 1.4); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.65)'); g.fillStyle = sh; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    } else { const pg = g.createRadialGradient(cx, cy, 4, cx, cy, R); pg.addColorStop(0, '#fff'); pg.addColorStop(0.4, s.color); pg.addColorStop(1, s.color + '00'); g.fillStyle = pg; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); g.strokeStyle = s.color; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 34, 0, TAU); g.stroke(); }
    // horizonte visto desde el suelo
    const sk = g.createLinearGradient(0, H * 0.62, 0, H * 0.84); sk.addColorStop(0, s.sky[0]); sk.addColorStop(1, s.sky[1]); g.fillStyle = sk; g.fillRect(0, H * 0.62, W, H * 0.22);
    g.fillStyle = s.sun; g.beginPath(); g.arc(W * 0.78, H * 0.73, 11, 0, TAU); g.fill();
    const hills = [[s.ground[3], 0.84, 0.05, 1.3], [s.ground[2], 0.86, 0.045, 2.1], [s.ground[1], 0.9, 0.05, 3.4], [s.ground[0], 0.95, 0.04, 5]];
    hills.forEach(([c, y, a, f]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, H * y - Math.sin(x * 0.02 * f + f) * H * a * (s.A / 60 + 0.35)); g.lineTo(W, H); g.fill(); });
    if (s.water) { g.fillStyle = s.wc[0] + 'bb'; g.fillRect(0, H * 0.93, W, H * 0.07); }
    if (s.lava) { g.fillStyle = s.lc[0]; g.fillRect(0, H * 0.965, W, H * 0.035); }
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 13px sans-serif'; g.textAlign = 'center'; g.fillText((s.name || '(sin nombre)').toUpperCase(), W / 2, H - 6); g.textAlign = 'left';
  }
  K.openForge = openForge; K.forgeSpec = () => FG && FG.spec;
  const DB = G.war && G.war.dbg;
  if (DB) {
    DB.ephmenu = v => K.openMenu(v || 'poder');
    DB.ephforge = v => { const a = String(v || 'planet').split('/'); openForge(a[0] === 'dim' ? 'dim' : 'planet'); if (a[1] && K.PRESETS[a[1]]) { const nm = FG.spec.name; FG.spec = clone(K.PRESETS[a[1]].spec); FG.spec.name = nm; FG.spec.kind = FG.kind; FG.spec.preset = a[1]; renderForge(); } };
    DB.ephmake = v => { if (!FG) return; if (v) document.getElementById('cf_name').value = v; const s = readForm(); const r = FG.kind === 'dim' ? K.createDim(s, FG.id) : K.createPlanet(s, FG.id); console.log('DBGMAKE', !!r, r && r.id); closeForge(); };
  }
  forge.addEventListener('input', e => { if (!FG) return; readForm(); drawPrev(); });
  forge.addEventListener('change', e => { if (FG) { readForm(); drawPrev(); } });
  forge.addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b || !FG) return; A.play('click');
    if (b.dataset.f === 'cancel') closeForge();
    else if (b.dataset.f === 'applypre') { const nm = readForm().name, k = document.getElementById('cf_preset').value, kd = FG.kind; FG.spec = clone(K.PRESETS[k].spec); FG.spec.name = nm; FG.spec.kind = kd; FG.spec.preset = k; renderForge(); }
    else if (b.dataset.f === 'make') {
      const s = readForm(); if (!s.name) { UI.toast('Ponle un nombre.', 2000); A.play('error'); return; }
      const kind = FG.kind, id = FG.id; let ok;
      if (kind === 'dim') ok = K.createDim(s, id); else ok = K.createPlanet(s, id);
      if (ok) { closeForge(); if (kind === 'planet' && !id) { K.closeMenu(); } else K.page('crear'); }
    }
  });
})();
