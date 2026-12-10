/* aldea.js - (Fase 2b: reacciones de los NPC al volver, ladridos contextuales, marcas "!" de Vesper/Grum/Lanudo/Castaña, noche tras rachas de derrotas, diálogos que
   cambian con los jefes vencidos, Lanudo con consejos y logros, cocina de Castaña.) Rescoldo: la aldea caminable que sustituye a la Base como pantalla principal (G.state === 'aldea').
   Mapa jugable fijo 960x540 (con la pantalla ancha, T-F1-08, se centra y las franjas laterales llevan decorado: Assets.drawVillageSides; el HUD se ancla a los bordes), Marlo se mueve con WASD/flechas o joystick táctil, interacción E/Enter o botón
   HABLAR (96 px) a menos de 56 px, viaje rápido al Portal (Tab / botón), colisiones con rectángulos y límites. NPCs con burbujas (dialog.js) y paneles
   (panels.js: Vesper, Rufo, Portal, Ulalume/colección, menú; tree.js: la forja de Grum). Arte: Assets.drawVillage / VILLAGE (assets_village.js) con
   fallback de rectángulos si no existe. Datos de posición de VILLAGE si están; si no, FALLBACK. */
(function () {
  'use strict';
  var G = window.G, A = G.Aldea = {}, U = G.UI, inp = G.input, D = G.Dialog;
  var SPEED = 170, RANGE = 56, FEET = 7;
  // PLAN-ALDEA: aldea nueva en vista inclinada (aldea_iso.js). Fase 4: es la de por defecto; con la postal clásica (Ajustes > "Aldea: CLÁSICA" o ?dev=1&aldea=clasica)
  // ISO = false y todo lo de abajo es la postal de siempre: las ramas nuevas van tras "if (ISO)" y scr() devuelve las mismas coordenadas.
  // ISO se decide en cada A.open (el guardado ya está cargado) y al cambiar el ajuste; setMode() (al final del archivo) cambia los ganchos externos.
  var IV = G.AldeaIso, ISO = false;
  // PLAN-ALDEA Fase 3 (UX, solo la aldea nueva): botón LUGARES y su lista, bandeja de opciones del diálogo, cupo de avisos por llegada, flechas de borde y mano izquierda.
  var R_LUG = { x: 0, y: 0, w: 120, h: 96 }, lug = null, viaJoy = false, collecting = null, edgeR = [];
  var TRAY_W = 260, TRAY_H = 66, TRAY_GAP = 8, LUG_W = 440, ROW_H = 66, ARRIVAL_MAX = 2;
  // PLAN-ALDEA UX pendiente (2.3, 3.1, 3.2, 3.5): pulsación larga con rótulo (lp), ficha de parcela (card), mano "Toca a Lanudo" (handArr) y latido de PORTAL (pulse).
  // Lo cumplido se guarda en village.guide (hand / pulse, 0/1; v13, campo nuevo validado en save.js sin subir versión).
  var lp = null, card = null, handArr = false, pulse = { on: false, idle: 0, t: 0 }, LP_MS = 400, PULSE_IDLE = 8000, PULSE_END = 20000;
  var BOSS_N = { pastor: 'el Pastor', karceron: 'Karceron', letea: 'Letea', yarlak: 'Yarlak', melaria: 'Melaria', cenizar: 'Cenizar' };
  var MOTIF = { redil: 'Corrales y ovejas mansas.', memorial: 'Campana y lápidas de cadenas.', estanque: 'Agua turquesa y asfódelos.', lenera: 'Leña apilada y hoguera azul.', colmenar: 'Colmenas y miel dorada.', mirador: 'Un mirador con el estandarte del Hogar.' };
  function guideV() { var v = IV.village(); if (!v.guide || typeof v.guide !== 'object' || Array.isArray(v.guide)) v.guide = {}; return v.guide; }
  A.leftHand = function () { return !!(ISO && IV.village().opt.left); };   // ajuste "Mano" (Ajustes): se guarda en village.opt.left (v13, campo ya existente, 0/1)
  A.setLeftHand = function (on) { if (ISO) IV.village().opt.left = on ? 1 : 0; };
  function calmOn() { return !!(G.Cine && G.Cine.cfg().calm); }
  function mirror(r) { if (A.leftHand()) { var ca = G.colAnchor(); r.x = ca.L + (ca.R - r.x - r.w); } return r; }   // UX C14: x' = ca.L + (ca.R - x - w)

  var FALLBACK = {
    walk: { x: 20, y: 290, w: 920, h: 200 },
    spots: { marloStart: { x: 480, y: 432 }, portalReturn: { x: 862, y: 372 }, bonfire: { x: 480, y: 390 }, portal: { x: 900, y: 340 } },
    npcs: { grum: { name: 'Grum', x: 130, y: 330, color: '#a0522d' }, vesper: { name: 'Vesper', x: 300, y: 330, color: '#ff8a3c' },
      rufo: { name: 'Rufo', x: 650, y: 424, color: '#7a7f8a' }, ulalume: { name: 'Ulalume', x: 780, y: 330, color: '#8a5ac0' },
      lanudo: { name: 'Abuelo Lanudo', x: 430, y: 400, color: '#e8dcb0' }, castana: { name: 'Tía Castaña', x: 560, y: 312, color: '#e89aa8' }, carapa: { name: 'Carapa', x: 262, y: 452, color: '#3a7a86' } },
    colliders: [{ x: 462, y: 376, w: 36, h: 26 }, { x: 596, y: 384, w: 108, h: 30 }]
  };
  var Lay = null, M = { x: 480, y: 432, dir: 1, t: 0, moving: false };
  var mode = 'walk', panel = null, fade = null, toast = '', toastT = 0, toastQ = [], forgedVisit = false, time = 0;
  var react = null, bark = null, barkAt = {}, near = {};
  A.timeMode = 'dia';
  var NPC_ORDER = ['grum', 'vesper', 'rufo', 'ulalume', 'lanudo', 'castana'];
  var COL = { grum: '#c0602a', vesper: '#e8741c', rufo: '#6a7080', ulalume: '#8a5ac0', lanudo: '#b8a878', castana: '#d0708a', carapa: '#3a7a86' };

  function NO() { return G.Fte ? NPC_ORDER.filter(G.Fte.npcVisible) : NPC_ORDER; }   // T-F1-02: solo los NPC ya presentados (cuentas fuera del flujo nuevo: todos)
  function syncOrder() { if (NPC_ORDER.indexOf('carapa') < 0 && G.Armor && G.Armor.smithOn()) NPC_ORDER.push('carapa'); }   // v8: Carapa llega al vencer al Pastor
  function layout() {
    var V = window.Assets && Assets.VILLAGE;
    syncOrder();
    if (ISO) { Lay = IV.layout(); A.layout = Lay; return; }
    Lay = V && V.npcs && V.spots ?{ walk: V.walk || FALLBACK.walk, spots: V.spots, npcs: V.npcs, colliders: V.colliders || [] } : FALLBACK;
    A.layout = Lay;
  }
  function npcPos(id) { var n = Lay.npcs[id] || FALLBACK.npcs[id]; return { x: n.x, y: n.y }; }
  function npcName(id) { var n = Lay.npcs[id] || FALLBACK.npcs[id]; return n.name || FALLBACK.npcs[id].name; }

  // Lista de interactuables (pies). El portal es un objeto sin NPC.
  var STATUE_POSTAL = { x: 790, y: 505 }, STATUE = STATUE_POSTAL;   // P7: pies de la estatua del Hogar (el brasero de la P6.5 ocupaba el mismo sitio); en la aldea nueva, su sitio del mapa (setMode)
  // Mundo -> pantalla (coordenadas de la columna, donde dibuja y lee el puntero aldea.js). En la postal es la identidad: mismos números de siempre.
  function scr(x, y) { if (typeof x === 'object') { y = x.y; x = x.x; } if (!ISO) return { x: x, y: y }; var p = IV.toScreen(x, y); return { x: p.x - (G.colOX || 0), y: p.y }; }
  // Fase 1: con cámara, un NPC puede quedar arriba, bajo la barra de recursos o el aviso. Lo que se ancla a él (nombre, ladrido, marca, burbuja del Portal,
  // caja de diálogo) no sube de esta línea (columna). En la postal no se usa.
  function topLimit() { var ca = G.colAnchor(); return toastT > 0 && toast ? 124 : ca.T + 64; }
  function statueOn() { var S = G.Save.data, k = S.bossKills; return !!((k && k.cenizar > 0) || S.endingSeen); }   // v9 F3: aldea.js también lee endingSeen
  // v9 F3: NIVEL DE ALDEA 0..6 = nº de jefes vencidos (derivado de bossKills: no se guarda nada, las cuentas existentes lo reciben sin pérdida). Mejoras acumulativas.
  A.level = function () { var S = G.Save.data, k = S.bossKills || {}, n = G.Save.BOSSES.filter(function (b) { return (k[b] || 0) > 0; }).length; return ((k.cenizar || 0) > 0 || S.endingSeen) ? 6 : n; };   // tras Cenizar queda completa
  // PLAN-ALDEA A1: los avisos describen lo que dibuja el arte (Assets.cine3.villageRebuild, assets_cine3.js: villageRebuildLevels); antes hablaban de la capa de reserva
  var LV_TXT = ['', 'Tejados nuevos y las primeras flores.', 'El brasero de la plaza crece.', 'Farolillos y macetas en las ventanas.', 'Estandartes y una chimenea nueva.', 'Los aldeanos están más animados.', 'Amanece en Rescoldo. El Hogar está completo.'];
  A.levelText = function (n) { return LV_TXT[n] || ''; };
  var lvSeen = -1, dawnT = 0, lvAt = -1e9;
  function ints() {
    var out = NO().map(function (id) { var p = npcPos(id); return { id: id, x: p.x, y: p.y, name: npcName(id), npc: true }; });
    var sp = Lay.spots.portal; out.push({ id: 'portal', x: sp.x, y: sp.y, name: 'Portal', npc: false });
    if (statueOn()) out.push({ id: 'estatua', x: STATUE.x, y: STATUE.y - 22, name: 'Estatua del Hogar', npc: false });   // P7: estatua de la plaza (tras vencer a Cenizar)
    return out;
  }
  function target() {
    var best = null, bd = RANGE, L = ints();
    for (var i = 0; i < L.length; i++) { var d = Math.hypot(L[i].x - M.x, L[i].y - M.y); if (d < bd) { bd = d; best = L[i]; } }
    return best;
  }

  // ------------------------------------------------------------- Apertura
  A.open = function (fromRun) {
    if (IV && IV.wanted() !== ISO) switchMode(IV.wanted());   // Fase 4: aldea nueva o postal clásica según el guardado ya cargado (o la URL de pruebas)
    layout();
    G.state = 'aldea'; mode = 'walk'; panel = null; fade = null; D.close(); G.Panels.closeAll();
    G.Tree.sync(); G.Save.save();
    var st = fromRun ? Lay.spots.portalReturn : (M.booted ? { x: M.x, y: M.y } : Lay.spots.marloStart);
    M.x = st.x; M.y = st.y; M.booted = true; M.moving = false;
    var isoFirst = false;
    if (ISO) {
      isoFirst = !IV.village().seen; lug = null; viaJoy = false; toast = ''; toastT = 0; toastQ = []; collecting = []; bark = null;   // Fase 3: avisos de esta llegada al cupo
      IV.padB = hudPadB(); route = null; if (IV.open(isoCtx())) G.Save.save();   // Fase 1: parcelas (guardado village), colisiones y encuadre de la plaza sin barrido
      lp = null; card = null; pulse = { on: false, idle: 0, t: 0 };
      if (handArr) { handArr = false; guideV().hand = 1; G.Save.save(); }   // UX 3.5: la mano solo vive en UNA llegada; si no se tocó a Lanudo, no vuelve
    }
    var S = G.Save.data, nAv = G.Tree.availableCount();
    var arr = G.Fte && G.Fte.arrival(); if (arr) flash(arr, 1);   // T-F1-02: la llegada del NPC nuevo es el primer aviso
    var ef = G.Res && G.Res.first('esencia'); if (ef) ef.forEach(function (t) { flash(t, 1); });   // T-F1-07: la Esencia se presenta al volver con Yarlak vencido (o con el Rango III ya comprado)
    if (ISO && G.Armor.smithOn() && !S.flags.smithMet) flash('Carapa ha llegado a Rescoldo: búscala en su taller.', 1);   // Fase 3: su escena ya no salta al entrar
    if (fromRun) {
      // luz: Día tras ganar, Ocaso tras perder, Noche con 3 derrotas seguidas o cada 5 expediciones (doc A.7)
      A.timeMode = (S.runs > 0 && S.runs % 5 === 0) || (S.lossStreak || 0) >= 3 ? 'noche' : G.won ? 'dia' : 'ocaso';
      flash(G.won ? 'Rescoldo celebra tu regreso.' : A.timeMode === 'noche' ? 'Cae la noche sobre Rescoldo. El fuego te espera.' : 'Rescoldo te espera junto al fuego.', 3);
      react = { t: 0, won: !!G.won, at: Date.now() }; bark = null; barkAt = {}; near = {};
      try { var nr = G.Armor.smithOn() && G.Save.data.flags.smithMet ? G.Armor.readyCount() : 0; if (nr > 0) flash('Carapa tiene ' + nr + ' pieza' + (nr > 1 ? 's' : '') + ' lista' + (nr > 1 ? 's' : '') + '.', 2); } catch (eC) { /* armadura */ }
      if (nAv > 0) flash('Grum tiene ' + nAv + ' mejora' + (nAv > 1 ? 's' : '') + ' lista' + (nAv > 1 ? 's' : '') + ' para forjar.', 2);
    } else if (!M.opened) { react = null; if (nAv > 0) flash('Grum tiene ' + nAv + ' mejora' + (nAv > 1 ? 's' : '') + ' lista' + (nAv > 1 ? 's' : '') + ' para forjar.', 2); }
    var lv = A.level();
    if (lvSeen >= 0 && lv > lvSeen && fromRun && G.won) {   // un jefe nuevo vencido: la aldea mejora (jingle creciente + aviso)
      try { if (G.Cine) G.Cine.snd3('village', lv); } catch (eL) { /* audio */ }
      flash('Rescoldo mejora: ' + LV_TXT[lv], 1);
    }
    if (lv !== lvSeen && lvSeen >= 0) lvAt = Date.now();   // la mejora recién alcanzada aparece animada
    lvSeen = lv;
    if (fromRun && G.Ending && G.Ending.dawn) { G.Ending.dawn = false; dawnT = 4200; A.timeMode = 'dia'; }   // tras el final: cartel "Amanece en Rescoldo"
    M.opened = true;
    try { G.Ach.check().forEach(function (a) { flash('Logro: ' + a.name + ' (habla con Lanudo)'); }); } catch (e) { /* logros */ }
    try {   // v10: reto cortado a mitad, aviso de apertura, rotación de objetivos y avisos de la racha
      var f4 = function (t) { flash(t, 4); };
      if (G.Daily) G.Daily.onAldea().forEach(f4);
      if (G.Obj) { G.Obj.ensure(); G.Obj.takeNotes().forEach(f4); }
      if (G.RetoUI) G.RetoUI.reset();
    } catch (eD) { if (window.Diag) Diag.log(eD && eD.message, { kind: 'reto', stack: eD && eD.stack }); }
    if (ISO) {
      var CL = collecting; collecting = null; arrivalFlush(CL, isoFirst && (S.runs || 0) > 0 && !(G.Fte && G.Fte.engaged()));
      var gd = guideV();   // UX 3.5: primera llegada de una cuenta nueva: latido de PORTAL (tras 8 s quieto) y mano sobre Lanudo hasta que se le toque
      if (fromRun && G.Fte && G.Fte.engaged() && !gd.pulse) { gd.pulse = 1; pulse.on = true; G.Save.save(); }
      if (!gd.hand && G.Fte && G.Fte.lanudoWelcome() && NO().indexOf('lanudo') >= 0) handArr = true;
    }
    applySettings();
  };
  function applySettings() {
    var s = G.Save.data.settings; if (!s) return;
    try { Assets.setVolume({ master: s.master, sfx: s.sfx, music: s.music }); } catch (e) { /* audio */ }
  }
  A.applySettings = applySettings;
  function flash(t, pr) { if (collecting) { collecting.push({ t: t, pr: pr || 4, i: collecting.length }); return; } if (toastT > 0 && toast) { toastQ.push(t); } else { toast = t; toastT = 3200; } }
  // Fase 3: los avisos de una llegada se juntan y solo salen ARRIVAL_MAX, por prioridad (UX 3.3): 1 desbloqueo / llegada, 2 algo listo para cobrar,
  // 3 mensaje de vuelta, 4 logros, reto y objetivos. Lo demás queda como marca en el mapa y estado en LUGARES. Cuenta antigua que entra por 1.ª vez: un único aviso.
  function arrivalFlush(L, legacyFirst) {
    if (legacyFirst) L = [{ t: lugOn() ? 'Rescoldo ha crecido. Toca LUGARES para ver todo.' : 'Rescoldo ha crecido.', pr: 1, i: 0 }];
    L.sort(function (a, b) { return a.pr - b.pr || a.i - b.i; }).slice(0, ARRIVAL_MAX).forEach(function (o) { flash(o.t); });
  }
  A.toasts = function () { return (toastT > 0 && toast ? [toast] : []).concat(toastQ); };   // pruebas: aviso en pantalla + cola
  A.flash = flash;
  A.onForged = function () { forgedVisit = true; };
  A.setPanel = function (p) { panel = p; mode = p ? 'panel' : 'walk'; };

  function toPortal() {
    if (ISO) { portalGo(); return; }
    if (fade || mode !== 'walk') return;
    fade = { t: 0, dur: 300, done: false, fn: function () { var sp = Lay.spots.portalReturn; M.x = sp.x; M.y = sp.y; panel = null; if (ISO) { route = null; IV.snap(M.x, M.y); } } };
    G.sfx('whoosh', { vol: 0.4 });
  }

  // ------------------------------------------------------------- NPCs: diálogos
  var CHAT = {
    grum: ['Cada martillazo es una promesa.', 'El hierro recuerda lo que le enseñas.', 'Una buena hoja se gana, no se compra.'],
    vesper: ['Apuesto por ti, mapache. No me hagas perder.', 'Los bichos más molestos pagan mejor.', 'Si algo te persigue, es que vale la pena.'],
    rufo: ['Para ti, hoy, precio de amigo. Siempre es hoy.', 'Todo se vende, hasta lo que no sabías que tenías.', 'Hebra por aquí, plumas por allá... negocio redondo.'],
    ulalume: ['Tus cartas susurran. Algunas mienten.', 'Cinco cartas, un destino. Más o menos.'],
    lanudo: ['El Pastor era el mejor de nosotros...', 'Si te rodean, no corras en línea recta.', 'Dos fuegos y un hielo hacen vapor, decía mi abuela.'],
    castana: ['¿Has comido algo? Se te ve flaco, mapachito.', 'Un plato caliente vale más que un cuerno de jefe.'],
    carapa: ['Todo se mide. Hasta el valor, con cinta métrica.', 'Costura doble: lo que yo coso, aguanta.', 'Grum pega fuerte; yo me ocupo de que a ti te peguen menos.', 'Has crecido tres dedos desde el mes pasado.']
  };
  // Líneas que cambian con los jefes vencidos y con el progreso
  function chatLines(id) {
    var S = G.Save.data, k = S.bossKills, out = CHAT[id].slice(), C = G.Cards;
    var X = {
      grum: { pastor: 'Ese cayado astillado era buen hierro. Lástima que fuera del Pastor.', karceron: 'Las cadenas de Karceron eran acero de verdad. Qué desperdicio.', letea: 'Nada se forja con agua del olvido. Pero tú traes recuerdos, y eso arde mejor.' },
      vesper: { pastor: 'Cobré la apuesta por el Pastor. Ahora apuesto por Karceron.', karceron: 'Karceron, vencido. Me debes una cacería, y yo a ti un favor.', letea: 'Letea cayó. Me quedé sin bestias que apostar. Qué aburrimiento tan bonito.' },
      rufo: { pastor: 'Los trofeos del Pastor... ¡cómo se cotizan! Pero los guardas, ¿verdad?', karceron: 'Me han ofrecido un grillete de Karceron. Lo quiero, y no lo vendo. Raro en mí.', letea: 'Con el agua de Letea se podría hacer negocio. Pero me da miedo olvidar la cuenta.' },
      ulalume: { pastor: 'Desde el Pastor, las cartas susurran más fuerte.', karceron: 'Karceron ha caído y hasta las cartas de Hielo y Rayo suspiran.', letea: 'Letea ha callado. Por primera vez, oigo todas mis cartas a la vez.' },
      carapa: {}, lanudo: {}, castana: { pastor: 'Con esos cuernos del Pastor se hace un caldo... no, mejor no.', karceron: 'Un carcelero menos y más pan en la mesa, cielo.', letea: 'Dicen que Letea se comía los recuerdos. Yo guardo los míos en la olla.' }
    };
    X.vesper.yarlak = 'Yarlak cayó. Nadie apostaba por el mamut. Yo sí, pero no se lo digas a nadie.'; X.grum.yarlak = 'Ese marfil helado... pásame un colmillo y te hago algo que no se derrita.'; X.castana.yarlak = 'Con tanto frío, un caldo de brasa es lo mínimo, cielo.';
    X.vesper.melaria = 'Melaria cayó. La Reina, de rodillas. Y yo con la apuesta ganada otra vez.'; X.grum.melaria = 'Esa ala translúcida... y ese aguijón. Con eso sí que puedo trabajar, chaval.'; X.castana.melaria = 'Jalea real, cielo. Con eso se cura hasta el mal de amores.';
    X.lanudo.cenizar = 'Cenizar... el fuego primero, apagado. Ya no tengo miedo de dormir junto al hogar. Mira la estatua de la plaza: seis llamas, y una es tuya.'; X.vesper.cenizar = 'Apagaste hasta el Incendio Primero. Cierro mi libro de apuestas: contigo no hay cuota que valga.'; X.grum.cenizar = 'Esa Reliquia... ni yo sé forjar algo así. Pero algún día lo intento, chaval.'; X.castana.cenizar = 'Caldo del Hogar para ti, cielo. Hoy invita la casa, y el hogar.'; X.ulalume.cenizar = 'Las cartas ya no susurran: cantan. Y todas dicen tu nombre.'; X.rufo.cenizar = 'Una Reliquia de Cenizar... Dime que no la vendes. Dime que sí. No, no me lo digas.';
    ['pastor', 'karceron', 'letea', 'yarlak', 'melaria', 'cenizar'].forEach(function (b) { if (k[b] && X[id][b]) out.push(X[id][b]); });
    if (k.melaria && !k.cenizar && (id === 'lanudo' || id === 'vesper')) out.push('Queda el fuego que los encendió a todos. Mira el brasero de la plaza: arde de nuevo.');
    if (id === 'ulalume') {
      var seen = S.combosSeen || {};
      if (seen.vapor) out.push('Fuego y Hielo... qué vapor tan dramático.');
      if (seen.discharge) out.push('Veneno y Rayo juntos... una descarga que huele a hierba quemada.');
      if (seen.frenzy) out.push('Sangre y Acero. Frenesí. Me gusta cuando las cartas pierden la compostura.');
      if (!S.runs) out.push('Aún no has salido, y las cartas ya hablan de ti.');
    }
    if (id === 'grum' && G.Armor && G.Armor.smithOn()) out.push('Fina, la Carapa. Mucha costura, poco martillo.', 'Yo pego fuerte y ella cose. Si quieres refuerzos, el metal se templa aquí: Rango de forja II y III.', 'Eso aguantará, lo que cose Carapa. Casi tanto como lo que forjo yo.');   // v8: 3 líneas de Grum sobre la Armera
    if (id === 'carapa') {
      var ar = G.Armor, rdy = ar.readyCount();
      if (rdy) out.unshift('Tengo ' + rdy + ' pieza' + (rdy > 1 ? 's' : '') + ' lista' + (rdy > 1 ? 's' : '') + '. Ven a probártelas.');
      if (k.karceron) out.push('Las cadenas de Karceron dan un forro excelente, por cierto.');
      if (G.curBiome === 'tundra' && !ar.equippedCount()) out.push('¿La Tundra con un chaleco? El frío no perdona.');
    }
    if (id === 'rufo' && S.brasas > 400) out.push('Veo Brasas en tu bolsillo, mapache. Mi carro tiene huecos...');
    return out;
  }
  function who(it, color) {
    // Fase 3: las opciones van en la bandeja, así que la caja (84 + 4 sobre el ancla, que está 96 por encima de los pies) solo necesita caber bajo la barra:
    // el hablante baja lo justo con la cámara para que la caja no lo tape (la cámara queda quieta durante el diálogo)
    if (ISO) { var need = topLimit() + 96 + 92, sp = IV.toScreen(it.x, it.y); if (sp.y < need) { IV.cam.y -= need - sp.y; IV.clampCam(); } }
    var p = scr(it); if (ISO) p.y = Math.max(p.y, topLimit() + 96 + 92); return { name: it.name, x: p.x, y: p.y - 96, color: color || COL[it.id] || '#a0481c', pitch: it.id === 'grum' ? -0.6 : it.id === 'ulalume' ? 0.6 : 0 }; }
  function flag(k) { var f = G.Save.data.flags; var v = !!f[k]; f[k] = (f[k] || 0) + 1; return v; }
  function rot(k, arr) { var f = G.Save.data.flags, n = f[k] || 0; f[k] = n + 1; return arr[n % arr.length]; }
  function chat(it) { D.say(who(it), [rot('chat_' + it.id, chatLines(it.id))]); }

  // Lanudo: lore + consejos contextuales (debilidades de jefes, combos sin ver, progreso)
  var LORE = [
    'Rescoldo era un prado, antes. Luego vino la ceniza y el Pastor se... torció.',
    'Las brasas no se apagan, chaval: se esconden en el corazón del rebaño.',
    'Tu bufanda era de un tejedor que cruzó el portal y no volvió. Cuídala.',
    'Mi abuela decía que las cartas del Archivo solo obedecen a quien las escucha.',
    'Dicen que la Cripta guarda a un carcelero con cadenas hechas de remordimientos.',
    'Más allá de la Cripta hay un asfodelo donde las cosas olvidadas florecen.',
    'El Pastor era el mejor de nosotros. Cuidaba el rebaño como a hijos.'
  ];
  function lanudoTips() {
    var S = G.Save.data, k = S.bossKills, Q = G.Quests, T = G.Tree, out = [], C = G.Cards;
    if (!S.runs) out.push('Sal al Portal, chaval. Las cartas atacan solas: tú esquiva y recoge las gemas, y no corras en línea recta.');
    var RV = function (id) { return !G.Res || G.Res.visible(id); };   // T-F1-07: los consejos no nombran recursos aún sin presentar
    if (!k.pastor) out.push('El Pastor tiene tres partes: cuernos, cayado y vellón. ' + (RV('trofeos') ? 'Rómpelas y caen trofeos.' : 'Rómpelas y suelta más botín.') + ' Le duelen el Fuego y el Acero; el Veneno le resbala.');
    else if (!k.karceron) out.push('Con el Pastor vencido se abre la Cripta. Karceron es un coloso casi inmóvil: Hielo y Rayo lo parten; el Fuego y el Veneno apenas le hacen cosquillas.');
    else if (!k.letea) out.push('Letea muda la sangre a media pelea: primero le duele la Sangre y luego el Veneno. Cuidado, el Hielo se le resbala.');
    if (k.letea && !k.yarlak) out.push('Con Letea vencida se abre la Tundra: hielo que resbala, ventisca y un Frío que sube. Yarlak, el mamut, odia el Fuego y el Rayo. Quédate cerca de las hogueras.');
    if (S.bossKills.melaria && !S.bossKills.cenizar && k.pastor && k.karceron && k.letea && k.yarlak && k.melaria) out.push('Con los cinco caídos se abre el Cráter del Hogar Quemado en el Portal: allí arde Cenizar, el Incendio Primero. Siete fases, sin checkpoints. Cada Reliquia que rompas acorta su Rosario final.');
    if (k.yarlak && !k.melaria) out.push('Con Yarlak vencido se abre el Panal: celdas de miel que frenan, humo y un enjambre. Melaria, la Reina, odia el Fuego y el Hielo; el Veneno no le hace nada. Sedar al enjambre con humo y apaga primero al Polinizador.');
    if (k.pastor && !k.letea && k.karceron) out.push('Si vas a por Letea, lleva Sangre para las dos primeras fases y cambia a Veneno en la tercera.');
    if (RV('trofeos')) try { G.Minis.ALL.forEach(function (mid) {   // P7: también las 2 del Panal. P4.5: Lanudo cuenta la historia de cada trofeo de guardián conseguido (una vez; F2: antes Insignias)
      if ((S.insigniasEver || {})[mid] && !S.flags['told_ins_' + mid]) { var dd = G.Minis.D[mid]; S.flags['told_ins_' + mid] = 1; out.unshift(dd.ins.name + '... ' + dd.lore); }
    }); } catch (eI) { /* sin minijefes */ }
    var unseen = C.combos.filter(function (cb) { return !(S.combosSeen || {})[cb.k]; });
    if (unseen.length) { var cb = unseen[(S.flags.tip_combo || 0) % unseen.length]; S.flags.tip_combo = (S.flags.tip_combo || 0) + 1; out.push('¿Has probado ' + G.TAGS[cb.a].name + ' con ' + G.TAGS[cb.b].name + '? Dicen que da ' + cb.name + ': ' + cb.desc); }
    if (T.pfFree() > 0 && RV('pf')) out.push('Tienes ' + T.pfFree() + ' punto' + (T.pfFree() > 1 ? 's' : '') + ' de forja sin gastar. Grum se aburre.');
    if (S.brasas >= 700) out.push('Guardas muchas Brasas. Un nodo de nivel 2 cuesta 300; sin gastarlas no calientan nada.');
    if (!Q.active()) out.push('Vesper siempre tiene algún bicho pendiente. Con un encargo activo, ese enemigo sale antes y más a menudo.');
    if ((S.lossStreak || 0) >= 2) out.push('Caer también es aprender. Cambia las anclas, o llévate un plato de Castaña.');
    if (S.runs >= 3 && !S.wins) out.push('Aún no ganas, ¿eh? Aguanta hasta el jefe: a los 7:30 en una salida de 9 minutos. Y no pares de moverte.');
    if (!S.cooked) out.push('Tía Castaña cocina un plato por expedición. Un buen guiso vale más que un cuerno de jefe.');
    if (!S.loadouts.some(Boolean) && S.runs >= 2) out.push('Ulalume guarda hasta tres mazos de anclas. Así no tienes que elegir cada vez.');
    out.push('Los sets de la forja se activan con 3 cartas de la misma etiqueta en la mano, y a 4 hacen algo especial.');
    if (G.Daily && G.Daily.isOpen()) out.push(G.Daily.t('lanudo'));   // v10: el reto del día
    return out;
  }
  function talkLanudo(it) {
    var S = G.Save.data, w = who(it), A_ = G.Ach, bye = { label: 'Adiós', fn: function () {} };
    var pre = [];
    ['pastor', 'karceron', 'letea', 'yarlak', 'melaria', 'cenizar'].forEach(function (b) {
      if (S.bossKills[b] && !S.flags['told_' + b]) {
        S.flags['told_' + b] = 1;
        pre = pre.concat({
          pastor: ['¿Lo derribaste? Al Pastor... Era el mejor de nosotros. Gracias por darle descanso.', 'Ahora la Cripta se abre. Dicen que allí duerme un carcelero.'],
          karceron: ['Las cadenas de Karceron ya no suenan. La cripta respira por fin.', 'Queda el Asfodelo: allí vive Letea, la que se come los recuerdos.'],
          letea: ['Letea ha caído... y me acuerdo de mi propio nombre. Me llamo Lanudo, ¿lo sabías?', 'Ya no queda nadie que nos robe el pasado. Ve y cuéntalo.', 'Al norte se ha abierto la Tundra. Allí el invierno camina.'],
          yarlak: ['Yarlak... guardaba la última hoguera del norte. Gracias por devolverle el descanso.', 'Ahora el hielo respira un poco más cálido.', 'Y al otro lado se oye un zumbido: se ha abierto el Panal.'],
          melaria: ['Melaria... devoró la jalea de sus hermanas y el panal creció a su alrededor como una jaula.', 'Gracias por abrirla, chaval. El zumbido por fin se ha callado.', 'Pero queda el fuego que los encendió a todos. Se ha abierto el Cráter del Hogar Quemado.'],
          cenizar: ['Cenizar... era la brasa de la que nacieron los otros cinco. Y la has apagado.', 'Rescoldo vuelve a tener hogar, chaval. Gracias.']
        }[b]);
      }
    });
    var news = A_.unseen().length;
    var wl = G.Fte && G.Fte.lanudoWelcome();
    var lines = wl ? [wl] : pre.length ? pre : news ? ['Tengo una memoria nueva para ti, chaval. Mira en mis logros.'] : [rot('chat_lanudo', LORE)];
    S.flags.lanudo = (S.flags.lanudo || 0) + 1;
    if (ISO && wl) { D.say(w, lines, [{ label: 'AL PORTAL', fn: function () { talk(portalIt()); } }, bye]); return; }   // Fase 3 (UX 3.5): la bienvenida lleva al Portal (1.ª opción, junto al pulgar)
    D.say(w, lines, [{ label: 'Consejo', fn: function () { D.say(w, [rot('tipn_lanudo', lanudoTips())]); } }, { label: 'Logros', fn: function () { openPanel('logros'); } }, bye]);
  }
  // P7: la estatua del Hogar. Cuenta lo que has apagado (victorias, Peligro más alto, Insignia 'Brasa Primera') y cierra con el título
  function talkStatue(it) {
    var S = G.Save.data, k = S.bossKills, wins = G.Save.BOSSES.reduce(function (n, b) { return n + (k[b] || 0); }, 0), pel = Math.max.apply(null, G.Save.BOSSES.map(function (b) { return (G.Save.pelMax(b) - 1) * ((k[b] || 0) > 0 ? 1 : 0); })) + 1;
    var w = who(it, '#ffd24a'); w.name = 'Estatua del Hogar'; w.y = ISO ? w.y - 4 : scr(it).y - 100;
    D.say(w, ['Seis llamas en piedra: Pastor, Karceron, Letea, Yarlak, Melaria y, arriba, la Brasa Primera.', 'Placa: "Aquí volvió a arder el hogar de Rescoldo. ' + wins + ' jefes derribados, Peligro hasta ' + G.Boss.ROMAN[G.clamp(pel, 1, 5)] + '."'], [{ label: 'Adiós', fn: function () {} }]);
  }
  function talkCastana(it) {
    var S = G.Save.data, w = who(it), Cook = G.Cook, cur = Cook.pending(), bye = { label: 'Adiós', fn: function () {} };
    var first = !flag('castana'), line;
    if (cur) line = 'Ese ' + cur.name.toLowerCase() + ' te va a sentar de maravilla, mapachito.';
    else if (S.shop.dish) line = 'Ya comiste en esta salida, cielo. Después de otra expedición, otro plato.';
    else if (!Cook.anyAffordable()) line = 'Sin ingredientes no hay milagros, cielo. Trae partes y Brasas.';
    else line = first ? '¡Pasa, pasa, mapachito! La olla ya hierve. Un plato por expedición: te ayudará mañana.' : 'Siéntate, ¿qué te apetece hoy?';
    D.say(w, [line], [{ label: 'Cocinar', fn: function () { openPanel('cook'); } }, { label: 'Charlar', fn: function () { chat(it); } }, bye]);
  }

  // v8: Carapa, la Armera (panel de armaduras en smith.js)
  function talkCarapa(it) {
    var S = G.Save.data, w = who(it, '#3a7a86'), AR = G.Armor, bye = { label: 'Adiós', fn: function () {} }, first = !flag('carapa'), line, rdy = AR.readyCount();
    w.voice = true;
    if (first) line = 'Coge aire. Voy a medirte; has crecido.';
    else if (rdy > 0) line = 'Tengo ' + rdy + ' pieza' + (rdy > 1 ? 's' : '') + ' lista' + (rdy > 1 ? 's' : '') + '. Aguantarán lo que tú no.';
    else if (!Object.keys(S.parts).some(function (k) { return S.parts[k] > 0; })) line = 'Sin partes no hay coraza. Yo coso, no hago milagros.';
    else line = 'Siéntate, que te tomo medidas.';
    D.say(w, [line], [{ label: 'Taller', fn: function () { smithVisit = false; openPanel('armor'); } }, { label: 'Charlar', fn: function () { chat(it); } }, bye]);
  }
  var smithVisit = false, sceneDone = false;
  A.onCrafted = function () { smithVisit = true; smithBusy = 1500; };
  function startScene() {
    var S = G.Save.data, it = ints().filter(function (i) { return i.id === 'carapa'; })[0]; if (!it) return;
    sceneDone = true; var had = !!S.flags.smithGift, w = who(it, '#3a7a86'); w.voice = true;
    var RS = G.Res, rl = RS ? (RS.first('trofeos') || []).concat(RS.first('trofeos', 'insignias') || []) : [];   // T-F1-07 / F2: Carapa presenta los trofeos de jefe y los de guardián (con lo que ya traes)
    D.say(w, ['Soy Carapa. Cosí mi primer yelmo a los siete años.', 'Llegué con la caravana. Vi cómo vencías al Pastor.', 'Grum afila lo que pega. Yo coso lo que aguanta.'].concat(rl, [had ? 'Ya te dejé ropa: tus piezas de Aldeano y algún peto.' : 'Toma el set de Aldeano, de regalo. Todo se mide.']), [{ label: 'Gracias', fn: function () {} }], function () { });
    S.flags.smithMet = 1; G.Armor.gift(); G.Save.save(); flash('Carapa abre su taller (habla con ella).');
  }
  function talk(it) {
    var S = G.Save.data, w = who(it), Q = G.Quests, L = G.Loot;
    if (G.Fte && it.npc) G.Fte.met(it.id);   // T-F1-02: el '!' de bienvenida se apaga tras la primera charla
    if (ISO && it.id === 'lanudo' && !guideV().hand) { guideV().hand = 1; handArr = false; G.Save.save(); }   // UX 3.5: tocar a Lanudo retira la mano para siempre
    if (it.id === 'portal') { panel = 'portal'; mode = 'panel'; G.Panels.open('portal'); G.sfx('whoosh', { vol: 0.5 }); return; }
    if (it.id === 'estatua') { talkStatue(it); return; }
    if (it.id === 'lanudo') { talkLanudo(it); return; }
    if (it.id === 'castana') { talkCastana(it); return; }
    if (it.id === 'carapa') { if (ISO && !S.flags.smithMet && G.Armor.smithOn()) { startScene(); return; } talkCarapa(it); return; }   // Fase 3: la escena de llegada espera a que vayas a verla
    var bye = { label: 'Adiós', fn: function () { /* cierra */ } }, ch = { label: 'Charlar', fn: function () { chat(it); } };
    if (it.id === 'grum') {
      var first = !flag('grum'), noPF = G.Tree.pfFree() <= 0 && G.Tree.availableCount() === 0, nAv = G.Tree.availableCount();
      var line = first ? 'El hierro recuerda. Elige bien qué camino le enseñas.' : nAv > 0 ? 'Tengo ' + nAv + ' mejora' + (nAv > 1 ? 's' : '') + ' lista' + (nAv > 1 ? 's' : '') + ' para ti. Trae el hierro.' : noPF ? 'Sin chispa de forja no hay trabajo. Cumple encargos.' : 'Trae partes. Yo hago el resto.';
      var pfl = (G.Res && G.Res.first('pf')) || [];   // T-F1-07: Grum presenta el Punto de Forja (y los que ya traías) en la primera charla
      D.say(w, pfl.concat([line]), [{ label: 'Forjar', fn: function () { forgedVisit = false; openPanel('forge'); } }, ch, bye]);
    } else if (it.id === 'vesper') {
      var firstV = !flag('vesper'), act = Q.active(), lines;
      if (Q.isReady()) {
        D.say(w, ['Lo conseguiste. Pásame ese encargo.'], [{ label: 'Entregar', fn: function () {
          var r = Q.claim(); if (!r) return;
          G.sfx('card_select', { vol: 0.7 });
          if (ISO) { sayBark('vesper', 'Cobrado. Toma lo tuyo.'); flash(r.text + '.'); return; }   // Fase 3 (UX F6): frase de cierre que no bloquea; la recompensa, como aviso
          D.say(w, ['Cobrado. Toma lo tuyo.', r.text + '.']);
        } }, { label: 'Tablón', fn: function () { openPanel('vesper'); } }, bye]);
        return;
      }
      if (act) lines = ['Aún te falta ' + (act.kind === 'clean' ? 'una racha de ' + act.goal + ' s' : act.goal - Q.progress(act.id) > 1 ? (act.goal - Q.progress(act.id)) + ' por cumplir' : 'poco') + '. No lo dejes escapar.'];
      else lines = firstV ? ['Hay bichos que molestan. Elige uno.', 'Empieza por los Zarzales mayores: abren un abanico de espinas y huelen a chamusquina.'] : Q.mark() === 'new' ? ['El Tablón ha cambiado desde tu última visita. Echa un vistazo.'] : ['Hay bichos que molestan. Elige uno.'];
      var vopts = [{ label: 'Encargos', fn: function () { G.Panels.vesperTab(0); openPanel('vesper'); } }];
      if (G.Panels.huntAvailable()) { lines = lines.concat(['Hay una bestia que merece la pena. ¿Vamos?']); vopts.push({ label: 'Cacería', fn: function () { G.Panels.vesperTab(1); openPanel('vesper'); } }); }
      D.say(w, lines, vopts.concat([ch, bye]));
    } else if (it.id === 'rufo') {
      var left = L.TRADE.cupo - (S.shop.trade || 0), line2 = left <= 0 ? 'Hoy no me caben más trastos. Vuelve tras otra salida.' : (S.brasas < 6 && totalParts() === 0) ? 'El cariño no paga, mapache.' : '¿Cambiamos? Tres por una, sin preguntas.';
      var rfl = (G.Res && G.Res.first('ceniza', 'rufo')) || [];   // T-F1-07: Rufo presenta la Ceniza la primera vez
      D.say(w, rfl.concat([line2]), [{ label: 'Comerciar', fn: function () { openPanel('rufo'); } }, ch, bye]);
    } else if (it.id === 'ulalume') {
      var lo = S.loadouts.filter(Boolean).length;
      D.say(w, [lo ? 'Tus mazos duermen en mis estantes. ¿Los despertamos?' : 'Tus cartas susurran. ¿Las ordenamos?'], [{ label: 'Cartas', fn: function () { openPanel('archive'); } }, ch, bye]);
    }
  }
  function portalIt() { return ints().filter(function (i) { return i.id === 'portal'; })[0]; }
  function sayBark(id, text) { bark = { id: id, text: text, t: 0 }; barkAt[id] = time; }
  function totalParts() { var n = 0, p = G.Save.data.parts; for (var k in p) n += p[k]; return n; }
  function openPanel(name) { mode = 'panel'; panel = name; G.Panels.open(name); G.sfx('flip', { vol: 0.5 }); }
  A.openPanel = openPanel;

  // ------------------------------------------------------------- Movimiento y colisión
  function blocked(x, y) {
    if (ISO) { if (IV.blocked(x, y)) return true; var LI = ints(); for (var k = 0; k < LI.length; k++) if (LI[k].npc && Math.abs(x - LI[k].x) < 15 && Math.abs(y - LI[k].y) < 9) return true; return false; }   // Fase 1: obstáculos del mapa nuevo + NPC
    var w = Lay.walk;
    if (x < w.x + 10 || x > w.x + w.w - 10 || y < w.y || y > w.y + w.h) return true;
    var i, c, cols = Lay.colliders;
    if (window.Assets && Assets.ARMOR_WORKSHOP && Assets.ARMOR_WORKSHOP.colliders) cols = cols.concat(Assets.ARMOR_WORKSHOP.colliders);
    if (statueOn()) cols = cols.concat([{ x: STATUE.x - 44, y: STATUE.y - 34, w: 88, h: 28 }]);   // P7: base de la estatua
    for (i = 0; i < cols.length; i++) {
      c = cols[i];
      if (x > c.x - FEET && x < c.x + c.w + FEET && y > c.y - 2 && y < c.y + c.h + 2) return true;
    }
    var L = ints();
    for (i = 0; i < L.length; i++) if (L[i].npc && Math.abs(x - L[i].x) < 15 && Math.abs(y - L[i].y) < 9) return true;
    return false;
  }
  function move(dt) {
    var ix = (inp.held('KeyD', 'ArrowRight') ? 1 : 0) - (inp.held('KeyA', 'ArrowLeft') ? 1 : 0);
    var iy = (inp.held('KeyS', 'ArrowDown') ? 1 : 0) - (inp.held('KeyW', 'ArrowUp') ? 1 : 0);
    if (inp.joy && inp.joy.active) { ix += inp.joy.x; iy += inp.joy.y; }
    var l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    if (ISO) { moveIso(dt, ix, iy, l); return; }
    M.moving = l > 0.12;
    if (!M.moving) return;
    if (ix) M.dir = ix > 0 ? 1 : -1;
    if (smithBusy > 0) smithBusy -= dt;
    var s = SPEED * dt / 1000, nx = M.x + ix * s, ny = M.y + iy * s;
    if (!blocked(nx, M.y)) M.x = nx;
    if (!blocked(M.x, ny)) M.y = ny;
    M.t += dt;
  }
  // ------------------------------------------------------------- Fase 1 (aldea nueva): joystick/teclado en dirección de PANTALLA y "toca para ir" con ruta A*
  var route = null, tapMark = null;   // route: { pts: [{x, y}], goal: interactuable o null, stuck: ms }
  function isoCtx() { return { statue: statueOn(), npcs: NO().map(npcPos), mx: M.x, my: M.y }; }
  function moveIso(dt, ix, iy, l) {
    var s = SPEED * dt / 1000, dx = 0, dy = 0;
    if (l > 0.12) { route = null; viaJoy = true; var d = IV.dirToWorld(ix, iy), k = Math.min(1, l); dx = d.x * k; dy = d.y * k; }   // cualquier entrada cancela la ruta
    else if (route) {
      var wp = route.pts[0];
      if (!wp) { arrive(); return; }
      var ex = wp.x - M.x, ey = wp.y - M.y, dd = Math.hypot(ex, ey);
      if (dd <= s) { if (!blocked(wp.x, wp.y)) { M.x = wp.x; M.y = wp.y; } route.pts.shift(); M.moving = true; M.t += dt; if (!route.pts.length) arrive(); return; }
      dx = ex / dd; dy = ey / dd;
    }
    M.moving = !!(dx || dy);
    if (!M.moving) return;
    var sxd = IV.P.a * dx + IV.P.b * dy; if (Math.abs(sxd) > 0.05) M.dir = sxd > 0 ? 1 : -1;
    if (smithBusy > 0) smithBusy -= dt;
    var ox = M.x, oy = M.y, nx = M.x + dx * s, ny = M.y + dy * s;
    if (!blocked(nx, M.y)) M.x = nx;
    if (!blocked(M.x, ny)) M.y = ny;
    M.t += dt;
    if (route) {   // atascado (un NPC en medio, un destino inalcanzable): a los 400 ms se abandona la ruta (UX C5: nunca más de 1 s)
      if (Math.hypot(M.x - ox, M.y - oy) < s * 0.25) { route.stuck += dt; if (route.stuck > 400) arrive(); } else route.stuck = 0;
    }
  }
  function arrive() {
    var r = route; route = null; M.moving = false;
    if (r && r.goal && Math.hypot(r.goal.x - M.x, r.goal.y - M.y) <= RANGE + 12) talk(r.goal);   // tocar a alguien = ir y hablar (UX 2.3)
  }
  function goTo(it) {
    viaJoy = false;
    if (Math.hypot(it.x - M.x, it.y - M.y) < RANGE) { route = null; M.moving = false; talk(it); return; }
    var p = IV.path(M.x, M.y, it.x, it.y + 34, blocked); route = { pts: p.pts, goal: it, stuck: 0 }; tapMark = { x: it.x, y: it.y + 34, t: 0 };
  }
  function hitRect(it) {   // zona de toque en pantalla (lienzo): 96x96 sobre el sprite y, si tiene edificio, también su caja
    var p = IV.toScreen(it.x, it.y), r = { x: p.x - 48, y: p.y - 88, w: 96, h: 96 }, b = IV.buildingOf(it.id);
    if (b) { var q = IV.buildingRect(b), x0 = Math.min(r.x, q.x), y0 = Math.min(r.y, q.y); r = { x: x0, y: y0, w: Math.max(r.x + r.w, q.x + q.w) - x0, h: Math.max(r.y + r.h, q.y + q.h) - y0 }; }
    return r;
  }
  // Zona de toque (lienzo) de una parcela: la anunciada (cartel + solar) o una abierta (96x96 sobre su centro). Las bloqueadas que esperan en cola no se tocan.
  function plotHit(p) {
    var st = IV.plotState(p), an = IV.announced();
    if (st === 0) {
      if (!an || an.id !== p.id) return null;
      var q = [IV.toScreen(p.r[0], p.r[1]), IV.toScreen(p.r[2], p.r[1]), IV.toScreen(p.r[2], p.r[3]), IV.toScreen(p.r[0], p.r[3])], sg = IV.toScreen((p.r[0] + p.r[2]) / 2, p.r[3] + 6);
      var x0 = Math.min(sg.x - 48, q[0].x, q[3].x), x1 = Math.max(sg.x + 48, q[1].x, q[2].x), y0 = Math.min(sg.y - 96, q[0].y), y1 = Math.max(sg.y + 8, q[2].y);
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    var a = IV.plotAnchor(p, st), s = IV.toScreen(a.x, a.y); return { x: s.x - 48, y: s.y - 88, w: 96, h: 96 };
  }
  // Lo que hay bajo un punto del lienzo (sx, sy): { it, r } (personaje, objeto o edificio abierto), { plot, r } o null. Es lo que usan el toque y la pulsación larga.
  function thingAt(sx, sy) {
    var L = ints(), best = null, bd = 1e9, out = null;
    L.forEach(function (it) { var r = hitRect(it); if (sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h) { var d = Math.hypot(sx - IV.toScreen(it.x, it.y).x, sy - (IV.toScreen(it.x, it.y).y - 40)); if (d < bd) { bd = d; best = { it: it, r: r }; } } });
    if (best) return best;
    G.AldeaMap.plots.forEach(function (p) { var r = !out && plotHit(p); if (r && sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h) out = { plot: p, r: r }; });
    return out;
  }
  function tapWorld(m) {
    var sx = m.x + (G.colOX || 0), sy = m.y, h = thingAt(sx, sy);
    if (h && h.it) { goTo(h.it); return h.it.id; }
    if (h && h.plot) { route = null; M.moving = false; openCard(h.plot); return 'parcela:' + h.plot.id; }   // UX 3.2: la ficha se abre al momento, sin caminar
    viaJoy = false;
    var w = IV.toWorld(sx, sy), p = IV.path(M.x, M.y, w.x, w.y, blocked);
    route = p.pts.length ? { pts: p.pts, goal: null, stuck: 0 } : null; tapMark = { x: w.x, y: w.y, t: 0 };
    return 'suelo';
  }
  A.tapWorld = function (x, y) { if (!ISO) return null; return tapWorld({ x: x, y: y }); };   // pruebas: toque en coordenadas de columna
  // ------------------------------------------------------------- UX pendiente: pulsación larga, ficha de parcela, mano de Lanudo y latido de PORTAL (solo la aldea nueva)
  var STATUS = { grum: 'Mejoras del árbol', vesper: 'Encargos y cacerías', rufo: 'Compra y venta', ulalume: 'Cartas y mazos', castana: 'Un plato por salida', carapa: 'Armaduras', lanudo: 'Consejos y logros', estatua: 'Seis llamas del Hogar' };
  function statusOf(it) {
    if (it.id === 'portal') return portalSub(null);
    var k = markKind(it.id), n = markCount(it.id), base = STATUS[it.id] || '';
    if (it.id === 'grum' && n) return n + ' mejora' + (n > 1 ? 's' : '') + ' lista' + (n > 1 ? 's' : '');
    if (it.id === 'carapa' && n) return n + ' pieza' + (n > 1 ? 's' : '') + ' lista' + (n > 1 ? 's' : '');
    if (it.id === 'vesper' && k === 'green') return 'Encargo listo para cobrar';
    return base + (k === 'green' ? ' · Listo' : k === 'gold' ? ' · Nuevo' : '');
  }
  function plotReq(p) { var st = IV.plotState(p); return st === 0 ? 'Vence ' + BOSS_A[p.boss] + ' (0/1)' : 'Abierta al vencer ' + BOSS_A[p.boss] + ' (1/1)'; }
  var PLOT_ST = ['Bloqueada', 'En obras', 'Terminada'];
  // Rótulo de pulsación larga: nombre y estado de lo que hay bajo el dedo (sin ejecutar su acción). r en lienzo.
  function lpThing(sx, sy) {
    var h = thingAt(sx, sy); if (!h) return null;
    if (h.it) return { id: h.it.id, name: h.it.id === 'portal' || h.it.id === 'estatua' || h.it.id === 'lanudo' ? PLACE[h.it.id] : PLACE[h.it.id] + ' · ' + npcName(h.it.id), st: statusOf(h.it), r: h.r };
    var stt = IV.plotState(h.plot); return { id: 'plot_' + h.plot.id, name: h.plot.name, st: stt === 0 ? 'Se abre al vencer ' + BOSS_A[h.plot.boss] : PLOT_ST[stt], r: h.r };
  }
  // ¿hay algo bajo (x, y) del lienzo con lo que una pulsación larga tenga efecto? (main.js lo pregunta al soltar: entonces no cuenta como toque)
  A.lpAt = function (x, y) {
    if (!ISO || mode !== 'walk' || D.active() || fade || lug || card) return false;
    return G.column(null, function () { layoutHud(); return !onHud({ x: x - (G.colOX || 0), y: y }) && !!thingAt(x, y); });
  };
  function updateHold() {
    var h = inp.hold && inp.hold(); lp = null;
    if (!h || h.ms < LP_MS || lug || card || onHud({ x: h.x - (G.colOX || 0), y: h.y })) return;
    lp = lpThing(h.x, h.y);
  }
  function openCard(p) { card = { id: p.id }; lp = null; G.sfx('flip', { vol: 0.5 }); }
  function cardRect() { var ca = G.colAnchor(); return { x: Math.round((ca.L + ca.R) / 2 - 280), y: Math.round(G.H / 2 - 120), w: 560, h: 240 }; }
  function cardBtn() { var R = cardRect(); return { x: R.x + R.w / 2 - 100, y: R.y + 160, w: 200, h: 66 }; }
  function cardUpdate(click, m) {
    if (inp.hit('Escape', 'Enter', 'KeyE', 'Tab')) { card = null; return; }
    if (click && (U.inR(cardBtn(), m) || !U.inR(cardRect(), m))) { card = null; G.sfx('flip', { vol: 0.3 }); }
  }
  A.card = function () { if (!card) return null; var p = G.AldeaMap.plots.filter(function (q) { return q.id === card.id; })[0]; return { id: card.id, name: p.name, state: IV.plotState(p), req: plotReq(p), rect: cardRect(), btn: cardBtn() }; };
  A.closeCard = function () { card = null; };
  A.openCard = function (id) { var p = ISO && G.AldeaMap.plots.filter(function (q) { return q.id === id; })[0]; if (p) openCard(p); };
  function handOn() { return ISO && !guideV().hand && !!(G.Fte && G.Fte.lanudoWelcome()) && NO().indexOf('lanudo') >= 0 && mode === 'walk' && !D.active() && !lug && !card && !lp && !fade; }
  function pulseVis() { return ISO && pulse.on && pulse.idle >= PULSE_IDLE && mode === 'walk' && !D.active() && !fade; }
  function updateGuide(dt, click) {
    if (!pulse.on) return;
    if (click || (inp.joy && inp.joy.active) || (inp.hold && inp.hold())) { pulse.idle = 0; pulse.t = 0; return; }
    pulse.idle += dt; if (pulse.idle >= PULSE_IDLE) { pulse.t += dt; if (pulse.t > PULSE_END) pulse.on = false; }   // 8 s quieto -> late 1 s de cada 4, cinco veces
  }
  A.guide = function () { return ISO ? { hand: handOn(), handDone: !!guideV().hand, pulse: pulseVis(), pulseOn: pulse.on, idle: pulse.idle, lp: lp ? { id: lp.id, name: lp.name, st: lp.st } : null } : null; };   // pruebas
  A.guideSet = function (o) { if (o && o.idle != null) pulse.idle = o.idle; if (o && o.t != null) pulse.t = o.t; };   // pruebas: adelanta el reloj de la guía
  A.thingAt = function (sx, sy) { if (!ISO) return null; var h = thingAt(sx, sy); return h ? { id: h.it ? h.it.id : 'plot_' + h.plot.id, r: h.r } : null; };   // pruebas
  A.route = function () { return route ? { pts: route.pts.slice(), goal: route.goal && route.goal.id } : null; };

  // ------------------------------------------------------------- Botones de pantalla
  var R_TALK = { x: 850, y: 430, w: 96, h: 96 }, R_PORTAL = { x: 12, y: 462, w: 120, h: 66 }, R_MENU = { x: 882, y: 6, w: 66, h: 66 };
  // T-F1-08 fase 3: botones de la aldea de 66 (44 px reales a 740x360) anclados a los bordes seguros del LIENZO (con la pantalla ancha la aldea se pinta a todo
  // el ancho: ver Assets.drawVillageSides). Coordenadas de la columna (G.colAnchor); se recolocan en cada paso y dibujo.
  function layoutHud() {
    var ca = G.colAnchor(); R_MENU.x = ca.R - 66; R_MENU.y = Math.max(4, ca.T - 6);
    if (ISO) {   // Fase 3 (UX 2.4): PORTAL 180x96 abajo a la derecha, LUGARES 120x96 a su izquierda, HABLAR 96x96 encima de PORTAL; con mano izquierda, reflejados
      R_PORTAL.w = 180; R_PORTAL.h = 96; R_PORTAL.x = ca.R - 180; R_PORTAL.y = ca.B - 96;
      R_LUG.x = R_PORTAL.x - 12 - R_LUG.w; R_LUG.y = ca.B - 96;
      R_TALK.x = ca.R - 96; R_TALK.y = ca.B - 96 - 12 - 96;
      mirror(R_PORTAL); mirror(R_LUG); mirror(R_TALK);
      return ca;
    }
    R_PORTAL.x = ca.L; R_PORTAL.y = ca.B - 66; R_TALK.x = ca.R - 96; R_TALK.y = ca.B - 96; return ca;
  }
  A.hudRects = function () {   // pruebas
    layoutHud(); var o = { menu: R_MENU, portal: R_PORTAL, talk: R_TALK };
    if (ISO) { o.lugares = R_LUG; o.lugaresOn = lugOn(); o.tray = [0, 1, 2].map(function (i) { return trayRect(i); }); o.list = lugRect(); o.rows = lugRows().map(function (r, k) { return { id: r.id, off: !!r.off, r: rowRect(k) }; }); o.chips = A.isoChips(); o.edges = edgeR.slice(); }
    return o;
  };

  // ------------------------------------------------------------- Fase 3 (UX): HUD de una mano en la aldea nueva
  // Margen de cámara bajo el borde sur: con Marlo en el borde andable más al sur, sus pies quedan 20 lóg por encima de la fila de botones (riesgo de PLAN-ALDEA 3.2)
  function hudPadB() { var ca = G.colAnchor(), fy = IV.proj(0, G.AldeaMap.walk.y + G.AldeaMap.walk.h).y - (IV.P.H - G.H); return Math.max(0, Math.ceil(fy - (ca.B - 96 - 20))); }
  function trayRect(i) { var ca = G.colAnchor(); return mirror({ x: ca.R - TRAY_W, y: ca.B - 96 - 12 - TRAY_H - i * (TRAY_H + TRAY_GAP), w: TRAY_W, h: TRAY_H }); }   // opción 0 (la principal) abajo, junto al pulgar
  function isoChips() { var ca = G.colAnchor(), y = ca.B - 66; return { fire: mirror({ x: ca.L, y: y, w: 236, h: 66 }), reto: mirror({ x: ca.L + 244, y: y, w: 230, h: 66 }) }; }   // chips de racha y reto: donde estaba el PORTAL clásico (A.isoChips, solo la aldea nueva)
  function lugRect() { var ca = G.colAnchor(), y0 = ca.T + 76, y1 = ca.B - 96 - 12; return mirror({ x: ca.R - LUG_W, y: y0, w: LUG_W, h: y1 - y0 }); }
  function lugVis() { return Math.max(1, Math.floor(lugRect().h / ROW_H)); }
  function rowRect(k) { var R = lugRect(), j = k - (lug ? lug.scroll : 0); return j < 0 || j >= lugVis() ? null : { x: R.x, y: R.y + j * ROW_H, w: R.w, h: ROW_H }; }
  function lugOn() { return ISO && NO().length + (statueOn() ? 1 : 0) >= 2; }   // desde la 2.ª llegada de la cuenta nueva (más de dos lugares); antes no tiene sentido
  A.lugaresOn = lugOn;
  var PLACE = { portal: 'Portal', grum: 'Fragua', vesper: 'Tablón', rufo: 'Mercado', ulalume: 'Archivo', castana: 'Cocina', carapa: 'Taller', lanudo: 'Abuelo Lanudo', estatua: 'Estatua del Hogar' };
  var DIRECT = { grum: 'forge', vesper: 'vesper', rufo: 'rufo', ulalume: 'archive', castana: 'cook', carapa: 'armor' };   // fila de LUGARES -> panel principal, sin saludo (UX 2.6)
  var BOSS_A = { pastor: 'al Pastor', karceron: 'a Karceron', letea: 'a Letea', yarlak: 'a Yarlak', melaria: 'a Melaria', cenizar: 'a Cenizar' };
  // Marca de cada lugar (UX 3.4): 'green' = listo para cobrar o usar, 'gold' = nuevo o sin ver; manda la verde
  function markKind(id) {
    var Q = G.Quests, T = G.Tree, kind = null;
    if (id === 'grum') { if (T.availableCount() > 0 || Object.keys(G.Loot.affordable()).length) kind = 'green'; }
    else if (id === 'vesper') { var mk = Q.mark(); kind = mk === 'ready' ? 'green' : mk === 'new' || (G.Obj && G.Obj.unseen()) ? 'gold' : null; }
    else if (id === 'lanudo') { if (G.Ach.unseen().length) kind = 'gold'; }
    else if (id === 'castana') { if (G.Cook.anyAffordable()) kind = 'gold'; }
    else if (id === 'carapa') { if (!G.Save.data.flags.smithMet) kind = 'gold'; else if (G.Armor.readyCount() > 0) kind = 'green'; else if (G.Armor.newSets() > 0 || G.Armor.pedReadyCount() > 0) kind = 'gold'; }
    if (!kind && G.Fte && G.Fte.isNew(id)) kind = 'gold';
    return kind;
  }
  function markCount(id) { return id === 'grum' ? G.Tree.availableCount() : id === 'carapa' && G.Save.data.flags.smithMet ? G.Armor.readyCount() : 0; }
  function portalSub(c, maxW) {   // resumen de la salida: "Bosque · 9 min" (+ Peligro si es mayor que I); se acorta si no cabe
    var S = G.Save.data, b = G.Panels.effBiome(), nm = b.name.charAt(0) + b.name.slice(1).toLowerCase(), pl = G.Save.pelSel(b.bid), len = S.len || 9;
    var opts = [nm + ' · ' + len + ' min' + (pl > 1 ? ' · ' + G.Boss.ROMAN[pl] : ''), nm + ' · ' + len + ' min', nm + ' · ' + len + "'", nm];
    if (!c) return opts[0];
    c.save(); c.font = 'bold ' + G.MIN_UI + 'px "Courier New", monospace';
    for (var i = 0; i < opts.length - 1 && c.measureText(opts[i]).width > maxW; i++) { /* siguiente más corto */ }
    c.restore(); return opts[i];
  }
  function lugRows() {
    var out = [{ id: 'portal', name: 'Portal', st: portalSub(null), kind: null }], rest = [], rank = { green: 0, gold: 1 };
    NO().forEach(function (id) { var k = markKind(id), n = markCount(id); rest.push({ id: id, name: PLACE[id] + (id !== 'lanudo' ? ' · ' + npcName(id) : ''), kind: k, n: n, st: k === 'green' ? 'Listo' + (n ? ' · ' + n : '') : k === 'gold' ? 'Nuevo' : '', x: npcPos(id).x }); });
    if (statueOn()) rest.push({ id: 'estatua', name: PLACE.estatua, kind: null, st: '', x: STATUE.x });
    rest.sort(function (a, b) { var ra = a.kind ? rank[a.kind] : 2, rb = b.kind ? rank[b.kind] : 2; return ra - rb || a.x - b.x; });
    out = out.concat(rest);
    if (!(G.Fte && G.Fte.engaged())) {   // última fila, solo si existe: la próxima parcela (no se puede tocar; dice el requisito)
      var nx = G.AldeaMap.plots.filter(function (p) { return IV.plotState(p) === 0; }).sort(function (a, b) { return G.Save.BOSSES.indexOf(a.boss) - G.Save.BOSSES.indexOf(b.boss); })[0];
      if (nx) out.push({ id: 'plot_' + nx.id, name: 'Próximo: ' + nx.name, st: 'Vence ' + BOSS_A[nx.boss] + ' (0/1)', kind: null, off: true });
    }
    return out;
  }
  A.lugares = function () { return lugRows().map(function (r) { return { id: r.id, name: r.name, st: r.st, kind: r.kind, off: !!r.off }; }); };   // pruebas
  // PORTAL: fundido de 300 ms, Marlo ante el arco y el panel del Portal abierto (UX 2.4; salir a jugar = PORTAL + SALIR)
  function portalGo() {
    if (fade || mode !== 'walk') return;
    route = null; lug = null; M.moving = false; pulse.on = false;   // tocar PORTAL apaga el latido de la 1.ª llegada
    fade = { t: 0, dur: 300, done: false, fn: function () { var sp = Lay.spots.portalReturn; M.x = sp.x; M.y = sp.y; IV.snap(M.x, M.y); talk(portalIt()); } };
    G.sfx('whoosh', { vol: 0.4 });
  }
  function useDirect(it) {
    if (G.Fte && it.npc) G.Fte.met(it.id);
    if (it.id === 'carapa' && !G.Save.data.flags.smithMet) { startScene(); return; }
    var pn = DIRECT[it.id];
    if (!pn) { talk(it); return; }   // Portal, Lanudo y la estatua: su diálogo o panel de siempre
    if (it.id === 'grum') forgedVisit = false; if (it.id === 'carapa') smithVisit = false; if (it.id === 'vesper') G.Panels.vesperTab(0);
    openPanel(pn);
  }
  // Fila de LUGARES: fundido, Marlo en el punto de uso y se abre directamente el panel principal
  function goPlace(id) {
    var it = ints().filter(function (i) { return i.id === id; })[0]; if (!it || fade || mode !== 'walk') return;
    lug = null; route = null; M.moving = false;
    fade = { t: 0, dur: 300, done: false, fn: function () {
      var off = [[0, 34], [0, 50], [30, 34], [-30, 34], [40, 0], [-40, 0], [0, -30]], k;
      for (k = 0; k < off.length; k++) if (!blocked(it.x + off[k][0], it.y + off[k][1])) break;
      if (k < off.length) { M.x = it.x + off[k][0]; M.y = it.y + off[k][1]; }
      IV.snap(M.x, M.y); useDirect(it);
    } };
    G.sfx('whoosh', { vol: 0.4 });
  }
  A.goPlace = function (id) { if (ISO) goPlace(id); };
  function talkBtnOn(tg) { return !!(tg && viaJoy && tg.id !== 'portal'); }   // HABLAR solo si llegó con el joystick (al tocar, ya se abrió solo)
  function onHud(m) {
    var L = [R_PORTAL, R_MENU]; if (lugOn()) L.push(R_LUG);
    if (talkBtnOn(target())) L.push(R_TALK);
    if (G.RetoUI && G.RetoUI.chipsOn()) { var cr = G.RetoUI.chipRects(); L.push(cr.fire, cr.reto); var bb = G.RetoUI.portalBubble(); if (bb) L.push(bb); }
    L = L.concat(edgeR);
    for (var i = 0; i < L.length; i++) if (U.inR(L[i], m)) return true;
    return false;
  }
  // Joystick (main.js): en la aldea nueva nace en cualquier parte libre, no solo en la mitad izquierda. p en coordenadas de lienzo.
  function joyAt(p) { if (!A.joyOK() || lug || card) return false; return G.column(null, function () { layoutHud(); return !onHud({ x: p.x - (G.colOX || 0), y: p.y }); }); }   // A.joyAt (solo la aldea nueva; en la postal, null = mitad izquierda)
  function isoInput(click, m, tg) {
    if (lug) { lugUpdate(click, m); return; }
    if (inp.hit('Tab')) portalGo();
    else if (inp.hit('Escape') || (click && U.inR(R_MENU, m))) openPanel('menu');
    else if (click && U.inR(R_PORTAL, m)) portalGo();
    else if (lugOn() && (inp.hit('KeyL') || (click && U.inR(R_LUG, m)))) { lug = { scroll: 0, acc: 0 }; G.sfx('flip', { vol: 0.4 }); }
    else if (click && G.RetoUI && G.RetoUI.aldeaClick(m)) { M.moving = false; route = null; }
    else if ((inp.hit('KeyE', 'Enter') && tg) || (click && talkBtnOn(tg) && U.inR(R_TALK, m))) { M.moving = false; route = null; talk(tg); }
    else if (click && edgeR.some(function (e) { if (!U.inR(e, m)) return false; var it = ints().filter(function (i) { return i.id === e.id; })[0]; if (it) goTo(it); return true; })) { /* flecha de borde: ir hacia ese lugar */ }
    else if (click) tapWorld(m);   // tocar el suelo lleva a Marlo; tocar a alguien (o su edificio) lo lleva y abre su diálogo
  }
  function lugUpdate(click, m) {
    var rows = lugRows(), vis = lugVis();
    lug.acc -= inp.dragY || 0;   // arrastre vertical: desplaza la lista (filas de 66)
    while (lug.acc > ROW_H / 2) { lug.scroll++; lug.acc -= ROW_H; } while (lug.acc < -ROW_H / 2) { lug.scroll--; lug.acc += ROW_H; }
    lug.scroll = G.clamp(lug.scroll, 0, Math.max(0, rows.length - vis));
    if (inp.hit('Escape', 'KeyL', 'Tab')) { lug = null; return; }
    if (!click) return;
    if (U.inR(R_LUG, m)) { lug = null; G.sfx('flip', { vol: 0.3 }); return; }
    for (var k = 0; k < rows.length; k++) { var r = rowRect(k); if (r && U.inR(r, m)) { if (!rows[k].off) goPlace(rows[k].id); return; } }
    if (!U.inR(lugRect(), m)) lug = null;   // tocar fuera la cierra
  }

  A.update = function (dt) {
    time += dt;
    if (toastT > 0) { toastT -= dt; if (toastT <= 0 && toastQ.length) { toast = toastQ.shift(); toastT = 3200; } }
    if (react) { react.t += dt; if (react.t > 9000) react = null; }
    if (bark) { bark.t += dt; if (bark.t > 3400) bark = null; }
    var m = inp.mouse, click = inp.hit('Mouse0');
    if (fade) {
      fade.t += dt;
      if (!fade.done && fade.t >= fade.dur / 2) { fade.done = true; fade.fn(); }
      if (fade.t >= fade.dur) fade = null;
      return;
    }
    if (D.active()) { D.update(dt); return; }
    if (mode === 'panel') {
      if (G.Panels.update(dt)) { closePanel(); }
      return;
    }
    // modo caminar
    layoutHud(); syncOrder();
    if (ISO && card) { lp = null; cardUpdate(click, m); return; }   // la ficha de parcela se cierra con VALE, tocando fuera o Esc
    if (!sceneDone && !G.Save.data.flags.smithMet && G.Armor.smithOn() && !fade && (!ISO || Math.hypot(npcPos('carapa').x - M.x, npcPos('carapa').y - M.y) < 150)) { if (ISO) { route = null; M.moving = false; } startScene(); return; }   // Fase 3: en la aldea nueva, solo al acercarse al taller
    var pc = npcPos('carapa'); if (NPC_ORDER.indexOf('carapa') >= 0 && Math.hypot(pc.x - M.x, pc.y - M.y) < 170 && time - (A._amb || -9999) > 1800) { A._amb = time; if (G.Armor) G.Armor.snd('amb'); }
    move(dt);
    if (ISO) {
      if (tapMark) { tapMark.t += dt; if (tapMark.t > 400) tapMark = null; }
      if (mode === 'walk' && !D.active()) {
        IV.follow(dt, M.x, M.y, !!(G.Cine && G.Cine.cfg().calm));
        var vp = IV.visit(M.x, M.y); if (vp) { flash('Obra terminada: ' + vp.name + '.'); IV.sync(isoCtx()); G.Save.save(); }   // parcela en obras -> terminada al acercarse
      }
      if (mode !== 'walk' || D.active()) return;
      updateGuide(dt, click); updateHold();
    }
    updateBarks();
    var tg = target();
    if (ISO) { isoInput(click, m, tg); return; }
    if (inp.hit('Tab')) toPortal();
    else if (inp.hit('Escape') || (click && U.inR(R_MENU, m))) openPanel('menu');
    else if (click && U.inR(R_PORTAL, m)) toPortal();
    else if (click && G.RetoUI && G.RetoUI.aldeaClick(m)) { M.moving = false; }   // v10: chips de la racha y del reto
    else if ((inp.hit('KeyE', 'Enter') && tg) || (click && tg && U.inR(R_TALK, m))) { M.moving = false; route = null; talk(tg); }
    else if (ISO && click) tapWorld(m);   // Fase 1: tocar el suelo lleva a Marlo; tocar a alguien (o su edificio) lo lleva y abre su diálogo
  };
  // Ladridos: al acercarte a un NPC dice una frase corta si tiene algo que contarte (máx. 1 cada 25 s por NPC)
  function barkFor(id) {
    var S = G.Save.data, Q = G.Quests, T = G.Tree;
    if (id === 'grum') return T.availableCount() > 0 ? '¡Hay hierro listo para ti!' : null;
    if (id === 'vesper') return Q.isReady() ? '¡Eso lo tengo que cobrar!' : Q.mark() === 'new' ? 'El Tablón tiene encargos nuevos.' : G.Obj && G.Obj.unseen() ? G.Obj.t('vesper') : null;
    if (id === 'rufo') return (S.shop.trade || 0) < G.Loot.TRADE.cupo && totalParts() > 12 ? '¡Precio de amigo, siempre!' : null;
    if (id === 'ulalume') return S.runs > 0 && !S.loadouts.some(Boolean) ? '¿Guardamos un mazo?' : null;
    if (id === 'castana') return G.Cook.anyAffordable() ? '¡Ven a comer algo, mapachito!' : null;
    if (id === 'lanudo') return G.Ach.unseen().length ? '¡Tengo una memoria nueva!' : null;
    if (id === 'carapa') { var rc = G.Armor.readyCount(); return rc > 0 ? 'Tengo ' + rc + ' pieza' + (rc > 1 ? 's' : '') + ' lista' + (rc > 1 ? 's' : '') + '.' : null; }
    return null;
  }
  function updateBarks() {
    if (D.active()) return;
    NO().forEach(function (id) {
      var p = npcPos(id), d = Math.hypot(p.x - M.x, p.y - M.y);
      if (d > 170) near[id] = false;
      else if (d < 110 && !near[id]) {
        near[id] = true;
        if (!bark && time - (barkAt[id] || -99999) > 25000) { var t = barkFor(id); if (t) { bark = { id: id, text: t, t: 0 }; barkAt[id] = time; } }
      }
    });
  }
  function drawBark(c) {
    if (!bark || D.active() || mode === 'panel' || (ISO && (lug || card || lp))) return;
    // PLAN-ALDEA A1: letra G.MIN_UI (17, antes 12 a mano) y por G.txt (lo ve el auditor de texto); la burbuja crece en proporción y las frases largas van en 2 líneas.
    // El borde inferior de la burbuja y el pico quedan donde estaban (p.y - 106).
    var p = scr(npcPos(bark.id)), FS = G.MIN_UI || 17, LH = FS + 6, a = bark.t < 250 ? bark.t / 250 : bark.t > 3000 ? (3400 - bark.t) / 400 : 1;
    c.save(); c.globalAlpha = G.clamp(a, 0, 1); c.font = 'bold ' + FS + 'px "Courier New", monospace';
    var lines = barkLines(c, bark.text), tw = 0, i;
    for (i = 0; i < lines.length; i++) tw = Math.max(tw, c.measureText(lines[i]).width);
    tw = Math.ceil(tw) + 24;
    var bh = lines.length * LH + 12, bot = p.y - 106 - (ISO && calmOn() ? 0 : Math.sin(bark.t / 300) * 2), by = bot - bh, bx = G.clamp(p.x - tw / 2, 6, G.W - tw - 6);
    if (ISO && (by < topLimit() || p.x < -(G.colOX || 0) || p.x > (G.colW || G.W) - (G.colOX || 0) || bot > G.H - 80)) { c.restore(); return; }   // Fase 1: NPC fuera de cuadro o bajo el HUD: sin ladrido
    c.fillStyle = '#fff6df'; c.strokeStyle = '#2a1d3a'; c.lineWidth = 3; D.rr(c, bx, by, tw, bh, 10); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(p.x - 7, bot - 1); c.lineTo(p.x, bot + 9); c.lineTo(p.x + 7, bot - 1); c.closePath(); c.fillStyle = '#fff6df'; c.fill(); c.stroke();
    c.strokeStyle = '#fff6df'; c.lineWidth = 4; c.beginPath(); c.moveTo(p.x - 5, bot - 1); c.lineTo(p.x + 5, bot - 1); c.stroke();
    for (i = 0; i < lines.length; i++) G.txt(c, lines[i], bx + tw / 2, by + 6 + LH / 2 + i * LH, FS, '#2a1d3a', 'center', '#fff6df');
    c.restore();
  }
  function barkLines(c, s) {   // una línea si cabe en ~340 lóg; si no, se parte en el espacio que deja las dos mitades más parejas
    if (c.measureText(s).width <= 340) return [s];
    var w = s.split(' '), best = null, bw = 1e9, k;
    for (k = 1; k < w.length; k++) { var l1 = w.slice(0, k).join(' '), l2 = w.slice(k).join(' '), m = Math.max(c.measureText(l1).width, c.measureText(l2).width); if (m < bw) { bw = m; best = [l1, l2]; } }
    return best || [s];
  }
  // Emotes al volver de una expedición (corazón, '!', '?', nota, '...', moneda, destello, gota): frames de Assets 'emote'
  var EMO_WIN = { carapa: 0, grum: 0, vesper: 3, rufo: 5, ulalume: 6, lanudo: 0, castana: 0 }, EMO_LOSS = { carapa: 4, grum: 4, vesper: 2, rufo: 5, ulalume: 4, lanudo: 7, castana: 2 };
  function drawEmotes(c, now) {
    if (!react || mode === 'panel' || D.active()) return;
    NO().forEach(function (id) {
      var fr = react.won ? EMO_WIN[id] : EMO_LOSS[id];
      if (id === 'grum' && react.won && G.Tree.availableCount() > 0) fr = 1;
      if (id === 'vesper' && G.Quests.isReady()) fr = 1;
      var stagger = NPC_ORDER.indexOf(id) * 220, u = react.t - stagger; if (u < 0 || u > 5200) return;
      var p = scr(npcPos(id)), a = u < 200 ? u / 200 : u > 4600 ? (5200 - u) / 600 : 1, by = ISO && calmOn() ? -10 : Math.sin(now / 250 + p.x) * 3 - Math.min(10, u / 40);
      var cv = null; try { cv = Assets.sprite('emote', fr); } catch (e) { cv = null; }
      c.save(); c.globalAlpha = G.clamp(a, 0, 1);
      if (cv) c.drawImage(cv, Math.round(p.x + 22), Math.round(p.y - 106 + by));
      else { c.fillStyle = '#fff6df'; c.beginPath(); c.arc(p.x + 36, p.y - 92 + by, 11, 0, 6.283); c.fill(); G.txt(c, ['♥', '!', '?', '♪', '...', '$', '*', '~'][fr] || '!', p.x + 36, p.y - 91 + by, 13, '#2a1d3a', 'center', 'rgba(0,0,0,0)'); }
      c.restore();
    });
  }

  function closePanel() {
    var was = panel; panel = null; mode = 'walk'; G.Panels.closeAll();
    if (ISO && was === 'armor' && smithVisit) { smithVisit = false; sayBark('carapa', 'Costura doble. Aguantará lo que tú no.'); return; }   // Fase 3: ladridos que no bloquean
    if (ISO && was === 'forge' && forgedVisit) { forgedVisit = false; sayBark('grum', 'Eso aguantará.'); return; }
    if (was === 'armor' && smithVisit) { smithVisit = false; var ci = ints().filter(function (i) { return i.id === 'carapa'; })[0]; if (ci) { var cw = who(ci, '#3a7a86'); cw.voice = true; D.say(cw, ['Costura doble. Aguantará lo que tú no.']); } }
    if (was === 'forge' && forgedVisit) { forgedVisit = false; var it = ints()[0]; D.say(who(it), ['Eso aguantará.']); }
  }

  // ------------------------------------------------------------- Dibujo
  function anim(name, an, t) { try { return Assets.animFrame(name, an, t); } catch (e) { return null; } }
  function drawMarlo(c) {
    var t = M.t, cv;
    try { cv = Assets.sprite('player', M.moving ? 'walk:' + Math.floor(t / 80) : 'idle:' + Math.floor(time / 166)); } catch (e) { cv = null; }
    var bob = M.moving ? Math.abs(Math.sin(t / 90)) * -3 : 0, K = 1.3;   // Marlo se dibuja a x1,3 para que case con los NPC (80x84)
    try { var sh = Assets.sprite('shadow', 0); c.save(); c.globalAlpha = 0.6; c.drawImage(sh, Math.round(M.x - sh.width * K / 2), Math.round(M.y - sh.height * K / 2), sh.width * K, sh.height * K); c.restore(); } catch (e) { /* sin sombra */ }
    c.save(); c.translate(Math.round(M.x), Math.round(M.y - 14 * K + bob));
    c.scale(M.dir < 0 ? -K : K, K);
    if (cv) c.drawImage(cv, -cv.width / 2, -cv.height / 2);
    else { c.fillStyle = '#e8dcc0'; c.beginPath(); c.arc(0, 0, 12, 0, 6.283); c.fill(); }
    if (statueOn()) { try { var gh = c.createRadialGradient(-8, -6, 1, -8, -6, 16); gh.addColorStop(0, 'rgba(255,190,90,' + (0.5 + 0.2 * Math.sin(time / 260)) + ')'); gh.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = gh; c.fillRect(-26, -22, 36, 36); } catch (eH) { /* halo */ } }   // la brasa mansa de la bufanda, visible tras el final
    try {   // v8.1: Marlo vestido con el casco y el peto equipados (assets_armor2.js)
      if (window.Assets && Assets.drawMarloArmor && G.Armor && !G.Armor.OFF) {
        var eqd = G.Save.data.armor.equipped, mp = [eqd[0], eqd[1]].map(function (id) { var p = id && G.ArmorData.piece(id); return p && p.set !== 'mini' ? SET_ART[p.set] : null; });
        if (mp[0] || mp[1]) Assets.drawMarloArmor(c, 0, 0, time, { equip: { yelmo: mp[0], peto: mp[1] }, anim: M.moving ? 'walk' : 'idle', scale: 1 });
      }
    } catch (eM) { /* arte opcional */ }
    c.restore();
  }

  function drawFallback(c, now) {
    var g = c.createLinearGradient(0, 0, 0, 290); g.addColorStop(0, A.timeMode === 'ocaso' ? '#6a3a5a' : '#6aa8d8'); g.addColorStop(1, A.timeMode === 'ocaso' ? '#e89a5a' : '#bfe3f0');
    c.fillStyle = g; c.fillRect(0, 0, G.W, 290);
    c.fillStyle = '#2f5a30'; c.fillRect(0, 280, G.W, G.H - 280);
    c.fillStyle = '#8a6a3a'; c.fillRect(0, 350, G.W, 70);
    var B = [['HERRERÍA', 130, '#7a4a3a'], ['TABLÓN', 300, '#6a5a3a'], ['CARPA', 560, '#9a4a6a'], ['ARCHIVO', 780, '#5a4a8a'], ['PORTAL', 900, '#4a5a6a']];
    B.forEach(function (b) { c.fillStyle = b[2]; c.fillRect(b[1] - 50, 180, 100, 112); c.fillStyle = '#2a1d1a'; c.fillRect(b[1] - 12, 250, 24, 42); G.txt(c, b[0], b[1], 196, 12, '#fff', 'center'); });
    c.fillStyle = '#ff8a2a'; c.beginPath(); c.arc(480, 388, 12 + Math.sin(now / 90) * 2, 0, 6.283); c.fill();
    c.fillStyle = '#7a5a30'; c.fillRect(600, 384, 100, 28); G.txt(c, 'CARRO', 650, 398, 10, '#fff', 'center');
    NO().forEach(function (id) { var p = npcPos(id); c.fillStyle = COL[id]; c.beginPath(); c.ellipse(p.x, p.y - 22, 16, 24, 0, 0, 6.283); c.fill(); c.strokeStyle = '#120c1a'; c.lineWidth = 3; c.stroke(); });
  }

  function npcOverrides(tg) {
    var o = {}, dlg = D.active();
    NO().forEach(function (id) {
      var p = npcPos(id), d = Math.hypot(p.x - M.x, p.y - M.y), ov = null;
      if (d < 120) { ov = { flip: M.x < p.x }; if (id === 'lanudo') ov.flip = M.x < p.x; }
      if (id === 'carapa' && !npcDrawn()) { /* el placeholder no usa overrides */ }
      if (dlg && tg && tg.id === id) { ov = ov || {}; ov.anim = 'talk'; }
      else if (react && react.won && react.t < 5200 && react.t > NPC_ORDER.indexOf(id) * 220 && (id === 'grum' || id === 'castana' || id === 'lanudo' || id === 'ulalume')) { ov = ov || {}; ov.anim = 'happy'; }   // celebran tu victoria
      if (ov) o[id] = ov;
    });
    NPC_ORDER.forEach(function (id) { if (G.Fte && !G.Fte.npcVisible(id)) o[id] = { hidden: true }; });
    if (NPC_ORDER.indexOf('carapa') < 0) o.carapa = { hidden: true };   // antes de que llegue la Armera no se dibuja
    return o;
  }
  function npcDrawn() { return !!(window.Assets && Assets.drawWorkshop); }   // con assets_armor.js el taller entero (toldo, Carapa, maniquí) es un actor de drawVillage
  var SET_ART = { aldeano: 'aldeano', esquila: 'pastor', carcelero: 'karceron', escama: 'letea', glacial: 'yarlak', jalea: 'melaria', brasa: 'cenizar' };
  function workshopActor(now) {
    var eq = {}, ids = ['yelmo', 'peto', 'grebas', 'talisman'], A_ = G.Armor, open = NPC_ORDER.indexOf('carapa') >= 0;
    try { G.Save.data.armor.equipped.forEach(function (id, i) { var p = id && G.ArmorData.piece(id); eq[ids[i]] = p && p.set !== 'mini' ? { set: SET_ART[p.set] || 'aldeano', ref: Math.max(0, A_.baseRef(id)) } : null; }); } catch (e) { /* sin equipo */ }
    var talk = D.active() && A.lastTarget && A.lastTarget.id === 'carapa', cp = ISO ? npcPos('carapa') : { x: 262, y: 452 };   // Fase 1: en el mapa nuevo, sus pies (s = punto en pantalla; el arte es de la postal y se traslada)
    return { x: cp.x, y: cp.y, tint: [-102, -162, 204, 174], tintId: 'taller', draw: function (c, s) { try { if (s) c.translate(Math.round(s.x) - 262, Math.round(s.y) - 452); Assets.drawWorkshop(c, now, { open: open, carapa: open ? (talk ? { anim: 'talk', flip: M.x < cp.x } : { flip: Math.hypot(cp.x - M.x, cp.y - M.y) < 120 && M.x < cp.x }) : false, equip: eq, hammer: open && smithBusy > 0 }); } catch (e2) { /* arte */ } } };
  }
  var smithBusy = 0;
  // Sin el arte de assets_armor.js: toldo y armadilla de relleno (solo formas, para poder jugar)
  function drawCarapaFallback(c, now) {
    if (NPC_ORDER.indexOf('carapa') < 0 || npcDrawn()) return;
    var p = npcPos('carapa'), bob = Math.sin(now / 400) * 1.5;
    c.save(); c.strokeStyle = '#1b1124'; c.lineWidth = 3;
    c.fillStyle = '#e8dcb0'; c.fillRect(p.x - 46, p.y - 92, 92, 10); c.strokeRect(p.x - 46, p.y - 92, 92, 10);
    c.fillStyle = '#3a7a86'; for (var i = 0; i < 4; i++) c.fillRect(p.x - 46 + i * 23, p.y - 82, 11, 8);
    c.fillStyle = '#3a7a86'; c.beginPath(); c.ellipse(p.x, p.y - 20 + bob, 17, 22, 0, 0, 6.283); c.fill(); c.stroke();
    c.fillStyle = '#e8dcb0'; for (var j = 0; j < 3; j++) c.fillRect(p.x - 12, p.y - 32 + j * 9 + bob, 24, 3);
    c.beginPath(); c.arc(p.x + 8, p.y - 38 + bob, 8, 0, 6.283); c.fillStyle = '#6aa0a8'; c.fill(); c.stroke();
    c.restore(); G.txt(c, 'Carapa', p.x, p.y + 12, 11, '#e8dcb0', 'center');
  }

  // P6.5: brasero de la plaza (arde al vencer a Melaria). P7: tras vencer a Cenizar lo sustituye la estatua del Hogar (Assets.drawHearthStatue, assets_p7.js)
  function drawBrasero(c, now) {
    var k = G.Save.data.bossKills; if (!k.melaria) return;
    if (statueOn() && window.Assets && Assets.drawHearthStatue) { Assets.drawHearthStatue(c, STATUE.x, STATUE.y, now, { lit: G.Save.FIVE.filter(function (b) { return k[b] > 0; }).length, final: true }); return; }
    var x = STATUE.x, y = STATUE.y, fl = Math.sin(now / 90) * 3, done = (k.cenizar || 0) > 0;   // (790, 505) en la postal
    c.save(); c.strokeStyle = '#1b1124'; c.lineWidth = 3; c.fillStyle = '#4a4352';
    c.beginPath(); c.moveTo(x - 22, y - 14); c.lineTo(x + 22, y - 14); c.lineTo(x + 14, y + 4); c.lineTo(x - 14, y + 4); c.closePath(); c.fill(); c.stroke(); c.fillRect(x - 4, y + 4, 8, 14); c.strokeRect(x - 4, y + 4, 8, 14);
    var g = c.createRadialGradient(x, y - 22, 4, x, y - 22, done ? 120 : 80); g.addColorStop(0, 'rgba(255,190,90,0.45)'); g.addColorStop(1, 'rgba(255,106,26,0)'); c.fillStyle = g; c.fillRect(x - 130, y - 150, 260, 220);
    c.fillStyle = done ? '#fff2b0' : '#ff6a1a'; var h = done ? 46 : 34; c.beginPath(); c.moveTo(x - 15, y - 14); c.quadraticCurveTo(x - 6, y - 14 - h - fl, x, y - 22 - h - fl); c.quadraticCurveTo(x + 7, y - 14 - h * 0.6, x + 15, y - 14); c.closePath(); c.fill(); c.stroke();
    if (done) { c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(x + 46, y - 20, 9 + Math.sin(now / 200), 0, 6.283); c.fill(); c.stroke(); c.fillStyle = '#6a6078'; c.fillRect(x + 38, y - 10, 16, 12); c.strokeRect(x + 38, y - 10, 16, 12); }
    c.restore();
  }
  // v9 F3: mejoras acumulativas de la aldea. Arte: Assets.cine3.villageRebuild (assets_cine3.js) se usa; si no, esta capa sencilla sobre el decorado.
  // PLAN-ALDEA A0: cache: true -> las piezas fijas de las mejoras se copian ya dibujadas (assets_cine3.js, 'still'); lo animado sigue en vivo.
  function lamp(c, x, y, now, k) { c.fillStyle = '#1b1124'; c.fillRect(x - 1, y - 10, 2, 10); c.fillStyle = '#ffb347'; c.globalAlpha = 0.85 + 0.15 * Math.sin(now / 300 + k); c.beginPath(); c.arc(x, y + 3, 5, 0, 6.283); c.fill(); c.globalAlpha = 1; }
  function drawUpgrades(c, now, lv) {
    if (lv <= 0) return;
    try { var U3 = window.Assets && Assets.cine3 && Assets.cine3.villageRebuild; if (U3 && U3(c, lv, now, { cache: true, calm: !!(G.Cine && G.Cine.cfg().calm), fresh: Math.min(1, (now - lvAt) / 2500), time: A.timeMode === 'noche' ? 1 : A.timeMode === 'ocaso' ? 0.5 : 0 })) return; } catch (e) { /* reserva */ }
    var i, x;
    c.save(); c.lineWidth = 2; c.strokeStyle = '#1b1124';
    if (lv >= 1) {   // farolillos colgantes entre la fragua y la plaza
      c.beginPath(); c.moveTo(30, 238); c.quadraticCurveTo(170, 268, 300, 232); c.quadraticCurveTo(360, 252, 440, 244); c.stroke();
      for (i = 0; i < 9; i++) { x = 50 + i * 44; lamp(c, x, 244 + Math.sin(i * 0.7) * 10 + (i > 5 ? 4 : 0), now, i); }
    }
    if (lv >= 2) {   // vallado nuevo (remates dorados) y pila de leña
      for (i = 0; i < 17; i++) { c.fillStyle = '#d8a050'; c.fillRect(34 + i * 56 - 4, 480 + 4, 8, 4); }
      c.fillStyle = '#7a4a28'; for (i = 0; i < 4; i++) { c.fillRect(8, 470 + i * 7, 34, 6); c.strokeRect(8, 470 + i * 7, 34, 6); }
    }
    if (lv >= 3) {   // flores junto al vallado
      var cols = ['#ff7a9a', '#ffd24a', '#c090ff', '#7fe0d0'];
      for (i = 0; i < 24; i++) { c.fillStyle = cols[i % 4]; c.fillRect(20 + i * 39 + (i % 3) * 5, 498 + (i % 2) * 4, 5, 5); c.fillStyle = '#3a7a3a'; c.fillRect(22 + i * 39 + (i % 3) * 5, 503 + (i % 2) * 4, 2, 5); }
    }
    if (lv >= 4) {   // humo de las chimeneas
      [[100, 196], [715, 120]].forEach(function (h, q) { for (i = 0; i < 6; i++) { var u = ((now / 3200) + i / 6 + q * 0.3) % 1; c.fillStyle = 'rgba(200,190,210,' + (0.35 * (1 - u)) + ')'; c.beginPath(); c.arc(h[0] + Math.sin(u * 5 + i) * 10 + u * 14, h[1] - u * 90, 6 + u * 12, 0, 6.283); c.fill(); } });
    }
    if (lv >= 5) {   // banderines rojo-ámbar entre los árboles
      c.beginPath(); c.moveTo(330, 150); c.quadraticCurveTo(480, 190, 640, 150); c.stroke();
      for (i = 0; i < 12; i++) { x = 336 + i * 25; var yy = 150 + Math.sin(i / 11 * 3.14) * 22 + Math.sin(now / 400 + i) * 1.5; c.fillStyle = i % 2 ? '#c4301c' : '#ff9a3c'; c.beginPath(); c.moveTo(x - 7, yy); c.lineTo(x + 7, yy); c.lineTo(x, yy + 16); c.closePath(); c.fill(); }
    }
    if (lv >= 6) {   // amanecer: luz cálida desde la esquina y estandarte del Hogar
      c.globalCompositeOperation = 'lighter'; var g = c.createRadialGradient(0, 0, 40, 0, 0, 620); g.addColorStop(0, 'rgba(255,170,80,0.28)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 960, 540); c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#6a4a30'; c.fillRect(926, 120, 5, 150); c.fillStyle = '#c4301c'; c.beginPath(); c.moveTo(931, 124); c.lineTo(931, 190); c.lineTo(900 + Math.sin(now / 500) * 3, 178); c.lineTo(906, 156); c.lineTo(900, 134); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();
  }
  function villageNpcs(now) { try { var a = window.Assets && Assets.cine3; return a && a.villageNpcs ? a.villageNpcs(A.level(), now) || {} : {}; } catch (e) { return {}; } }   // aldeanos animados según el nivel
  // ------------------------------------------------------------- Fase 1: el mundo de la aldea nueva (lienzo entero, fuera de la columna) y sus rótulos
  var worldDrawn = false;
  function drawIsoWorld(c, now) {   // c en coordenadas de LIENZO
    var tg = (mode === 'walk' && !D.active()) ? target() : null, talkTg = D.active() ? A.lastTarget : null;
    var ov = Object.assign({}, villageNpcs(now), npcOverrides(talkTg || tg)), npcs = [];
    NO().forEach(function (id) { var o = ov[id] || {}; if (id === 'carapa' || o.hidden) return; var p = npcPos(id); npcs.push({ id: id, x: p.x, y: p.y, o: o }); });   // Carapa va con su taller
    var actors = [{ x: M.x, y: M.y, hero: true, draw: function (g, s) { g.translate(Math.round(s.x - M.x), Math.round(s.y - M.y)); drawMarlo(g); } }];   // hero: el arte lo repinta translúcido si queda detrás de un edificio
    if (window.Assets && Assets.drawWorkshop) actors.push(workshopActor(now));
    if (G.Save.data.bossKills.melaria) actors.push({ x: STATUE.x, y: STATUE.y, draw: function (g, s) { g.translate(Math.round(s.x - STATUE.x), Math.round(s.y - STATUE.y)); drawBrasero(g, now); } });
    var bf = Lay.spots.bonfire; if (G.RetoUI) actors.push({ x: bf.x, y: bf.y + 8, draw: function (g, s) { g.translate(Math.round(s.x) - 480, Math.round(s.y) - 410); G.RetoUI.drawVillage(g, now); } });   // cosméticos de la racha (arte de la postal, trasladado)
    IV.drawWorld(c, { now: now, time: A.timeMode, npcs: npcs, actors: actors, mark: tapMark, calm: !!(G.Cine && G.Cine.cfg().calm) });
  }
  // Rótulos permanentes de los edificios (UX 5.3): madera #2a1d1a, texto #fff0c8 a 17 por G.txt. Nunca pisan el HUD, el nombre del objetivo, el ladrido,
  // la burbuja del Portal ni otro rótulo: si chocan, se esconde el del lugar más lejano a Marlo. Coordenadas de columna.
  function drawLabels(c, tg) {
    if (!ISO || mode === 'panel' || D.active() || card) return;   // con la ficha de parcela abierta el mundo calla
    var ca = G.colAnchor(), ox = G.colOX || 0, occ = [{ x: ca.L - 6, y: 0, w: 640, h: ca.T + 56 }, { x: ca.R - 66 * 3 - 40, y: 0, w: 66 * 3 + 60, h: ca.T + 72 }, R_MENU, R_PORTAL], i;   // barra de recursos y botones de sistema
    if (talkBtnOn(tg)) occ.push(R_TALK);
    if (lugOn()) occ.push(R_LUG);
    if (lug) occ.push(lugRect());
    occ = occ.concat(edgeR);
    if (G.RetoUI && G.RetoUI.chipsOn()) { var cr = G.RetoUI.chipRects(); occ.push(cr.fire, cr.reto); }
    var bb = G.RetoUI && G.RetoUI.portalBubble(); if (bb) occ.push(bb);
    if (toastT > 0 && toast) occ.push({ x: -ox, y: 68, w: G.W + 2 * ox, h: 36 });
    if (tg) { var tp = namePos(tg); occ.push({ x: tp.x - 130, y: tp.y - (tg.npc ? 96 : 140) - 16, w: 260, h: 32 }); }
    if (handOn()) occ.push(handRect());
    if (lp) occ.push(lpBox(c));
    if (bark) { var bp = scr(npcPos(bark.id)); occ.push({ x: bp.x - 190, y: bp.y - 106 - 66, w: 380, h: 78 }); }
    var vis = NO(), mp = scr(M.x, M.y);
    vis.forEach(function (id) { if (id === 'carapa') { if (markKind(id)) { var pc = scr(npcPos(id)), wc = markCount(id) ? 52 : 0; occ.push({ x: pc.x - 28 - wc, y: pc.y - 124, w: 56 + wc, h: 44 }); } return; } var p = scr(npcPos(id)), wide = ISO && markCount(id) ? 52 : 0; occ.push({ x: p.x - 28 - wide, y: p.y - 124, w: 56 + wide, h: 124 }); });   // cabezas y marcas "!" de los NPC (Fase 3: y la píldora con el número)
    occ.push({ x: mp.x - 26, y: mp.y - 66, w: 52, h: 66 });   // Marlo
    var L = IV.labels().filter(function (l) { return l.npc === 'portal' || vis.indexOf(l.npc) >= 0; })
      .map(function (l) { return { text: l.text, x: l.x - ox, ys: [l.y].concat(l.alt || []), d: Math.hypot(l.wx - M.x, l.wy - M.y) }; }).sort(function (a, b) { return a.d - b.d; });
    c.save(); c.font = 'bold ' + G.MIN_UI + 'px "Courier New", monospace';
    L.forEach(function (l) {
      var w = Math.ceil(c.measureText(l.text).width) + 16, h = 28, r = null;
      for (var k = 0; k < l.ys.length && !r; k++) {
        var q0 = { x: Math.round(l.x - w / 2), y: Math.round(l.ys[k] - h / 2), w: w, h: h }, okk = !(q0.x < 4 - ox || q0.x + q0.w > (G.colW || G.W) - ox - 4 || q0.y < 4 || q0.y + q0.h > G.H - 4);
        for (i = 0; okk && i < occ.length; i++) { var q = occ[i]; if (q0.x < q.x + q.w && q0.x + q0.w > q.x && q0.y < q.y + q.h && q0.y + q0.h > q.y) okk = false; }
        if (okk) { r = q0; l.y = l.ys[k]; }
      }
      if (!r) return;
      occ.push(r);
      c.fillStyle = '#2a1d1a'; c.fillRect(r.x, r.y, r.w, r.h); c.strokeStyle = '#8a6a4a'; c.lineWidth = 2; c.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      G.txt(c, l.text, l.x, l.y, G.MIN_UI, '#fff0c8', 'center', '#2a1d1a');
    });
    c.restore();
  }
  A.draw = function (c) {
    var now = Date.now(), tg = (mode === 'walk' && !D.active()) ? target() : null, talkTg = D.active() ? A.lastTarget : null;
    if (tg) A.lastTarget = tg;
    if (ISO) {   // Fase 1: el mundo lo pinta drawSides (lienzo entero); si nadie lo ha pintado en este fotograma (fondo de otro panel, pruebas), aquí mismo
      c.imageSmoothingEnabled = false;
      if (!worldDrawn) { c.save(); c.translate(-(G.colOX || 0), 0); drawIsoWorld(c, now); c.restore(); }
      worldDrawn = false;
      drawMarks(c, now, tg); drawLabels(c, tg); drawHand(c, now);
      drawEmotes(c, now); drawBark(c);
      drawHudLayer(c, tg);
      return;
    }
    var actors = [{ y: M.y, draw: drawMarlo }]; if (window.Assets && Assets.drawWorkshop) actors.push(workshopActor(now));
    var haveArt = window.Assets && Assets.drawVillage;
    c.imageSmoothingEnabled = false;
    if (haveArt) {
      try { Assets.drawVillage(c, now, { time: A.timeMode, actors: actors, npcs: Object.assign({}, villageNpcs(now), npcOverrides(talkTg || tg)) }); }
      catch (e) { haveArt = false; }
    }
    if (!haveArt) { drawFallback(c, now); drawMarlo(c); }
    drawBrasero(c, now); drawCarapaFallback(c, now); drawUpgrades(c, now, A.level());
    if (G.RetoUI) G.RetoUI.drawVillage(c, now);   // v10: cosméticos de la racha
    drawMarks(c, now, tg);
    drawEmotes(c, now); drawBark(c);
    drawHudLayer(c, tg);
  };
  function drawHudLayer(c, tg) {
    if (mode !== 'panel') drawTopHud(c);
    if (mode === 'walk' || D.active()) drawButtons(c, tg);
    if (ISO && lug && mode === 'walk' && !D.active()) drawLugares(c);
    if (ISO && mode === 'walk' && !D.active()) { if (lp) drawLpTag(c); if (card) drawCard(c); }
    D.draw(c);
    if (mode === 'panel') G.Panels.draw(c);
    if (toastT > 0 && toast && mode !== 'panel' && !(ISO && lug)) { c.save(); c.globalAlpha = Math.min(1, toastT / 400); G.txt(c, toast, G.W / 2, 86, 14, '#ffe9a0', 'center'); c.restore(); }
    if (dawnT > 0) { dawnT -= 16; var da = Math.min(1, dawnT / 600, (4200 - dawnT) / 600); c.save(); c.globalAlpha = Math.max(0, da); G.txt(c, 'AMANECE EN RESCOLDO', G.W / 2, 120, 34, '#fff0c8', 'center', '#2a0a04'); c.restore(); }
    if (fade) { var u = fade.t / fade.dur, a = u < 0.5 ? u * 2 : (1 - u) * 2; c.fillStyle = 'rgba(7,5,12,' + Math.min(1, a) + ')'; c.fillRect(-G.colOX, 0, G.colW || G.W, G.H); }   // todo el lienzo (también las franjas laterales)
  };

  function drawMarks(c, now, tg) {
    if (ISO) { drawIsoMarks(c, now, tg); return; }
    var Q = G.Quests, T = G.Tree;
    NO().concat(['portal']).forEach(function (id) {
      var kind = null;
      if (id === 'grum') { if (T.availableCount() > 0 || Object.keys(G.Loot.affordable()).length) kind = 'green'; }
      else if (id === 'vesper') { var mk = Q.mark(); kind = mk === 'ready' ? 'green' : mk === 'new' || (G.Obj && G.Obj.unseen()) ? 'gold' : null; }   // v10: objetivos del día sin ver (el verde manda)
      else if (id === 'lanudo') { if (G.Ach.unseen().length) kind = 'gold'; }
      else if (id === 'castana') { if (G.Cook.anyAffordable()) kind = 'gold'; }
      else if (id === 'carapa') { if (G.Armor.readyCount() > 0) kind = 'green'; else if (G.Armor.newSets() > 0 || G.Armor.pedReadyCount() > 0) kind = 'gold'; }
      if (!kind && G.Fte && G.Fte.isNew(id)) kind = 'gold';
      if (!kind || D.active() || mode === 'panel' || (tg && tg.id === id)) return;
      var p = scr(npcPos(id)), cv = anim(kind === 'green' ? 'ui_mark_green' : 'ui_mark_gold', 'shine', now), by = Math.sin(now / 300) * 3;
      if (ISO && p.y - 124 < topLimit()) return;   // Fase 1: marca bajo la barra de recursos o el aviso: no se pinta (el NPC está fuera de la zona útil)
      if (cv) c.drawImage(cv, Math.round(p.x - cv.width / 2), Math.round(p.y - 112 + by));
      else { c.fillStyle = kind === 'green' ? '#7dff9a' : '#ffd24a'; c.beginPath(); c.arc(p.x, p.y - 100 + by, 11, 0, 6.283); c.fill(); G.txt(c, '!', p.x, p.y - 99 + by, 16, '#1a1024', 'center', 'rgba(0,0,0,0)'); }
      if (id === 'grum' && T.availableCount() > 0) {   // número de mejoras forjables junto a la marca
        c.fillStyle = '#7dff9a'; c.strokeStyle = '#0c0814'; c.lineWidth = 2; c.beginPath(); c.arc(p.x + 16, p.y - 98 + by, 9, 0, 6.283); c.fill(); c.stroke();
        G.txt(c, String(T.availableCount()), p.x + 16, p.y - 97 + by, 11, '#102014', 'center', 'rgba(0,0,0,0)');
      }
    });
    if (G.RetoUI && !D.active() && mode !== 'panel') G.RetoUI.drawPortalBubble(c, now, portalAnchor(!!(tg && tg.id === 'portal')), !!(tg && tg.id === 'portal'));   // v10 (D3): burbuja del reto del día sobre el Portal
    if (tg && !D.active()) {
      var tp = namePos(tg), nm = tg.name; G.txt(c, nm, tp.x, tp.y - (tg.npc ? 96 : 140), 13, '#ffe9a0', 'center');
      var ky = G.Sys.isTouch() ? null : anim('ui_key_e', 'pulse', now), kx = tp.x, kyy = tp.y - (tg.npc ? 124 : 164);   // la tecla E solo en teclado: en táctil está el botón HABLAR
      if (G.Sys.isTouch()) { /* sin pista de tecla */ }
      else if (ky) c.drawImage(ky, Math.round(kx - ky.width / 2), Math.round(kyy - ky.height / 2 + Math.sin(now / 200) * 2));
      else { var sc = 1 + 0.08 * Math.sin(now / 200); c.save(); c.translate(kx, kyy); c.scale(sc, sc); c.fillStyle = '#fff6df'; c.strokeStyle = '#2a1d3a'; c.lineWidth = 3; c.fillRect(-14, -14, 28, 28); c.strokeRect(-14, -14, 28, 28); c.restore(); G.txt(c, 'E', kx, kyy + 1, 16, '#2a1d3a', 'center', '#fff6df'); }
    }
  }

  // ------------------------------------------------------------- Fase 3: dibujo del HUD de la aldea nueva
  // Marca con forma (UX 3.4): círculo verde con ✓ (listo) o dorado con ! (nuevo), contorno #0c0814 de 2; sin color como única pista. Cantidad en una píldora a 17.
  function drawMarkGlyph(c, x, y, kind, n, r) {
    r = r || 13; c.save(); c.fillStyle = kind === 'green' ? '#7dff9a' : '#ffd24a'; c.strokeStyle = '#0c0814'; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); c.stroke();
    var k = r / 13; c.fillStyle = c.strokeStyle = '#140c1c';
    if (kind === 'green') { c.lineWidth = 3.5 * k; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 6 * k, y); c.lineTo(x - 1.5 * k, y + 5 * k); c.lineTo(x + 6.5 * k, y - 5 * k); c.stroke(); }
    else { c.fillRect(Math.round(x - 2 * k), Math.round(y - 8 * k), Math.round(4 * k), Math.round(9 * k)); c.fillRect(Math.round(x - 2 * k), Math.round(y + 4 * k), Math.round(4 * k), Math.round(4 * k)); }
    c.restore();
    if (n) {
      c.save(); c.font = 'bold ' + G.MIN_UI + 'px "Courier New", monospace'; var tw = Math.max(22, Math.ceil(c.measureText(String(n)).width) + 12), px = x - r - 2 - tw, col = kind === 'green' ? '#7dff9a' : '#ffd24a';
      c.fillStyle = col; c.strokeStyle = '#0c0814'; c.lineWidth = 2; D.rr(c, px, y - 12, tw, 24, 10); c.fill(); c.stroke(); c.restore();
      G.txt(c, String(n), px + tw / 2, y + 1, G.MIN_UI, '#140c1c', 'center', col);
    }
  }
  function drawIsoMarks(c, now, tg) {
    edgeR = [];
    if (D.active() || mode === 'panel' || lug || card) return;   // con LUGARES abierta, las marcas están en la lista; con la ficha, el mundo calla
    var ca = G.colAnchor(), calm = calmOn(), by = calm ? 0 : Math.sin(now / 300) * 3, top = topLimit(), bot = ca.B - 96 - 12;
    NO().forEach(function (id) {
      var kind = markKind(id); if (!kind || (tg && tg.id === id) || (bark && bark.id === id)) return;   // con su ladrido a la vista, la marca se calla
      var p = scr(npcPos(id)), n = markCount(id);
      if (p.x > ca.L + 20 && p.x < ca.R - 20 && p.y - 124 >= top && p.y - 90 < bot) { drawMarkGlyph(c, p.x, p.y - 104 + by, kind, n); return; }
      if (edgeR.length >= 3) return;   // fuera de cámara: flecha de 44 en el borde, del lado del lugar (máximo 3)
      var ex = G.clamp(p.x, ca.L + 30, ca.R - 30), ey = G.clamp(p.y - 60, top + 30, bot - 30), ang = Math.atan2(p.y - 60 - ey, p.x - ex);
      c.save(); c.translate(ex, ey); c.fillStyle = 'rgba(10,6,18,0.85)'; c.strokeStyle = '#ffe9a0'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 22, 0, 6.283); c.fill(); c.stroke();
      c.rotate(ang); c.fillStyle = '#ffe9a0'; c.beginPath(); c.moveTo(30, 0); c.lineTo(21, -8); c.lineTo(21, 8); c.closePath(); c.fill(); c.restore();
      drawMarkGlyph(c, ex, ey, kind, 0, 13);
      edgeR.push({ x: ex - 33, y: ey - 33, w: 66, h: 66, id: id });   // zona de toque de 66
    });
    if (G.RetoUI && !lp) G.RetoUI.drawPortalBubble(c, now, portalAnchor(!!(tg && tg.id === 'portal')), !!(tg && tg.id === 'portal'));   // v10 (D3): burbuja del reto del día sobre el Portal
    if (tg && !lp) {   // nombre del objetivo cercano (se calla mientras hay un rótulo de pulsación larga); la tecla E solo en teclado
      var tp = namePos(tg); G.txt(c, tg.name, tp.x, tp.y - (tg.npc ? 96 : 140), G.MIN_UI, '#ffe9a0', 'center');
      var ky = G.Sys.isTouch() ? null : anim('ui_key_e', 'pulse', now); if (ky) c.drawImage(ky, Math.round(tp.x - ky.width / 2), Math.round(tp.y - (tg.npc ? 124 : 164) - ky.height / 2 + (calm ? 0 : Math.sin(now / 200) * 2)));
    }
  }
  // Mano "Toca a Lanudo" (UX 3.5): una mano que toca sobre su cabeza y el texto a 17 en una píldora opaca; con calma, quieta. Caja de toque y rótulo en handRect().
  function handRect() { var p = scr(npcPos('lanudo')), ca = G.colAnchor(), tw = 186, right = p.x + 30 + tw + 8 < ca.R, x = right ? p.x + 30 : p.x - 30 - tw; return { x: Math.min(p.x - 22, x), y: p.y - 176, w: Math.max(p.x + 22, x + tw) - Math.min(p.x - 22, x), h: 58 }; }
  function drawHand(c, now) {
    if (!handOn()) return;
    var p = scr(npcPos('lanudo')), calm = calmOn(), bob = calm ? 0 : Math.abs(Math.sin(now / 280)) * 9, ty = p.y - 122 + bob, x = p.x, ca = G.colAnchor();
    c.save(); c.lineWidth = 2.5; c.strokeStyle = '#0c0814'; c.fillStyle = '#fff6df'; c.lineJoin = 'round';
    D.rr(c, x - 7, ty - 40, 14, 40, 7); c.fill(); c.stroke();               // dedo índice hacia abajo
    D.rr(c, x - 19, ty - 62, 38, 30, 9); c.fill(); c.stroke();               // palma
    D.rr(c, x - 24, ty - 52, 12, 20, 6); c.fill(); c.stroke();               // pulgar
    c.fillStyle = '#fff6df'; c.fillRect(x - 6, ty - 42, 12, 10);             // une el dedo con la palma sin costura
    if (!calm) { var u = (now % 900) / 900; c.globalAlpha = 1 - u; c.strokeStyle = '#ffe9a0'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, ty + 4, 8 + 16 * u, (8 + 16 * u) * 0.5, 0, 0, 6.283); c.stroke(); }
    c.restore();
    var R = handRect(), tw = 186, right = p.x + 30 + tw + 8 < ca.R, bx = right ? p.x + 30 : p.x - 30 - tw, by = p.y - 164;
    c.save(); c.fillStyle = '#2a1d1a'; c.strokeStyle = '#ffd27a'; c.lineWidth = 2; D.rr(c, bx, by, tw, 34, 8); c.fill(); c.stroke(); c.restore();
    G.txt(c, 'Toca a Lanudo', bx + tw / 2, by + 18, G.MIN_UI, '#fff0c8', 'center', '#2a1d1a');
  }
  // Rótulo de la pulsación larga (UX 2.3): nombre a 18 y estado a 17 sobre madera opaca, junto a lo que se mantiene pulsado, sin salirse de la zona libre del HUD
  function lpBox(c) {   // caja del rótulo de pulsación larga (columna): sobre lo pulsado, dentro de la zona libre
    var ox = G.colOX || 0, ca = G.colAnchor(), r = lp.r, FS = G.MIN_UI;
    c.save(); c.font = 'bold 18px "Courier New", monospace'; var w1 = c.measureText(lp.name).width; c.font = 'bold ' + FS + 'px "Courier New", monospace'; var w2 = c.measureText(lp.st).width; c.restore();
    var w = Math.ceil(Math.max(w1, w2)) + 28, h = 64, cx = r.x - ox + r.w / 2;
    return { x: G.clamp(Math.round(cx - w / 2), ca.L, ca.R - w), y: G.clamp(Math.round(r.y - 8 - h), topLimit(), ca.B - 96 - 12 - h), w: w, h: h };
  }
  function drawLpTag(c) {
    var B = lpBox(c), x = B.x, y = B.y, w = B.w, h = B.h;
    c.save(); c.fillStyle = '#2a1d1a'; c.fillRect(x, y, w, h); c.strokeStyle = '#ffd27a'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2); c.restore();
    G.txt(c, lp.name, x + w / 2, y + 20, 18, '#ffd27a', 'center', '#2a1d1a'); G.txt(c, lp.st, x + w / 2, y + 45, G.MIN_UI, '#fff0c8', 'center', '#2a1d1a');
  }
  // Ficha de parcela (UX 3.2): título, motivo decorativo, estado y jefe que la abrió o debe abrirla (con número y barra de 400x12) y VALE; sin economía nueva
  function drawCard(c) {
    var A_ = G.AldeaMap.plots.filter(function (q) { return q.id === card.id; })[0]; if (!A_) return;
    var R = cardRect(), st = IV.plotState(A_), B = cardBtn(), ca = G.colAnchor(), cx = R.x + R.w / 2, ox = G.colOX || 0;
    c.save(); c.fillStyle = 'rgba(7,5,12,0.55)'; c.fillRect(-ox, 0, G.colW || G.W, G.H); c.restore();
    c.save(); c.fillStyle = 'rgba(10,6,18,0.96)'; c.fillRect(R.x, R.y, R.w, R.h); c.strokeStyle = st === 0 ? '#8a7aa6' : A_.acc; c.lineWidth = 3; c.strokeRect(R.x + 1.5, R.y + 1.5, R.w - 3, R.h - 3); c.restore();
    G.txt(c, A_.name, cx, R.y + 26, 20, '#ffd27a', 'center');
    G.txt(c, MOTIF[A_.id] || '', cx, R.y + 56, G.MIN_UI, '#fff0c8', 'center');
    G.txt(c, 'Estado: ' + PLOT_ST[st].toLowerCase(), cx, R.y + 82, G.MIN_UI, st === 2 ? '#9dffb4' : '#d8cfe8', 'center');
    G.txt(c, plotReq(A_), cx, R.y + 108, G.MIN_UI, '#ffe9a0', 'center');
    var bx = cx - 200, by = R.y + 124; c.save(); c.fillStyle = '#2a1d1a'; c.fillRect(bx, by, 400, 12); if (st > 0) { c.fillStyle = '#7dff9a'; c.fillRect(bx, by, 400, 12); } c.strokeStyle = '#8a7aa6'; c.lineWidth = 2; c.strokeRect(bx + 1, by + 1, 398, 10); c.restore();
    U.button(c, B, 'VALE', { size: 20 });
  }
  function drawIsoButtons(c, tg) {
    U.button(c, R_PORTAL, 'PORTAL', { size: 20, color: '#2a6aa8', hot: '#3a8ad0', border: '#bfeaff', sub: portalSub(c, R_PORTAL.w - 12) });
    if (pulseVis()) {   // UX 3.5: latido del borde de PORTAL (1 s de cada 4, suave); con calma, borde fijo más grueso
      var ph = (pulse.t % 4000) / 1000, calmP = calmOn(), wv = calmP ? 1 : ph < 1 ? Math.sin(Math.PI * ph) : 0;
      if (calmP || wv > 0.02) { c.save(); c.globalAlpha = calmP ? 0.9 : 0.35 + 0.65 * wv; c.strokeStyle = '#ffffff'; c.lineWidth = calmP ? 8 : 3 + 5 * wv; var gr = calmP ? 0 : 2 * wv; c.strokeRect(R_PORTAL.x - gr, R_PORTAL.y - gr, R_PORTAL.w + 2 * gr, R_PORTAL.h + 2 * gr); c.restore(); }
    }
    if (lugOn()) {
      var nm = lugRows().filter(function (r) { return r.kind; }).length;
      U.button(c, R_LUG, 'LUGARES', { size: 18, color: lug ? '#6a4a2a' : '#4a3a66', hot: '#6a5a86', border: lug ? '#ffd27a' : '#8a7aa6' });
      c.save(); c.strokeStyle = '#ffe9a0'; c.lineWidth = 2; var mx = R_LUG.x + R_LUG.w / 2 - 15, my = R_LUG.y + 14;   // icono de mapa (tres paneles plegados)
      c.beginPath(); c.moveTo(mx, my + 3); c.lineTo(mx + 10, my); c.lineTo(mx + 20, my + 3); c.lineTo(mx + 30, my); c.lineTo(mx + 30, my + 20); c.lineTo(mx + 20, my + 23); c.lineTo(mx + 10, my + 20); c.lineTo(mx, my + 23); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(mx + 10, my); c.lineTo(mx + 10, my + 20); c.moveTo(mx + 20, my + 3); c.lineTo(mx + 20, my + 23); c.stroke(); c.restore();
      if (nm) { var dx = R_LUG.x + R_LUG.w - 20, dy = R_LUG.y + 20; c.save(); c.fillStyle = '#ffd24a'; c.strokeStyle = '#0c0814'; c.lineWidth = 2; c.beginPath(); c.arc(dx, dy, 14, 0, 6.283); c.fill(); c.stroke(); c.restore(); G.txt(c, String(nm), dx, dy + 1, G.MIN_UI, '#140c1c', 'center', '#ffd24a'); }
    }
    if (G.RetoUI) G.RetoUI.drawChips(c);   // v10: racha (abre el DIARIO) y reto del día
    if (talkBtnOn(tg) && !D.active()) U.button(c, R_TALK, 'HABLAR', { size: 18, sub: G.Sys.isTouch() ? null : '[E]' });
  }
  function drawLugares(c) {   // lista de accesos directos (UX 2.6): fondo oscuro, filas de 66, nombre a 18, estado a 17 y su marca
    var R = lugRect(), rows = lugRows(), i;
    c.save(); c.fillStyle = 'rgba(10,6,18,0.92)'; c.fillRect(R.x, R.y, R.w, R.h); c.strokeStyle = '#8a7aa6'; c.lineWidth = 2; c.strokeRect(R.x + 1, R.y + 1, R.w - 2, R.h - 2); c.restore();
    for (i = 0; i < rows.length; i++) {
      var r = rowRect(i), w = rows[i]; if (!r) continue;
      if (i > (lug.scroll || 0)) { c.fillStyle = '#3a2f48'; c.fillRect(r.x + 8, r.y, r.w - 16, 1); }
      var ix = r.x + 10, iy = r.y + 11, col = w.off ? '#4a4048' : w.id === 'portal' ? '#2a6aa8' : COL[w.id] || '#6a5a40';
      c.fillStyle = col; c.fillRect(ix, iy, 44, 44); c.strokeStyle = '#0c0814'; c.lineWidth = 2; c.strokeRect(ix + 1, iy + 1, 42, 42);
      G.txt(c, w.off ? '?' : w.name.charAt(0), ix + 22, iy + 23, 20, '#fff6df', 'center', col);
      G.txt(c, w.name, ix + 56, r.y + 22, 18, w.off ? '#b4a8c8' : '#ffd27a', 'left');
      if (w.st) G.txt(c, w.st, ix + 56, r.y + 46, 17, w.kind === 'green' ? '#9dffb4' : '#d8cfe8', 'left');
      if (w.kind) drawMarkGlyph(c, r.x + r.w - 28, r.y + 33, w.kind, 0, 14);
    }
    var vis = lugVis();
    if (rows.length > vis) {   // hay más filas: flechas arriba / abajo (se desplaza arrastrando)
      c.save(); c.fillStyle = '#ffe9a0'; c.strokeStyle = '#0c0814'; c.lineWidth = 2; var ax = R.x + R.w / 2;
      if (lug.scroll + vis < rows.length) { c.beginPath(); c.moveTo(ax - 12, R.y + R.h - 12); c.lineTo(ax + 12, R.y + R.h - 12); c.lineTo(ax, R.y + R.h - 2); c.closePath(); c.fill(); c.stroke(); }
      if (lug.scroll > 0) { c.beginPath(); c.moveTo(ax - 12, R.y + 12); c.lineTo(ax + 12, R.y + 12); c.lineTo(ax, R.y + 2); c.closePath(); c.fill(); c.stroke(); }
      c.restore();
    }
  }
  function namePos(tg) { var p = scr(tg); if (ISO) p.y = tg.id === 'portal' ? portalAnchor(true).y : Math.max(p.y, topLimit() + 96 + 10); return p; }   // pies del objetivo para su nombre (Fase 1: bajo el HUD)
  function portalAnchor(targeted) { var p = scr(Lay.spots.portal); if (ISO) p.y = Math.max(p.y, topLimit() + (targeted ? 212 : 182) + 2); return p; }   // burbuja del reto: nunca bajo el HUD
  function drawTopHud(c) {
    var S = G.Save.data, T = G.Tree, Q = G.Quests, ca = layoutHud(), x0 = ca.L, y1 = ca.T + 8, y2 = ca.T + 31;   // T-F1-08 fase 3: letra 17, posiciones medidas
    var fg = G.Fte && G.Fte.engaged(), showPF = !fg || G.Fte.npcVisible('grum'), showQ = !fg || G.Fte.npcVisible('vesper');   // T-F1-02: solo los recursos de los NPC presentes
    c.font = 'bold ' + G.fs(13) + 'px "Courier New", monospace';
    var tB = 'Brasas ' + S.brasas, tP = 'PF ' + T.pfFree(), tS = 'Salidas ' + S.runs, q = Q.statusLine(), tQ = showQ ? (q ? 'Encargo: ' + q : 'Sin encargo (habla con Vesper)') : '';
    var xP = x0 + 24 + c.measureText(tB).width + 14, xS = showPF ? xP + 24 + c.measureText(tP).width + 14 : xP, w1 = xS + c.measureText(tS).width - x0;
    var maxW = ca.R - 66 * 3 - 30 - x0;   // no pisa silencio / pantalla completa / menú
    if (tQ && c.measureText(tQ).width > maxW) { while (tQ.length > 8 && c.measureText(tQ + '...').width > maxW) tQ = tQ.slice(0, -1); tQ += '...'; }
    var bw = Math.max(w1, tQ ? c.measureText(tQ).width : 0) + 16;
    c.fillStyle = 'rgba(10,6,18,0.62)'; c.fillRect(x0 - 6, ca.T - 6, bw, showQ ? 54 : 30);
    if (G.Res) { G.Res.mark('brasas'); if (showPF) G.Res.mark('pf'); }   // registro de T-F1-07 (la barra ya seguía a los NPC presentes)
    U.part(c, 'brasa', x0 + 8, y1, 8); G.txt(c, tB, x0 + 22, y1, 13, '#ff9a3c', 'left');
    if (showPF) { T.pfIcon(c, xP, y1, 8); G.txt(c, tP, xP + 14, y1, 13, T.pfFree() ? '#ffd24a' : '#9a8fb0', 'left'); }
    G.txt(c, tS, xS, y1, 12, '#9a8fb0', 'left');
    if (tQ) G.txt(c, tQ, x0 + 2, y2, 12, q && Q.isReady() ? '#9dffb4' : '#d8cfe8', 'left');
    var h = U.inR(R_MENU, inp.mouse);
    c.fillStyle = h ? '#4a3a66' : 'rgba(10,6,18,0.72)'; c.fillRect(R_MENU.x, R_MENU.y, R_MENU.w, R_MENU.h); c.strokeStyle = '#8a7aa6'; c.lineWidth = 3; c.strokeRect(R_MENU.x + 1.5, R_MENU.y + 1.5, R_MENU.w - 3, R_MENU.h - 3);
    c.fillStyle = '#fff'; for (var i = 0; i < 3; i++) c.fillRect(R_MENU.x + 19, R_MENU.y + 21 + i * 10, 28, 4);
  }

  function drawButtons(c, tg) {
    layoutHud();
    if (ISO) { drawIsoButtons(c, tg); return; }
    U.button(c, R_PORTAL, 'PORTAL', { size: 18, color: '#2a6aa8', hot: '#3a8ad0', border: '#bfeaff', sub: G.Sys.isTouch() ? null : 'Tab' });
    if (G.RetoUI) G.RetoUI.drawChips(c);   // v10: racha (abre el DIARIO) y reto del día
    if (tg && !D.active()) U.button(c, R_TALK, tg.id === 'portal' ? 'PORTAL' : 'HABLAR', { size: 18, sub: G.Sys.isTouch() ? null : '[E]' });
  }
  // T-F1-08: con la pantalla ancha (G.OX > 0) la aldea se ve a todo el ancho: franjas laterales con decorado propio (assets_village.js). En los paneles,
  // franjas como antes (borde estirado + velo: main.js sideFill). Lienzo en coordenadas de lienzo (fuera de G.column). Devuelve true si las ha pintado.
  A.drawSides = function (c) {
    if (ISO) { drawIsoWorld(c, Date.now()); worldDrawn = true; return mode !== 'panel'; }   // Fase 1: el mundo a todo el lienzo (sin espejo lateral); con un panel, franjas como siempre
    if (!G.OX || mode === 'panel' || !(window.Assets && Assets.drawVillageSides)) return false;
    try { Assets.drawVillageSides(c, Date.now(), { time: A.timeMode }, G.OX, G.W); } catch (e) { return false; }
    return true;
  };

  // Zona del joystick táctil: mitad izquierda, solo en modo caminar sin diálogo
  A.joyOK = function () { return G.state === 'aldea' && mode === 'walk' && !D.active() && !fade; };
  A.sysBarOK = function () { return G.state === 'aldea' && mode === 'walk' && !D.active() && !fade; };
  A.pos = M;
  A.state = function () { var o = { mode: mode, panel: (G.Panels.current() || panel), dialog: D.active(), x: M.x, y: M.y, target: (target() || {}).id || null }; if (ISO) { o.iso = true; o.cam = { x: IV.cam.x, y: IV.cam.y }; o.route = !!route; o.lugares = !!lug; o.lp = lp ? lp.id : null; o.card = card ? card.id : null; o.left = A.leftHand(); o.fade = !!fade; } return o; };
  // Depuración/bot: teletransporta a Marlo junto a un interactuable
  A.goto = function (id) { var L = ints().filter(function (i) { return i.id === id; })[0]; if (L) { M.x = L.x; M.y = L.y + 34; if (ISO) { route = null; lug = null; IV.snap(M.x, M.y); } } };
  A.ints = function () { return ints(); };   // pruebas (Fase 1): interactuables visibles en coordenadas de mundo
  A.talk = function (id) { var L = ints().filter(function (i) { return i.id === id; })[0]; if (L) talk(L); };

  // ------------------------------------------------------------- PLAN-ALDEA Fase 4: aldea nueva por defecto, postal clásica en Ajustes
  // setMode: velocidad y alcance, estatua y los ganchos que miran otros archivos (A.iso: panels/tree; D.tray: dialog; A.isoChips: reto_ui; A.joyAt: main).
  function setMode(on) {
    ISO = !!(IV && on); if (IV) IV.on = ISO;
    SPEED = ISO ? IV.SPEED : 170; RANGE = ISO ? IV.RANGE : 56;
    A.iso = ISO ? IV : null;
    STATUE = ISO ? G.AldeaMap.spots.statue : STATUE_POSTAL;
    D.tray = ISO ? trayRect : null;
    A.isoChips = ISO ? isoChips : null;
    A.joyAt = ISO ? joyAt : null;
  }
  // Cambio de aldea: las coordenadas de Marlo son de otro mundo, así que vuelve a su punto de inicio; la postal libera los lienzos del arte nuevo.
  function switchMode(on) {
    setMode(on);
    M.booted = false; M.moving = false; route = null; tapMark = null; lug = null; lp = null; card = null; handArr = false; pulse = { on: false, idle: 0, t: 0 }; viaJoy = false; bark = null; near = {}; edgeR = []; worldDrawn = false; collecting = null;
    if (!ISO) { try { if (window.Assets && Assets.villageIso) Assets.villageIso.free(); } catch (e) { /* arte opcional */ } }
  }
  A.classic = function () { return !ISO; };
  // Ajustes > PARTIDA Y DATOS > "Aldea: NUEVA / CLÁSICA" (village.opt.classic, v13, 0/1). Se aplica al momento (con el panel de Ajustes abierto encima).
  A.setClassic = function (on) {
    if (!IV) return;
    var v = IV.village(); if (!v.opt || typeof v.opt !== 'object' || Array.isArray(v.opt)) v.opt = {};
    v.opt.classic = on ? 1 : 0; IV.force = null; G.Save.save();
    if (IV.wanted() === ISO) return;
    switchMode(IV.wanted()); layout();
    var st = Lay.spots.marloStart; M.x = st.x; M.y = st.y; M.booted = true;
    if (ISO) { IV.padB = hudPadB(); if (IV.open(isoCtx())) G.Save.save(); }
  };
  setMode(IV && IV.on);
})();
