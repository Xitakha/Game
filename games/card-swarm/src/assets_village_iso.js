/*!
 * assets_village_iso.js - PLAN-ALDEA Fase 2: arte de la aldea nueva (Rescoldo en vista inclinada K = 0,62, la de los biomas). Solo se usa con la aldea nueva (por defecto desde la Fase 4).
 * Contrato (ASSETS_API.md, "Aldea nueva (vista inclinada)"): Assets.villageIso.drawWorld(ctx, IV, o) lo llama G.AldeaIso.drawWorld (aldea_iso.js) cuando existe;
 * IV es el núcleo (matriz, cámara, mapa G.AldeaMap, IV.artState() con los estados que salen del guardado) y o = { now, time, npcs, actors, mark, calm }.
 * Los datos del mapa y de las colisiones viven en aldea_map.js / aldea_iso.js (A.layout = {walk, spots, npcs, colliders, grid}); este archivo SOLO dibuja.
 * Nada se rasteriza al cargar: todo se hornea la primera vez que se dibuja (0 bytes y 0 ms con la bandera apagada). Nunca usa G.rng ni Math.random:
 * el ruido es un hash fijo por posición (IV.hash).
 *
 * GUÍA CORTA (ALDEA-ISO-ARTE 2.2, aplicada a todo lo de aquí):
 *  - Proyección: suelo en coordenadas de mundo aplastado por la matriz (K = 0,62); lo que está de pie, sin aplastar. Edificios en 3/4 = fachada sur + tejado
 *    visto desde arriba (hastial delantero y dos faldones que se alejan); sin caras laterales (como las rocas y columnas de los biomas). Ancla = pie delantero.
 *  - Línea: contorno #1b1124; edificios 3 lóg (~1,5 base), accesorios 2-2,4, líneas interiores 1-1,2 a 40-45 % de alfa.
 *  - Color plano + 1 sombra + 1 brillo (v.part); luz desde arriba-izquierda: faldón izquierdo con brillo, faldón derecho un tono más oscuro.
 *  - Paleta: hierba #3a6232 / #5e8c3a / #86a83e; tierra #8a6640 / #b8905e / #c9a470; piedra #6a5a58 / #9a8a86 / #c0b0aa; madera #7a4a28 / #9a6a3a / #c08a52;
 *    tejas #8a2e22 / #b8452c / #d8683c; brasa #ff8a2a / #ffd23a. Un solo acento por parcela de jefe (el de aldea_map.js).
 *  - Sombras: de contacto horneadas en el suelo (+6, +6, #1b1124 al 25 %); nunca se mueven con la hora.
 *  - Tamaños: edificios <= 200 lóg de alto; letreros con ICONO (sin texto en el mundo: los rótulos a 17 los pinta aldea.js).
 *  - Noche y ocaso: tinte y halos HORNEADOS (suelo, edificios y accesorios ya entintados al hornear); por fotograma solo halos pequeños de llamas.
 *    Los personajes no se entintan: se leen siempre (la jugabilidad manda).
 *  - Reducir destellos (calm): sin parpadeo de luces, sin pétalos, mariposas ni chispas; llamas a ritmo lento. Calidad BAJA: suelo y sprites a menor escala
 *    (sprites 0,75, ampliados con suavizado), menos fotogramas (remolino, estandartes, llama azul), sin humo, bichos ni halo vivo de faroles; taller a 5 fps.
 * PRESUPUESTO (medido en aldea_perf_f2.js): <= 4 ms/fotograma de arte y <= 9 MB de lienzos en ALTA; <= 2 ms y <= 3,5 MB en BAJA.
 */
