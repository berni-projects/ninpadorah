/* ============================================================
   NINPHADORAH — dialogue.js
   Conversaciones: habitantes (personalidad + conocimiento
   limitado a su mundo), R0-BOT (sabe todo menos lo cósmico) y las
   cuatro entidades cósmicas (conocimiento pleno, dan permisos).
   Motor local + conexión opcional a Claude (clave API en Opciones).
   ============================================================ */
'use strict';

const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:]/g, ' ').replace(/\s+/g, ' ').trim();
const lc1 = s => s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
const has = (t, ...words) => words.some(w => (w instanceof RegExp ? w.test(t) : t.includes(w)));
G.entState = {}; ENTITIES.forEach(e => G.entState[e.id] = { asked: false, wait: false });

const D = G.dialogue = { cur: null, typing: null, busy: false };

// ---------- helpers de conocimiento ----------
function facts(def) {
  return { name: def.name, tipo: def.tipo || '', fauna: def.fauna || ('Criaturas propias de ' + def.name), flora: def.flora || 'Plantas extrañas.', arq: def.arq || 'Construcciones curiosas.', hab: def.hab || def.desc || '', esp: def.esp || def.desc || '' };
}
function habToFirst(hab, species) { const m = /^Los ([^,]+), (.*)$/.exec(hab); return m ? `Somos los ${m[1]}: ${lc1(m[2])}` : hab; }
function planetFromText(t) { for (const p of PLANETS) { const n = norm(p.name); if (t.includes(n) || t.includes(norm(p.id)) || t.includes(n.split(' ')[0])) return p; } return null; }
function planetSheet(p) { return `${p.name} (${p.tipo}). Fauna: ${lc1(p.fauna)} Habitantes: ${lc1(p.hab)} Arquitectura: ${lc1(p.arq)} Flora: ${lc1(p.flora)} Lo especial: ${lc1(p.esp)}`; }

// ---------- estilo por personalidad ----------
const STY = {
  'feliz': { pre: ['¡Hola, hola! ', '¡Qué alegría! ', '¡Oh, qué bien! ', ''], suf: [' ¡Es un día maravilloso!', ' ¡Me encanta hablar contigo!', ' ¡Jeje!', ''] },
  'enojón': { pre: ['¡Bah! ', '¡Uf, otra pregunta! ', '¡Habla rápido! ', 'Grrr… '], suf: [' ¿Algo más?', ' ¡Y no me interrumpas!', ' ¡Hmpf!', ' Ya te lo dije, ¿no?'] },
  'triste': { pre: ['*suspira* ', '…ah. ', 'Bueno… ', '*mira al suelo* '], suf: [' …en fin.', ' …No importa.', ' Todo pasa, supongo.', ''] },
  'tímido': { pre: ['U-um… ', 'P-perdón… ', 'Eh… e-es que… ', '*mira a otro lado* '], suf: [' …p-perdón.', ' …si no es molestia.', ' …eso creo.', ''] },
  'curioso': { pre: ['¡Ooh! ', 'Interesante… ', '¡Qué buena pregunta! ', ''], suf: [' ¿Y tú de dónde vienes?', ' ¿Cómo es tu mundo?', ' ¿Qué buscas por aquí?', ' ¿Puedo preguntarte algo yo?'] },
  'sarcástico': { pre: ['Oh, qué original. ', 'Vaya, una pregunta nueva. ', 'Fascinante… ', 'Claro, claro. '], suf: [' ¿Qué más, genio?', ' Increíble, ¿verdad?', ' Anótalo, es importante.', ''] },
  'nervioso': { pre: ['¡Ah! ¡S-sí! ', '¡R-rápido, rápido! ', '¡Eh! ¡Hola! ', 'Eh, eh, eh… '], suf: [' ¿Alguien nos vigila?', ' ¡Perdón, estoy muy alterado!', ' ¿Ya terminamos?', ''] },
  'arrogante': { pre: ['Naturalmente. ', 'Escucha bien, forastero: ', 'Yo, que lo sé todo de esto, te diré: ', 'Qué suerte la tuya. '], suf: [' Soy un gran maestro de esto.', ' No tienes de qué agradecerme.', ' Ya ves que sé de lo que hablo.', ''] },
  'soñador': { pre: ['*mira al cielo* ', 'Mmm… como un sueño… ', '*sonríe en las nubes* ', ''], suf: [' …a veces creo que todo es un sueño.', ' …¿no es hermoso pensarlo?', ' …ay, me distraje.', ''] },
  'perezoso': { pre: ['*bosteza* ', 'Uf… qué pereza… ', 'Mmm… ¿tengo que contestar? ', '*se estira* '], suf: [' …y ya me cansé de hablar.', ' …¿puedo volver a descansar?', ' …zzz.', ''] },
  'paranoico': { pre: ['*mira alrededor* ', 'Shh… ¿quién te envía? ', 'No levantes la voz… ', '*susurra* '], suf: [' …y no se lo digas a nadie.', ' …nos están observando.', ' …¿lo oíste?', ''] },
  'filósofo': { pre: ['Hmm. ', 'Es una pregunta profunda. ', '¿Qué es saber, en el fondo? ', ''], suf: [' Pero ¿acaso sabemos algo?', ' Eso me hace pensar en el tiempo.', ' Todo es relativo.', ''] }
};
function stylize(text, pers, def) {
  const s = STY[pers] || STY.feliz; let t = pick(Math.random, s.pre) + text + pick(Math.random, s.suf);
  if (pers === 'enojón' && Math.random() < 0.6) t = t.replace(/\b(no|nunca|nada|todo|siempre)\b/g, w => w.toUpperCase());
  if (pers === 'tímido' && Math.random() < 0.7) t = t.replace(/\b([A-Za-zÁÉÍÓÚáéíóúñ])([a-záéíóúñ]{3,})/, (m, a, b) => a + '-' + a + b);
  if (def && def.id === 'g88') t = glitchText(t);
  return t;
}
D.stylize = stylize;
function glitchText(t) { let o = 'G-88 :: '; for (const c of t) o += Math.random() < 0.06 ? pick(Math.random, ['#', '▒', '0', '█', '?', '§']) : c; return o + ' ::'; }
const RHYMES = [' ¡Y el cielo es de sopa y la luna es de miel!', ' ¡Torre que se tuerce, sombrero que va, nadie sabe cuándo se volverá!', ' ¡Lalá, lilá, qué raro es ser, mañana quizás vuelva a ser ayer!', ' ¡Con rayas y bufandas pasamos el día, tirando de cuerdas de pura alegría!'];

