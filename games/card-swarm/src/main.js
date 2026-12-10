/* main.js - Swarm Hand: núcleo, balance, entrada, bucle de paso fijo y render. Canvas 2D puro.
   Parámetros de depuración por URL: ?speed=4 (acelera el tiempo), ?god=1 (invulnerable), ?t=240 (empieza en el segundo indicado), ?perf=1 (medidor de frame-time, src/perf.js), ?seed=<n> (RNG sembrado de la simulacion), ?biome=cripta,
   familias v5 (src/families.js): ?fam=0 (roster legado) | ?fam=1 (fuerza familias) ?mat=1|0 (tabla de debilidades por material),
   ?pf=<n> (Puntos de Forja), ?give=, Tundra (P3): ?biome=tundra [&nobos=1 sin jefe, &ice=0 sin hielo, &cold=0 sin Frío, &softice=1 &lightstorm=1 accesibilidad] (src/tundra.js), ?len=, ?reset=1, ?dbg=1, jefes v4: ?boss=pastor|karceron|letea ?peligro=<n> ?phase= ?hp= ?hpcal= ?nointro=1 ?hand=, vista inclinada ?view=iso (src/view.js). Entrada táctil: toque = clic (al soltar), joystick flotante en la mitad izquierda, deslizar = cambiar pestaña. */