(function () {
  'use strict';
  var A = window.Assets, H = A && A._h;
  if (!H) { if (window.console) console.error('assets_village_iso: falta Assets._h (cargar tras assets.js)'); return; }
  var Vh = H.V, Pclosed = H.Pclosed, Ppoly = H.Ppoly, Pblob = H.Pblob, Prr = H.Prr, Pcirc = H.Pcirc, OL = H.OLC;
  var TAU = 6.2832, PI = Math.PI;
  var VI = A.villageIso = {};
  VI.stats = { groundBakes: 0, groundMs: 0, spriteBakes: 0, spriteMs: 0, lastBakeMs: 0 };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }
  var HASH = function (i, k) { var h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k + 0x27d4eb2f, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };

  // ================================================================ paleta (guía)
  var C = {
    g0: '#3a6232', g1: '#5e8c3a', g2: '#86a83e', gD: '#4f7a33', gL: '#6e9a42', forest: '#1d3519',
    d0: '#8a6640', d1: '#b8905e', d2: '#c9a470', d3: '#d8b480',
    st: '#9a8a86', stS: '#6a5a58', stH: '#c0b0aa',
    wd: '#9a6a3a', wdS: '#6e4624', wdH: '#c08a52', wdD: '#7a4a28',
    tile: '#b8452c', tileS: '#8a2e22', tileH: '#d8683c',
    slate: '#5a6a80', slateS: '#3a4658', slateH: '#8a9ab0',
    thatch: '#c8a050', thatchS: '#987030', thatchH: '#e8c878',
    pl: '#e8d8b8', plS: '#c0aa84', plH: '#f6ecd4',
    pu: '#8a78a8', puS: '#5a4a80', puH: '#b4a4d0', puR: '#4a3a7a', puRS: '#2e2250', puRH: '#7a68b0',
    red: '#d8584a', redS: '#a83a30', cream: '#f6e8d0', creamS: '#d8c8a8',
    amber: '#ffc850', ember: '#ff8a2a', gold: '#ffcf70', goldS: '#c8902a', iron: '#3a3040', ironS: '#221c2a', glass: '#2a3450'
  };
  var BIOME_COL = { bosque: '#5ad06a', cripta: '#b07ae8', asfodelo: '#3ad0c0', tundra: '#9ad8ff', panal: '#ffb83a', crater: '#ff5a2a' };
  var BIOME_ORDER = ['bosque', 'cripta', 'asfodelo', 'tundra', 'panal', 'crater'];

  // ================================================================ luz por hora (ALDEA-ISO-ARTE 2.3): [r, g, b, alfa del velo]
  var TINT = { dia: null, ocaso: [120, 46, 104, 0.3], noche: [12, 16, 60, 0.55] };
  function tintOf(tm) { return TINT[tm] || null; }
  function rgba(t, a) { return 'rgba(' + t[0] + ',' + t[1] + ',' + t[2] + ',' + a.toFixed(3) + ')'; }

  // ================================================================ estado de dibujo (se rellena en cada fotograma)
  var IVr = null, MAP = null, K = 0.62, ST = null;          // núcleo, mapa, factor K, estado del arte (IV.artState())
  var LIGHTS = [];                                            // luces del mundo para el horneado: { x, y, r, s, c: [r,g,b] }
  var GROUND = null, GKEY = '', GS = 1, GK = 2;               // suelo horneado: lienzo, clave, escala (px de suelo por lóg) y factor entero de ampliación
  var SPR = {};                                               // sprites horneados: id -> { key, cv, x, y, s }
  var TC = new Map();                                         // copias entintadas de sprites de Assets: canvas -> { key: canvas }
  var MKEY = '';                                              // clave global (hora + escala + calidad): si cambia se vacía todo
  var fresh = {};                                             // parcela -> instante en que se terminó (animación "se levanta")

  function q() { return (G.Q && G.Q.level) || 'alta'; }
  function low() { return q() === 'baja'; }

  // ================================================================ luces (de los datos del mapa y del estado)
  function buildLights() {
    var L = [], S = MAP.spots, lv = ST.level, b = ST.b;
    var add = function (x, y, r, s, c) { L.push({ x: x, y: y, r: r, s: s, c: c || [255, 170, 80] }); };
    add(S.bonfire.x, S.bonfire.y, 250 + 18 * Math.min(lv, 4), 0.95);
    MAP.props.forEach(function (p) { if (p.spr === 'vil_lantern') add(p.x, p.y, 130, 0.85); if (p.id === 'pot') add(p.x, p.y, 110, 0.7); });
    add(S.portal.x, S.portal.y - 10, 210, 0.75, [90, 230, 210]);
    if (ST.statue) add(S.statue.x, S.statue.y, 220, 0.9, [255, 200, 110]);
    MAP.buildings.forEach(function (bd) {
      var cx = (bd.r[0] + bd.r[2]) / 2, y1 = bd.r[3];
      if (bd.id === 'forge') add(bd.r[0] + 44, y1, 140, 0.8, [255, 130, 50]);
      else if (bd.id === 'workshop') { if (b.workshop > 0) add(cx + 70, y1 + 20, 120, 0.7); }
      else if (bd.id !== 'portal') add(cx, y1 + 10, 100, 0.55);
    });
    if (lv >= 3) GARLANDS.forEach(function (gl) { add((gl[0][0] + gl[1][0]) / 2, Math.max(gl[0][1], gl[1][1]) + 20, 120, 0.5); });
    MAP.plots.forEach(function (p, i) {
      var st = ST.plots[i], cx = (p.r[0] + p.r[2]) / 2, cy = (p.r[1] + p.r[3]) / 2;
      if (st === 2) add(cx, cy, p.boss === 'cenizar' ? 160 : 120, 0.6, hexRgb(p.acc));
      else if (st === 1) add(cx, cy, 80, 0.35);
    });
    LIGHTS = L;
  }
  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  // alfa del velo de la hora en un punto (para entintar edificios y accesorios: la misma cuenta que los huecos del suelo)
  function veilAt(x, y, base) {
    var a = base;
    for (var i = 0; i < LIGHTS.length; i++) { var L = LIGHTS[i], d = Math.hypot((x - L.x), (y - L.y) * 1.25) / L.r; if (d < 1) { var f = 1 - d; a *= 1 - L.s * clamp(f * 1.6, 0, 1) * 0.9; } }
    return a;
  }

  // Guirnaldas de farolillos (nivel 3, Letea): de un punto alto a otro (mundo x, y, z = altura en pantalla)
  var GARLANDS = [[[864, 512, 92], [960, 520, 80]], [[960, 520, 80], [1040, 384, 128]], [[1168, 384, 128], [1248, 512, 76]], [[1344, 512, 76], [1392, 620, 80]]];

  // ================================================================ SUELO horneado (un lienzo de P.W x P.H a escala GS; se amplía x GK entero sin suavizado)
  function groundKey() { return [ST.time, ST.level, ST.plots.join(''), ST.statue ? 'S' : '', GS.toFixed(4), low() ? 'L' : 'H'].join('|'); }
  function paintGround(g, rx, ry, rw, rh) {
    var P = IVr.P, w = MAP.walk, pl = MAP.plaza, i, x, y, r, k, h = HASH;
    g.save();
    g.setTransform(GS, 0, 0, GS, 0, 0); g.beginPath(); g.rect(rx, ry, rw, rh); g.clip();   // región en px de pantalla del mapa (lóg)
    g.setTransform(P.a * GS, P.c * GS, P.b * GS, P.d * GS, P.ox * GS, P.oy * GS);          // de aquí en adelante: coordenadas de MUNDO
    var WW = MAP.GW * MAP.TILE, WH = MAP.GH * MAP.TILE;
    g.fillStyle = C.forest; g.fillRect(0, 0, WW, WH);
    // hierba del interior con borde de sotobosque
    g.fillStyle = '#2c4a22'; rrect(g, w.x - 56, w.y - 56, w.w + 112, w.h + 112, 60); g.fill();
    g.fillStyle = C.g0; rrect(g, w.x - 30, w.y - 30, w.w + 60, w.h + 60, 40); g.fill();
    g.fillStyle = C.g1; rrect(g, w.x - 8, w.y - 8, w.w + 16, w.h + 16, 24); g.fill();
    for (i = 0; i < 70; i++) { g.fillStyle = i % 2 ? 'rgba(79,122,51,0.55)' : 'rgba(134,168,62,0.30)'; g.beginPath(); g.ellipse(w.x + h(i, 31) * w.w, w.y + h(i, 32) * w.h, 50 + h(i, 33) * 110, 30 + h(i, 34) * 70, 0, 0, TAU); g.fill(); }
    // caminos de tierra de la plaza a cada puerta y a cada parcela (tres pasadas: borde, relleno, centro claro)
    var dests = MAP.buildings.map(function (b) { return { x: (b.r[0] + b.r[2]) / 2, y: b.r[3] + 26 }; }).concat(MAP.plots.map(function (p) { return { x: (p.r[0] + p.r[2]) / 2, y: (p.r[1] + p.r[3]) / 2 }; }));
    g.lineCap = 'round'; g.lineJoin = 'round';
    [[C.d0, 58], [C.d1, 46], ['rgba(216,180,128,0.55)', 16]].forEach(function (s) { g.strokeStyle = s[0]; g.lineWidth = s[1]; dests.forEach(function (d) { g.beginPath(); g.moveTo(pl.x, pl.y + 60); g.lineTo(d.x, pl.y + 60 + (d.y - pl.y - 60) * 0.5); g.lineTo(d.x, d.y); g.stroke(); }); });
    for (i = 0; i < 260; i++) { var dd = dests[i % dests.length], u = h(i, 41); x = pl.x + (dd.x - pl.x) * (u < 0.5 ? 0 : (u - 0.5) * 2) + (h(i, 42) - 0.5) * 30; y = pl.y + 60 + (dd.y - pl.y - 60) * (u < 0.5 ? u : 0.5 + (u - 0.5)) + (h(i, 43) - 0.5) * 20; g.fillStyle = i % 3 ? 'rgba(138,102,64,0.7)' : 'rgba(216,180,128,0.8)'; g.fillRect(x, y, 4 + h(i, 44) * 4, 3 + h(i, 45) * 3); }
    // plaza empedrada (adoquines en hileras, aplastados por la matriz) con anillo de piedras grandes
    var px = pl.x - 20, py = pl.y + 90, ax = 480, ay = 200;
    g.fillStyle = C.d0; g.beginPath(); g.ellipse(px, py, ax + 10, ay + 10, 0, 0, TAU); g.fill();
    g.fillStyle = '#a08a6a'; g.beginPath(); g.ellipse(px, py, ax - 6, ay - 6, 0, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.ellipse(px, py, ax - 8, ay - 8, 0, 0, TAU); g.clip();
    for (y = py - ay, k = 0; y < py + ay; y += 16, k++) {   // adoquines irregulares (largo, alto y tono por hash): se leen como suelo, no como muro
      for (x = px - ax - HASH(k, 50) * 20; x < px + ax;) {
        var n = (k * 131 + Math.round(x)) | 0, hv = h(n, 51), L = 18 + h(n, 52) * 14;
        if (!(ST.level === 0 && hv < 0.06)) {   // nivel 0: faltan adoquines
          g.fillStyle = hv < 0.33 ? '#c4ae88' : hv < 0.66 ? '#d2be98' : '#b8a27e'; rrect(g, x + 1.5, y + 1.5 + h(n, 53) * 2, L - 3, 12, 6); g.fill();
          g.fillStyle = 'rgba(255,246,223,0.25)'; g.fillRect(x + 4, y + 3, L * 0.45, 2.5);
        }
        x += L;
      }
    }
    g.restore();
    for (i = 0; i < 52; i++) { var a = i / 52 * TAU; g.fillStyle = i % 2 ? '#a8968a' : '#988880'; g.beginPath(); g.ellipse(px + Math.cos(a) * (ax - 10), py + Math.sin(a) * (ay - 8), 17, 9, a, 0, TAU); g.fill(); g.strokeStyle = 'rgba(27,17,36,0.3)'; g.lineWidth = 1.6; g.stroke(); }
    // nivel 0, "Rescoldo herido": manchas de ceniza
    if (ST.level === 0) for (i = 0; i < 18; i++) { g.fillStyle = 'rgba(60,54,58,0.35)'; g.beginPath(); g.ellipse(w.x + h(i, 61) * w.w, w.y + h(i, 62) * w.h, 30 + h(i, 63) * 50, 20 + h(i, 64) * 30, 0, 0, TAU); g.fill(); }
    // nivel 2+ (Karceron): el brasero crece -> aro de piedras grande alrededor de la hoguera
    var bf = MAP.spots.bonfire;
    if (ST.level >= 2) { var R2 = 50 + 3 * Math.min(ST.level, 6); for (i = 0; i < 14; i++) { var a2 = i / 14 * TAU; g.fillStyle = i % 2 ? '#7a6c74' : '#8a7c82'; g.beginPath(); g.ellipse(bf.x + Math.cos(a2) * R2, bf.y + 2 + Math.sin(a2) * R2 * 0.8, 10, 8, a2, 0, TAU); g.fill(); g.strokeStyle = 'rgba(27,17,36,0.6)'; g.lineWidth = 2; g.stroke(); } }
    g.fillStyle = 'rgba(40,24,20,0.45)'; g.beginPath(); g.ellipse(bf.x, bf.y - 4, 44, 34, 0, 0, TAU); g.fill();   // tierra quemada bajo la hoguera
    // sombras de contacto (abajo-derecha) de edificios y accesorios fijos
    g.fillStyle = 'rgba(27,17,36,0.25)';
    MAP.buildings.forEach(function (b) { if (b.kind !== 'workshop') { rrect(g, b.r[0] + 6, b.r[1] + 6, b.r[2] - b.r[0], b.r[3] - b.r[1] + 10, 8); g.fill(); } });
    MAP.props.forEach(function (p) { if (/tree/.test(p.spr)) { g.beginPath(); g.ellipse(p.x + 8, p.y + 2, 30, 22, 0, 0, TAU); g.fill(); } else if (p.col) { g.beginPath(); g.ellipse(p.x + 4, p.y + 2, p.col[2] / 2 + 4, p.col[3] / 2 + 6, 0, 0, TAU); g.fill(); } });
    // umbral de cada puerta: losa más clara (se ve dónde pararse)
    MAP.buildings.forEach(function (b) { var cx = (b.r[0] + b.r[2]) / 2; if (b.kind === 'workshop') return; g.fillStyle = '#d8c09a'; rrect(g, cx - 26, b.r[3] + 2, 52, 22, 6); g.fill(); g.strokeStyle = 'rgba(27,17,36,0.5)'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = 'rgba(255,246,223,0.35)'; g.fillRect(cx - 20, b.r[3] + 5, 30, 5); });
    // nivel 1+ (Pastor): parterres de flores alrededor de la plaza (más flores con cada nivel)
    if (ST.level >= 1) FLOWERBEDS.forEach(function (fb, j) { if (j < 3 + ST.level * 2) flowerBed(g, fb[0], fb[1], j); });
    // parcelas (suelo según su estado)
    MAP.plots.forEach(function (p, j) { plotGround(g, p, ST.plots[j]); });
    // N6: luz cálida de la plaza (también de día)
    if (ST.level >= 6) { var gw = g.createRadialGradient(px, py - 40, 40, px, py - 40, 620); gw.addColorStop(0, 'rgba(255,200,120,0.20)'); gw.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gw; g.fillRect(px - 640, py - 680, 1280, 1280); }
    // linde de bosque: copas en grupos con contorno (por filas de atrás adelante)
    forestEdge(g, w, WW, WH);
    g.restore();
  }
  var FLOWERBEDS = [[900, 470], [1290, 600], [980, 760], [1300, 730], [860, 640], [1420, 700], [1160, 470], [1040, 820], [1180, 820], [820, 560], [1460, 640], [1000, 480], [1340, 820], [900, 820]];
  function flowerBed(g, x, y, j) {
    var cols = ['#ff7a9a', '#ffd24a', '#c090ff', '#fff0f0', '#7fe0d0'], i;
    g.fillStyle = '#6a4a30'; g.beginPath(); g.ellipse(x, y, 30, 16, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(27,17,36,0.5)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#3a7a3a'; g.beginPath(); g.ellipse(x, y - 1, 25, 12, 0, 0, TAU); g.fill();
    for (i = 0; i < 9; i++) { var a = HASH(j * 17 + i, 71) * TAU, r = Math.sqrt(HASH(j * 17 + i, 72)) * 20; g.fillStyle = cols[(i + j) % 5]; g.beginPath(); g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55, 4, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#ffe9a0'; g.fillRect(x + Math.cos(a) * r - 1, y + Math.sin(a) * r * 0.55 - 1, 2, 2); }
  }
  function forestEdge(g, w, WW, WH) {
    var trees = [], i, x, y, r;
    for (i = 0; i < 520; i++) {
      x = HASH(i, 11) * (WW + 120) - 60; y = HASH(i, 12) * (WH + 120) - 60; r = 40 + HASH(i, 13) * 38;
      if (x > w.x - 26 && x < w.x + w.w + 26 && y > w.y - 26 && y < w.y + w.h + 30) continue;
      trees.push([x, y, r, i]);
    }
    trees.sort(function (a, b) { return a[1] - b[1]; });
    trees.forEach(function (t) {
      var x = t[0], y = t[1], r = t[2], i = t[3], tone = i % 3;
      g.fillStyle = 'rgba(10,20,8,0.55)'; g.beginPath(); g.ellipse(x + 8, y + 14, r * 1.02, r, 0, 0, TAU); g.fill();
      g.fillStyle = OL; g.beginPath(); g.ellipse(x, y, r + 3, r + 3, 0, 0, TAU); g.fill();
      g.fillStyle = tone === 0 ? '#244420' : tone === 1 ? '#2c5226' : '#1f3c1b'; g.beginPath(); g.ellipse(x, y, r, r, 0, 0, TAU); g.fill();
      g.fillStyle = tone === 0 ? '#3a6232' : tone === 1 ? '#426e36' : '#33582c'; g.beginPath(); g.ellipse(x - r * 0.18, y - r * 0.22, r * 0.7, r * 0.66, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(134,168,62,0.35)'; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.4, r * 0.32, r * 0.28, 0, 0, TAU); g.fill();
    });
  }
  function rrect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  // suelo de una parcela: 0 ceniza, 1 tierra removida, 2 su motivo
  function plotGround(g, p, st) {
    var x0 = p.r[0], y0 = p.r[1], pw = p.r[2] - x0, ph = p.r[3] - y0, i, sd = p.id.length * 13;
    if (st === 0) {
      g.fillStyle = '#5e5a5c'; rrect(g, x0, y0, pw, ph, 10); g.fill();
      for (i = 0; i < 70; i++) { g.fillStyle = i % 2 ? '#6e6a6c' : '#4a4648'; g.beginPath(); g.ellipse(x0 + HASH(i, sd) * pw, y0 + HASH(i, sd + 1) * ph, 4 + HASH(i, sd + 2) * 8, 3 + HASH(i, sd + 3) * 5, 0, 0, TAU); g.fill(); }
      for (i = 0; i < 5; i++) { g.fillStyle = '#3a3436'; g.beginPath(); g.ellipse(x0 + 20 + HASH(i, sd + 5) * (pw - 40), y0 + 20 + HASH(i, sd + 6) * (ph - 40), 18, 9, 0, 0, TAU); g.fill(); }   // tocones quemados
      return;
    }
    if (st === 1) {
      g.fillStyle = '#9a7448'; rrect(g, x0, y0, pw, ph, 10); g.fill();
      for (i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#86623a' : '#b08a58'; g.fillRect(x0 + 8 + HASH(i, sd + 7) * (pw - 24), y0 + 6 + HASH(i, sd + 8) * (ph - 16), 14, 4); }
      g.strokeStyle = 'rgba(255,240,200,0.7)'; g.lineWidth = 3; g.setLineDash([12, 10]); g.strokeRect(x0 + 6, y0 + 6, pw - 12, ph - 12); g.setLineDash([]);   // cuerda de replanteo
      return;
    }
    // terminada: hierba cuidada con borde del color del jefe
    g.fillStyle = '#6a9a44'; rrect(g, x0, y0, pw, ph, 14); g.fill();
    g.strokeStyle = p.acc; g.lineWidth = 5; rrect(g, x0 + 5, y0 + 5, pw - 10, ph - 10, 10); g.stroke();
    var acc = p.acc;
    if (p.boss === 'letea') {   // estanque turquesa con asfódelos y puente
      var ex = x0 + pw / 2, ey = y0 + ph / 2 + 8;
      g.fillStyle = OL; g.beginPath(); g.ellipse(ex, ey, 96, 50, 0, 0, TAU); g.fill();
      g.fillStyle = '#2a8a9a'; g.beginPath(); g.ellipse(ex, ey, 92, 46, 0, 0, TAU); g.fill();
      g.fillStyle = '#3ad0c0'; g.beginPath(); g.ellipse(ex - 8, ey - 4, 78, 36, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(232,255,248,0.55)'; for (i = 0; i < 6; i++) { g.fillRect(ex - 60 + i * 22, ey - 18 + (i % 2) * 12, 14, 3); }
      for (i = 0; i < 5; i++) { g.fillStyle = '#5a8a3a'; g.beginPath(); g.ellipse(ex - 50 + i * 26, ey + 22 - (i % 2) * 34, 9, 7, 0, 0, TAU); g.fill(); g.fillStyle = '#fff6df'; g.fillRect(ex - 52 + i * 26, ey + 20 - (i % 2) * 34, 4, 4); }   // nenúfares
      for (i = 0; i < 18; i++) { var fx = x0 + 14 + HASH(i, 81) * (pw - 28), fy = y0 + 12 + HASH(i, 82) * (ph - 24); if (Math.hypot((fx - ex) / 100, (fy - ey) / 54) < 1) continue; asphodel(g, fx, fy); }
      return;
    }
    for (i = 0; i < 26; i++) { var fx2 = x0 + 14 + HASH(i, sd + 9) * (pw - 28), fy2 = y0 + 12 + HASH(i, sd + 10) * (ph - 24); g.fillStyle = i % 3 ? acc : '#fff6df'; g.beginPath(); g.ellipse(fx2, fy2, 4, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#3a7a3a'; g.fillRect(fx2 - 1, fy2 + 3, 2, 5); }
    if (p.boss === 'karceron') { for (i = 0; i < 4; i++) { g.fillStyle = '#8a7a76'; rrect(g, x0 + 40 + i * 44, y0 + ph - 46, 30, 18, 5); g.fill(); g.strokeStyle = 'rgba(27,17,36,0.5)'; g.lineWidth = 2; g.stroke(); } }   // losas
    if (p.boss === 'yarlak') { g.fillStyle = 'rgba(220,240,255,0.75)'; for (i = 0; i < 14; i++) { g.beginPath(); g.ellipse(x0 + 20 + HASH(i, 91) * (pw - 40), y0 + 16 + HASH(i, 92) * (ph - 32), 14, 8, 0, 0, TAU); g.fill(); } }   // escarcha
    if (p.boss === 'melaria') { g.fillStyle = 'rgba(255,184,58,0.35)'; for (i = 0; i < 10; i++) hexagon(g, x0 + 24 + HASH(i, 93) * (pw - 48), y0 + 20 + HASH(i, 94) * (ph - 40), 11); }
    if (p.boss === 'cenizar') { g.fillStyle = '#c8b088'; rrect(g, x0 + pw / 2 - 70, y0 + ph - 74, 140, 60, 8); g.fill(); g.strokeStyle = 'rgba(27,17,36,0.5)'; g.lineWidth = 2.5; g.stroke(); }   // tarima del mirador
  }
  function asphodel(g, x, y) { g.fillStyle = '#3a6a3a'; g.fillRect(x - 1, y - 2, 2, 7); g.fillStyle = '#fff6df'; for (var k = 0; k < 5; k++) { var a = k / 5 * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * 3, y - 3 + Math.sin(a) * 2, 2.2, 2.2, 0, 0, TAU); g.fill(); } g.fillStyle = '#ffd24a'; g.fillRect(x - 1, y - 4, 2, 2); }
  function hexagon(g, x, y, r) { g.beginPath(); for (var k = 0; k < 6; k++) { var a = k / 6 * TAU; if (k) g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); }

  // Hora sobre el suelo horneado (en la misma región): velo de color con huecos en cada luz + un poco de calor aditivo. Una vez, nunca por fotograma.
  function nightGround(g, rx, ry, rw, rh) {
    var T = tintOf(ST.time); if (!T) return;
    var P = IVr.P, sw = Math.ceil(rw * GS), sh = Math.ceil(rh * GS), tmp = mk(sw, sh), t = tmp.getContext('2d'), i;
    t.fillStyle = rgba(T, T[3]); t.fillRect(0, 0, sw, sh);
    veilHoles(t, GS, (P.ox - rx) * GS, (P.oy - ry) * GS);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(tmp, Math.floor(rx * GS), Math.floor(ry * GS)); g.restore();
    g.save(); g.setTransform(GS, 0, 0, GS, 0, 0); g.beginPath(); g.rect(rx, ry, rw, rh); g.clip();
    g.setTransform(P.a * GS, P.c * GS, P.b * GS, P.d * GS, P.ox * GS, P.oy * GS); warmLights(g, 0.16);
    g.restore();
  }
  // huecos del velo en cada luz (t ya pintado con el velo; matriz del mundo a escala sc con desplazamiento ox, oy en px del lienzo t)
  function veilHoles(t, sc, ox, oy) {
    var P = IVr.P, i;
    t.setTransform(P.a * sc, P.c * sc, P.b * sc, P.d * sc, ox, oy);
    t.globalCompositeOperation = 'destination-out';
    for (i = 0; i < LIGHTS.length; i++) { var L = LIGHTS[i], gr = t.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r); gr.addColorStop(0, 'rgba(0,0,0,' + (L.s * 0.92).toFixed(3) + ')'); gr.addColorStop(0.5, 'rgba(0,0,0,' + (L.s * 0.5).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); t.fillStyle = gr; t.fillRect(L.x - L.r, L.y - L.r, L.r * 2, L.r * 2); }
  }
  // calor aditivo de cada luz (g con la matriz del mundo ya puesta); k = alfa del centro por unidad de fuerza de la luz
  function warmLights(g, k, op) {
    g.globalCompositeOperation = op || 'lighter';
    for (var i = 0; i < LIGHTS.length; i++) { var M = LIGHTS[i], g2 = g.createRadialGradient(M.x, M.y, 0, M.x, M.y, M.r * 0.6); g2.addColorStop(0, 'rgba(' + M.c[0] + ',' + M.c[1] + ',' + M.c[2] + ',' + (k * M.s).toFixed(3) + ')'); g2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = g2; g.fillRect(M.x - M.r, M.y - M.r, M.r * 2, M.r * 2); }
  }
  function ensureGround() {
    var key = groundKey();
    if (GROUND && GKEY === key) return GROUND;
    var t0 = performance.now(), P = IVr.P, W = Math.ceil(P.W * GS), Hh = Math.ceil(P.H * GS);
    if (!GROUND || GROUND.width !== W || GROUND.height !== Hh) GROUND = mk(W, Hh);
    var g = GROUND.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;
    paintGround(g, 0, 0, P.W, P.H); nightGround(g, 0, 0, P.W, P.H);
    GKEY = key; VI.stats.groundBakes++; VI.stats.groundMs = performance.now() - t0; VI.stats.lastBakeMs = VI.stats.groundMs;
    return GROUND;
  }
  // Rehornea solo el rectángulo de una parcela (al terminar una obra): el resto del suelo no cambia
  function repaintPlot(p) {
    if (!GROUND) return;
    var P = IVr.P, m = 40, rx = p.r[0] * P.a + P.ox - m, ry = p.r[1] * P.d + P.oy - m, rw = (p.r[2] - p.r[0]) * P.a + 2 * m, rh = (p.r[3] - p.r[1]) * P.d + 2 * m;
    rx = Math.floor(rx * GS) / GS; ry = Math.floor(ry * GS) / GS;
    var t0 = performance.now(), g = GROUND.getContext('2d');
    paintGround(g, rx, ry, rw, rh); nightGround(g, rx, ry, rw, rh);
    GKEY = groundKey(); VI.stats.lastBakeMs = performance.now() - t0;
  }

  // ================================================================ sprites horneados a la escala del lienzo (copia 1:1, sin remuestreo)
  var BS = 1;   // escala de horneado de sprites (px de dispositivo por lóg; tope 1,6)
  function sprite(id, key, bx, by, bw, bh, fn) {
    var e = SPR[id];
    if (e && e.key === key) return e;
    var t0 = performance.now(), cv = mk(Math.ceil(bw * BS) + 2, Math.ceil(bh * BS) + 2), g = cv.getContext('2d');
    g.setTransform(BS, 0, 0, BS, -bx * BS + 1, -by * BS + 1); g.lineJoin = 'round'; g.lineCap = 'round';
    fn(g, cv);
    e = SPR[id] = { key: key, cv: cv, x: bx - 1 / BS, y: by - 1 / BS, s: BS };
    VI.stats.spriteBakes++; VI.stats.spriteMs += performance.now() - t0; VI.stats.lastBakeMs = performance.now() - t0;
    return e;
  }
  // tinte de la hora sobre lo ya pintado del sprite (solo donde hay píxeles) y pasada "luz" (ventanas, fuego) encima
  function tintSprite(g, cv, x, y, lit) {
    var T = tintOf(ST.time); if (!T) return;
    var a = veilAt(x, y, T[3]);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(T, a); g.fillRect(0, 0, cv.width, cv.height); g.restore();
    if (lit) { g.save(); lit(); g.restore(); }
  }
  var TM = null;   // transformación del lienzo de este fotograma
  function blit(c, e, sx, sy, alpha, clipH) {
    var dx = TM.a * (sx + e.x) + TM.e, dy = TM.d * (sy + e.y) + TM.f, k = TM.a / e.s;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (alpha != null && alpha < 1) c.globalAlpha = alpha;
    if (clipH != null) {   // "se levanta": solo la parte de abajo (clipH = fracción visible desde el suelo)
      var hh = Math.max(1, Math.round(e.cv.height * clipH)), y0 = e.cv.height - hh;
      c.drawImage(e.cv, 0, y0, e.cv.width, hh, Math.round(dx), Math.round(dy + y0 * k), Math.round(e.cv.width * k), Math.round(hh * k));
    } else if (Math.abs(k - 1) < 1e-3) c.drawImage(e.cv, Math.round(dx), Math.round(dy));
    else { c.imageSmoothingEnabled = true; c.drawImage(e.cv, Math.round(dx), Math.round(dy), Math.round(e.cv.width * k), Math.round(e.cv.height * k)); c.imageSmoothingEnabled = false; }
    c.globalAlpha = 1;
    c.setTransform(TM);
  }
  function tinted(fr, a) {   // copia entintada de un fotograma de Assets (accesorios de noche/ocaso); a cuantizada en 3 niveles (velo entero, medio, nada)
    var T = tintOf(ST.time); if (!T || a < 0.02) return fr;
    var b = +(Math.round(a / T[3] * 2) / 2 * T[3]).toFixed(3); if (b < 0.02) return fr;
    var m = TC.get(fr); if (!m) { m = {}; TC.set(fr, m); }
    if (m[b]) return m[b];
    var cv = mk(fr.width, fr.height), g = cv.getContext('2d'); g.drawImage(fr, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(T, b); g.fillRect(0, 0, cv.width, cv.height);
    return (m[b] = cv);
  }

  // ================================================================ gramática 3/4 (coordenadas locales: (0,0) = esquina delantera izquierda en el suelo; y hacia arriba es negativo)
  function vv(g, lw) { var v = Vh(g); v.lw = lw || 3; v.ol = OL; return v; }
  function ln(g, x0, y0, x1, y1, w, col) { g.strokeStyle = col || 'rgba(27,17,36,0.42)'; g.lineWidth = w || 1.1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  // fachada rectangular con contorno
  function wall(v, x0, x1, h, col, sh, hi, o) { v.part(Ppoly([[x0, 0], [x0, -h], [x1, -h], [x1, 0]]), col, { lw: 3, sh: sh, hi: hi, so: 2.4 }); }
  // tejado a dos aguas con hastial delantero: eave = altura del alero, rise = altura del hastial, D = fondo en pantalla
  function gable(v, g, x0, x1, eave, rise, D, col, sh, hi, o) {
    o = o || {};
    var ov = o.ov == null ? 8 : o.ov, L = [x0 - ov, -eave + 4], R = [x1 + ov, -eave + 4], Ap = [(x0 + x1) / 2, -eave - rise], i;
    // hastial (pared) bajo el tejado
    v.part(Ppoly([[x0, -eave], [Ap[0], Ap[1] + 6], [x1, -eave]]), o.wall || C.pl, { lw: 2.4, sh: o.wallS || C.plS, so: 1.4 });
    // faldón derecho (sombra) y faldón izquierdo (luz)
    v.part(Ppoly([Ap, R, [R[0], R[1] - D], [Ap[0], Ap[1] - D]]), sh, { lw: 3, sh: o.dark || shade(sh), so: 1.6 });
    v.part(Ppoly([L, Ap, [Ap[0], Ap[1] - D], [L[0], L[1] - D]]), col, { lw: 3, sh: sh, hi: hi, so: 1.8 });
    // hileras de tejas (paralelas al alero) y juntas (paralelas al hastial)
    var rows = o.rows || 5, cols = Math.max(3, Math.round(D / 12));
    for (i = 1; i < rows; i++) { var t = i / rows; ln(g, L[0] + (Ap[0] - L[0]) * t, L[1] + (Ap[1] - L[1]) * t, L[0] + (Ap[0] - L[0]) * t, L[1] + (Ap[1] - L[1]) * t - D, 1.1); ln(g, Ap[0] + (R[0] - Ap[0]) * t, Ap[1] + (R[1] - Ap[1]) * t, Ap[0] + (R[0] - Ap[0]) * t, Ap[1] + (R[1] - Ap[1]) * t - D, 1.1); }
    for (i = 1; i < cols; i++) { var d = D * i / cols; ln(g, L[0], L[1] - d, Ap[0], Ap[1] - d, 0.9, 'rgba(27,17,36,0.3)'); ln(g, Ap[0], Ap[1] - d, R[0], R[1] - d, 0.9, 'rgba(27,17,36,0.3)'); }
    // cumbrera y canto delantero (tabla de madera)
    ln(g, Ap[0], Ap[1], Ap[0], Ap[1] - D, 3, OL);
    v.stick([L, Ap, R], 3.2, o.barge || C.wdD, { lw: 2.2, hi: C.wdH });
    if (o.patch) for (i = 0; i < 4; i++) { var u = 0.2 + HASH(i, o.patch) * 0.6, w2 = 0.15 + HASH(i, o.patch + 1) * 0.5, side = i % 2; var P0 = side ? [Ap[0] + (R[0] - Ap[0]) * u, Ap[1] + (R[1] - Ap[1]) * u] : [L[0] + (Ap[0] - L[0]) * u, L[1] + (Ap[1] - L[1]) * u]; v.part(Prr(P0[0] - 8, P0[1] - D * w2 - 8, 16, 12, 2), i % 2 ? '#7a6a50' : '#9a8a60', { lw: 1.6, sh: '#5a4a38', so: 0.8 }); }
    if (o.trim) { v.stick([[Ap[0], Ap[1]], [Ap[0], Ap[1] - D]], 2.4, C.gold, { lw: 1.6 }); v.stick([L, Ap, R], 1.6, C.gold, { lw: 0 }); }
    return { L: L, R: R, Ap: Ap };
  }
  function shade(hex) { var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255; return '#' + [r, gg, b].map(function (x) { return ('0' + Math.round(x * 0.75).toString(16)).slice(-2); }).join(''); }
  function door(v, g, cx, w, h, col) { v.part(Prr(cx - w / 2, -h, w, h, w * 0.45), col || C.wd, { lw: 2.6, sh: C.wdS, hi: C.wdH, so: 1.4 }); ln(g, cx, -h + 3, cx, -2, 1); v.dot(cx + w * 0.28, -h * 0.45, 1.6, '#e8b84a'); }
  // ventana: en la pasada de día cristal oscuro con reflejo; en la de "luz" (noche/ocaso), cristal encendido y halo
  function win(v, g, x, y, w, h, lit, round) {
    if (lit === 'lit') {
      var gr = g.createRadialGradient(x + w / 2, y + h / 2, 1, x + w / 2, y + h / 2, w * 1.4); gr.addColorStop(0, 'rgba(255,200,110,0.55)'); gr.addColorStop(1, 'rgba(255,160,60,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - w, y - h, w * 3, h * 3); g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#ffd27a'; if (round) { g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2 - 2, 0, TAU); g.fill(); } else g.fillRect(x + 2, y + 2, w - 4, h - 4);
      g.fillStyle = '#fff2c0'; g.fillRect(x + 3, y + 3, Math.max(2, w * 0.25), Math.max(2, h * 0.25));
      ln(g, x + w / 2, y + 2, x + w / 2, y + h - 2, 1.4, '#5a3a24'); ln(g, x + 2, y + h / 2, x + w - 2, y + h / 2, 1.4, '#5a3a24');
      return;
    }
    if (round) v.part(Pcirc(x + w / 2, y + h / 2, w / 2), C.glass, { lw: 2.4, sh: '#1c2238', so: 1 }); else v.part(Prr(x, y, w, h, 2), C.glass, { lw: 2.4, sh: '#1c2238', so: 1 });
    g.fillStyle = 'rgba(160,200,255,0.35)'; g.fillRect(x + 3, y + 3, Math.max(2, w * 0.3), Math.max(2, h * 0.3));
    ln(g, x + w / 2, y + 2, x + w / 2, y + h - 2, 1.4, C.wdS); ln(g, x + 2, y + h / 2, x + w - 2, y + h / 2, 1.4, C.wdS);
  }
  function flowerBox(v, g, x, y, w) { v.part(Prr(x, y, w, 6, 1.5), '#7a4a28', { lw: 1.8, sh: '#5a3018', so: 0.8 }); for (var i = 0; i < 4; i++) v.dot(x + 4 + i * (w - 8) / 3, y - 1, 3, ['#ff7aa0', '#ffd23a', '#fff0f0', '#c090ff'][i]); }
  // letrero colgante con icono (forma que se entiende sin texto)
  function hangSign(v, g, x, y, icon, col) {
    ln(g, x - 14, y - 6, x + 2, y - 6, 3, C.iron); ln(g, x - 10, y - 6, x - 10, y, 1.4, C.iron); ln(g, x - 2, y - 6, x - 2, y, 1.4, C.iron);
    v.part(Prr(x - 20, y, 28, 22, 4), col || '#e8d8b0', { lw: 2.4, sh: '#b8a070', hi: '#fff6df', so: 1 });
    icons[icon](v, g, x - 6, y + 11);
  }
  var icons = {
    anvil: function (v, g, x, y) { v.part(Ppoly([[x - 9, y - 4], [x + 9, y - 4], [x + 6, y], [x + 3, y], [x + 4, y + 5], [x - 4, y + 5], [x - 3, y], [x - 6, y]]), '#4a4e60', { lw: 1.4, sh: null }); },
    paper: function (v, g, x, y) { v.part(Prr(x - 6, y - 7, 12, 14, 1), '#fff6df', { lw: 1.4, sh: null }); ln(g, x - 3, y - 3, x + 3, y - 3, 1.2, '#8a7a5a'); ln(g, x - 3, y + 1, x + 3, y + 1, 1.2, '#8a7a5a'); v.dot(x, y - 6, 1.6, '#d03a2a'); },
    book: function (v, g, x, y) { v.part(Ppoly([[x - 9, y - 5], [x, y - 3], [x + 9, y - 5], [x + 9, y + 6], [x, y + 8], [x - 9, y + 6]]), '#6a5a90', { lw: 1.4, sh: null }); ln(g, x, y - 3, x, y + 8, 1.2, '#fff6df'); },
    coin: function (v, g, x, y) { v.part(Pcirc(x, y, 7), '#e8b84a', { lw: 1.4, sh: '#a8741a', so: 0.6 }); ln(g, x, y - 4, x, y + 4, 1.6, '#8a5a14'); },
    pot: function (v, g, x, y) { v.part(Pblob(x, y + 1, 8, 6, 3), '#4a4858', { lw: 1.4, sh: null }); ln(g, x - 9, y - 4, x + 9, y - 4, 2, '#c86a2a'); ln(g, x + 4, y - 9, x + 8, y - 4, 1.6, '#c08a52'); },
    helm: function (v, g, x, y) { v.part(Ppoly([[x - 8, y + 6], [x - 8, y - 2], [x - 4, y - 7], [x + 4, y - 7], [x + 8, y - 2], [x + 8, y + 6]]), '#9aa4b0', { lw: 1.4, sh: null }); ln(g, x - 5, y + 1, x + 5, y + 1, 1.6, OL); }
  };
  function smokeStack(v, g, x, y, w, h, col) { v.part(Prr(x, y - h, w, h, 1.5), col || C.st, { lw: 2.4, sh: C.stS, hi: C.stH, so: 1.2 }); v.part(Prr(x - 3, y - h - 5, w + 6, 6, 1.5), C.stS, { lw: 2, sh: '#4a3a3e', so: 0.6 }); }

  // ================================================================ EDIFICIOS: fn(v, g, st, pass) en coordenadas locales; W = ancho, D = fondo en pantalla
  // st = { s: estado 0..2, lv: nivel de aldea, extra }   pass: 'base' (todo) o 'lit' (lo que emite luz, tras el tinte de la hora)
  var BUILD = {
    forge: { top: 184, pad: [26, 30, 26], draw: function (v, g, W, D, st, pass) {
      var s = st.s, lv = st.lv, eave = 62, lit = pass === 'lit';
      if (!lit) {
        if (s === 2) { smokeStack(v, g, W - 46, -eave - 26 - D * 0.5, 18, 44); }
        smokeStack(v, g, 26, -eave - 14 - D * 0.6, 20, 40);
        if (s >= 1) smokeStack(v, g, W - 44, -eave - 22 - D * 0.85, 16, 34, '#8a7a76');
        // fachada: madera (E0) o piedra (E1, E2)
        if (s === 0) { wall(v, 0, W, eave, C.wd, C.wdS, C.wdH); for (var i = 1; i < 11; i++) ln(g, i * W / 11, -eave + 3, i * W / 11, -3, 1.1); }
        else { wall(v, 0, W, eave, C.st, C.stS, C.stH); for (var r = 0; r < 5; r++) { var yy = -eave + 6 + r * 12; ln(g, 2, yy, W - 2, yy, 1); for (var cc = 0; cc < 8; cc++) { var xx = 8 + cc * 20 + (r % 2) * 10; ln(g, xx, yy, xx, yy + 12, 1); } } }
        var roof = s === 2 ? [C.slate, C.slateS, C.slateH] : lv >= 1 ? [C.tile, C.tileS, C.tileH] : [C.thatch, C.thatchS, C.thatchH];
        gable(v, g, -4, W + 4, eave, 40, D, roof[0], roof[1], roof[2], { wall: s === 0 ? C.wd : C.st, wallS: s === 0 ? C.wdS : C.stS, patch: lv === 0 ? 11 : 0, trim: lv >= 6, rows: 5 });
        // boca de la fragua (izquierda) y puerta (derecha)
        v.part(Prr(18, -46, 52, 46, 18), '#2a1418', { lw: 3, sh: null });
        v.part(Prr(24, -16, 40, 16, 3), '#6a5658', { lw: 2.4, sh: '#3e3036', hi: '#8a7478', so: 1.2 });
        door(v, g, W - 34, 28, 46);
        if (s === 2) { v.part(Ppoly([[-8, -8], [10, -30], [16, -26], [2, -2]]), '#6a4a30', { lw: 2.4, sh: '#4a3020', so: 1 }); v.part(Ppoly([[-12, -4], [-2, -16], [8, -8], [-2, 4]]), '#8a5a3a', { lw: 2.4, sh: '#5a3a24', so: 1 }); }   // fuelle grande
        if (lv >= 3) flowerBox(v, g, W - 74, -eave + 34, 26);
        hangSign(v, g, W - 66, -eave + 6, 'anvil');
        if (s >= 1) { v.part(Pblob(-8, 14, 12, 9, 5), '#6a7a8a', { lw: 2.4, sh: '#4a5868', so: 1 }); v.part(Pblob(-8, 10, 9, 4, 6), '#3a8ab8', { lw: 1.4, sh: null }); }   // cubo de temple
        if (s === 2) { v.part(Prr(W + 2, -40, 22, 44, 2), C.wdD, { lw: 2.4, sh: C.wdS, so: 1 }); for (var k = 0; k < 3; k++) { ln(g, W + 7 + k * 6, -36, W + 7 + k * 6, -4, 2.6, '#c0c8d8'); v.dot(W + 7 + k * 6, -38, 2, '#8a5a2a'); } }   // estante de armas
      }
      // fuego de la fragua: emite luz (se repinta tras el tinte)
      var fg = g.createRadialGradient(44, -18, 2, 44, -22, 30); fg.addColorStop(0, '#ffe27a'); fg.addColorStop(0.4, '#ff8a2a'); fg.addColorStop(1, 'rgba(120,30,20,0)');
      g.save(); g.beginPath(); g.rect(20, -44, 48, 30); g.clip(); g.fillStyle = fg; g.fillRect(18, -48, 54, 36); g.restore();
      g.fillStyle = '#ff6a1e'; g.fillRect(28, -16, 32, 5); g.fillStyle = '#ffd23a'; g.fillRect(34, -15, 6, 3);
      if (!lit) { win(v, g, W - 74, -eave + 14, 18, 16, pass); }
      else win(v, g, W - 74, -eave + 14, 18, 16, 'lit');
    } },
    board: { top: 160, pad: [24, 24, 12], draw: function (v, g, W, D, st, pass) {
      var s = st.s, lv = st.lv, lit = pass === 'lit', cx = W / 2, bw = W - 16, bh = 46, by = -30 - bh;
      if (!lit) {
        if (s >= 1 && lv >= 4) smokeStack(v, g, W - 26, -102 - D * 0.6, 10, 26, '#7a3c2a');
        v.part(Prr(10, by - 4, 8, bh + 34, 2), C.wd, { lw: 2.6, sh: C.wdS, hi: C.wdH, so: 1 }); v.part(Prr(W - 18, by - 4, 8, bh + 34, 2), C.wd, { lw: 2.6, sh: C.wdS, hi: C.wdH, so: 1 });
        if (s >= 1) gable(v, g, 2, W - 2, -by + 6, 26, D * 0.6, lv >= 1 ? '#2f7a86' : '#6a8a7a', lv >= 1 ? '#1c5a62' : '#4a6a5a', '#4fa0a8', { wall: '#a8743e', wallS: C.wdS, patch: lv === 0 ? 21 : 0, trim: lv >= 6, rows: 3, ov: 6 });
        v.part(Prr(8, by, bw, bh, 3), '#a8743e', { lw: 3, sh: C.wdS, hi: C.wdH, so: 1.6 });
        for (var i = 1; i < 4; i++) ln(g, 10, by + i * bh / 4, 8 + bw - 2, by + i * bh / 4, 1, 'rgba(60,30,12,0.4)');
        var n = s === 0 ? 3 : 6, P = [[22, by + 12, -0.1], [42, by + 10, 0.08], [62, by + 14, 0.12], [30, by + 30, 0.05], [52, by + 30, -0.1], [72, by + 31, 0.06]];
        for (var j = 0; j < n; j++) { g.save(); g.translate(P[j][0], P[j][1]); g.rotate(P[j][2]); v.part(Prr(-7, -8, 14, 16, 1), j === 2 ? '#fff0b8' : '#f6ecd0', { lw: 1.8, sh: '#d0c090', so: 0.8 }); ln(g, -4, -3, 4, -3, 1, '#8a7a5a'); ln(g, -4, 1, 2, 1, 1, '#8a7a5a'); v.dot(0, -6, 1.6, '#d03a2a'); g.restore(); }
        if (s === 2) { v.part(Ppoly([[cx - 18, by - 2], [cx - 26, by - 18], [cx - 20, by - 14], [cx - 14, by - 24], [cx - 10, by - 8], [cx + 10, by - 8], [cx + 14, by - 24], [cx + 20, by - 14], [cx + 26, by - 18], [cx + 18, by - 2]]), '#e8dcb0', { lw: 2.2, sh: '#b8a878', so: 1 }); }   // cornamenta
        if (s === 2) { ln(g, W - 4, by + 6, W + 8, by + 6, 3, C.iron); }
      }
      if (s === 2) { if (!lit) { v.part(Prr(W + 3, by + 8, 10, 13, 2), C.amber, { lw: 2, sh: '#e8901c', so: 0.6 }); } else { var gr = g.createRadialGradient(W + 8, by + 14, 1, W + 8, by + 14, 22); gr.addColorStop(0, 'rgba(255,210,120,0.7)'); gr.addColorStop(1, 'rgba(255,160,60,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(W - 14, by - 8, 44, 44); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff0b0'; g.fillRect(W + 5, by + 10, 6, 9); } }
    } },
    portal: { top: 180, pad: [14, 14, 10], draw: function (v, g, W, D, st, pass) {
      var s = st.s, lit = pass === 'lit', cx = W / 2, H0 = 138, ro = 62, ri = 38, cy = -H0 + ro, i;
      function arch(c) { c.moveTo(cx - ro, 0); c.lineTo(cx - ro, cy); c.arc(cx, cy, ro, PI, 0); c.lineTo(cx + ro, 0); c.lineTo(cx + ri, 0); c.lineTo(cx + ri, cy); c.arc(cx, cy, ri, 0, PI, true); c.lineTo(cx - ri, 0); c.closePath(); }
      if (!lit) {
        // grosor del arco visto desde arriba (cara superior), luego el frente
        g.save(); g.translate(0, -D * 0.55); v.part(arch, C.stS, { lw: 3, sh: '#4a3e40', so: 1 }); g.restore();
        for (i = 0; i <= 8; i++) { var a = PI + i * PI / 8; ln(g, cx + Math.cos(a) * ro, cy + Math.sin(a) * ro, cx + Math.cos(a) * ro, cy + Math.sin(a) * ro - D * 0.55, 2, OL); }
        v.part(arch, C.st, { lw: 3.2, sh: C.stS, hi: C.stH, so: 2.2 });
        for (i = 1; i < 10; i++) { var b2 = PI + i * PI / 10; ln(g, cx + Math.cos(b2) * (ri + 1), cy + Math.sin(b2) * (ri + 1), cx + Math.cos(b2) * (ro - 1), cy + Math.sin(b2) * (ro - 1), 1.2); }
        for (i = 0; i < 6; i++) { ln(g, cx - ro + 2, cy + 8 + i * 12, cx - ri - 2, cy + 8 + i * 12); ln(g, cx + ri + 2, cy + 8 + i * 12, cx + ro - 2, cy + 8 + i * 12); }
        v.part(Ppoly([[cx - 12, cy - ro - 4], [cx + 12, cy - ro - 4], [cx + 9, cy - ro + 18], [cx - 9, cy - ro + 18]]), '#c8b0a0', { lw: 2.4, sh: '#8a7468', hi: '#e8d4c4', so: 1 });   // clave
        v.part(Prr(-6, -8, W + 12, 12, 3), '#8a7468', { lw: 2.6, sh: '#5a4a48', hi: '#b8a090', so: 1 });   // escalón
      }
      // 6 piedras de bioma en el arco: encendidas las de los biomas abiertos (forma: rombo; apagada: hueco gris)
      var bio = st.extra || {};
      for (i = 0; i < 6; i++) {
        var a3 = PI + (i + 0.5) * PI / 6, sx = cx + Math.cos(a3) * (ri + ro) / 2, sy = cy + Math.sin(a3) * (ri + ro) / 2, on = !!bio[BIOME_ORDER[i]];
        if (lit && !on) continue;
        var dm = function (c) { c.moveTo(sx, sy - 7); c.lineTo(sx + 6, sy); c.lineTo(sx, sy + 7); c.lineTo(sx - 6, sy); c.closePath(); };
        if (lit) { var gg = g.createRadialGradient(sx, sy, 1, sx, sy, 16); gg.addColorStop(0, BIOME_COL[BIOME_ORDER[i]]); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.fillStyle = gg; g.fillRect(sx - 16, sy - 16, 32, 32); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
        v.part(dm, on ? BIOME_COL[BIOME_ORDER[i]] : '#4a4044', { lw: 2, sh: on ? shade(BIOME_COL[BIOME_ORDER[i]]) : '#2a2426', so: 0.8 });
      }
      if (s === 2) { g.strokeStyle = C.gold; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, ro + 3, PI, 0); g.stroke(); }   // ribete de oro (Cenizar)
    } },
    archive: { top: 210, pad: [20, 36, 8], draw: function (v, g, W, D, st, pass) {
      var s = st.s, lv = st.lv, lit = pass === 'lit', cx = W / 2, tw = 84, tx = cx - tw / 2, th = s === 0 ? 96 : 116, ry = -th, i;
      if (!lit) {
        // anexo bajo a la izquierda
        wall(v, -6, tx + 6, 54, C.pu, C.puS, C.puH); gable(v, g, -10, tx + 10, 54, 18, D * 0.5, C.puR, C.puRS, C.puRH, { wall: C.pu, wallS: C.puS, ov: 4, rows: 2, trim: lv >= 6 });
        // torre: frente con bandas de luz (redonda) y piedra
        v.part(Prr(tx, ry, tw, th, 3), C.pu, { lw: 3, sh: C.puS, hi: C.puH, so: 3 });
        g.fillStyle = 'rgba(46,34,80,0.3)'; g.fillRect(tx + tw - 18, ry + 2, 16, th - 4);
        for (i = 0; i < 7; i++) { var yy = ry + 10 + i * 14; ln(g, tx + 2, yy, tx + tw - 2, yy, 1); for (var j = 0; j < 4; j++) { var xx = tx + 10 + j * 20 + (i % 2) * 10; ln(g, xx, yy, xx, yy + 14, 1); } }
        // almenas y tejado cónico (o cúpula)
        v.part(Prr(tx - 6, ry - 8, tw + 12, 12, 2), '#6a5a90', { lw: 2.6, sh: '#463868', hi: '#9888c0', so: 1 });
        var topY = ry - 8;
        if (s === 2) {   // cúpula de cristal
          v.part(Pclosed([[tx - 2, topY], [tx + 4, topY - 34], [cx, topY - 50], [tx + tw - 4, topY - 34], [tx + tw + 2, topY]]), '#3aa0b0', { lw: 3, sh: '#1c6a7a', hi: '#9ae8f0', so: 3 });
          for (i = 1; i < 4; i++) ln(g, tx + i * tw / 4, topY - 2, cx, topY - 48, 1.2, 'rgba(232,255,248,0.6)');
        } else {
          v.part(Ppoly([[tx - 10, topY + 2], [cx, topY - 66], [tx + tw + 10, topY + 2]]), C.puR, { lw: 3, sh: C.puRS, hi: C.puRH, so: 2.4 });
          v.part(Ppoly([[cx, topY - 66], [tx + tw + 10, topY + 2], [cx + 10, topY + 2]]), C.puRS, { lw: 0, sh: null });
          if (s === 1) { v.stick([[cx + 14, topY - 30], [cx + 46, topY - 52]], 7, '#c0a060', { lw: 2.4, hi: '#e8d090' }); v.part(Pcirc(cx + 46, topY - 52, 5), '#3a3040', { lw: 2, sh: null }); }   // telescopio
        }
        var fin = lv >= 6 ? C.gold : '#ffe08a'; v.stick([[cx, topY - (s === 2 ? 50 : 66)], [cx, topY - (s === 2 ? 62 : 78)]], 2.2, '#3a3040', { lw: 1.4 }); v.part(Pcirc(cx, topY - (s === 2 ? 64 : 80), 4), fin, { lw: 1.8, sh: C.goldS, so: 0.8 });
        door(v, g, cx, 26, 40, C.wd); v.part(Prr(cx - 18, -46, 36, 7, 3), '#6a5a90', { lw: 2.2, sh: null });
        if (lv >= 3) flowerBox(v, g, 4, -30, 28);
        if (lv >= 4) { [[tx + 4, ry + 8], [tx + tw - 18, ry + 8]].forEach(function (b) { v.part(Ppoly([[b[0], b[1]], [b[0] + 14, b[1]], [b[0] + 14, b[1] + 34], [b[0] + 7, b[1] + 28], [b[0], b[1] + 34]]), '#c4301c', { lw: 2.2, sh: '#8a1e14', hi: '#ff9a3c', so: 1 }); }); }   // estandartes
        hangSign(v, g, tx + tw + 14, -50, 'book');
      }
      win(v, g, cx - 15, ry + 18, 30, 30, lit ? 'lit' : pass, true);
      if (!lit) win(v, g, 8, -44, 14, 14, pass); else win(v, g, 8, -44, 14, 14, 'lit');
    } },
    cart: { top: 124, pad: [26, 30, 8], draw: function (v, g, W, D, st, pass) {
      var s = st.s, lv = st.lv, lit = pass === 'lit', i;
      if (lit) { if (s === 2) win(v, g, 20, -40, 18, 16, 'lit'); return; }
      function cart(x0, sc) {
        g.save(); g.translate(x0, 0); g.scale(sc, sc);
        v.part(Pclosed([[4, -30], [8, -62], [40, -74], [72, -62], [76, -30]]), '#e8dcb8', { lw: 3, sh: '#c0aa84', hi: '#f6ecd4', so: 2 });   // lona
        for (var k = 1; k < 4; k++) ln(g, 4 + k * 18, -30, 8 + k * 16, -68, 1.2);
        v.part(Prr(0, -32, 80, 16, 3), '#a8743e', { lw: 3, sh: C.wdS, hi: C.wdH, so: 1.6 });
        v.stick([[78, -20], [96, -10]], 3.4, '#8a5a34', { lw: 2, hi: '#b88050' });
        [[16, -12], [64, -12]].forEach(function (w) { v.part(Pcirc(w[0], w[1], 12), '#8a5a2a', { lw: 3, sh: '#5a3a14', hi: '#c08a52', so: 1.4 }); v.part(Pcirc(w[0], w[1], 3), '#6a6a78', { lw: 1.6, sh: null }); for (var m = 0; m < 4; m++) { var a = m * PI / 4; ln(g, w[0] - Math.cos(a) * 9, w[1] - Math.sin(a) * 9, w[0] + Math.cos(a) * 9, w[1] + Math.sin(a) * 9, 2, '#a8743e'); } });
        g.restore();
      }
      if (s === 2) {   // tienda pequeña con el carro aparcado al lado
        wall(v, 0, 76, 50, C.pl, C.plS, C.plH); gable(v, g, -2, 78, 50, 26, D, lv >= 1 ? C.tile : C.thatch, lv >= 1 ? C.tileS : C.thatchS, lv >= 1 ? C.tileH : C.thatchH, { wall: C.pl, wallS: C.plS, rows: 3, patch: lv === 0 ? 31 : 0, trim: lv >= 6 });
        door(v, g, 54, 20, 38); win(v, g, 20, -40, 18, 16, pass); hangSign(v, g, 40, -50, 'coin');
        if (lv >= 3) flowerBox(v, g, 16, -22, 26);
        cart(W - 66, 0.72);
      } else {
        if (s === 1) {   // puesto con toldo a rayas
          v.part(Prr(W - 52, -44, 5, 44, 1), C.wdS, { lw: 2, sh: null }); v.part(Prr(W - 6, -44, 5, 44, 1), C.wdS, { lw: 2, sh: null });
          v.part(Prr(W - 56, -20, 58, 18, 2), '#a8743e', { lw: 2.6, sh: C.wdS, hi: C.wdH, so: 1 });
          for (i = 0; i < 4; i++) v.dot(W - 48 + i * 12, -24, 5, ['#e8433a', '#f2c133', '#3ac86a', '#e8433a'][i]);
          g.save(); g.beginPath(); g.moveTo(W - 60, -44); g.lineTo(W + 6, -44); g.lineTo(W + 2, -44 - D * 0.7); g.lineTo(W - 56, -44 - D * 0.7); g.closePath(); g.clip();
          for (i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e8d4a0' : '#8a2a3a'; g.fillRect(W - 60 + i * 9, -48 - D, 9, D + 8); } g.restore();
          v.outline(Ppoly([[W - 60, -44], [W + 6, -44], [W + 2, -44 - D * 0.7], [W - 56, -44 - D * 0.7]]), 2.6, OL);
          for (i = 0; i < 7; i++) v.part(Pblob(W - 56 + i * 9.4, -43, 5, 3, 61 + i), i % 2 ? '#e8d4a0' : '#8a2a3a', { lw: 1.8, sh: null });
          v.part(Prr(-8, -18, 18, 18, 2), '#b8843e', { lw: 2.4, sh: '#7a4e22', hi: '#e0a860', so: 1 }); ln(g, -7, -17, 9, -1, 1.6, '#7a4e22');
        }
        cart(s === 1 ? 2 : 22, 1);
        hangSign(v, g, s === 1 ? W - 26 : W - 10, -70, 'coin');
      }
    } },
    tent: { top: 134, pad: [24, 26, 18], draw: function (v, g, W, D, st, pass) {
      var s = st.s, lv = st.lv, lit = pass === 'lit', cx = W / 2, i, wh = 44, peak = -wh - 70;
      if (lit) { var gr = g.createRadialGradient(cx, -16, 2, cx, -18, 36); gr.addColorStop(0, 'rgba(255,190,100,0.75)'); gr.addColorStop(1, 'rgba(255,140,60,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(cx - 40, -56, 80, 60); g.globalCompositeOperation = 'source-over'; if (s === 2) { var go = g.createRadialGradient(W + 6, -14, 1, W + 6, -14, 22); go.addColorStop(0, 'rgba(255,150,60,0.8)'); go.addColorStop(1, 'rgba(255,100,40,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = go; g.fillRect(W - 18, -38, 48, 48); g.globalCompositeOperation = 'source-over'; } return; }
      // faldones del techo que se alejan (detrás) y frente rayado
      v.part(Ppoly([[cx, peak], [W + 8, -wh + 2], [W + 8, -wh + 2 - D], [cx, peak - 4]]), C.redS, { lw: 3, sh: '#7a2a24', so: 1 });
      v.part(Ppoly([[cx, peak], [-8, -wh + 2], [-8, -wh + 2 - D], [cx, peak - 4]]), C.cream, { lw: 3, sh: C.creamS, so: 1 });
      v.part(Prr(0, -wh, W, wh, 2), C.cream, { lw: 3, sh: C.creamS, hi: '#fff6e8', so: 2 });
      for (i = 0; i < 8; i++) if (i % 2 === 0) { g.fillStyle = C.red; g.fillRect(i * W / 8 + 1.5, -wh + 1.5, W / 8, wh - 3); }
      v.outline(Prr(0, -wh, W, wh, 2), 3, OL);
      g.save(); g.beginPath(); g.moveTo(cx, peak); g.lineTo(W + 8, -wh + 2); g.lineTo(-8, -wh + 2); g.closePath(); g.clip();
      for (i = 0; i < 10; i++) { var x0 = -14 + i * (W + 28) / 10; g.fillStyle = i % 2 ? C.red : C.cream; g.beginPath(); g.moveTo(cx, peak); g.lineTo(x0, -wh + 4); g.lineTo(x0 + (W + 28) / 10, -wh + 4); g.closePath(); g.fill(); }
      g.restore();
      v.outline(Ppoly([[cx, peak], [W + 8, -wh + 2], [-8, -wh + 2]]), 3, OL);
      for (i = 0; i < 8; i++) v.part(Pblob(-4 + i * (W + 8) / 7, -wh + 3, 8, 4.4, 31 + i), i % 2 ? C.red : C.cream, { lw: 2, sh: i % 2 ? C.redS : C.creamS, so: 0.8 });
      v.stick([[cx, peak], [cx, peak - 12]], 2.2, '#6e4624', { lw: 1.4 }); v.part(Ppoly([[cx, peak - 12], [cx + 14, peak - 8], [cx, peak - 4]]), lv >= 6 ? C.gold : '#1fa8a0', { lw: 1.6, sh: null });
      // abertura
      v.part(Ppoly([[cx - 18, 0], [cx - 16, -30], [cx, -40], [cx + 16, -30], [cx + 18, 0]]), '#3a1e2a', { lw: 3, sh: null });
      hangSign(v, g, 22, -wh - 2, 'pot');
      if (s >= 1) {   // mesa larga con bancos delante (E1+)
        v.part(Prr(-14, 8, 34, 6, 2), C.wd, { lw: 2.2, sh: C.wdS, so: 0.8 }); v.part(Prr(W - 20, 8, 34, 6, 2), C.wd, { lw: 2.2, sh: C.wdS, so: 0.8 });
        v.part(Prr(-12, -6, 30, 10, 2), '#c08a52', { lw: 2.4, sh: C.wdS, hi: '#e0b070', so: 1 }); v.part(Prr(W - 18, -6, 30, 10, 2), '#c08a52', { lw: 2.4, sh: C.wdS, hi: '#e0b070', so: 1 });
        v.dot(-2, -8, 3, '#f6ecd0'); v.dot(8, -8, 3, '#e89a4a'); v.dot(W - 8, -8, 3, '#f6ecd0'); v.dot(W + 2, -8, 3, '#7a9a3a');
      }
      if (s === 2) {   // horno de barro y ristras
        v.part(Pclosed([[W - 4, 4], [W - 2, -22], [W + 8, -32], [W + 18, -22], [W + 20, 4]]), '#c8784a', { lw: 3, sh: '#8a4a2a', hi: '#e89a6a', so: 1.6 });
        v.part(Prr(W + 1, -14, 12, 12, 5), '#2a1418', { lw: 2, sh: null }); g.fillStyle = '#ff8a2a'; g.fillRect(W + 3, -6, 8, 3);
        for (i = 0; i < 2; i++) { var rx = cx - 26 + i * 52; ln(g, rx, -wh + 6, rx, -wh + 30, 1.4, '#5a3a24'); for (var j = 0; j < 4; j++) v.dot(rx + (j % 2 ? 2 : -2), -wh + 10 + j * 6, 3, i ? '#d8402a' : '#f6ecd0'); }
      }
    } },
    // Taller de Carapa: el toldo, Carapa y el maniquí son el arte de siempre (Assets.drawWorkshop); aquí solo la caseta de E2 detrás del toldo
    workshop: { top: 218, pad: [10, 10, 4], draw: function (v, g, W, D, st, pass) {
      var lit = pass === 'lit', lv = st.lv, i, sets = (st.extra || []).map(function (id) { return SET_COL[id] || '#c0b0aa'; });
      if (lit) { win(v, g, 22, -150, 20, 18, 'lit'); return; }
      wall(v, 6, W - 6, 150, C.wd, C.wdS, C.wdH); for (i = 1; i < 12; i++) ln(g, 6 + i * (W - 12) / 12, -147, 6 + i * (W - 12) / 12, -3, 1.1);
      gable(v, g, 2, W - 2, 150, 30, D * 0.8, lv >= 1 ? '#2f7a86' : '#6a8a7a', lv >= 1 ? '#1c5a62' : '#4a6a5a', '#4fa0a8', { wall: C.wd, wallS: C.wdS, rows: 4, trim: lv >= 6, patch: lv === 0 ? 41 : 0 });
      win(v, g, 22, -150, 20, 18, pass);
      // escaparate con los yelmos de los sets conseguidos (color del set), sobre el toldo
      v.part(Prr(W / 2 - 52, -146, 104, 30, 3), '#4a3020', { lw: 2.6, sh: '#2a1a10', so: 1 });
      for (i = 0; i < Math.min(5, sets.length); i++) { var hx = W / 2 - 40 + i * 20; v.part(Ppoly([[hx - 7, -122], [hx - 7, -130], [hx - 3, -136], [hx + 3, -136], [hx + 7, -130], [hx + 7, -122]]), sets[i], { lw: 1.8, sh: shade(sets[i]), so: 0.8 }); }
      g.fillStyle = 'rgba(200,230,255,0.25)'; g.fillRect(W / 2 - 50, -144, 100, 8);
    } }
  };
  var SET_COL = { aldeano: '#b8a878', esquila: '#9aa4b0', carcelero: '#ff6a1a', escama: '#3ad0c0', glacial: '#9ad8ff', jalea: '#ffb83a', brasa: '#fff0a0' };

  // sprite de un edificio (horneado por estado, nivel y hora)
  function buildingSprite(b) {
    var def = BUILD[b.id]; if (!def) return null;
    var st = { s: ST.b[b.id] || 0, lv: ST.level, extra: b.id === 'portal' ? ST.biomes : b.id === 'workshop' ? ST.sets : null };
    if (b.id === 'workshop' && st.s < 2) return null;
    var W = b.r[2] - b.r[0], D = (b.r[3] - b.r[1]) * K, pad = def.pad, top = def.top;
    var key = [st.s, Math.min(st.lv, 6), ST.time, b.id === 'portal' ? BIOME_ORDER.map(function (x) { return ST.biomes[x] ? 1 : 0; }).join('') : '', b.id === 'workshop' ? st.extra.join(',') : ''].join('|');
    return sprite('b_' + b.id, key, -pad[0], -top, W + pad[0] + pad[1], top + pad[2], function (g, cv) {
      var v = vv(g, 3);
      def.draw(v, g, W, D, st, 'base');
      tintSprite(g, cv, (b.r[0] + b.r[2]) / 2, b.r[3], function () { g.setTransform(BS, 0, 0, BS, pad[0] * BS + 1, top * BS + 1); def.draw(vv(g, 3), g, W, D, st, 'lit'); });
    });
  }

  // ================================================================ PARCELAS: piezas (sprites con ancla propia, ordenadas por profundidad)
  // Cartel de parcela bloqueada: silueta del emblema de su jefe (en color si ya lo has visto; sombra si no)
  function emblem(v, g, boss, x, y, col) {
    var o = { lw: 2, sh: null };
    if (boss === 'pastor') { v.stick([[x + 2, y + 10], [x + 2, y - 6]], 3, col, { lw: 1.8 }); g.strokeStyle = OL; g.lineWidth = 5; g.beginPath(); g.arc(x - 3, y - 6, 5, 0, PI, true); g.stroke(); g.strokeStyle = col; g.lineWidth = 3; g.stroke(); }
    else if (boss === 'karceron') { g.strokeStyle = OL; g.lineWidth = 6; g.beginPath(); g.ellipse(x - 4, y, 5, 8, 0.5, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(x + 5, y, 5, 8, -0.5, 0.4, TAU - 0.4); g.stroke(); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.ellipse(x - 4, y, 5, 8, 0.5, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(x + 5, y, 5, 8, -0.5, 0.4, TAU - 0.4); g.stroke(); }
    else if (boss === 'letea') v.part(Pclosed([[x, y - 11], [x + 7, y + 2], [x + 4, y + 9], [x - 4, y + 9], [x - 7, y + 2]]), col, o);
    else if (boss === 'yarlak') v.part(Pclosed([[x - 8, y + 9], [x - 4, y - 2], [x + 4, y - 10], [x + 7, y - 9], [x + 1, y + 1], [x - 2, y + 10]]), col, o);
    else if (boss === 'melaria') { g.fillStyle = OL; hexagon(g, x, y, 10); g.fillStyle = col; hexagon(g, x, y, 7.6); }
    else { v.part(Pclosed([[x - 8, y + 9], [x - 9, y - 2], [x - 4, y + 2], [x, y - 11], [x + 4, y + 2], [x + 9, y - 2], [x + 8, y + 9]]), col, o); }
  }
  function fenceRun(v, g, len, posts) { v.part(Prr(-2, -16, len + 4, 4, 1.5), '#8a5a2e', { lw: 2, sh: C.wdS, so: 0.6 }); v.part(Prr(-2, -8, len + 4, 4, 1.5), '#8a5a2e', { lw: 2, sh: C.wdS, so: 0.6 }); for (var i = 0; i <= posts; i++) { var x = i * len / posts; v.part(Ppoly([[x - 3, 0], [x - 3, -20], [x, -24], [x + 3, -20], [x + 3, 0]]), '#6a4a30', { lw: 2, sh: '#4a3020', so: 0.6 }); } }
  // Cada pieza: { k, x, y } en mundo (de aldea_map.js: p.parts[estado]); el dibujo depende de k. B = [izq, arriba, ancho, alto] alrededor del ancla.
  var PIECE = {
    sign: { B: [-30, -74, 60, 80], draw: function (v, g, p) { v.part(Prr(-3, -50, 6, 50, 1.5), '#6a4a30', { lw: 2.2, sh: '#4a3020', so: 0.6 }); v.part(Prr(-24, -70, 48, 32, 4), '#2a1d1a', { lw: 2.6, sh: null }); g.strokeStyle = '#8a6a4a'; g.lineWidth = 2; g.strokeRect(-21, -67, 42, 26); emblem(v, g, p.boss, 0, -54, ST.seen[p.boss] ? p.acc : '#5a5058'); } },
    fenceF: { B: [-4, -28, 0, 32], wide: true, draw: function (v, g, p, W) { fenceRun(v, g, W, Math.round(W / 40)); } },
    fenceB: { B: [-4, -28, 0, 32], wide: true, draw: function (v, g, p, W) { fenceRun(v, g, W, Math.round(W / 40)); } },
    scaffold: { B: [-50, -110, 100, 116], draw: function (v, g, p) {
      [-36, 0, 36].forEach(function (x) { v.part(Prr(x - 3, -100, 6, 100, 1), '#9a6a3a', { lw: 2, sh: C.wdS, so: 0.6 }); });
      [-34, -68].forEach(function (y) { v.part(Prr(-44, y - 4, 88, 8, 1.5), '#c08a52', { lw: 2.2, sh: C.wdS, so: 0.8 }); });
      ln(g, -36, -4, 36, -64, 3, '#7a4a28'); ln(g, 36, -4, -36, -64, 3, '#7a4a28');
      v.part(Ppoly([[38, -100], [38, -124], [58, -116], [38, -110]]), p.acc, { lw: 2, sh: shade(p.acc), so: 0.6 }); ln(g, 38, -100, 38, -126, 2.4, OL);
    } },
    planks: { B: [-34, -26, 68, 30], draw: function (v, g) { for (var i = 0; i < 4; i++) v.part(Prr(-28 + (i % 2) * 4, -6 - i * 5, 56, 6, 1.5), i % 2 ? '#b8843e' : '#a8743e', { lw: 2, sh: C.wdS, hi: C.wdH, so: 0.6 }); } },
    sheep: { B: [-22, -34, 44, 38], draw: function (v, g, p) { v.part(Prr(-12, -8, 4, 8, 1), '#3a3040', { lw: 1.4, sh: null }); v.part(Prr(6, -8, 4, 8, 1), '#3a3040', { lw: 1.4, sh: null }); v.cluster([Pcirc(-6, -16, 9), Pcirc(4, -18, 10), Pcirc(-1, -22, 8)], '#f4eee0', { lw: 2.2, sh: '#c8c0b0', hi: '#ffffff', so: 1.2 }); v.part(Pblob(12, -18, 6, 5, 7), '#3a3040', { lw: 1.6, sh: null }); v.dot(14, -19, 1.2, '#fff'); v.part(Pcirc(-2, -26, 3), p.acc, { lw: 1.2, sh: null }); } },
    trough: { B: [-28, -22, 56, 26], draw: function (v, g) { v.part(Prr(-24, -16, 48, 14, 3), C.wd, { lw: 2.4, sh: C.wdS, hi: C.wdH, so: 1 }); v.part(Prr(-20, -16, 40, 5, 2), '#e0b83a', { lw: 1.4, sh: null }); } },
    crook: { B: [-14, -70, 28, 74], draw: function (v, g, p) { v.part(Prr(-3, -40, 6, 40, 1), '#6a4a30', { lw: 2, sh: null }); v.stick([[4, -10], [4, -56]], 3, '#c8a878', { lw: 2 }); g.strokeStyle = OL; g.lineWidth = 6; g.beginPath(); g.arc(-2, -56, 6, 0, PI, true); g.stroke(); g.strokeStyle = '#c8a878'; g.lineWidth = 3; g.stroke(); ln(g, -6, -30, 6, -26, 3, p.acc); } },
    bell: { B: [-34, -84, 68, 88], draw: function (v, g, p) { v.part(Prr(-30, -76, 6, 76, 1.5), C.wdD, { lw: 2.2, sh: C.wdS, so: 0.6 }); v.part(Prr(24, -76, 6, 76, 1.5), C.wdD, { lw: 2.2, sh: C.wdS, so: 0.6 }); v.part(Prr(-34, -80, 68, 8, 2), C.wd, { lw: 2.4, sh: C.wdS, so: 0.8 }); ln(g, 0, -72, 0, -64, 2, C.iron); v.part(Pclosed([[-12, -36], [-10, -56], [0, -64], [10, -56], [12, -36]]), '#c8902a', { lw: 2.4, sh: '#8a5a14', hi: '#ffd27a', so: 1.2 }); v.dot(0, -34, 3, '#5a3a14'); for (var i = 0; i < 3; i++) { g.strokeStyle = p.acc; g.lineWidth = 2.4; g.beginPath(); g.ellipse(-20 + i * 6, -60 + i * 8, 3, 4.6, 0.5, 0, TAU); g.stroke(); } } },
    tomb: { B: [-16, -36, 32, 40], draw: function (v, g, p) { v.part(Pclosed([[-11, 0], [-11, -20], [-6, -30], [6, -30], [11, -20], [11, 0]]), C.st, { lw: 2.4, sh: C.stS, hi: C.stH, so: 1 }); ln(g, -5, -18, 5, -18, 1.6); ln(g, 0, -24, 0, -10, 1.6); v.dot(-6, -2, 3, p.acc); v.dot(5, -1, 3, '#fff6df'); } },
    chainpost: { B: [-12, -46, 24, 50], draw: function (v, g, p) { v.part(Prr(-5, -36, 10, 36, 2), C.stS, { lw: 2.2, sh: '#4a3e40', so: 0.6 }); for (var i = 0; i < 3; i++) { g.strokeStyle = OL; g.lineWidth = 4; g.beginPath(); g.ellipse(0, -40 + i * 9, 3.4, 5, 0, 0, TAU); g.stroke(); g.strokeStyle = p.acc; g.lineWidth = 2; g.stroke(); } } },
    stonelamp: { B: [-14, -46, 28, 50], draw: function (v, g, p) { v.part(Prr(-4, -24, 8, 24, 1), C.st, { lw: 2.2, sh: C.stS, so: 0.6 }); v.part(Prr(-10, -38, 20, 14, 3), C.st, { lw: 2.4, sh: C.stS, hi: C.stH, so: 1 }); g.fillStyle = p.acc; g.fillRect(-5, -34, 10, 7); v.part(Ppoly([[-13, -38], [0, -46], [13, -38]]), C.stS, { lw: 2.2, sh: null }); } },
    woodpile: { B: [-40, -36, 80, 40], draw: function (v, g) { for (var r = 0; r < 3; r++) for (var i = 0; i < 5 - r; i++) { var x = -28 + i * 14 + r * 7, y = -8 - r * 11; v.part(Pcirc(x, y, 7), '#a8743e', { lw: 2, sh: C.wdS, so: 0.6 }); v.dot(x, y, 3, '#d8a868'); } } },
    tusk: { B: [-40, -92, 80, 96], draw: function (v, g, p) { [-26, 26].forEach(function (x) { v.part(Prr(x - 6, -54, 12, 54, 2), C.st, { lw: 2.4, sh: C.stS, hi: C.stH, so: 1 }); }); v.part(Pclosed([[-30, -50], [-24, -74], [-6, -88], [14, -86], [30, -70], [28, -52], [20, -66], [4, -76], [-12, -72], [-22, -58]]), '#f4ecd8', { lw: 2.6, sh: '#c8bca0', hi: '#ffffff', so: 1.4 }); v.dot(0, -78, 3.4, p.acc); } },
    bluefire: { B: [-26, -40, 52, 44], fire: '#9ad8ff', draw: function (v, g) { for (var i = 0; i < 8; i++) { var a = i / 8 * TAU; v.part(Pblob(Math.cos(a) * 16, -6 + Math.sin(a) * 5, 5, 4, 200 + i), '#8a8a98', { lw: 1.8, sh: '#5a5a6a', so: 0.6 }); } } },
    hive: { B: [-20, -42, 40, 46], draw: function (v, g, p) { v.part(Prr(-14, -6, 28, 6, 1), C.wdD, { lw: 2, sh: null }); v.part(Pclosed([[-14, -6], [-15, -22], [-8, -36], [8, -36], [15, -22], [14, -6]]), '#e0b04a', { lw: 2.6, sh: '#a87a20', hi: '#fcdc78', so: 1.4 }); for (var i = 1; i < 4; i++) ln(g, -14, -6 - i * 8, 14, -6 - i * 8, 1.6, '#a87a20'); v.part(Pcirc(0, -12, 3.4), '#3a2010', { lw: 1.4, sh: null }); } },
    honey: { B: [-40, -36, 80, 40], draw: function (v, g, p) { v.part(Prr(-36, -18, 72, 8, 2), C.wd, { lw: 2.4, sh: C.wdS, hi: C.wdH, so: 0.8 }); ln(g, -30, -10, -30, 0, 3, C.wdS); ln(g, 30, -10, 30, 0, 3, C.wdS); for (var i = 0; i < 4; i++) { v.part(Prr(-30 + i * 16, -32, 12, 14, 3), p.acc, { lw: 2, sh: '#c87a10', hi: '#ffe0a0', so: 0.8 }); v.part(Prr(-31 + i * 16, -34, 14, 4, 1), '#f6ecd0', { lw: 1.4, sh: null }); } } },
    pavilion: { B: [-60, -120, 120, 124], draw: function (v, g, p) {
      [-46, 46].forEach(function (x) { v.part(Prr(x - 4, -78, 8, 78, 1.5), '#f6ecd0', { lw: 2.4, sh: '#c8b898', so: 0.8 }); });
      v.part(Prr(-54, -26, 108, 6, 2), '#c8b088', { lw: 2.2, sh: '#9a8460', so: 0.6 }); for (var i = 0; i < 7; i++) ln(g, -48 + i * 16, -20, -48 + i * 16, -6, 2, '#9a8460');
      v.part(Ppoly([[-58, -76], [0, -112], [58, -76]]), C.gold, { lw: 3, sh: C.goldS, hi: '#fff0a0', so: 1.6 }); v.part(Ppoly([[-58, -76], [58, -76], [54, -70], [-54, -70]]), '#fff6df', { lw: 2.2, sh: null });
      v.part(Pcirc(0, -116, 5), '#fff6df', { lw: 2, sh: null });
    } },
    standard: { B: [-34, -122, 52, 126], draw: function (v, g, p) { v.part(Prr(-3, -116, 6, 116, 1.5), '#6a4a30', { lw: 2.2, sh: '#4a3020', so: 0.6 }); v.part(Pcirc(0, -118, 4), C.gold, { lw: 1.8, sh: null }); v.part(Ppoly([[-3, -112], [-30, -108], [-26, -94], [-30, -80], [-3, -76]]), '#fff6df', { lw: 2.4, sh: '#d8c8a8', so: 1 }); emblem(v, g, 'cenizar', -15, -94, C.gold); } }
  };
  function pieceSprite(p, pc, j, st) {
    var d = PIECE[pc.k]; if (!d) return null;
    var B = d.B.slice(), W = 0;
    if (d.wide) { W = (pc.w || (p.r[2] - p.r[0])); B[0] = -4; B[2] = W + 8; }
    return sprite('p_' + p.id + '_' + j, [st, pc.k, ST.time, ST.seen[p.boss] ? 1 : 0].join('|'), B[0], B[1], B[2], B[3], function (g, cv) {
      var v = vv(g, 2.4); d.draw(v, g, p, W);
      tintSprite(g, cv, pc.x, pc.y, null);
    });
  }

  // ================================================================ adornos por nivel con sprite propio
  function garlandSprite(i) {
    var gl = GARLANDS[i], a = IVr.proj(gl[0][0], gl[0][1]), b = IVr.proj(gl[1][0], gl[1][1]), ax = 0, ay = -gl[0][2], bx = b.x - a.x, by = b.y - a.y - gl[1][2];
    var x0 = Math.min(ax, bx) - 14, x1 = Math.max(ax, bx) + 14, y0 = Math.min(ay, by) - 14, y1 = Math.max(ay, by) + 44;
    return sprite('g_' + i, ST.time + '|' + Math.min(ST.level, 6), x0, y0, x1 - x0, y1 - y0, function (g, cv) {
      var mx = (ax + bx) / 2, my = (ay + by) / 2 + 26, n = Math.max(3, Math.round(Math.abs(bx - ax) / 26)), k;
      g.strokeStyle = OL; g.lineWidth = 3.4; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(mx, my, bx, by); g.stroke(); g.strokeStyle = '#8a6a3a'; g.lineWidth = 1.4; g.stroke();
      var P = [];
      for (k = 1; k < n; k++) { var t = k / n, x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * mx + t * t * bx, y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * my + t * t * by; P.push([x, y]); }
      var v = vv(g, 2);
      P.forEach(function (q, j) { ln(g, q[0], q[1], q[0], q[1] + 5, 1.4, C.iron); v.part(Prr(q[0] - 5, q[1] + 5, 10, 12, 3), j % 2 ? '#ff9a3c' : C.amber, { lw: 2, sh: '#c8641c', hi: '#fff0b0', so: 0.8 }); });
      tintSprite(g, cv, gl[1][0], gl[1][1], function () {
        g.setTransform(BS, 0, 0, BS, -x0 * BS + 1, -y0 * BS + 1);
        P.forEach(function (q, j) { var gr = g.createRadialGradient(q[0], q[1] + 11, 1, q[0], q[1] + 11, 14); gr.addColorStop(0, 'rgba(255,200,110,0.65)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(q[0] - 14, q[1] - 3, 28, 28); g.globalCompositeOperation = 'source-over'; g.fillStyle = j % 2 ? '#ffc07a' : '#ffe8a0'; g.fillRect(q[0] - 3, q[1] + 7, 6, 8); });
      });
    });
  }
  // estandarte que ondea (nivel 4): 3 fotogramas pequeños; con calma, quieto
  function bannerSprite(f) {
    return sprite('ban_' + f, ST.time + '|' + f, -32, -112, 44, 116, function (g, cv) {
      var v = vv(g, 2), w = Math.sin(f * 2.1) * 3;
      v.part(Prr(-2.5, -104, 5, 104, 1.5), '#6a4a30', { lw: 2, sh: '#4a3020', so: 0.6 }); v.part(Pcirc(0, -106, 3.4), C.gold, { lw: 1.6, sh: null });
      g.translate(0, -80);
      v.part(Ppoly([[0, -20], [-24 + w, -16], [-20 + w, 0], [-24 + w * 1.4, 16], [0, 22]]), '#c4301c', { lw: 2.2, sh: '#8a1e14', hi: '#ff9a3c', so: 1 });
      v.part(Ppoly([[0, -8], [-12 + w, -4], [-12 + w, 6], [0, 10]]), '#ffcf70', { lw: 0, sh: null });
      g.translate(0, 80);
      tintSprite(g, cv, 0, 0, null);
    });
  }

  // ================================================================ partículas y halos en vivo (baratos; con tope por calidad)
  var GLOW = null;
  function glowSprite() { if (GLOW) return GLOW; var c = mk(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, 'rgba(255,200,110,0.9)'); gr.addColorStop(0.4, 'rgba(255,150,60,0.35)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (GLOW = c); }
  function halo(c, x, y, r, a) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.drawImage(glowSprite(), x - r, y - r * 0.7, r * 2, r * 1.4); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  function smoke(c, x, y, t, n, a) { for (var i = 0; i < n; i++) { var u = ((t / 3400) + i / n) % 1; c.fillStyle = 'rgba(200,190,210,' + (a * (1 - u)).toFixed(3) + ')'; c.beginPath(); c.arc(x + Math.sin(u * 5 + i) * 8 + u * 14, y - u * 80, 5 + u * 11, 0, TAU); c.fill(); } }

  // Estado del arte: el del guardado (IV.artState()) con, si se da, o.st encima (solo lectura: la cinemática del amanecer pide { level, statue, plots }
  // para enseñar la aldea terminada sin escribir en el guardado). Los campos de o.st sustituyen a los del estado; los demás se quedan.
  function artOf(IV, o) {
    var s = IV.artState(), k;
    if (o && o.st) for (k in o.st) if (Object.prototype.hasOwnProperty.call(o.st, k)) s[k] = o.st[k];
    return s;
  }

  // ================================================================ DIBUJO DEL MUNDO (por fotograma)
  // c en coordenadas de LIENZO (transformación del lienzo: escala G.rs). Devuelve true si ha dibujado.
  VI.drawWorld = function (c, IV, o) {
    if (!IV || !IV.P || IV.P.name !== 'inclinada' || !IV.artState) return false;
    o = o || {}; IVr = IV; MAP = G.AldeaMap; K = IV.P.d;
    var now = o.now || 0, calm = !!o.calm, vw = G.colW || G.W, vh = G.H, i, s, t0 = performance.now();
    TM = c.getTransform();
    var dev = TM.a > 0 ? TM.a : 1;
    // escalas: suelo con ampliación entera (sin suavizado y sin remuestreo caro), sprites a la escala del lienzo (tope 1,6)
    GK = Math.max(2, Math.ceil(dev / 0.75)); GS = dev / GK; BS = low() ? Math.min(dev, 0.75) : Math.min(dev, 1.6);   // BAJA: sprites a 0,75 (se amplían con suavizado)
    ST = artOf(IV, o); ST.time = o.time === 'noche' || o.time === 'ocaso' ? o.time : 'dia';
    var mkey = ST.time + '|' + BS.toFixed(4) + '|' + q();
    if (mkey !== MKEY) { MKEY = mkey; SPR = {}; TC = new Map(); }
    buildLights();
    // 1. suelo: una copia entera ampliada x GK (vecino más próximo), alineada a píxel de dispositivo
    var gc = ensureGround(), cam = IV.camPx(), offX = cam.x * dev - TM.e, offY = cam.y * dev - TM.f;
    var sx0 = Math.max(0, Math.floor(offX / GK)), sy0 = Math.max(0, Math.floor(offY / GK)), cw = c.canvas.width, ch = c.canvas.height;
    var sw = Math.min(gc.width - sx0, Math.ceil(cw / GK) + 2), sh = Math.min(gc.height - sy0, Math.ceil(ch / GK) + 2);
    c.save(); c.imageSmoothingEnabled = false;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (offX < 0 || offY < 0 || (gc.width - sx0) * GK < cw - 4 || (gc.height - sy0) * GK < ch - 4) { c.fillStyle = C.forest; c.fillRect(0, 0, cw, ch); }
    if (sw > 0 && sh > 0) c.drawImage(gc, sx0, sy0, sw, sh, Math.round(sx0 * GK - offX), Math.round(sy0 * GK - offY), sw * GK, sh * GK);
    c.setTransform(TM);
    // anillo de destino del toque (400 ms; fijo con calma)
    if (o.mark) { var mk2 = o.mark, u = clamp(mk2.t / 400, 0, 1), ms = IV.toScreen(mk2.x, mk2.y), rr = calm ? 26 : 14 + 26 * u; c.globalAlpha = calm ? 0.8 : 1 - u; c.strokeStyle = '#ffe9a0'; c.lineWidth = 3; c.beginPath(); c.ellipse(ms.x, ms.y, rr, rr * K, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    // 2. objetos de pie ordenados por profundidad
    var items = [], cull = function (x, y, up) { s = IV.toScreen(x, y); return s.x < -240 || s.x > vw + 240 || s.y < -40 || s.y - (up || 200) > vh; };
    MAP.buildings.forEach(function (b) { var fx = (b.r[0] + b.r[2]) / 2; if (!cull(fx, b.r[3], 260) || !cull(fx, b.r[1], 260)) items.push({ k: IV.depth(fx, b.r[3]) - (b.kind === 'workshop' ? 30 : 0), b: b }); });
    MAP.props.forEach(function (p) { if (!cull(p.x, p.y, 120)) items.push({ k: IV.depth(p.x, p.y), p: p }); });
    MAP.plots.forEach(function (p, j) {
      var st = ST.plots[j], parts = st === 0 ? lockedParts(p, ST.ann === undefined || ST.ann === p.id) : (p.parts && p.parts[st]) || [];
      parts.forEach(function (pc, n) { if (pc.k && !cull(pc.x + (pc.w || 0) / 2, pc.y, 140)) items.push({ k: IV.depth(pc.x, pc.y), pl: p, pc: pc, n: n, st: st }); });
    });
    if (ST.level >= 3) GARLANDS.forEach(function (gl, j) { var yy = Math.max(gl[0][1], gl[1][1]); if (!cull((gl[0][0] + gl[1][0]) / 2, yy, 200)) items.push({ k: IV.depth(0, yy) + 1, g: j }); });
    (o.npcs || []).forEach(function (n) { if (!cull(n.x, n.y, 100)) items.push({ k: IV.depth(n.x, n.y), n: n }); });
    var hero = null;
    (o.actors || []).forEach(function (a) { if (!cull(a.x, a.y, 160)) { var it = { k: IV.depth(a.x, a.y) + (a.dk || 0), a: a }; items.push(it); if (a.hero) hero = it; } });
    items.sort(function (a, b) { return a.k - b.k; });
    var night = ST.time !== 'dia', T = tintOf(ST.time), heroIdx = -1, occl = [];
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      if (it === hero) heroIdx = i;
      if (it.b) { var e = buildingSprite(it.b); if (e) { s = IV.toScreen(it.b.r[0], it.b.r[3]); blit(c, e, s.x, s.y); if (heroIdx >= 0 && it.b.kind !== 'workshop') occl.push([s.x + e.x, s.y + e.y, e.cv.width / e.s, e.cv.height / e.s]); } if (it.b.id === 'archive' && ST.b.archive === 2) orbitCards(c, it.b, now, calm); if (it.b.id === 'portal') portalSwirl(c, it.b, now, calm); if (it.b.id === 'archive' && ST.level >= 4) banners(c, it.b, now, calm); }
      else if (it.p) drawProp(c, it.p, now, calm, T);
      else if (it.pc) { var ep = pieceSprite(it.pl, it.pc, it.n, it.st); if (ep) { s = IV.toScreen(it.pc.x, it.pc.y); var fu = fresh[it.pl.id] != null ? (now - fresh[it.pl.id]) / 2500 : 1; if (fu < 1 && it.st === 2) { if (calm) blit(c, ep, s.x, s.y, clamp(fu, 0.05, 1)); else blit(c, ep, s.x, s.y, null, clamp(fu * 1.15, 0.02, 1)); } else blit(c, ep, s.x, s.y); if (heroIdx >= 0 && it.pc.k !== 'fenceF' && it.pc.k !== 'sign') occl.push([s.x + ep.x, s.y + ep.y, ep.cv.width / ep.s, ep.cv.height / ep.s]); } if (PIECE[it.pc.k].fire) fireAt(c, it.pc.x, it.pc.y - 2, now, calm, 0.9, 'blue'); if (it.pc.k === 'scaffold') hammer(c, it.pc, now, calm); }
      else if (it.g != null) { var eg = garlandSprite(it.g), ga = IV.toScreen(GARLANDS[it.g][0][0], GARLANDS[it.g][0][1]); blit(c, eg, ga.x, ga.y); }
      else if (it.n) { var n = it.n; s = IV.toScreen(n.x, n.y); try { A.drawNPC(c, n.id, Math.round(s.x), Math.round(s.y), now, { anim: n.o && n.o.anim, flip: n.o && n.o.flip, tOff: n.o && n.o.tOff }); } catch (e1) { c.fillStyle = '#c0a080'; c.fillRect(s.x - 14, s.y - 60, 28, 60); } }
      else { s = IV.toScreen(it.a.x, it.a.y); if (T && it.a.tint) tintedActor(c, it.a, s, now, T); else { c.save(); it.a.draw(c, s); c.restore(); } }
    }
    // 3. Marlo detrás de un edificio o pieza alta: se vuelve a pintar encima, translúcido (nada tapa al jugador)
    if (hero && occl.length) {
      var hs = IV.toScreen(hero.a.x, hero.a.y), hr = [hs.x - 20, hs.y - 56, 40, 56];
      if (occl.some(function (r) { return hr[0] < r[0] + r[2] && hr[0] + hr[2] > r[0] && hr[1] < r[1] + r[3] && hr[1] + hr[3] > r[1]; })) { c.save(); c.globalAlpha = 0.5; hero.a.draw(c, hs); c.restore(); }
    }
    // 4. vida por encima: humo, abejas, mariposas, pétalos y halos de llamas (con tope; calma y BAJA recortan)
    var lo = low(), lv = ST.level;
    if (!lo) {
      var f = MAP.buildings.filter(function (b) { return b.id === 'forge'; })[0];
      if (f) { var fs = IV.toScreen(f.r[0] + 36, f.r[3]); if (fs.x > -60 && fs.x < vw + 60) smoke(c, fs.x, fs.y - 160, now, lv >= 2 ? 6 : 4, 0.35); }
      var bd = MAP.buildings.filter(function (b) { return b.id === 'board'; })[0];
      if (bd && lv >= 4 && ST.b.board >= 1) { var bs2 = IV.toScreen(bd.r[2] - 21, bd.r[3]); smoke(c, bs2.x, bs2.y - 160, now + 900, 4, 0.3); }
    }
    if (!calm && !lo) {
      if (lv >= 5) for (i = 0; i < 4; i++) { var bp = IV.toScreen(1104 + Math.sin(now / 1300 + i * 2) * 260, 700 + Math.cos(now / 1700 + i) * 120), fl = Math.sin(now / 90 + i * 3); c.fillStyle = ['#ffd23a', '#ff9ad0', '#9ad0ff'][i % 3]; c.beginPath(); c.ellipse(bp.x - 2, bp.y - 40, 3, 4 * Math.abs(fl) + 0.5, 0.4, 0, TAU); c.ellipse(bp.x + 2, bp.y - 40, 3, 4 * Math.abs(fl) + 0.5, -0.4, 0, TAU); c.fill(); }
      if (lv >= 6) { c.globalAlpha = 0.75; for (i = 0; i < 10; i++) { var uu = ((now / 9000) + i / 10) % 1, ppx = uu * (vw + 40) - 20 + Math.sin(uu * 9 + i) * 24, ppy = 90 + ((i * 53) % 330) + uu * 40; c.fillStyle = i % 2 ? '#ffb0c8' : '#ffd0a0'; c.save(); c.translate(ppx, ppy); c.rotate(uu * 8 + i); c.beginPath(); c.ellipse(0, 0, 3.2, 1.8, 0, 0, TAU); c.fill(); c.restore(); } c.globalAlpha = 1; }
      MAP.plots.forEach(function (p, j) { if (p.boss !== 'melaria' || ST.plots[j] !== 2) return; (p.parts[2] || []).forEach(function (pc, n) { if (pc.k !== 'hive') return; for (var b2 = 0; b2 < 2; b2++) { var a = now / 600 + n * 2 + b2 * 3, bq = IV.toScreen(pc.x + Math.cos(a) * 18, pc.y + Math.sin(a * 1.3) * 10); c.fillStyle = '#ffd23a'; c.fillRect(Math.round(bq.x) - 2, Math.round(bq.y - 30) - 1, 4, 3); c.fillStyle = OL; c.fillRect(Math.round(bq.x) - 1, Math.round(bq.y - 30) - 1, 1, 3); } }); });
    }
    if (night) {   // halos que respiran sobre las llamas (sin picos: la amplitud es pequeña; con calma, fijos)
      var bfs = IV.toScreen(MAP.spots.bonfire.x, MAP.spots.bonfire.y), fk = calm ? 0 : Math.sin(now / 260) * 0.05;
      halo(c, bfs.x, bfs.y - 30, 70 + 6 * Math.min(lv, 4), 0.32 + fk);
      var ps = IV.toScreen(MAP.spots.portal.x, MAP.spots.portal.y - 30); halo(c, ps.x, ps.y - 50, 60, 0.18);
    }
    c.restore();
    VI.stats.lastDrawMs = performance.now() - t0;
    return true;
  };
  // Actores con arte de siempre que son "edificio" (taller de Carapa, estatua): de noche/ocaso se pintan en un lienzo propio a 10 fps y se entintan como el resto
  var ACT = {};
  function tintedActor(c, a, s, now, T) {
    var B = a.tint, id = a.tintId || 'a', f = Math.floor(now / (low() ? 200 : 100)), e = ACT[id];   // 10 fps (BAJA: 5)
    if (!e || e.s !== BS || e.w !== B[2] || e.h !== B[3]) e = ACT[id] = { s: BS, w: B[2], h: B[3], cv: mk(Math.ceil(B[2] * BS) + 2, Math.ceil(B[3] * BS) + 2), x: B[0], y: B[1], f: -1 };
    if (e.f !== f) {
      var g = e.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.cv.width, e.cv.height);
      g.setTransform(BS, 0, 0, BS, -B[0] * BS + 1, -B[1] * BS + 1); g.imageSmoothingEnabled = false; g.save(); a.draw(g, { x: 0, y: 0 }); g.restore();
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(T, veilAt(a.x, a.y, T[3])); g.fillRect(0, 0, e.cv.width, e.cv.height); g.globalCompositeOperation = 'source-over';
      e.f = f;
    }
    blit(c, { cv: e.cv, x: e.x - 1 / BS, y: e.y - 1 / BS, s: BS }, Math.round(s.x), Math.round(s.y));
  }
  // parcela bloqueada: valla delantera, trasera y cartel con la silueta de su jefe (sin colisiones nuevas: la parcela entera ya bloquea)
  // UX 3.1: solo la parcela anunciada (ST.ann) lleva cartel; las bloqueadas que esperan en cola quedan con su valla y sin cartel
  function lockedParts(p, ann) {
    var key = ann ? '_locked' : '_lockedQ';
    if (p[key]) return p[key];
    var cx = (p.r[0] + p.r[2]) / 2, w = p.r[2] - p.r[0], L = [{ k: 'fenceB', x: p.r[0], y: p.r[1] + 4, w: w }, { k: 'fenceF', x: p.r[0], y: p.r[3], w: w }];
    if (ann) L.push({ k: 'sign', x: cx, y: p.r[3] + 6 });
    return (p[key] = L);
  }
  function drawProp(c, p, now, calm, T) {
    var fr; try { fr = p.anim ? A.animFrame(p.spr, p.anim, (calm && p.anim === 'sway') ? 0 : now * (calm && p.anim === 'fire' ? 0.5 : 1) + (p.x * 7 % 900)) : A.sprite(p.spr, 0); } catch (e) { fr = null; }
    if (!fr) return;
    var s = IVr.toScreen(p.x, p.y), sc = 1;
    if (p.id === 'bonfire') sc = 1 + 0.07 * Math.min(ST.level, 4);   // nivel 2+: el brasero crece (y su aro de piedras está en el suelo)
    var emissive = p.anim === 'fire' || p.spr === 'vil_lantern';
    if (T && !emissive) fr = tinted(fr, veilAt(p.x, p.y, T[3]));
    if (sc !== 1) c.drawImage(fr, Math.round(s.x - fr.width * sc / 2), Math.round(s.y - fr.height * sc), Math.round(fr.width * sc), Math.round(fr.height * sc));
    else c.drawImage(fr, Math.round(s.x - fr.width / 2), Math.round(s.y - fr.height));
    if (T && p.spr === 'vil_lantern' && !low()) halo(c, s.x, s.y - 62, 24, 0.5);   // BAJA: la luz del farol ya está horneada en el suelo
  }
  // llama de Assets reutilizada (hoguera azul de la Leñera): fotogramas de 'vil_bonfire' entintados de azul una vez
  var BLUE = new Map();
  function fireAt(c, x, y, now, calm, sc, kind) {
    var fr; try { fr = A.animFrame('vil_bonfire', 'fire', low() ? Math.floor(now / 300) * 200 : now * (calm ? 0.5 : 1)); } catch (e) { return; }
    var b = BLUE.get(fr); if (!b) { b = mk(fr.width, fr.height); var g = b.getContext('2d'); g.drawImage(fr, 0, 0); g.globalCompositeOperation = 'hue'; g.fillStyle = '#4aa8ff'; g.fillRect(0, 0, b.width, b.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(fr, 0, 0); BLUE.set(fr, b); }
    var s = IVr.toScreen(x, y); c.drawImage(b, Math.round(s.x - b.width * sc / 2), Math.round(s.y - b.height * sc), Math.round(b.width * sc), Math.round(b.height * sc));
  }
  function hammer(c, pc, now, calm) {   // obra: martillo que golpea el andamio (2 tiempos; con calma, más lento y sin chispas)
    var s = IVr.toScreen(pc.x, pc.y), ph = calm ? 0 : Math.floor(now / 260) % 2, x = Math.round(s.x + 20), y = Math.round(s.y - 72);
    c.save(); c.translate(x, y); c.rotate(ph ? -0.6 : 0.2); c.fillStyle = '#7a4a28'; c.fillRect(-2, -2, 4, 18); c.fillStyle = '#6a6a78'; c.fillRect(-7, -6, 14, 7); c.strokeStyle = OL; c.lineWidth = 1.5; c.strokeRect(-7, -6, 14, 7); c.restore();
    if (!ph && !calm && !low()) { c.fillStyle = '#ffd23a'; c.fillRect(x - 8, y + 6, 2, 2); c.fillRect(x - 4, y + 2, 2, 2); }
  }
  function orbitCards(c, b, now, calm) {   // Archivo E2: 4 cartas que orbitan la cúpula (tope de coste: 4 rectángulos)
    var s = IVr.toScreen((b.r[0] + b.r[2]) / 2, b.r[3]), cy = s.y - 150;
    for (var i = 0; i < 4; i++) { var a = (calm ? 0 : now / 1800) + i * TAU / 4, x = s.x + Math.cos(a) * 58, y = cy + Math.sin(a) * 14; if (Math.sin(a) < -0.2) continue; c.fillStyle = OL; c.fillRect(Math.round(x) - 6, Math.round(y) - 8, 12, 16); c.fillStyle = ['#ff8a2a', '#3ad0c0', '#b07ae8', '#ffd23a'][i]; c.fillRect(Math.round(x) - 4, Math.round(y) - 6, 8, 12); c.fillStyle = '#fff6df'; c.fillRect(Math.round(x) - 2, Math.round(y) - 4, 4, 3); }
  }
  // remolino del Portal: 6 fotogramas horneados (pequeños); con calma, uno quieto
  function portalSwirl(c, b, now, calm) {
    var f = calm ? 0 : low() ? (Math.floor(now / 250) % 3) * 2 : Math.floor(now / 125) % 6, W = b.r[2] - b.r[0], cx = W / 2, ri = 38, cy = -138 + 62;
    var e = sprite('sw_' + f, ST.time + '|' + f, cx - ri, cy - ri, ri * 2, -cy + ri, function (g, cv) {
      g.save(); g.beginPath(); g.moveTo(cx - ri + 2, 0); g.lineTo(cx - ri + 2, cy); g.arc(cx, cy, ri - 2, PI, 0); g.lineTo(cx + ri - 2, 0); g.closePath(); g.clip();
      var gr = g.createRadialGradient(cx, cy + 14, 2, cx, cy + 14, 60); gr.addColorStop(0, '#e8fff8'); gr.addColorStop(0.25, '#5ae0d0'); gr.addColorStop(0.65, '#2a74b8'); gr.addColorStop(1, '#2a1a6a'); g.fillStyle = gr; g.fillRect(cx - ri, cy - ri, ri * 2, -cy + ri);
      g.translate(cx, cy + 14); g.rotate(f * TAU / 24);
      for (var i = 0; i < 4; i++) { g.rotate(TAU / 4); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2.4; g.beginPath(); for (var k = 0; k <= 20; k++) { var rr = 3 + k * 2.6, aa = k * 0.17; if (k) g.lineTo(rr * Math.cos(aa), rr * Math.sin(aa)); else g.moveTo(rr * Math.cos(aa), rr * Math.sin(aa)); } g.stroke(); }
      g.restore();
      if (ST.b.portal === 2) { g.fillStyle = 'rgba(255,246,223,0.35)'; g.fillRect(cx - ri, cy - ri, ri * 2, 10); }
    });
    var s = IVr.toScreen(b.r[0], b.r[3]); blit(c, e, s.x, s.y);
    if (ST.b.portal === 2) { var fx = IVr.toScreen((b.r[0] + b.r[2]) / 2, b.r[3]); whiteFlame(c, fx.x, fx.y - 138 - 6, now, calm); }
  }
  function whiteFlame(c, x, y, now, calm) { var k = calm ? 0 : Math.sin(now / 160) * 2; c.fillStyle = OL; c.beginPath(); c.moveTo(x - 9, y); c.quadraticCurveTo(x - 6, y - 16 - k, x, y - 24 - k); c.quadraticCurveTo(x + 6, y - 14, x + 9, y); c.closePath(); c.fill(); c.fillStyle = '#fff6df'; c.beginPath(); c.moveTo(x - 6, y - 2); c.quadraticCurveTo(x - 4, y - 14 - k, x, y - 20 - k); c.quadraticCurveTo(x + 4, y - 12, x + 6, y - 2); c.closePath(); c.fill(); c.fillStyle = C.gold; c.fillRect(x - 2, y - 8, 4, 5); }
  function banners(c, b, now, calm) { var f = calm || low() ? 0 : Math.floor(now / 333) % 3, e = bannerSprite(f), l = IVr.toScreen(b.r[0] - 14, b.r[3] + 4), r = IVr.toScreen(b.r[2] + 14, b.r[3] + 4); blit(c, e, l.x, l.y); blit(c, e, r.x, r.y); }

  // ================================================================ API para el núcleo y las pruebas
  // El núcleo avisa cuando una parcela pasa de "en obras" a "terminada": rehornea solo su trozo de suelo y anima "se levanta" (2,5 s)
  VI.plotDone = function (p, now) { fresh[p.id] = now || Date.now(); if (GROUND && IVr) { ST = IVr.artState(); ST.time = GKEY.split('|')[0]; buildLights(); repaintPlot(p); } };
  // Velo de noche del mapa entero, aparte del suelo (lo usa la cinemática del amanecer, assets_cine3.js dawnIso, para pasar de noche a día sobre la aldea
  // dibujada de día). o = { st (como en drawWorld), s: escala (px del velo por lóg de pantalla del mapa; 0,25 en ALTA), a: alfa del velo, warm: alfa del calor }.
  // Devuelve { veil, s }: UN lienzo de P.W*s x P.H*s en coordenadas de PANTALLA DEL MAPA (sin cámara) con el velo, los huecos de las luces (las mismas que el
  // horneado de noche) y el calor de cada luz pintado encima (normal, no aditivo: así se compone con una sola copia). Se hornea una vez por clave; VI.free()
  // lo suelta. 552 x 189 px = 0,4 MB a 0,25.
  var NV = null;
  VI.nightVeil = function (IV, o) {
    o = o || {}; IVr = IV; MAP = G.AldeaMap; K = IV.P.d;
    var s = o.s || 0.25, a = o.a == null ? TINT.noche[3] : o.a, wk = o.warm == null ? 0.3 : o.warm;
    ST = artOf(IV, o); ST.time = 'noche'; buildLights();
    var key = [s, a, wk, ST.level, ST.plots.join(''), ST.statue ? 1 : 0, ST.b.workshop].join('|');
    if (NV && NV.key === key) return NV;
    var P = IV.P, w = Math.ceil(P.W * s), h = Math.ceil(P.H * s), v = mk(w, h), t = v.getContext('2d');
    t.fillStyle = rgba(TINT.noche, a); t.fillRect(0, 0, w, h); veilHoles(t, s, P.ox * s, P.oy * s);
    warmLights(t, wk, 'source-over');
    NV = { key: key, veil: v, s: s };
    return NV;
  };
  // Lienzo del suelo (para pruebas y medidas). Si aún no se ha dibujado nada, null.
  VI.ground = function () { return GROUND; };
  // Memoria de lienzos del arte nuevo (bytes = w * h * 4)
  VI.mem = function () {
    var n = 0, b = 0, by = {}, add = function (cv, cat) { if (cv) { n++; var k = cv.width * cv.height * 4; b += k; by[cat] = (by[cat] || 0) + k; } };
    add(GROUND, 'suelo'); Object.keys(SPR).forEach(function (k) { add(SPR[k].cv, k.split('_')[0]); }); Object.keys(ACT).forEach(function (k) { add(ACT[k].cv, 'actor'); }); TC.forEach(function (m) { Object.keys(m).forEach(function (k) { add(m[k], 'tinte'); }); }); BLUE.forEach(function (cv) { add(cv, 'azul'); }); add(GLOW, 'halo'); if (NV) add(NV.veil, 'velo');
    Object.keys(by).forEach(function (k) { by[k] = +(by[k] / 1048576).toFixed(2); });
    return { canvases: n, bytes: b, mb: +(b / 1048576).toFixed(2), ground: GROUND ? GROUND.width * GROUND.height * 4 : 0, gs: GS, gk: GK, bs: BS, by: by };
  };
  // Libera todo (al salir de la aldea): se vuelve a hornear al volver
  VI.free = function () { GROUND = null; GKEY = ''; SPR = {}; ACT = {}; TC = new Map(); BLUE = new Map(); GLOW = null; MKEY = ''; NV = null; };
  // Huella visual de un sprite de edificio (pruebas: los 3 estados deben dar dibujos distintos)
  VI.buildingSig = function (id) { var e = SPR['b_' + id]; if (!e) return null; var d = e.cv.getContext('2d').getImageData(0, 0, e.cv.width, e.cv.height).data, h = 2166136261; for (var i = 0; i < d.length; i += 4) { h ^= d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3] * 11; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  VI.BUILD_IDS = Object.keys(BUILD);
  VI.PIECES = Object.keys(PIECE);
})();
