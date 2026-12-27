# NINPHADORAH

Juego 3D en el navegador (Three.js). **Abre `index.html` con Chrome o Edge** (doble clic). No necesita servidor ni instalación; `lib/` incluye Three.js y los efectos de postprocesado.

Al pulsar **Comenzar viaje** (solo en partidas nuevas) un informe de tres páginas presenta los dos bandos, quién eres y qué puedes hacer (`ENTER` avanza, `ESC` lo salta). Código: `js/briefing.js`.

## Controles
| Tecla | Acción |
|---|---|
| W A S D · SHIFT · ESPACIO | caminar · correr · saltar |
| Ratón | mirar (pilotando: dirige la nave) |
| E | interactuar (puertas, asiento del piloto, traje, escotilla, objetos) |
| T | hablar (habitantes, R0-BOT, entidades cósmicas). Si hay 3+ personas/entidades cerca se abre un **panel de selección** (pulsa 1-9, clic, o 0 para saludar a todos) |
| P · clic izq. · clic der. | sacar arma · disparar · apuntar |
| Y · G · H · S · SHIFT | nave: avanzar · izquierda · derecha · frenar · post-combustión |
| Clic izq. · clic der. (pilotando) | **armas de la nave**: cañones láser gemelos · bomba (en planetas, cae con gravedad: la marca naranja indica el impacto) o torpedo (en el espacio). Las bombas dañan a todo en 34 m (aldeanos, soldados, criaturas) y **derriban las casas, la plaza, la vegetación y las partes de las bases del Consejo** cercanas, dejando escombros, brasas y columnas de humo (los láseres también derriban, tras varios impactos). Lo destruido se restaura al volver a entrar en el planeta. Los láseres y torpedos destruyen naves del Consejo (y suben tu nivel de búsqueda) |
| C · Q | **carrito de carga**: ver carga y créditos · soltarlo (E junto a él lo agarra) |
| F | aterrizar / despegar (solo dentro de un planeta, sobre suelo firme) |
| M | mapa galáctico con **HIPER VIAJE** (cada planeta lleva un aro: azul = Consejo, naranja = Clan, amarillo discontinuo ⚔ = en guerra) |
| B | **órdenes del robot R0-BOT**: «Llévame a la nave» y fuego de apoyo (ver sección El robot) |
| J | **diario de guerra**: bando, rango, equipo (equipar cascos, usar objetos) y mapa de frentes |
| L | linterna del traje (necesita el traje puesto; funciona en planetas y en paseo espacial) · F1 ayuda · ESC pausa |
| O | **solo como EPHTOR**: menú de poderes cósmicos (ver «Ephtor, la entidad cósmica»)
| E (en el espacio, con traje) | salir de la nave: W A S D propulsores · ESPACIO/CTRL subir/bajar · SHIFT impulso · E junto a la escotilla para volver |

## Convivencia con los habitantes
- **Pueblos guerreros**: algunos pueblos (más frecuentes en Ignis, Kharak, Ferrum, Pyros…) tienen un estandarte rojo en la plaza y guerreros con lanza. Si desenfundas el arma cerca te avisan; si sigues 8 s, o atacas/amenazas a alguien, **toda la aldea te persigue y te mata** (corres más rápido que ellos; si te alejas o te escondes en la nave, se calman). En pueblos pacíficos solo los guardias reaccionan.
- **T** sobre un habitante abre, además de las preguntas, **acciones** (chips naranjas) — también puedes escribirlas:
  - *Regalar* (6 regalos; se reponen al entrar en la nave): sube la confianza.
  - *Pedir que me siga* · *Quédate aquí* · *Sígueme* (hasta 3 seguidores que además te defienden de criaturas hostiles y guerreros).
  - *Invitar a mi nave*: si acepta, camina hasta la nave y se une a la tripulación (hasta 4). Los tripulantes viven en la sala de estar, puedes hablar con ellos (T), pedirles que te acompañen afuera o dejarlos en un planeta.
  - *Incitar a atacar* a una criatura o a un vecino (si es en una aldea, tendrá consecuencias).
  - *Pedir un encargo* (cazar criaturas a cambio de recompensa), *pedir ayuda médica*, *amenazar* y *pedir perdón y la paz* cuando una aldea te persigue (cuesta 2 regalos).
- Convencer depende de la personalidad, el oficio, la confianza que ganes y la cultura (los guerreros son más difíciles de sacar de su aldea y los ancianos, de convencer).
- Los muertos no vuelven, y las amistades, tripulación y encargos se guardan en las partidas.

## El carrito y el comercio
- **Dónde está**: en la **esclusa** de tu nave (junto a la pared, cerca de los casilleros). Con la nave aterrizada en un planeta, pulsa **E** en el carrito («Sacar el carrito»), ponte el traje y sal: lo empujas delante de ti (**Q** lo suelta; **E** junto a él lo agarra otra vez). Al entrar en la nave con él cerca, se guarda solo; si lo dejas lejos no podrás despegar.
- **Recolectar** (**E** mirando la planta, con el carrito a menos de ~30 m): **talar árboles** (madera), **extraer minerales y cristales**, recoger **hongos, flores y hierbas**, y **recoger criaturas** (las abatidas, o las pequeñas y dóciles que puedas alcanzar). Las plantas recogidas desaparecen del mundo. Cada pieza pesa; la capacidad es 60. El contenido se ve sobre la caja del carrito. **C** abre la carga y los créditos.
- **Comerciar**: habla (**T**) con un aldeano → **Comerciar (carrito)** (o escribe «comerciar»). El carrito debe estar a su lado. Lo que traes de **otros planetas** se paga mucho más que lo del propio planeta, y cada oficio necesita cosas distintas (herreros: minerales; tejedores: flores…); los comerciantes compran de todo. Vender mucho de lo mismo satura el precio. También puedes **comprar productos locales** para revenderlos en otro mundo, o comprar **regalos** (20 ¢). Los niños no comercian.
- **No todos quieren comerciar**: más o menos la mitad (casi todos los comerciantes; pocos guerreros, guardias o gruñones) y los demás se niegan. Cada aldeano hace **un único trato, de una sola pieza** (venderte una o comprarte una, o un regalo): después ya no cambia nada más.
- **Pedidos especiales**: algunos aldeanos buscan **una pieza concreta de otro planeta** (p. ej. «Roca mineral de Kharak-Dûn») y la pagan unas 5 veces su valor. Te lo cuentan al pedir comerciar y lo ves en la cabecera del panel, que marca ⭐ la pieza que buscan.
- **Dificultad = valor**: cada elemento vale según lo difícil que es conseguirlo (escasez en el planeta, tamaño, peligro, tipo de criatura); el panel y el aviso al apuntar muestran estrellas y precio.
- **Reservas protegidas** (5 planetas: **Sylvaria, Thalassia, Mycelia, Lumina y Borealis**): su flora y su fauna están protegidas por el Consejo. Recogerlas es un **delito** (sube tu búsqueda ★ y consta en el juicio como expolio) pero valen ×8, una fortuna. En ellas los aldeanos no venden productos locales.
- **Créditos siempre visibles** arriba a la izquierda (parpadean en verde/rojo al ganar o perder).
- La carga y los créditos se guardan en las partidas (el carrito vuelve guardado en la esclusa al cargar). Las plantas recogidas se regeneran al volver a entrar en el planeta.