// ---------- intenciones ----------
function intents(t) {
  const I = new Set();
  if (has(t, /\bhola\b/, 'buenas', 'saludos', 'que tal', /\bhey\b/, 'buen dia')) I.add('greet');
  if (has(t, 'adios', 'chao', 'hasta luego', 'nos vemos', 'me voy', 'despedir')) I.add('bye');
  if (has(t, 'gracias', 'te agradezco')) I.add('thanks');
  if (has(t, 'quien eres', 'como te llamas', 'tu nombre', 'quien sos', 'presentate', 'quien es usted')) I.add('who');
  if (has(t, 'este planeta', 'este lugar', 'donde estamos', 'donde estoy', 'como se llama este', 'que lugar', 'este mundo', 'este sitio', 'que planeta')) I.add('place');
  if (has(t, 'animal', 'fauna', 'criatura', 'bestia', 'bicho', 'monstruo', 'comen los', 'peligros')) I.add('fauna');
  if (has(t, 'planta', 'flora', 'arbol', 'flor', 'vegetacion', 'bosque', 'hongo', 'hierba')) I.add('flora');
  if (has(t, 'casa', 'edificio', 'arquitectura', 'ciudad', 'construc', 'vivienda', 'aldea', 'pueblo', 'torre', 'hogar')) I.add('arq');
  if (has(t, 'habitantes', 'tu gente', 'tu pueblo', 'tu especie', 'tu raza', 'quienes son', 'como son ustedes', 'son ustedes', 'ustedes', 'somos', 'su cultura')) I.add('people');
  if (has(t, 'especial', 'particular', 'misterio', 'raro', 'curioso de', 'unico', 'extrano', 'increible', 'famoso', 'leyenda')) I.add('special');
  if (has(t, 'que haces', 'a que te dedicas', 'trabajo', 'tu rutina', 'tu dia', 'ocupado', 'que estas haciendo', 'como pasas', 'tu oficio', 'profesion', 'haces aqui')) I.add('doing');
  if (has(t, 'como estas', 'como te sientes', 'como andas', 'estas bien', 'que tal estas', 'te encuentras')) I.add('feel');
  if (has(t, 'hora', 'que dia', 'cuanto falta', 'noche', 'amanecer', 'atardecer')) I.add('time');
  if (has(t, 'nave', 'astronave', 'cabina', 'piloto', 'despegar', 'aterrizar', 'volar', 'hiper', 'motor', 'viaje')) I.add('ship');
  if (has(t, 'espacio', 'estrella', 'galaxia', 'universo', 'cosmos', 'sol ', 'agujero negro')) I.add('space');
  if (has(t, 'otros planetas', 'otro planeta', 'otros mundos', 'mas alla', 'cielo ahi arriba', 'viajar', 'planetas')) I.add('others');
  if (has(t, 'dimension', 'infierno', 'cielo de', 'g-88', 'g88', 'tierra de las entidades', 'liminal', 'portal', 'puerta')) I.add('dims');
  if (has(t, 'entidad', 'ojo flotante', 'anillos', 'cosmic', 'supremo', 'dios', 'atheron', 'khaelith', 'zephyra', 'omnis')) I.add('entities');
  if (has(t, 'permiso', 'autoriz', 'cruzar', 'abrir las dimensiones', 'dejame pasar', 'puedo pasar', 'quiero ir a las dimensiones', 'me das permiso', 'concedeme')) I.add('permission');
  if (has(t, 'arma', 'pistola', 'disparar', 'matar', 'luchar', 'pelear', 'violencia')) I.add('weapon');
  if (has(t, 'chiste', 'broma', 'rie', 'gracioso')) I.add('joke');
  if (has(t, 'ayuda', 'como se juega', 'que hago', 'que debo hacer', 'consejo', 'objetivo', 'controles', 'como se usa', 'tutorial')) I.add('help');
  if (has(t, 'sentido de la vida', 'significado', 'por que existimos', 'quien creo', 'creador', 'origen', 'como empezo', 'big bang', 'muerte', 'tiempo es', 'infinito', 'amor', 'verdad')) I.add('deep');
  if (has(t, 'robot', 'r0', 'bot')) I.add('bot');
  if (has(t, 'comida', 'comer', 'beber', 'cena', 'receta')) I.add('food');
  if (has(t, 'miedo', 'peligro', 'amenaza', 'monstru', 'enemigo')) I.add('danger');
  return I;
}