(function () {
  'use strict';
  var G = window.G = {};
  G.W = 960; G.H = 540;          // viewport (lienzo lógico). G.W puede ser 960-1200 con la pantalla ancha (T-F1-08, mobile.js fit()); G.H es siempre 540
  G.CW = 960; G.OX = 0; G.colOX = 0; G.colW = 0;   // (colOX / colW: desplazamiento y ancho reales mientras se dibuja dentro de G.column; 0 fuera)
                                 // T-F1-08: columna de menús (960 de ancho) centrada en el lienzo con el desplazamiento G.OX = (G.W - 960) / 2 (lo fija mobile.js fit())
  G.SW = 960;                    // T-F1-08: ancho FIJO de la ventana de juego (G.simCam). Las reglas de juego usan esta ventana, nunca G.W: el reto es el mismo en todos los teléfonos
  G.AW = 1440; G.AH = 810;       // arena (la cámara sigue al jugador)
  G.WALL = 28;                   // margen de pared
  G.STEP = 1000 / 60;            // paso fijo en ms
  G.RUN_LEN = 9 * 60000;         // duración prevista de la run (9:00); G.setLen() la cambia (7 / 9 / 10 min, selector de la Base o ?len=)
  G.BOSS_T = 7.5 * 60000;        // el Pastor aparece a los 7:30 (margen de 1:30 para matarlo); escala con la duración
  G.tk = 1;                      // factor de tiempo del director: 9 / minutos de la run. G.vt() = tiempo "virtual" en la escala de 9:00
  G.setLen = function (min) { G.RUN_LEN = min * 60000; G.BOSS_T = G.RUN_LEN * 7.5 / 9; G.tk = 9 / min; };
  G.runT = 0;                    // reloj de la RUN: se congela mientras el jefe vive (v4). G.time sigue corriendo (temporizadores, animaciones)
  G.vt = function () { return G.runT * G.tk; };

  function qnum(name, def) { var m = new RegExp('[?&]' + name + '=([\\d.]+)').exec(Dev.search); return m ? parseFloat(m[1]) : def; }
  G.speed = qnum('speed', 1); G.god = qnum('god', (navigator.webdriver ? 0 : 1)) > 0; /* TEMPORAL (pruebas del dueño): inmortal por defecto salvo bots; ?god=0 lo desactiva. Revertir este commit para quitarlo. */ G.t0 = qnum('t', 0) * 1000;
  // Jefes v4: ?boss=pastor salta a la pelea, ?peligro=<n> (1-5), ?phase=2|3, ?hp=0.3, ?nointro=1, ?hand=spark:3,ember:2 (mano de prueba)
  G.bossUrl = (/[?&]boss=(\w+)/.exec(Dev.search) || [])[1] || null; G.peligro = qnum('peligro', 1);
  // J3: ?hunt=<jefe> arranca una cacería (sin hordas, 6 ofertas de preparación), ?practice=1 la modalidad PRACTICAR (con ?hunt= o ?boss=), ?prep=0 salta las 6 ofertas, ?zoom=0.9 zoom de combate opcional
  G.huntUrl = (/[?&]hunt=(\w+)/.exec(Dev.search) || [])[1] || null; G.practiceUrl = qnum('practice', 0) > 0; G.noPrep = qnum('prep', 1) === 0;
  G.peligroUrl = /[?&]peligro=/.test(Dev.search); G.combatZoom = qnum('zoom', 0) || 0; G.mode = 'run';   // G.mode: 'run' | 'hunt' | 'practice'
  G.pelx = (/[?&]pelx=([\w.:,]+)/.exec(Dev.search) || [])[1] || null;   // ?pelx=hp:1.1,dmg3:1.05,tele:1 sobrescribe la tabla de Peligro (calibración; sufijo = solo ese nivel)
  G.dbgHpCal = qnum('hpcal', 0); G.dbgPhase = qnum('phase', 0); G.dbgHp = qnum('hp', 0); G.nointro = G.nointroUrl = qnum('nointro', 0) > 0;

  // ---------------------------------------------------------------- Balance (único objeto)
  G.B = {
    player: { hp: 100, speed: 190, r: 10, invuln: 600, kb: 60, pickup: 60, pickup1: qnum('pk1', 60), heartP: 0.02, heal: 12 },
    anchorSlots: 1,  // FUSION: 1 carta ancla (2 con el nodo del tronco)                // cartas ancla con las que parte la expedición (de 5 slots); cambiar a 3 es trivial
    // maxAlive = tope simultáneo por tipo; elite = lo genera el director en un instante fijo (no por presupuesto)
    enemy: {
      worm:    { hp: 14,  spd: 70, dmg: 6,  r: 10, cost: 1, from: 0,      w: 55, spr: 'worm',    xp: 1, ash: 1, maxAlive: 40 },
      archer:  { hp: 10,  spd: 60, dmg: 8,  r: 11, cost: 3, from: 45000,  w: 20, spr: 'archer',  xp: 2, ash: 1, maxAlive: 10 },
      fanner:  { hp: 16,  spd: 55, dmg: 6,  r: 11, cost: 4, from: 90000,  w: 14, spr: 'enemy_fanner',  xp: 3, ash: 1, maxAlive: 8 },
      boar:    { hp: 45,  spd: 55, dmg: 14, r: 15, cost: 5, from: 120000, w: 10, spr: 'boar',    xp: 4, ash: 3, maxAlive: 8 },
      shield:  { hp: 40,  spd: 48, dmg: 10, r: 13, cost: 5, from: 165000, w: 9,  spr: 'enemy_shield',  xp: 5, ash: 3, maxAlive: 6 },
      bomb:    { hp: 8,   spd: 105, dmg: 20, r: 10, cost: 2, from: 210000, w: 10, spr: 'bomb',    xp: 2, ash: 1, maxAlive: 8 },
      moth:    { hp: 14,  spd: 80, dmg: 5,  r: 10, cost: 4, from: 240000, w: 10, spr: 'enemy_moth',    xp: 3, ash: 1, maxAlive: 5 },
      sower:   { hp: 22,  spd: 45, dmg: 6,  r: 12, cost: 5, from: 270000, w: 7,  spr: 'enemy_sower',   xp: 5, ash: 3, maxAlive: 3 },
      blinker: { hp: 18,  spd: 65, dmg: 16, r: 11, cost: 6, from: 315000, w: 7,  spr: 'enemy_blinker', xp: 6, ash: 3, maxAlive: 4 },
      scorcher:{ hp: 30,  spd: 60, dmg: 12, r: 12, cost: 6, from: 360000, w: 6,  spr: 'enemy_scorcher',xp: 6, ash: 3, maxAlive: 3 },
      warlock: { hp: 30,  spd: 50, dmg: 0,  r: 13, cost: 8, from: 405000, w: 5,  spr: 'warlock', xp: 6, ash: 5, maxAlive: 2 },
      // Monstruos NUEVOS de las familias v5 (famOnly: solo existen en la `use` de su bioma; sin familia activa el director nunca los elige). Ver families.js / enemies.js
      dog:        { hp: 24,  spd: 125, dmg: 8, r: 12, cost: 5, from: 165000, w: 8, spr: 'enemy_bos_perro',      xp: 4, ash: 3, maxAlive: 3, famOnly: true },
      salamander: { hp: 30,  spd: 60,  dmg: 8, r: 12, cost: 5, from: 240000, w: 9, spr: 'enemy_cri_salamandra', xp: 5, ash: 3, maxAlive: 4, famOnly: true },
      chainer:    { hp: 60,  spd: 42,  dmg: 6, r: 14, cost: 6, from: 270000, w: 8, spr: 'enemy_cri_guardian_cadenas', xp: 6, ash: 3, maxAlive: 3, famOnly: true },
      // P2 (Asfódelo, A.5): Sanguijuela (emboscada oculta en un charco) y Cabeza menor (brota de un charco, rebrota si no se cauteriza). spd 0 = fija. Ver families.js / enemies.js
      leech:      { hp: 9,   spd: 55,  dmg: 9, r: 9,  cost: 3, from: 45000,  w: 26, spr: 'enemy_asf_sanguijuela',  xp: 2, ash: 1, maxAlive: 10, famOnly: true },
      headlet:    { hp: 30,  spd: 0,   dmg: 12, r: 14, cost: 5, from: 120000, w: 14, spr: 'enemy_asf_cabeza_menor', xp: 4, ash: 3, maxAlive: 5, famOnly: true },
      // P3 (Tundra, B.3): Lobo de escarcha (IA de manada: rodea a 200 px y ataca por turnos; ver enemies_tundra.js)
      frostwolf:  { hp: 20,  spd: 90,  dmg: 8, r: 11, cost: 3, from: 90000,  w: 22, spr: 'enemy_tun_lobo',        xp: 3, ash: 1, maxAlive: 9, famOnly: true },
      // P5 (Panal, B.6): Babosa de miel (zonificador lento que deja miel) y Polinizador (curandero volador). Ver families.js / enemies_panal.js
      honeyslug:  { hp: 36,  spd: 35,  dmg: 4, r: 14, cost: 5, from: 210000, w: 9,  spr: 'enemy_pan_babosa',      xp: 5, ash: 3, maxAlive: 4, famOnly: true },
      pollinator: { hp: 24,  spd: 70,  dmg: 0, r: 12, cost: 6, from: 270000, w: 8,  spr: 'enemy_pan_polinizador', xp: 6, ash: 3, maxAlive: 2, famOnly: true },
      mini_bulwark: { hp: 2200, spd: 42, dmg: 22, r: 22, cost: 0, from: Infinity, w: 0, spr: 'enemy_mini_bulwark', xp: 30, ash: 20, elite: true, at: 210000, name: 'COLOSO ESCUDERO' },
      mini_hive:    { hp: 2800, spd: 38, dmg: 14, r: 24, cost: 0, from: Infinity, w: 0, spr: 'enemy_mini_hive',    xp: 40, ash: 25, elite: true, at: 330000, name: 'MADRE COLMENA' },
      // jefe: solo se usan spr/xp/ash; HP, tamaño y IA reales viven en boss.js (G.Boss, DESIGN-v4-jefes.md)
      boss:    { hp: 1400, spd: 60, dmg: 20, r: 24, cost: 0, from: Infinity, w: 0, spr: 'boss',   xp: 60, ash: 30 }
    },
    // Minijefes v5 (antes 420 / 520 HP y 2 ataques cada uno): HP, parte rompible, enrage al 50 % y ataques nuevos con telegrafía >= 400 ms. Toda telegrafía cumple la
    // regla de esquiva (tele >= 250 + 1000 * px_de_salida / 190). Los tiempos son ms, las distancias px. Ver README "Minijefes v5".
    mini: {
      bulwark: { shieldPct: 0.30,     // Escudo rompible: 30 % del HP máximo en daño FRONTAL bloqueado (el golpe por la espalda/área no lo gasta) -> ventana x1,5 + sin bloqueo
        expMul: 1.5, breakExp: 3000, enrageAt: 0.5, enrageSpd: 1.35, recMul: 0.7, atkGap: 1000, enrageGap: 600,
        chargeTele: 800, chargeFix: 500, chargeTele2: 600, chargeFix2: 330, chargeLen: 300, chargeSpd: 340, chargeDmg: 1.1, chargeExp: 1600, ringR: 95, ringMs: 380, ringDmg: 16 / 22,
        orbTele: 650, orbDur: 3200, orbLaunch: 500, orbR: 80, orbOmega: 2.4, orbN: 3, orbN2: 4, orbDmg: 12 / 22, bitSpd: 250 },
      hive: { sacPct: 0.28, sacShare: 0.4,      // Saco de larvas rompible: absorbe el 40 % de TODO el daño recibido hasta el 28 % del HP máx.; al romper: ventana x1,4 y sin lluvia de larvas
        expMul: 1.4, breakExp: 3500, enrageAt: 0.5, enrageSpd: 1.2, atkGap: 3000, enrageGap: 2200, kidsMax: 12,
        rainTele: 750, rainN: 5, rainN2: 7, rainR: 26, rainDmg: 1.0, tideTele: 1000, tideN: 4, tideN2: 5, tideR: 50, burstTele: 1150, burstR: 150, burstN: 8, burstExp: 2200,
        swellGap: 15000, swellGap2: 9000 }
    },
    // Curva del director: multiplicador de PESO de spawn y de TOPE (maxAlive) por tier y minuto (interpolación lineal entre filas).
    // Lo débil sale y lo fuerte entra, con presupuesto total (bp/cap) intacto. Suelo 'floor' = mínimo para no perder variedad.
    // tier 0: worm  1: archer fanner bomb  2: boar shield moth  3: sower blinker scorcher warlock  (cada tipo tiene su 'tier' en B.tier)
    tier: { worm: 0, archer: 1, fanner: 1, bomb: 1, boar: 2, shield: 2, moth: 2, sower: 3, blinker: 3, scorcher: 3, warlock: 3 },
    tierCurve: [   // [minuto, mult tier0, tier1, tier2, tier3]
      [0, 1.0, 1.0, 1.0, 1.0],
      [2, 0.85, 0.85, 1.0, 1.0],
      [3, 0.55, 0.6, 0.9, 1.1],
      [4, 0.35, 0.4, 0.75, 1.3],
      [5, 0.2, 0.25, 0.6, 1.6],
      [6, 0.14, 0.15, 0.45, 1.9],
      [7, 0.12, 0.12, 0.35, 2.2],
      [9, 0.12, 0.12, 0.3, 2.4]
    ],
    tierFloor: 0.12,
    tierMul: function (type, m) {
      var t = G.B.tierOf(type); if (t == null) return 1;   // tierOf: tier de la familia del bioma activo (families.js) o G.B.tier
      var c = G.B.tierCurve, i = 1;
      if (m <= c[0][0]) return c[0][t + 1];
      while (i < c.length - 1 && m > c[i][0]) i++;
      var a = c[i - 1], b = c[i], u = G.clamp((m - a[0]) / (b[0] - a[0]), 0, 1);
      return Math.max(G.B.tierFloor, a[t + 1] + (b[t + 1] - a[t + 1]) * u);
    },
    light: { worm: 1, archer: 1, fanner: 1, bomb: 1, moth: 1 },   // únicos tipos que el director permite con el jefe vivo
    // Multiplicador GLOBAL de daño de cartas (armas, combos, zonas, estados). Aplicado en G.Combat.deal y G.Combat.dot. No afecta a enemigos. 0.98 = -2 %.
    cardDmgMul: 0.98 * (qnum('cmul', 3.5) || 1),   // FUSION: x3,5 por defecto (calibrado con play_bot.js contra la línea base del original; ?cmul=1 = cifras puras del diseño)
    // (original: cardDmgMul: 0.98 * (qnum('cmul', 1) || 1),   // ?cmul=1.2 (solo calibración): modela una mano forjada (DPS x1,2) para medir Peligro con el bot
    // Curación por golpe (v5): el robo de vida (Colmillo) y el Pacto ardiente solo curan con esta probabilidad por kill, a cambio de una cantidad mayor.
    // Cura media por kill: Colmillo 1 -> 0,6 HP (-40 %); Pacto ardiente 2 -> 0,8 HP por kill de Fuego (-60 %). Sangre envenenada (4 HP cada 15 kills) no cambia.
    heal: { chance: 0.2, fang: 3, pact: 4, bloodpoison: 4 },
    skipAsh: 5,                                                      // Ceniza que da omitir la elección de carta al subir de nivel
    spawnTelegraph: 400,
    // presupuesto por pulso de 1,5 s; el factor tras el min 3 compensa que los enemigos fuertes cuestan más (densidad total similar)
    bp: function (m) { return (2 + 1.6 * m) * (1 + 0.07 * Math.max(0, m - 3)); },
    cap: function (m) { return Math.min(30 + 10 * m, 110); },       // tope de enemigos
    hpMult: function (m) { return Math.min(3.2, 1 + 0.22 * m); },
    dmgMult: function (m) { return 1 + 0.06 * m; },
    // Velocidad creciente (v5): los enemigos NORMALES (no élites, no jefe, no adds del jefe) ganan +0,8 % de velocidad de movimiento por minuto de la escala de 9:00
    // (G.vt, igual que hpMult/dmgMult: a 7 y 10 min se llega al mismo valor al mismo punto relativo de la run), con tope +25 % (se alcanzaría a los ~31 min virtuales).
    // Solo escala la velocidad de DESPLAZAMIENTO (e.spd): las telegrafías y las velocidades de ataque (carga del jabalí, dash del Ascua, flechas) no cambian.
    speedRamp: { perMin: 0.008, cap: 0.25 },
    // ---- Perfil de dificultad por calidad (T-F0-05, parte 2) -------------------------------------------------------------------------------------
    // Tabla UNICA de datos. Se FIJA al empezar la expedicion (G.startGame -> G.D) y no cambia si la calidad adaptativa baja a mitad de partida.
    // n = flujo de aparicion (presupuesto por pulso) y tope de enemigos; h = vida; d = dano (contacto y proyectil); s = velocidad de desplazamiento
    // (solo e.spd, como speedMul); x = recompensa por baja (XP, Ceniza, botin, corazones y efectos "por baja"). Solo enemigos NORMALES del director:
    // jefes, minijefes (y su escolta), invocados y cacerias quedan fuera. ALTA = 1 en todo (simulacion identica a antes).
    // d de BAJA (1,10) es una interpolacion entre 1,08 y 1,15; h y s no estan calibrados. Perillas con ?dev=1: ?dq=alta|media|baja y ?dn ?dh ?dd ?ds ?dx.
    diff: {
      alta:  { n: 1,    h: 1,     d: 1,    s: 1,    x: 1 },
      media: { n: 0.9,  h: 1.083, d: 1.05, s: 1.03, x: 1.08 },
      baja:  { n: 0.75, h: 1.25,  d: 1.1,  s: 1.08, x: 1.22 }
    },
    // Rebaños de apertura (T-F1-03): [ms de tiempo virtual, nº de Corderos] juntos en un punto del anillo; ?open=0 los quita. No salen del presupuesto del director.
    open: { packs: qnum('open', 1) > 0 ? [[5000, 8], [19000, 10]] : [], spread: 55 },
    projCap: 400,                                                    // tope de proyectiles enemigos (regla comun a todas las calidades; el del jugador es 1,5x)
    speedMul: function (m) { return 1 + Math.min(G.B.speedRamp.cap, G.B.speedRamp.perMin * m); },
    // ---- Experiencia (v5) ----------------------------------------------------------------------------------------------------------------------
    // XP para pasar del nivel L al L+1:  first (L=1)  /  round(base + lin*L + quad*L^2)  (L >= 2).  Antes: 8 + 6L (la build completa llegaba al min 3-4).
    // Cada gema de XP vale  v * gemMul * lenMul(duración)  (x Imán de brasas +20 %).  lenMul compensa que las runs cortas comprimen el director
    // (mas kills por minuto real): 7 min x1,30, 9 min x1,00, 10 min x0,885 (lineal entre puntos). Objetivo: la build completa (5 cartas Nv3 = 15 puntos
    // de nivel de carta, ~nivel 16-17 con el bot) llega al ~82 % de la expedición (hacia el jefe), no a la mitad.
    // Nivel esperado al empezar cada minuto (bot de balance tools/card-swarm-clasico-balance-bot, media de 8 runs, god, recoge gemas, fusiona primero) - antes -> ahora.
    //   La subida a Nv3 de las 5 cartas ("build completa") exige 13 elecciones tras las 2 anclas = nivel ~14-15. El jefe aparece al 83 % de la run y congela el reloj.
    //   minuto        1     2     3     4     5     6     7     8     9    10
    //   7 min antes  5,0   8,0  12,0  16,0  20,1  24,0  25,3   (jefe a 5:50)   build completa (5 x Nv3) a los 3:23
    //   7 min ahora  3,0   6,0   8,0  10,0  12,6  14,9  15,0                    build completa a los 5:23  (77 % de la run, 92 % del camino al jefe)
    //   9 min antes  5,0   8,0  11,0  14,1  17,8  21,6  25,3  28,0              build completa a los 3:46
    //   9 min ahora  3,0   5,0   6,0   8,0  10,0  12,0  14,0  15,0  15,0        build completa a los 6:55  (77 %; jefe a 7:30)
    //  10 min antes  5,0   7,9  10,1  13,1  17,0  20,0  24,0  27,9  29,8  30,0  build completa a los 4:02
    //  10 min ahora  3,0   4,0   6,0   7,0   9,0  11,0  12,0  14,0  15,0  15,0  build completa a los 7:46  (78 %; jefe a 8:20)
    xp: { first: qnum('xpfirst', 6), base: 26, lin: 0, quad: 0.9, gemMul: 0.5 * qnum('xpmul', 1), lenMul: [[7, 1.30], [9, 1.00], [10, 0.885]], early: { 2: qnum('xp2', 9) } },   // early: XP extra por nivel (T-F1-03: +9 al 2->3 = la XP de los 18 Corderos de los rebaños de apertura)
    xpNeed: function (L) { var x = G.B.xp; return (L === 1 ? x.first : Math.round(x.base + x.lin * L + x.quad * L * L)) + (x.early[L] || 0); },
    xpGem: function () {   // multiplicador de XP por gema según la duración elegida
      var x = G.B.xp, t = x.lenMul, m = G.RUN_LEN / 60000, i;
      if (m <= t[0][0]) return x.gemMul * t[0][1];
      for (i = 1; i < t.length; i++) if (m <= t[i][0]) { var u = (m - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return x.gemMul * (t[i - 1][1] + (t[i][1] - t[i - 1][1]) * u); }
      return x.gemMul * t[t.length - 1][1];
    }
  };

  // ---------------------------------------------------------------- Utilidades
  // RNG de la SIMULACION (ofertas, hordas, botin, azar de combate/jefes). Sin ?seed= es Math.random tal cual (comportamiento identico a antes);
  // con ?seed=<n> es mulberry32 (misma semilla + mismas entradas = misma partida). El dibujo y los efectos (fx.js, temblores de los jefes) usan Math.random / G.rndFx y NO deben consumir esta secuencia (G.rngGuard lo vigila en modo prueba).
  G.rng = Math.random; G.seed = null;
  // Guardia (solo ?seed= con ?dev=1): cuenta en G.rngLeaks las llamadas a G.rng durante draw() o dentro de G.fx.*; guarda la primera pila en G.rngLeakStack.
  G.rngGuard = false; G.rngLeaks = 0; G.rngLeakStack = null; G._inDraw = false; G._inFx = 0;
  G.rngSeed = function (n) {
    if (n == null) { G.rng = Math.random; G.seed = null; return; }
    var a = (n >>> 0) || 1; G.seed = n;
    var raw = function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    G.rng = !G.rngGuard ? raw : function () { if (G._inDraw || G._inFx) { G.rngLeaks++; if (!G.rngLeakStack) G.rngLeakStack = new Error('G.rng en ' + (G._inDraw ? 'draw' : 'fx')).stack; } return raw(); };
  };
  if (/[?&]seed=\d+/.test(Dev.search)) { G.rngGuard = !!Dev.on; G.rngSeed(qnum('seed', 0)); }
  G.rnd = function (a, b) { return a + G.rng() * (b - a); };
  G.rndFx = function (a, b) { return a + Math.random() * (b - a); };
  G.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  G.dist = function (ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); };
  G.angDiff = function (a, b) { var d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  G.hasSpr = function (n) { try { return !!Assets.info(n); } catch (e) { return false; } };   // los sprites nuevos pueden no existir aún
  G.dbg = /[?&]dbg=1/.test(Dev.search) ? { dmg: {} } : null;   // ?dbg=1 cuenta el daño recibido por fuente (window.G.dbg.dmg)
  G.sfx = function (n, o) { try { if (window.Assets) Assets.sfx(n, o); } catch (e) { /* audio opcional */ } };
  // P8: texto con contorno cacheado. Cada cadena (texto + tamaño + colores + escala) se pinta una vez en un lienzo pequeño y después se copia con drawImage:
  // strokeText + fillText en Chromium sin GPU cuestan ~0,1 ms cada par (el HUD de una pelea lleva ~32). Solo se cachea a partir de la 2.ª vez que se ve la cadena
  // (las que cambian cada fotograma no reservan lienzos) y solo con transformaciones sin giro y a la escala del lienzo (el zoom de cámara pinta con vectores). ?txc=0 lo apaga.
  var TXC = {}, TXN = 0, TXON = !/[?&]txc=0/.test(Dev.search), TXS = G.txStats = { hit: 0, make: 0, raw: 0 };
  function txtRaw(c, s, x, y, size, color, align, stroke) {
    c.font = 'bold ' + size + 'px "Courier New", monospace';
    c.textAlign = align || 'left'; c.textBaseline = 'middle';
    c.lineWidth = Math.max(2, size / 5); c.strokeStyle = stroke || '#0a0610'; c.lineJoin = 'round';
    c.strokeText(s, x, y); c.fillStyle = color || '#fff'; c.fillText(s, x, y);
  }
  // Legibilidad (v: textos): en menús / aldea / fin de expedición / pausa (G.minFont > 0) ningún texto baja de G.minFont px lógicos (T-F1-08 fase 3: 17 = 11 px reales a 740x360; antes 12)
  // y los grises demasiado oscuros se aclaran hasta contraste >= 4,5:1 sobre el fondo oscuro de los paneles. En combate G.minFont = 0 (etiquetas del jefe y de enemigos intactas).
  G.minFont = 0; G.MIN_UI = 17;   // T-F1-08 fase 3: letra mínima de menús, aldea y paneles (todos rehechos para 17; ver G.Panels.minFor)
  G.fs = function (size) { return size < G.minFont ? G.minFont : size; };
  var LIFT = {};
  function lumOf(r, g, b) { function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); } return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); }
  G.liftColor = function (col) {   // #rgb / #rrggbb: si es gris-medio oscuro (luminancia 0,03-0,216) lo mezcla con blanco hasta la luminancia 0,216 (contraste 4,5 con #1a1226). Los casi negros (texto oscuro sobre insignias claras) no se tocan
    if (!col || col.charAt(0) !== '#') return col;
    var r = LIFT[col]; if (r) return r;
    var h = col.length === 4 ? col.charAt(1) + col.charAt(1) + col.charAt(2) + col.charAt(2) + col.charAt(3) + col.charAt(3) : col.slice(1), R = parseInt(h.substr(0, 2), 16), Gc = parseInt(h.substr(2, 2), 16), Bc = parseInt(h.substr(4, 2), 16);
    if (isNaN(R + Gc + Bc)) return (LIFT[col] = col);
    var L = lumOf(R, Gc, Bc), out = col;
    if (L >= 0.03 && L < 0.216) {
      var lo = 0, hi = 1, t, k;
      for (k = 0; k < 14; k++) { t = (lo + hi) / 2; if (lumOf(R + (255 - R) * t, Gc + (255 - Gc) * t, Bc + (255 - Bc) * t) < 0.216) lo = t; else hi = t; }
      var mx = function (v) { return Math.round(v + (255 - v) * hi); };
      out = 'rgb(' + mx(R) + ',' + mx(Gc) + ',' + mx(Bc) + ')';
    }
    return (LIFT[col] = out);
  };
  G.txt = function (c, s, x, y, size, color, align, stroke) {
    if (G.minFont) { if (size < G.minFont) size = G.minFont; color = G.liftColor(color); }
    var m = TXON && c.getTransform ? c.getTransform() : null, rs;
    if (m && m.b === 0 && m.c === 0 && m.a === m.d && m.a > 0 && s.length < 60) {
      rs = m.a;
      var key = s + '|' + size + '|' + (color || '') + '|' + (align || '') + '|' + (stroke || '') + '|' + rs, e = TXC[key];
      if (e && e.cv) {
        TXS.hit++; c.drawImage(e.cv, Math.round(x + e.dx), Math.round(y + e.dy), e.w, e.h); return;
      }
      if (e) {   // 2.ª vez: se crea el lienzo
        if (TXN > 500) { TXC = {}; TXN = 0; }
        var lw = Math.max(2, size / 5), pad = Math.ceil(lw) + 2, tc = document.createElement('canvas').getContext('2d');
        tc.font = 'bold ' + size + 'px "Courier New", monospace';
        var tw = Math.ceil(tc.measureText(s).width), W = tw + pad * 2, Hh = Math.ceil(size * 1.5) + pad * 2;
        tc.canvas.width = Math.ceil(W * rs); tc.canvas.height = Math.ceil(Hh * rs); tc.setTransform(rs, 0, 0, rs, 0, 0);
        var ax = align === 'center' ? W / 2 : align === 'right' ? W - pad : pad;
        txtRaw(tc, s, ax, Hh / 2, size, color, align, stroke);
        e.cv = tc.canvas; e.w = tc.canvas.width / rs; e.h = tc.canvas.height / rs; e.dx = -ax; e.dy = -Hh / 2; TXN++; TXS.make++;
        c.drawImage(e.cv, Math.round(x + e.dx), Math.round(y + e.dy), e.w, e.h); return;
      }
      TXC[key] = {};
    }
    TXS.raw++; txtRaw(c, s, x, y, size, color, align, stroke);
  };
  // Texto con placa oscura detrás (etiquetas sobre dibujos: nodos del árbol, fusiones...). Misma firma que G.txt; el último parámetro es la opacidad de la placa (0,72).
  G.txtBg = function (c, s, x, y, size, color, align, alpha) {
    var sz = G.minFont && size < G.minFont ? G.minFont : size;
    c.save(); c.font = 'bold ' + sz + 'px "Courier New", monospace';
    var w = Math.ceil(c.measureText(s).width) + 8, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x - 4;
    c.fillStyle = 'rgba(8,4,14,' + (alpha == null ? 0.72 : alpha) + ')'; c.fillRect(Math.round(x0), Math.round(y - sz * 0.62), w, Math.round(sz * 1.24)); c.restore();
    G.txt(c, s, x, y, size, color, align);
  };
  G.fmtTime = function (ms) { var s = Math.floor(ms / 1000), m = Math.floor(s / 60); s %= 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; };

  // ---------------------------------------------------------------- Entrada
  var inp = G.input = { keys: {}, pressed: {}, mouse: { x: 480, y: 270 }, lock: 0 };
  inp.held = function () { for (var i = 0; i < arguments.length; i++) if (inp.keys[arguments[i]]) return true; return false; };
  inp.hit = function () { for (var i = 0; i < arguments.length; i++) if (inp.pressed[arguments[i]]) return true; return false; };
  var canvas, ctx;

  function bindInput() {
    window.addEventListener('keydown', function (e) {
      inp.keys[e.code] = true;
      if (!e.repeat) inp.pressed[e.code] = true;
      if (e.shiftKey) inp.pressed['ShiftDigit' + (e.code.replace('Digit', ''))] = !e.repeat && /^Digit/.test(e.code);
      if (G.Sys) G.Sys.touchActive = false;
      try { G.Snd.unlock(); } catch (x) { /* sin audio */ }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].indexOf(e.code) >= 0) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) { inp.keys[e.code] = false; });
    window.addEventListener('blur', function () { inp.keys = {}; inp.joy = null; if (G.state === 'play') G.state = 'paused'; });
    window.addEventListener('mouseup', function (e) { inp.keys['Mouse' + e.button] = false; });
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    bindPointer();
  }

  // Entrada unificada con Pointer Events: ratón (hover, clic izquierdo / derecho) y táctil / lápiz (varios dedos a la vez, cada uno con su pointerId).
  // Táctil: toque corto = clic (al soltar, en coordenadas del juego); joystick flotante con un dedo que empieza en la mitad izquierda
  // (solo en la aldea caminando o en la expedición); deslizar horizontal = inp.swipe (-1 izquierda / +1 derecha, un paso); arrastre vertical = inp.drag (scroll de listas).
  function bindPointer() {
    var tc = {};
    inp.joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
    inp.dragY = 0;
    function pt(e) {
      var r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * G.W / r.width, y: (e.clientY - r.top) * G.H / r.height };
    }
    function joyOK(p) {
      if (G.state === 'aldea' && G.Aldea.joyAt) return !(G.Sys && G.Sys.onButton(p)) && G.Aldea.joyAt(p);   // PLAN-ALDEA Fase 3 (solo la aldea nueva): joystick en toda la pantalla salvo los botones
      if (p.x >= G.W / 2) return false;
      if (G.Sys && G.Sys.onButton(p)) return false;
      if (G.state === 'play') return true;
      return G.state === 'aldea' && G.Aldea.joyOK();
    }
    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault(); try { G.Snd.unlock(); } catch (x) { /* audio */ }
      try { canvas.setPointerCapture(e.pointerId); } catch (x2) { /* sin captura */ }
      var p = pt(e);
      if (G.state === 'play' && G.Fusion && G.Fusion.press(p, e.pointerType === 'mouse' ? 'mouse' : 'touch')) return;   // FUSION: botones de poderes (mitad derecha: no chocan con el joystick de la mitad izquierda)
      if (e.pointerType === 'mouse') {
        if (G.Sys) G.Sys.touchActive = false;
        inp.mouse.x = p.x; inp.mouse.y = p.y; inp.keys['Mouse' + e.button] = true; inp.pressed['Mouse' + e.button] = true;
        return;
      }
      if (G.Sys) G.Sys.touchActive = true;
      tc[e.pointerId] = { x0: p.x, y0: p.y, t0: performance.now(), x: p.x, y: p.y, joy: false, mv: 0 };
      inp.mouse.x = p.x; inp.mouse.y = p.y;
      if (!inp.joy.active && joyOK(p)) { tc[e.pointerId].joy = true; inp.joy = { active: true, id: e.pointerId, ox: p.x, oy: p.y, x: 0, y: 0 }; }
    });
    canvas.addEventListener('pointermove', function (e) {
      var p = pt(e);
      if (e.pointerType === 'mouse') { inp.mouse.x = p.x; inp.mouse.y = p.y; return; }
      var o = tc[e.pointerId]; if (!o) return;
      e.preventDefault();
      if (!o.joy) inp.dragY += p.y - o.y;
      o.x = p.x; o.y = p.y; inp.mouse.x = p.x; inp.mouse.y = p.y; o.mv = Math.max(o.mv, Math.hypot(p.x - o.x0, p.y - o.y0));
      if (o.joy) {
        var dx = p.x - inp.joy.ox, dy = p.y - inp.joy.oy, d = Math.hypot(dx, dy), R = 56;
        if (d > R) { inp.joy.ox += dx / d * (d - R); inp.joy.oy += dy / d * (d - R); dx = p.x - inp.joy.ox; dy = p.y - inp.joy.oy; d = R; }
        inp.joy.x = d > 8 ? dx / R : 0; inp.joy.y = d > 8 ? dy / R : 0;
      }
    });
    function end(e) {
      if (e.pointerType === 'mouse') { inp.keys['Mouse' + e.button] = false; return; }
      var o = tc[e.pointerId]; if (!o) return;
      e.preventDefault();
      var p = pt(e); delete tc[e.pointerId];
      var moved = Math.hypot(p.x - o.x0, p.y - o.y0), dur = performance.now() - o.t0;
      if (o.joy) inp.joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
      inp.mouse.x = p.x; inp.mouse.y = p.y;
      if (e.type === 'pointercancel') return;
      // PLAN-ALDEA (UX 2.3): una pulsación larga (> 400 ms, quieta) sobre algo de la aldea nueva solo enseña su rótulo: al soltar no cuenta como toque
      var lpr = dur > 400 && o.mv <= 10 && G.state === 'aldea' && G.Aldea.lpAt && G.Aldea.lpAt(o.x0, o.y0);
      if (moved < 18 && dur < 600 && !lpr) inp.pressed.Mouse0 = true;
      else if (Math.abs(p.x - o.x0) > 90 && Math.abs(p.y - o.y0) < 60 && dur < 700 && !o.joy) inp.swipe = p.x > o.x0 ? 1 : -1;
    }
    // dedo táctil quieto (se movió 10 lóg o menos) y desde hace cuánto: { x, y (lienzo), ms } o null (pulsación larga de la aldea)
    inp.hold = function () { var k, now = performance.now(); for (k in tc) if (tc[k].mv <= 10) return { x: tc[k].x0, y: tc[k].y0, ms: now - tc[k].t0 }; return null; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('lostpointercapture', function (e) { if (tc[e.pointerId]) end({ pointerId: e.pointerId, pointerType: e.pointerType, type: 'pointercancel', preventDefault: function () {} }); });
    // suelta todos los dedos / teclas (pausa automática, cambio de pestaña, orientación)
    inp.releaseAll = function () { tc = {}; inp.keys = {}; inp.joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 }; };
  }

  // ---------------------------------------------------------------- Mundo
  // T-F1-08 fase 0: dos cámaras. G.simCam = ventana de juego de G.SW x G.VH (la calcula el paso de simulación; las reglas de "enemigo visible" la usan vía G.inPlay).
  // G.cam = cámara de DIBUJO (G.W de ancho), derivada de G.simCam: centrada sobre la ventana de juego y limitada a la arena. Con G.W = 960 son iguales.
  G.cam = { x: 0, y: 0 };
  G.simCam = { x: 0, y: 0 };
  G.syncCam = function () {
    if (G.W === G.SW) { G.cam.x = G.simCam.x; G.cam.y = G.simCam.y; return; }
    G.cam.x = G.clamp(G.simCam.x + G.SW / 2 - G.W / 2, 0, Math.max(0, G.AW - G.W)); G.cam.y = G.simCam.y;
  };
  // ¿(x, y) dentro de la ventana de juego (más el margen m)? Sustituye a las comprobaciones "en pantalla" de las reglas (rayo, era glacial, poderes, AUTO)
  // T-F1-08 fase 1: ejecuta fn (dibujo o actualización de un menú) "dentro de la columna": c trasladado G.OX, G.W = 960 y el puntero en coordenadas de columna.
  // Así los menús, la aldea y las pantallas, diseñados a 960x540 con coordenadas literales, se ven y se tocan igual con cualquier ancho. strip: color con el que se
  // pintan antes las dos franjas laterales (el velo de la pantalla que va debajo). Con G.OX = 0 (clásico) es una llamada directa: comportamiento idéntico.
  G.column = function (c, fn, strip) {
    var ox = G.OX; if (!ox) return fn();
    var W = G.W, m = inp.mouse, r;
    if (c && strip) { c.fillStyle = strip; c.fillRect(0, 0, ox, G.H); c.fillRect(W - ox, 0, ox, G.H); }
    if (c) { c.save(); c.translate(ox, 0); }
    G.W = G.CW; G.OX = 0; G.colOX = ox; G.colW = W; m.x -= ox;
    try { r = fn(); } finally { G.W = W; G.OX = ox; G.colOX = 0; G.colW = 0; m.x += ox; if (c) c.restore(); }
    return r;
  };
  // T-F1-08 fase 2: HUD de combate anclado a los bordes seguros. Solo con la pantalla ancha (?wide=1); con el ancho clásico el HUD sigue con sus coordenadas de siempre.
  // L/R/T/B = rectángulo seguro del HUD (zonas seguras G.safe + margen G.M = 12 lógicos), CX = centro del lienzo.
  G.hudWide = function () { return !!(G.Sys && G.Sys.wide); };
  G.anchor = function () { var s = G.safe || { l: 0, r: 0, t: 0, b: 0 }, M = G.M || 12; return { L: s.l + M, R: G.W - s.r - M, T: s.t + M, B: G.H - s.b - M, CX: G.W / 2 }; };
  // Igual que G.anchor pero en coordenadas de la columna de 960 (dentro de G.column): los bordes seguros del LIENZO vistos desde el menú / la aldea centrados
  G.colAnchor = function () { var s = G.safe || { l: 0, r: 0, t: 0, b: 0 }, M = G.M || 12, W = G.colW || G.W, ox = G.colOX || 0; return { L: s.l + M - ox, R: W - s.r - M - ox, T: s.t + M, B: G.H - s.b - M, CX: W / 2 - ox }; };
  G.inPlay = function (x, y, m) { var c = G.simCam; m = m || 0; return x > c.x - m && x < c.x + G.SW + m && y > c.y - m && y < c.y + G.VH + m; };
  G.state = 'aldea';   // aldea | play | paused | cards | gameover
  G.time = 0; G.kills = 0; G.won = false;

  G.reset = function () {
    G.time = G.t0; G.runT = G.t0; G.kills = 0; G.deadT = 0; G.won = false; G.pendingLevels = 0; G.endT = 0;
    G.enemies = []; G.projectiles = []; G.zones = []; G.gems = [];
    G.fx.clear();
    G.player = G.Player.create();
    G.Cards.reset();
    G.Weapons.reset();
    G.Waves.reset();
    G.Boss.reset();
    G.simCam.x = G.clamp(G.player.x - G.SW / 2, 0, G.AW - G.SW);
    G.simCam.y = G.Proj.clampCamY(G.player.y - G.VH / 2);
    G.syncCam();
  };

  // Perfil de dificultad (G.D): se calcula UNA vez por expedicion a partir de la calidad vigente (o ?dq=) y entra en el estado de la partida (hash de la prueba de semilla).
  G.diffProfile = function (level) {
    var lv = /[?&]dq=(alta|media|baja)/.exec(Dev.search); lv = lv ? lv[1] : (level || 'alta');
    var t = G.B.diff[lv] || G.B.diff.alta;
    return { id: lv, n: qnum('dn', t.n), h: qnum('dh', t.h), d: qnum('dd', t.d), s: qnum('ds', t.s), x: qnum('dx', t.x), ashAcc: 0, questAcc: 0 };
  };
  G.D = G.diffProfile('alta');
  G.startGame = function () {
    try { Assets.unlock(); } catch (e) { /* sin audio */ }
    try { if (Assets.villageIso) Assets.villageIso.free(); } catch (eV) { /* arte de la aldea nueva: libera sus lienzos (~8 MB) durante la partida; se rehornea al volver */ }
    // v10 (T-F1-05): reto diario. G.Daily.prepare fija la semilla del día, quita la inmortalidad, instala el kit de la semana (G.Kit) y deja las reglas en G.daily (null en cualquier otra salida)
    var drq = G.launchReq && G.launchReq.daily ? G.launchReq : null;
    if (G.Daily) G.Daily.prepare(drq); else G.daily = null;
    var DL = G.daily;
    G.setLen(DL ? 9 : (G.lenOverride || G.Save.data.len || 9));   // el reto dura siempre 9 min (jefe a las 7:30)
    var pd = G.Save.data.pending;   // compras de Rufo (Tónico / Imán): valen para ESTA expedición
    var prac = !!DL || (G.launchReq && G.launchReq.mode === 'practice') || (!G.launchReq && G.practiceUrl && (G.huntUrl || G.bossUrl));   // la práctica y el reto no gastan compras ni platos
    G.runBuff = { tonic: !prac && !!pd.tonic, magnet: !prac && !!pd.magnet }; if (!prac) { pd.tonic = 0; pd.magnet = 0; } G.Save.save();
    if (prac) { G.runBuff.dish = null; G.runBuff.fx = {}; if (DL) G.Kit.applyDish(); }   // reto: el plato del kit, sin gastar el de la cuenta
    else try { G.Cook.begin(); } catch (e0) { G.runBuff.dish = null; G.runBuff.fx = {}; }   // Fase 2b: plato de Tía Castaña (consume pending.dish y deja su buff en G.runBuff.fx)
    if (G.Obj) G.Obj.beginRun();   // v10: día de la salida (racha y objetivos) y contadores de la partida
    G.Loot.beginRun();
    G.D = G.diffProfile(G.Q.level);   // T-F0-05: perfil fijado al empezar (un cambio de calidad a mitad solo cambia los graficos)
    if (DL) G.Daily.applyD(G.D);   // mutadores de horda (velocidad, cantidad, vida) sobre el perfil
    G.reset();
    // Destino (bioma) y jefe: el bioma elegido en el Portal decide el jefe (bosque = Pastor, cripta = Karceron, asfodelo = Letea).
    // Cripta exige haber vencido al Pastor y Asfodelo a Karceron (persistido en Save.data.bossKills); ?biome= y ?boss= saltan el bloqueo.
    // Modo de la salida (J3): 'run' normal, 'hunt' (cacería de Vesper: sin hordas) o 'practice' (sin riesgo ni recompensas). G.launchReq lo pide el Portal / el Tablón de Vesper.
    var rq = G.launchReq; G.launchReq = null; if (DL) rq = null;
    if (!rq && G.huntUrl) rq = { mode: G.practiceUrl ? 'practice' : 'hunt', boss: G.huntUrl };
    if (!rq && G.practiceUrl && G.bossUrl) rq = { mode: 'practice', boss: G.bossUrl };
    G.lastReq = DL ? { mode: 'run', daily: true } : rq ? { mode: rq.mode, boss: rq.boss, peligro: rq.peligro, phase: rq.phase } : null;
    G.mode = rq ? rq.mode : 'run'; if (G.Armor) G.Armor.modeSet(); G.nointro = G.nointroUrl; G.huntHpMul = G.mode === 'hunt' ? 0.75 : G.mode === 'practice' ? 0.5 : 1; G.prep = null; G.dbgPhaseReq = 0;
    var biome = G.biomeUrl || G.Save.data.biome || 'bosque', BK = G.Save.data.bossKills;
    G.final = false;
    if (!DL && !rq && !G.biomeUrl && !G.bossUrl && biome === 'crater' && G.Save.craterOpen()) rq = { mode: 'hunt', boss: 'cenizar', peligro: G.Save.pelSel('cenizar'), phase: 0, final: true };   // P6.5: el Cráter es el Asalto (estilo cacería, HP completo)
    if (!DL && !rq && /[?&]assault=1/.test(Dev.search)) rq = { mode: 'hunt', boss: 'cenizar', peligro: G.peligroUrl ? qnum('peligro', 1) : 1, phase: 0, final: true };
    if (rq && rq.final) { G.final = true; G.mode = 'hunt'; G.huntHpMul = 1; G.lastReq = { mode: 'hunt', boss: 'cenizar', peligro: rq.peligro, phase: 0, final: true }; }
    if (rq && !G.biomeUrl) biome = ({ pastor: 'bosque', karceron: 'cripta', letea: 'asfodelo', yarlak: 'tundra', melaria: 'panal', cenizar: 'crater' })[rq.boss] || biome;
    else if (G.bossUrl && !G.biomeUrl) biome = ({ pastor: 'bosque', karceron: 'cripta', letea: 'asfodelo', yarlak: 'tundra', melaria: 'panal', cenizar: 'crater' })[G.bossUrl] || biome;
    else if (!G.biomeUrl) {
      if (biome === 'asfodelo' && !BK.karceron) biome = BK.pastor ? 'cripta' : 'bosque';
      if (biome === 'cripta' && !BK.pastor) biome = 'bosque';
      if (biome === 'tundra' && !BK.letea) biome = BK.karceron ? 'asfodelo' : BK.pastor ? 'cripta' : 'bosque';   // P4: la Tundra se abre al vencer a Letea
      if (biome === 'crater' && !G.Save.craterOpen()) biome = BK.yarlak ? 'panal' : BK.letea ? 'tundra' : BK.karceron ? 'asfodelo' : BK.pastor ? 'cripta' : 'bosque';   // P6.5: el Cráter se abre al vencer a los 5 jefes
      if (biome === 'panal' && !BK.yarlak) biome = BK.letea ? 'tundra' : BK.karceron ? 'asfodelo' : BK.pastor ? 'cripta' : 'bosque';   // P6: el Panal se abre al vencer a Yarlak
    }
    if (DL) biome = DL.biome;   // reto: el bioma del día (?biome= no cuenta)
    G.curBiome = biome; try { if (!Assets.setBiome(biome)) Assets.setBiome(biome === 'crater' ? 'cripta' : 'bosque'); } catch (e2) { /* sin bioma */ }   // la Tundra la registra assets_fam3.js (arena, vignette, nieve); si faltara, usa el bosque y el suelo propio de tundra.js
    G.Tundra.begin(biome);   // P3: hielo, Frío, ventisca, hogueras y estalagmitas solo en la Tundra
    G.Panal.begin(biome);    // P5: arena hexagonal, celdas de miel, humo y pilares de cera solo en el Panal
    G.B.mat.sync();   // debilidades por material (A.8): solo en biomas con familia activa (ready) salvo ?mat=
    G.Enemies.initPonds();   // P2 (A.5, M5): charcos fijos del Asfódelo (G.ponds), vacío en los demás biomas
    if (G.groundBiome !== biome || biome === 'tundra' || biome === 'panal' || biome === 'crater') { G.ground = buildGround(biome); G.groundBiome = biome; }
    G.bossId = G.Boss.bossFor(biome);
    if (rq) G.bossId = rq.boss;
    else if (G.bossUrl) G.bossId = G.bossUrl;
    // Peligro: el URL manda (pruebas); si no, el elegido en el Portal / Tablón (limitado a lo desbloqueado); ?boss= sin ?peligro= = Peligro I; la práctica no tiene Peligro
    if (G.mode === 'practice') G.peligro = 1;
    else if (rq && rq.peligro) G.peligro = G.peligroUrl ? qnum('peligro', 1) : Math.min(rq.peligro, G.Save.pelMax(G.bossId));
    else if (!G.peligroUrl) G.peligro = G.bossUrl || rq ? 1 : G.Save.pelSel(G.bossId);
    else G.peligro = qnum('peligro', 1);
    if (DL) { G.bossId = DL.boss; G.peligro = DL.peligro; }   // reto: jefe y Peligro del día, aunque la cuenta no los tenga abiertos
    G.dbgPhase = (rq && rq.phase) || qnum('phase', 0);
    if ((G.bossUrl || rq) && !DL) { G.time = G.runT = G.BOSS_T - 100; G.Waves.elitesDone = { mini_bulwark: true, mini_hive: true, mini1: true, mini2: true }; }
    if (G.mode !== 'run') {   // cacería / práctica: arena solo con el jefe; 6 ofertas de preparación (la práctica reutiliza la mano del primer intento)
      var sv = G.Save.data, rec = sv.practice[G.bossId] = sv.practice[G.bossId] || { tries: 0, wins: 0 };
      if (G.mode === 'practice') { rec.tries++; G.practiceTries = rec.tries; }
      else if (!G.final) G.Save.hunt(G.bossId, Math.round(G.peligro)).tries++;
      G.Save.save();
      G.nointro = G.nointroUrl || (G.mode === 'practice' && rec.tries > 1);
    }
    var hq = /[?&]hand=([^&]+)/.exec(Dev.search);
    if (G.mode === 'practice' && G.practiceHand && G.practiceHand.boss === G.bossId && !hq) {   // reinicio rápido: misma mano del intento anterior
      G.practiceHand.hand.forEach(function (h) { if (h) for (var n = 0; n < h.lvl; n++) G.Cards.add(h.id); });
      (G.practiceHand.actives || []).forEach(function (a) { if (a) G.Fusion.grant(a.id, a.lvl); });   // FUSION
      G.Cards.recalc(false);
    } else if (G.mode !== 'run' && !hq && !G.noPrep) G.prep = { left: 6, total: 6 };
    if (hq) { decodeURIComponent(hq[1]).split(',').forEach(function (kv) { var a = kv.split(':'), n = parseInt(a[1], 10) || 1; for (var i = 0; i < n; i++) G.Cards.add(a[0]); }); G.Cards.recalc(false); }
    // Las anclas ya están en la mano (Cards.reset). Si no hay ningún arma, primera decisión: 1 de 3 cartas iniciales
    var armed = G.player.hand.some(function (s) { return s && G.Cards.def(s.id).type === 'attack'; });
    if (G.prep) { try { G.Boss.stinger('prep'); } catch (e3) { /* audio */ } G.pendingLevels = G.prep.left; G.state = 'cards'; G.Cards.open('level'); }   // preparación: 6 ofertas seguidas, sin esperar a la XP
    else if (armed) G.state = 'play';
    else { G.state = 'cards'; G.Cards.open('start'); }
    inp.lock = 250;
    try { Assets.music.setTrack(biome === 'tundra' && Assets.music.tracks().indexOf('tundra') >= 0 ? 'tundra' : biome === 'panal' && Assets.music.tracks().indexOf('panal') >= 0 ? 'panal' : 'normal'); Assets.music.setIntensity(0.1); Assets.music.start(); } catch (e) { /* sin audio */ }
  };

  G.finish = function (won) {
    if (G.state === 'gameover') return;
    G.won = won; G.state = 'gameover';
    G.finalHand = G.Cards.snapshot();
    if (G.mode === 'practice') G.Loot.endPractice(won); else if (G.daily) G.Daily.finish(won); else G.Loot.endRun(won);   // v10: el reto paga su tabla y no toca la campaña   // la práctica no toca el guardado (solo el contador de intentos)
    var fin = won && G.bossId === 'cenizar' && G.mode !== 'practice' && G.Ending && G.Ending.eligible();   // v9 F3: final con cinemática (el orden de jingles lo lleva ending.js: nada de stg_cenizar_win aquí)
    if (!fin) G.sfx(won ? 'boss_die' : 'game_over');
    if (won && !fin) { try { G.Snd.play(G.bossId === 'cenizar' ? 'stg_cenizar_win' : G.bossId === 'yarlak' ? 'stg_yarlak_victory' : G.bossId === 'melaria' ? 'stg_melaria_victory' : 'win'); } catch (e) { /* audio */ } }
    try { Assets.music.stop(); } catch (e) { /* sin audio */ }
    G.Tundra.end();   // apaga el viento de la ventisca
    G.Panal.end();    // apaga el zumbido ambiente del Panal
    if (fin) G.Ending.begin();   // v9 F3: epílogo en el Hogar + créditos la 1.a vez, antes del botín
  };

  // ---------------------------------------------------------------- Actualización
  function updateWorld(dt) {
    G.time += dt;
    if (!(G.Boss.active || G.Boss.defeated) && G.mode === 'run') G.runT += dt;   // el reloj de la run se congela mientras el jefe vive
    G.Player.update(G.player, dt);
    G.Weapons.update(dt);
    G.Enemies.update(dt);
    G.Combat.update(dt);
    G.Tundra.update(dt);   // Frío, ventisca y hogueras (solo en la Tundra)
    G.Panal.update(dt);    // celdas de miel, humo, charcos, pilares y cura (solo en el Panal)
    G.Waves.update(dt);
    G.Hud.update(dt);
    if (G.daily) G.Daily.tick(dt);   // v10: puntuación en vivo, hitos de medalla y punto de control (no toca G.rng)
    G.fx.update(dt);
    if (G.onTick) G.onTick(dt);   // gancho de pruebas/bots (tools/): entradas por tick de mundo, nunca por reloj real
    var p = G.player;
    var tx = G.clamp(p.x - G.SW / 2, 0, G.AW - G.SW), ty = G.Proj.clampCamY(p.y - G.VH / 2);   // ventana de juego fija (G.SW), no el ancho del lienzo
    var ct = G.Boss.camTarget(tx, ty);   // la intro del jefe desplaza la cámara y hace zoom
    var sc = G.simCam; sc.x += (ct.x - sc.x) * 0.15; sc.y += (ct.y - sc.y) * 0.15;
    G.syncCam();   // la cámara de dibujo se deriva (el apuntado con ratón la usa entre pasos); nada de la simulación la lee
    if (p.dead) { G.deadT += dt; if (G.deadT > 900) G.finish(false); return; }
    if (G.bossDead) { G.endT += dt; if (G.Ending && G.Ending.victoryOn()) G.Ending.victoryUpdate(); if (G.endT > (G.Ending ? G.Ending.waitMs() : 3000)) G.finish(true); return; }   // v9 F3: la victoria in-world de Cenizar dura 6 s
    if (G.pendingLevels > 0) { G.state = 'cards'; G.Cards.open('level'); }
  }

  function step() {
    var dt = G.STEP;
    if (inp.lock > 0) inp.lock -= dt;
    if (inp.pressed.Mouse0 && G.Sys && G.Sys.tap(inp.mouse)) inp.pressed.Mouse0 = false;   // botones de sistema (pausa, silencio, pantalla completa)
    switch (G.state) {
      case 'aldea':
        G.column(null, function () { G.Aldea.update(dt); });
        break;
      case 'play':
        if (inp.hit('KeyP', 'Escape')) { G.state = 'paused'; G.Hud.pauseOpen(); break; }
        if (G.fx.hitstop > 0) { G.fx.hitstop -= dt; G.fx.updateShake(dt); break; }
        var wn = G.Boss.introGate(dt);   // v9: entrada de jefe con cine (presagio = 0 pasos de mundo; entrada corta = varios pasos de STEP); sin cine siempre 1
        for (var wi = 0; wi < wn; wi++) { updateWorld(dt); if (!G.Boss.intro || G.state !== 'play') break; }
        break;
      case 'paused':
        G.column(null, function () { stepPause(dt); });
        break;
      case 'cards':
        G.fx.updateShake(dt);
        G.column(null, function () { G.Cards.update(dt); });
        break;
      case 'title':
        G.column(null, function () { G.Cine.titleUpdate(dt); });
        break;
      case 'privacy':
        G.column(null, function () { G.TrackUI.update(dt); });   // T-F1-01: aviso de privacidad (track_ui.js)
        break;
      case 'cine':
        G.column(null, function () { G.Cine.update(dt); });   // v9: cinemática a pantalla completa (solo dibujo y audio; no avanza G.time ni la simulación)
        break;
      case 'gameover':
        G.fx.update(dt);
        G.column(null, function () { G.Base.updateEnd(); });
        break;
    }
    inp.pressed = {}; inp.swipe = 0; inp.dragY = 0;
  }
  function stepPause(dt) {
    switch (G.state) {
      case 'paused':
        if (G.Manual && G.Manual.isOpen()) { if (G.Manual.update(dt)) { G.Manual.close(); G.input.lock = 150; } break; }   // Manual abierto desde la pausa
        if (G.Hud.eqOpen) { if (G.Smith.update(dt)) { G.Hud.eqOpen = false; G.Smith.close(); } break; }   // v8.1: EQUIPO (solo lectura) dentro de la pausa
        if (inp.hit('KeyP', 'Escape')) G.state = 'play';
        else if (inp.hit('KeyB')) G.finish(false);   // abandonar: conserva las partes recogidas y va al botín
        else if (inp.hit('KeyR') && G.mode === 'practice') G.Base.retryPractice();   // práctica: reinicio rápido
        else if (inp.hit('Mouse0')) G.Hud.pauseClick(inp.mouse);   // táctil / ratón: CONTINUAR, CALIDAD, SONIDO, REINICIAR, ABANDONAR
        break;
    }
  }

  G.step = step;   // para tests deterministicos (con ?speed=0 el bucle no avanza solo)

  // ---------------------------------------------------------------- Render
  function buildGround(biome) {
    if (biome === 'tundra') { G.torches = []; G.ritual = null; return G.Tundra.buildGround(); }   // P3: suelo de hielo propio (parches de nieve firme, grietas)
    if (biome === 'panal') { G.torches = []; G.ritual = null; return G.Panal.buildGround(); }
    if (biome === 'crater') { G.torches = []; G.ritual = null; return G.Boss.cz.buildGround(); }   // P6.5: vidrio volcánico y ruinas del hogar   // P5: suelo hexagonal de cera con muros diagonales
    var A = Assets.arena(G.AW, G.AH, { seed: 777, wall: G.WALL });
    G.torches = A.torches; G.ritual = A.ritual;
    return A.canvas;
  }

  function drawJoy(c) {
    var j = inp.joy; if (!j || !j.active) return;
    c.save(); c.globalAlpha = 0.5; c.lineWidth = 4; c.strokeStyle = '#ffe9a0'; c.fillStyle = 'rgba(255,233,160,0.12)';
    c.beginPath(); c.arc(j.ox, j.oy, 52, 0, 6.283); c.fill(); c.stroke();
    c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(j.ox + j.x * 40, j.oy + j.y * 40, 22, 0, 6.283); c.fill(); c.restore();
  }

  // T-F1-08: velo lateral. Fuera de la ventana de juego de 960 (G.simCam) el mundo se ve, pero oscurecido de 0 % (borde de la ventana) a 45 % (borde de la pantalla),
  // color #07050c: nadie gana ventaja por tener un teléfono más ancho y la aparición de enemigos (anillo de 500-580 px) queda dentro del velo.
  var VEIL_A = 0.45;
  function veilBand(c, x0, x1, inner) {   // franja [x0, x1]; inner = x donde el velo vale 0
    if (x1 - x0 < 0.5) return;
    var g = c.createLinearGradient(inner, 0, inner === x0 ? x1 : x0, 0);
    g.addColorStop(0, 'rgba(7,5,12,0)'); g.addColorStop(1, 'rgba(7,5,12,' + VEIL_A + ')');
    c.fillStyle = g; c.fillRect(x0, 0, x1 - x0, G.H);
  }
  function drawVeil(c) {
    if (G.W <= G.SW) return;
    var zm = G.cam.zoom || 1, wx = G.W / 2 + (G.simCam.x - G.cam.x - G.W / 2) * zm, ww = G.SW * zm;   // ventana de juego en pantalla (con el zoom de cámara alrededor del centro)
    var a = G.clamp(wx, 0, G.W), b = G.clamp(wx + ww, 0, G.W);
    veilBand(c, 0, a, a); veilBand(c, b, G.W, b);
  }
  G.drawVeil = drawVeil;
  // Aldea / aviso de privacidad: las franjas fuera de la columna prolongan la columna de píxeles del borde (estirada) y llevan el velo encima
  function sideFill(c) {
    var ox = G.OX; if (!ox) return;
    var cv = c.canvas, rs = cv.width / G.W, sx = Math.round(ox * rs), sx2 = Math.round((ox + G.CW) * rs) - 1;
    c.drawImage(cv, sx, 0, 1, cv.height, 0, 0, ox, G.H);
    c.drawImage(cv, sx2, 0, 1, cv.height, ox + G.CW, 0, G.W - ox - G.CW, G.H);
    veilBand(c, 0, ox, ox); veilBand(c, ox + G.CW, G.W, ox + G.CW);
  }
  G.sideFill = sideFill;

  function draw() {
    var rs = G.rs || 1;
    if (G.Res) G.Res.frame();   // T-F1-07: registro de recursos dibujados (un conjunto por fotograma; lo leen las pruebas)
    G.minFont = (G.state === 'aldea' || G.state === 'gameover' || G.state === 'cards' ) ? G.MIN_UI : 0;
    ctx.setTransform(rs, 0, 0, rs, 0, 0);   // el lienzo puede tener más píxeles que 960x540 (móvil / pantallas HiDPI): se dibuja siempre en coordenadas lógicas
    ctx.imageSmoothingEnabled = false;
    if (G.state === 'aldea') { var sides = G.Aldea.drawSides(ctx); G.column(ctx, function () { G.Aldea.draw(ctx); }); if (!sides) sideFill(ctx); drawJoy(ctx); G.Sys.drawBar(ctx); return; }   // T-F1-08: aldea a todo el ancho (decorado lateral); en los paneles, franjas = borde estirado + velo
    if (G.state === 'privacy') { G.column(ctx, function () { G.TrackUI.draw(ctx); }); sideFill(ctx); return; }
    if (G.state === 'title') { G.Cine.titleDraw(ctx); return; }   // el título pinta su fondo a G.W y centra logotipo y textos (cine_intro.js)
    if (G.state === 'cine') { if (G.OX) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.W, G.H); } G.column(ctx, function () { G.Cine.draw(ctx); }); return; }   // cinemáticas a 960 con franjas negras (pillarbox)
    ctx.fillStyle = '#0d0a14'; ctx.fillRect(0, 0, G.W, G.H);
    if (G.state === 'gameover') { G.column(ctx, function () { G.Hud.draw(ctx); }); return; }   // la pantalla de fin es opaca: no se pinta el mundo detrás (ahorra trabajo y evita textos flotantes fuera de sitio)
    G.syncCam();   // T-F1-08: por si G.W cambió (giro / pantalla completa) desde el último paso
    var off = G.fx.offset();
    ctx.save();
    var zm = G.cam.zoom || 1, P = G.Proj, i, TN = G.Tundra.on, PN = G.Panal.on;
    if (zm !== 1) { ctx.translate(G.W / 2, G.H / 2); ctx.scale(zm, zm); ctx.translate(-G.W / 2, -G.H / 2); }
    P.begin(ctx, G.ground, G.cam.x, G.cam.y, off.x, off.y);   // vista inclinada: suelo prerrenderizado aplastado y mundo con scale(1, isoK); plana: como siempre
    G.Combat.drawZones(ctx);
    G.Weapons.drawGround(ctx);
    if (TN) G.Tundra.drawGround(ctx);   // P3: hoguera (calor y luz), nieve firme animada, aviso de grietas
    if (PN) G.Panal.drawGround(ctx);    // P5: miel (celdas y charcos), avisos de celdas, humo
    G.Enemies.drawGround(ctx, TN ? 1 : 0);   // Tundra: capa base (la bruma va encima; las telegrafías se dibujan después, por encima de ella)
    if (!TN) G.Boss.drawGround(ctx);
    G.fx.drawCorpses(ctx);
    G.Combat.drawGems(ctx);
    var items = G.enemies.filter(function (q) { return q.type !== 'bosspart'; }); items.push(G.player); G.Boss.items(items);
    if (TN) G.Tundra.items(items);   // estalagmitas y hogueras (ordenadas por y con el resto)
    if (PN) G.Panal.items(items);    // pilares de cera (ordenados por y con el resto)
    items.sort(function (a, b) { return (a.sortY != null ? a.sortY : a.y) - (b.sortY != null ? b.sortY : b.y); });
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      P.up(ctx, it.ux != null ? it.ux : it.x, it.uy != null ? it.uy : it.y, P.footOf(it));   // sprites de pie, anclados al punto lógico
      if (it === G.player) G.Player.draw(ctx, G.player); else if (it.draw) it.draw(ctx, it); else G.Enemies.draw(ctx, it);
      P.down(ctx);
    }
    G.Weapons.drawAir(ctx);
    if (PN) G.Panal.drawAir(ctx);    // glóbulos de miel de la Babosa, pulsos del Polinizador
    G.Enemies.drawProjectiles(ctx, TN ? 1 : 0);
    G.fx.draw(ctx);
    var tt = performance.now();
    if (G.ritual) Assets.drawRitualGlow(ctx, G.ritual.x, G.ritual.y, tt, G.ritual.r);
    for (var ti = 0; ti < G.torches.length; ti++) {
      var tq = G.torches[ti];
      P.up(ctx, tq.x, tq.y);
      if (P.iso) ctx.translate(0, ((tq.o && tq.o.candle ? Assets.sprite('candle').height * 1.35 : Assets.sprite('torch').height)) * (1 - P.K));   // el poste horneado en el suelo está aplastado: la llama baja con él
      Assets.drawTorchFire(ctx, tq.x, tq.y, tt, tq.o);
      P.down(ctx);
    }
    var Q = G.Q;
    if (PN) G.Panal.drawAmbient(ctx, tt);    // P5: polen, tinte ámbar y rayos de luz cálidos (en vez de luciérnagas y niebla)
    else {
    if (Q.flies > 0) Assets.drawFireflies(ctx, G.AW, G.AH, tt, { count: Q.flies, view: { x: G.cam.x, y: G.cam.y, w: G.W, h: G.VH } });
    if (Q.fog > 0) Assets.drawFog(ctx, G.AW, G.AH, tt, { alpha: 0.4, layers: Q.fog, view: { x: G.cam.x, y: G.cam.y, w: G.W, h: G.VH } });
    }
    ctx.restore();
    if (TN) {   // P3: bruma de la ventisca (pantalla) y, por encima de ella, telegrafías, proyectiles enemigos y jefe (B.1.3: nunca se tapan)
      G.Tundra.drawHaze(ctx);
      ctx.save();
      if (zm !== 1) { ctx.translate(G.W / 2, G.H / 2); ctx.scale(zm, zm); ctx.translate(-G.W / 2, -G.H / 2); }
      P.beginTf(ctx, G.cam.x, G.cam.y, off.x, off.y);
      G.Enemies.drawGround(ctx, 2);
      G.Boss.drawGround(ctx);
      G.Enemies.drawProjectiles(ctx, 2);
      ctx.restore();
    }
    if (Q.vig) ctx.drawImage(Assets.vignette(G.W, G.H, { strength: 0.8 }), 0, 0);
    if (TN) G.Tundra.drawVignette(ctx);   // escarcha del Frío en bordes y esquinas
    drawVeil(ctx);   // T-F1-08: velo lateral fuera de la ventana de juego (solo con G.W > 960)
    if (G.Ending && G.state === 'play' && G.Ending.victoryOn()) G.Ending.drawVictory(ctx);   // v9 F3: victoria in-world (barras, desaturado, la última brasa)
    G.Hud.draw(ctx);
    drawJoy(ctx);
    if (G.state === 'play') G.Sys.drawBar(ctx);
    if (window.Diag) Diag.drawNotice(ctx);   // aviso discreto tras un error registrado
  }

  // ---------------------------------------------------------------- Bucle
  var last = 0, acc = 0;
  G.resetClock = function () { last = performance.now(); acc = 0; };   // tras una pausa del navegador: sin saltos de tiempo
  function frame(t) {
    var raw = t - last, d = Math.min(100, raw); last = t; acc += d * G.speed;
    try { var sv = G.Save.data.stats; sv.playMs += d; if (sv.playMs - (G._pmSaved || 0) > 30000) { G._pmSaved = sv.playMs; G.Save.save(); } } catch (ep) { /* contador de tiempo de juego (stats.playMs) */ }
    G.Sys.frame(raw);
    var n = 0, maxN = Math.ceil(6 * G.speed);
    try {   // T-F0-11: un fallo en un fotograma se registra (Diag) y el bucle sigue; no se deja la pantalla congelada o en negro
      while (acc >= G.STEP && n < maxN) { step(); acc -= G.STEP; n++; }
      if (n === maxN) acc = 0;
      if (G.rngGuard) { G._inDraw = true; try { draw(); } finally { G._inDraw = false; } } else draw();
    } catch (ef) { acc = 0; if (window.Diag) Diag.log(ef && ef.message, { kind: 'fotograma', stack: ef && ef.stack }); console.error(ef); }
    requestAnimationFrame(frame);
  }

  // Envuelve las funciones de G.fx para marcar _inFx (solo con la guardia activa)
  function guardFx() {
    var fx = G.fx; if (!fx) return;
    Object.keys(fx).forEach(function (k) {
      var f = fx[k]; if (typeof f !== 'function') return;
      fx[k] = function () { G._inFx++; try { return f.apply(this, arguments); } finally { G._inFx--; } };
    });
  }
  G.init = function () {
    if (G.rngGuard) guardFx();
    canvas = document.getElementById('game'); ctx = canvas.getContext('2d');
    G.ctx = ctx; canvas.focus();
    bindInput();
    G.Save.applyUrl();
    if (G.Track) G.Track.init();   // T-F1-01: analítica con consentimiento (apagada por defecto; ver track.js)
    G.Sys.init(canvas);   // móvil: escala, calidad, pausa automática, audio, pantalla completa (mobile.js)
    G.Proj.initFromUrl();   // vista plana (por defecto) o inclinada (?view=iso / Ajustes)
    G.shakeMul = (G.Save.data.settings && G.Save.data.settings.shake) ? 1 / 3 : 1;   // accesibilidad: reducir sacudidas
    G.Tree.sync();
    var bq = /[?&]biome=(\w+)/.exec(Dev.search) || (G.Minis && G.Minis.urlBiome() ? [0, G.Minis.urlBiome()] : null); if (bq) { Assets.setBiome(bq[1]); G.biomeUrl = bq[1]; }   // 'tundra' no existe en assets.js: setBiome devuelve false
    else if (G.Save.data.biome) Assets.setBiome(G.Save.data.biome);
    G.ground = buildGround(G.biomeUrl === 'tundra' ? 'tundra' : G.biomeUrl === 'panal' ? 'panal' : null); G.groundBiome = G.biomeUrl === 'tundra' ? 'tundra' : G.biomeUrl === 'panal' ? 'panal' : Assets.getBiome();   // (el suelo de la Tundra lo hornea tundra.js con Assets.arena)
    G.reset();
    G.Aldea.open(false);
    var boot = function () {
      if (!G.bossUrl && !G.huntUrl && /[?&]direct=1/.test(Dev.search)) G.startGame();   // FUSION v1: abre la aldea como el original; ?direct=1 salta a la partida (pruebas / bots)
      if (G.bossUrl || G.huntUrl || /[?&]assault=1/.test(Dev.search)) G.startGame();   // ?boss=pastor / ?hunt=pastor: salta directo a la pelea (cacería con &practice=1: práctica)
    };
    if (!(G.Cine && G.Cine.boot(boot))) { if (G.Track) G.Track.prompt(boot); else boot(); }   // sin título (?cine=0): el aviso de privacidad, si toca, sale antes de la partida directa   // v9: pantalla de título + intro (solo URL limpia o ?cine=1; ?cine=0 y los bots la saltan)
    requestAnimationFrame(function (t) { last = t; frame(t); });
  };
})();