## Casco (información en pantalla)
Los textos de la pantalla (nombre del planeta y hora, integridad y calor del arma, quién habla/subtítulos, marcadores de planetas, nivel de búsqueda) son parte del casco: **solo se ven con el traje puesto**. Sin traje solo ves tus créditos, los avisos y los mensajes de interacción.

## La Nave del Consejo Intergaláctico y la ley
- **La nave**: un acorazado-ciudad de 5,4 km (ciudadela dorada, anillo habitacional, 11 motores, flota de escolta) flota cerca del punto de partida. Acércate a su **bahía de atraque** (luces de guía bajo la proa), pulsa **ENTER** y el piloto automático te mete en el hangar. También sale en el **mapa (M)** y en el hiperviaje.
- **A bordo (17 salas)**: Hangar, Gran Avenida, **Tribunal Supremo** (jurado de 144 aliens, escenario gigante y trono del Gran Emperador), Sala del Emperador, Puente de mando, Observatorio, **Cárcel Gigante**, Comedor, Sala de recreación (barra, máquinas arcade, holo-ajedrez), Habitaciones (camarote de invitados), Jardín botánico, Enfermería, Reactor, Biblioteca (tu **expediente** en el terminal), Mercado, Cuartel y Armería. Habla con la gente (E / T), cura tu salud, juega al arcade, recoge obsequios…
- **El juicio**: al entrar en el Tribunal se abre la sesión: juzgan a **dos criminales** (cargos, votación del jurado, sentencia) y luego **a ti** (si te **detienen**, en cambio, eres **el primero y el único** en ser juzgado ese día): el fiscal lee los planetas que atacaste, los muertos, las huidas, los ataques a soldados… y lo que hiciste bien (regalos, paces, tripulantes). Si hay cargos eliges tu defensa (1/2/3). Veredictos: **inocente** (residente honorario: vives a bordo cuanto quieras), **amonestación** o **culpable → Cárcel Gigante**.
- **Prisión y fuga**: los soldados te escoltan a la celda. Si te resistes (P y clic) **te conviertes en fugitivo**: mata o esquiva a los escoltas, corre por la Gran Avenida al **hangar**, sube a tu nave y despega. En la celda no se "cumple la condena": el terminal (E) abre un **recurso de revisión** con tres pruebas de lógica (las dos puertas, el cerrajero, una serie numérica). Si las resuelves, la condena se anula y tu expediente queda limpio; si fallas, reintentas con pistas.
- **Nivel de búsqueda (★)**: matar aldeanos, atacar aldeas, amenazar, incitar, huir de los guardias o dañar soldados del Consejo suben tu nivel. ★★ las bases te detienen; ★★★ te persiguen **naves del Consejo** (un **hiperviaje** las pierde de vista, pero te siguen buscando) y llegan **escuadras** a los planetas; ★★★★★ eres fugitivo (no se enfría).
- **Amonestación = multa**: el veredicto de amonestación cuesta créditos (según la gravedad; si no te alcanza, te embargan mercancía del carrito).
- **Soldados con lanza**: los soldados y oficiales del Consejo ya no disparan: corren hacia ti y hacen daño solo cuerpo a cuerpo con la lanza (corres más rápido que ellos).
- **Bases del Consejo**: junto a cada aldea hay una base (muro, torres, cúpula de mando, soldados). Desenfundar el arma cerca te avisa y luego te ataca; en la cúpula puedes entregarte (E).
- Las ranuras de guardado incluyen tu expediente, tu estado de residente/preso y tus antecedentes.

## Guardar y cargar partidas
- **ESC → Partidas**: 3 ranuras de guardado manual (Guardar / Cargar / Borrar) más un **autoguardado** cada 90 s.
- En el menú principal, **Cargar partida** abre la misma lista.
- Se guarda: dónde estás (espacio, planeta, Liminal Space o dimensión), la nave (en vuelo o aterrizada), tu posición, traje, salud, linterna, mundos visitados y permisos de las entidades.
- No se guarda el estado de los habitantes/animales (se regeneran) ni el paseo espacial: si guardas flotando fuera, al cargar apareces dentro de la nave. No se puede guardar durante transiciones, aterrizaje/despegue o hiper viaje.
- Las partidas se almacenan en el navegador (localStorage), en el mismo equipo y navegador.

## Cómo se juega
1. Camina a la Cabina (puerta al frente de la Sala de estar), abre con **E** y siéntate en el asiento del piloto.
2. Apunta a un planeta y acércate: la pantalla de la nave pregunta **¿Quieres entrar en …?** (ENTER = sí, N = no; si dices no, la nave no se acerca más).
3. Dentro del planeta, vuela bajo y pulsa **F** sobre suelo firme. Para salir: ponte el traje (Habitación) y cruza la Esclusa.
4. Cada aldea tiene habitantes con personalidad y rutina diaria (duermen, trabajan, almuerzan en la plaza…).
5. Cruza el borde del espacio conocido → **Liminal Space**: pide permiso a las 4 entidades (Atheron, Khaelith, Zephyra, Omnis) para abrir las 4 dimensiones.

## IA de los personajes
Funciona sin internet con un motor local (intenciones + personalidad + conocimiento limitado a su mundo). Opcional: en **Pausa → Clave API de Claude** puedes pegar tu clave para conversaciones libres (la clave solo se guarda en tu navegador).