// ---------- respuesta NPC ----------
function npcReply(n, text, t, I) {
  const w = n.isCrew ? n.w : G.world, def = n.isCrew ? n.homeDef : w.def, F = facts(def), sp = n.spec; const pers = n.pers; let out = '';
  const hr = UI.clockStr();
  if (!n.isCrew && G.player.wary > 0 && w.kind !== 'dimension') return { text: pick(Math.random, ['¡Aléjate! ¡Eres violento! No hablo con quien dispara a los inocentes.', 'No quiero tratos con agresores. Vete.']), end: true };
  const ign = (what) => pick(Math.random, [`Nunca he salido de ${def.name}; no sé nada sobre ${what}.`, `¿${what}? Eso queda fuera de mi mundo. No puedo ayudarte.`, `Mi conocimiento llega hasta donde llegan mis pies, y ${what} está más lejos.`, `No tengo ni idea de ${what}. Solo conozco ${def.name} y a mi gente.`]);
  const ot = planetFromText(t);
  if (n.isCrew && (I.has('ship') || I.has('space') || I.has('others') || I.has('doing'))) out = pick(Math.random, ['Ahora vivo a bordo de tu nave. El espacio es inmenso… y más hermoso de lo que me contaron.', 'Me gusta la nave. Hay comida, hay estrellas por las ventanas y buena compañía.', `Echo de menos ${def.name}, pero no cambiaría esto por nada.`]);
  else if (I.has('dims') || I.has('entities')) out = pick(Math.random, ['No sé de qué hablas. Jamás oí algo así.', `Eso… no existe en nada de lo que me enseñaron. Pregúntale a quien viaje, no a mí.`, `Dimensiones, entidades… palabras vacías para mí.`]);
  else if (I.has('permission')) out = 'No sé de permisos ni de puertas. Habla con quien sepa de esas cosas, no conmigo.';
  else if (ot && ot !== def && !I.has('place')) out = pick(Math.random, [`¿${ot.name}? Nunca he oído ese nombre. ${n.rng() < 0.4 ? 'Quizá es un cuento de viajeros.' : ''}`, `No conozco ${ot.name}. Mi mundo es ${def.name} y con eso tengo bastante.`, `${ot.name}… no me suena. Solo he visto lo que hay aquí.`]);
  else if (I.has('who')) out = `Me llamo ${n.name}. ${habToFirst(F.hab, sp)}`;
  else if (I.has('greet') && n.first) out = pick(Math.random, [`Hola, forastero. Soy ${n.name}.`, `Bienvenido a ${def.name}. Me llamo ${n.name}.`, `¿Un visitante? Soy ${n.name}.`]);
  else if (I.has('place')) out = `Esto es ${def.name}. ${def.tipo ? def.tipo + '.' : ''} ${pick(Math.random, def.lore || ['Es mi hogar.'])}`;
  else if (I.has('fauna')) out = pick(Math.random, [`Por aquí viven ${lc1(F.fauna)}`, `Los animales de ${def.name}: ${lc1(F.fauna)}`, `Si quieres ver bestias: ${lc1(F.fauna)}`]);
  else if (I.has('flora')) out = pick(Math.random, [`Las plantas: ${lc1(F.flora)}`, `Aquí crecen ${lc1(F.flora)}`, `La vegetación de ${def.name}… ${lc1(F.flora)}`]);
  else if (I.has('arq')) out = pick(Math.random, [`Nuestras construcciones son así: ${lc1(F.arq)}`, `Mi casa y las de mi gente: ${lc1(F.arq)}`, `¿Las casas? ${F.arq}`]);
  else if (I.has('people')) out = habToFirst(F.hab, sp);
  else if (I.has('special')) out = pick(Math.random, [`Lo más especial de ${def.name}: ${lc1(F.esp)}`, `Dicen que ${lc1(F.esp)}`, `Lo que hace único a este mundo: ${lc1(F.esp)}`]);
  else if (I.has('doing')) { const s = n.sched || { a: n.job }; out = pick(Math.random, [`Ahora mismo estoy ${s.a}. Son las ${hr}, más o menos.`, `Mi día es siempre igual: por la mañana me la paso ${n.job}, al mediodía almuerzo en la plaza, por la tarde otra vez ${n.job}, y de noche, a casa.`, `Me la paso ${n.job}. Es lo que hago cada día.`]); }
  else if (I.has('feel')) out = { 'feliz': 'Estoy de maravilla.', 'enojón': 'Estaría mejor si me dejaran en paz.', 'triste': 'Podría estar mejor… supongo.', 'tímido': 'B-bien, gracias por preguntar.', 'curioso': 'Muy bien, y más ahora que apareces tú.', 'sarcástico': 'Espléndido, como siempre. Fíjate cuánta emoción.', 'nervioso': 'Nervioso. Siempre estoy nervioso.', 'arrogante': 'Inmejorable, como corresponde a alguien de mi talla.', 'soñador': 'Flotando entre pensamientos.', 'perezoso': 'Cansado. Siempre cansado.', 'paranoico': 'Alerta. Siempre alerta.', 'filósofo': 'Existo; por ahora basta.' }[pers] || 'Bien.';
  else if (I.has('time')) out = `Según mi reloj, son las ${hr}. ${n.sched && n.sched.k === 'sleep' ? 'Debería estar durmiendo.' : 'Mi rutina marca: ' + (n.sched ? n.sched.a : 'trabajar') + '.'}`;
  else if (I.has('ship') || I.has('space') || I.has('others')) out = pick(Math.random, [ign('naves y viajes'), `Dicen que hay estrellas y otros mundos allá arriba, pero yo nunca los vi. ${def.lore ? '' : ''}`, `¿Espacio? Solo conozco el cielo de ${def.name}.`]);
  else if (I.has('weapon')) out = pick(Math.random, ['Por favor, guarda eso. No queremos problemas.', 'Las armas no son bienvenidas por aquí.']);
  else if (I.has('joke')) out = pick(Math.random, ['Mi única broma es que mi vecino se cree gracioso.', '¿Un chiste? Yo soy un chiste. Cada día igual.', `Había una vez un habitante de ${def.name} que perdió la cuenta de sus días. Ya no se acuerda del final.`]);
  else if (I.has('bot')) out = 'Ese pequeño robot que te sigue… nunca vi nada igual. Es adorable.';
  else if (I.has('food')) out = pick(Math.random, ['Comemos lo que da la tierra: es sencillo, pero nos basta.', `En ${def.name}, el almuerzo es en la plaza. Es sagrado.`]);
  else if (I.has('danger')) out = n.w.cfg.fauna && n.w.cfg.fauna.some(f => f.hostile) ? `Ten cuidado con las bestias hostiles. ${lc1(F.fauna)}` : 'Por aquí es tranquilo, mientras no hagas tonterías.';
  else if (I.has('help')) out = `Si quieres entender ${def.name}, camina, mira y pregunta. Yo solo conozco mi mundo.`;
  else if (I.has('deep')) out = pick(Math.random, ['Esas preguntas se las hago a las estrellas, y no contestan.', 'No soy sabio. Solo vivo, trabajo y descanso.', `Mi gente dice: ${pick(Math.random, def.lore || ['la vida es lo que haces cada día'])}`]);
  else if (I.has('thanks')) out = pick(Math.random, ['De nada.', 'No hay de qué.', 'Para eso estamos.']);
  else if (I.has('greet')) out = pick(Math.random, [`Hola. Soy ${n.name}.`, 'Hola, viajero.', `Saludos desde ${def.name}.`]);
  else out = pick(Math.random, ['No estoy seguro de entender. Pregúntame algo de mi mundo.', `Mmm… no sé responder eso. Mi saber se limita a ${def.name}.`, 'Esa pregunta me supera. Prueba con mi planeta, mi gente o mi trabajo.']);
  if (I.has('bye')) return { text: stylize(pick(Math.random, ['Adiós, viajero.', 'Que te vaya bien.', 'Hasta pronto.']), pers, def), end: true };
  let final = stylize(out, pers, def);
  if (def.id === 'entidades') final += pick(Math.random, RHYMES);
  return { text: final };
}

