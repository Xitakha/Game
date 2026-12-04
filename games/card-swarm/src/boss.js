/* boss.js - Jefes v4 (fase J1): infraestructura de jefes + El Pastor Corrupto rediseñado (DESIGN-v4-jefes.md 3.2 y 5).
   Qué hay aquí: datos del jefe (fases, ataques, partes, debilidades, Peligro), máquina de fases con puerta inmune de 3 s, máquina de ataques
   (telegrafía -> acción -> recuperación) con hitboxes por parte (Assets.bossAnchors), partes rompibles con trofeo, ventanas de daño, Furia,
   ataque desesperado, tope de adds y proyectiles, arena con troncos, zarzal (F2) y perímetro ardiente (F3), intro de 3,5 s, barra de vida grande,
   cámara/zoom y gancho para el bot (G.Boss.hazards()). El arte viene de Assets.drawBoss / bossAnchors / drawBossTele / drawBossWave (assets_boss.js).
   J2: el motor es genérico por jefe. Karceron (boss_karceron.js) y Letea (boss_letea.js) se registran en S.DEFS / S.ATKS / S.ATK y enganchan sus ganchos en DEFS[id].h
   (setup, anchors, move, okNow, onGate, onDespair, updDespair, onBreak, partMul, bodyHit, draw, drawGround, items, hazards, intro...); utilidades en S.u.
   El jefe vive en G.enemies (type 'boss') y sus partes son entidades hijas (type 'bosspart', e.partOf): así Combat.nearest/inRange/chain funcionan sin cambios.
   Reloj: G.time sigue corriendo (temporizadores); G.runT es el reloj de la RUN y se congela mientras el jefe vive. */