## Depuración
`index.html#auto,nofade,planet=aurelia,out,weapon` salta directamente a un planeta (ver `debugRun` en `js/main.js`).
Para la nave del Consejo: `#auto,nofade,council,ctp=0/-345/0/0.18` (entra y se teletransporta a una sala: x/z/yaw/pitch), `crimes=3/2/1/2/1/60` (muertes/aldeas Ignis/Kharak/huidas/amenazas/calor), `wanted=0..5`, `trialauto=1,trial` (juicio automático), `sim=N` (avanza N ticks de 0,1 s sin renderizar), `lawlog`, `tobase` (junto a una base del Consejo), `dockapproach=2800` + `press=Enter` (atraque), `spawnp=3`, `squad=3`.

## Bestiario (creatures.html)
- Abre **creatures.html** en el navegador (es independiente del juego): visor 3D con las 46 especies de criaturas, agrupadas **por mundo** (23 planetas y 3 dimensiones) o en una lista de **todas las especies**, y una pestaña **Personas** con los aldeanos de cada mundo (elige rol: adulto, niño, anciano, guardia, guerrero, comerciante) y la gente del Consejo (**Gran Emperador**, soldado con lanza, oficial, visir, civil y preso), con poses (caminar, hablar, trabajar, asustado, apuntar, atacar, celebrar). Arrastra para girar, rueda para zoom, clic derecho/Shift para desplazar, ◀ ▶ o flechas para cambiar de criatura. Puedes cambiar color, tamaño y brillo, pedir otra variación y pausar la animación. Usa el mismo código de js/life.js, así que lo que ves es lo que sale en el juego.


## Clan Sertitniev (enemigo del Consejo) — contenido
- **Quiénes son**: clan guerrero errante, en guerra con el Consejo. Todo lo del Consejo, pero distinto: hierro oscuro, óxido naranja, cuero, pieles, huesos y cuernos, hogueras en vez de oro y luces azules. Jefe: **Radomir Sertitniev**.
- **La Fortaleza Sertitniev (nave)**: a ~16 km del origen (hacia +X/+Z; sale en el mapa M con punto naranja). Casco remachado y oxidado hecho de cascos robados (con placas doradas y azules del Consejo soldadas de trofeo), dos **colmillos gigantes** en la proa, **fauces** como hangar (con dientes y campo de fuerza rojo), fortaleza central con empalizada y torres, 8 chimeneas con humo, arpones en los flancos, 10 motores de brasas, hangares laterales, flota de **saqueadores** y **drakkars de guerra**. Se aproxima a las fauces como al Consejo: aparece el aviso «¿ENTRAR EN LAS FAUCES DEL CLAN SERTITNIEV?» (ENTER) y el atraque es automático.
- **Interior (17 salas, trazado en estrella)**: Fauces (hangar) → **Plaza de las Hogueras** (centro). Ala oeste: La Forja, Cantina «El Colmillo», Hachería y Armería, Sala de Motores · Caldera, Barracones, Enfermería de campaña. Ala este: Arena de los Duelos, Mercado Negro, Jaulas de Cautivos (soldados del Consejo capturados), Cámara de Cultivos. Eje norte: Pasillo de los Antepasados → **Salón del Jefe** (trono de astas) → Sala de Guerra, Sala de Trofeos y Puente de Mando. Con gente que habla (E/T), interacciones de ambiente y estandartes con el emblema del Clan (aro de colmillos con tres garras). El hangar se sale con la escotilla como en el Consejo.
- **Gente**: guerreros (casco con cuernos, hacha y escudo redondo), capitanes (cuernos largos, capa roja, sable), el Jefe (coloso con corona de astas y hacha enorme), herreros, civiles y exiliados de otras razas, y cautivos del Consejo. Modelos en `life.js`, generadores en `clan_npc.js`.
- **Campamentos en los planetas**: en los planetas del Clan (y en los frentes de guerra) cada aldea tiene un campamento del Clan a 150-230 m: empalizada de troncos con pinchos, tótem-puerta con cráneos, hoguera central, casa larga, tiendas de piel, torres de vigía, yunque y un saqueador posado, con guerreros que patrullan, un capitán, un herrero y civiles (se les puede hablar).
- **Bestiario (creatures.html)**: pestaña Personas → «Clan Sertitniev».
- Archivos: `clan_npc.js`, `clan_int.js` (marco, tema y trazado), `clan_rooms1/2/3.js` (salas), `clan_ext.js` (nave en el espacio), `clan_base.js` (campamentos). Pruebas: `#auto,clan,ctp=<sala>/<x>/<z>/<yaw>/<pitch>`, `#auto,seat,clview=x/y/z`, `#auto,planet=aurelia,tocamp=34`.
- Las mecánicas (guerra, bandos, batallas, mercado negro) están en la sección siguiente.

