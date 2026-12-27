/* ============================================================
   NINPHADORAH — clan_npc.js
   CLAN SERTITNIEV, enemigo declarado del Consejo Intergaláctico.
   Aquí: identidad (paleta, nombres), especies/atuendos de sus gentes
   (guerreros, capitanes, herreros, civiles, el Jefe) y sus frases.
   Los modelos 3D de los roles clanguerrero / clancapitan / clanjefe /
   clanherrero están en life.js (buildHumanoid).
   Las mecánicas (leyes, enemistad, comercio…) se añaden aparte.
   ============================================================ */
'use strict';

G.clan = G.clan || {};
(function () {
  const K = G.clan;
  K.NAME = 'Clan Sertitniev';
  K.PAL = { iron: '#3a3634', iron2: '#241a18', rust: '#a8461e', rust2: '#d4682a', blood: '#8a1810', bone: '#e8dcc0', fur: '#5a5048', leather: '#3a2a20', wood: '#5a3a22', ash: '#6a625c', fire: '#ff8a2a', ember: '#ff4a1a', toxic: '#6aff8a' };

  // ---- nombres: sonoridad eslava y áspera ----
  const A = ['Bo', 'Dra', 'Ko', 'Ras', 'Mir', 'Vlad', 'Svet', 'Yar', 'Gor', 'Tor', 'Zlat', 'Ost', 'Vyach', 'Dmi', 'Kas', 'Rado', 'Ily', 'Pyo', 'Mst', 'Bog'];
  const B = ['mir', 'slav', 'ov', 'ek', 'ik', 'ar', 'ush', 'imir', 'ran', 'omir', 'in', 'ko', 'gor', 'yan'];
  const FEM = ['Ana', 'Vera', 'Mila', 'Zora', 'Dara', 'Nadia', 'Olga', 'Yelena', 'Katya', 'Lada'];
  K.makeName = function (rng) { rng = rng || Math.random; return rng() < 0.2 ? pick(rng, FEM) + 'ya' : pick(rng, A) + pick(rng, B); };
  K.nickname = function (rng) { return pick(rng, ['el Oso', 'la Loba', 'Rompehuesos', 'el Cuervo', 'Ojo de Hierro', 'la Cicatriz', 'el Mudo', 'Mano Ceniza', 'Colmillo', 'la Tormenta', 'el Cojo', 'Barba Roja']); };

  // ---- pieles y rasgos: gente curtida, con tatuajes rojos, barbas y pieles ----
  K.SKINS = [['#d8b8a0', '#a07860'], ['#c8a088', '#8a6048'], ['#e0c8b0', '#b89878'], ['#b08868', '#7a5238'], ['#a89890', '#6a5a52'], ['#d0b898', '#98785a'], ['#8a6a58', '#5a3e30']];
  K.EYES = ['#ffb347', '#9ad0ff', '#e8e8e8', '#ff8a5a', '#b6ff7a'];
  const EXS = [['beard', 'tattoo'], ['heavy', 'beard'], ['tattoo', 'bigEars'], ['beard', 'bandana'], ['heavy', 'tattoo'], ['bandana', 'tattoo'], ['beard']];
  const CLOTH = ['#3a2a20', '#4a2a22', '#2a2a30', '#5a3a28', '#3a3a34', '#6a2a1a', '#2e2420'];
  const hs = (rng, a) => a[(rng() * a.length) | 0];

  // guerrero raso: robusto, casco con cuernos (modelo en life.js)
  K.warriorSpec = function (rng, o) { o = o || {}; const sk = hs(rng, K.SKINS); return { name: 'clanguerrero', h: 1.88 + rng() * 0.4, w: 1.08 + rng() * 0.25, skin: sk[0], skin2: sk[1], eye: hs(rng, K.EYES), ex: ['heavy', rng() < 0.6 ? 'beard' : 'tattoo'].slice(), cloth: o.cloth || '#3a2a20', arms: 2, pitch: 0.82 }; };
  K.captainSpec = function (rng, o) { o = o || {}; const sk = hs(rng, K.SKINS); return { name: 'clancapitan', h: 2.05 + rng() * 0.3, w: 1.18 + rng() * 0.2, skin: sk[0], skin2: sk[1], eye: hs(rng, K.EYES), ex: ['heavy', 'tattoo', 'beard'], cloth: o.cloth || '#4a1a16', arms: 2, pitch: 0.75 }; };
  // el Jefe: un coloso con barba cana, tatuajes y piel de oso
  K.chiefSpec = function () { return { name: 'Jefe', h: 2.6, w: 1.5, skin: '#c8ae98', skin2: '#8a6a54', eye: '#ffb347', ex: ['heavy', 'beard', 'tattoo'], cloth: '#2a1814', arms: 2, pitch: 0.55 }; };
  K.smithSpec = function (rng) { const sk = hs(rng, K.SKINS); return { name: 'clanherrero', h: 1.8 + rng() * 0.3, w: 1.15 + rng() * 0.2, skin: sk[0], skin2: sk[1], eye: hs(rng, K.EYES), ex: ['heavy', 'beard'], cloth: '#4a3a30', arms: 2, pitch: 0.8 }; };
  // civiles del clan: mercaderes, cocineros, mecánicos, médicos… (ropa de lana y cuero, rasgos variados)
  K.civilSpec = function (rng, o) {
    o = o || {}; const sk = hs(rng, K.SKINS), ex = hs(rng, EXS).slice();
    const spec = { name: 'clancivil', h: (o.h || 1.55) + rng() * (o.hv != null ? o.hv : 0.55), w: 0.9 + rng() * 0.45, skin: sk[0], skin2: sk[1], eye: hs(rng, K.EYES), ex, cloth: o.cloth || hs(rng, CLOTH), arms: 2, pitch: 0.95 + rng() * 0.2 };
    if (o.ex) o.ex.forEach(e => ex.push(e)); return spec;
  };
  // gente de otras razas que vive entre el Clan (fugitivos del Consejo): aspecto alien pero ropa del Clan
  K.exileSpec = function (rng, o) { o = o || {}; const s = G.cnpc.alienSpec(rng, Object.assign({ cloth: hs(rng, CLOTH) }, o)); return s; };
  // soldado del Consejo cautivo (en las jaulas)
  K.captiveSpec = function (rng) { return G.cnpc.soldierSpec(rng, { cloth: '#3a4066' }); };

  // ---- frases por rol (sin mecánicas; solo ambiente) ----
  K.LINES = {
    clanguerrero: ['El Consejo nos llama bárbaros. Nosotros lo llamamos vecino lento.', '¡Por el Clan! ¡Por Sertitniev y por la sal de la tierra!', 'Mi hacha tiene nombre. Tú no quieres saberlo.', 'Si eres amigo del Clan, siéntate junto al fuego. Si no, ya sabes dónde está la salida.', 'Hoy no toca pelea. Mañana, quién sabe.'],
    clancapitan: ['Cada nave del Consejo que cae es un invierno menos de hambre para los nuestros.', 'Disciplina, hermano. Somos salvajes, no tontos.', 'Hay dos formas de entrar en esta nave: invitado… o por la fuerza. Solo una sale bien.'],
    clanherrero: ['Esto lo forjé con el casco de un acorazado del Consejo. Resiste cualquier cosa.', 'No toques el hierro: está caliente. Eso se aprende rápido.', 'Cada hacha del Clan pasa por mi yunque. Por eso no se rompen.'],
    clancivil: ['Aquí nadie te pregunta de dónde vienes. Solo si sabes cocinar.', 'El estofado de hoy es de lo que cazamos. No preguntes qué.', 'Llevamos tres generaciones huyendo del Consejo. Ya no es huir: es vivir así.', 'El Jefe es duro, pero nunca ha dejado a nadie atrás.', 'Dicen que el Consejo tiene un jardín bajo cristal. Nosotros tenemos viento y fuego. Prefiero lo nuestro.'],
    clanjefe: ['Soy Radomir Sertitniev. Mi abuelo fundó el Clan con tres naves robadas y una promesa.', 'El Consejo cree que la justicia se sienta en un trono de oro. La nuestra se sienta alrededor del fuego.', 'Habla claro, viajero. Aquí la lengua no se paga con monedas.'],
    clanpreso: ['Soy soldado del Consejo… no digas nada. No me dejan hablar.', 'Llevo aquí tres semanas. Me dan de comer… y se burlan de mi lanza.'],
    exilio: ['Huí del Tribunal hace años. Aquí nadie me busca.', 'El Clan me dio una cama. Yo les doy mis manos.']
  };
  K.TITLES = { clanguerrero: 'Guerrero', clancapitan: 'Capitán', clanherrero: 'Herrero', clancivil: '', clanjefe: 'Jefe', clanpreso: 'Cautivo', exilio: '' };
})();
