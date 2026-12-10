/* aldea_iso.js - PLAN-ALDEA Fase 1: núcleo de la aldea nueva (Rescoldo explorable en vista inclinada). Desde la Fase 4 es la aldea por defecto;
   con la postal clásica elegida en Ajustes (o ?dev=1&aldea=clasica) este archivo no hace nada (IV.on = false) y aldea.js pinta la postal de siempre.
   Contenido: una única matriz mundo <-> pantalla (vista inclinada K = 0,62 de view.js, o rombo 2:1 con la misma matemática), cámara con zona muerta y límites,
   colisiones (rectángulos precisos para mover a Marlo y rejilla de 32 para la ruta A*), suelo horneado UNA vez en un lienzo (no se redibuja por fotograma),
   orden de dibujo por profundidad, arte provisional procedural (cajas en 3/4 de los edificios y sprites existentes de personajes y props), parcelas por jefe
   (bloqueada / en obras / terminada) guardadas en Save.data.village (v13, sin subir versión). La aldea NUNCA llama a G.rng: el ruido es un hash fijo.
   Coordenadas: MUNDO = (x, y) del plano del suelo (aldea_map.js). PANTALLA = lienzo lógico (G.W x 540) ya restada la cámara. aldea.js pasa a columna restando G.colOX. */