## La guerra: Consejo contra Clan Sertitniev
- **Quién manda en cada planeta** (ver el diario con **J** o el aro del mapa): al principio 12 son del Consejo (incluidas las reservas protegidas), 5 del Clan (**Ignis, Ferrum, Pyros, Gravitas, Umbra-7, Kharak**) y 6 están **en guerra** (**Vespera, Gemina, Aurelia, Crystallis, Harmonia, Zefiria**). En un planeta del **Consejo** hay una base en cada aldea; en uno del **Clan** esas bases desaparecen y cada aldea tiene un campamento del Clan (sus sedes); allí el Consejo no despliega escuadras. Cuando un bando gana la batalla de un planeta en guerra, **lo conquista** (al volver a entrar verás las sedes del nuevo dueño). Cada cierto tiempo hay nuevas ofensivas que abren frentes en otros planetas.
- **Las batallas** (planetas en guerra): se libran **donde apareces en el planeta** y duran **4 minutos** (gana quien se quede sin bajas, tome la puerta enemiga o conserve más fuerzas al acabar el tiempo; el temporizador sale arriba). Ganarla conquista el planeta. Dos ejércitos de hasta 28 combatientes simultáneos por bando, con reservas (barras de bajas arriba): **lanceros, jabalineros y centuriones con estandarte** del Consejo contra **guerreros, lanzahachas, berserkers y capitanes con estandarte** del Clan. Los lanceros y guerreros chocan (con paradas y chispas), los jabalineros y lanzahachas lanzan proyectiles en parábola, los berserkers se enfurecen al quedar malheridos. Del cielo: **cazas** del Consejo y **saqueadores** del Clan (se persiguen, se derriban y ametrallan el campo), una **fragata** y un **drakkar** que bombardean con obuses (cráteres, humo y esquirlas; derribarlos hunde la moral del enemigo y estalla al caer), y **transportes** que aterrizan y descargan refuerzos. Se gana dejando sin bajas al enemigo o **tomando su puerta**. Cuernos de guerra, gritos de combate y ruido de acero según te acercas.
- **Elegir qué manejar**: al empezar cada batalla (si estás alistado) eliges **a pie** o **nave de guerra**; la nave despega al instante desde tu puesto de mando. **La batalla escala por fases**: a los 50 s oleada aérea (más cazas), a los 100 s entran un **Coloso acorazado** y un **Ogro de guerra** (unidades gigantes), a los 170 s **carga final** (todos más rápidos y obuses más frecuentes), y cada 30-45 s un **bombardeo en alfombra** de cazas sobre el enemigo. Los cazas dejan estela de humo.
- **Ir a la guerra**: al jurar lealtad se lanza una **cinemática 3D de ~23 s** distinta para cada bando (flota del Consejo con fragata y cazas / horda del Clan con drakkar y saqueadores: la flota cruza el espacio, la bodega de tropas con los soldados, entrada en la atmósfera entre fuego y vuelo rasante sobre el campo de batalla; clic o Espacio para saltarla) y desembarcas en el frente de un planeta en guerra. En el puesto de mando de tu bando hay una **nave de guerra** (caza de asalto del Consejo / saqueador del Clan) que puedes abordar con E: vuela ×1,6 más rápido, dispara más fuerte y recibe la mitad de daño (la cabina sigue siendo la de tu nave).
- **Alistarte**: habla con el **sargento del cuartel del Consejo** (su nave; también la mesa del cuartel), con el **Jefe Radomir** o la mesa de la Sala de Guerra del Clan, o con el **capitán de reclutamiento** que hay en cada frente (y con los oficiales/capitanes de bases y campamentos). La decisión es **definitiva**. Ganas rango (Recluta→Comandante / Cachorro→Jarl de Guerra) con puntos de guerra, cobras por cada enemigo abatido (y más por derribar naves; mucho más por una fragata o un drakkar) y una paga de victoria si participas; si caes en el frente los tuyos te recogen (pierdes el 10 % del dinero) en vez de acabar en la cárcel. Sin bando, ambos ejércitos te ignoran (pero si les disparas, ese bando te ataca un rato).
- **Fugitivo en el otro bando**: con el **Clan** serás FUGITIVO del Consejo (nivel de búsqueda máximo: cazas, escuadras, alarma en su nave; los planetas del Clan son tu refugio). Con el **Consejo** recibes amnistía, pero eres **buscado por el Clan**: sus saqueadores te persiguen en el espacio (hiperviaje para despistarlos), las fauces de su fortaleza están cerradas, y sus campamentos y combatientes te atacan. Tus aliados no sufren tu fuego.
- **Mercado negro del Clan** (fortaleza, ala este): en el **hangar de las Fauces** saca el **carrito** (en tu nave, esclusa → E junto a él, sal con el traje), empújalo hasta el mercado y habla con un mercader (o E junto a la hoguera). Se vende sin impuestos (la mercancía robada de **reservas protegidas** paga a precio de oro) y se **trueca la mercancía de reserva por cascos especiales** (nunca por monedas): **Colmillo** (-30 % daño), **Ojo de Cuervo** (radar táctico), **de Brasa** (inmune a la lava), **Sombra** (la búsqueda se enfría y los perseguidores tardan el doble) y el **Casco del Jefe** (todo junto; rango Rompehuesos), más **bodega reforzada** (+40 de carga), **inhibidor de rastreo**, **cuerno de guerra** (cinco berserkers a tu lado en batalla) y **botiquín**. El equipo se gestiona con **J**.
- Archivos: war.js (bandos, planetas, alistarse, fugitivo, perseguidores, diario, guardado), war_battle.js (batallas), war_market.js (mercado y equipo). Pruebas: #auto,nofade,planet=aurelia,battle=<dx>/<dz>/0/<yaw>,sim=300,bstat (te coloca en la batalla más cercana; clash=16/2, view=x/alto/z, kill=3, fast=council, lander=clan), war=clan|council|none, wstat=<planeta>/<clan|council|war>, wlist, wgear=colmillo/items, wmodal=journal|clan|council, whunt=2, y en el Clan clan,cartout,wprot=12,ctp=mercado/70/-92/0/0,wmarket,wbuy=<id>.

## El robot R0-BOT: compañero de armas

Pulsa **B** (fuera de la nave) para dar órdenes al robot:

- **Fuego de apoyo** (activado por defecto; se apaga en el mismo panel): el robot gira hacia el enemigo y le dispara con un cañón de pulso (15 de daño cada ~0,5 s, alcance 62 m). Ataca a criaturas hostiles, guardias/guerreros que te persiguen y, en las batallas, **solo al bando enemigo** del tuyo (sin bando, solo a quien te ataque). Si apuntas con el arma elige al enemigo más cercano a tu mira. Sus bajas cuentan para los tickets de la batalla y para tus abatidos, pero no pagan monedas ni puntos.
- **Llévame a la nave**: el robot te agarra y te vuela en arco hasta la escotilla de la nave aterrizada (2,6–10 s según la distancia; eres invulnerable durante el vuelo). **Llévame y entra** además te mete en la nave. No funciona sin nave aterrizada en ese mundo, ni a bordo de una nave de guerra.

Código: `js/robot_ai.js` (envuelve `Bot.update`). Pruebas: `rland` (aterriza sin esperar), `rfar=80`, `rcarry`, `rcarryin`, `rsupport`, `rpanel`, `rstat`.

## La batalla final

Cuando se han resuelto los **6 frentes iniciales** (Aurelia, Crystallis, Vespera, Gemina, Zefiria y Harmonia; gane quien gane), el Consejo y el Clan juegan la guerra en una **batalla final** en uno de esos planetas (la elige el juego; el diario **J** lo indica y el contador «Frentes resueltos n/6» muestra el avance). Desde ese momento no hay más ofensivas.