(function () {
  'use strict';
  var G = window.G, B = G.B, fx = G.fx, E = G.Enemies, S = G.Boss = {};
  var DEG = Math.PI / 180, TAU = Math.PI * 2;

  function PL() { return G.player; }
  function ease(u) { u = G.clamp(u, 0, 1); return u * u * (3 - 2 * u); }
  function angTo(e, p) { return Math.atan2(p.y - e.y, p.x - e.x); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(G.rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function sfx(n, o) { G.sfx(n, o); }

  // Stingers propios por jefe y fase (assets_peligro.js los registra en G.Snd); sin ese archivo no suena nada y no pasa nada
  S.stinger = function (kind, e) { try { G.Snd.play(kind === 'part' || kind === 'prep' || kind === 'peligro' ? 'stg_' + kind : 'stg_' + ((e && e.id) || (S.e && S.e.id) || 'pastor') + '_' + kind); } catch (x) { /* audio opcional */ } };

  // ================================================================= TABLAS
  var ATKS = S.ATKS = {     // b = jefe dueño del ataque (por defecto el Pastor); tele = telegrafía (ms) antes del Peligro; dmg = daño base; sig = ataque firma (>= 25 de daño: doble contorno + viñeta)
    barrido:   { name: 'Barrido de cayado',  tele: 800,  cd: 5000,  dmg: 24, phases: [1, 2, 3] },
    embestida: { name: 'Embestida del carnero', tele: 900, cd: 9000, dmg: 30, phases: [1, 2, 3], sig: true },
    pisoton:   { name: 'Pisotón sísmico',    tele: 700,  cd: 8000,  dmg: 20, phases: [1, 2, 3] },
    salto:     { name: 'Salto aplastante',   tele: 1000, cd: 10000, dmg: 30, phases: [1, 2, 3], sig: true },
    abanico:   { name: 'Abanico de espinas', tele: 600,  cd: 6000,  dmg: 10, phases: [1, 2, 3] },
    llamada:   { name: 'Llamada del rebaño', tele: 800,  cd: 22000, dmg: 0,  phases: [1, 2, 3] },
    esporas:   { name: 'Esporas del Rebaño', tele: 1000, cd: 12000, dmg: 8,  phases: [2, 3] },
    estampida: { name: 'Estampida',          tele: 700,  cd: 14000, dmg: 24, phases: [3], sig: true }
  };
  var ATK = S.ATK = {};
  var DEFS = S.DEFS = {
    pastor: {
      id: 'pastor', name: 'El Pastor Corrupto', title: 'Bestia del Rebaño', hp: 6000, r: 74,
      phases: [   // thr = umbral de HP (fracción) para pasar a la siguiente; cad = pausa entre ataques; spd = velocidad de paso
        { n: 'El Rebaño',      thr: 0.65, cad: 2800, spd: 65, music: 0.55, spawn: { mul: 0.25, allow: { worm: 1, archer: 1, bomb: 1 }, cap: 15 } },
        { n: 'La Corrupción',  thr: 0.30, cad: 2300, spd: 80, music: 0.78, spawn: { mul: 0.25, allow: { worm: 1, archer: 1, fanner: 1 }, cap: 15 } },
        { n: 'Cenizas',        thr: 0,    cad: 1900, spd: 95, music: 1.0,  spawn: { mul: 0, allow: {}, cap: 0 } }
      ],
      despairAt: 0.08, despair: 'Éxtasis del Rebaño',
      parts: {   // pct = medidor de rotura como fracción del HP del jefe; hz = multiplicador de daño a la parte
        cuernos: { name: 'Cuernos', pct: 0.09, hz: 1.15, trophy: 'horn',   r: 30 },
        cayado:  { name: 'Cayado',  pct: 0.08, hz: 1.15, trophy: 'staff',  r: 26 },
        vellon:  { name: 'Vellón',  pct: 0.11, hz: 1.15, trophy: 'fleece', r: 34 }
      },
      weak: [{ tag: 'fire', mul: 1.25, phases: [1, 2] }, { tag: 'steel', mul: 1.25, phases: [3] }],
      resist: [{ tag: 'poison', mul: 0.8 }],
      hpCal: 4.0, // calibración con el bot (README, Jefes v4): la fórmula del doc (6000 a 9 min) supone DPS_ref p50 = 80; el DPS real medido contra el jefe es ~210 (p25 ~120, p75 ~300),
                  // así que el HP efectivo es 6000 x 4,0 = 24000 a 9 min (18000 a 7 min, 26400 a 10) y la duración del p50 sale en ~120 s. ?hpcal=<n> lo fuerza para pruebas.
      brasas: 12, brasasPart: 4, pf: 2, pfFirst: 3   // v5: antes 150 / 40
    }
  };
  var TROPHY = S.TROPHY = {   // trofeo -> sprite (Assets) y nombre; cada trofeo cuenta como 1 Esencia (parts.rare)
    horn:   { spr: 'trophy_pastor_horn',   name: 'Cuerno del Pastor' },
    staff:  { spr: 'trophy_pastor_staff',  name: 'Cayado Astillado' },
    fleece: { spr: 'trophy_pastor_fleece', name: 'Vellón Calcinado' }
  };
  // Peligro I-V (J3, DESIGN 4.3). Todo acumulativo: hp/dmg/tele/adds/cap/fury/part/derr/regrow ya existían; J3 añade las variantes por jefe:
  //   v3 = ataque nuevo/variante (Pastor: Embestida doble; Karceron: Lluvia de 9 brasas; Letea: Rayo con 6 desde la F1), x2 = dos ataques desesperados seguidos ("Último aliento", V),
  //   troph = trofeos por parte rota (2 desde IV), rare = prob. extra de Esencia al vencer, gmul = multiplicador de partes garantizadas, pfx = PF extra la primera vez (III y V).
  var PEL = S.PELIGRO = [null,
    { n: 1, hp: 1.00, dmg: 1.00, tele: 1.00, adds: 0, cap: 4, fury: 150000, part: 1.0, brasas: 1.00, troph: 1, rare: 0,    gmul: 1.00, pfx: 0 },
    { n: 2, hp: 1.15, dmg: 1.10, tele: 0.90, adds: 1, cap: 4, fury: 150000, part: 1.0, brasas: 1.25, troph: 1, rare: 0.15, gmul: 1.25, pfx: 0 },
    { n: 3, hp: 1.30, dmg: 1.20, tele: 0.90, adds: 1, cap: 4, fury: 150000, part: 1.0, brasas: 1.50, troph: 1, rare: 0.30, gmul: 1.50, pfx: 1, v3: true, mets: 9 },
    { n: 4, hp: 1.50, dmg: 1.30, tele: 0.90, adds: 1, cap: 4, fury: 120000, part: 1.3, brasas: 1.75, troph: 2, rare: 0.45, gmul: 1.75, pfx: 0, v3: true, mets: 9, derr: 0.8, regrow: 14000 },
    { n: 5, hp: 1.75, dmg: 1.40, tele: 0.90, adds: 1, cap: 6, fury: 120000, part: 1.3, brasas: 2.00, troph: 2, rare: 0.60, gmul: 2.00, pfx: 1, v3: true, mets: 9, derr: 0.8, regrow: 14000, x2: true }];
  S.ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  function nPh(e) { return e.def.phases.length; }   // P4: Yarlak tiene 4 fases (Pastor, Karceron y Letea 3)
  if (G.pelx) G.pelx.split(',').forEach(function (kv) {   // calibración: ?pelx=hp:1.1,dmg3:1.05 (sin sufijo: niveles II-V; con sufijo: solo ese nivel)
    var a = kv.split(':'), m = /^([a-z]+)(\d)?$/.exec(a[0]); if (!m) return;
    for (var i = 2; i <= 5; i++) if (!m[2] || +m[2] === i) PEL[i][m[1]] = parseFloat(a[1]);
  });
  // F2 lote 1 (studio/docs/BALANCE-F2.md, sección 6): capa de CAMPAÑA encima de la tabla de Peligro. Solo vale fuera del reto diario: el reto (r2/k2, calibrado
  // en CALIBRACION-KITS.md) sigue con PEL y los pelHp / pelOver de cada jefe tal cual. ?dev=1&baltab=camp|reto fuerza una capa (bots: kit_bot.js corre el reto).
  //   pel[n]: campos que pisan la fila n de PEL; boss[id].pelHp: multiplicador de HP por Peligro de ese jefe (sustituye a DEFS[id].pelHp);
  //   boss[id].pelOver[n]: campos que pisan el pelOver del jefe en ese Peligro (lote 2).
  var CAMP = S.CAMP = {
    pel: { 2: { hp: 1.25, dmg: 1.15 } },                              // Peligro II (antes 1,15 / 1,10): en Bosque, Cripta y Asfódelo II no era más difícil que I
    boss: {
      karceron: { pelHp: [null, 1.75, 1.95, 2.0, 2.0, 2.2] },    // Karceron I-III (lote 1; antes 1,0 / 1,08 / 1,18; bot hábil 96 / 94 / 92 %) y IV-V (lote 3; antes 1,5 / 1,75: IV tenía menos HP que III)
      letea: { pelOver: { 2: { dmg: 1.10 } } },                   // F2 lote 2 (BALANCE-F2.md 7): Letea II daño x1,05 -> x1,10 (bot hábil II 51 -> 41 %, I 55 %; antes II = I). IV-V: techo de expertos, no se toca
      yarlak: { pelHp: [null, 1.15, 1.25, 1.3, 1.7, 1.85] },     // F2 lote 3 (BALANCE-F2.md 8): IV-V x1,5 / x1,75 -> x1,7 / x1,85; lote 4 (sección 9): I x1,0 -> x1,15 (bot hábil I 79 -> 65 %)
      melaria: { pelHp: [null, 1.15, 1.25, 1.3, 1.7, 1.85] },     // F2 lotes 3 y 4: igual que Yarlak (I 77 -> 69 %)
      cenizar: { pelHp: [null, 1.0, 1.15, 1.2, 1.3, 1.4], pelOver: { 2: { dmg: 1.10 } } }   // F2 lote 4 (sección 9): Cenizar II HP x1,1 -> x1,15 y daño x1,05 -> x1,10 (bot hábil II 75 -> 55 %; I 70, III 53; antes II >= I). Resto = su tabla (?cphp5 solo en el reto)
    }
  };
  if (G.pelx) G.pelx.split(',').forEach(function (kv) {   // ?pelx= también pisa la capa de campaña (si no, en campaña no se vería)
    var a = kv.split(':'), m = /^([a-z]+)(\d)?$/.exec(a[0]); if (!m) return;
    for (var i = 2; i <= 5; i++) if ((!m[2] || +m[2] === i) && CAMP.pel[i] && CAMP.pel[i][m[1]] != null) CAMP.pel[i][m[1]] = parseFloat(a[1]);
  });
  S.campOn = function () { var f = /[?&]baltab=(camp|reto)/.exec(Dev.search); return f ? f[1] === 'camp' : !G.daily; };
  // ?dev=1&campx=letea.hp2:1.25,letea.dmg2:1.15 (exploración): pisa la capa de campaña de un jefe (hpN = pelHp del Peligro N; otro campo = su pelOver de campaña)
  var campxDone = false;
  function campInit() {
    if (campxDone) return; campxDone = true;
    var m0 = /[?&]campx=([\w.:,]+)/.exec(Dev.search); if (!m0) return;
    m0[1].split(',').forEach(function (kv) {
      var a = /^(\w+)\.([a-z]+)(\d):([\d.]+)$/.exec(kv); if (!a || !DEFS[a[1]]) return;
      var cb = CAMP.boss[a[1]] = CAMP.boss[a[1]] || {}, n = +a[3], v = parseFloat(a[4]);
      if (a[2] === 'hp') { cb.pelHp = (cb.pelHp || DEFS[a[1]].pelHp || PEL.map(function (r, i) { return r && (CAMP.pel[i] && CAMP.pel[i].hp != null ? CAMP.pel[i].hp : r.hp); })).slice(); cb.pelHp[n] = v; }
      else { cb.pelOver = cb.pelOver || {}; cb.pelOver[n] = cb.pelOver[n] || {}; cb.pelOver[n][a[2]] = v; }
    });
    pelCache = {};
  }
  function bossOver(id, n) {   // pelOver del jefe con la capa de campaña encima (null si no hay)
    var o = DEFS[id] && DEFS[id].pelOver && DEFS[id].pelOver[n], cb = S.campOn() && CAMP.boss[id], co = cb && cb.pelOver && cb.pelOver[n];
    return co ? Object.assign({}, o || {}, co) : o || null;
  }
  var pelCache = {};
  function pel() {
    campInit();
    var n = G.clamp(Math.round(G.peligro || 1), 1, 5), D = S.e && S.e.def, camp = S.campOn(), o = D && bossOver(D.id, n), cp = camp && CAMP.pel[n];   // P6.5: un jefe puede suavizar la tabla común (Cenizar: daño y telegrafía de II-V)
    if (!o && !cp) return PEL[n];
    var key = n + '|' + (camp ? 1 : 0) + '|' + (o ? D.id : ''), c = pelCache[key];
    if (c && c.src === PEL[n]) return c.m;
    var m = Object.assign({}, PEL[n], cp || {}, o || {});   // el pelOver del jefe manda sobre la capa común (como antes sobre PEL)
    pelCache[key] = { src: PEL[n], m: m }; return m;
  }
  S.pel = pel;
  S.pelHpOf = function (id, n) { campInit(); var cb = S.campOn() && CAMP.boss[id], ph = cb && cb.pelHp ? cb.pelHp : DEFS[id] && DEFS[id].pelHp; if (ph) return ph[n]; var cp = S.campOn() && CAMP.pel[n]; return cp && cp.hp != null ? cp.hp : PEL[n].hp; };   // HP x Peligro que ve el jugador (Portal y Vesper)
  S.pelDmgOf = function (id, n) { campInit(); var o = bossOver(id, n); if (o && o.dmg != null) return o.dmg; var cp = S.campOn() && CAMP.pel[n]; return cp && cp.dmg != null ? cp.dmg : PEL[n].dmg; };
  S.durMul = function (min) {
    var m = min == null ? G.RUN_LEN / 60000 : min;
    if (m <= 7) return 0.75; if (m >= 10) return 1.1;
    return m <= 9 ? 0.75 + 0.25 * (m - 7) / 2 : 1 + 0.1 * (m - 9);
  };
  S.bossHp = function (id) { return Math.round(DEFS[id].hp * (G.dbgHpCal || (G.B.famOf && G.B.famOf() && DEFS[id].hpCalFam) || DEFS[id].hpCal || 1) * S.durMul() * G.Loot.dur().bossHp * S.pelHpOf(id, pel().n) * (G.huntHpMul || 1)); };   // cacería x0,75, práctica x0,5 (DESIGN 4.2)
  S.BIOME_BOSS = { bosque: 'pastor', cripta: 'karceron', asfodelo: 'letea', tundra: 'yarlak', panal: 'melaria', crater: 'cenizar' };   // el bioma del Portal decide el jefe
  S.bossFor = function (biome) { var id = S.BIOME_BOSS[biome] || 'pastor'; return DEFS[id] ? id : 'pastor'; };
  // Salida (px) que el jugador necesita para librarse de cada ataque (README: tablas por jefe). Peligro acorta la telegrafía, pero nunca por debajo de la regla de esquiva
  // 250 ms de reacción + 1000 x salida / 190 + 100 ms de margen de decisión (DESIGN 1.2: "Peligro puede acortar la telegrafía como máximo -15 %"; aquí además se respeta la regla).
  var EXIT = S.EXIT = { barrido: 95, embestida: 55, pisoton: 60, salto: 130, abanico: 30, esporas: 70, estampida: 55,
    k_martillo: 100, k_munon: 90, k_grilletes: 115, k_brasas: 65, k_aliento: 130, k_costillas: 20, k_erupcion: 140, k_marea: 218,
    l_mordisco: 35, l_acido: 60, l_aliento: 60, l_rayo: 55, l_coletazo: 75 };
  function teleMs(name) {
    var d = ATKS[name], big = d.dmg >= 25, t = Math.max(d.tele * pel().tele, Math.min(d.tele, big ? (d.ice ? 800 : 600) : 400));
    // P4 (Tundra, B.1.2): los ataques de `ice:true` siguen la regla del hielo tele >= 250 + 220 + 1000 x salida / 190 (+220 ms de arrancar = tau) y los de >= 25 de daño nunca bajan de 800 ms
    if (EXIT[name] != null) t = Math.max(t, Math.min(d.tele, d.ice ? 470 + 1000 * EXIT[name] / 190 : 250 + 1000 * EXIT[name] / 190 + 100));
    var tk = d.b && DEFS[d.b] && DEFS[d.b].teleK; if (tk && !d.noTeleK) t *= tk;   // P6.5: calibración por jefe (Cenizar +20 %)
    return Math.round(t);
  }
  S.teleMs = teleMs;   // pruebas: regla de esquiva sobre todos los ataques (tests.js boss)

  var LOGS = [[520, 260], [920, 260], [360, 450], [1080, 450], [560, 620], [880, 620]];
  var BRIERS = [[110, 100], [1330, 100], [110, 710], [1330, 710], [720, 74], [720, 736], [74, 405], [1366, 405]];

  // ================================================================= ESTADO
  S.reset = function () {
    S.e = null; S.active = false; S.dying = null; S.intro = null; S.defeated = false;
    S.obs = []; S.rubble = []; S.waves = []; S.briers = []; S.spikes = []; S.cracks = [];
    S.inset = 0; S.insetOn = false; S.insetT = 0; S.burnTk = 0; S.brierTk = 0;
    S.cds = {}; S.combatT = 0; S.fury = 1; S.furyStep = 0;
    S.flash = 0; S.tint = 0; S.ghost = 1; S.ghostT = 0; S.barFill = 1; S.noHurt = 0; S.sigP = 0; S.lastFull = 0; S.title = 0;
    S.A = {};   // estado de arena del jefe activo (Karceron / Letea: lava, charcos, marea...)
    G.frozen = false; G.cam.zoom = 1;
  };
  S.reset();

  // ================================================================= SPAWN
  function mkPart(e, k, x, y, r, meter, hz) {   // entidad hija (parte rompible, herida cauterizable...) con los campos que espera Combat
    return { type: 'bosspart', partOf: e, key: k, x: x, y: y, r: r, hp: 1e9, maxHp: 1e9, dead: false, spawnT: 0, flash: 0, meter: meter, meterMax: meter, hz: hz, expT: 0,
      kx: 0, ky: 0, face: 1, anim: 0, numAcc: 0, numT: 0, dotAcc: 0, dotT: 0, burnT: 0, poisonT: 0, poisonN: 0, bleedT: 0, slowT: 0, stunT: 0, vaporCd: 0, acc: { fire: 0, poison: 0, blood: 0 }, boomDepth: 0, lastTag: 'neutral' };
  }
  S.spawn = function (id) {
    var D = DEFS[id] || DEFS.pastor, p = PL(), P = pel();
    S.reset();
    var hp = S.bossHp(D.id), x = G.AW / 2, y = G.AH / 2 - 40, h = D.h || {};
    if (h.pos) { var q0 = h.pos(p); x = q0.x; y = q0.y; }
    else if (G.dist(x, y, p.x, p.y) < 260) x = G.AW / 2 + (p.x < G.AW / 2 ? 260 : -260);
    var e = E.spawn('boss', x, y, { hp: hp });
    e.x = x; e.y = y; e.r = D.r; e.hp = e.maxHp = hp; e.spawnT = 0; e.spawnMax = 1;
    e.def = D; e.id = D.id; e.immune = true; e.phase = 1; e.mode = 'intro'; e.bst = 'idle'; e.face = p.x >= x ? 1 : -1;
    e.broken = {}; Object.keys(D.parts).forEach(function (k) { e.broken[k] = false; });
    e.parts = {}; e.exps = []; e.lift = h.pos ? 0 : 700; e.alpha = 0; e.roar = 0; e.cadMul = 1;
    e.cadT = 1500; e.atk = null; e.bag = []; e.last = null; e.lastHit = {}; e.moveAmt = 0; e.curSpd = 0; e.stagT = 0; e.gateT = 0; e.despDone = false;
    e.sortY = y + 88; e.partsBroken = []; e.despT = 0; e.enrageSaid = false; e.despLeft = pel().x2 ? 2 : 1;   // Peligro V: dos ataques desesperados seguidos ("Último aliento")
    Object.keys(D.parts).forEach(function (k) {
      var pd = D.parts[k]; e.parts[k] = mkPart(e, k, x, y, pd.r, pd.pct * hp * P.part, pd.hz); G.enemies.push(e.parts[k]);
    });
    if (h.setup) h.setup(e, p);
    else LOGS.forEach(function (l) { S.obs.push({ x: l[0], y: l[1], r: 28, dead: false, shake: 0, sortY: l[1] + 6 }); });
    S.obs.forEach(function (o) { S.pushOutOne(o, p, p.r); });
    S.e = e; S.active = true; G.frozen = true;
    if (G.Loot.run) G.Loot.run.boss = { id: D.id, won: false, parts: [] };
    S.intro = { t: 0, landed: false, roared: false, music: false, seen: (!!(G.Save.data.bossSeen && G.Save.data.bossSeen[D.id]) || G.mode === 'practice') && !G.noSeen, skipped: false };
    // v9 fase 2: capa de cinemática sobre la intro in-world. mode 'off' = intro de siempre (3,5 s); 'long' = 1 s de presagio (el mundo no corre) + la intro; 'short' = la misma intro en 1,6 s (varios pasos por tick)
    S.intro.real = 0; S.intro.acc = 0; S.intro.mode = G.nointro ? 'off' : G.Cine && G.Cine.entryMode ? G.Cine.entryMode(D.id) : 'off';
    if (S.intro.mode !== 'off') { S.intro.pre = S.intro.mode === 'long' ? G.Cine.PRE : 0; S.intro.len = S.intro.mode === 'long' ? G.Cine.PRE + 3500 : G.Cine.SHORT; try { G.Cine.entryStart(e, S.intro); } catch (xc) { S.intro.mode = 'off'; S.intro.pre = 0; } }
    if (G.nointro) { S.intro.t = 3490; S.intro.seen = true; S.intro.landed = S.intro.roared = S.intro.music = true; e.lift = 0; e.alpha = 1; e.rise = 1; }
    try { Assets.music.setIntensity(0.3); } catch (x1) { /* audio */ }
    return e;
  };

  // ================================================================= OBSTÁCULOS
  S.pushOutOne = function (o, who, r) {   // saca a `who` (x,y) del círculo o
    if (o.dead) return;
    var dx = who.x - o.x, dy = who.y - o.y, d = Math.hypot(dx, dy), min = o.r + r;
    if (d < min) { if (d < 0.01) { dx = 1; dy = 0; d = 1; } who.x = o.x + dx / d * min; who.y = o.y + dy / d * min; }
  };
  S.collide = function (who, r) { for (var i = 0; i < S.obs.length; i++) S.pushOutOne(S.obs[i], who, r); };
  S.blocks = function (x, y, r) {
    for (var i = 0; i < S.obs.length; i++) { var o = S.obs[i]; if (!o.dead && Math.hypot(o.x - x, o.y - y) < o.r + r * 0.5) { o.shake = 120; return true; } }
    return false;
  };
  function destroyLog(o) {
    o.dead = true; S.rubble.push({ x: o.x, y: o.y });
    fx.puff(o.x, o.y, 4); fx.dust(o.x, o.y, 10); fx.burst(o.x, o.y, 14, '#8a5a30', 220, 600, 4, { g: 260 });
    fx.ring(o.x, o.y, 10, 70, 300, '#c89060', 4); fx.shake(8, 250); sfx('explosion', { pitch: 0.9, vol: 0.7 });
  }

  // ================================================================= UTILIDADES DE COMBATE
  function dmgMul() { return pel().dmg * G.Loot.dur().bossDmg * S.fury; }
  var HIT_CAP = 32;   // DESIGN 1.0: "el 1.er golpe de un ataque grande nunca pasa de 30": el daño de Peligro (+10 %/nivel) no lo sube de ~32 (la Furia sí multiplica encima)
  function hurt(e, base, src, o) {
    var p = PL(); if (p.dead || S.noHurt > 0) return false;
    var b = base * pel().dmg * G.Loot.dur().bossDmg; if (base <= HIT_CAP && b > HIT_CAP) b = HIT_CAP;
    return G.Player.hurt(p, b * S.fury, e.x, e.y, o ? (o.src = src, o) : { src: src });
  }
  S.shoot = function (x, y, ang, speed, dmg) {
    var n = 0, L = G.projectiles;
    for (var i = 0; i < L.length; i++) if (L[i].team === 'e') n++;
    if (n >= 60) return false;
    E.shoot('e', x, y, ang, speed, dmg * dmgMul(), 'proj_boss_thorn', { r: 7, life: 3600, fb: 'thorn', src: 'boss_abanico' });
    return true;
  };
  function addsAlive() { var n = 0; for (var i = 0; i < G.enemies.length; i++) if (!G.enemies[i].dead && G.enemies[i].bossAdd) n++; return n; }
  function normalsAlive() { var n = 0; for (var i = 0; i < G.enemies.length; i++) { var q = G.enemies[i]; if (!q.dead && q.type !== 'boss' && q.type !== 'bosspart' && !q.bossAdd) n++; } return n; }
  S.addsAlive = addsAlive;
  function anchors(e) { return e.def.h && e.def.h.anchors ? e.def.h.anchors(e) : Assets.bossAnchors('pastor', S.stateOf(e)); }
  function hk(e, n) { return e && e.def && e.def.h && e.def.h[n]; }

  // exposición (ventana de daño / derribo / aturdido): gana el mayor multiplicador activo
  function expose(e, mul, ms, kind) {
    e.exps.push({ mul: mul, t: ms, max: ms, kind: kind });
    if (kind !== 'stun' && kind !== 'derribo') { sfx('card_select', { pitch: 1.6, vol: 0.6 }); }
  }
  S.expo = function (e) {
    var best = { mul: 1, t: 0, max: 1, kind: null };
    for (var i = 0; i < e.exps.length; i++) { var x = e.exps[i]; if (x.mul > best.mul || (x.mul === best.mul && x.t > best.t)) best = x; }
    return best;
  };

  // ================================================================= DAÑO RECIBIDO (hooks de combat.js)
  // Multiplicadores del jefe: puerta de fase, debilidades/resistencias, Vellón, ventanas. Devuelve el daño real a HP (con deduplicado de área cuerpo+parte).
  S.mulIn = function (e, dmg, tag, o) {
    if (e.immune || e.dying || e.mode === 'intro') { S.lastFull = 0; return 0; }
    var D = e.def, m = 1, i;
    for (i = 0; i < D.weak.length; i++) if (D.weak[i].tag === tag && D.weak[i].phases.indexOf(e.phase) >= 0) m *= D.weak[i].mul;
    for (i = 0; i < D.resist.length; i++) if (D.resist[i].tag === tag) m *= D.resist[i].mul;
    if (e.id === 'pastor' && !e.broken.vellon && !(o && o.viaPart)) m *= 0.8;          // lana gruesa
    if (D.h && D.h.mulExtra) m *= D.h.mulExtra(e, tag, o);
    m *= S.expo(e).mul;
    var full = dmg * m; S.lastFull = full;
    if (o && !o.proj && !o.dot) {                                  // golpes de área/aura/orbital: cuerpo + parte cuentan una sola vez
      var key = o.id || tag, last = e.lastHit[key];
      if (last != null && G.time - last < 120) return 0;
      e.lastHit[key] = G.time;
    }
    if (D.h && D.h.bodyHit && !(o && o.viaPart) && !(o && o.dot)) D.h.bodyHit(e, full, o, tag);   // Karceron: el pecho abierto llena el medidor del Núcleo
    if (e.id === 'pastor' && !e.broken.vellon && !(o && o.viaPart) && !(o && o.dot)) {   // el Vellón (en el lomo, dentro del cuerpo) se desgasta con el daño al cuerpo: 22 % de cada golpe
      var vp = e.parts.vellon; vp.meter -= full * 0.22; vp.flash = 60;
      if (vp.meter <= 0 && !vp.dead) S.breakPart(e, vp);
    }
    return full;
  };
  S.dealPart = function (pe, base, o) {
    var e = pe.partOf;
    if (!e || e.dead || pe.dead || e.mode === 'intro') return 0;
    if (e.submerged && !e.dying) {   // Letea hundida: el cuerpo es inmune pero las cabezas siguen vivas (se pueden romper)
      var sd = base * G.B.cardDmgMul; pe.meter -= sd * pe.hz; pe.flash = 80;
      if (pe.meter <= 0 && !pe.dead) S.breakPart(e, pe);
      return sd;
    }
    if (e.immune) return 0;
    var o2 = {}, k; for (k in o) o2[k] = o[k];
    o2.viaPart = pe;
    var hp = hk(e, 'partMul'), pm = hp ? hp(e, pe, o) : 1;
    var dealt = G.Combat.deal(e, base * pm, o2);
    pe.meter -= S.lastFull * pe.hz; pe.flash = 80;
    if (hk(e, 'onPartHit')) e.def.h.onPartHit(e, pe, o, dealt);
    if (pe.meter <= 0 && !pe.dead && !e.dead) S.breakPart(e, pe);
    return dealt;
  };
  // Suelo de HP en los umbrales de fase (la transición dispara la puerta inmune) y disparo del ataque desesperado
  S.afterHit = function (e) {
    if (e.dying || e.mode === 'intro') return;
    if (!(e.hurtCd > 0)) { e.hurtT = 110; e.hurtCd = 380; }   // destello de daño del sprite como mucho cada 380 ms (si no, parpadea sin parar)
    var D = e.def, flo;
    if (e.phase < nPh(e) && e.mode !== 'gate') {
      flo = D.phases[e.phase - 1].thr * e.maxHp;
      if (e.hp <= flo) { e.hp = flo; S.startGate(e); }
    } else if (e.phase === nPh(e) && e.despLeft > 0 && e.mode === 'fight') {
      flo = (e.despDone ? 0.03 : D.despairAt) * e.maxHp;   // 8 % el primero; el segundo (Peligro V) a 3 %
      if (e.hp <= flo) { e.hp = flo; S.startDespair(e); }
    } else if (e.mode === 'despair' && e.despLeft > 0) {
      flo = 0.03 * e.maxHp; if (e.hp < flo) e.hp = flo;   // el HP no baja del 3 % hasta que llegue el segundo desesperado
    }
  };

  // ================================================================= PARTES
  S.breakPart = function (e, pe) {
    var D = e.def, pd = D.parts[pe.key];
    pe.dead = true; e.broken[pe.key] = true; e.partsBroken.push(pe.key);
    fx.part('fx_part_break', pe.x, pe.y, 0, 0, 420, { anim: true, sc: 1, add: true });
    fx.burst(pe.x, pe.y, 12, '#ffd27a', 240, 600, 4, { add: true }); fx.ember(pe.x, pe.y, 6, 14);
    fx.hit(80); fx.shake(6, 200); fx.vibe('part'); fx.pulse(0.2, '#ffd27a'); sfx('boss_roar', { pitch: 1.7, vol: 0.55 }); sfx('hit_heavy', { pitch: 0.8 }); if (D.h && D.h.partStinger) D.h.partStinger(e, pe); else S.stinger('part', e);
    G.Hud.banner('¡' + pd.name.toUpperCase() + (pd.fem ? ' ROTA!' : ' ROTO!'), 1500, '#ffd27a');
    // corazón + trofeo (cuenta como Esencia)
    G.Combat.dropGem(pe.x, pe.y, 'heart', B.player.heal);
    if (!pe.trophyGiven) {   // las cabezas de Letea rebrotan: el trofeo y las Brasas solo la primera vez
      pe.trophyGiven = true;
      for (var tn = 0; tn < pel().troph; tn++) {   // Peligro IV-V: cada parte rota suelta 2 trofeos
        G.Combat.dropGem(pe.x + tn * 18, pe.y + tn * 8, 'part', 1); var g = G.gems[G.gems.length - 1]; g.part = 'rare'; g.trophy = pd.trophy;
      }
      var R = G.Loot.run; if (R) { if (!R.boss) R.boss = { id: e.id, won: false, parts: [] }; R.boss.parts.push(pe.key); }
    }
    var dr = pd.derr || { mul: 1.3, ms: 3000 };
    expose(e, dr.mul, dr.ms * (pel().derr || 1), 'derribo');         // derribo: x1,3 durante 3 s y el jefe se tambalea
    if (e.atk && e.atk.name === 'salto') e.lift = 0;
    if (!D.h || !D.h.keepAtk || !D.h.keepAtk(e, pe)) { e.atk = null; e.bst = 'idle'; e.stagT = pd.stag == null ? 1200 : pd.stag; e.cadT = D.phases[e.phase - 1].cad * 0.6; e.lift = 0; }
    if (pe.key === 'vellon') fx.flames(e.x, e.y - 40, 8, 30);
    if (D.h && D.h.onBreak) D.h.onBreak(e, pe);
  };
  function updParts(e) {
    var a = anchors(e), D = e.def;
    for (var k in e.parts) {
      var pe = e.parts[k]; if (pe.flash > 0) pe.flash -= 16.7; if (pe.expT > 0) pe.expT -= 16.7;
      if (pe.dead) continue;
      if (hk(e, 'partActive')) pe.untarget = !e.def.h.partActive(e, k);
      var an = a[k]; if (!an) continue;
      pe.x = e.x + an.x; pe.y = e.y + an.y; pe.r = an.r || D.parts[k].r;
    }
  }

  // ================================================================= FASES
  S.startGate = function (e) {
    var D = e.def, P = pel();
    e.mode = 'gate'; e.gateT = 3000; e.immune = true; e.atk = null; e.bst = 'idle'; e.lift = 0; e.stagT = 0;
    e.phase++; e.exps.length = 0;
    clearHazards();
    fx.shake(10, 600); sfx(D.roarSfx || 'boss_roar'); fx.ring(e.x, e.y, 20, 300, 600, '#ffffff', 6); fx.ring(e.x, e.y, 10, 200, 500, '#a060ff', 4); fx.flash && fx.flash(0.2);
    S.flash = 0.25;
    G.Hud.banner('FASE ' + S.ROMAN[e.phase] + ' - ' + D.phases[e.phase - 1].n.toUpperCase(), 2200, D.gateCol ? D.gateCol[e.phase - 1] : e.phase === 2 ? '#c090ff' : '#ff9a3c'); S.stinger('p' + e.phase, e);
    if (D.h && D.h.onGate) D.h.onGate(e);
    var p = PL();   // salvavidas: 2 corazones
    var nh = (D.gateHearts || 2) + ((D.pelHeart && D.pelHeart[G.clamp(Math.round(G.peligro || 1), 1, 5)]) || 0) + ((G.runBuff && G.runBuff.fx && G.runBuff.fx.gate) || 0); /* P7: 'Caldo del Hogar Reencendido' +1 corazón */ for (var i = 0; i < nh; i++) G.Combat.dropGem(p.x + (i === 0 ? -50 : i === 1 ? 50 : 0), p.y + (i > 2 ? 20 + 28 * (i - 2) : 20), 'heart', B.player.heal);
    try { if (!(D.h && D.h.noIntensity)) Assets.music.setIntensity(D.phases[e.phase - 1].music); } catch (x) { /* audio */ }
    if (e.id === 'pastor' && e.phase === 2) { BRIERS.forEach(function (b) { S.briers.push({ x: b[0], y: b[1], r: 46, t: G.rng() * 3000 }); }); }
    if (e.id === 'pastor' && e.phase === 3) { S.insetOn = true; S.insetT = 0; }
    for (var j = 0; j < G.enemies.length; j++) { var q = G.enemies[j]; if (!q.dead && q.type !== 'boss' && q.type !== 'bosspart' && !q.bossAdd) { q.noSpawnAdd = true; } }
  };
  function clearHazards() {
    S.waves.length = 0; S.spikes.length = 0;
    if (S.e && S.e.def.h && S.e.def.h.clear) S.e.def.h.clear(S.e);
    for (var i = G.zones.length - 1; i >= 0; i--) if (G.zones[i].team === 'e' && String(G.zones[i].src).indexOf('boss') === 0) G.zones.splice(i, 1);
  }
  S.startDespair = function (e) {
    var second = e.despDone; e.despLeft = Math.max(0, (e.despLeft || 1) - 1);
    e.mode = 'despair'; e.despDone = true; e.despT = 0; e.despN = 0; e.atk = null; e.bst = 'idle'; e.lift = 0; e.stagT = 0;
    clearHazards();
    for (var i = 0; i < G.enemies.length; i++) { var q = G.enemies[i]; if (!q.dead && q.bossAdd) E.kill(q, true); }
    fx.shake(10, 700); sfx(e.def.roarSfx || 'boss_roar', e.def.roarSfx ? undefined : { pitch: 0.8 }); fx.ring(e.x, e.y, 20, 260, 700, '#c060ff', 6);
    G.Hud.banner(second ? 'ÚLTIMO ALIENTO: ' + e.def.despair.toUpperCase() : e.def.despair.toUpperCase(), 2400, '#c060ff');
    S.stinger('despair', e);
    if (second) { var pl = PL(); for (var hi = 0; hi < 2; hi++) G.Combat.dropGem(pl.x + (hi ? 50 : -50), pl.y + 20, 'heart', B.player.heal); }   // Último aliento: 2 corazones (como en cada puerta de fase)
    if (hk(e, 'onDespair')) e.def.h.onDespair(e); else expose(e, 1.25, 9500, 'despair');
    e.despAng = G.rng() * TAU;
    try { if (!(e.def.h && e.def.h.noIntensity)) Assets.music.setIntensity(1); } catch (x) { /* audio */ }
  };

  // ================================================================= ATAQUES
  // ---- 1. Barrido de cayado (con el Cayado roto: golpe de puño corto)
  ATK.barrido = {
    start: function (e, A) {
      A.fist = e.broken.cayado; A.reach = A.fist ? 110 : 190; A.inner = A.fist ? 0 : 40; A.arc = (A.fist ? 100 : 180) * DEG;
      A.dmg = A.fist ? 18 : 24; A.aim = angTo(e, PL()); A.pose = 'barrido'; A.fixAt = 0.625; A.actMs = 300; A.rec = 650;
      if (A.fist) A.tele = Math.round(A.tele * 0.8);
    },
    tele: function (e, A) { if (A.t < A.tele * A.fixAt) { A.aim = angTo(e, PL()); e.face = Math.cos(A.aim) >= 0 ? 1 : -1; } },
    go: function (e, A) {
      var p = PL(), d = G.dist(e.x, e.y, p.x, p.y);
      fx.shake(6, 180); sfx('hit_heavy', { vol: 0.8 });
      fx.slash(e.x, e.y, A.aim, A.reach / 40, '#ff4040'); fx.ring(e.x + Math.cos(A.aim) * A.reach * 0.6, e.y + Math.sin(A.aim) * A.reach * 0.6, 10, 60, 250, '#ffcf7a', 4);
      if (!p.dead && d <= A.reach + p.r * 0.5 && d >= A.inner && Math.abs(G.angDiff(angTo(e, p), A.aim)) <= A.arc / 2) hurt(e, A.dmg, 'boss_barrido', { kb: 1.3 });
    },
    act: function (e, A) { return A.t >= A.actMs; },
    draw: function (c, e, A) { Assets.drawBossTele(c, 'arc', e.x, e.y, { r: A.reach, inner: A.inner, arc: A.arc, a: A.aim, p: A.t / A.tele, fix: A.t >= A.tele * A.fixAt, t: G.time }); },
    haz: function (e, A, out) { if (A.step === 'tele') out.push({ k: 'arc', x: e.x, y: e.y, r: A.reach, inner: A.inner, a: A.aim, arc: A.arc, t0: A.tele - A.t, t1: A.tele - A.t + 150 }); }
  };

  // ---- 2. Embestida del carnero (y base de la Estampida)
  function chargeMove(e, A, dt) {   // mueve al jefe en la carga; devuelve 'wall' | 'log' | 'end' | null
    var s = A.spd * dt / 1000, p = PL(), res = null, i;
    e.x += Math.cos(A.aim) * s; e.y += Math.sin(A.aim) * s; A.trav += s;
    if (Math.random() < 0.5) fx.dust(e.x - Math.cos(A.aim) * 50, e.y + 80, 1);
    if (!A.hit && !p.dead && G.dist(e.x, e.y, p.x, p.y) < 45 + p.r) { A.hit = true; hurt(e, A.dmg, 'boss_embestida', { kb: 1.6 }); }
    for (i = 0; i < S.obs.length; i++) { var o = S.obs[i]; if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 62 + o.r) { destroyLog(o); res = 'log'; } }
    var m = G.WALL + e.r + 1, miny = G.WALL + 110;
    if (e.x <= m || e.x >= G.AW - m || e.y <= miny || e.y >= G.AH - m) { e.x = G.clamp(e.x, m, G.AW - m); e.y = G.clamp(e.y, miny, G.AH - m); if (!res) res = 'wall'; }
    if (!res && A.trav >= A.len) res = 'end';
    return res;
  }
  function chargeStun(e, A, res, ms) {   // ms de aturdimiento; con los Cuernos rotos solo aturde contra tronco
    var stun = res === 'log' || (res === 'wall' && !e.broken.cuernos);
    if (stun) { A.stunned = true; A.rec = ms; expose(e, 1.35, ms, 'stun'); fx.shake(9, 300); fx.hit(60); sfx('hit_heavy', { pitch: 0.7 }); fx.ring(e.x, e.y, 20, 160, 350, '#ffe45a', 5); G.Hud.banner('¡ATURDIDO!', 1000, '#ffe45a'); }
    else A.rec = 800;
    return stun;
  }
  ATK.embestida = {
    start: function (e, A) { A.aim = angTo(e, PL()); A.len = 520; A.spd = e.broken.cuernos ? 430 : 520; A.dmg = 30; A.trav = 0; A.pose = 'embestida'; A.fixAt = A.tele - 300; A.actMs = 1000;
      A.n = pel().v3 ? 2 : 1; A.k = 0; A.sub = 'charge'; A.drawAct = A.n > 1; },   // Peligro III+: Embestida doble (2 + 2): tras la 1.a, re-aim de 600 ms (300 de línea fija) y 2.a carga
    tele: function (e, A) { if (A.t < A.fixAt) { A.aim = angTo(e, PL()); e.face = Math.cos(A.aim) >= 0 ? 1 : -1; } },
    go: function (e, A) { A.hit = false; sfx('whoosh', { pitch: 0.5, vol: 0.8 }); sfx('boss_roar', { pitch: 1.5, vol: 0.5 }); fx.shake(3, 90); e.face = Math.cos(A.aim) >= 0 ? 1 : -1; },
    act: function (e, A, dt) {
      if (A.sub === 'aim') {
        A.subT += dt; if (A.subT < 300) { A.aim = angTo(e, PL()); e.face = Math.cos(A.aim) >= 0 ? 1 : -1; }
        if (A.subT >= 600) { A.sub = 'charge'; A.trav = 0; A.hit = false; sfx('whoosh', { pitch: 0.55, vol: 0.7 }); e.face = Math.cos(A.aim) >= 0 ? 1 : -1; }
        return false;
      }
      var r = chargeMove(e, A, dt);
      if (!r) return false;
      A.k++;
      if (A.k >= A.n || r !== 'end') { chargeStun(e, A, r, 2400); return true; }
      A.sub = 'aim'; A.subT = 0; A.aim = angTo(e, PL()); fx.shake(4, 100);
      return false;
    },
    draw: function (c, e, A) {
      if (A.step === 'tele') Assets.drawBossTele(c, 'lane', e.x, e.y, { w: 90, len: 520, a: A.aim, p: A.t / A.tele, fix: A.t >= A.fixAt, sig: true, t: G.time });
      else if (A.sub === 'aim') Assets.drawBossTele(c, 'lane', e.x, e.y, { w: 90, len: 520, a: A.aim, p: A.subT / 600, fix: A.subT >= 300, sig: true, t: G.time });
    },
    haz: function (e, A, out) {
      if (A.step === 'tele') out.push({ k: 'lane', x: e.x, y: e.y, a: A.aim, w: 90, len: A.len, t0: A.tele - A.t, t1: A.tele - A.t + A.len / A.spd * 1000 });
      else if (A.step === 'act' && A.sub === 'aim') out.push({ k: 'lane', x: e.x, y: e.y, a: A.aim, w: 90, len: A.len, t0: 600 - A.subT, t1: 600 - A.subT + A.len / A.spd * 1000 });
      else if (A.step === 'act') out.push({ k: 'lane', x: e.x, y: e.y, a: A.aim, w: 90, len: A.len - A.trav, t0: 0, t1: (A.len - A.trav) / A.spd * 1000 });
    }
  };

  // ---- 3. Pisotón sísmico: dos ondas anulares con hueco de 60 grados
  ATK.pisoton = {
    start: function (e, A) {
      var a = angTo(e, PL()), sgn = G.rng() < 0.5 ? -1 : 1;
      A.ga = a + sgn * G.rnd(35, 95) * DEG; A.pose = 'pisoton'; A.actMs = 500; A.rec = 800; A.dmg = 20;
    },
    tele: function (e, A) { e.face = Math.cos(angTo(e, PL())) >= 0 ? 1 : -1; },
    go: function (e, A) {
      fx.shake(8, 220); sfx('shockwave', { vol: 0.9 }); fx.dust(e.x, e.y + 80, 10); fx.part('fx_boss_crack', e.x, e.y + 70, 0, 0, 500, { anim: true, sc: 1.2 });
      for (var i = 0; i < 2; i++) S.waves.push({ x: e.x, y: e.y, r: 20, v: 200, th: 24, gaps: [{ a: A.ga, w: 60 * DEG }], dmg: 20, delay: i * 400, hit: false, maxR: 360, style: 0, src: 'boss_pisoton', ref: A });
    },
    act: function (e, A) { return A.t >= A.actMs; },
    draw: function (c, e, A) { Assets.drawBossTele(c, 'ring', e.x, e.y, { r: 300, th: 24, gap: 60 * DEG, a: A.ga, p: A.t / A.tele, t: G.time }); },
    haz: function (e, A, out) { if (A.step === 'tele') for (var i = 0; i < 2; i++) out.push({ k: 'wave', x: e.x, y: e.y, r: 20, v: 200, th: 24, gaps: [{ a: A.ga, w: 60 * DEG }], t0: A.tele - A.t + i * 400, t1: A.tele - A.t + i * 400 + 1700 }); }
  };

  // ---- 4. Salto aplastante
  ATK.salto = {
    start: function (e, A) {
      var p = PL(); A.sx = e.x; A.sy = e.y; A.tx = p.x; A.ty = p.y; A.r = 120; A.dmg = 30; A.pose = 'salto'; A.fixAt = A.tele - 250; A.actMs = 350; A.rec = 650;
      A.flyAt = A.tele - 600;
    },
    tele: function (e, A, dt) {
      var p = PL(), m = G.WALL + e.r, miny = G.WALL + 110;
      // El objetivo es donde estaba el jugador al EMPEZAR (no persigue): salir de r 120 cuesta 0,63 s + reacción < 1000 ms (regla de esquiva)
      A.tx = G.clamp(A.tx, m, G.AW - m); A.ty = G.clamp(A.ty, miny, G.AH - m);
      var u = ease((A.t - A.flyAt) / 600);
      e.x = A.sx + (A.tx - A.sx) * u; e.y = A.sy + (A.ty - A.sy) * u; e.lift = A.t > A.flyAt ? 120 * Math.sin(u * Math.PI) : 0;
      if (A.t > A.flyAt) e.face = A.tx >= A.sx ? 1 : -1;
    },
    go: function (e, A) {
      var p = PL(); e.x = A.tx; e.y = A.ty; e.lift = 0;
      fx.shake(8, 220); fx.hit(40); sfx('explosion', { pitch: 0.7, vol: 0.9 }); fx.dust(e.x, e.y + 80, 14); fx.shockwave(e.x, e.y + 60, 260);
      fx.part('fx_boss_crack', e.x, e.y + 60, 0, 0, 600, { anim: true, sc: 1.6 });
      if (!p.dead && G.dist(e.x, e.y, p.x, p.y) <= A.r) hurt(e, A.dmg, 'boss_salto', { kb: 1.5 });
      var n = e.phase === 1 ? 6 : 6;
      for (var i = 0; i < n; i++) { var an = i / n * TAU + 0.4; S.spikes.push({ x: e.x + Math.cos(an) * (92 + (i % 2) * 20), y: e.y + 66 + Math.sin(an) * 60, t: 0, life: 3000, hurts: e.phase >= 2, tk: 0 }); }
      expose(e, 1.25, 1500, 'window');
    },
    act: function (e, A) { return A.t >= A.actMs; },
    draw: function (c, e, A) { Assets.drawBossTele(c, 'circle', A.tx, A.ty + 4, { r: A.r, p: A.t / A.tele, fix: A.t >= A.fixAt, sig: true, t: G.time }); },
    haz: function (e, A, out) { if (A.step === 'tele') out.push({ k: 'circle', x: A.tx, y: A.ty, r: A.r, t0: A.tele - A.t, t1: A.tele - A.t + 150, fixIn: Math.max(0, A.fixAt - A.t) }); }
  };

  // ---- 5. Abanico de espinas
  ATK.abanico = {
    start: function (e, A) {
      A.aim = angTo(e, PL()); A.n = [7, 9, 11][e.phase - 1] - (e.broken.vellon ? 2 : 0); A.vol = e.phase === 3 ? 3 : 1; A.vi = 0; A.dmg = 10; A.pose = 'abanico'; A.rec = 550;
      A.actMs = (A.vol - 1) * 170 + 150;
    },
    tele: function (e, A) { if (A.t < 400) { A.aim = angTo(e, PL()); e.face = Math.cos(A.aim) >= 0 ? 1 : -1; } },
    go: function (e, A) { A.vi = 0; ATK.abanico.fire(e, A); },
    fire: function (e, A) {
      var mo = anchors(e).mouth, ox = e.x + mo.x, oy = e.y + mo.y, spread = 70 * DEG, k = A.vi, step = spread / (A.n - 1);
      var off = (k % 2) * 0.5 * step;
      for (var j = 0; j < A.n; j++) S.shoot(ox, oy, A.aim - spread / 2 + step * j + (k % 2 ? off - step * 0.25 : 0), 220, A.dmg);
      sfx('shoot', { pitch: 0.7, vol: 0.7 }); fx.shake(3, 90); A.vi++;
    },
    act: function (e, A) { while (A.vi < A.vol && A.t >= A.vi * 170) ATK.abanico.fire(e, A); return A.t >= A.actMs; },
    draw: function (c, e, A) { Assets.drawBossTele(c, 'cone', e.x, e.y, { r: 420, arc: 70 * DEG, a: A.aim, p: A.t / A.tele, fix: A.t >= 400, t: G.time }); },
    haz: function (e, A, out) { if (A.step === 'tele') out.push({ k: 'arc', x: e.x, y: e.y, r: 420, inner: 0, a: A.aim, arc: 70 * DEG, t0: A.tele - A.t, t1: A.tele - A.t + 700 }); }
  };

  // ---- 6. Llamada del rebaño
  ATK.llamada = {
    ok: function (e) { return addsAlive() < pel().cap - 0; },
    start: function (e, A) {
      var P = pel(), room = P.cap - addsAlive(), p = PL(), worms = e.broken.cayado;
      var n = (e.phase === 3 ? 3 : 2) + P.adds; if (worms) n += 2; n = Math.min(n, room);
      var pool = worms ? ['worm'] : B.has('dog') ? ['fanner', 'dog', 'moth'] : ['fanner', 'shield', 'moth'];   // v5 A.7: el rebaño del Pastor (Zarzal mayor, Perro pastor, Polilla de lana)
      A.pose = 'llamada'; A.actMs = 300; A.rec = 600; A.spots = [];
      for (var i = 0; i < n; i++) {
        var ty = pool[Math.floor(G.rng() * pool.length)], a0 = G.rng() * TAU, cx, cy, tries = 0;
        do { a0 += 1.1; cx = e.x + Math.cos(a0) * 130; cy = e.y + Math.sin(a0) * 120; tries++; } while (G.dist(cx, cy, p.x, p.y) < 90 && tries < 8);
        cx = G.clamp(cx, G.WALL + 30, G.AW - G.WALL - 30); cy = G.clamp(cy, G.WALL + 30, G.AH - G.WALL - 30);
        var ad = E.spawn(ty, cx, cy, { summoned: true, spawnT: A.tele }); ad.bossAdd = true; A.spots.push({ x: cx, y: cy });
      }
      sfx('wave_start', { pitch: 0.7, vol: 0.8 });
    },
    go: function (e, A) { fx.ring(e.x, e.y, 10, 130, 500, '#a060ff', 5); fx.shake(4, 150); sfx('hit_heavy', { pitch: 0.6, vol: 0.6 }); },
    act: function (e, A) { return A.t >= A.actMs; },
    draw: function (c, e, A) { Assets.drawBossTele(c, 'summon', e.x, e.y, { r: 110, p: A.t / A.tele, t: G.time }); },
    haz: function () { }
  };

  // ---- 7. Esporas del Rebaño (F2-F3)
  ATK.esporas = {
    start: function (e, A) {
      var p = PL(), a0 = G.rng() * TAU; A.pose = 'esporas'; A.actMs = 200; A.rec = 500; A.spots = [];
      for (var i = 0; i < 3; i++) {
        var a = a0 + i * TAU / 3, d = G.rnd(140, 200), x = G.clamp(p.x + Math.cos(a) * d, G.WALL + 60, G.AW - G.WALL - 60), y = G.clamp(p.y + Math.sin(a) * d, G.WALL + 60, G.AH - G.WALL - 60);
        A.spots.push({ x: x, y: y });
        var z = E.zone({ kind: 'spore', x: x, y: y, r: 60, arm: A.tele, life: 6000, dmg: 8 * dmgMul(), tick: 500, slow: 0.15, owner: e, src: 'boss_spore' });
        z.noArmDraw = true;
      }
    },
    go: function (e, A) { sfx('wave_start', { pitch: 1.4, vol: 0.5 }); fx.shake(3, 100); },
    act: function (e, A) { return A.t >= A.actMs; },
    draw: function (c, e, A) { for (var i = 0; i < A.spots.length; i++) Assets.drawBossTele(c, 'spore', A.spots[i].x, A.spots[i].y, { r: 60, p: A.t / A.tele, t: G.time }); },
    haz: function () { }
  };

  // ---- 8. Estampida (F3): 3 embestidas encadenadas, la última deja al jefe aturdido
  ATK.estampida = {
    start: function (e, A) { A.aim = angTo(e, PL()); A.len = 420; A.spd = e.broken.cuernos ? 430 : 520; A.dmg = 24; A.k = 0; A.n = 3; A.sub = 'tele'; A.pose = 'estampida'; A.fixAt = A.tele - 300; A.trav = 0; A.actMs = 99999; },
    tele: function (e, A) { if (A.t < A.fixAt) { A.aim = angTo(e, PL()); e.face = Math.cos(A.aim) >= 0 ? 1 : -1; } },
    go: function (e, A) { A.sub = 'charge'; A.trav = 0; A.hit = false; sfx('whoosh', { pitch: 0.5, vol: 0.8 }); sfx('boss_roar', { pitch: 1.6, vol: 0.45 }); e.face = Math.cos(A.aim) >= 0 ? 1 : -1; },
    act: function (e, A, dt) {
      if (A.sub === 'aim') {
        A.subT += dt; if (A.subT < 300) { A.aim = angTo(e, PL()); e.face = Math.cos(A.aim) >= 0 ? 1 : -1; }   // re-aim de 600 ms (el doc dice 500): con 300 ms de línea fija se cumple la regla de esquiva
        if (A.subT >= 600) { A.sub = 'charge'; A.trav = 0; A.hit = false; sfx('whoosh', { pitch: 0.55, vol: 0.7 }); e.face = Math.cos(A.aim) >= 0 ? 1 : -1; }
        return false;
      }
      var r = chargeMove(e, A, dt);
      if (!r) return false;
      A.k++;
      if (A.k >= A.n) { chargeStun(e, A, 'log', 2000); A.stunned = true; A.rec = 2000; return true; }
      A.sub = 'aim'; A.subT = 0; A.aim = angTo(e, PL()); fx.shake(4, 100);
      return false;
    },
    draw: function (c, e, A) {
      if (A.step === 'tele') Assets.drawBossTele(c, 'lane', e.x, e.y, { w: 90, len: 420, a: A.aim, p: A.t / A.tele, fix: A.t >= A.fixAt, sig: true, t: G.time });
      else if (A.sub === 'aim') Assets.drawBossTele(c, 'lane', e.x, e.y, { w: 90, len: 420, a: A.aim, p: A.subT / 600, fix: A.subT >= 300, sig: true, t: G.time });
    },
    haz: function (e, A, out) {
      if (A.step === 'tele') out.push({ k: 'lane', x: e.x, y: e.y, a: A.aim, w: 90, len: A.len, t0: A.tele - A.t, t1: A.tele - A.t + A.len / A.spd * 1000 });
      else if (A.sub === 'aim') out.push({ k: 'lane', x: e.x, y: e.y, a: A.aim, w: 90, len: A.len, t0: 600 - A.subT, t1: 600 - A.subT + A.len / A.spd * 1000 });
      else if (A.sub === 'charge') out.push({ k: 'lane', x: e.x, y: e.y, a: A.aim, w: 90, len: A.len - A.trav, t0: 0, t1: (A.len - A.trav) / A.spd * 1000 });
    }
  };

  // ================================================================= MÁQUINA DE ATAQUES
  function okNow(e, name) {
    var d = G.dist(e.x, e.y, PL().x, PL().y);
    if (e.id !== 'pastor') return e.def.h.okNow ? e.def.h.okNow(e, name, d) : true;
    switch (name) {
      case 'barrido': return d < (e.broken.cayado ? 190 : 260);
      case 'embestida': return d > 200 && d < 650;
      case 'pisoton': return d < 380;
      case 'salto': return d > 170;
      case 'abanico': return d > 130;
      case 'llamada': return ATK.llamada.ok(e);
      case 'estampida': return d > 150 && d < 650;
      default: return true;
    }
  }
  function pickAttack(e) {
    var allowed = Object.keys(ATKS).filter(function (n) { return (ATKS[n].b || 'pastor') === e.id && ATKS[n].phases.indexOf(e.phase) >= 0 && !(ATK[n].avail && !ATK[n].avail(e)); });
    if (!e.bag.length) e.bag = shuffle(allowed.slice());
    var i, n, pass;
    for (pass = 0; pass < 2; pass++) {   // 1.ª pasada: respeta posición; 2.ª: solo cooldown
      for (i = 0; i < e.bag.length; i++) {
        n = e.bag[i];
        if (n === e.last || (S.cds[n] || 0) > 0 || allowed.indexOf(n) < 0) continue;
        if (ATK[n].ok && !ATK[n].ok(e)) continue;
        if (pass === 0 && !okNow(e, n)) continue;
        e.bag.splice(i, 1); return n;
      }
      // el saco no ofrece nada: prueba con el resto de ataques de la fase
      for (i = 0; i < allowed.length; i++) {
        n = allowed[i];
        if (n === e.last || (S.cds[n] || 0) > 0) continue;
        if (ATK[n].ok && !ATK[n].ok(e)) continue;
        if (pass === 0 && !okNow(e, n)) continue;
        return n;
      }
    }
    return null;
  }
  function makeAtk(e, name, o) {   // crea el estado de un ataque (sin asignarlo a e.atk)
    var d = ATKS[name], H = ATK[name], A = { name: name, def: d, t: 0, step: 'tele', tele: teleMs(name), sig: !!d.sig, rec: 600, actMs: 300, ticks: 0, abs: 0 };
    if (o) for (var k in o) A[k] = o[k];
    S.cds[name] = d.cd * (name === 'llamada' && e.broken.cayado ? 30 / 22 : 1) * (d.cdMul ? d.cdMul(e) : 1);
    H.start(e, A);
    sfx(d.sig ? 'hit_heavy' : 'whoosh', { pitch: d.sig ? 0.55 : 0.6, vol: d.sig ? 0.5 : 0.35 });
    return A;
  }
  function startAttack(e, name) {
    e.atk = makeAtk(e, name); e.bst = 'atk'; e.cadT = e.def.phases[e.phase - 1].cad;   // la cadencia (2,8 / 2,3 / 1,9 s) cuenta de inicio a inicio de ataque
  }
  function endAtk(e) {
    var A = e.atk; e.last = A.name; e.atk = null; e.bst = 'idle'; e.lift = 0;
    if (hk(e, 'afterAtk')) e.def.h.afterAtk(e, A);
    e.cadT = Math.max(e.cadT, 300);   // al menos 0,3 s de respiro entre ataques
  }
  function runAtk(e, dt) { if (stepAtk(e, e.atk, dt)) endAtk(e); }
  // Avanza un ataque (telegrafía -> acción -> recuperación); devuelve true al terminar. Letea lo usa para sus 4 ranuras (3 cabezas + cuerpo).
  function stepAtk(e, A, dt) {
    var H = ATK[A.name];
    A.t += dt;
    if (A.step === 'tele') {
      if (H.tele) H.tele(e, A, dt);
      if (A.sig) {   // aviso ascendente (400 -> 1200 Hz aprox.) en 3 pasos
        var pr = A.t / A.tele; if (pr > 0.4 && A.ticks < 1) { A.ticks = 1; sfx('whoosh', { pitch: 1.0, vol: 0.35 }); }
        if (pr > 0.7 && A.ticks < 2) { A.ticks = 2; sfx('whoosh', { pitch: 1.4, vol: 0.4 }); }
        if (pr > 0.9 && A.ticks < 3) { A.ticks = 3; sfx('whoosh', { pitch: 1.9, vol: 0.45 }); }
      }
      if (A.t >= A.tele) { A.step = 'act'; A.t = 0; H.go(e, A); }
    } else if (A.step === 'act') {
      if (H.act(e, A, dt)) { A.step = 'rec'; A.t = 0; }
    } else if (A.t >= A.rec) return true;
    return false;
  }

  // ================================================================= ONDAS (Pisotón y Éxtasis)
  function updWaves(dt) {
    var p = PL(), s = dt / 1000;
    for (var i = S.waves.length - 1; i >= 0; i--) {
      var w = S.waves[i];
      if (w.delay > 0) { w.delay -= dt; if (w.delay <= 0) { sfx('shockwave', { vol: 0.5, pitch: 1.2 }); fx.shake(4, 120); } continue; }
      w.r += w.v * s;
      if (w.r > w.maxR) { S.waves.splice(i, 1); continue; }
      if (!w.hit && !p.dead && S.noHurt <= 0) {
        var d = G.dist(w.x, w.y, p.x, p.y);
        if (Math.abs(d - w.r) <= w.th / 2 + p.r * 0.6) {
          var ang = Math.atan2(p.y - w.y, p.x - w.x), safe = false;
          for (var g = 0; g < w.gaps.length; g++) if (Math.abs(G.angDiff(ang, w.gaps[g].a)) <= w.gaps[g].w / 2) safe = true;
          if (!safe) { w.hit = true; hurt({ x: w.x, y: w.y }, w.dmg, w.src, { kb: 1 }); }
        }
      }
    }
  }
  function drawWave(c, w) {
    if (w.delay > 0) return;
    var al = 1 - Math.max(0, w.r - 280) / 120;
    if (w.gaps.length === 1) Assets.drawBossWave(c, w.x, w.y, w.r, { th: w.th, gap: w.gaps[0].w, a: w.gaps[0].a, style: w.style, alpha: al });
    else {   // dos huecos opuestos: dos arcos
      var g0 = w.gaps[0], arcW = Math.PI - g0.w;
      for (var k = 0; k < 2; k++) { var ca = g0.a + Math.PI / 2 + k * Math.PI; Assets.drawBossWave(c, w.x, w.y, w.r, { th: w.th, gap: TAU - arcW, a: ca + Math.PI, style: w.style, alpha: al }); }
    }
  }

  // ================================================================= EVENTOS DE ARENA
  function updArena(e, dt) {
    var p = PL(), i;
    for (i = 0; i < S.obs.length; i++) if (S.obs[i].shake > 0) S.obs[i].shake -= dt;
    for (i = S.spikes.length - 1; i >= 0; i--) {
      var sp = S.spikes[i]; sp.t += dt;
      if (sp.t > sp.life) { S.spikes.splice(i, 1); continue; }
      if (sp.hurts && !p.dead && S.noHurt <= 0) { sp.tk -= dt; if (sp.tk <= 0 && G.dist(sp.x, sp.y, p.x, p.y) < 16 + p.r) { sp.tk = 600; hurt(e, 8, 'boss_espina', { soft: true }); } }
    }
    if (S.briers.length) {   // zarzal de borde (F2): ralentiza 20 % y hiere poco
      S.brierTk -= dt;
      for (i = 0; i < S.briers.length; i++) {
        var b = S.briers[i]; b.t += dt;
        if (!p.dead && G.dist(b.x, b.y, p.x, p.y) < b.r + p.r * 0.5) { G.Player.slow(p, 0.2, 350); if (S.brierTk <= 0) { S.brierTk = 600; hurt(e, 4, 'boss_zarzal', { soft: true }); } }
      }
    }
    if (S.insetOn) {     // perímetro ardiente (F3): el área jugable se reduce ~15 % en 20 s; el Éxtasis lo apaga (si no, huir de las ondas hacia el borde mata)
      if (e.mode === 'despair') { S.inset -= dt / 1000 * 44; if (S.inset <= 0) { S.inset = 0; S.insetOn = false; } }
      else { S.insetT += dt; S.inset = 44 * G.clamp(S.insetT / 20000, 0, 1); }
      S.burnTk -= dt;
      var m = G.WALL + S.inset;
      if (!p.dead && S.burnTk <= 0 && (p.x < m || p.x > G.AW - m || p.y < m || p.y > G.AH - m)) { S.burnTk = 400; hurt(e, 10, 'boss_perimetro', { soft: true }); }
    }
  }

  // ================================================================= CICLO PRINCIPAL
  function furyUpdate(e) {
    if (hk(e, 'furyCalc')) { e.def.h.furyCalc(e); return; }   // P6.5: Cenizar tiene Furia por fase
    var P = pel(), t = S.combatT, f = 1;
    if (t >= P.fury) f = Math.min(2, 1.25 + 0.1 * Math.floor((t - P.fury) / 15000));
    if (f > S.fury) {
      var first = S.fury === 1; S.fury = f;
      fx.shake(8, 300); sfx('boss_roar', { pitch: 1.1 });
      G.Hud.banner(first ? '¡FURIA ' + (e.def.furia || 'DEL PASTOR') + '!' : 'FURIA +' + Math.round((f - 1) * 100) + ' %', 1600, '#ff3030');
    }
  }
  S.update = function (dt) {
    var e = S.e;
    if (S.dying) { updDying(dt); return; }
    if (!e || e.dead) return;
    if (S.noHurt > 0) S.noHurt -= dt;
    if (S.flash > 0) S.flash -= dt / 400;
    if (e.hurtT > 0) e.hurtT -= dt; if (e.hurtCd > 0) e.hurtCd -= dt;
    // barra fantasma
    var fr = e.hp / e.maxHp;
    if (S.ghost > fr) { S.ghostT -= dt; if (S.ghostT <= 0) S.ghost = Math.max(fr, S.ghost - dt / 1000 * 0.35); } else S.ghost = fr;
    if (e.lastFr == null || fr < e.lastFr - 0.0005) S.ghostT = 400;
    e.lastFr = fr;
    if (e.mode === 'intro') { updIntro(e, dt); return; }
    S.combatT += dt;
    furyUpdate(e);
    for (var i = e.exps.length - 1; i >= 0; i--) { e.exps[i].t -= dt; if (e.exps[i].t <= 0) e.exps.splice(i, 1); }
    for (var k in S.cds) if (S.cds[k] > 0) S.cds[k] -= dt;
    if (e.roar > 0 && e.mode !== 'gate') e.roar = Math.max(0, e.roar - dt / 400);
    updWaves(dt); updArena(e, dt);
    if (hk(e, 'tick')) e.def.h.tick(e, dt);
    if (e.mode === 'fight' && e.phase === nPh(e) && e.despDone && e.despLeft > 0 && e.hp <= 0.0301 * e.maxHp) { e.hp = 0.03 * e.maxHp; S.startDespair(e); }
    if (e.mode === 'gate') {
      e.gateT -= dt; e.roar = e.gateT > 2100 ? Math.min(1, (3000 - e.gateT) / 200) : Math.max(0, (e.gateT - 1500) / 600);
      if (e.gateT <= 0) { e.mode = 'fight'; e.immune = false; e.cadT = 1300; e.roar = 0; G.Hud.banner('¡' + e.def.phases[e.phase - 1].n.toUpperCase() + '!', 1000, '#ffd27a'); }
    } else if (e.mode === 'despair') { if (hk(e, 'updDespair')) e.def.h.updDespair(e, dt); else updDespair(e, dt); }
    else if (hk(e, 'fight')) e.def.h.fight(e, dt);
    else updFight(e, dt);
    updParts(e);
    e.sortY = e.y + (e.def.gy || 88) - (e.lift || 0) * 0.3;
    S.sigP = hk(e, 'sigP') ? e.def.h.sigP(e) : (e.atk && e.atk.sig && e.atk.step === 'tele') ? Math.min(1, e.atk.t / e.atk.tele) : 0;
  };

  function moveToward(e, tx, ty, spd, dt) {
    var dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
    if (d < 1) return;
    var st = Math.min(d, spd * dt / 1000);
    e.x += dx / d * st; e.y += dy / d * st;
    S.collide(e, 60);
    e.x = G.clamp(e.x, G.WALL + e.r, G.AW - G.WALL - e.r); e.y = G.clamp(e.y, G.WALL + 110, G.AH - G.WALL - e.r);
  }
  function updFight(e, dt) {
    var p = PL(), PH = e.def.phases[e.phase - 1];
    if (e.stagT > 0) { e.stagT -= dt; e.moveAmt = 0; return; }
    if (e.bst === 'atk') { e.moveAmt = 0; e.cadT -= dt * S.fury * e.cadMul; runAtk(e, dt); return; }
    // desplazamiento hacia el jugador (Karceron: se arrastra entre sus anclajes)
    var d = G.dist(e.x, e.y, p.x, p.y), spd = PH.spd * (e.slowT > 0 ? 1 - e.slowPct : 1);
    if (hk(e, 'move')) e.def.h.move(e, dt);
    else {
      if (!p.dead && d > 90) { moveToward(e, p.x, p.y, spd, dt); e.moveAmt = 1; e.curSpd = spd; } else e.moveAmt = 0;
      if (!p.dead && Math.abs(p.x - e.x) > 4) e.face = p.x >= e.x ? 1 : -1;
    }
    e.cadT -= dt * S.fury * e.cadMul;
    if (e.cadT <= 0 && !p.dead) {
      var n = pickAttack(e);
      if (n) startAttack(e, n); else e.cadT = 350;
    }
  }
  function updDespair(e, dt) {   // Éxtasis del Rebaño: arena morada, oleadas de anillos con 2 huecos de 45 grados, jefe quieto y vulnerable x1,25
    e.despT += dt; e.moveAmt = 0;
    S.tint = Math.min(1, e.despT / 800);
    var total = 9000 * (pel() === PEL[4] || pel() === PEL[5] ? 12 / 9 : 1);
    if (e.despT >= 1000 + e.despN * 1300 && e.despN < Math.floor((total - 1000) / 1300) + 1) {
      var a = e.despAng + e.despN * 20 * DEG;
      S.waves.push({ x: e.x, y: e.y, r: 60, v: 170, th: 22, gaps: [{ a: a, w: 45 * DEG }, { a: a + Math.PI, w: 45 * DEG }], dmg: 10, delay: 0, hit: false, maxR: 1000, style: 1, src: 'boss_extasis' });
      e.despN++; sfx('shockwave', { vol: 0.45, pitch: 1.3 }); fx.shake(3, 120);
    }
    if (e.despT >= total) {
      e.mode = 'fight'; e.cadT = 1500; S.tint = 0; G.Hud.banner('El éxtasis termina...', 1300, '#c090ff');
    }
  }

  // ================================================================= INTRO (3,5 s)
  function cullHorde() {   // el rugido dispersa al rebaño: quedan como mucho 15 normales (los más cercanos)
    var p = PL(), list = [];
    G.enemies.forEach(function (q) { if (!q.dead && q.type !== 'boss' && q.type !== 'bosspart' && !q.bossAdd) list.push(q); });
    list.sort(function (a, b) { return G.dist(a.x, a.y, p.x, p.y) - G.dist(b.x, b.y, p.x, p.y); });
    for (var i = 12; i < list.length; i++) { fx.puff(list[i].x, list[i].y, 1); E.kill(list[i], true); }
    for (var j = G.projectiles.length - 1; j >= 0; j--) if (G.projectiles[j].team === 'e') G.projectiles.splice(j, 1);
    for (var z = G.zones.length - 1; z >= 0; z--) if (G.zones[z].team === 'e') G.zones.splice(z, 1);
  }
  S.track = function (e) {   // pista propia del jefe si el audio la tiene ('boss_karceron'...), si no la genérica de jefe
    try { var tr = 'boss_' + e.id, has = Assets.music.tracks().indexOf(tr) >= 0; Assets.music.setTrack(has ? tr : 'boss'); Assets.music.setIntensity(e.def.phases[e.phase - 1].music); } catch (x) { /* audio */ }
  };
  /* Pasos de mundo que corre main.js este tick (0 = presagio de la entrada larga; 2-3 = entrada corta; 1 = normal). La simulación recibe EXACTAMENTE los mismos pasos que sin cine:
     el presagio no la avanza y la corta la acelera con varios pasos de STEP, así G.time / G.rng / cadT acaban idénticos (DESIGN-v9 5.6). */
  S.introGate = function (dt) {
    var I = S.intro; if (!I || I.mode === 'off') return 1;
    I.real += dt; if (G.Cine.entryTick) G.Cine.entryTick(I, dt);
    if (I.real <= I.pre) return 0;
    if (I.mode === 'short') { I.acc += 3500 / I.len; var n = Math.floor(I.acc); I.acc -= n; return Math.max(1, n); }
    return 1;
  };
  function updIntro(e, dt) {
    var I = S.intro; I.t += dt;
    if (I.mode === 'off' || !I.mode) { if (I.seen && I.t > 1000 && I.t < 3490 && !I.skipped && G.input.hit('Space', 'Enter', 'KeyE', 'Mouse0')) { I.skipped = true; I.t = 3500; } }   // ya vista: se salta pulsando Espacio / Enter / toque tras 1 s
    else if (I.mode === 'short' && I.real >= 800 && I.t < 3490 && !I.skipped && G.input.hit('Space', 'Enter', 'KeyE', 'Mouse0')) { I.skipped = true; I.t = 3500; G.Cine.entrySkip(e, I); }   // entrada corta: saltable desde 800 ms; la larga (1.ª vez) NO
    var t = I.t;
    if (hk(e, 'intro')) e.def.h.intro(e, I, t, dt);   // Karceron surge del suelo, Letea emerge del estanque
    else {
      e.alpha = G.clamp(t / 250, 0, 1);
      if (!I.landed) e.lift = 640 * (1 - Math.pow(G.clamp(t / 800, 0, 1), 2));
      if (t >= 800 && !I.landed) {
        I.landed = true; e.lift = 0; I.landT = t;
        fx.shake(8, 220); fx.shockwave(e.x, e.y + 70, 300); fx.dust(e.x, e.y + 80, 16); fx.ring(e.x, e.y + 70, 20, 280, 500, '#ffd27a', 5); sfx('shockwave', { vol: 0.9 });
        fx.part('fx_boss_crack', e.x, e.y + 60, 0, 0, 700, { anim: true, sc: 1.8 });
      }
    }
    if (t >= 1800 && !I.roared) {
      I.roared = true; fx.shake(10, 600); fx.hit(80); sfx(e.def.roarSfx || 'boss_roar'); S.flash = 0.5;
      fx.ring(e.x, e.y, 30, 420, 700, '#ffffff', 6); fx.ring(e.x, e.y, 10, 300, 600, '#ff9a2a', 4);
      cullHorde();
    }
    if (t >= 1800 && t < 2500) { var u = (t - 1800) / 700; e.roar = u < 0.2 ? u / 0.2 : u > 0.75 ? (1 - u) / 0.25 : 1; } else e.roar = 0;
    S.barFill = I.roared ? G.clamp((t - 1800) / 600, 0, 1) : 0;
    if (t >= 2400 && !I.music) { I.music = true; S.track(e); sfx('special', { vol: 0.6 }); S.stinger('intro', e); if (pel().n >= 4 && I.mode !== 'short') setTimeout(function () { S.stinger('peligro', e); }, 700); }
    if (t >= 3500) {
      S.intro = null; e.mode = 'fight'; e.immune = false; e.lift = 0; e.alpha = 1; e.roar = 0; G.frozen = false; S.barFill = 1; e.cadT = 1200;
      if (!I.music) S.track(e);
      G.Save.data.bossSeen = G.Save.data.bossSeen || {}; G.Save.data.bossSeen[e.id] = 1;
      try { var cs = G.Save.data.cine; if (cs) { cs.entrySeen = cs.entrySeen || {}; cs.entrySeen[e.id] = 1; } if (G.Cine.entryEnd) G.Cine.entryEnd(e, I); } catch (xe) { /* cine opcional */ }
      G.Save.save();
      if (G.dbgPhase > 1) { e.hp = e.maxHp * e.def.phases[Math.min(G.dbgPhase, nPh(e)) - 2].thr; for (var gi = 1; gi < G.dbgPhase; gi++) S.startGate(e); }
      if (G.dbgHp) e.hp = e.maxHp * G.dbgHp;
    }
  }
  // peso de cámara hacia el jefe y zoom durante la intro
  S.camTarget = function (tx, ty) {
    var I = S.intro, e = S.e;
    if (!I || !e) {
      G.cam.zoom = (e && S.active && !e.dead && G.combatZoom) || 1;   // zoom de combate opcional (?zoom=0.9): un poco más de campo de visión durante la pelea
      var cw = e && S.active && !e.dead && e.def.h && e.def.h.camW;   // jefes casi inmóviles (Karceron, Letea): la cámara se sesga hacia ellos para que quepan en pantalla
      if (cw) return { x: tx + (G.clamp(e.x - G.SW / 2, 0, G.AW - G.SW) - tx) * cw * 0.5, y: ty + (G.Proj.clampCamY(e.y + 20 - G.VH / 2) - ty) * cw };
      return { x: tx, y: ty };
    }
    var t = I.t, w = t < 800 ? ease(t / 800) : t < 2400 ? 1 : 1 - ease((t - 2400) / 900);
    G.cam.zoom = 1 + 0.15 * (1 - ease(t / 800)) * (t < 2400 ? 1 : 0);
    var bx = G.clamp(e.x - G.SW / 2, 0, G.AW - G.SW), by = G.Proj.clampCamY(e.y - 40 - G.VH / 2);   // sobre la ventana de juego (G.simCam)
    return { x: tx + (bx - tx) * w, y: ty + (by - ty) * w };
  };

  // ================================================================= MUERTE
  S.onDeath = function (e) {
    S.active = false; S.defeated = true;
    var wasDespair = e.mode === 'despair';
    var bk = {}; for (var bkk in e.broken) bk[bkk] = e.broken[bkk];
    S.dying = { t: 0, hold: wasDespair ? 400 : 0, dt: 0, x: e.x, y: e.y, face: e.face, phase: e.phase, broken: bk, id: e.id, gy: e.def.gy || 88 };
    if (hk(e, 'onDeath')) e.def.h.onDeath(e);
    e.dying = true; e.immune = true; S.noHurt = 1e9; G.frozen = false; S.tint = 0; S.sigP = 0;
    Object.keys(e.parts).forEach(function (k) { e.parts[k].dead = true; });
    S.waves.length = 0; S.spikes.length = 0;
    for (var pj = 0; pj < G.projectiles.length; pj++) if (G.projectiles[pj].team === 'e') G.projectiles[pj].life = 0;   // proyectiles enemigos: se apagan en el siguiente paso
    fx.hit(120); fx.shake(12, 900); sfx('boss_die'); S.flash = 0.6;
    G.Hud.banner('¡' + e.def.name.toUpperCase() + ' DERROTADO!', 2800, '#ffd24a');
    var R = G.Loot.run; if (R) { if (!R.boss) R.boss = { id: e.id, won: true, parts: [] }; R.boss.won = true; R.boss.time = S.combatT; }
    try { Assets.music.setIntensity(0.25); } catch (x) { /* audio */ }
  };
  function updDying(dt) {
    var D = S.dying; D.t += dt;
    if (D.hold > 0) { D.hold -= dt; return; }
    D.dt += dt;
    if (DEFS[D.id].noFire) { if (S.flash > 0) S.flash -= dt / 500; if (Math.random() < 0.3) fx.burst(D.x + G.rndFx(-60, 60), D.y + G.rndFx(-20, 80), 1, '#e8f6ff', 60, 500, 3, { add: true }); return; }   // jefes de hielo: sin brasas
    if (D.dt < 1800 && Math.random() < 0.4) fx.ember(D.x, D.y, 1, 50);
    if (D.dt > 1800 && D.dt < 3200 && Math.random() < 0.7) { fx.ember(D.x, D.y, 2, 60); fx.flames(D.x, D.y + 20, 1, 50); }
    if (S.flash > 0) S.flash -= dt / 500;
  }

  // ================================================================= ESTADO PARA EL DIBUJO + DIBUJO
  S.stateOf = function (e) {
    var A = e.atk, ex = S.expo(e);
    var st = { t: e.anim, facing: e.face, phase: e.phase, moving: e.bst === 'idle' && e.moveAmt > 0 ? 1 : 0, speed: e.curSpd || 0, hurt: e.hurtT > 0 ? 0.6 : 0,
      broken: e.broken, lift: e.lift || 0, enraged: S.fury > 1, desperate: e.mode === 'despair', exposed: ex.mul > 1 && ex.kind !== 'stun', stun: false,
      immune: e.immune && e.mode !== 'intro' && !e.dying, roar: e.roar || 0, alpha: e.alpha == null ? 1 : e.alpha };
    if (e.stagT > 0) { st.hurt = 0.8; st.stun = false; }
    if (A) {
      var pose = A.pose;
      if (A.step === 'tele') { st.windup = pose; st.wp = G.clamp(A.t / A.tele, 0, 0.999); }
      else if (A.step === 'act') {
        if ((A.name === 'estampida' || A.name === 'embestida') && A.sub === 'aim') { st.windup = pose; st.wp = G.clamp(A.subT / 600, 0, 0.999); }
        else { st.strike = pose; st.sp = G.clamp(A.t / (A.name === 'embestida' || A.name === 'estampida' ? 600 : (A.actMs || 300)), 0, 0.999); }
        if ((pose === 'embestida' || pose === 'estampida') && A.sub !== 'aim') st.speed = A.spd;
      } else if (A.stunned) st.stun = true;
      else if (A.t < 300) { st.strike = pose; st.sp = G.clamp(0.7 + A.t / 1000, 0, 0.999); }
    }
    return st;
  };
  S.draw = function (c, e) {
    if (e.dying) return;
    if (e.def.h && e.def.h.draw) e.def.h.draw(c, e); else Assets.drawBoss('pastor', c, e.x, e.y, S.stateOf(e));
    // barras flotantes de las partes dañadas (solo mientras lo están)
    for (var k in e.parts) {
      var pe = e.parts[k]; if (pe.dead || pe.meter >= pe.meterMax - 0.5) continue;
      var f = G.clamp(pe.meter / pe.meterMax, 0, 1), bx = Math.round(pe.x - 24), by = Math.round(pe.y - pe.r - 12);
      c.fillStyle = '#1a0a12'; c.fillRect(bx - 1, by - 1, 50, 6); c.fillStyle = pe.flash > 0 ? '#fff' : '#ffb347'; c.fillRect(bx, by, 48 * f, 4);
    }
    if (G.dbg && G.dbgHit) { for (var k2 in e.parts) { var q = e.parts[k2]; if (q.dead) continue; c.strokeStyle = '#0f0'; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.stroke(); } c.strokeStyle = '#f00'; c.beginPath(); c.arc(e.x, e.y, e.r, 0, TAU); c.stroke(); }
  };
  S.drawGhost = function (c) {
    var D = S.dying; if (!D || D.dt >= (DEFS[D.id].deathMs || 3200)) return;
    var dh = DEFS[D.id].h;
    if (dh && dh.drawGhost) dh.drawGhost(c, D); else Assets.drawBoss('pastor', c, D.x, D.y, { t: G.time, facing: D.face, phase: D.phase, broken: D.broken, dying: true, dt: D.dt });
  };
  // elementos que se ordenan en profundidad con el resto (troncos, fantasma de la muerte)
  S.items = function (list) {
    for (var i = 0; i < S.obs.length; i++) { var o = S.obs[i]; if (!o.dead) list.push({ y: o.y + 8, ux: o.x, uy: o.y, draw: o.draw || drawLog, o: o }); }
    if (S.dying && S.dying.dt < (DEFS[S.dying.id].deathMs || 3200)) list.push({ y: S.dying.y + S.dying.gy, ux: S.dying.x, uy: S.dying.y, foot: S.dying.gy, draw: S.drawGhost });
    if (S.e && S.e.def.h && S.e.def.h.items) S.e.def.h.items(list, S.e);
  };
  function drawLog(c, it) {
    var o = it.o, cv = Assets.sprite('obs_log', 0), sh = o.shake > 0 ? (Math.random() * 2 - 1) * 2 : 0;
    c.drawImage(cv, Math.round(o.x - 32 + sh), Math.round(o.y - 40));
  }
  S.drawGround = function (c) {
    var i, e = S.e, t = G.time, cam = G.cam;
    for (i = 0; i < S.rubble.length; i++) { var rb = S.rubble[i]; G.Proj.up(c, rb.x, rb.y); c.drawImage(Assets.sprite('obs_log', 2), Math.round(rb.x - 32), Math.round(rb.y - 40)); G.Proj.down(c); }
    for (i = 0; i < S.briers.length; i++) {
      var b = S.briers[i], sp = Assets.sprite('fx_thorn_patch', [0, 1, 2, 1][Math.floor(b.t / 330) % 4]), w = b.r * 2.6, h = w * 0.7;
      c.drawImage(sp, Math.round(b.x - w / 2), Math.round(b.y - h * 0.68), w, h);
    }
    if (S.insetOn && S.inset > 1) drawInset(c);
    for (i = 0; i < S.spikes.length; i++) {
      var s = S.spikes[i], fr = s.t < 250 ? Math.floor(s.t / 85) : s.t > s.life - 300 ? 3 : 2;
      G.Proj.up(c, s.x, s.y); c.save(); c.globalAlpha = s.t > s.life - 300 ? (s.life - s.t) / 300 : 1;
      c.drawImage(Assets.sprite('fx_boss_spike', Math.min(3, fr)), Math.round(s.x - 14), Math.round(s.y - 42)); c.restore(); G.Proj.down(c);
    }
    for (i = 0; i < S.waves.length; i++) drawWave(c, S.waves[i]);
    if (e && e.def.h && e.def.h.drawGround) e.def.h.drawGround(c, e);
    if (e && e.atk && e.atk.step !== 'rec') {
      var A = e.atk, H = ATK[A.name];
      if (H.draw && (A.step === 'tele' || A.name === 'estampida' || A.drawAct)) H.draw(c, e, A);
    }
  };
  function drawInset(c) {
    var m = G.WALL, band = S.inset, a = G.cam, i, n, fr;
    var pulse = 0.5 + 0.2 * Math.sin(G.time / 150);
    c.save();
    c.fillStyle = 'rgba(255,90,20,' + (0.18 * pulse + 0.1) + ')';
    c.fillRect(m, m, G.AW - 2 * m, band); c.fillRect(m, G.AH - m - band, G.AW - 2 * m, band); c.fillRect(m, m + band, band, G.AH - 2 * m - 2 * band); c.fillRect(G.AW - m - band, m + band, band, G.AH - 2 * m - 2 * band);
    var T = 44, sprOk = G.hasSpr('fx_fire_cell');
    function tile(x, y, k) { if (x + T < a.x || x > a.x + G.W || y + T < a.y || y > a.y + G.VH) return; if (sprOk) c.drawImage(Assets.sprite('fx_fire_cell', Math.floor(G.time / 110 + k) % 3), Math.round(x), Math.round(y), T, T); }
    for (i = 0, n = Math.ceil((G.AW - 2 * m) / T); i < n; i++) { tile(m + i * T, m + band - T * 0.85, i); tile(m + i * T, G.AH - m - band - T * 0.15, i + 3); }
    for (i = 0, n = Math.ceil((G.AH - 2 * m) / T); i < n; i++) { tile(m + band - T * 0.85, m + i * T, i + 1); tile(G.AW - m - band - T * 0.15, m + i * T, i + 5); }
    c.restore();
  }

  // ================================================================= BOT / PRUEBAS: amenazas actuales
  S.hazards = function () {
    var out = [], e = S.e;
    if (e && !e.dead && e.atk && ATK[e.atk.name].haz) { ATK[e.atk.name].haz(e, e.atk, out); for (var j = 0; j < out.length; j++) out[j].ref = e.atk; }
    if (e && !e.dead && e.def.h && e.def.h.hazards) e.def.h.hazards(e, out);
    for (var i = 0; i < S.waves.length; i++) { var w = S.waves[i]; out.push({ ref: w.ref || w, k: 'wave', x: w.x, y: w.y, r: w.r, v: w.v, th: w.th, gaps: w.gaps, t0: Math.max(0, w.delay || 0), t1: (w.delay || 0) + Math.max(0, (w.maxR - w.r) / w.v * 1000), live: !(w.delay > 0) });
    }
    return out;
  };

  // ================================================================= DIRECTOR / PUERTAS DE EXTERIOR
  S.spawnMode = function () {
    var e = S.e; if (!e || e.dead) return null;
    if (e.mode === 'intro' || e.mode === 'gate' || e.mode === 'despair' || e.dying) return { mul: 0, allow: {}, cap: 0 };
    if (e.atk && e.atk.sig) return { mul: 0, allow: {}, cap: 0 };      // ataque firma (telegrafía + ejecución): pausa total
    if (e.def.h && e.def.h.sigNow && e.def.h.sigNow(e)) return { mul: 0, allow: {}, cap: 0 };
    if (e.def.h && e.def.h.spawnMode) { var sm = e.def.h.spawnMode(e); if (sm) return sm; }
    return e.def.phases[e.phase - 1].spawn;
  };
  S.noHurtNow = function () { return S.noHurt > 0 || (S.intro && true); };

  // ================================================================= HUD
  var WEAKCOL = { fire: '#ff7a2a', steel: '#b8c0cc', poison: '#7be34a', ice: '#6ac8ff', lightning: '#ffe45a', blood: '#d02048' };
  var WEAKTXT = { fire: 'FUE', steel: 'ACE', poison: 'VEN', ice: 'HIE', lightning: 'RAY', blood: 'SAN' };
  var PARTSPR = {};
  S.drawHud = function (c) {
    var e = S.e, W = G.W, H = G.H, I = S.intro;
    if (S.tint > 0.01) Assets.drawBossArenaTint(c, W, H, G.time, S.tint);
    if (S.sigP > 0.01) Assets.drawBossVignette(c, W, H, 0.5 + 0.5 * S.sigP * (S.sigP > 0.8 ? 1 + 0.3 * Math.sin(G.time / 40) : 1) * 1.6, '255,30,20');
    if (S.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.5, S.flash * 0.4) + ')'; c.fillRect(0, 0, W, H); }
    if (e && !e.dead && !e.dying) drawBar(c, e);
    else { var gm = E.minis()[0]; if (gm && gm.spawnT <= 0 && !(e && S.active)) { if (gm.mini) G.Minis.drawBar(c, gm); else drawGuardBar(c, gm); } }   // J3: los guardianes (Coloso, Colmena y variantes de bioma) usan una barra grande propia
    if (e && !e.dead && !e.dying && e.def.h && e.def.h.hud) e.def.h.hud(c, e);
    if (I) drawIntro(c, e, I);
  };
  // Barra grande de guardián (DESIGN 4.1: banner de 2 s y la barra grande, sin intro larga): 520 x 16, muesca del enrage al 50 % y medidor de la parte rompible
  function drawGuardBar(c, m) {
    var bw = 520, bh = 18, bx = (W() - bw) / 2, by = 64, fr = G.clamp(m.hp / m.maxHp, 0, 1), nm = m.vname || B.enemy[m.type].name, t = G.time;
    G.txt(c, nm, bx, by - 12, 16, m.enraged ? '#ff8a5a' : '#ffd27a', 'left');
    G.txt(c, m.enraged ? 'ENFURECIDO' : 'GUARDIÁN', bx + bw, by - 12, 15, m.enraged ? '#ff6a3a' : '#c8b8e8', 'right');
    c.fillStyle = '#07040c'; c.fillRect(bx - 3, by - 3, bw + 6, bh + 6); c.fillStyle = '#2a1020'; c.fillRect(bx, by, bw, bh);
    var ex = m.expT > 0;
    c.fillStyle = ex ? (Math.floor(t / 120) % 2 ? '#ffd24a' : '#ffb82a') : m.enraged ? '#ff5a30' : '#d8741a'; c.fillRect(bx, by, bw * fr, bh);
    c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(bx, by, bw * fr, 4);
    c.fillStyle = m.enraged ? 'rgba(80,70,90,0.9)' : '#ffffff'; c.fillRect(Math.round(bx + bw * 0.5) - 1, by - 3, 3, bh + 6);
    c.strokeStyle = ex ? '#ffd24a' : '#8a6a30'; c.lineWidth = 2; c.strokeRect(bx - 2, by - 2, bw + 4, bh + 4);
    G.txt(c, Math.ceil(m.hp) + ' / ' + Math.round(m.maxHp), bx + bw / 2, by + bh / 2, 15, '#ffffff', 'center');
    var pm = m.shieldMax ? (m.shieldBroken ? 0 : m.shieldHp / m.shieldMax) : m.sacMax ? (m.sacBroken ? 0 : m.sacHp / m.sacMax) : -1;
    if (pm >= 0) {
      c.fillStyle = '#1a0a12'; c.fillRect(bx, by + bh + 5, 120, 8); c.fillStyle = (m.shieldFlash > 0 || m.sacFlash > 0) ? '#fff' : m.shieldMax ? '#8fb4e8' : '#c8e85a'; c.fillRect(bx + 1, by + bh + 6, 118 * pm, 6);
      G.txt(c, pm > 0 ? m.partName : m.partName + ' ROTO', bx + 128, by + bh + 12, 15, pm > 0 ? '#d8cfe8' : '#ffd27a', 'left');
    }
    if (ex) G.txt(c, 'x' + m.expMul + ' EXPUESTO', bx + bw, by + bh + 12, 15, '#ffd24a', 'right');
  }
  function drawBar(c, e) {
    var bw = 640, bh = 22, bx = (W() - bw) / 2, by = 52, D = e.def, fr = G.clamp(e.hp / e.maxHp, 0, 1), ex = S.expo(e), t = G.time;
    var fill = S.barFill == null ? 1 : S.barFill; if (e.mode === 'intro' && !(S.intro && S.intro.roared)) return;
    var ph = D.phases[e.phase - 1];
    // nombre y fase
    // T-F1-08 fase 3: textos >= 15 lógicos (10 px reales a 740x360). Las fichas de Peligro / modo van DENTRO de la barra, a la izquierda (antes junto al nombre,
    // medidas con la fuente que quedara en el contexto: pisaban nombres largos); el número de vida queda centrado y no las toca.
    G.txt(c, D.name.toUpperCase(), bx, by - 12, 18, e.phase === nPh(e) ? (D.nameCol || '#ff9a3c') : '#ffd27a', 'left');
    G.txt(c, 'Fase ' + S.ROMAN[e.phase] + ' - ' + (e.mode === 'despair' ? D.despair : ph.n), bx + bw, by - 12, 15, e.mode === 'despair' ? '#d090ff' : '#c8b8e8', 'right');
    // marco + fondo
    c.fillStyle = '#07040c'; c.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
    c.fillStyle = '#2a1020'; c.fillRect(bx, by, bw, bh);
    var win = ex.mul > 1 && ex.kind !== 'stun' || ex.kind === 'stun';
    var col = D.barCol ? D.barCol[e.phase - 1] : e.phase === 1 ? '#c03a8a' : e.phase === 2 ? '#b02a50' : '#ff6a1a';
    if (e.mode === 'despair') col = '#9a40d0';
    // fantasma (daño reciente) y relleno
    c.fillStyle = '#ffe9d0'; c.fillRect(bx, by, bw * G.clamp(S.ghost, 0, 1) * fill, bh);
    c.fillStyle = (ex.mul > 1) ? (Math.floor(t / 120) % 2 ? (D.winCol ? D.winCol[0] : '#ffd24a') : (D.winCol ? D.winCol[1] : '#ffb82a')) : col; c.fillRect(bx, by, bw * fr * fill, bh);
    c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(bx, by, bw * fr * fill, 6);
    // muescas de fase (65 % / 30 % / 8 %)
    var np = nPh(e), th = [], tc = [], i;
    for (i = 0; i < np - 1; i++) { th.push(D.phases[i].thr); tc.push(['#c8b8e8', '#ff9a3c', '#ffd27a', '#7fe0d0', '#bfeaff', '#ffc440', '#ffffff'][i]); }
    th.push(D.despairAt); tc.push('#d090ff');
    if (pel().x2) { th.push(0.03); tc.push('#ff60c0'); }
    for (i = 0; i < th.length; i++) {
      var passed = (i < np - 1 && e.phase > i + 1) || (i === np - 1 && e.despDone) || (i === np && e.despLeft <= 0 && e.despDone);
      c.fillStyle = passed ? 'rgba(80,70,90,0.9)' : tc[i]; c.fillRect(Math.round(bx + bw * th[i]) - 1, by - 3, 3, bh + 6);
    }
    c.strokeStyle = ex.mul > 1 ? '#ffd24a' : '#8a6a30'; c.lineWidth = 2; c.strokeRect(bx - 2, by - 2, bw + 4, bh + 4);
    S.drawChips(c, bx + 3, by + bh / 2);
    if (e.immune && e.mode === 'gate') G.txt(c, 'INMUNE ' + Math.max(0, e.gateT / 1000).toFixed(1) + 's', bx + bw / 2 + 60, by + bh / 2, 15, '#bfeaff', 'center');
    if (e.mode !== 'gate') G.txt(c, Math.ceil(e.hp) + ' / ' + Math.round(e.maxHp), bx + bw / 2 + 60, by + bh / 2, 15, '#ffffff', 'center');
    // ventana de daño: arco fino que se acorta
    if (ex.mul > 1 && ex.max > 0) {
      var wf = G.clamp(ex.t / ex.max, 0, 1);
      c.fillStyle = 'rgba(255,210,58,0.9)'; c.fillRect(bx + bw / 2 - bw * 0.3 * wf, by + bh + 3, bw * 0.6 * wf, 3);
      G.txt(c, 'x' + ex.mul.toFixed(2).replace(/0$/, '') + ' ' + (ex.kind === 'stun' ? 'ATURDIDO' : ex.kind === 'derribo' ? 'DERRIBO' : ex.kind === 'despair' ? 'EXPUESTO' : 'VENTANA'), bx + bw / 2, by + bh + 44, 15, '#ffd24a', 'center');
    }
    // nombre del ataque en telegrafía (regla 1 del diseño: cada ataque tiene nombre); Letea puede tener varios a la vez
    var an = e.def.h && e.def.h.attackNames ? e.def.h.attackNames(e) : (e.atk && e.atk.step === 'tele' ? [e.atk.def.name] : []);
    if (an.length && e.mode !== 'gate') G.txt(c, an.join('  +  ').toUpperCase(), bx + bw / 2, by + bh + (ex.mul > 1 ? 64 : 44), 15, '#ffb0a0', 'center');   // bajo la fila de partes y debilidades
    // marcas de partes (bajo la barra, a la izquierda)
    var px = bx + 4, py = by + bh + 10, names = Object.keys(D.parts);
    for (var j = 0; j < names.length; j++) {
      var k = names[j], pe = e.parts[k], broken = e.broken[k] && !(pe && pe.regrow), x = px + j * 44;
      var tsp = S.TROPHY[D.parts[k].trophy].spr, sp = Assets.sprite(G.hasSpr(tsp) ? tsp : 'trophy_pastor_horn', broken ? 1 : 0);
      c.drawImage(sp, x, py, 16, 16);
      if (pe && pe.regrow && e.broken[k]) { c.fillStyle = '#1a0a12'; c.fillRect(x + 18, py + 5, 20, 5); c.fillStyle = pe.cauter ? '#ff9a3c' : '#7be34a'; c.fillRect(x + 19, py + 6, 18 * G.clamp(pe.regrowF || 0, 0, 1), 3); }
      else if (!broken) { var mf = G.clamp(pe.meter / pe.meterMax, 0, 1); c.fillStyle = '#1a0a12'; c.fillRect(x + 18, py + 5, 20, 5); c.fillStyle = pe.flash > 0 ? '#fff' : '#ffb347'; c.fillRect(x + 19, py + 6, 18 * mf, 3); }
      else { c.strokeStyle = '#ff3030'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 1, py + 1); c.lineTo(x + 17, py + 15); c.moveTo(x + 17, py + 1); c.lineTo(x - 1, py + 15); c.stroke(); }
    }
    // debilidades / resistencias (bajo la barra, a la derecha)
    var items = [], k2;
    D.weak.forEach(function (w) { items.push({ tag: w.tag, weak: true, on: w.phases.indexOf(e.phase) >= 0, mul: w.mul }); });
    D.resist.forEach(function (r) { items.push({ tag: r.tag, weak: false, on: true, mul: r.mul, imm: !!r.immune }); });
    // T-F1-08 fase 3: una fila con letra 15: [ETQ] icono x1.25 (inmune: [ETQ] icono INM); ancho por elemento según su texto
    var wd = items.map(function (it) { return 36 + 16 + 9 * (it.imm ? 3 : ('x' + it.mul).length) + 10; }), tot = wd.reduce(function (a, b) { return a + b; }, 0), xx = bx + bw - tot + 10;
    for (k2 = 0; k2 < items.length; k2++) {
      var it = items[k2];
      c.save(); c.globalAlpha = it.on ? 1 : 0.35;
      c.fillStyle = it.weak ? WEAKCOL[it.tag] : '#6a6a78'; c.fillRect(xx, py - 2, 34, 20);
      c.strokeStyle = '#0c0814'; c.lineWidth = 1.5; c.strokeRect(xx + 0.5, py - 1.5, 33, 19);
      G.txt(c, WEAKTXT[it.tag], xx + 17, py + 8, 15, it.weak ? '#1a0a00' : '#e8e8f0', 'center', 'rgba(0,0,0,0)');
      var ic = Assets.sprite(it.imm && G.hasSpr('icon_immune') ? 'icon_immune' : it.weak ? 'icon_weak' : 'icon_resist', 0); c.drawImage(ic, xx + 36, py + 2, 12, 12);
      G.txt(c, it.imm ? 'INM' : 'x' + it.mul, xx + 51, py + 8, 15, it.imm ? '#d8d8e8' : it.weak ? '#9dffb4' : '#c0c0cc', 'left');
      c.restore(); xx += wd[k2];
    }
  }
  // Indicador de Peligro (y de modo cacería / práctica) junto al nombre del jefe
  var PELCOL = ['', '#d8cfae', '#ffd27a', '#ff9a3c', '#ff5a3a', '#e0309a'];
  S.chipsText = function () {
    var out = [];
    if (G.mode === 'practice') out.push(['PRÁCTICA', '#9dffb4']);
    else {
      if (G.mode === 'hunt') out.push([G.final ? 'ASALTO' : 'CACERÍA', G.final ? '#ff9a3c' : '#6ac8ff']);
      var n = Math.round(G.peligro || 1); out.push(['PELIGRO ' + S.ROMAN[G.clamp(n, 1, 5)], PELCOL[G.clamp(n, 1, 5)]]);
    }
    return out;
  };
  S.drawChips = function (c, x, y) {
    S.chipsText().forEach(function (ch) {
      c.save(); c.font = 'bold 15px "Courier New", monospace'; var w = c.measureText(ch[0]).width + 10;   // T-F1-08 fase 3: 15 lógicos (antes 11)
      c.fillStyle = 'rgba(10,6,18,0.9)'; c.fillRect(x, y - 10, w, 20); c.strokeStyle = ch[1]; c.lineWidth = 2; c.strokeRect(x + 1, y - 9, w - 2, 18); c.restore();
      G.txt(c, ch[0], x + w / 2, y + 1, 15, ch[1], 'center'); x += w + 4;
    });
  };
  function W() { return G.W; }
  function drawIntro(c, e, I) {
    if (I.mode && I.mode !== 'off' && G.Cine.entryDraw && G.column(c, function () { return G.Cine.entryDraw(c, e, I); })) return;   // T-F1-08: capa de cine a 960 centrada (barras y presagio a todo el ancho)   // v9: capa de cinemática (barras, presagio, cartel, subtítulo)
    var t = I.t, Wd = G.W, Hd = G.H, bar = 48;
    var inB = G.clamp(t / 300, 0, 1), outB = t > 2400 ? G.clamp((t - 2400) / 400, 0, 1) : 0, b = bar * (ease(inB) * (1 - ease(outB)));
    c.fillStyle = '#000'; c.fillRect(0, 0, Wd, b); c.fillRect(0, Hd - b, Wd, b);
    if (t >= 800 && t < 2600) {
      var u = G.clamp((t - 800) / 350, 0, 1), fade = t > 2200 ? 1 - (t - 2200) / 400 : 1, D = e.def;
      c.save(); c.globalAlpha = G.clamp(fade, 0, 1);
      var wBar = 520 * ease(u), cy = 142;
      c.fillStyle = 'rgba(6,2,10,0.82)'; c.fillRect(Wd / 2 - wBar / 2, cy - 44, wBar, 92);
      c.fillStyle = '#c8941a'; c.fillRect(Wd / 2 - wBar / 2, cy - 44, wBar, 2); c.fillRect(Wd / 2 - wBar / 2, cy + 46, wBar, 2);
      if (u > 0.6) {
        if (G.hasSpr('boss_' + D.id + '_portrait')) Assets.drawBossPortrait(D.id, c, Wd / 2 - 250, cy - 40, { size: 80, mood: t > 1800 ? 1 : 0 });
        else { c.fillStyle = '#2a1020'; c.fillRect(Wd / 2 - 250, cy - 40, 80, 80); c.strokeStyle = '#c8941a'; c.lineWidth = 2; c.strokeRect(Wd / 2 - 250, cy - 40, 80, 80); G.txt(c, D.name.charAt(0), Wd / 2 - 210, cy, 40, '#ffd27a', 'center'); }
        G.txt(c, D.name.toUpperCase(), Wd / 2 + 40, cy - 14, 28, '#ffd27a', 'center');
        G.txt(c, D.title, Wd / 2 + 40, cy + 22, 14, '#d8cfe8', 'center');
      }
      c.restore();
    }
    if (I.seen && t > 1000 && t < 3400) G.txt(c, G.hint('Espacio / toque: saltar', 'Toca: saltar'), Wd - 20, Hd - b - 12, 11, '#9a8fb0', 'right');
  }
  S.hudBars = function () { return 0; };

  // ================================================================= UTILIDAD PARA DEPURAR
  S.info = function () {
    var e = S.e; if (!e) return null;
    return { mode: e.mode, phase: e.phase, hp: Math.round(e.hp), maxHp: Math.round(e.maxHp), atk: e.atk && e.atk.name, step: e.atk && e.atk.step, broken: e.broken, fury: S.fury,
      adds: addsAlive(), combatT: Math.round(S.combatT), bst: e.bst, x: Math.round(e.x), y: Math.round(e.y), exp: S.expo(e).mul };
  };
  S.normalsAlive = normalsAlive;
  // utilidades para los módulos de jefe (boss_karceron.js / boss_letea.js)
  S.u = { ease: ease, angTo: angTo, shuffle: shuffle, sfx: sfx, hurt: hurt, dmgMul: dmgMul, pel: pel, expose: expose, addsAlive: addsAlive, teleMs: teleMs, makeAtk: makeAtk,
    stepAtk: stepAtk, mkPart: mkPart, clearHazards: clearHazards, moveToward: moveToward, pickFor: pickAttack, startAttack: startAttack, destroyLog: destroyLog, TAU: TAU, DEG: DEG };
  S.u.shootBoss = function (x, y, ang, speed, dmg, spr, o) {   // proyectil enemigo de jefe con tope de 60 en pantalla
    var n = 0, L = G.projectiles;
    for (var i = 0; i < L.length; i++) if (L[i].team === 'e') n++;
    if (n >= 60) return false;
    o = o || {}; o.src = o.src || 'boss_proj';
    E.shoot('e', x, y, ang, speed, dmg * dmgMul(), spr, o);
    return true;
  };
  // pruebas / capturas: fuerza un ataque o rompe una parte (G.Boss.force('salto'), G.Boss.breakKey('cuernos'))
  S.force = function (name, arg) { var e = S.e; if (!e) return false; if (hk(e, 'force')) return e.def.h.force(e, name, arg); if (e.mode !== 'fight' || e.atk) return false; startAttack(e, name); return true; };
  S.breakKey = function (k) { var e = S.e; if (e && e.parts[k] && !e.parts[k].dead) S.breakPart(e, e.parts[k]); };
  S.gate = function () { var e = S.e; if (e && e.mode === 'fight' && e.phase < nPh(e)) { e.hp = e.def.phases[e.phase - 1].thr * e.maxHp; S.startGate(e); } };
})();