// ---------- R0-BOT ----------
function botReply(t, I) {
  const w = G.world, pl = planetFromText(t); let em = 'happy', out = '';
  if (I.has('dims') || I.has('entities') || /liminal|ojo|anillo/.test(t) || (has(t, 'borde', 'limite del espacio'))) { em = 'think'; out = pick(Math.random, ['Mmm… consultando mis bases de datos… Sin resultados. Esa entrada simplemente no existe en mi memoria.', 'No tengo información sobre eso. Mis archivos terminan en el límite del mapa. Más allá… está en blanco.', 'Error 404: concepto desconocido. Lo siento, de verdad no sé nada de eso.']); }
  else if (pl) { out = planetSheet(pl); }
  else if (I.has('who') || I.has('bot')) { out = 'Soy R0-BOT, tu compañero de a bordo. Conozco los 23 planetas, la nave, la tecnología y todo lo que me pidas… menos lo que no está en mis archivos. Te sigo a todas partes.'; }
  else if (I.has('others') || has(t, 'que planetas', 'cuantos planetas', 'lista')) { out = 'Hay 23 mundos catalogados: ' + PLANETS.map(p => p.name).join(', ') + '. Pídeme la ficha de cualquiera.'; }
  else if (I.has('ship') || I.has('help')) { out = 'Controles: WASD caminar, E interactuar, T hablar, P arma. Siéntate en la cabina con E. Y avanzar, G/H lados, ratón dirigir, S frenar, SHIFT impulso, M mapa con HIPER VIAJE, F aterrizar (solo dentro de un planeta, sobre suelo firme). Para salir necesitas el traje de la Habitación y cruzar la Esclusa.'; }
  else if (I.has('space')) { out = 'El espacio es inmenso: 23 mundos separados por decenas de miles de kilómetros. Hay un sol lejano, una nebulosa a estribor y, cerca de Omega-Vortex, un agujero negro. No te acerques: su horizonte de sucesos es letal.'; }
  else if (I.has('place') && w) { out = w.kind === 'planet' ? planetSheet(w.def) : 'Estamos en ' + w.def.name + '. Mis sensores no concuerdan con nada conocido.'; if (w.kind !== 'planet') em = 'sad'; }
  else if (I.has('place')) { const n = S.nearestPlanet(G.fly.pos); out = `Estamos en el espacio profundo. El planeta más cercano es ${n.p.name}, a ${UI.fmtDist(n.d)}.`; }
  else if (I.has('time')) { out = w ? `La hora local es ${UI.clockStr()} en ${w.def.name}.` : 'En el espacio no hay día ni noche. Mi reloj interno dice que llevamos ' + Math.floor(performance.now() / 60000) + ' minutos de viaje.'; }
  else if (I.has('feel')) { out = 'Mis sistemas están al 100 %. Y mi cuerpecito, feliz de acompañarte.'; }
  else if (I.has('joke')) { out = pick(Math.random, ['¿Qué le dijo un planeta a otro? «Ten cuidado, ¡me estás orbitando demasiado cerca!»', '¿Por qué los robots nunca se pierden? Porque siempre siguen su programación… y a ti.', 'Un astronauta entra a un bar. Es un bar muy malo: no hay atmósfera.']); }
  else if (I.has('weapon')) { out = 'El arma de plasma se saca con P fuera de la nave. Clic izquierdo dispara, clic derecho apunta. Se sobrecalienta si abusas. No dispares a los habitantes pacíficos: lo recuerdan.'; }
  else if (I.has('thanks')) { out = '¡Para eso estoy!'; }
  else if (I.has('greet')) { out = pick(Math.random, ['¡Hola, viajero!', '¡Hola! ¿En qué puedo ayudarte?', 'Saludos. R0-BOT a tu servicio.']); }
  else if (I.has('food')) { out = 'La nevera está en la sala de estar. Te recomiendo el yogur de Aurelia. Nunca el pastel verde.'; }
  else if (I.has('deep')) { out = 'Esas preguntas me exceden. Soy un robot de compañía: sé de planetas y de la nave, no del sentido de todo.'; em = 'think'; }
  else if (I.has('fauna') || I.has('flora') || I.has('arq') || I.has('people') || I.has('special')) {
    if (w && w.kind === 'planet') { const F = facts(w.def); out = I.has('fauna') ? 'Fauna: ' + F.fauna : I.has('flora') ? 'Flora: ' + F.flora : I.has('arq') ? 'Arquitectura: ' + F.arq : I.has('people') ? F.hab : F.esp; } else out = 'Dime de qué planeta quieres saber (por ejemplo: «háblame de Aurelia»).';
  }
  else if (I.has('bye')) { return { text: 'Aquí estaré, a tu lado.', end: true, em: 'happy' }; }
  else { out = 'No estoy seguro de haber entendido. Pregúntame por un planeta, por la nave, o por cómo jugar.'; em = 'think'; }
  return { text: out, em };
}