- **El doble** de soldados (formación y tope de 68 por bando), de naves (2 capitales por bando, el doble de cazas, transportes con 14 tropas y más frecuentes) y de tickets; **cuatro colosos por bando** (en la fase de colosos) y 6 min de duración.
- **Los jefes** (Emperador Valerius, Yelena Hacha Doble) bajan al campo con su **guardia** (8 guardias imperiales / 8 huscarls que no se separan de ellos). Se buscan entre sí; **todo el ejército acude** a defenderlos en cuanto alguien se acerca a menos de 38 m. **Matar al jefe enemigo gana la guerra al instante** (y perder el tuyo la pierde). La barra de vida de ambos sale bajo el marcador.
- **Empieza con una cinemática épica** (`G.warCine.playFinal`, ~29 s, saltable): las dos flotas cañoneándose sobre el planeta, vuelo rasante sobre los ejércitos y colosos, primeros planos de los dos jefes con su guardia y la carga. Se reproduce al enlistarte/desplegarte a la final, o al llegar cerca de la batalla si fuiste por tu cuenta.
- Al acabar: pantalla «FIN DE LA GUERRA», botín de **+2500 ¢** y 60 puntos de guerra si luchaste en el bando vencedor, y todos los mundos no protegidos pasan al vencedor. Si gana el Consejo, el Clan deja de perseguirte.

Pruebas: `wfinal=aurelia/1` (abre la final; `/1` omite la cinemática), `wfought=aurelia` (marca como resueltos todos los frentes menos uno), `wfcine=t` (cinemática congelada en t segundos; en headless sale a veces el fotograma anterior), `bboss`, `bkillboss=council|clan`.

## Vehículos de guerra nuevos (todas las batallas)

- **Tanque Aegis (Consejo) / Mamut de guerra (Clan)**: vehículo terrestre (560–640 de vida). Avanza hacia el enemigo más cercano, cañonea con obuses de área (75 de daño) y ametralla a corta distancia (también a ti si eres su enemigo). Al caer arde unos segundos. Hasta 2 por bando (5 en la final). Tu arma, la nave y las bombas lo dañan; pagan 70 ¢.
- **Bombardero Halcón (Consejo) / Quebrantacielos (Clan)**: aeronave lenta (260 de vida) que hace pasadas sobre el grueso enemigo soltando 9 bombas (85 de daño, área 7,5 m) y vuelve a por otra. No lleva cañones: se le derriba con el arma, la nave o los cazas. Pagan 50 ¢.

### Extras de la batalla final (6 min)
Fases más lentas (×1,5) con **oleada de bombarderos** (2:00), **Titanes** (hp 2400–2600, 6 m; 3:10), **última carga** (14 soldados + transportes + tanques por bando; 4:15), bombardeos aéreos dobles cada 13–20 s, relámpagos y temblores, tambores y cuernos de guerra, y **furia del jefe** al bajar del 35 % de vida (su ejército va ×1,2). Los tickets no deciden la final antes de los 5 min: solo cae un jefe o se agota el tiempo.

Pruebas: `bveh` (cuenta vehículos), `bt=seg` (salta el reloj), `btank`, `bbomb`.

## Dificultad y duración (todas las batallas)

Las batallas duran hasta **6 min** (la final, 7) y **ninguna se decide antes de los 5:00** de combate: hasta entonces los tickets no bajan de 20 y, en la final, si cae un jefe su ejército sigue luchando y la batalla se resuelve a los 5:00 (gana el bando cuyo jefe sigue vivo). El bando enemigo al tuyo es más duro: +25 % de vida y tickets, +20 % de daño, refuerzos un 30 % más rápidos y un tanque/bombardero extra. (El truco 2014 sigue ganándola al instante.)

## La ley del Clan y la Jefatura (js/clan_chief.js)

**Matar a uno del Clan en su fortaleza.** Al primer golpe suena la alarma y los guerreros y capitanes cercanos (70 m) te atacan. Si matas a alguien:
- **No te dejan volver a entrar** (para siempre): las Fauces se sellan, nadie del Clan te alista y los campamentos te reciben con hachas.
- **Si te atrapan** (un guerrero te agarra durante un par de segundos, o caes en combate durante la alarma) te llevan al **asado del Salón del Jefe**: escena de ~16 s con la fortaleza coreando «¡Al asado!», las llamas, y despiertas en tu nave fuera de las Fauces con el 40 % del dinero menos.
- Si escapas a la nave, la alarma se apaga a los 150 s, pero el destierro sigue.

**Matar al Jefe (Radomir).** Ahora se le puede atacar (450 de vida, hacha pesada, y los guerreros cercanos lo defienden). Al caer, el perdón es automático: el destierro se borra, **toda la fortaleza se arrodilla** ante ti y la Capitana Yelena Hacha Doble te pide elegir tu nombre de Jefe: **el Cruel** (más respeto, menos moral), **el Justo** (más moral) o **el Glorioso** (guerra y tesoro, pero provisiones justas). Te hacen Jefe del Clan (+1500/2400 ¢, rango máximo, alistado en el Clan y fugitivo del Consejo). Radomir desaparece del trono y desde ahora todos te saludan como Jefe y se arrodillan al pasar cerca.

**Ser Jefe (tecla K, o el trono del Salón del Jefe).** Panel «Trono del Jefe» con cuatro indicadores (moral, respeto, provisiones, hierro) y cinco pestañas:
- **Audiencia:** tus vasallos te traen problemas (cada 2-3 min; ~25 distintos: peleas entre habitantes, ejecuciones, el prisionero del Consejo, desertores, reparto de comida…) y eliges entre **dos opciones**. Cada opción tiene consecuencias distintas. Si un indicador llega a 0 estalla una crisis (hambre, motín…).
- **Naves:** asignas a cada una de las 5 naves de la flota una tarea (guerra, cultivo, forja, saqueo, patrulla). Cada jornada (90 s) rinde provisiones, hierro, monedas o respeto.
- **Guerra:** eliges la **estrategia** (muro de escudos, asalto frontal, guerrilla: bonus de fuerzas del Clan en todas las batallas, que además suben con las naves de guerra, el respeto y la moral) y puedes **ordenar una ofensiva** sobre un mundo del Consejo.
- **Decretos:** banquete, doblar la guardia, leva (próxima batalla +10 %), repartir botín, tributo, duelos.
- **Crónica:** tus últimas decisiones.
Todo se guarda con la partida. En el diario (J) aparece la sección de jefatura (o «proscrito» si estás desterrado).

## El trono del Consejo, la corte y los lujos (council_chief.js, court_luxury.js)