(function () {
  'use strict';
  var G = window.G, MAP = G.AldeaMap, IV = G.AldeaIso = {};
  // PLAN-ALDEA Fase 4 (activación): la aldea nueva es la de POR DEFECTO para todas las cuentas. La postal clásica queda como opción en Ajustes
  // ("Aldea: CLÁSICA", guardado en village.opt.classic = 1; campo ya existente de v13, 0/1, sin subir versión ni migrar) y por URL de pruebas
  // (?dev=1&aldea=iso | ?dev=1&aldea=clasica: fuerza una u otra; dev.js cierra 'aldea' sin dev). IV.on lo fija aldea.js (A.open / Ajustes) con IV.wanted().
  var MQ = /[?&]aldea=(\w+)/.exec((window.Dev && Dev.search) || '');
  IV.force = MQ ? (/^(iso|nueva)$/.test(MQ[1]) ? 'iso' : /^(clasica|postal|classic)$/.test(MQ[1]) ? 'clasica' : null) : null;
  IV.wanted = function () {   // true = aldea nueva. Prioridad: URL de pruebas > Ajustes > por defecto (nueva). Solo lee: no crea Save.data.village
    if (IV.force) return IV.force === 'iso';
    var S = G.Save && G.Save.data, v = S && S.village, o = v && typeof v === 'object' && v.opt;
    return !(o && typeof o === 'object' && o.classic === 1);
  };
  IV.on = IV.wanted();
  // VELOCIDAD DE MARLO (mundo/s): el único sitio donde se fija (aldea.js la copia). 280 = cruzar el interior caminable (1632) en 5,8 s (<= 6 s, PLAN-ALDEA 2).
  // Pendiente de decisión del dueño tras probar (la especificación de UX pedía 190): para cambiarla basta con tocar este número.
  IV.SPEED = 280;
  IV.RANGE = 64;      // alcance de interacción (mundo); el clásico usa 56 px de pantalla
  IV.FEET = 7;        // medio ancho de los pies de Marlo (como aldea.js)
  IV.padB = 0;        // Fase 3: margen extra de la cámara bajo el borde sur (lógicos); lo fija aldea.js según la fila de botones
  var T = MAP.TILE, GW = MAP.GW, GH = MAP.GH, WW = GW * T, WH = GH * T, FEET = IV.FEET;
  var P = null, cam = { x: 0, y: 0 }, CX = 0, CY = 0;   // CX/CY: cámara redondeada a píxel (la usan el dibujo y toScreen)
  IV.cam = cam;
  IV.stats = { bakes: 0, bakeMs: 0, astarMs: 0, astarExp: 0 };

  // ================================================================ Matriz mundo <-> pantalla (una sola, afín 2x2 + desplazamiento)
  // sx = a*x + b*y + ox ; sy = c*x + d*y + oy - z. Inversa por determinante. La profundidad de dibujo es la y proyectada de los pies (c*x + d*y).
  IV.MATS = { inclinada: function () { return { a: 1, b: 0, c: 0, d: G.B.isoK || 0.62 }; }, rombo: function () { return { a: 1, b: -1, c: 0.5, d: 0.5 }; } };
  IV.setProj = function (name) {
    var m = (IV.MATS[name] || IV.MATS.inclinada)(), xs = [], ys = [];
    [[0, 0], [WW, 0], [0, WH], [WW, WH]].forEach(function (p) { xs.push(m.a * p[0] + m.b * p[1]); ys.push(m.c * p[0] + m.d * p[1]); });
    var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys);
    m.ox = -x0; m.oy = -y0; m.W = Math.max.apply(null, xs) - x0; m.H = Math.max.apply(null, ys) - y0; m.det = m.a * m.d - m.b * m.c; m.name = IV.MATS[name] ? name : 'inclinada';
    P = IV.P = m; ground = null; return m;
  };
  IV.proj = function (x, y) { return { x: P.a * x + P.b * y + P.ox, y: P.c * x + P.d * y + P.oy }; };
  IV.unproj = function (X, Y) { X -= P.ox; Y -= P.oy; return { x: (P.d * X - P.b * Y) / P.det, y: (-P.c * X + P.a * Y) / P.det }; };
  IV.toScreen = function (x, y, z) { return { x: P.a * x + P.b * y + P.ox - CX, y: P.c * x + P.d * y + P.oy - CY - (z || 0) }; };
  IV.toWorld = function (sx, sy) { return IV.unproj(sx + CX, sy + CY); };
  IV.camPx = function () { return { x: CX, y: CY }; };   // cámara redondeada (px de pantalla del mapa): el arte alinea el suelo con ella
  IV.depth = function (x, y) { return P.c * x + P.d * y; };
  // Vector de pantalla (joystick / teclado) -> dirección de mundo de longitud 1: "arriba" en el joystick es arriba en la pantalla con cualquier matriz
  IV.dirToWorld = function (jx, jy) { var u = (P.d * jx - P.b * jy) / P.det, v = (-P.c * jx + P.a * jy) / P.det, l = Math.hypot(u, v); return l > 1e-6 ? { x: u / l, y: v / l } : { x: 0, y: 0 }; };
  IV.setProj('inclinada');

  // ================================================================ Guardado: Save.data.village (v13; save.js lo crea, valida y rellena)
  function day() { return Math.floor(Date.now() / 864e5); }
  function village() {
    var S = G.Save.data, v = S.village;
    if (!v || typeof v !== 'object' || Array.isArray(v)) v = S.village = { v: 1, seen: 0, plots: {}, deco: {}, opt: {}, guide: {} };
    if (!v.plots || typeof v.plots !== 'object' || Array.isArray(v.plots)) v.plots = {};
    return v;
  }
  IV.village = village;
  function bossWon(b) { var S = G.Save.data, k = S.bossKills || {}; return (k[b] || 0) > 0 || (b === 'cenizar' && !!S.endingSeen); }
  // 0 = bloqueada (jefe sin vencer), 1 = en obras (vencido, aún sin visitar), 2 = terminada
  IV.plotState = function (p) { if (typeof p === 'string') p = MAP.plots.filter(function (q) { return q.id === p || q.boss === p; })[0]; if (!p || !bossWon(p.boss)) return 0; var r = village().plots[p.boss]; return r && r.s === 2 ? 2 : 1; };
  // UX 3.1 (regla de saturación): como máximo UNA parcela bloqueada está "anunciada" (con su cartel y tocable); las demás esperan en cola, en el orden de los jefes
  // (la siguiente se anuncia al abrirse la anterior). Durante el flujo de cuenta nueva (Fte.engaged) no se anuncia ninguna. Se deriva de datos ya guardados: no hay campo nuevo.
  IV.announced = function () {
    if (G.Fte && G.Fte.engaged && G.Fte.engaged()) return null;
    var B = G.Save.BOSSES, q = MAP.plots.filter(function (p) { return IV.plotState(p) === 0; }).sort(function (a, b) { return B.indexOf(a.boss) - B.indexOf(b.boss); });
    return q[0] || null;
  };
  function plotSig() { return MAP.plots.map(IV.plotState).join(''); }
  // Fase 2: estados del arte, SOLO de datos ya guardados (sin economía nueva). Cada edificio 0..2 (E0, E1, E2):
  //  Fragua = Rango de forja (nodos R2 / R3 del tronco), Tablón = encargos entregados (5 / 15), Portal = biomas abiertos (2+) / Cenizar vencido,
  //  Archivo = mazos guardados (1 / 3) o fusiones vistas (5 / 12), Mercado = salidas (15 / 40), Cocina = platos cocinados (10 / 30),
  //  Taller = Carapa en la aldea / 4 piezas fabricadas. level = nivel de aldea (jefes vencidos, aldea.js), plots = estado de las 6 parcelas.
  IV.artState = function () {
    var S = G.Save.data, n = function (o) { return o && typeof o === 'object' ? Object.keys(o).length : 0 }, sum = function (o) { var t = 0; for (var k in (o || {})) t += +o[k] || 0; return t; };
    var nodes = S.nodes || {}, quests = sum(S.quest && S.quest.done), combos = n(S.combosSeen), lo = (S.loadouts || []).filter(Boolean).length, bio = S.portalSeen || {};
    var arm = S.armor || {}, crafts = (arm.stats && arm.stats.crafts) || 0, smith = !!(G.Armor && G.Armor.smithOn && G.Armor.smithOn()), k = S.bossKills || {}, cen = (k.cenizar || 0) > 0 || !!S.endingSeen;
    var sets = []; try { Object.keys(arm.owned || {}).forEach(function (id) { var p = G.ArmorData.piece(id); if (p && p.set !== 'mini' && sets.indexOf(p.set) < 0) sets.push(p.set); }); } catch (e) { /* sin datos de armadura */ }
    var biomes = {}; Object.keys(bio).forEach(function (b) { if (bio[b]) biomes[b] = 1; });
    var an = IV.announced();   // UX 3.1: solo esa parcela bloqueada lleva su cartel (el arte sin 'ann' las anuncia todas, como antes)
    return { level: G.Aldea && G.Aldea.level ? G.Aldea.level() : 0, statue: cen, plots: MAP.plots.map(IV.plotState), ann: an ? an.id : '', seen: S.bossSeen || {}, biomes: biomes, sets: sets,
      b: { forge: nodes.R3 ? 2 : nodes.R2 ? 1 : 0, board: quests >= 15 ? 2 : quests >= 5 ? 1 : 0, portal: cen ? 2 : n(biomes) >= 2 ? 1 : 0,
        archive: (lo >= 3 || combos >= 12) ? 2 : (lo >= 1 || combos >= 5) ? 1 : 0, cart: (S.runs || 0) >= 40 ? 2 : (S.runs || 0) >= 15 ? 1 : 0,
        tent: (S.cooked || 0) >= 30 ? 2 : (S.cooked || 0) >= 10 ? 1 : 0, workshop: !smith ? 0 : crafts >= 4 ? 2 : 1 } };
  };

  // ================================================================ Colisiones: rectángulos precisos + rejilla para la ruta
  var RECTS = [], GRID = new Uint8Array(GW * GH), statueOn = false, npcBoxes = [];
  IV.grid = GRID;
  function build() {
    var R = [], i;
    MAP.buildings.forEach(function (b) { R.push({ id: b.id, x: b.r[0], y: b.r[1], w: b.r[2] - b.r[0], h: b.r[3] - b.r[1] }); });
    MAP.props.forEach(function (p) { if (p.col) R.push({ id: p.id, x: p.x + p.col[0], y: p.y + p.col[1], w: p.col[2], h: p.col[3] }); });
    if (statueOn) { var st = MAP.spots.statue, sc = MAP.statue.col; R.push({ id: 'statue', x: st.x + sc[0], y: st.y + sc[1], w: sc[2], h: sc[3] }); }
    MAP.plots.forEach(function (p) {
      var st = IV.plotState(p);
      if (st === 0) R.push({ id: 'plot_' + p.id, x: p.r[0], y: p.r[1], w: p.r[2] - p.r[0], h: p.r[3] - p.r[1] });   // solar vallado
      else ((p.parts && p.parts[st]) || []).forEach(function (q, n) { if (q.col) R.push({ id: 'plot_' + p.id + '_' + n, x: q.x + q.col[0], y: q.y + q.col[1], w: q.col[2], h: q.col[3] }); });   // Fase 2: piezas de la obra / de la parcela terminada
    });
    RECTS = R; IV.rects = R; if (LAYOUT) LAYOUT.colliders = R;
    // rejilla (A*): celda bloqueada si sale del interior o si un obstáculo (inflado con los pies) toca la celda. Conservadora: el centro de una celda libre es seguro.
    var w = MAP.walk, all = R.concat(npcBoxes);
    for (var gy = 0; gy < GH; gy++) for (var gx = 0; gx < GW; gx++) {
      var x0 = gx * T, y0 = gy * T, cx = x0 + T / 2, cy = y0 + T / 2, b = cx < w.x + FEET || cx > w.x + w.w - FEET || cy < w.y + 2 || cy > w.y + w.h - 2;
      for (i = 0; !b && i < all.length; i++) { var r = all[i]; if (r.x - FEET < x0 + T && r.x + r.w + FEET > x0 && r.y - 3 < y0 + T && r.y + r.h + 3 > y0) b = true; }
      GRID[gy * GW + gx] = b ? 1 : 0;
    }
  }
  // Pies de Marlo (caja de +-FEET x +-3 alrededor de (x, y)) contra el interior y los obstáculos estáticos. aldea.js añade los NPC.
  IV.blocked = function (x, y) {
    var w = MAP.walk;
    if (x < w.x + FEET || x > w.x + w.w - FEET || y < w.y || y > w.y + w.h) return true;
    for (var i = 0; i < RECTS.length; i++) { var r = RECTS[i]; if (x > r.x - FEET && x < r.x + r.w + FEET && y > r.y - 3 && y < r.y + r.h + 3) return true; }
    return false;
  };

  // ================================================================ Ruta A* (8 vecinos, sin cortar esquinas, tope de 2000 nodos) + suavizado por línea de visión
  var gS = new Float32Array(GW * GH), came = new Int32Array(GW * GH), shut = new Uint8Array(GW * GH);
  function cellOf(x, y) { var gx = G.clamp(Math.floor(x / T), 0, GW - 1), gy = G.clamp(Math.floor(y / T), 0, GH - 1); return gy * GW + gx; }
  function ctr(i) { return { x: (i % GW) * T + T / 2, y: Math.floor(i / GW) * T + T / 2 }; }
  function octile(a, b) { var dx = Math.abs(a % GW - b % GW), dy = Math.abs(Math.floor(a / GW) - Math.floor(b / GW)); return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy); }
  function nearestFree(i) {
    if (!GRID[i]) return i;
    var gx = i % GW, gy = Math.floor(i / GW), best = -1, bd = 1e9;
    for (var r = 1; r <= 8 && best < 0; r++) for (var y = gy - r; y <= gy + r; y++) for (var x = gx - r; x <= gx + r; x++) {
      if (x < 0 || y < 0 || x >= GW || y >= GH || (Math.abs(x - gx) !== r && Math.abs(y - gy) !== r)) continue;
      var j = y * GW + x; if (!GRID[j]) { var d = Math.hypot(x - gx, y - gy); if (d < bd) { bd = d; best = j; } }
    }
    return best < 0 ? i : best;
  }
  function astar(s, goal) {
    var heap = [], exp = 0, best = s, bestH = octile(s, goal);
    gS.fill(1e9); came.fill(-1); shut.fill(0);
    function push(i, f) { heap.push([f, i]); var k = heap.length - 1; while (k > 0) { var p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; var t = heap[p]; heap[p] = heap[k]; heap[k] = t; k = p; } }
    function pop() { var top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; var k = 0; for (;;) { var l = 2 * k + 1, r = l + 1, m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; var t = heap[m]; heap[m] = heap[k]; heap[k] = t; k = m; } } return top[1]; }
    gS[s] = 0; push(s, bestH);
    while (heap.length && exp < 2000) {
      var cur = pop(); if (shut[cur]) continue; shut[cur] = 1; exp++;
      var hh = octile(cur, goal); if (hh < bestH) { bestH = hh; best = cur; }
      if (cur === goal) { best = cur; break; }
      var cx = cur % GW, cy = Math.floor(cur / GW);
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; var nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        var ni = ny * GW + nx; if (GRID[ni] || shut[ni]) continue;
        if (dx && dy && (GRID[cy * GW + nx] || GRID[ny * GW + cx])) continue;   // sin cortar esquinas
        var ng = gS[cur] + (dx && dy ? 1.4142 : 1); if (ng < gS[ni]) { gS[ni] = ng; came[ni] = cur; push(ni, ng + octile(ni, goal)); }
      }
    }
    IV.stats.astarExp = exp;
    var out = []; for (var c = best; c >= 0; c = came[c]) { out.push(c); if (c === s) break; }
    return { cells: out.reverse(), reached: best === goal };
  }
  function los(a, b, blk) { var d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 6)); for (var i = 1; i <= n; i++) { var t = i / n; if (blk(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false; } return true; }
  // Ruta de (fx, fy) a (tx, ty): lista de puntos (sin el de salida). Si el destino no se alcanza, termina en el punto alcanzable más cercano.
  IV.path = function (fx, fy, tx, ty, blk) {
    var t0 = performance.now(); blk = blk || IV.blocked;
    var goal = nearestFree(cellOf(tx, ty)), r = astar(cellOf(fx, fy), goal), pts = r.cells.slice(1).map(ctr);
    var end = { x: tx, y: ty };
    if (r.reached && !blk(tx, ty) && (!pts.length || los(pts[pts.length - 1], end, blk))) pts.push(end);
    else if (!pts.length && !blk(tx, ty) && los({ x: fx, y: fy }, end, blk)) pts.push(end);
    var out = [], from = { x: fx, y: fy }, i = 0;   // suavizado: desde cada punto, el más lejano que se ve en línea recta
    while (i < pts.length) { var j = pts.length - 1; while (j > i && !los(from, pts[j], blk)) j--; out.push(pts[j]); from = pts[j]; i = j + 1; }
    IV.stats.astarMs = performance.now() - t0;
    return { pts: out, reached: r.reached && out.length > 0 && Math.hypot(out[out.length - 1].x - tx, out[out.length - 1].y - ty) < 1 };
  };

  // ================================================================ Cámara (pantalla proyectada): zona muerta 40 % x 30 %, suavizado 0,15 por fotograma, límites del mapa
  function viewW() { return G.colW || G.W; }
  IV.clampCam = function () {
    var vw = viewW(), vh = G.H;
    cam.x = P.W <= vw ? (P.W - vw) / 2 : G.clamp(cam.x, 0, P.W - vw);
    cam.y = P.H <= vh ? (P.H - vh) / 2 : G.clamp(cam.y, 0, P.H - vh + IV.padB);   // Fase 3: padB = margen bajo el borde sur para que la fila de botones no tape a Marlo
    CX = Math.round(cam.x); CY = Math.round(cam.y);
  };
  function want(mx, my, cx, cy) {   // cámara mínima que deja los pies de Marlo dentro de la zona muerta
    var vw = viewW(), vh = G.H, p = IV.proj(mx, my), sx = p.x - cx, sy = p.y - cy, x0 = vw * 0.3, x1 = vw * 0.7, y0 = vh * 0.35, y1 = vh * 0.65;
    if (sx < x0) cx -= x0 - sx; else if (sx > x1) cx += sx - x1;
    if (sy < y0) cy -= y0 - sy; else if (sy > y1) cy += sy - y1;
    return { x: cx, y: cy };
  }
  // Encuadre al entrar / teletransporte / giro: la plaza centrada y, sin barrido, lo justo para que Marlo quede en la zona muerta
  IV.snap = function (mx, my) {
    var pc = IV.proj(MAP.plaza.x, MAP.plaza.y);
    cam.x = pc.x - viewW() / 2; cam.y = pc.y - G.H / 2; IV.clampCam();
    var w = want(mx, my, cam.x, cam.y); cam.x = w.x; cam.y = w.y; IV.clampCam();
  };
  IV.follow = function (dt, mx, my, calm) {
    var w = want(mx, my, cam.x, cam.y), k = calm ? 1 : 1 - Math.pow(0.85, dt / (1000 / 60));
    cam.x += (w.x - cam.x) * k; cam.y += (w.y - cam.y) * k;
    if (Math.abs(w.x - cam.x) < 0.05) cam.x = w.x; if (Math.abs(w.y - cam.y) < 0.05) cam.y = w.y;
    IV.clampCam();
  };

  // ================================================================ Apertura y parcelas
  // o: { statue: bool, npcs: [{x, y}] (NPC visibles: bloquean como en aldea.js), mx, my (Marlo) }. Devuelve true si cambió el guardado.
  IV.open = function (o) {
    o = o || {};
    var v = village(), first = !v.seen, changed = false;
    MAP.plots.forEach(function (p) { if (bossWon(p.boss) && !v.plots[p.boss]) { v.plots[p.boss] = { s: first ? 2 : 1, t: day() }; changed = true; } });   // cuentas con progreso: sus parcelas salen terminadas (UX 3.3)
    if (!v.seen) { v.seen = 1; changed = true; }
    IV.sync(o);
    IV.snap(o.mx, o.my);
    return changed;
  };
  IV.sync = function (o) {
    statueOn = !!o.statue; npcBoxes = (o.npcs || []).map(function (n) { return { x: n.x - 15, y: n.y - 9, w: 30, h: 18 }; });
    build();
    if (plotSig() + (statueOn ? 'S' : '') !== bakedSig) ground = null;
  };
  // Al acercarse a una parcela en obras, queda terminada (Fase 1: sin la animación "se levanta", que es arte de la Fase 2). Devuelve la parcela o null.
  IV.visit = function (mx, my) {
    for (var i = 0; i < MAP.plots.length; i++) {
      var p = MAP.plots[i]; if (IV.plotState(p) !== 1) continue;
      if (mx > p.r[0] - 96 && mx < p.r[2] + 96 && my > p.r[1] - 96 && my < p.r[3] + 96) { var r = village().plots[p.boss] || (village().plots[p.boss] = { t: day() }); r.s = 2; ground = null; if (Art()) Art().plotDone(p, Date.now()); return p; }
    }
    return null;
  };
  // Para aldea.js: contrato A.layout {walk, spots, npcs, colliders} + grid
  var LAYOUT = null;
  IV.layout = function () { LAYOUT = { walk: MAP.walk, spots: MAP.spots, npcs: MAP.npcs, colliders: RECTS, grid: { tile: T, w: GW, h: GH, cells: GRID }, iso: true }; return LAYOUT; };   // colliders = rectángulos vivos (se actualizan en build)
  function Art() { return window.Assets && Assets.villageIso && Assets.villageIso.drawWorld ? Assets.villageIso : null; }   // Fase 2: arte definitivo (assets_village_iso.js)
  IV.art = Art;

  // ================================================================ Arte provisional: suelo horneado UNA vez (lienzo de P.W x P.H lógicos, 1x)
  var ground = null, bakedSig = '';
  function hash(i, k) { var h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k + 0x27d4eb2f, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; }   // ruido fijo (nunca G.rng)
  IV.hash = hash;
  function bake() {
    var t0 = performance.now(), cv = document.createElement('canvas'); cv.width = Math.ceil(P.W); cv.height = Math.ceil(P.H);
    var g = cv.getContext('2d'), w = MAP.walk, i, x, y, r;
    g.setTransform(P.a, P.c, P.b, P.d, P.ox, P.oy);   // se pinta en coordenadas de MUNDO: la matriz lo proyecta
    g.fillStyle = '#1d3519'; g.fillRect(0, 0, WW, WH);
    g.fillStyle = '#3f6a2c'; g.fillRect(w.x - 40, w.y - 40, w.w + 80, w.h + 80);
    g.fillStyle = '#5a8a38'; g.fillRect(w.x, w.y, w.w, w.h);
    for (i = 0; i < 1600; i++) { g.fillStyle = i % 3 ? '#6a9a42' : '#4c7a30'; g.fillRect(w.x + hash(i, 1) * w.w, w.y + hash(i, 2) * w.h, 5, 4); }
    // caminos de tierra: de la plaza a cada edificio y a cada parcela
    var pl = MAP.plaza; g.lineCap = 'round'; g.lineJoin = 'round';
    var dests = MAP.buildings.map(function (b) { return { x: (b.r[0] + b.r[2]) / 2, y: b.r[3] + 24 }; }).concat(MAP.plots.map(function (p) { return { x: (p.r[0] + p.r[2]) / 2, y: (p.r[1] + p.r[3]) / 2 }; }));
    [['#8a6640', 52], ['#b8905e', 40]].forEach(function (st) { g.strokeStyle = st[0]; g.lineWidth = st[1]; dests.forEach(function (d) { g.beginPath(); g.moveTo(pl.x, pl.y + 60); g.lineTo(d.x, pl.y + 60 + (d.y - pl.y - 60) * 0.5); g.lineTo(d.x, d.y); g.stroke(); }); });
    // plaza
    g.fillStyle = '#8a6640'; g.beginPath(); g.ellipse(pl.x - 20, pl.y + 90, 480, 200, 0, 0, 6.283); g.fill();
    g.fillStyle = '#c9a470'; g.beginPath(); g.ellipse(pl.x - 20, pl.y + 90, 468, 190, 0, 0, 6.283); g.fill();
    for (i = 0; i < 260; i++) { var a = hash(i, 7) * 6.283, rr = Math.sqrt(hash(i, 8)); g.fillStyle = i % 2 ? '#b8905e' : '#d8b480'; g.fillRect(pl.x - 20 + Math.cos(a) * rr * 440, pl.y + 90 + Math.sin(a) * rr * 170, 10, 7); }
    // sombras de contacto de los edificios (abajo-derecha, #1b1124 al 25 %)
    g.fillStyle = 'rgba(27,17,36,0.25)'; MAP.buildings.forEach(function (b) { if (b.kind !== 'workshop') g.fillRect(b.r[0] + 6, b.r[1] + 6, b.r[2] - b.r[0], b.r[3] - b.r[1]); });
    // parcelas
    MAP.plots.forEach(function (p) {
      var st = IV.plotState(p), x0 = p.r[0], y0 = p.r[1], pw = p.r[2] - x0, ph = p.r[3] - y0, k;
      if (st === 0) {   // bloqueada: ceniza y valla
        g.fillStyle = '#5e5a5c'; g.fillRect(x0, y0, pw, ph);
        for (k = 0; k < 60; k++) { g.fillStyle = k % 2 ? '#6e6a6c' : '#4a4648'; g.fillRect(x0 + hash(k, p.id.length * 31) * pw, y0 + hash(k, p.id.length * 17 + 3) * ph, 7, 5); }
        g.strokeStyle = '#4a3020'; g.lineWidth = 6; g.strokeRect(x0 + 3, y0 + 3, pw - 6, ph - 6);
        g.fillStyle = '#6a4a30'; for (k = 0; k <= pw; k += 32) { g.fillRect(x0 + k - 4, y0 - 4, 8, 8); g.fillRect(x0 + k - 4, y0 + ph - 4, 8, 8); } for (k = 32; k < ph; k += 32) { g.fillRect(x0 - 4, y0 + k - 4, 8, 8); g.fillRect(x0 + pw - 4, y0 + k - 4, 8, 8); }
      } else if (st === 1) {   // en obras: tierra removida y tablas
        g.fillStyle = '#9a7448'; g.fillRect(x0, y0, pw, ph);
        g.fillStyle = '#c8a060'; for (k = 0; k < 6; k++) g.fillRect(x0 + 20 + hash(k, 91) * (pw - 80), y0 + 20 + hash(k, 92) * (ph - 40), 60, 8);
      } else {   // terminada: hierba cuidada con borde del color de su jefe y flores
        g.fillStyle = '#6a9a44'; g.fillRect(x0, y0, pw, ph);
        g.strokeStyle = p.acc; g.lineWidth = 6; g.strokeRect(x0 + 4, y0 + 4, pw - 8, ph - 8);
        for (k = 0; k < 28; k++) { g.fillStyle = k % 3 ? p.acc : '#fff6df'; g.fillRect(x0 + 12 + hash(k, 55) * (pw - 24), y0 + 12 + hash(k, 56) * (ph - 24), 6, 6); }
      }
    });
    // linde de bosque: copas (planas, horneadas) alrededor del interior
    for (i = 0; i < 420; i++) {
      x = hash(i, 11) * WW; y = hash(i, 12) * WH; r = 34 + hash(i, 13) * 40;
      if (x > w.x - 10 && x < w.x + w.w + 10 && y > w.y - 10 && y < w.y + w.h + 10) continue;
      g.fillStyle = '#16290f'; g.beginPath(); g.arc(x + 6, y + 8, r, 0, 6.283); g.fill();
      g.fillStyle = i % 3 === 0 ? '#2c4f24' : i % 3 === 1 ? '#335a28' : '#28461f'; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(134,168,62,0.25)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, 6.283); g.fill();
    }
    ground = cv; bakedSig = plotSig() + (statueOn ? 'S' : '');
    IV.stats.bakes++; IV.stats.bakeMs = performance.now() - t0;
    return cv;
  }
  function oldGround() { if (ground && plotSig() + (statueOn ? 'S' : '') !== bakedSig) ground = null; return ground || bake(); }   // arte provisional de la Fase 1 (reserva sin assets_village_iso.js)
  IV.ground = function () { var a = Art(); return a ? a.ground() : oldGround(); };   // suelo horneado (con el arte de la Fase 2, el suyo: null hasta el primer dibujo)

  // Brillo precalculado (un lienzo de 128x128; se dibuja escalado en modo aditivo): sin createRadialGradient por fotograma
  var GLOW = null;
  function glow() {
    if (GLOW) return GLOW;
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,190,100,0.55)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return (GLOW = c);
  }

  // ================================================================ Dibujo del mundo
  var OL = '#1b1124';
  function corners(r) { return [IV.toScreen(r[0], r[1]), IV.toScreen(r[2], r[1]), IV.toScreen(r[2], r[3]), IV.toScreen(r[0], r[3])]; }
  // Caja en 3/4 con cualquier matriz: se pintan las caras laterales que miran a la cámara (normal proyectada hacia abajo) y el tejado
  function drawBox(c, r, h, wall, side, roof) {
    var q = corners(r), N = [[0, -1], [1, 0], [0, 1], [-1, 0]], i;
    c.lineWidth = 2; c.strokeStyle = OL; c.lineJoin = 'round';
    for (i = 0; i < 4; i++) {
      if (P.c * N[i][0] + P.d * N[i][1] <= 0.001) continue;
      var a = q[i], b = q[(i + 1) % 4];
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(b.x, b.y - h); c.lineTo(a.x, a.y - h); c.closePath(); c.fillStyle = N[i][1] === 1 ? wall : side; c.fill(); c.stroke();
    }
    c.beginPath(); for (i = 0; i < 4; i++) { if (i) c.lineTo(q[i].x, q[i].y - h); else c.moveTo(q[i].x, q[i].y - h); } c.closePath(); c.fillStyle = roof; c.fill(); c.stroke();
    return q;
  }
  function drawBuilding(c, b, now) {
    var h = b.h, q = drawBox(c, b.r, h, b.wall, b.side, b.roof), fl = IV.toScreen((b.r[0] + b.r[2]) / 2, b.r[3]), dh = Math.min(40, h * 0.5);
    c.strokeStyle = 'rgba(27,17,36,0.45)'; c.lineWidth = 2; c.beginPath(); var t0 = q[0], t1 = q[1], t2 = q[2], t3 = q[3];   // cumbrera del tejado
    c.moveTo((t0.x + t3.x) / 2, (t0.y + t3.y) / 2 - h); c.lineTo((t1.x + t2.x) / 2, (t1.y + t2.y) / 2 - h); c.stroke();
    if (b.glow) {   // Portal: arco con remolino (brillo sin picos: < 3 cambios por segundo)
      var aw = 34, ah = Math.min(h - 18, 84), al = 0.55 + 0.25 * Math.sin(now / 700);
      c.fillStyle = '#2a1d3a'; c.beginPath(); c.moveTo(fl.x - aw, fl.y); c.lineTo(fl.x - aw, fl.y - ah + aw); c.arc(fl.x, fl.y - ah + aw, aw, Math.PI, 0); c.lineTo(fl.x + aw, fl.y); c.closePath(); c.fill(); c.strokeStyle = OL; c.stroke();
      c.globalAlpha = al; c.fillStyle = b.glow; c.beginPath(); c.ellipse(fl.x, fl.y - ah / 2, aw - 8, ah / 2 - 6, 0, 0, 6.283); c.fill(); c.globalAlpha = 1;
    } else {
      c.fillStyle = '#2a1d1a'; c.fillRect(Math.round(fl.x - 11), Math.round(fl.y - dh), 22, Math.round(dh)); c.strokeStyle = OL; c.strokeRect(Math.round(fl.x - 11), Math.round(fl.y - dh), 22, Math.round(dh));
      c.fillStyle = '#ffd27a'; var wy = Math.round(fl.y - h * 0.72); if (h > 60) { c.fillRect(Math.round(fl.x - 44), wy, 14, 12); c.fillRect(Math.round(fl.x + 30), wy, 14, 12); }
    }
  }
  function drawPlotThing(c, p, st) {
    var cx = (p.r[0] + p.r[2]) / 2, cy = (p.r[1] + p.r[3]) / 2, s;
    if (st === 0) {   // cartel con el color del jefe (sin texto en la Fase 1)
      s = IV.toScreen(cx, p.r[3]);
      c.fillStyle = '#6a4a30'; c.fillRect(Math.round(s.x - 3), Math.round(s.y - 46), 6, 46); c.strokeStyle = OL; c.lineWidth = 2; c.strokeRect(Math.round(s.x - 3), Math.round(s.y - 46), 6, 46);
      c.fillStyle = '#2a1d1a'; c.fillRect(Math.round(s.x - 22), Math.round(s.y - 62), 44, 26); c.strokeRect(Math.round(s.x - 22), Math.round(s.y - 62), 44, 26);
      c.fillStyle = p.acc; c.beginPath(); c.arc(Math.round(s.x), Math.round(s.y - 49), 7, 0, 6.283); c.fill();
    } else if (st === 1) {   // andamio
      s = IV.toScreen(cx, cy);
      c.strokeStyle = '#7a4a28'; c.lineWidth = 4; c.beginPath();
      [-40, 0, 40].forEach(function (dx) { c.moveTo(s.x + dx, s.y); c.lineTo(s.x + dx, s.y - 72); });
      c.moveTo(s.x - 44, s.y - 30); c.lineTo(s.x + 44, s.y - 30); c.moveTo(s.x - 44, s.y - 64); c.lineTo(s.x + 44, s.y - 64); c.moveTo(s.x - 40, s.y); c.lineTo(s.x + 40, s.y - 64); c.stroke();
    } else {   // terminada: caseta con el tejado del color de su jefe
      drawBox(c, [cx - 48, cy - 24, cx + 48, cy + 16], 46, '#9a7a5a', '#6a5240', p.acc);
    }
  }
  IV.plotAnchor = function (p, st) { var cx = (p.r[0] + p.r[2]) / 2, cy = (p.r[1] + p.r[3]) / 2; return st === 0 ? { x: cx, y: p.r[3] } : st === 1 ? { x: cx, y: cy } : { x: cx, y: cy + 16 }; };
  function spr(name, anim, t) { try { return anim ? Assets.animFrame(name, anim, t) : Assets.sprite(name, 0); } catch (e) { return null; } }

  // o: { now, time ('dia'|'ocaso'|'noche'), npcs: [{id, x, y, o: {anim, flip}}], actors: [{x, y, draw(c, s)}], mark: {x, y, t} }
  // c en coordenadas de LIENZO (fuera de G.column). Pinta el suelo (copia del horneado), los objetos ordenados por profundidad y el tinte de la hora.
  IV.drawWorld = function (c, o) {
    o = o || {}; IV.clampCam();
    var art = Art(); if (art) { try { if (art.drawWorld(c, IV, o)) return; } catch (eA) { if (window.Diag) Diag.log(eA && eA.message, { kind: 'aldea-arte', stack: eA && eA.stack }); } }   // Fase 2: arte definitivo; si falla, las cajas de la Fase 1
    var now = o.now || 0, vw = viewW(), vh = G.H, gc = oldGround(), i;
    c.save();
    c.imageSmoothingEnabled = true;
    var sw = Math.min(vw, gc.width - CX), sh = Math.min(vh, gc.height - CY);
    c.fillStyle = '#1d3519'; if (sw < vw || sh < vh || CX < 0 || CY < 0) c.fillRect(0, 0, vw, vh);
    c.drawImage(gc, Math.max(0, CX), Math.max(0, CY), sw, sh, Math.max(0, -CX), Math.max(0, -CY), sw, sh);
    c.imageSmoothingEnabled = false;
    if (o.mark) {   // anillo de destino del toque (400 ms; fijo con calma)
      var mk = o.mark, u = G.clamp(mk.t / 400, 0, 1), ms = IV.toScreen(mk.x, mk.y), rr = o.calm ? 26 : 14 + 26 * u;
      c.globalAlpha = o.calm ? 0.8 : 1 - u; c.strokeStyle = '#ffe9a0'; c.lineWidth = 3; c.beginPath(); c.ellipse(ms.x, ms.y, rr, rr * (P.d || 0.62), 0, 0, 6.283); c.stroke(); c.globalAlpha = 1;
    }
    var items = [], s, cull = function (x, y) { s = IV.toScreen(x, y); return s.x < -220 || s.x > vw + 220 || s.y < -40 || s.y > vh + 300; };
    MAP.buildings.forEach(function (b) { if (b.kind === 'workshop') return; var fx = (b.r[0] + b.r[2]) / 2; if (!cull(fx, b.r[3]) || !cull(fx, b.r[1])) items.push({ k: IV.depth(fx, b.r[3]), b: b }); });
    MAP.props.forEach(function (p) { if (!cull(p.x, p.y)) items.push({ k: IV.depth(p.x, p.y), p: p }); });
    MAP.plots.forEach(function (p) { var st = IV.plotState(p), an = IV.plotAnchor(p, st); if (!cull(an.x, an.y)) items.push({ k: IV.depth(an.x, an.y), pl: p, st: st }); });
    (o.npcs || []).forEach(function (n) { if (!cull(n.x, n.y)) items.push({ k: IV.depth(n.x, n.y), n: n }); });
    (o.actors || []).forEach(function (a) { if (!cull(a.x, a.y)) items.push({ k: IV.depth(a.x, a.y) + (a.dk || 0), a: a }); });
    items.sort(function (a, b) { return a.k - b.k; });
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.b) drawBuilding(c, it.b, now);
      else if (it.p) { var p = it.p, fr = spr(p.spr, p.anim, now + (p.x * 7 % 900)); s = IV.toScreen(p.x, p.y); if (fr) c.drawImage(fr, Math.round(s.x - fr.width / 2), Math.round(s.y - fr.height)); }
      else if (it.pl) drawPlotThing(c, it.pl, it.st);
      else if (it.n) { var n = it.n; s = IV.toScreen(n.x, n.y); try { Assets.drawNPC(c, n.id, Math.round(s.x), Math.round(s.y), now, { anim: n.o && n.o.anim, flip: n.o && n.o.flip, tOff: n.o && n.o.tOff }); } catch (e) { c.fillStyle = '#c0a080'; c.fillRect(s.x - 14, s.y - 60, 28, 60); } }
      else { s = IV.toScreen(it.a.x, it.a.y); c.save(); it.a.draw(c, s); c.restore(); }
    }
    // tinte de la hora (una capa plana) y brillos precalculados en las luces de la plaza
    var tm = o.time, tint = tm === 'noche' ? 'rgba(14,12,46,0.5)' : tm === 'ocaso' ? 'rgba(120,52,90,0.2)' : null;
    if (tint) {
      c.fillStyle = tint; c.fillRect(0, 0, vw, vh);
      c.globalCompositeOperation = 'lighter'; var gl = glow();
      [[MAP.spots.bonfire, 230], [MAP.spots.portal, 200]].concat(MAP.props.filter(function (p) { return p.spr === 'vil_lantern'; }).map(function (p) { return [p, 110]; })).forEach(function (L) {
        var q = IV.toScreen(L[0].x, L[0].y), R = L[1] * (tm === 'noche' ? 1 : 0.7); if (q.x < -R || q.x > vw + R || q.y < -R || q.y > vh + R) return; c.drawImage(gl, q.x - R, q.y - 30 - R * 0.62, R * 2, R * 1.24);
      });
      c.globalCompositeOperation = 'source-over';
    }
    c.restore();
  };
  // Rótulos de los edificios (pantalla): [{ text, x, y }] para la pasada de etiquetas de aldea.js (que evita solapes y los dibuja con G.txt a 17)
  IV.labels = function () {
    var out = [];
    MAP.buildings.forEach(function (b) {
      var cx = (b.r[0] + b.r[2]) / 2, fr = IV.toScreen(cx, b.r[3], b.h || 70), bk = IV.toScreen(cx, b.r[3], (b.top || b.h || 70) + 4), ft = IV.toScreen(cx, b.r[3]);
      // posiciones candidatas: sobre la puerta (fachada, bajo el borde del tejado; el taller: encima de su toldo), si ahí estorba encima del tejado y, si no, en el suelo ante la puerta
      out.push({ id: b.id, npc: b.npc, text: b.name, x: Math.round(fr.x), y: Math.round(fr.y + (b.h ? 18 : -36)), alt: [Math.round(Math.min(bk.y, fr.y) - 14), Math.round(ft.y + 20)], wx: cx, wy: b.r[3] });
    });
    return out;
  };
  // Caja en pantalla de un edificio (para tocarlo): rect que envuelve huella y fachada
  IV.buildingRect = function (b) {
    var q = corners(b.r), xs = q.map(function (p) { return p.x; }), ys = q.map(function (p) { return p.y; }), h = b.top ? Math.max(0, b.top - (Math.max.apply(null, ys) - Math.min.apply(null, ys))) : (b.h || 90);
    return { x: Math.min.apply(null, xs), y: Math.min.apply(null, ys) - h, w: Math.max.apply(null, xs) - Math.min.apply(null, xs), h: Math.max.apply(null, ys) - Math.min.apply(null, ys) + h };
  };
  IV.buildingOf = function (npc) { return MAP.buildings.filter(function (b) { return b.npc === npc; })[0] || null; };
})();