// ---------- ENTIDADES ----------
function entityReply(E, text, t, I) {
  const st = G.entState[E.id], perm = G.perm[E.id]; let out = '', grant = false;
  const tone = { solemne: ['Escucha, pequeño.', 'Así es.'], melancólico: ['Lo recuerdo todo, y por eso duele.', 'Así fue y así será.'], juguetón: ['Jijiji…', 'Qué divertido eres.'], severo: ['Sé preciso.', 'Eso es todo.'] }[E.tone];
  const p = planetFromText(t);
  if (st.wait) {
    const words = t.split(' ').filter(Boolean);
    if (words.length >= 3 || (words.length >= 2 && t.length > 8)) { st.wait = false; grant = true; out = pick(Math.random, ['He escuchado tu verdad. Tienes mi permiso.', 'Tu respuesta me basta. Cruza cuando los otros lo permitan.', 'Sí. Veo sinceridad en ti. Mi puerta se abre.']); }
    else out = 'Eso no es una respuesta. Habla con sinceridad.';
  } else if (I.has('permission')) {
    if (perm) out = 'Ya te di mi permiso. Reúne el de mis hermanos.';
    else { st.asked = true; st.wait = true; out = E.question; }
  } else if (I.has('who') || I.has('entities')) out = `Soy ${E.name}, ${E.title}. Somos cuatro: Atheron, Khaelith, Zephyra y Omnis. Custodiamos las cuatro dimensiones: El Cielo, El Infierno, la Tierra de las Entidades y G-88. ${tone[0]}`;
  else if (I.has('dims')) out = 'El Cielo: todo celeste, repleto de ojos con alas. El Infierno: rojo, con lava, volcanes y fantasmas. La Tierra de las Entidades: un mundo de fantasía, torcido y rimado. G-88: una dimensión corrupta, llena de basura y robots. Para cruzarlas, necesitas el permiso de los cuatro.';
  else if (p) out = planetSheet(p) + ' Lo he visto nacer.';
  else if (I.has('others') || has(t, 'planetas')) out = 'Veintitrés mundos conoces: ' + PLANETS.map(q => q.name).join(', ') + '. Yo los conozco todos, y a quienes los habitan.';
  else if (I.has('ship') || I.has('help')) out = 'Tu nave se llama NINPHADORAH. Tu compañero, R0-BOT, ignora lo que tú y yo sabemos: que más allá del borde hay un lugar sin color, y que tras cuatro puertas hay cuatro mundos más. Obtén nuestros cuatro permisos.';
  else if (I.has('bot')) out = 'R0-BOT… un compañero fiel y limitado. No sabe de nosotros. Es mejor así.';
  else if (I.has('space') || I.has('deep')) out = pick(Math.random, ['Antes del tiempo hubo un ojo que miraba la nada. La nada, al ser mirada, se volvió algo. Eso fue el universo.', 'Las estrellas son recuerdos que la oscuridad no quiso perder. Los planetas, sus sueños.', 'El tiempo es la forma que toma el olvido. El amor, la forma que toma la memoria. Ambos son verdad.', 'La muerte no es un final; es un cambio de dimensión. Por eso guardamos las puertas.', 'El sentido de la vida es mirar y ser mirado. Por eso tengo un ojo.']);
  else if (I.has('feel')) out = `Soy eterno; no me siento, ${tone[1]}`;
  else if (I.has('joke')) out = pick(Math.random, ['Un ojo entra a una habitación. Nadie lo ve. ¿Ríes? Yo tampoco.', 'Un agujero negro me dijo: «te veo muy vacío». Le respondí: «y tú, muy pesado».']);
  else if (I.has('greet')) out = `Bienvenido, viajero. ${E.question.startsWith('Antes') ? '' : ''}Soy ${E.name}. Sé que viniste a pedir permiso.`;
  else if (I.has('thanks')) out = 'No me agradezcas. Cumple tu palabra.';
  else if (I.has('bye')) return { text: 'Vete en paz. Aquí seguiré, mirando.', end: true };
  else if (I.has('place')) out = 'Esto es el Liminal Space: el borde entre lo conocido y lo que viene. Un lugar completamente blanco, donde solo estamos nosotros.';
  else if (I.has('weapon')) out = 'Tu arma es un juguete aquí. No hay nada que dañar.';
  else out = pick(Math.random, [`Tu pregunta es válida, aunque su respuesta es más grande que las palabras. ${tone[0]}`, 'Todo lo que existe cabe en mi ojo. Pregunta con más precisión y te responderé.', 'Pregúntame por los planetas, las dimensiones, los orígenes o por ti mismo. Lo sé todo.']);
  return { text: out, grant };
}
// ---------- Ojo con alas / otros ----------
function eyeReply(c, t, I) {
  if (I.has('who')) return { text: 'Soy un Ojo con Alas. Veo todo lo que pasa en El Cielo. Y a ti también.' };
  if (I.has('place')) return { text: 'Estás en El Cielo: celeste, luminoso, vigilado por mil ojos.' };
  if (I.has('bye')) return { text: 'Te seguiré mirando.', end: true };
  return { text: pick(Math.random, ['Veo. Veo. Veo.', 'Cada ojo del Cielo ve lo mismo, pero ninguno lo cuenta igual.', 'Te vemos con cariño. Casi siempre.', '¿Qué miras tú?', 'Parpadeo, luego existo.']) };
}