**Cómo llegar a Emperador del Consejo** (distinto del Clan: aquí no basta con matar):
1. **Gana tu juicio.** Si en el Tribunal el veredicto es **INOCENTE**, el Gran Emperador te nombra su **sucesor** (queda anotado en el diario J).
2. **Convence a un soldado** de la nave (E para hablarle) de que acabe con el Emperador: **soborno** (500 ¢, 90 %), **ambición** (mejora con tus buenas obras: paz, encargos, regalos) o **chantaje** (45 %). Si falla, el soldado te delata y toda la nave se alza contra ti (búsqueda y alarma).
3. El soldado cumple: **el Emperador muere**, un velo de luto cubre su trono, la corte se arrodilla y eliges tu título: **el Sabio**, **el Severo** o **el Magnífico**. Quedas como Emperador (amnistía total, el Consejo ya no te persigue, tesoro de 3000-4500 ¢). Un aliado del Clan no recibe la oferta.

**Gobernar el Consejo (K).** Mismo panel que el Jefe del Clan, con textos del Consejo (Concordia, Autoridad, Suministros, Flota; la flota de 5 naves del Consejo; estrategias Escudo de la Ley / Golpe quirúrgico / Guerra económica; decretos; ofensivas sobre mundos del Clan). La diferencia: junto a los problemas de siempre te llegan **JUICIOS**: el acusado, los cargos, lo que dicen Fiscalía y Defensa y cómo se inclina el jurado de 144. **Tú votas culpable o inocente**: acertar suma concordia y autoridad; condenar a un inocente o absolver a un culpable las resta; anular al jurado te da autoridad… y quita concordia. Los bonus de estrategia, naves, moral y autoridad se aplican también a las batallas del Consejo.

**Trono, corte y lujos (en los dos bandos).** Si eres Jefe o Emperador, junto al trono (Salón del Jefe / Sala del Emperador) aparece «Sentarte en el trono» (E). Sentado ves la corte (cortesanos, bufón, músicos o bardos y guardias que pasean y te adulan; todos se arrodillan si te acercas) y con E abres el **menú de lujos**; W/A/S/D te levanta. El Clan tiene **8 lujos** de hierro y fuego (asado, gaitas, combates, baño de pieles, cacería, tributos, estatua, bardo). El Consejo tiene **16**: banquete de nueve platos, orquesta, bailarines del Anillo Estelar, balneario de gravedad cero, sommelier galáctico, masaje de cuatro manos, planetario privado, galería de arte requisado, regata de naves nobles, fuegos artificiales, sastre imperial, jardines colgantes, bufones, criostasis de belleza, carruaje volador y corona de platino. Cada lujo cuesta (o rinde) monedas, sube o baja los indicadores, a veces te cura del todo y tiene su enfriamiento.

## Las audiencias como charla (chief_talk.js)
Como Jefe o Emperador, los problemas ya no aparecen solo en un panel: **te los trae un vasallo hablando**, con la misma caja de diálogo que los aldeanos.
- Si estás en tu fortaleza / en la nave del Consejo, un cortesano **se acerca andando**, te saluda y te cuenta el asunto (o el juicio). Las **dos opciones aparecen como respuestas**; el vasallo reacciona y te dice qué cambia. Puedes pedir «que pase el siguiente», retirarlo o abrir el panel.
- Si estás lejos (espacio u otro mundo), te llama el **consejero por el comunicador** al pulsar **K**.
- **K** con audiencias pendientes las atiende hablando; sin audiencias abre el panel de gobierno. Esc te despide (la audiencia sigue pendiente; no te molestan de nuevo hasta pasados 45 s).

**Estrado del trono transitable (todos, sin ser Jefe ni Emperador).** En el Salón del Jefe (Clan) y en la Sala del Emperador (Consejo) el estrado ya no es un bloque sólido: se sube por sus escalones / rampa hasta el trono y puedes pasear por la zona del trono. Solo el sillón sigue siendo sólido. Sentarte y los lujos siguen reservados al Jefe o Emperador.

**El consejero junto al trono.** Si eres Jefe o Emperador, un consejero (Bjorn el Cano en el Clan, Lord Vexil en el Consejo) está de pie al lado del trono. Es él quien te trae las audiencias: viene andando hasta ti, te presenta al vasallo y vuelve a su puesto. Si hablas con él y no hay asuntos, te ofrece repasar la guerra. Por el comunicador (tecla K desde lejos) también es su voz.

**Ir a la guerra (panel de gobierno, K → GUERRA).** Eliges uno de los planetas con batalla abierta y envías a tus fuerzas (cuesta hierro 8 y provisiones 5). Tras ~150 s de juego te sale un informe de VICTORIA o DERROTA que cuenta como una batalla ganada o perdida en ese frente. Es al azar, pero la probabilidad (se muestra, 12-88 %) sube con tus naves en GUERRA, la estrategia, la moral, el respeto, el hierro y la leva. Código: clan_chief.js (winChance, expEnd).

**El Tribunal desde el trono (Consejo).** Siendo Emperador puedes subir por la escalinata del Tribunal Supremo, cruzar el escenario y subir la rampa del estrado hasta el Gran Trono (interactuar con E: «Sentarte en el trono del Tribunal Supremo»). Desde allí lo ves todo: jurado, heraldo, fiscal y podio. W/A/S/D te levanta. Las audiencias del Consejo se celebran como el juicio del jugador corriente (heraldo, fiscal, acusado que entra por la avenida, votación de las 144 lámparas), pero vistas desde tu trono, y **tú decides** (1 o 2): los juicios son veredicto culpable/inocente; los demás asuntos, una resolución con dos opciones. Si estás sentado y hay una audiencia pendiente, el Heraldo abre la sesión solo; con la tecla K te llevan al trono y se abre. El consejero te invita a presidir. Lejos de tu nave (espacio, otros mundos) las audiencias siguen siendo una charla por el comunicador. Código: js/court_bench.js.

## Banda sonora (js/soundtrack.js)
Tema principal "Despegue" en Re menor, 85 BPM, 4/4. Melodía Re4-La4-Sib4-La4-Fa4-Sol4-Mi4-Re4 sobre Dm - Sib - Gm - Asus4. Se reorquesta según dónde estés: menú (metales, arpegio, bajo y batería), planetas y nave (piano eléctrico o arpa con eco, sin batería), espacio (campanas lejanas), mundos oscuros (coro grave) y combate (130 BPM, bajo distorsionado, melodía staccato). El combate se activa solo en batallas de guerra, al recibir daño y con alarmas, y vuelve a la calma unos segundos después.

