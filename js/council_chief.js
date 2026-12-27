/* ============================================================
   NINPHADORAH — council_chief.js
   EL CAMINO AL TRONO DEL CONSEJO.
   1. Ganar tu propio juicio (veredicto INOCENTE): el Emperador te
      nombra su sucesor.
   2. Convencer a un soldado de que lo mate (soborno, ambición o chantaje).
   3. El soldado cumple: el Emperador muere, la corte se arrodilla y te
      coronas (Sabio / Severo / Magnífico).
   Ser Emperador usa la misma jefatura que el Clan (G.chief): audiencias
   con dos opciones, naves, estrategia y decretos; y, además, JUICIOS
   en los que votas y decides el veredicto. Más corte y lujos (court_luxury.js).
   ============================================================ */
'use strict';

G.councilChief = (function () {
  const CC = {}, C = G.chief, W = G.war, CI = G.councilInt, L = G.law, Pl = G.player, CN = G.cnpc;
  const esc = s => String(s).replace(/</g, '&lt;');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];

  // ============================================================
  //  CONFIGURACIÓN DEL BANDO «CONSEJO» PARA LA JEFATURA
  // ============================================================
  const SHIPS = [{ id: 'ciudadela', name: 'LA CIUDADELA (nave del Consejo)' }, { id: 'acorazado', name: 'ACORAZADO VEINTITRÉS ESTRELLAS' }, { id: 'crucero', name: 'CRUCERO JUSTICIA' }, { id: 'fragata', name: 'FRAGATA EQUIDAD' }, { id: 'corbeta', name: 'CORBETA AMANECER' }];
  const ROLES = {
    guerra: ['ESCUADRA DE COMBATE', 'Cazas y fragatas listos: +4 % de fuerzas del Consejo en las batallas (hasta 4 naves). Gasta flota.'],
    cultivo: ['JARDINES Y DESPENSAS', 'Cúpulas hidropónicas y almacenes: +5 suministros por jornada.'],
    forja: ['ASTILLERO', 'Reparaciones y blindajes: +4 de flota por jornada.'],
    saqueo: ['COMERCIO Y ADUANAS', 'Cobra aranceles en los puertos: +40-80 ¢, +1 de concordia… y a veces salta un escándalo de sobornos.'],
    patrulla: ['PATRULLA DEL ORDEN', 'Vigila pasillos y puertos: +autoridad y +concordia cada jornada.']
  };
  const STRATS = {
    escudo: ['ESCUDO DE LA LEY', 'Defensa metódica y legal: +18 % de tickets del Consejo en cada batalla.', { tix: 0.18, hp: 0 }],
    golpe: ['GOLPE QUIRÚRGICO', 'Unidades de élite: +5 % de tickets y +10 % de vida a tus soldados.', { tix: 0.05, hp: 0.10 }],
    economica: ['GUERRA ECONÓMICA', 'Ahogar al enemigo con bloqueos y aranceles: +8 % de tickets.', { tix: 0.08, hp: 0 }]
  };
  const DECREES = [
    { id: 'banquete', n: 'Gran banquete imperial', d: 'Un banquete para toda la ciudadela. Suministros -18 · Concordia +18 · Autoridad +4', cd: 160, fx: { c: -18, m: 18, r: 4 } },
    { id: 'guardia', n: 'Doblar la guardia', d: 'Más soldados en los pasillos. Flota -8 · Autoridad +10 · Concordia -3', cd: 160, fx: { h: -8, r: 10, m: -3 } },
    { id: 'leva', n: 'Reclutamiento extraordinario', d: 'Llamamiento a las armas. Próxima batalla +10 % de fuerzas · Suministros -6 · Concordia -5', cd: 200, fx: { c: -6, m: -5, lv: 1 } },
    { id: 'subsidios', n: 'Repartir subsidios', d: 'Dinero para el pueblo. Cuesta 300 ¢ · Concordia +15 · Autoridad +5', cd: 150, fx: { $: -300, m: 15, r: 5 } },
    { id: 'impuesto', n: 'Impuesto galáctico', d: 'Una pequeña tasa a toda la galaxia. +220 ¢ · Concordia -8 · Autoridad -3', cd: 170, fx: { $: 220, m: -8, r: -3 } },
    { id: 'festival', n: 'Festival de la Justicia', d: 'Desfiles y juicios simbólicos. Autoridad +8 · Concordia +6 · Suministros -4', cd: 150, fx: { r: 8, m: 6, c: -4 } }
  ];
  const POOL = [
    { id: 'c_embajador', who: 'Chambelán', q: 'Un embajador de un mundo menor exige una recepción con honores completos. Dice que, si no, «se ofenderá en su idioma». Nadie sabe qué significa.',
      a: { t: 'Recibirlo con todos los honores', res: 'Cañones, alfombras y un coro de nueve voces. El embajador llora y firma tres tratados.', fx: { $: -80, m: 4, r: 3 } }, b: { t: 'Recibirlo en la sala de espera', res: 'Espera cuatro horas. Se ofende en su idioma. El intérprete se desmaya.', fx: { r: 2, m: -4 } } },
    { id: 'c_reactor', who: 'Ingeniera jefe', q: 'El presupuesto no alcanza para todo: o se renueva el reactor auxiliar o se amplían los jardines botánicos. La ingeniera mira los jardines con rencor.',
      a: { t: 'Renovar el reactor', res: 'La nave ronronea. Los jardines se quedan sin cúpula nueva.', fx: { h: 6, m: -3, $: -100 } }, b: { t: 'Ampliar los jardines', res: 'Más flores, más aire y un reactor que hace ruidos sospechosos.', fx: { m: 6, c: 3, h: -4 } } },
    { id: 'c_corrupto', who: 'Auditor', q: 'El auditor descubre que un inspector de aduanas se ha quedado con diezmos durante tres años. El inspector jura que «era una propina».',
      a: { t: 'Juzgarlo en el Tribunal', res: 'Un juicio ejemplar. Sale esposado y con cara de propina.', fx: { r: 5, m: 3, $: 120 } }, b: { t: 'Discreción: que devuelva el dinero', res: 'Devuelve la mitad. La otra mitad, dice, era «para papeles».', fx: { $: 200, r: -4, m: -2 } } },
    { id: 'c_huelga', who: 'Delegado', q: 'Los cocineros del Comedor amenazan con una huelga de cucharones. Si los platos no llegan, la ciudadela se amotina.',
      a: { t: 'Subirles el sueldo', res: 'Los cucharones vuelven a la acción. El tesorero también se pone de huelga, en silencio.', fx: { $: -150, m: 6, c: 4 } }, b: { t: 'Amenazarlos con soldados', res: 'Cocinan con bayonetas a la espalda. La sopa sale rara.', fx: { r: 5, m: -6, c: 2 } } },
    { id: 'c_filtracion', who: 'Oficial de inteligencia', q: 'Alguien ha filtrado los planes del próximo frente. Hay tres sospechosos: un oficial veterano, una secretaria y un loro.',
      a: { t: 'Interrogar al oficial y a la secretaria', res: 'El loro era el culpable. Nadie lo dice en voz alta.', fx: { r: 3, m: -5 } }, b: { t: 'Cambiar el plan y callar', res: 'El Clan avanza donde no estás y se estrella contra un muro vacío.', fx: { r: 2, h: -3, m: 1 } } },
    { id: 'c_desertor', who: 'Sargento', q: 'Un joven soldado del Clan se ha pasado a nuestras filas con la cabeza afeitada y un hacha oxidada. Pide asilo y que no le hagan cantar.',
      a: { t: 'Acogerlo como instructor', res: 'Enseña a los reclutas a gritar. Se lo agradecen los vecinos del cuartel… no.', fx: { r: 2, h: 2, m: 1 } }, b: { t: 'Devolverlo a su Clan', res: 'Nunca se supo qué fue de él. El Clan nunca envió respuesta.', fx: { r: 4, m: -4 } } },
    { id: 'c_duelo', who: 'General', q: 'Dos generales se disputan el mando de la Flota del Norte y ya han citado a los periodistas. El Consejo siempre empata.',
      a: { t: 'Dar el mando al más antiguo', res: 'El veterano manda, el joven bufa. Por ahora, orden.', fx: { r: 4, m: -2, h: 2 } }, b: { t: 'Dárselo al más popular', res: 'El pueblo aplaude. El veterano presenta su dimisión… con una carta enorme.', fx: { m: 5, r: -3 } } },
    { id: 'c_refugiados', who: 'Cónsul', q: 'Una nave de refugiados pide atracar en la Ciudadela: cuatrocientas almas, poco pan y un violinista.',
      a: { t: 'Abrir los hangares', res: 'La nave se llena de acentos nuevos y la cantina, de música.', fx: { c: -8, m: 8, r: -2 } }, b: { t: 'Derivarlos a otro puerto', res: 'La nave se aleja. Dicen que alguien aplaude en el último hangar. Quizá un loco.', fx: { r: 3, m: -6 } } },
    { id: 'c_presupuesto', who: 'Tesorero', q: 'El tesorero tiene dos sobres: uno dice «reforzar la flota», otro «construir un teatro». Tiene miedo de abrirlos.',
      a: { t: 'Reforzar la flota', res: 'Dos escuadras nuevas y una moral sombría.', fx: { h: 8, $: -120, m: -2 } }, b: { t: 'Construir el teatro', res: 'La primera función es un éxito. La segunda, un incendio.', fx: { m: 7, $: -120, r: 1 } } },
    { id: 'c_prisionero', who: 'Alcaide', q: 'La Cárcel Gigante está llena. El alcaide propone liberar a los condenados por faltas leves o ampliar el ala norte.',
      a: { t: 'Liberar a los reclusos leves', res: 'Doscientos hombres salen a la luz y ninguno quiere volver. Ni siquiera a visitar.', fx: { m: 5, r: -3, c: -2 } }, b: { t: 'Ampliar la cárcel', res: 'Nuevas celdas, nuevas rejas, nuevas denuncias de humedad.', fx: { r: 4, $: -140, m: -3 } } },
    { id: 'c_ley', who: 'Jurista', q: 'Un jurista propone una ley que prohíba tararear el himno del Clan en el Comedor. Nadie sabe cómo hacerla cumplir.',
      a: { t: 'Firmarla', res: 'Se prohíbe tararear. Ahora todos susurran. Es peor.', fx: { r: 3, m: -3 } }, b: { t: 'Vetarla por ridícula', res: 'El jurista llora. El Comedor, que no quería ley, lo celebra.', fx: { m: 3, r: -1 } } },
    { id: 'c_embalse', who: 'Piloto', q: 'Una avería deja la Ciudadela con la mitad de los motores. Reparar de inmediato exige parar todo el tráfico; esperar al mantenimiento obliga a ir lento.',
      a: { t: 'Parar y reparar ahora', res: 'Un día de silencio y una nave como nueva.', fx: { h: -3, m: -2, r: 3 } }, b: { t: 'Esperar al mantenimiento', res: 'La nave arrastra los pies. Los pasajeros se acostumbran.', fx: { h: -1, m: 1, r: -3 } } },
    { id: 'c_arte', who: 'Curadora', q: 'En la bodega aparece un cuadro robado, «prestado» durante una campaña. Su dueño original reclama su devolución con muy malos modales.',
      a: { t: 'Devolverlo', res: 'El dueño llora, besa el marco y publica una oda sobre tu generosidad.', fx: { m: 4, r: -2 } }, b: { t: 'Colgarlo en el Observatorio', res: 'Queda precioso. El dueño envía cartas cada vez más largas.', fx: { r: 3, m: -2 } } },
    { id: 'c_cadete', who: 'Instructor', q: 'Un cadete salva a dos compañeros pero rompe tres reglas. El reglamento es claro; la heroicidad también.',
      a: { t: 'Condecorarlo', res: 'Una medalla, una sonrisa y un cadete insoportable por una semana.', fx: { m: 5, r: -2 } }, b: { t: 'Aplicarle el reglamento', res: 'Tres días de limpieza. Los compañeros le llevan pastel a escondidas.', fx: { r: 4, m: -3 } } },
    { id: 'c_oracion', who: 'Capellán', q: 'El capellán pide una hora al día para el culto del Gran Cristal. El Comedor pide esa hora para el almuerzo.',
      a: { t: 'Concederle la hora', res: 'Cantos de cristal a mediodía. Los platos se enfrían, el ánimo sube.', fx: { m: 4, c: -2 } }, b: { t: 'Dejar el almuerzo intacto', res: 'El capellán reza en el pasillo. Nadie se atreve a tropezar con él.', fx: { r: 2, m: -2 } } },
    { id: 'c_rumor', who: 'Cronista', q: 'Corre el rumor de que el Emperador (tú) tiene un hermano secreto en Sylvaria. No es cierto. Pero el rumor engorda.',
      a: { t: 'Desmentirlo con un comunicado', res: 'Nadie lee el comunicado. El rumor sigue creciendo.', fx: { r: 1, m: -1 } }, b: { t: 'Aprovecharlo: invitar al «hermano»', res: 'Llega un actor de teatro. Es fantástico en el papel. Te sobra el hermano.', fx: { m: 4, $: -60 } } },
    { id: 'c_calle', who: 'Alcalde de la Gran Avenida', q: 'Los mercaderes de la Avenida piden una calle cerrada al tráfico para un mercadillo. Los transportistas piden la contraria.',
      a: { t: 'Cerrar la calle', res: 'Mercadillo lleno, tráfico en caos, ánimo por las nubes.', fx: { m: 5, r: -1, $: 80 } }, b: { t: 'Mantener el tráfico', res: 'Los mercaderes protestan. Los transportistas sonríen sin que se les note.', fx: { r: 3, m: -3 } } },
    { id: 'c_veterano', who: 'Veterano', q: 'Un veterano mutilado pide que su hijo, de dieciséis años, ingrese en la Guardia antes de edad. Jura que sabe manejar un rifle.',
      a: { t: 'Aceptarlo como cadete', res: 'El hijo gana su primera medalla de puntería. Su padre llora de orgullo.', fx: { h: 2, m: 1, r: 1 } }, b: { t: 'Rechazar: la ley es la ley', res: 'El hijo se enfurruña. La ley, de momento, se cumple.', fx: { r: 3, m: -2 } } },
    { id: 'c_espia', who: 'Capitana de contrainteligencia', q: 'Descubren a un presunto espía del Clan en la cantina. Lleva puesto un uniforme del Consejo que le queda enorme.',
      a: { t: 'Interrogarlo con dureza', res: 'Canta como un coro. Resulta ser un actor que ensayaba para una obra.', fx: { r: 3, m: -5 } }, b: { t: 'Observarlo sin intervenir', res: 'Cuatro días después deja un mapa falso. Tu servicio de inteligencia lo celebra.', fx: { r: 2, h: 2 } } },
    { id: 'c_fiesta', who: 'Cortesana', q: 'La nobleza quiere un baile de máscaras en el Tribunal. Los jueces dicen que es un lugar sagrado. Los nobles dicen que es un lugar con muy buena acústica.',
      a: { t: 'Autorizar el baile', res: 'Máscaras, vino y un juez disfrazado de pato. La noche pasa a la leyenda.', fx: { $: -100, m: 8, r: -2 } }, b: { t: 'Negarlo: la justicia es seria', res: 'Los nobles se retiran ofendidos. Los jueces respiran.', fx: { r: 4, m: -4 } } },
    { id: 'c_cosecha', who: 'Agrónomo', q: 'La cosecha de los jardines se retrasa. Puedes darla por perdida o gastar suministros extra en una tanda urgente.',
      a: { t: 'Tanda urgente', res: 'Los jardines responden: más verde, más fruto, más sudor.', fx: { c: 6, h: -3 } }, b: { t: 'Aceptar la pérdida', res: 'La cosecha se pudre con dignidad.', fx: { c: -4, m: -1 } } }
  ];
  const CRISIS = {
    hambre: { id: 'x_hambre', who: 'Intendente', q: 'LOS ALMACENES ESTÁN VACÍOS. Hay colas en el Comedor, platos casi transparentes y un cocinero que llora sobre un cucharón.', a: { t: 'Racionar a toda la ciudadela por igual', res: 'Hambre pareja, pero justa. Nadie se queja al Emperador.', fx: { m: -8, r: 2, c: 12 } }, b: { t: 'Requisar comida de un mundo vecino', res: 'Llegan bodegas llenas y protestas diplomáticas.', fx: { c: 25, r: 4, m: -7 } } },
    motin: { id: 'x_motin', who: 'Capitán de guardia', q: 'LA AUTORIDAD SE HA DESPLOMADO. Los soldados del Cuartel ya no saludan y un cartel dice «¡Abajo el Emperador!». Tiene mala ortografía.', a: { t: 'Detener a los cabecillas y juzgarlos', res: 'Tres juicios rápidos y un cartel menos. El Cuartel vuelve a saludar.', fx: { r: 22, m: -3 } }, b: { t: 'Pagar una paga doble a los soldados', res: 'Todos saludan como si les fuera la vida en ello.', fx: { r: 10, m: 6, $: -150 } } },
    moral: { id: 'x_moral', who: 'Cronista', q: 'LA CONCORDIA SE HA HUNDIDO. Nadie sonríe en la Gran Avenida, los mercaderes cierran temprano y el Tribunal tiene lista de espera de nueve años.', a: { t: 'Festival de tres días con música y fuegos', res: 'Las luces vuelven a la Avenida. Y algún que otro borracho.', fx: { m: 24, c: -14, $: -120 } }, b: { t: 'Mano dura: toque de queda y trabajo', res: 'El trabajo entretiene y el orden reconforta… un poco.', fx: { m: 10, r: 6, h: 4 } } },
    hierro: { id: 'x_hierro', who: 'Jefe de astilleros', q: 'LA FLOTA ESTÁ A MEDIAS. Los astilleros están sin material, las naves sin blindaje y el jefe sin paciencia.', a: { t: 'Vender las vitrinas de los trofeos', res: 'Salen toneladas de metal y un coleccionista muy feliz.', fx: { h: 26, m: -5, r: -3 } }, b: { t: 'Desmantelar una nave antigua', res: 'La vieja nave vuela por última vez… en piezas.', fx: { h: 20, r: -5, m: 2 } } }
  };

  // ---------- generador de JUICIOS: tú votas y decides ----------
  const CRIMES = [['contrabando de cristales', 'tres toneladas sin sello aduanero'], ['falsificación de credenciales', 'un pasaporte con tres fotografías distintas'], ['sabotaje de un reactor auxiliar', 'tuercas de más en el circuito'], ['desacato a un inspector', 'le arrojó el sombrero por la esclusa'], ['robo en el mercado', 'una cesta de frutas de nebulosa'], ['venta de armas sin licencia', 'un arsenal escondido en un acordeón'], ['agresión en la cantina', 'diecisiete heridos y una mesa menos'], ['evasión de impuestos', 'tres mundos y ninguna factura'], ['espionaje para el Clan', 'planos de la nave dentro de un pastel'], ['pesca furtiva en reservas protegidas', 'una red de cinco kilómetros']];
  const EV_G = ['Dos testigos lo vieron con las manos en la masa.', 'El registro de la nave lo sitúa en el lugar del delito.', 'Se halló parte del botín en su camarote.', 'Confesó a medias ante el sargento.', 'Sus huellas aparecen por todas partes (tiene seis dedos).'];
  const EV_I = ['Tres pasajeros juran que cenaba con ellos.', 'La grabación muestra a otra persona, parecida pero más alta.', 'El supuesto botín era de su propiedad.', 'El testigo principal es su casero, con quien litiga.', 'El registro de la esclusa tiene la hora cambiada.'];
  const SPEC = ['saurio', 'nebulosiano', 'cuadrúpedo de las dunas', 'insectoide', 'humano', 'reflejado'];
  function genTrial() {
    const guilty = Math.random() < 0.55, name = CN.makeName(), sp = pick(SPEC), cr = pick(CRIMES);
    const fis = (guilty ? [pick(EV_G), pick(EV_G)] : [pick(EV_G)]).filter((v, i, a) => a.indexOf(v) === i), def = (guilty ? [pick(EV_I)] : [pick(EV_I), pick(EV_I)]).filter((v, i, a) => a.indexOf(v) === i);
    let jg = Math.round(guilty ? rnd(80, 128) : rnd(18, 66)); if (Math.random() < 0.25) jg = 144 - jg;     // el jurado se equivoca a veces
    const jury = jg > 72, truth = guilty ? 'guilty' : 'inno';
    const fx = (v) => { const ok = v === truth, agree = (v === 'guilty') === jury, o = { m: ok ? 5 : -7, r: (ok ? 3 : -4) + (agree ? 0 : 3) }; if (!agree) o.m -= 2; if (v === 'guilty') { o.$ = 60 + ((Math.random() * 80) | 0); o.c = -1; } return o; };
    const res = (v) => { const ok = v === truth; let t; if (v === 'guilty') t = ok ? 'Se hace justicia. Esa misma noche confiesa el resto, con detalles que nadie le había pedido.' : 'Cae la condena… y cuatro días después aparece un testigo nuevo. Demasiado tarde: el Consejo no suele rectificar.'; else t = ok ? 'El acusado llora de alivio y te envía una cesta de frutas (que los guardias se comen).' : 'Sale por la puerta grande y, tres días después, la aduana descubre otro contenedor sin sello.'; if ((v === 'guilty') !== jury) t += ' El jurado murmura: has anulado su criterio.'; return t; };
    return { id: 'j_' + Date.now().toString(36) + ((Math.random() * 99) | 0), dyn: true, tr: { name, sp, crime: cr, fis, def, jg, guilty }, who: 'Tribunal · ' + name, q: 'Acusado: ' + name + ' (' + sp + '). Cargo: ' + cr[0] + ' — ' + cr[1] + '. Fiscalía: ' + fis.join(' ') + ' Defensa: ' + def.join(' ') + ' Jurado: ' + jg + ' CULPABLE · ' + (144 - jg) + ' INOCENTE. Tú votas y tienes la última palabra.',
      a: { t: 'Votar CULPABLE y dictar condena', res: res('guilty'), fx: fx('guilty') }, b: { t: 'Votar INOCENTE y absolver', res: res('inno'), fx: fx('inno') } };
  }

  C.CFG.council = {
    title: 'Emperador', of: 'del Emperador', of2: 'del Consejo Intergaláctico', us: 'del Consejo', enemyWorld: 'del Clan', panel: 'TRONO DEL EMPERADOR', rank: 'Emperador del Consejo', gear: 'Corona del Consejo', audTab: 'AUDIENCIAS Y JUICIOS', fleet: 'La flota del Consejo',
    stats: ['CONCORDIA', 'AUTORIDAD', 'SUMINISTROS', 'FLOTA'], ships: SHIPS, roles: ROLES, strats: STRATS, decrees: DECREES, pool: POOL, crisis: CRISIS,
    idle: 'Nadie reclama tu atención, Majestad. Los juicios y las audiencias llegan solos cada pocos minutos. Mientras, organiza la flota o la guerra… o ve a tu trono a disfrutar de la corte.',
    name: () => CN.makeName(), raidFail: n => n + ' regresa con un escándalo de sobornos en las aduanas',
    audToast: (who, trial) => (trial ? 'JUICIO: ' + who + ' espera tu voto, Majestad. Pulsa K.' : 'AUDIENCIA: ' + who + ' solicita ser recibido, Majestad. Pulsa K.'),
    gen: genTrial, genP: 0.45,
    base: { Sabio: { moral: 72, respeto: 50, comida: 58, hierro: 52 }, Severo: { moral: 40, respeto: 76, comida: 55, hierro: 58 }, Magnífico: { moral: 58, respeto: 58, comida: 42, hierro: 60 } },
    ships0: { def: { ciudadela: 'cultivo', acorazado: 'guerra', crucero: 'guerra', fragata: 'saqueo', corbeta: 'patrulla' }, Magnífico: { ciudadela: 'cultivo', acorazado: 'guerra', crucero: 'guerra', fragata: 'guerra', corbeta: 'saqueo' } },
    strat0: { def: 'escudo', Magnífico: 'golpe' }, gold: { def: 3000, Magnífico: 4500 },
    enlist(S, L2, was) { S.side = 'council'; S.clanBan = false; L2.S.fugitive = false; L2.S.heat = 0; L2.S.resident = true; L2.S.probation = false; L2.clearPursuers(); L2.shipAlarm = false; L2.lockdown = false; for (const k in L2.S.rec) L2.S.rec[k] = typeof L2.S.rec[k] === 'object' ? {} : 0; }
  };

  // ============================================================
  //  PASO 1: GANAR UN JUICIO → EL EMPERADOR TE NOMBRA SUCESOR
  // ============================================================
  CC.onTrialWon = async function (T) {
    if (C.isChief() || (W.S.succ | 0) >= 1 || W.S.side === 'clan') return;
    W.S.succ = 1; W.S.log.push('El Emperador te nombra su sucesor');
    const emp = { color: '#d9b0ff', pitch: 0.4, voice: 0.45, rate: 0.85 };
    await T.say('GRAN EMPERADOR', 'Un momento, viajero. Veintitrés estrellas llevan mi nombre y ninguna me ha dado un heredero. Tu juicio ha sido limpio; tu historial, más aún.', emp);
    await T.say('GRAN EMPERADOR', 'Escucha bien: serás mi SUCESOR. Pero un trono no se hereda con papeles. Se hereda con una espada… y no será la mía. Que un soldado de confianza me libre del peso de la corona.', emp);
    await T.say('R0-BOT', '(susurro) ¿Acaba de pedir que lo asesinen? Y encima con educación.', { color: '#7af0ff', pitch: 1.5, look: null });
    setTimeout(() => { UI.toast('SUCESOR DEL EMPERADOR · Convence a un soldado del Consejo (E para hablarle) de que acabe con él. Lleva dinero: puede hacer falta.', 11000); Bot.say('Convence a un soldado. Cuanto más leal te sea, mejor. O cuanto más caro le salgas.', 7000); }, 500);
  };

  // ============================================================
  //  PASO 2: CONVENCER A UN SOLDADO
  // ============================================================
  const ODDS = { soborno: () => 0.9, lealtad: () => { const g = L.S.good; return Math.min(0.75, 0.35 + g.peace * 0.1 + g.quests * 0.05 + g.gifts * 0.02 + g.followers * 0.03); }, chantaje: () => 0.45 };
  CC.plot = function (n) {
    if (n.plotDone) { n.say('Ya os di mi palabra, Alteza. Dejadme trabajar.'); return; }
    if (n.refused) { n.say('¿Vos otra vez? Vuestra… propuesta… ya la denuncié.'); return; }
    const coins = G.cart ? G.cart.coins : 0, pct = k => Math.round(ODDS[k]() * 100);
    W.modal({
      title: 'UNA CONVERSACIÓN PELIGROSA', sub: esc(n.name),
      html: `<p><b style="color:#ffcf8a">El Emperador te ha nombrado su sucesor.</b> Ahora necesitas que alguien haga lo que él mismo pidió. Este soldado te escucha, con la mano cerca del arma.</p><p style="color:var(--dim)">Si lo convences, cumplirá su palabra. Si fallas, te denunciará y toda la nave se alzará contra ti.</p>
             <div class="row"><span class="nm"><b>Soborno: 500 ¢</b><small>Oro es oro. Probabilidad ${pct('soborno')} % · Tienes ${coins} ¢</small></span></div>
             <div class="row"><span class="nm"><b>Ambición y lealtad</b><small>«Cuando sea Emperador, serás Capitán de la Guardia.» Probabilidad ${pct('lealtad')} % (mejora con tus buenas obras: paz, encargos, regalos)</small></span></div>
             <div class="row"><span class="nm"><b>Chantaje</b><small>«Sé lo que hiciste en el último turno.» Probabilidad ${pct('chantaje')} %. Si falla, el soldado grita.</small></span></div>`,
      buttons: [{ t: 'SOBORNAR (500 ¢)', cls: coins >= 500 ? 'council' : '', off: coins < 500, f: () => CC.tryPlot(n, 'soborno') }, { t: 'APELAR A SU AMBICIÓN', cls: 'council', f: () => CC.tryPlot(n, 'lealtad') }, { t: 'CHANTAJEAR', cls: 'warn', f: () => CC.tryPlot(n, 'chantaje') }]
    });
  };
  CC.tryPlot = function (n, how) {
    W.closeModal();
    if (how === 'soborno') { if (!G.cart || G.cart.coins < 500) return; G.cart.coins -= 500; }
    const ok = Math.random() < ODDS[how]();
    if (ok) { n.plotDone = true; n.say(how === 'soborno' ? '«Cumpliré mi parte, Alteza. Ahora mismo.»' : how === 'lealtad' ? '«Capitán de la Guardia… ¡Sí, Alteza!»' : '«De acuerdo… de acuerdo. Pero esto queda entre nosotros.»'); setTimeout(() => CC.assassinate(n), 1800); }
    else {
      n.refused = true; n.say('«¡TRAICIÓN! ¡Guardias, a mí!»'); L.crime('threats', 45); L.alarm(G.world, n.pos, 200); A.play('error');
      UI.toast('El soldado te ha delatado. La nave se alza contra ti: corre al hangar o prepárate para un juicio.', 7000); Bot.say('Mala idea… ¡Corre al hangar!', 5000);
    }
  };

  // ============================================================
  //  PASO 3: EL EMPERADOR MUERE · CORONACIÓN
  // ============================================================
  CC.assassinate = async function (n) {
    if (G.busy || C.crowning || C.isChief() || !G.world || G.world.kind !== 'council') return;
    G.busy = true; C.crowning = true; UI.hidePrompt(); Pl.weapon.drawn = false; G.input.keys = {}; if (L.clearPursuers) L.clearPursuers();
    try {
      await UI.fade(1, 1200, 'EL SOLDADO CUMPLE SU PALABRA…'); await sleep(900);
      Pl.where = 'outside'; Pl.worldPos.set(0, 0, -402); Pl.vel.set(0, 0, 0); Pl.yaw = 0; Pl.pitch = 0.18; if (n && n.mesh) { n.mesh.visible = false; n.dead = 30; }
      await UI.fade(0, 900, '');
      UI.subtitle('Un grito parte el silencio del Tribunal. Un destello dorado, una hoja…', 4200); A.tone(55, 2.6, 'sawtooth', 0.2, null, 0, 33); await sleep(3600);
      UI.warnBig('¡EL EMPERADOR HA MUERTO!'); A.play('boom'); try { G.fly.shake = Math.max(G.fly.shake || 0, 0.9); } catch (e) { } CC.shroud(); await sleep(2400); UI.warnBig('');
      UI.subtitle('El Gran Emperador Xar\'Thul VII cae sobre su trono. El soldado suelta el arma y sonríe: «Cumplí mi palabra».', 5600); await sleep(5200);
      UI.subtitle('Los guardias lo apresan. Nadie pregunta quién lo envió: todos miran ya hacia ti, y uno a uno hincan la rodilla.', 5600); C.kneelAll(true, 2.0); await sleep(5600);
      W.S.succ = 3; W.S.log.push('El Emperador es asesinado: heredas su trono');
    } catch (e) { console.error('MAGNICIDIO', e); }
    G.busy = false; CC.coronation();
  };
  CC.coronation = function () {
    const ok = W.modal({
      title: 'EL CONSEJO SE ARRODILLA', sub: 'Heraldo del Tribunal',
      html: `<p><b style="color:#ffe08a">«El Gran Emperador ha muerto. ¡Larga vida a su sucesor!»</b> El Tribunal entero, de los cuarenta jueces al último ujier, baja la cabeza ante ti. Su última orden fue que ocuparas su trono. Nadie osa discutirla.</p>
             <p>«Un Emperador necesita un título que el Consejo pueda proclamar. ¿Cómo quieres ser recordado?»</p>
             <p style="color:var(--dim)"><b>el Sabio</b> (más concordia, menos autoridad), <b>el Severo</b> (más autoridad, menos concordia) o <b>el Magnífico</b> (flota y tesoro, pero suministros justos).</p>`,
      buttons: [{ t: '«EL SABIO»', cls: 'council', f: () => C.crownAs('council', 'Sabio') }, { t: '«EL SEVERO»', cls: 'warn', f: () => C.crownAs('council', 'Severo') }, { t: '«EL MAGNÍFICO»', cls: 'council', f: () => C.crownAs('council', 'Magnífico') }],
      onClose: () => { if (!C.isChief() && C.crowning) setTimeout(CC.coronation, 350); }
    });
    if (!ok) setTimeout(CC.coronation, 800);
  };
  // un velo de luto cubre al Emperador muerto en el Tribunal
  CC.shroud = function () {
    const w = G.world; if (!w || w.kind !== 'council' || w._shroud || (CI.spots && CI.spots.noEmperor)) return; const tri = CI.state().rooms.find(r => r.id === 'tribunal'); if (!tri || !tri.extra) return; w._shroud = 1;
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.6, 6.2, 3.6), new THREE.MeshStandardMaterial({ color: 0x1b1028, roughness: 0.95 })); m.position.set(0, 14.6, -463.2); tri.extra.add(m);
    const s = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.4, 3.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, 0.6), toneMapped: false })); s.position.set(0, 17.8, -463.2); tri.extra.add(s);
  };

  // ============================================================
  //  EL CONSEJO CAMBIA (se aplica al construirlo y al coronarte)
  // ============================================================
  const RESP = ['Majestad, la nave es vuestra.', 'El Consejo se inclina ante vos, Alteza.', 'Vuestra justicia es luz, Majestad. Y yo, un humilde cortesano.', 'Larga vida al Emperador.', 'Decid una palabra, Majestad, y se cumplirá.', 'La Gran Avenida brilla desde que gobernáis.'];
  CC.dressCouncil = function (w) {
    if (!w || w.kind !== 'council' || !C.isCouncilChief()) return; const ST = CI.state();
    CC.shroud();
    for (const n of ST.npcs) { if (!C.isFolk(n) || n._respect || !n.talk) continue; n._respect = 1; const t0 = n.talk.bind(n); n.talk = function () { if (this.hostile) return t0(); this.say(RESP[(Math.random() * RESP.length) | 0]); }; }
    if (C.lux) { C.lux.throne(w); C.lux.court(w); }
  };
  C.dressCouncil = CC.dressCouncil;
  CC.onBuilt = function (w) {
    if (!w || w.kind !== 'council') return;
    for (const n of CI.state().npcs) {   // soldados rasos que se pueden convencer
      if (!n.armed || n.untalkable || n.o.role !== 'soldado' || n.escort || n.captive || n._plot || !n.talk) continue; n._plot = 1; const t0 = n.talk.bind(n);
      n.talk = function () { if ((W.S.succ | 0) === 1 && !C.isChief() && !this.hostile) return CC.plot(this); return t0(); };
    }
    CC.dressCouncil(w);
  };
  (function patchFinish() { const fin = CI.finish; CI.finish = function (w) { const r = fin.apply(this, arguments); try { CC.onBuilt(w); } catch (e) { console.error('COUNCIL CHIEF onBuilt', e); } return r; }; })();

  // el Emperador no delinque ni se juzga a sí mismo; sus soldados no se defienden de él
  (function patchLaw() {
    const cr = L.crime; L.crime = function () { if (C.isCouncilChief()) return; return cr.apply(this, arguments); };
    const oh = L.onCouncilHurt; L.onCouncilHurt = function () { if (C.isCouncilChief()) return; return oh.apply(this, arguments); };
    const ok = L.onCouncilKill; L.onCouncilKill = function () { if (C.isCouncilChief()) return; return ok.apply(this, arguments); };
    const or = L.onRoom; L.onRoom = function () { if (C.isCouncilChief()) return; return or.apply(this, arguments); };
    const P = CN.CN.prototype, h0 = P.hurt; P.hurt = function (d, from, by) { if (by === 'player' && C.isCouncilChief() && this.w && this.w.kind === 'council') { W.friendlyFire(); return; } return h0.apply(this, arguments); };
  })();
  // diario: pista de la sucesión
  (function patchJournal() {
    const gh = W.gearHTML; W.gearHTML = function () {
      let h = ''; const s = W.S.succ | 0;
      if (!C.isChief() && s === 1) h += `<h4>Sucesor del Emperador</h4><div class="row"><span class="nm"><b style="color:#d9b0ff">Has ganado tu juicio</b><small>El Emperador te nombró su sucesor. Convence (E) a un soldado de la nave para que acabe con él.</small></span></div>`;
      return h + (gh ? gh.apply(this, arguments) : '');
    };
  })();

  // ============================================================
  //  DEPURACIÓN
  // ============================================================
  if (W.dbg) Object.assign(W.dbg, {
    succ: v => { W.S.succ = +v || 1; console.log('DBGSUCC', W.S.succ); },
    plot: v => { const n = CI.state().npcs.find(x => x.armed && x.o.role === 'soldado' && !x.untalkable && !x.escort); console.log('DBGPLOT', n && n.name); if (n) { Pl.worldPos.set(n.pos.x + 1.2, 0, n.pos.z + 1.2); n.talk(); } },
    plotok: v => { const n = CI.state().npcs.find(x => x.armed && x.o.role === 'soldado' && !x.untalkable && !x.escort); const r = Math.random; Math.random = () => 0.01; CC.tryPlot(n, v || 'lealtad'); Math.random = r; console.log('DBGPLOTOK', n && n.plotDone); },
    assa: () => { CC.assassinate(null); console.log('DBGASSA', G.busy); },
    tgen: () => { const p = genTrial(); console.log('DBGTGEN', p.q.slice(0, 120), C.pushProblem(p, p.who)); },
    cwon: async () => { await CC.onTrialWon(G.court); console.log('DBGCWON', W.S.succ); }
  });
  return CC;
})();