// =====================================================================
// FLUJO
// =====================================================================
D.init = function () {
  $('dForm').addEventListener('submit', e => { e.preventDefault(); const v = $('dIn').value.trim(); if (!v || D.busy) return; $('dIn').value = ''; D.submit(v); });
};
D.botTarget = function () { return { kind: 'bot', name: 'R0-BOT', ref: Bot }; };
D.findTarget = function () {
  const P = G.player, w = G.world; let best = null, bs = 1e9;
  const eye = P.where === 'inside' ? new THREE.Vector3(P.local.x, 1.5, P.local.z) : new THREE.Vector3(P.worldPos.x, P.worldPos.y + 1.6, P.worldPos.z);
  const dir = new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
  const cand = [];
  if (P.where === 'inside' && G.social) G.social.crewTalkables().forEach(t => cand.push(Object.assign(t, { maxD: 4.2 })));
  const bp = Bot.obj.position; if (!(G.cosmic && G.cosmic.on) && Bot.frame === (P.where === 'inside' ? 'ship' : 'world')) cand.push({ kind: 'bot', name: 'R0-BOT', ref: Bot, pos: new THREE.Vector3(bp.x, bp.y, bp.z), maxD: 3.6, anyDir: true });
  if (w && P.where === 'outside') { if (w.life) w.life.talkables().forEach(t => cand.push(Object.assign(t, { maxD: t.kind === 'eye' ? 14 : 5.0 }))); (w.entities || []).forEach(e => cand.push({ kind: 'entity', name: e.def.name, ref: e, pos: e.group.position.clone(), maxD: 16 })); }
  if (w && P.where === 'outside' && w.cfg && w.cfg.talkables) w.cfg.talkables.forEach(t => cand.push(t));
  D.nearN = cand.filter(c => c.kind !== 'bot' && Math.hypot(c.pos.x - eye.x, c.pos.z - eye.z) < 14).length;
  for (const c of cand) { const to = c.pos.clone().sub(eye), d = to.length(); if (d > c.maxD) continue; const dot = to.normalize().dot(dir); if (dot < 0.35 && !c.anyDir) continue; const sc = d - dot * 2; if (sc < bs) { bs = sc; best = c; } }
  return best;
};
// ---------- Panel de selección (T con varios cerca) ----------
D.gather = function () {
  const P = G.player, w = G.world, out = [];
  if (P.where !== 'outside' || !w) return out;
  const pp = P.worldPos;
  if (w.life) w.life.talkables().forEach(t => { const d = Math.hypot(t.pos.x - pp.x, t.pos.z - pp.z); if (d <= (t.kind === 'eye' ? 30 : 14)) out.push(Object.assign(t, { dist: d })); });
  (w.entities || []).forEach(e => { const p = e.group.position, d = Math.hypot(p.x - pp.x, p.z - pp.z); if (d <= 70) out.push({ kind: 'entity', name: e.def.name, ref: e, pos: p.clone(), dist: d }); });
  const bp = Bot.obj.position; if (!(G.cosmic && G.cosmic.on) && Bot.frame === 'world') { const d = Math.hypot(bp.x - pp.x, bp.z - pp.z); if (d < 8 && out.length) out.push({ kind: 'bot', name: 'R0-BOT', ref: Bot, pos: new THREE.Vector3(bp.x, bp.y, bp.z), dist: d }); }
  out.sort((a, b) => a.dist - b.dist); return out;
};
D.shouldPick = function (list) { const ents = list.filter(t => t.kind === 'entity').length; return list.length >= 3 || ents >= 2; };
D.pickerOpen = false;
D.openPicker = function (list) {
  if (D.pickerOpen || D.cur) return; D.pickerOpen = true; D.pList = list.slice(0, 9); UI.dialogOpen = true; G.dialogOpenLook = true; Input.keys = {}; document.exitPointerLock && document.exitPointerLock();
  const box = $('picker'), L = $('pList'); L.innerHTML = '';
  const sub = t => t.kind === 'npc' ? `${t.ref.role !== 'adulto' ? t.ref.role + ' · ' : ''}${t.ref.pers} · ${t.ref.act || t.ref.job}` : t.kind === 'entity' ? t.ref.def.title : t.kind === 'eye' ? 'criatura que vigila' : t.kind === 'bot' ? 'tu compañero' : '';
  const icon = t => t.kind === 'entity' ? '◉' : t.kind === 'eye' ? '👁' : t.kind === 'bot' ? '▣' : '☺';
  D.pList.forEach((t, i) => {
    const r = el('div', 'pRow'); r.innerHTML = `<b class="pKey">${i + 1}</b><span class="pIc">${icon(t)}</span><span class="pNm">${t.name}<small>${sub(t)}</small></span><span class="pDist">${t.dist.toFixed(0)} m</span>`;
    r.onclick = () => D.pick(i); L.appendChild(r);
  });
  const npcs = D.pList.filter(t => t.kind === 'npc');
  if (npcs.length >= 2) { const r = el('div', 'pRow pAll'); r.innerHTML = '<b class="pKey">0</b><span class="pIc">✦</span><span class="pNm">Saludar a todos<small>los habitantes cercanos responden</small></span>'; r.onclick = () => D.greetAll(); L.appendChild(r); }
  $('pCount').textContent = `${list.length} cerca`; box.classList.remove('hidden');
  D._pk = e => {
    if (!D.pickerOpen) return; const c = e.code;
    if (c === 'Escape' || c === 'KeyT') { D.closePicker(); }
    else if (/^(Digit|Numpad)[1-9]$/.test(c)) { const i = +c.slice(-1) - 1; if (i < D.pList.length) D.pick(i); }
    else if (c === 'Digit0' || c === 'Numpad0') D.greetAll();
    else if (c === 'Enter') D.pick(0);
    else return; e.preventDefault(); e.stopImmediatePropagation();
  };
  window.addEventListener('keydown', D._pk, true);
};
D.closePicker = function (noLock) {
  if (!D.pickerOpen) return; D.pickerOpen = false; window.removeEventListener('keydown', D._pk, true); $('picker').classList.add('hidden'); UI.dialogOpen = false; G.dialogOpenLook = false;
  if (!noLock) setTimeout(() => G.requestLock(), 30);
};
D.pick = function (i) { const t = D.pList[i]; D.closePicker(true); if (t) D.open(t); };
D.greetAll = function () {
  const npcs = D.pList.filter(t => t.kind === 'npc').slice(0, 4); D.closePicker();
  const n = norm('hola'), I = intents(n);
  npcs.forEach((t, i) => setTimeout(() => { try { UI.subtitle(`${t.name}: ${npcReply(t.ref, 'hola', n, I).text}`, 3200); A.talkBlip(t.ref.spec.pitch || 1); } catch (e) { } }, i * 3400));
};
D.open = function (tgt) {
  if (!tgt || D.cur) return; D.cur = tgt; tgt.hist = tgt.hist || []; UI.dialogOpen = true; G.dialogOpenLook = true; document.exitPointerLock && document.exitPointerLock();
  const box = $('dialog'); box.classList.remove('hidden'); box.classList.toggle('entity', tgt.kind === 'entity'); $('dText').textContent = ''; Input.keys = {};
  if (tgt.kind === 'npc') { tgt.ref.talking = true; tgt.ref.first = true; $('dName').innerHTML = `${tgt.name}<span>${tgt.ref.pers} · ${tgt.ref.spec.name}${tgt.ref.role && tgt.ref.role !== 'adulto' ? ' · ' + tgt.ref.role : ''}</span>`; }
  else if (tgt.kind === 'bot') { $('dName').innerHTML = 'R0-BOT<span>compañero de a bordo</span>'; Bot.setEmotion('happy', 3); }
  else if (tgt.kind === 'entity') { $('dName').innerHTML = `${tgt.ref.def.name}<span>${tgt.ref.def.title}</span>`; }
  else if (tgt.kind === 'eye') { tgt.ref.talking = true; $('dName').innerHTML = `Ojo con Alas<span>${tgt.ref.pers}</span>`; }
  D.chips(); setTimeout(() => $('dIn').focus(), 50);
  const greet = tgt.kind === 'bot' ? '¡Hola! Dime qué quieres saber. Puedo contarte sobre los 23 planetas, la nave, o cómo jugar.' : tgt.kind === 'entity' ? `Soy ${tgt.ref.def.name}, ${tgt.ref.def.title}. Te esperaba. ${tgt.ref.def.id === 'omnis' ? 'Pregunta lo que quieras: lo sé todo.' : 'Habla.'}` : null;
  if (greet) D.say(greet, tgt); else D.reply('hola');
};
D.chips = function () {
  const t = D.cur; if (!t) return; const box = $('dChips'); box.innerHTML = ''; let list = [];
  if (t.kind === 'npc') list = ['¿Quién eres?', '¿Qué lugar es este?', '¿Qué haces aquí?', '¿Cómo son las casas?', '¿Qué animales hay?', '¿Y las plantas?', '¿Qué tiene de especial este mundo?', '¿Cómo te sientes?', '¿Conoces otros planetas?', 'Adiós'];
  else if (t.kind === 'bot') list = ['¿Qué planetas hay?', '¿Cómo pilotar la nave?', pick(Math.random, PLANETS).name.replace(/^/, 'Háblame de '), '¿Dónde estamos?', '¿Qué hay en las otras dimensiones?', '¿Conoces a las entidades cósmicas?', 'Cuéntame un chiste', 'Adiós'];
  else if (t.kind === 'entity') list = [G.cosmic && G.cosmic.on ? '¿Quién soy ahora?' : 'Pido tu permiso para ser una entidad', 'Pido tu permiso para cruzar las dimensiones', '¿Quién eres?', '¿Qué hay en las dimensiones?', '¿Cómo nació el universo?', 'Háblame de Aethelgard', '¿Qué es este lugar?', 'Adiós'];
  else list = ['¿Quién eres?', '¿Dónde estoy?', 'Adiós'];
  list.forEach(s => { const c = el('span', 'chip', s); c.onclick = () => { if (!D.busy) D.submit(s); }; box.appendChild(c); });
  if (t.kind === 'npc' && G.cosmic && G.cosmic.faithOf(t.ref)) { const c = el('span', 'chip', '¿Qué es la religión de Ephtor?'); c.onclick = () => { if (!D.busy) D.submit('¿Qué es la religión de Ephtor?'); }; box.appendChild(c); }
  if (t.kind === 'npc' && G.social) G.social.actions(t.ref).forEach(a => { const c = el('span', 'chip act', a.label); c.onclick = () => { if (!D.busy) D.doAct(a); }; box.appendChild(c); });
};
D.doAct = async function (a) {
  const t = D.cur; if (!t || t.kind !== 'npc') return; $('dText').innerHTML = `<span style="color:#ffcf7a">▸ ${a.label.replace(/</g, '&lt;')}</span>`; D.busy = true;
  t.hist.push({ role: 'user', content: '(acción) ' + a.label }); await new Promise(r => setTimeout(r, 200 + Math.random() * 250));
  if (D.cur !== t) { D.busy = false; return; }
  const r = G.social.act(t.ref, a.id); t.ref.first = false; D.say(r.text, t, r.end); D.chips();
};
D.close = function () {
  if (!D.cur) return; const t = D.cur; if (t.kind === 'npc' || t.kind === 'eye') t.ref.talking = false; D.cur = null; UI.dialogOpen = false; G.dialogOpenLook = false; $('dialog').classList.add('hidden'); clearInterval(D.typing); A.stopSpeak(); document.activeElement && document.activeElement.blur(); setTimeout(() => G.requestLock(), 30);
};
D.submit = async function (text) {
  const t = D.cur; if (!t) return; $('dText').innerHTML = `<span style="color:#7fb4d8">▸ ${text.replace(/</g, '&lt;')}</span>`; D.busy = true;
  t.hist.push({ role: 'user', content: text });
  await new Promise(r => setTimeout(r, 120 + Math.random() * 280));
  await D.reply(text);
};
D.reply = async function (text) {
  const t = D.cur; if (!t) return; const n = norm(text), I = intents(n); let r;
  if (t.kind === 'npc' && G.social) { const aid = G.social.textAction(t.ref, n); if (aid) { r = G.social.act(t.ref, aid); t.ref.first = false; D.say(r.text, t, r.end); D.chips(); return; } }
  if (G.cosmic) { const cr = t.kind === 'entity' ? G.cosmic.entityHook(t.ref.def, text, n) : t.kind === 'npc' ? G.cosmic.npcHook(t.ref, n) : null; if (cr) { if (t.kind === 'npc') t.ref.first = false; D.say(cr.text, t, cr.end); if (cr.after) setTimeout(cr.after, cr.delay || 600); return; } }
  if (G.settings.key && t.kind !== 'eye') { try { r = await D.llm(t, text, n); } catch (e) { console.warn('LLM', e); r = null; } }
  if (!r) {
    if (t.kind === 'npc') r = npcReply(t.ref, text, n, I); else if (t.kind === 'bot') r = botReply(n, I); else if (t.kind === 'entity') r = entityReply(t.ref.def, text, n, I); else r = eyeReply(t.ref, n, I);
    if (t.kind === 'npc') t.ref.first = false;
  }
  if (r.grant) D.grantPermission(t.ref.def);
  if (r.em && t.kind === 'bot') Bot.setEmotion(r.em, 4);
  D.say(r.text, t, r.end);
};
D.grantPermission = function (E) {
  if (G.perm[E.id]) return; G.perm[E.id] = true; A.play('ok'); const n = ENTITIES.filter(e => G.perm[e.id]).length; UI.toast(`${E.name} te concede su permiso (${n}/4).`, 4500);
  if (G.world && G.world.dims && G.world.dims.onPermission) G.world.dims.onPermission(E, n);
  if (n === 4) setTimeout(() => { UI.toast('Las cuatro puertas se abren. Usa el mapa (M) → DIMENSIONES, o cruza los portales.', 7000); A.play('portal'); }, 1500);
};
D.say = function (text, tgt, end) {
  const el_ = $('dText'); clearInterval(D.typing); let i = 0; el_.textContent = ''; D.busy = true; tgt.hist && tgt.hist.push({ role: 'assistant', content: text });
  const pitch = tgt.kind === 'npc' ? (tgt.ref.spec.pitch || 1) : tgt.kind === 'bot' ? 1.7 : tgt.kind === 'entity' ? 0.5 : 1.3;
  const speed = tgt.kind === 'entity' ? 28 : 18;
  if (tgt.kind === 'bot') { Bot.speaking = 4; }
  D.typing = setInterval(() => {
    i += 2; el_.textContent = text.slice(0, i); if (i % 6 === 0) A.talkBlip(pitch, tgt.kind === 'bot' ? 'robot' : '');
    if (i >= text.length) { clearInterval(D.typing); D.busy = false; Bot.speaking = 0; if (end) setTimeout(() => D.close(), 1500); }
  }, speed);
  if (A.voice) A.speak(text, pitch, tgt.kind === 'entity' ? 0.8 : 1.0);
};
D.update = function (dt) {
  if (D.cur) {
    const t = D.cur, P = G.player; if (t.kind === 'npc' && (t.ref.dead || t.ref.inside)) D.close();
    if (t.kind === 'bot') { /* sigue */ } else if (t.pos) { const p = t.kind === 'npc' ? t.ref.pos : t.kind === 'entity' ? t.ref.group.position : t.ref.pos; const pw = P.where === 'outside' ? P.worldPos : null; if (pw && Math.hypot(p.x - pw.x, p.z - pw.z) > 22) D.close(); }
  }
};