## Hipersoldado (js/hypersoldier.js)
Si el Consejo te condena a muerte (juicio con crímenes de sangre muy graves) o el Clan te quema en el asado, el bando contrario al que te mató te saca de la tumba y te reconstruye como hipersoldado. Pasas a su bando y todo el bando que te mató te teme: huye de ti y no se atreve a atacarte (en las batallas sus soldados ya no te escogen como objetivo).
- Resucitado por el Consejo → EXOARMADURA CENTINELA-X (blanco y cian): escudo grande, fusil de riel, pulso aturdidor, microdrones, MODO CENTINELA (X) e IMPACTO ORBITAL (I).
- Resucitado por el Clan → ARMADURA PIEL DE CENIZA (negra y roja): más vida, ametralladora de púas, lanzallamas, granada de magma, FURIA BERSERKER (X) y RUGIDO DE GUERRA (I).
- Común: -60 % / -68 % de daño recibido, velocidad ×1,4, salto ×2, fuerza ×3, sin daño por caída, propulsor dorsal (ESPACIO en el aire), golpe de fuerza (V), casco con brújula, radar, señalizadores, escáner de objetivo y visores (R): normal, térmico, nocturno y táctico.
- Teclas: U panel del traje (armas, sistemas, visor), Z cambiar arma, X modo de guerra, I habilidad, V golpe, R visor.


