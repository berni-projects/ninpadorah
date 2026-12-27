/* ============================================================
   NINPHADORAH — cart.js
   Carrito de carga: vive en la esclusa de la nave, se saca en los
   planetas, recoge plantas / árboles / minerales / animales y se
   comercia con los aldeanos (los productos de otros planetas valen
   más; cada aldeano necesita cosas distintas según su oficio).
   ============================================================ */
'use strict';

G.cart = (function () {
  const C = { st: 'stowed', held: false, coins: 40, items: {}, CAP: 60, pos: new THREE.Vector3(), yaw: 0, pitch: 0, world: null, group: null, shipGroup: null, market: {}, bought: {}, lastDist: 0 };
  const $ = id => document.getElementById(id);
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const planetName = id => (PLANET_BY_ID[id] || { name: id }).name;
  const esc = s => String(s).replace(/</g, '&lt;');

  // ---------- catálogo ----------
  const CATS = {
    wood: { n: 'Madera', base: 18, w: 3, col: '#8a5a30' }, mineral: { n: 'Mineral', base: 26, w: 4, col: '#9aa8c8' }, mushroom: { n: 'Hongo', base: 11, w: 1, col: '#ff9ad0' },
    flower: { n: 'Flor', base: 13, w: 1, col: '#ff6aa8' }, herb: { n: 'Hierba', base: 7, w: 1, col: '#6ac85a' }, creature: { n: 'Criatura', base: 34, w: 3, col: '#d8b070' }
  };
  const TYPE_ES = {
    tree: 'Leña', bigTree: 'Tronco colosal', frostTree: 'Madera de escarcha', darkTree: 'Madera oscura', dwarfTree: 'Madera enana', glowTree: 'Madera luminosa', spiralTree: 'Madera espiral', palm: 'Hojas de palma', willow: 'Corteza de sauce', mangrove: 'Raíces de manglar',
    horizTree: 'Madera curva', bamboo: 'Bambú', cane: 'Caña', glassTree: 'Madera de vidrio', metalFern: 'Helecho metálico', fern: 'Helecho', crystalSpire: 'Cristal', saltCrystal: 'Cristal de sal', mirrorShard: 'Esquirla de espejo', mushroom: 'Hongo', giantMushroom: 'Hongo gigante',
    blackMushroom: 'Hongo negro', cactus: 'Cactus', thornShrub: 'Espinos', bulb: 'Bulbo', boulder: 'Roca mineral', lichen: 'Liquen', mossPatch: 'Musgo', mold: 'Moho', creeper: 'Enredadera', tallGrass: 'Hierba alta', reed: 'Junco', flower: 'Flor', carnFlower: 'Flor carnívora',
    glowFlower: 'Flor luminosa', sunflowerBlack: 'Girasol negro', paleFlower: 'Flor pálida', eclipseFlower: 'Flor eclipse', parachuteFlower: 'Flor paracaídas', flowerFloat: 'Flor flotante', lilypad: 'Nenúfar', kelp: 'Alga luminosa', coralBush: 'Coral', vine: 'Liana',
    hangVine: 'Liana colgante', cableVine: 'Cable fotovoltaico', scrapPile: 'Chatarra', sporeCloud: 'Esporas', silverIvy: 'Hiedra plateada', halophyte: 'Halófita', glowWorm: 'Gusano luminoso', ruinColumn: 'Piedra de ruina', blackPlant: 'Planta negra', starFlower: 'Flor estelar'
  };
  const CAT_TYPES = {
    wood: ['tree', 'bigTree', 'frostTree', 'darkTree', 'dwarfTree', 'glowTree', 'spiralTree', 'palm', 'willow', 'mangrove', 'horizTree', 'bamboo', 'cane', 'glassTree'],
    mineral: ['crystalSpire', 'saltCrystal', 'mirrorShard', 'boulder', 'ruinColumn', 'scrapPile', 'cableVine'],
    mushroom: ['mushroom', 'giantMushroom', 'blackMushroom', 'lichen', 'mold', 'glowWorm', 'sporeCloud', 'mossPatch'],
    flower: ['flower', 'carnFlower', 'glowFlower', 'sunflowerBlack', 'paleFlower', 'eclipseFlower', 'parachuteFlower', 'flowerFloat', 'lilypad', 'starFlower', 'bulb']
  };
  const catOf = t => { for (const k in CAT_TYPES) if (CAT_TYPES[k].includes(t)) return k; return 'herb'; };
  const KIND_ES = { bird: 'Ave', hawk4: 'Halcón', condor: 'Cóndor', owl: 'Búho', bat: 'Murciélago', songbird: 'Pájaro cantor', raven: 'Cuervo', hummer: 'Colibrí', dragonfly: 'Libélula', manta: 'Mantarraya', cat6: 'Felino', fox: 'Zorro', goat: 'Cabra', lizard: 'Lagarto', frog: 'Rana', mechbug: 'Insecto mecánico', rodent: 'Roedor', armored: 'Acorazado', slug: 'Babosa', beetle: 'Escarabajo', deer: 'Ciervo', hound: 'Sabueso', crab: 'Cangrejo', turtle: 'Tortuga', antelope: 'Antílope', salamander: 'Salamandra', jelly: 'Medusa', leviathan: 'Leviatán' };

  // El valor base sale de lo difícil que es conseguirlo: escasez en el mundo, tamaño/esfuerzo, peligro, terreno hostil.
  const stars = ratio => ratio < 0.85 ? 1 : ratio < 1.15 ? 2 : ratio < 1.6 ? 3 : ratio < 2.2 ? 4 : 5;
  const DIFF_ES = ['', 'trivial', 'fácil', 'costoso', 'difícil', 'muy difícil'];
  // Reservas naturales protegidas por el Consejo: sacar de ellas flora o fauna es un delito, pero se paga una fortuna.
  const PROTECTED = { sylvaria: 'Bosque Primigenio de Sylvaria', thalassia: 'Santuario Coralino de Thalassia', mycelia: 'Jardín de Esporas de Mycelia', lumina: 'Reserva de Luz de Lumina', borealis: 'Santuario Boreal de Borealis' };
  const PROT_MULT = 8, isProt = id => !!PROTECTED[id];
  C.PROTECTED = PROTECTED; C.isProtected = isProt;
  function floraItem(w, fd) {
    const t = fd.f.t, cat = catOf(t), K = CATS[cat], glow = fd.f.glow || 0, prot = isProt(w.def.id);
    const rare = clamp(Math.pow(1 / (fd.f.d || 1), 0.6), 0.7, 2.0);                  // menos densidad = más escaso
    const size = clamp(0.8 + 0.15 * (fd.f.s || 1), 0.9, 1.4) * (fd.tall ? 1.35 : 1);   // los árboles y plantas grandes cuestan más
    const terrain = (fd.aquatic ? 1.3 : 1) * (w.grav > 1.4 ? 1.15 : 1) * (w.cfg && w.cfg.dark ? 1.1 : 1);
    const mult = rare * size * terrain * (1 + glow * 0.35);
    return { k: t + '@' + w.def.id, name: TYPE_ES[t] || t, cat, planet: w.def.id, prot, base: Math.max(2, Math.round(K.base * mult)) * (prot ? PROT_MULT : 1), diff: prot ? 5 : stars(mult), w: K.w, col: (fd.f.c && fd.f.c[1]) || K.col, qty: fd.tall ? 2 : 1 };
  }
  const TYPE_HARD = { walker: 1.0, crawler: 0.9, worm: 1.1, flyer: 1.8, floater: 1.5, swimmer: 1.6, swarm: 1.3, wingeye: 2.0, ghostc: 2.2 };
  function creatureMult(def) {
    const K = (G.KINDS && G.KINDS[def.k]) || {}, t = TYPE_HARD[K.t] || 1;
    const size = clamp(0.7 + 0.5 * (def.s || 1), 0.8, 2.2), rare = clamp(Math.sqrt(4 / (def.n || 3)), 0.8, 1.8);
    return clamp(t * size * rare * (def.hostile ? 1.7 : 1) * (K.speed > 8 ? 1.2 : 1) * (1 + (def.glow || 0) * 0.3), 0.6, 4);
  }
  function creatureItem(w, c) {
    const r = c.info.radius || 0.6, kind = c.kind, mult = creatureMult(c.def), prot = isProt(w.def.id);
    return { k: 'cr_' + kind + '@' + w.def.id, name: KIND_ES[kind] || 'Criatura', cat: 'creature', planet: w.def.id, prot, base: Math.max(6, Math.round(24 * mult)) * (prot ? PROT_MULT : 1), diff: prot ? 5 : stars(mult), w: clamp(Math.round(1.5 + r * 2.5), 2, 9), col: c.def.c || CATS.creature.col, qty: 1 };
  }
  const totalW = () => Object.values(C.items).reduce((a, i) => a + i.n * i.w, 0);
  const count = () => Object.values(C.items).reduce((a, i) => a + i.n, 0);
  C.priceTable = w => (w.floraDefs || []).map(fd => { const it = floraItem(w, fd); return it.name + ' ' + it.base + '¢ ' + '★'.repeat(it.diff); }).concat((w.cfg.fauna || []).map(fa => { const m = creatureMult(fa); return (KIND_ES[fa.k] || fa.k) + ' ' + Math.round(24 * m) + '¢ ' + '★'.repeat(stars(m)); })).join(' | ');
  C.totalW = totalW; C.refresh = () => refreshCargo(); C.take = take; C.near = cartNear;
  function add(it, n) { const e = C.items[it.k] || (C.items[it.k] = { k: it.k, name: it.name, cat: it.cat, planet: it.planet, base: it.base, diff: it.diff || 2, prot: !!it.prot, w: it.w, col: it.col, n: 0 }); e.n += n; refreshCargo(); }
  // pago de multas: primero el dinero y, si no alcanza, se embarga mercancía (la más barata primero)
  C.pay = function (amount) {
    const paid = Math.min(C.coins, amount); C.coins -= paid; let rest = amount - paid, seized = 0;
    if (rest > 0) { for (const it of Object.values(C.items).sort((a, b) => a.base - b.base)) { while (it.n > 0 && rest > 0) { it.n--; rest -= it.base; seized += it.base; } if (it.n <= 0) delete C.items[it.k]; if (rest <= 0) break; } refreshCargo(); }
    return { paid, seized };
  };
  function take(k, n) { const e = C.items[k]; if (!e) return 0; n = Math.min(n, e.n); e.n -= n; if (e.n <= 0) delete C.items[k]; refreshCargo(); return n; }

  // ---------- modelo 3D ----------
  const GEO = { log: new THREE.CylinderGeometry(0.08, 0.09, 0.62, 7), rock: new THREE.IcosahedronGeometry(0.13, 0), cap: new THREE.SphereGeometry(0.12, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), stem: new THREE.CylinderGeometry(0.03, 0.04, 0.12, 5), blob: new THREE.SphereGeometry(0.1, 7, 6), tuft: new THREE.ConeGeometry(0.1, 0.34, 5), body: new THREE.SphereGeometry(0.17, 8, 6) };
  const MAT = {};
  function mat(col, em) { const k = col + (em ? 'e' : ''); return MAT[k] || (MAT[k] = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: 0.7, metalness: 0.05, emissive: em ? new THREE.Color(col) : 0x000000, emissiveIntensity: em ? 0.5 : 0 })); }
  const M = { body: new THREE.MeshStandardMaterial({ color: 0x59627a, roughness: 0.45, metalness: 0.7 }), dark: new THREE.MeshStandardMaterial({ color: 0x23272f, roughness: 0.5, metalness: 0.6 }), bed: new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 0.85 }), rim: new THREE.MeshStandardMaterial({ color: 0xaab4c8, roughness: 0.3, metalness: 0.9 }), glow: new THREE.MeshStandardMaterial({ color: 0x103040, emissive: 0x40e0ff, emissiveIntensity: 1.8 }) };
  function buildModel() {
    const g = new THREE.Group(), wheels = [];
    const add = (geo, m, x, y, z, rx, ry, rz, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = true; (parent || g).add(o); return o; };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    add(B(1.02, 0.07, 1.42), M.bed, 0, 0.56, 0);                                    // suelo de la caja
    add(B(1.1, 0.05, 1.5), M.dark, 0, 0.5, 0);                                      // chasis
    for (const s of [-1, 1]) { add(B(0.06, 0.34, 1.42), M.body, s * 0.53, 0.76, 0); add(B(0.04, 0.03, 1.4), M.glow, s * 0.56, 0.88, 0); add(B(0.08, 0.04, 1.46), M.rim, s * 0.53, 0.94, 0); }
    add(B(1.1, 0.34, 0.06), M.body, 0, 0.76, -0.72); add(B(1.1, 0.34, 0.06), M.body, 0, 0.76, 0.72);   // frente y trasera
    add(B(1.1, 0.04, 0.05), M.rim, 0, 0.94, -0.72); add(B(0.5, 0.06, 0.02), M.glow, 0, 0.78, -0.76);
    for (const s of [-1, 1]) {                                                     // ruedas con radios (para ver cómo giran)
      const piv = new THREE.Group(); piv.position.set(s * 0.64, 0.32, 0.12); g.add(piv); wheels.push(piv);
      add(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 14), M.dark, 0, 0, 0, 0, 0, Math.PI / 2, piv); add(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 12), M.rim, 0, 0, 0, 0, 0, Math.PI / 2, piv);
      for (let i = 0; i < 3; i++) add(B(0.15, 0.5, 0.05), M.rim, 0, 0, 0, i * Math.PI / 3, 0, 0, piv);
      add(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 6), M.rim, s * -0.1, 0.32, 0.12, 0, 0, Math.PI / 2);
      add(B(0.05, 0.38, 0.05), M.dark, s * 0.44, 0.31, -0.66);                     // pata delantera
      add(B(0.07, 0.04, 0.12), M.dark, s * 0.44, 0.1, -0.66);
      add(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 6), M.rim, s * 0.46, 0.82, 1.1, 0.5, 0, 0);   // brazo del mango
    }
    add(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8), M.dark, 0, 1.05, 1.3, 0, 0, Math.PI / 2); add(B(0.2, 0.03, 0.05), M.glow, 0, 1.05, 1.25);
    g.cargo = new THREE.Group(); g.cargo.position.y = 0.6; g.add(g.cargo); g.wheels = wheels;
    g.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
    return g;
  }
  function fillCargo(g) {
    for (const o of g.cargo.children.slice()) g.cargo.remove(o);
    const list = Object.values(C.items).filter(i => i.n > 0); if (!list.length) return;
    const wTot = list.reduce((a, i) => a + i.n * i.w, 0), pieces = Math.min(18, Math.max(1, Math.ceil(wTot / 3.5))); let idx = 0;
    for (const it of list) {
      const n = Math.max(1, Math.round(pieces * (it.n * it.w) / wTot));
      for (let p = 0; p < n && idx < 20; p++, idx++) {
        const r = hash(it.k + p), r2 = hash(it.k + 'x' + p), col = new THREE.Color(it.col).multiplyScalar(0.9 + r * 0.3), layer = Math.floor(idx / 6);
        const x = ((idx % 3) - 1) * 0.3 + (r - 0.5) * 0.1, z = ((Math.floor(idx / 3) % 2) ? 0.35 : -0.35) + ((idx % 6 > 2) ? 0.0 : 0) + (r2 - 0.5) * 0.2 - 0.0, y = layer * 0.16;
        let m;
        if (it.cat === 'wood') { m = new THREE.Mesh(GEO.log, mat('#7a4e28')); m.rotation.set(0, r * 0.4, Math.PI / 2); m.position.set(x * 0.4, 0.08 + layer * 0.17, (idx % 4 - 1.5) * 0.3); }
        else if (it.cat === 'mineral') { m = new THREE.Mesh(GEO.rock, new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.3, emissive: col, emissiveIntensity: 0.25 })); m.position.set(x, 0.1 + y, z); m.rotation.set(r * 3, r2 * 3, 0); m.scale.setScalar(0.8 + r * 0.7); }
        else if (it.cat === 'mushroom') { m = new THREE.Group(); const c = new THREE.Mesh(GEO.cap, new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, emissive: col, emissiveIntensity: 0.3 })); c.position.y = 0.12; const s = new THREE.Mesh(GEO.stem, mat('#e8e0d0')); s.position.y = 0.06; m.add(c, s); m.position.set(x, 0.04 + y, z); }
        else if (it.cat === 'flower') { m = new THREE.Group(); const b = new THREE.Mesh(GEO.blob, new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, emissive: col, emissiveIntensity: 0.35 })); b.position.y = 0.16; const s = new THREE.Mesh(GEO.stem, mat('#4a9a40')); s.position.y = 0.06; m.add(b, s); m.position.set(x, 0.02 + y, z); }
        else if (it.cat === 'creature') { m = new THREE.Mesh(GEO.body, new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 })); m.scale.set(1.2, 0.8, 1.6); m.position.set(x, 0.12 + y, z); m.rotation.y = r * 3; }
        else { m = new THREE.Mesh(GEO.tuft, new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 })); m.position.set(x, 0.14 + y, z); m.rotation.set((r - 0.5) * 0.5, r2 * 3, (r2 - 0.5) * 0.5); }
        g.cargo.add(m);
      }
    }
  }
  function refreshCargo() { if (C.group) fillCargo(C.group); if (C.shipGroup) fillCargo(C.shipGroup); }

  function init() {
    if (C.group) return;
    C.group = buildModel(); C.shipGroup = buildModel(); const S = G.shipInt;
    C.shipGroup.position.set(-5.3, 0, 1.7); C.shipGroup.rotation.y = Math.PI / 2; S.group.add(C.shipGroup); refreshCargo();
    S.interact.push({
      id: 'cart', pos: new THREE.Vector3(-5.3, 0.8, 1.7), r: 2.6,
      label: () => C.st === 'ready' ? 'Dejar el carrito a bordo' : C.st === 'out' ? 'Tu carrito está fuera' : (G.fly.state === 'landed' && G.world && (G.world.kind === 'planet' || G.world.kind === 'clan')) ? 'Sacar el carrito (sal por la escotilla)' : 'Carrito de carga (aterriza en un planeta para sacarlo)',
      act: () => C.toggleReady()
    });
    const st = document.createElement('style');
    st.textContent = `
#cartHud{position:fixed;right:18px;bottom:18px;z-index:20;font-family:var(--f1);font-size:12px;letter-spacing:.14em;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:8px 12px;text-align:right;pointer-events:none;text-shadow:0 0 6px #000}
#cartHud b{color:var(--or);font-weight:600}#cartHud .cp{margin-top:4px;font-size:12px;color:var(--ok);letter-spacing:.06em;font-family:var(--f2);transition:opacity .6s}
#cartPanel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(920px,96vw);max-height:88vh;overflow-y:auto;overflow-x:hidden;z-index:38;padding:18px 20px 14px;background:rgba(6,14,26,.93);border:1px solid var(--line);border-radius:8px;box-shadow:0 0 40px rgba(0,0,0,.7)}
#cartPanel h3{font-family:var(--f1);font-size:14px;letter-spacing:.3em;color:var(--or);margin:0 0 4px;font-weight:400}#cartPanel .sub{color:var(--dim);margin-bottom:10px;font-size:15px}
#cartPanel .cols{display:flex;gap:16px;flex-wrap:wrap}#cartPanel .col{flex:1 1 380px;min-width:300px}
#cartPanel h4{font-family:var(--f1);font-size:11px;letter-spacing:.25em;color:var(--cy);margin:6px 0;font-weight:400;text-transform:uppercase}
#cartPanel .row{display:flex;align-items:center;gap:8px;padding:6px 8px;margin:3px 0;border:1px solid var(--line);background:rgba(20,50,90,.35);border-radius:4px}
#cartPanel .row{flex-wrap:wrap}#cartPanel .row .nm{flex:1 1 150px;line-height:1.1;min-width:120px}#cartPanel .row .tags{display:block;font-size:13px}#cartPanel .row .rt{display:flex;align-items:center;gap:8px;flex:none;margin-left:auto}#cartPanel .row .nm small{display:block;color:var(--dim);font-size:13px}
#cartPanel .row .pr{color:var(--or);font-family:var(--f1);font-size:12px;white-space:nowrap}#cartPanel .row .tag{font-size:12px;color:var(--ok)}#cartPanel .row .tag.bad{color:var(--bad)}
#cartPanel .cb{flex:none;white-space:nowrap;cursor:pointer;padding:3px 9px;border:1px solid var(--cy);border-radius:4px;background:rgba(40,110,180,.35);color:var(--ink);font-family:var(--f1);font-size:11px;letter-spacing:.1em}#cartPanel .cb:hover{background:rgba(90,200,255,.45)}
#cartPanel .cb.off{opacity:.35;pointer-events:none}#cartPanel .dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:2px}
#cartPanel .top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;font-family:var(--f1);font-size:12px;letter-spacing:.12em}#cartPanel .top b{color:var(--or)}
#cartPanel .foot{margin-top:10px;color:var(--dim);font-size:14px}`;
    document.head.appendChild(st);
    st.textContent += `
#moneyHud{position:absolute;left:26px;top:20px;z-index:5;font-family:var(--f1);font-size:12px;letter-spacing:.22em;color:var(--or);background:var(--panel);border:1px solid var(--line);border-radius:5px;padding:6px 14px;text-shadow:0 0 8px #000;pointer-events:none;transition:color .35s,border-color .35s,box-shadow .35s}
#moneyHud b{font-size:19px;letter-spacing:.08em;color:#ffe9b0;margin-left:8px;font-weight:600}#moneyHud small{font-size:11px;letter-spacing:.1em;margin-left:8px;opacity:.9}
#moneyHud.up{color:var(--ok);border-color:var(--ok);box-shadow:0 0 14px rgba(106,255,176,.4)}#moneyHud.down{color:var(--bad);border-color:var(--bad);box-shadow:0 0 14px rgba(255,90,106,.4)}`;
    const mh = document.createElement('div'); mh.id = 'moneyHud'; mh.innerHTML = 'CRÉDITOS<b>0</b><small></small>'; ($('hud') || document.body).appendChild(mh); C._mh = mh; C._lastCoins = null;
    const hud = document.createElement('div'); hud.id = 'cartHud'; hud.style.display = 'none'; document.body.appendChild(hud);
    const pan = document.createElement('div'); pan.id = 'cartPanel'; pan.style.display = 'none'; document.body.appendChild(pan);
  }

  const AHEAD = 3.0, SIDE = 0.85;   // el carrito va delante y algo a la derecha (no tapa la vista)
  // ---------- estado: guardado en la esclusa / listo / fuera ----------
  C.toggleReady = function () {
    const w = G.world;
    if (C.st === 'out') { UI.toast('Tu carrito está fuera, en el planeta.', 2200); return; }
    if (C.st === 'ready') { C.st = 'stowed'; C.shipGroup.visible = true; UI.toast('Carrito guardado en la esclusa.', 2000); A.play('click'); return; }
    if (G.fly.state !== 'landed' || !w || (w.kind !== 'planet' && w.kind !== 'clan')) { UI.toast('El carrito solo se puede sacar con la nave aterrizada en un planeta (o en el hangar del Clan).', 3200); A.play('error'); return; }
    C.st = 'ready'; C.shipGroup.visible = false; A.play('click'); UI.toast('Carrito preparado: ponte el traje y sal por la escotilla (E). Lo sacarás contigo.', 4200);
  };
  C.onExitShip = function () {
    init(); const w = G.world, P = G.player;
    if (C.st !== 'ready' || !w || (w.kind !== 'planet' && w.kind !== 'clan')) return;
    C.st = 'out'; C.held = true; C.world = w; w.scene.add(C.group); C.group.visible = true; C.shipGroup.visible = false;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); C.pos.set(P.worldPos.x + fx * AHEAD + Math.cos(P.yaw) * SIDE, 0, P.worldPos.z + fz * AHEAD - Math.sin(P.yaw) * SIDE); C.yaw = P.yaw; C.pos.y = w.groundY(C.pos.x, C.pos.z); place(1); refreshCargo();
    UI.toast('Empujas el carrito: te sigue delante de ti. Q: soltarlo (E junto a él: agarrarlo) · C: carga y créditos · E sobre plantas, árboles y criaturas: recoger.', 7500);
  };
  C.onEnterShip = function () {
    init(); if (C.st !== 'out') return; const P = G.fly, d = Math.hypot(C.pos.x - (G.world && G.world.landedShip ? G.world.landedShip.x : P.pos.x), C.pos.z - (G.world && G.world.landedShip ? G.world.landedShip.z : P.pos.z));
    C.lastDist = d;
    if (d < 60) { C.stowAway(); UI.toast('Carrito guardado en la esclusa (' + count() + ' piezas · ' + C.coins + ' ¢).', 3200); A.play('click'); }
    else { UI.toast('Tu carrito se ha quedado a ' + Math.round(d) + ' m de la nave. Tráelo antes de despegar.', 4800); }
  };
  C.stowAway = function () { if (C.group && C.group.parent) C.group.parent.remove(C.group); C.st = 'stowed'; C.held = false; C.world = null; if (C.shipGroup) C.shipGroup.visible = true; };
  C.canTakeOff = function () { if (C.st !== 'out') return true; UI.toast('No puedes despegar: tu carrito sigue fuera, a ' + Math.round(Math.hypot(C.pos.x - G.player.worldPos.x, C.pos.z - G.player.worldPos.z)) + ' m. Ve a por él y entra en la nave con él cerca.', 5200); A.play('error'); return false; };

  function place(k) {
    const w = C.world; if (!w) return; const sy = Math.sin(C.yaw), cy = Math.cos(C.yaw);
    const col = w.collide(C.pos.x, C.pos.z, 0.7); C.pos.x = col.x; C.pos.z = col.z;
    const h = p => Math.max(w.heightAt(p[0], p[1]), w.waterLevel > -9000 ? w.waterLevel : -1e9), hc = h([C.pos.x, C.pos.z]), hf = h([C.pos.x - sy * 0.7, C.pos.z - cy * 0.7]), hb = h([C.pos.x + sy * 0.7, C.pos.z + cy * 0.7]);
    C.pos.y += (hc - C.pos.y) * Math.min(1, k * 0.9 + 0.05); C.pitch += (Math.atan2(hf - hb, 1.4) - C.pitch) * Math.min(1, k);
    C.group.position.copy(C.pos); C.group.rotation.set(C.pitch, C.yaw, 0, 'YXZ');
  }

  // ---------- bucle ----------
  let cacheT = 0, cacheH = null, popT = 0;
  C.update = function (dt) {
    if (!C.group) { if (G.shipInt && G.shipInt.group) init(); else return; }
    const P = G.player, w = G.world;
    // dinero siempre a la vista
    const mh = C._mh; if (mh) {
      if (C._lastCoins !== C.coins) {
        const d = C._lastCoins == null ? 0 : C.coins - C._lastCoins; C._lastCoins = C.coins; mh.querySelector('b').textContent = C.coins.toLocaleString('es-ES') + ' ¢';
        if (d) { const sm = mh.querySelector('small'); sm.textContent = (d > 0 ? '+' : '') + d; mh.className = d > 0 ? 'up' : 'down'; clearTimeout(C._mt); C._mt = setTimeout(() => { mh.className = ''; sm.textContent = ''; }, 1800); }
      }
    }
    // aviso al llegar a una reserva protegida
    if (w && w !== C.noticeW) { C.noticeW = w; if (w.kind === 'planet' && isProt(w.def.id)) setTimeout(() => { if (G.world === w) { UI.toast('RESERVA NATURAL PROTEGIDA · ' + PROTECTED[w.def.id] + '. Está prohibido recoger su flora y su fauna: es un delito. Lo que saques vale una fortuna… si no te atrapan.', 8000); Bot.say('Ojo: esto es una reserva del Consejo. Llevarte algo de aquí es delito. Vale una fortuna, eso sí…', 7000); } }, 3500); }
    if (C.st === 'out') {
      if (C.world !== w || !w) { C.stowAway(); }
      else {
        if (C.held && P.where === 'outside') {
          const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), tx = P.worldPos.x + fx * AHEAD + Math.cos(P.yaw) * SIDE, tz = P.worldPos.z + fz * AHEAD - Math.sin(P.yaw) * SIDE, ox = C.pos.x, oz = C.pos.z;
          if (Math.hypot(tx - C.pos.x, tz - C.pos.z) > 9) { C.pos.x = tx; C.pos.z = tz; } else { const k = Math.min(1, dt * 9); C.pos.x += (tx - C.pos.x) * k; C.pos.z += (tz - C.pos.z) * k; }
          C.yaw += wrapAngle(P.yaw - C.yaw) * Math.min(1, dt * 7);
          const mv = Math.hypot(C.pos.x - ox, C.pos.z - oz); C.group.wheels.forEach(wh => wh.rotation.x -= mv / 0.32 * (Math.sin(C.yaw) * (C.pos.x - ox) + Math.cos(C.yaw) * (C.pos.z - oz) > 0 ? -1 : 1));
        }
        place(Math.min(1, dt * 8));
      }
    }
    // HUD
    const hud = $('cartHud'); if (hud) {
      const show = C.st === 'out' && P.where === 'outside' && !G.busy && P.suit;
      hud.style.display = show ? '' : 'none';
      if (show) {
        const d = Math.hypot(C.pos.x - P.worldPos.x, C.pos.z - P.worldPos.z), tw = totalW(), pops = hud._pops || [];
        popT -= dt; if (popT < 0) { pops.length = Math.max(0, pops.length - 1); popT = 1.6; hud._pops = pops; }
        const html = `CARRITO <b>${tw}/${C.CAP}</b> · <b>${C.coins} ¢</b>${d > 25 ? ' · <span style="color:var(--bad)">lejos (' + Math.round(d) + ' m)</span>' : ''}` + pops.map(t => `<div class="cp">${t}</div>`).join('');
        if (hud._html !== html) { hud.innerHTML = html; hud._html = html; }
      }
    }
  };
  function pop(t) { const h = $('cartHud'); if (!h) return; h._pops = (h._pops || []); h._pops.unshift(t); if (h._pops.length > 3) h._pops.length = 3; popT = 1.8; h._html = null; }

  // ---------- recolección ----------
  function cartNear(maxd) { return C.st === 'out' && C.world === G.world && Math.hypot(C.pos.x - G.player.worldPos.x, C.pos.z - G.player.worldPos.z) <= maxd; }
  C.interactCart = function () {
    if (C.st !== 'out' || C.world !== G.world || G.player.where !== 'outside') return null;
    const P = G.player, d = Math.hypot(C.pos.x - P.worldPos.x, C.pos.z - P.worldPos.z); if (d > 3.4 || C.held) return null;   // agarrado: E queda libre para recoger; se suelta con Q
    return { id: 'cartgrab', pos: C.pos.clone(), label: () => 'Agarrar el carrito', act: () => { C.held = true; A.play('click'); UI.toast('Empujas el carrito.', 1500); } };
  };
  C.interactHarvest = function (force) {
    const P = G.player, w = G.world; if (!w || w.kind !== 'planet' || P.where !== 'outside' || C.st !== 'out' || C.world !== w) return null;
    const now = performance.now(); if (force || now - cacheT > 90) { cacheT = now; cacheH = pickTarget(w, P); } const h = cacheH; if (!h) return null;
    const tooFar = !cartNear(32);
    if (h.big) return { id: 'harvest', pos: h.pos, label: () => h.name + ': demasiado grande para el carrito', act: () => UI.toast('Es demasiado grande para llevarlo en el carrito. Si está muerto, hazlo con criaturas más pequeñas.', 2800) };
    return { id: 'harvest', pos: h.pos, label: () => (tooFar ? 'Acerca el carrito para ' : '') + h.verb + ' ' + h.name + (h.qty > 1 ? ' ×' + h.qty : '') + ' <small>(' + (h.it.prot ? '<span style="color:var(--bad)">⚠ PROTEGIDO · delito</span> ' : '') + '★'.repeat(h.it.diff) + ' ~' + h.it.base * h.qty + ' ¢)</small>', act: () => { if (tooFar) { UI.toast('El carrito está demasiado lejos (' + Math.round(Math.hypot(C.pos.x - P.worldPos.x, C.pos.z - P.worldPos.z)) + ' m). Llévalo contigo.', 2600); A.play('error'); return; } collect(h, w); } };
  };
  function pickTarget(w, P) {
    // criaturas (muertas o pequeñas y dóciles)
    let bc = null, bd = 1e9;
    if (w.life) for (const c of w.life.creatures) {
      if (!c.mesh.visible) continue; const d = Math.hypot(c.pos.x - P.worldPos.x, c.pos.z - P.worldPos.z), T = c.info.type;
      const dead = c.dead > 0, ok = dead ? d < 4.4 : (!c.hostile && (T === 'walker' || T === 'crawler') && d < 2.9 && Math.abs(c.pos.y - P.worldPos.y) < 2.4); if (!ok) continue;
      if (d < bd) { bd = d; bc = c; }
    }
    if (bc) { const it = creatureItem(w, bc); return { kind: 'creature', c: bc, it, qty: 1, name: it.name, verb: bc.dead > 0 ? 'Recoger' : 'Capturar', big: (bc.info.radius || 0) > 2.2, pos: bc.pos.clone() }; }
    const o = w.nearestFlora(P.worldPos.x, P.worldPos.z, P.yaw, 0); if (!o) return null;
    const fd = w.floraDefs[o.k], it = floraItem(w, fd), cat = it.cat;
    return { kind: 'flora', o, fd, it, qty: it.qty, name: it.name, verb: cat === 'wood' ? 'Talar' : cat === 'mineral' ? 'Extraer' : 'Recoger', pos: new THREE.Vector3(o.x, o.y + 1, o.z) };
  }
  function collect(h, w) {
    const wt = h.it.w * h.qty; if (totalW() + wt > C.CAP) { UI.toast('El carrito está lleno (' + totalW() + '/' + C.CAP + '). Vende o tira carga.', 2800); A.play('error'); return; }
    add(h.it, h.qty); cacheT = 0; cacheH = null; const col = new THREE.Color(h.it.col).getHex();
    if (h.kind === 'flora') { w.cutFlora(h.o); A.play('chime', { f: 420 + hash(h.it.k) * 300 }); }
    else { const c = h.c, i = w.life.creatures.indexOf(c); if (i >= 0) { c.dispose(); w.life.creatures.splice(i, 1); } A.play('hit'); }
    if (w.life && w.life.sparks) w.life.sparks.burst(h.pos.clone(), col, 16);
    pop('+' + h.qty + ' ' + h.name + ' · ' + planetName(h.it.planet));
    if (h.it.prot) {   // reserva protegida: delito (y una fortuna)
      if (G.law) G.law.crime('poach', 16); A.play('error');
      pop('<span style="color:var(--bad)">⚠ EXPOLIO · vale ~' + h.it.base * h.qty + ' ¢</span>');
      UI.toast('⚠ Has expoliado una reserva protegida del Consejo. Vale una fortuna, pero es un delito: el Consejo lo registrará.', 4800);
    }
  }

  // ---------- precios ----------
  const WANT = [[/forj|solda|recicl|chatarra|pul[ií]|piedra|roca|excav|esculp|bas[aá]lt|cimient|lente|espejo|ruina|glifo|hierro|lava|tub|reparando/, 'mineral'], [/hongo|cactus|cosech|pesc|cultiv|espora|aliment|savia|perla|medusa|pastore|caz|prov|cámara/, 'mushroom'], [/teje|lian|bosque|flor|luz|n[eé]ctar|pint|globo|seda|vela|pabell|trineo|hierba|ca[ñn]as|armon|canta/, 'flower'], [/tall|puente|aguja|hielo|remend|remando|ra[ií]ces|apil|afirm|plegando|fogata|chimenea/, 'wood']];
  function wants(n) {
    const job = String(n.job || '').toLowerCase(); for (const [re, c] of WANT) if (re.test(job)) return c;
    return ['wood', 'mineral', 'mushroom', 'flower', 'herb'][Math.floor(hash(String(n.id)) * 5)];
  }
  const rel = n => (G.social && G.social.relOf ? G.social.relOf(n) : 0);
  function demand(n, it) { const k = n.v.id + '|' + it.k, d = C.market[k] || 0; return Math.max(0.4, 1 - 0.08 * d); }
  function sellPrice(n, it) {
    const pw = n._tp && n._tp.wish; if (pw && pw.k === it.k) return pw.offer;   // lo que busca de verdad lo paga muy por encima
    const here = G.world.def.id, cat = it.cat; let m = it.planet === here ? 0.55 : 1.25 + 0.6 * hash(it.planet + '>' + here);
    const w = wants(n); if (cat === w) m *= 1.4; else if (cat === 'creature' && w === 'mushroom') m *= 1.2;
    if (n.role === 'comerciante') m *= 1.2; else if (n.role === 'guerrero') m *= cat === 'creature' ? 1.4 : cat === 'mineral' ? 1.25 : 1; else if (n.role === 'anciano' && (cat === 'herb' || cat === 'flower')) m *= 1.25;
    return Math.max(1, Math.round(it.base * m * demand(n, it) * (1 + clamp(rel(n), 0, 100) / 250)));
  }
  function stockOf(n, w) {
    if (isProt(w.def.id)) return [];   // en una reserva, los aldeanos no comercian con lo suyo
    const out = [], seen = new Set();
    (w.floraDefs || []).slice(0, 5).forEach(fd => { const it = floraItem(w, fd); if (!seen.has(it.k)) { seen.add(it.k); out.push(it); } });
    const fa = (w.cfg.fauna || [])[0]; if (fa && KIND_ES[fa.k]) out.push({ k: 'cr_' + fa.k + '@' + w.def.id, name: KIND_ES[fa.k], cat: 'creature', planet: w.def.id, base: Math.max(6, Math.round(24 * creatureMult(fa))), diff: stars(creatureMult(fa)), w: 3, col: fa.c || CATS.creature.col });
    return out.slice(0, 5).map(it => ({ it, left: Math.max(0, 5 - (C.bought[n.id + it.k] || 0)) }));
  }
  const buyPrice = (n, it) => Math.max(2, Math.round(it.base * (0.95 + 0.3 * hash(n.id + it.k)) * (1 - clamp(rel(n), 0, 100) / 400) * (n.role === 'comerciante' ? 0.9 : 1)));
  const GIFT_PRICE = 20;

  // ---------- quién quiere comerciar, qué busca y un único trato por aldeano ----------
  C.done = {};   // aldeanos con los que ya hiciste tu (único) trato
  const COLD = ['Hoy no hago tratos, forastero.', 'No comercio con extraños.', 'Mi mercancía no está en venta, y tu carrito no me interesa.', 'No me hables de negocios; tengo trabajo.', 'Prefiero no mezclar negocios con desconocidos.', 'Aquí no regateamos con quien acaba de llegar.'];
  const WISH_TALL = ['bigTree', 'giantMushroom', 'truffula'], WISH_AQ = ['lilypad', 'kelp', 'flowerFloat'];
  function wishOf(n, here) {   // algo específico de otro planeta, por el que pagan mucho más de lo normal
    const cands = PLANETS.filter(p => p.id !== here && !isProt(p.id) && p.cfg && p.cfg.flora && p.cfg.flora.length); if (!cands.length) return null;
    const p = cands[Math.floor(hash(n.id + 'p') * cands.length)], f = p.cfg.flora[Math.floor(hash(n.id + 'f') * p.cfg.flora.length)];
    const it = floraItem({ def: p, grav: p.cfg.grav || 1, cfg: p.cfg }, { f, tall: WISH_TALL.includes(f.t), aquatic: WISH_AQ.includes(f.t) });
    return { k: it.k, name: it.name, planet: p.id, cat: it.cat, offer: Math.max(120, Math.round(it.base * 5)) };
  }
  function profile(n) {
    if (n._tp) return n._tp;
    const here = G.world.def.id, pers = String(n.pers || ''); let th = 0.5;
    if (n.role === 'comerciante') th = 1; else if (n.role === 'guerrero' || n.role === 'guardia') th = 0.3; else if (n.role === 'anciano') th = 0.6; else if (/arrogante|enoj|desconf|gru|temer/.test(pers)) th = 0.3;
    const willing = hash(n.id + 't') < th;
    return n._tp = { willing, wish: willing && hash(n.id + 'w') < 0.4 ? wishOf(n, here) : null, cold: COLD[Math.floor(hash(n.id + 'c') * COLD.length)] };
  }
  C.profile = profile;
  C.tradeStatus = function (n) {
    if (C.done[n.id]) return { ok: false, text: 'Ya cerramos nuestro trato. No tengo nada más que cambiar contigo.' };
    if (rel(n) < -15) return { ok: false, text: 'Después de lo que has hecho, no pienso comerciar contigo.' };
    const p = profile(n); return p.willing ? { ok: true, wish: p.wish } : { ok: false, text: p.cold };
  };
  C.tradeIntro = function (n) {
    const p = profile(n); if (p.wish) return `Busco algo muy concreto: ${p.wish.name} de ${planetName(p.wish.planet)}. Si me lo traes, te pago ${p.wish.offer} ¢. Pero cuidado: solo hago un trato, y de una sola pieza.`;
    return 'Está bien, miremos. Eso sí: solo haré un intercambio, y de una sola pieza.';
  };

  // ---------- panel de carga / comercio ----------
  let panel = null, keyH = null;
  C.canTrade = function (n) { return !!(n && n.v && n.life && G.world && G.world.kind === 'planet' && n.role !== 'niño' && !n.isCrew && n.w && n.w.def); };
  C.openTrade = function (n) {
    init(); if (UI.dialogOpen && !panel) return;
    if (n) { const ts = C.tradeStatus(n); if (!ts.ok) { UI.toast(n.name + ': «' + ts.text + '»', 4200); A.play('error'); return; } }
    if (C.st !== 'out' || !cartNear(34)) { UI.toast('Para comerciar necesitas tu carrito cerca de ' + (n ? n.name : 'el aldeano') + '. Sácalo de la nave (esclusa) y tráelo contigo.', 4200); A.play('error'); return; }
    C.openPanel(n);
  };
  C.openPanel = function (n) {
    init(); if (panel) { C.closePanel(); return; } if (UI.dialogOpen || G.busy) return;
    panel = { n: n || null }; UI.dialogOpen = true; G.dialogOpenLook = true; G.input.keys = {}; document.exitPointerLock && document.exitPointerLock();
    keyH = e => { if (!panel) return; if (e.code === 'Escape' || e.code === 'KeyC' || e.code === 'KeyT') { C.closePanel(); e.preventDefault(); e.stopImmediatePropagation(); } };
    window.addEventListener('keydown', keyH, true); render(); A.play('click');
  };
  C.closePanel = function () {
    if (!panel) return; panel = null; window.removeEventListener('keydown', keyH, true); $('cartPanel').style.display = 'none'; UI.dialogOpen = false; G.dialogOpenLook = false; setTimeout(() => G.requestLock(), 30);
  };
  function render() {
    const el = $('cartPanel'); if (!el || !panel) return; const n = panel.n, w = G.world, items = Object.values(C.items), inv = !n;
    const here = w && w.def ? w.def.id : null; let h = ''; const pf = n ? profile(n) : null, done = !!(n && C.done[n.id]);
    h += `<h3>${inv ? 'CARRITO DE CARGA' : 'COMERCIO · ' + esc(n.name)}</h3><div class="sub">${inv ? 'Lo que llevas. Cada planeta valora distinto: lo que traes de otros mundos se paga más.' : esc(n.name) + ' · ' + esc(n.job) + ' · necesita ' + ({ wood: 'madera', mineral: 'minerales', mushroom: 'hongos y alimentos', flower: 'flores', herb: 'hierbas' }[wants(n)]) + (n.role === 'comerciante' ? ' · comerciante (compra de todo)' : '') + ' · confianza ' + Math.round(rel(n))}</div>`;
    h += `<div class="top"><span>CARGA <b>${totalW()}/${C.CAP}</b></span><span>CRÉDITOS <b>${C.coins} ¢</b></span><span class="cb" data-a="close">CERRAR (Esc)</span></div>`;
    if (n) h += done ? `<div class="row"><span class="nm"><b style="color:var(--ok)">TRATO CERRADO</b><small>${esc(n.name)} ya no hará más intercambios contigo.</small></span></div>`
      : `<div class="row"><span class="nm"><b style="color:var(--or)">${pf.wish ? '⭐ BUSCA ' + esc(pf.wish.name.toUpperCase()) + ' DE ' + esc(planetName(pf.wish.planet).toUpperCase()) + ' · PAGA ' + pf.wish.offer + ' ¢' : 'UN SOLO INTERCAMBIO'}</b><small>${pf.wish ? 'Pagará mucho por esa pieza concreta de otro planeta. ' : ''}Solo hará UN trato, de UNA sola pieza (venderte una o comprarte una).</small></span></div>`;
    h += `<div class="cols"><div class="col"><h4>Tu carrito</h4>`;
    if (!items.length) h += `<div class="row"><span class="nm">Vacío<small>Recoge plantas, árboles, minerales y criaturas con E.</small></span></div>`;
    items.sort((a, b) => a.cat < b.cat ? -1 : 1).forEach(it => {
      let right = '', extra = '';
      if (!inv) { const pr = sellPrice(n, it), tag = it.planet === here ? '<span class="tag bad">de aquí, vale poco</span>' : '<span class="tag">de ' + esc(planetName(it.planet)) + '</span>', need = pf.wish && pf.wish.k === it.k ? ' <span class="tag" style="color:var(--or)">⭐ ¡ES LO QUE BUSCA!</span>' : it.cat === wants(n) ? ' <span class="tag">¡lo necesita!</span>' : ''; const dm = demand(n, it);
        extra = `<span class="tags">${tag}${need}${dm < 0.9 ? ' <span class="tag bad">saturado</span>' : ''}</span>`;
        right = `<span class="pr">${pr} ¢</span><span class="cb${done ? ' off' : ''}" data-a="sell" data-k="${esc(it.k)}">VENDER 1</span>`; }
      else { extra = `<span class="tags"><span class="tag">de ${esc(planetName(it.planet))}</span></span>`; right = `<span class="pr">~${it.base} ¢</span><span class="cb" data-a="drop" data-k="${esc(it.k)}">TIRAR 1</span>`; }
      h += `<div class="row"><span class="dot" style="background:${it.col}"></span><span class="nm">${esc(it.name)} ×${it.n}<small>${CATS[it.cat].n} · ${it.w} de peso/ud. · ${'★'.repeat(it.diff || 2)} ${DIFF_ES[it.diff || 2]} de conseguir</small>${it.prot ? '<span class="tags"><span class="tag bad">⚠ PROTEGIDO · robado de una reserva: vale una fortuna</span></span>' : ''}${extra}</span><span class="rt">${right}</span></div>`;
    });
    h += `</div>`;
    if (!inv) {
      h += `<div class="col"><h4>Mercancías de ${esc(w.def.name)}</h4>`;
      if (isProt(w.def.id)) h += `<div class="row"><span class="nm">Reserva protegida<small>${esc(PROTECTED[w.def.id])}: aquí nadie vende lo que crece en el suelo del Consejo.</small></span></div>`;
      stockOf(n, w).forEach(s => { const pr = buyPrice(n, s.it), ok = !done && s.left > 0 && C.coins >= pr && totalW() + s.it.w <= C.CAP; h += `<div class="row"><span class="dot" style="background:${s.it.col}"></span><span class="nm">${esc(s.it.name)}<small>producto local · ${'★'.repeat(s.it.diff || 2)} ${DIFF_ES[s.it.diff || 2]} · quedan ${s.left}</small></span><span class="rt"><span class="pr">${pr} ¢</span><span class="cb${ok ? '' : ' off'}" data-a="buy" data-k="${esc(s.it.k)}">COMPRAR</span></span></div>`; });
      h += `<h4>Otros</h4><div class="row"><span class="nm">Regalo para ganar amistad<small>+1 regalo (para regalar a los habitantes)</small></span><span class="rt"><span class="pr">${GIFT_PRICE} ¢</span><span class="cb${!done && C.coins >= GIFT_PRICE ? '' : ' off'}" data-a="gift">COMPRAR</span></span></div></div>`;
    } else h += `<div class="col"><h4>Consejos</h4><div class="row"><span class="nm">Comprar barato, vender caro<small>Compra productos locales a los aldeanos y véndelos en otros planetas: allí valen mucho más.</small></span></div><div class="row"><span class="nm">Cada aldeano tiene su oficio<small>Un herrero paga más por minerales; un tejedor, por flores; un comerciante compra todo.</small></span></div></div>`;
    h += `</div><div class="foot">${inv ? 'C / Esc: cerrar' : 'Cada aldeano hace un único trato de una sola pieza. Elige bien: los que buscan algo concreto pagan mucho más.'}</div>`;
    el.innerHTML = h; el.style.display = '';
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(b.dataset));
  }
  function act(d) {
    const n = panel && panel.n, w = G.world; if (!panel) return;
    if (d.a === 'close') return C.closePanel();
    if (d.a === 'drop') { take(d.k, 1); A.play('click'); }
    else if (n && C.done[n.id]) { A.play('error'); return; }   // un único trato por aldeano
    else if (d.a === 'sell' && n) {
      const e = C.items[d.k]; if (!e) return; const pr = sellPrice(n, e), wishDeal = n._tp.wish && n._tp.wish.k === e.k; const mk = n.v.id + '|' + e.k; C.market[mk] = (C.market[mk] || 0) + 1; C.items[e.k].n--;
      if (C.items[e.k].n <= 0) delete C.items[e.k]; refreshCargo(); C.coins += pr; if (G.social && G.social.addRel) G.social.addRel(n, wishDeal ? 12 : 4); A.play('ok'); UI.toast((wishDeal ? '⭐ ¡Era justo lo que buscaba! ' : '') + 'Vendes ' + e.name + ' por ' + pr + ' ¢. Trato cerrado con ' + n.name + '.', 3600);
      if (n.say) n.say(wishDeal ? '¡Esto es exactamente lo que buscaba! Gracias, forastero. Es un placer hacer tratos así.' : ['¡Buen género! Hacía falta.', 'Trato hecho. Con gusto.', 'Esto me viene de maravilla.', 'Pagado. Vuelve cuando quieras.'][Math.floor(Math.random() * 4)]);
      C.done[n.id] = 1;
    } else if (d.a === 'buy' && n) {
      const s = stockOf(n, w).find(x => x.it.k === d.k); if (!s) return; const pr = buyPrice(n, s.it); if (s.left <= 0 || C.coins < pr || totalW() + s.it.w > C.CAP) { A.play('error'); return; }
      C.coins -= pr; C.bought[n.id + s.it.k] = (C.bought[n.id + s.it.k] || 0) + 1; add(s.it, 1); A.play('ok'); UI.toast('Compras ' + s.it.name + ' por ' + pr + ' ¢. Trato cerrado con ' + n.name + '. Véndelo en otro planeta.', 3600); C.done[n.id] = 1;
    } else if (d.a === 'gift' && n) {
      if (C.coins < GIFT_PRICE) { A.play('error'); return; } C.coins -= GIFT_PRICE; if (G.social) G.social.gifts++; A.play('ok'); UI.toast('Compras un regalo (+1) por ' + GIFT_PRICE + ' ¢. Trato cerrado con ' + n.name + '.', 3200); C.done[n.id] = 1;
    }
    if (n && C.done[n.id] && panel && panel.n === n) setTimeout(() => { if (panel && panel.n === n) C.closePanel(); }, 1800);
    render();
  }

  // ---------- guardado ----------
  C.exportState = function () { return { coins: C.coins, done: C.done, items: Object.values(C.items).map(i => ({ k: i.k, name: i.name, cat: i.cat, planet: i.planet, base: i.base, diff: i.diff, prot: !!i.prot, w: i.w, col: i.col, n: i.n })) }; };
  C.importState = function (d) {
    if (C.st === 'out') C.stowAway(); if (C.group) { C.st = 'stowed'; C.shipGroup.visible = true; } C.st = 'stowed'; C.held = false; C.market = {}; C.bought = {}; C.items = {}; C.done = Object.assign({}, d && d.done);
    C.coins = d && d.coins != null ? d.coins : 40; ((d && d.items) || []).forEach(i => { C.items[i.k] = Object.assign({}, i); }); refreshCargo();
  };

  // ---------- teclas: soltar (G no, usamos Q) ----------
  window.addEventListener('keydown', e => {
    if (e.repeat || G.state !== 'play' || UI.dialogOpen || G.busy) return;
    if (e.code === 'KeyQ' && C.st === 'out' && C.held && G.player.where === 'outside') { C.held = false; A.play('click'); UI.toast('Sueltas el carrito. E junto a él para agarrarlo otra vez.', 2200); }
  });
  return C;
})();