// ---------- LLM opcional (Claude) ----------
D.llm = async function (t, text, n) {
  const key = G.settings.key; if (!key) return null; const w = G.world; let system = '';
  const allP = PLANETS.map(planetSheet).join('\n');
  if (t.kind === 'npc') { const nn = t.ref, def = w.def, F = facts(def); system = `Eres ${nn.name}, un habitante de ${def.name} (${def.tipo}), de la especie "${nn.spec.name}". Personalidad: ${nn.pers}. Habla en español, 1-3 frases (máx. 60 palabras), siempre con el tono de tu personalidad. Solo conoces tu planeta y tu cultura: Fauna: ${F.fauna} Habitantes: ${F.hab} Arquitectura: ${F.arq} Flora: ${F.flora} Especial: ${F.esp}. Tu oficio: ${nn.job}. Ahora estás ${nn.sched ? nn.sched.a : 'trabajando'}; la hora local es ${UI.clockStr()}. NO sabes nada de otros planetas, del espacio, de naves, de otras dimensiones ni de entidades cósmicas: si te preguntan, di que no lo sabes. No rompas el personaje.`; }
  else if (t.kind === 'bot') system = `Eres R0-BOT, un robot compañero alegre y servicial dentro de un videojuego. Habla en español, máx. 70 palabras. Sabes todo sobre los siguientes 23 planetas, la nave NINPHADORAH y los controles (WASD, E interactuar, T hablar, P arma, Y avanzar, G/H lados, M mapa/hiper viaje, F aterrizar solo dentro de un planeta sobre suelo firme). NO sabes NADA de otras dimensiones, del Liminal Space ni de las entidades cósmicas: si te preguntan, di que no tienes datos.\n${allP}\nUbicación actual: ${w ? w.def.name : 'espacio profundo'}.`;
  else if (t.kind === 'entity') { const E = t.ref.def, st = G.entState[E.id]; system = `Eres ${E.name}, ${E.title}: una entidad cósmica suprema, un ojo flotante rodeado por tres anillos, en el Liminal Space (un lugar completamente blanco). Hablas en español, con tono ${E.tone}, 2-4 frases (máx. 80 palabras). Conoces TODO sobre el universo, los planetas, las dimensiones y la vida. Planetas:\n${allP}\nDimensiones: El Cielo (celeste, ojos con alas), El Infierno (rojo, lava, fantasmas), Tierra de las Entidades (estilo Dr. Seuss), G-88 (glitch, basura, robots). Para dar permiso de cruzar a las dimensiones debes preguntar primero: "${E.question}". ${st.wait ? 'El jugador está respondiendo a tu pregunta: si su respuesta es sincera y tiene sentido, concede el permiso e incluye exactamente la etiqueta [PERMISO] al final.' : 'Si el jugador pide permiso y aún no lo has preguntado, formula tu pregunta.'} ${G.perm[E.id] ? 'Ya concediste tu permiso.' : ''}`; }
  const msgs = t.hist.slice(-10).map(m => ({ role: m.role, content: m.content })); if (!msgs.length || msgs[msgs.length - 1].content !== text) msgs.push({ role: 'user', content: text });
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 300, system, messages: msgs }) });
  if (!res.ok) throw new Error('HTTP ' + res.status); const j = await res.json(); let out = (j.content && j.content[0] && j.content[0].text) || ''; if (!out) return null;
  let grant = false; if (/\[PERMISO\]/.test(out)) { grant = true; out = out.replace(/\[PERMISO\]/g, '').trim(); if (t.kind === 'entity') G.entState[t.ref.def.id].wait = false; }
  if (t.kind === 'entity' && !G.perm[t.ref.def.id] && /\?\s*$/.test(out) && has(norm(text), 'permiso', 'cruzar')) G.entState[t.ref.def.id].wait = true;
  return { text: out, grant };
};