## Tráiler (MP4)
- **Grabarlo**: powershell -ExecutionPolicy Bypass -File trailer_grabar.ps1 (opcional -cada 4 guarda una captura de pantalla cada 4 s en 	railer_salida\frames para revisar). Abre Chrome a pantalla completa unos 2,5 min, **no toques el ratón ni el teclado**. Resultado: 	railer_salida\NINPHADORAH_trailer.mp4 (1080p, con la banda sonora). A veces Chrome falla al arrancar y el script reintenta a mano: vuelve a lanzarlo.
- **Cómo funciona**: js/trailer.js (index.html#auto,trailer) dirige tomas con cámara libre (paseo espacial en el espacio, el cuerpo del jugador en mundos e interiores), títulos en DOM y música forzada (G.score.forced), y Chrome graba la pestaña (getDisplayMedia con --auto-accept-this-tab-capture) + el audio del juego (MediaRecorder mp4).
- **Tomas**: espacio · nave del Consejo (exterior e interior: avenida y tribunal) · fortaleza del Clan (exterior, plaza y salón del Jefe) · batalla en Zefiria · resurrección del hipersoldado · hipersoldado en combate (los dos trajes) · logo.
- **Editar**: las tomas están en el array SHOTS de js/trailer.js (cada una es un shot('nombre', async () => {...})). G.runCmds([...]) ejecuta comandos de depuración del hash (planet=..., clash=..., etc.).

## Estilo retrofuturista de los años 60 y mejoras gráficas
- Estética Era Espacial / Googie / Supersónicos: crema, turquesa, naranja atómico, mostaza, rojo cohete. Tipografías Righteous + Josefin Sans.
- `css/retro.css` (activo con `body.retro`): paneles redondeados con borde crema y remaches, botones-píldora de cohete, HUD con barras redondeadas, título con logo naranja y sombra turquesa en relieve.
- `js/post.js`: uniform `retro` (0–1): película Technicolor (sombras turquesa, luces crema-naranja, saturación vibrante, negros velados, grano de celuloide, óptica sin aberración, más viñeta y bloom). `G.post.setRetro(v)`.
- `js/ui.js`: título con órbitas atómicas, «sputniks», destellos de estrella y franja de horizonte crema-naranja.
- Resolución dinámica (`G.post.dynRes`): pixel ratio entre 0,75 y ~1,5–2 según fps; se desactiva si el hash contiene `trailer`, `norender` o `dbg`. Anisotropía 8× en el suelo.
- Pausa → «Calidad gráfica» (Mínima/Baja/Media/Alta/Ultra: `G.post.QUALITY` + `G.post.setQuality`; ajusta resolución máxima, sombras, MSAA, bloom y distancia de dibujado), «Estética», «Mostrar FPS», intensidad y «Resolución dinámica» (todo se guarda; con hash `trailer|norender|dbg` la calidad no se aplica). Pruebas: `auto,uipause`, `auto,uihelp`.

- **Selector «Estética» en Pausa → Opciones** (UI.setStyle, js/ui.js; ya no hay teclas 1·2·3): original · años 60 (css/retro.css, body.retro) · 3 años 80 neón (css/retro80.css, body.r80). Se guarda en 
inpha_settings.style. Una pulsación suelta aplica a los 380 ms (no choca con claves 2014/1999); no actúa con menús, diálogos, juicio o mapa abiertos. Shader: uniform kind (0 = 60s, 1 = 80s). Pruebas: ukey=3, ustyle=N.

## Cabina inmersiva y cascos (js/cabin.js · js/visor.js · css/visor.css)
- **Pantalla en la esquina superior derecha de la cabina** (colgada del techo, orientada al piloto; al mirarla la cámara gira (Ship.lookYaw/lookPitch) y hace zoom a 40° de FOV para verla entera) (1280×720, 4 páginas: Navegación · Sistemas con plano vivo de la nave · Registro de a bordo · Carta estelar). Con un planeta delante muestra el **aviso de entrada** (planeta, distancia, botones ENTER = entrar / N = cancelar / M = mapa) `#prompt` DOM se oculta (`body.ceilPrompt`). **V** cambia de página; **mantener V** = mirar arriba.
- **Botonera de la consola** (mira un botón + E, también sentado): luces, alerta roja, pantalla, registro, escudos, holograma. Holograma del planeta cercano junto al asiento, 2 pantallas en la pared trasera, cables, LEDs. `Ship.lookPitch` (main.js) controla la inclinación de cabeza del piloto.
- **Casco de astronauta**: visor elíptico con bisel, vaho al respirar, arranque, HUD con inercia y curvatura (`body.visorOn`), panel de O₂/temperatura/gravedad/pulso, brújula, mensajes «tecleados».
- **Cascos de hipersoldado** (`#hsX` dentro de `#hsHud`): Consejo = cristal limpio, retícula circular, malla hexagonal; Clan = bisel agrietado, brasas, mira cuadrada. Ambos: estado del traje por zonas, bajas, flechas de amenaza, comunicaciones, etiqueta de visor (R) y efectos por visor.
- Pruebas: `seat,cablook,cabpage=N`, `seat,cabprompt=<planeta>`, `hvnoboot`, `hsset=council|clan`.

## Ephtor, la entidad cósmica (js/cosmic.js · js/cosmic_ui.js · css/cosmic.css)
**Cómo se consigue:** en el Liminal Space, habla (T) con cualquiera de las cuatro entidades y pídele permiso para ser una entidad (chip «Pido tu permiso para ser una entidad»). Te hace **tres preguntas** sacadas al azar de lo que el juego enseña (cuántas entidades, nombre de la nave, cuántos planetas, el Liminal Space, las dimensiones, R0-BOT, los anillos, quién es «El Que Ve / Sabe / Recuerda / Susurra»…). Un solo error y fallas (la próxima vez serán otras preguntas). Si aciertas las tres, ascensión: tu nombre cósmico es **EPHTOR**, se abren los cuatro permisos y aparece la insignia ✦ EPHTOR (arriba a la derecha). Funciona con y sin clave de Claude (el examen se resuelve en local).
**Atajo:** teclear **1983** (en cualquier momento de la partida) te convierte en Ephtor al instante.
**Sin nave ni robot:** al ascender te llevan al espacio y navegas **tú solo, fuera de la nave** (reutiliza el modo paseo espacial sin traje, K.fly): W A S D · ESPACIO subir · C bajar · SHIFT salto cósmico (×6) · ratón para mirar · M mapa e hiperviaje. La velocidad se adapta a la cercanía de los mundos (250 m/s junto a uno, hasta ~84 km/s en el vacío). Los mundos tienen su aviso «¿Quieres entrar?» (ENTER/N); dentro caminas sin nave ni casco. R0-BOT desaparece (sin voz, sin tecla B, sin charla) y no hay atraques en las naves del Consejo y del Clan. Todo se mantiene con invariantes por fotograma (invariants en cosmic.js), también al cargar una partida.
**Gigante:** en los mundos mides 60 veces lo normal (ojos a ~100 m): caminas por encima de casas y colinas a 170 m/s (SHIFT 700), ESPACIO/C suben y bajan, las aldeas parecen maquetas (K.walk). En el espacio tu cámara es tu cabeza y tu cuerpo, un ojo dorado de tres planetas con anillos, cuelga debajo de ti: mira hacia abajo para verlo.
**Encarnar:** en O → PODERES, el botón ☥ *Encarnar* de un planeta habitado te convierte en un campesino de ese mundo (nombre al azar, en una aldea): estatura normal, sin poderes, sin mapa ni hiperviaje, sin nave, robot ni armas, y la ley y los habitantes te tratan como a uno más. O → «Abandonar este cuerpo» te devuelve a ser Ephtor gigante. Se guarda con la partida (K.S.inc). Prueba: ephinc=aurelia.
**Tu forma:** un ojo con tres anillos de **3 planetas de diámetro** (radio 19 500; un planeta típico mide ~6 500). En el espacio rodea tu nave; el menú tiene «Contemplar mi forma» (cámara orbital con un planeta de referencia).
**Poderes (tecla O):**
- **PODERES** · *Explotar planeta* (explosión con onda expansiva y escombros; si estás en él, sales al espacio antes; no se puede apagar el frente de la batalla final) · *Explotar todas las naves a la vista* (flota del Consejo, perseguidores, saqueadores del Clan y barcos de guerra de una batalla; sin delito) · *Aniquilar vida* de un planeta (y repoblarlo) · *Modo fulminar* (clic = rayo sobre el habitante al que miras; Q sale) · *Fulminar a todos aquí*.
- **RELIGIÓN** · *Elegir profeta*: en un planeta remoto se elige uno al azar; si estás allí, miras a un habitante y haces clic. El profeta lleva un aura dorada y predica; la fe crece sola (~6 min hasta el 100 %), aparece un **monumento (ojo dorado sobre un pilar)** en las aldeas con fe ≥ 25 %, los habitantes hablan de Ephtor (chip «¿Qué es la religión de Ephtor?») y a partir del 35 % la fe salta al planeta habitado más cercano con un profeta nuevo. El mapa (M) muestra la fe de cada planeta.
- **CREACIONES** · **Forja** para *crear planetas* y *crear dimensiones* y personalizarlos después (✎): nombre, plantilla (selvático, oceánico, desértico, volcánico, helado, cristalino, fantasía, roca sin vida; las dimensiones añaden Éter y Abismo), tamaño, anillos, atmósfera, relieve (18 formas), altura, gravedad, duración del día u hora fija, océanos, lava, nubes, 4 colores de suelo, cielo, niebla, sol, 3 vegetaciones, 2 faunas (con «hostil»), arquitectura y habitantes (especie, estatura, colores, voz, túnica). Vista previa en vivo. Un planeta nuevo nace delante de tu nave y se puede visitar como cualquier otro; una dimensión nueva abre un portal exterior en el Liminal Space y aparece en M → DIMENSIONES.
**Técnica:** G.cosmic (K.S es el estado: scended, aith, destroyed, depop, planets, dims; se guarda en las partidas y se carga con importState). Los planetas creados entran en PLANETS/PLANET_BY_ID con custom:true y estado de guerra 
eutral; los destruidos salen de ambos (y de G.war.INITIAL) y se guardan en K.grave para poder resucitarlos al cargar otra partida. S.addPlanet/removePlanet (space.js), dims.addPortal (dims.js), G.shipWeap.annihilate (shipweap.js), gancho G.cosmic.depopulated en life.js y entityHook/npcHook en D.reply (dialogue.js). Ojo: las luces dinámicas nuevas recompilan todos los materiales; por eso los rayos usan sprites y el cuerpo de Ephtor no tiene luz.
Pruebas headless: ephcheat (teclea 1983), ephkeys=KeyW.ShiftLeft / ephkeysoff, ephenter, eph (ascender), ephmenu=poder|fe|crear, ephforge=planet/desierto|dim/eter + ephmake=Nombre, ephboom=thalassia, ephfaith=aurelia/60, ephsmite (+ sleep=1500), ephcine, ephquiz=ok|no, ephsay=Texto_con_guiones, ephcount, ephreset, ephinfo, ephdlg.

La estética predeterminada es la retrofuturista de los años 60 (G.settings.style = 1); styleV fuerza ese valor una sola vez en los navegadores que tenían otra guardada.
