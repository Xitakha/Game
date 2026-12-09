/* aldea_map.js - PLAN-ALDEA Fase 1: datos del mapa de la aldea nueva (Rescoldo en vista inclinada). Solo datos; la lógica y el dibujo están en aldea_iso.js.
   Lo usa la aldea nueva (por defecto desde la Fase 4; ver aldea_iso.js). Coordenadas de MUNDO = píxeles lógicos de suelo (como el plano de los biomas): x a la derecha, y hacia el sur.
   La proyección (vista inclinada K = 0,62, la de view.js) la aplica aldea_iso.js con una única matriz, así que estos datos no dependen de ella.
   Rejilla de 32 (baldosa de los biomas): GW x GH = 69 x 38 baldosas = 2208 x 1216 de mundo -> 2208 x 754 en pantalla (unas 2,2 x 1,4 pantallas).
   El borde (fuera de 'walk') es bosque no transitable: la cámara nunca enseña vacío.
   Edificios: r = [x0, y0, x1, y1] huella en mundo (múltiplos de 32: no se pisa), h = alto de la fachada en px de pantalla (no se aplasta), npc = quien atiende.
   Parcelas (una por jefe, decisión del dueño): r = solar; estado bloqueada / en obras / terminada (aldea_iso.js; guardado en Save.data.village). */
(function () {
  'use strict';
  var G = window.G;
  G.AldeaMap = {
    v: 1, TILE: 32, GW: 69, GH: 38,
    walk: { x: 288, y: 192, w: 1632, h: 864 },                    // interior caminable (cruzarlo en horizontal: 1632 / SPEED)
    plaza: { x: 1144, y: 520 },                                    // centro del encuadre inicial (mundo)
    spots: {
      marloStart: { x: 1104, y: 664 }, portalReturn: { x: 1504, y: 596 }, bonfire: { x: 1104, y: 600 }, portal: { x: 1504, y: 560 },
      statue: { x: 1232, y: 700 }
    },
    npcs: {
      grum: { name: 'Grum', x: 784, y: 552 }, vesper: { name: 'Vesper', x: 1296, y: 548 }, rufo: { name: 'Rufo', x: 1312, y: 868 },
      ulalume: { name: 'Ulalume', x: 1104, y: 424 }, lanudo: { name: 'Abuelo Lanudo', x: 1016, y: 640 }, castana: { name: 'Tía Castaña', x: 896, y: 900 },
      carapa: { name: 'Carapa', x: 544, y: 704 }
    },
    // Edificios provisionales (cajas en 3/4). Los nombres son el vocabulario de ALDEA-ISO-UX 5.3.
    buildings: [
      // h = altura del alero en pantalla (rótulo justo debajo), top = alto total del dibujo (Fase 2: zona para tocar y rótulo alternativo encima)
      { id: 'forge', name: 'Fragua', npc: 'grum', r: [704, 416, 864, 512], h: 76, top: 184, wall: '#8a5a40', side: '#5e3a2a', roof: '#b8452c' },
      { id: 'board', name: 'Tablón', npc: 'vesper', r: [1248, 448, 1344, 512], h: 96, top: 140, wall: '#9a7a4a', side: '#6a5232', roof: '#7a4a28' },
      { id: 'portal', name: 'Portal', npc: 'portal', r: [1424, 448, 1584, 544], h: 150, top: 176, wall: '#6a5a58', side: '#4a3e40', roof: '#9a8a86', glow: '#50ebd7' },
      { id: 'archive', name: 'Archivo', npc: 'ulalume', r: [1040, 256, 1168, 384], h: 112, top: 206, wall: '#6a5a8a', side: '#4a3e66', roof: '#8a6ab8' },
      { id: 'cart', name: 'Mercado', npc: 'rufo', r: [1248, 768, 1376, 832], h: 64, top: 120, wall: '#a8783a', side: '#7a5428', roof: '#d8b070' },
      { id: 'tent', name: 'Cocina', npc: 'castana', r: [832, 768, 960, 864], h: 58, top: 128, wall: '#c07a8a', side: '#8a5060', roof: '#e8a0b0' },
      { id: 'workshop', name: 'Taller', npc: 'carapa', r: [448, 608, 640, 672], h: 0, kind: 'workshop' }   // arte existente (Assets.drawWorkshop) con un adaptador; caseta de E2 detrás (assets_village_iso.js)
    ],
    // Props: spr = sprite existente de la aldea (ancla abajo-centro), col = [dx, dy, w, h] colisión relativa a los pies (mundo)
    props: [
      { id: 'bonfire', spr: 'vil_bonfire', anim: 'fire', x: 1104, y: 600, col: [-26, -14, 52, 18] },
      { id: 'anvil', spr: 'vil_anvil', x: 864, y: 548, col: [-20, -10, 40, 12] },
      { id: 'pot', spr: 'vil_pot', anim: 'fire', x: 984, y: 884, col: [-22, -10, 44, 12] },
      { id: 'barrel0', spr: 'vil_barrel', x: 680, y: 540, col: [-14, -8, 28, 10] }, { id: 'crate0', spr: 'vil_crate', x: 1400, y: 840, col: [-16, -8, 32, 10] },
      { id: 'hay0', spr: 'vil_hay', x: 1200, y: 860, col: [-20, -8, 40, 10] },
      { id: 'lamp0', spr: 'vil_lantern', x: 960, y: 520, col: [-6, -6, 12, 8] }, { id: 'lamp1', spr: 'vil_lantern', x: 1392, y: 620, col: [-6, -6, 12, 8] },
      { id: 'lamp2', spr: 'vil_lantern', x: 1232, y: 800, col: [-6, -6, 12, 8] },
      { id: 'tree0', spr: 'vil_tree0', anim: 'sway', x: 640, y: 400, col: [-12, -8, 24, 12] }, { id: 'tree1', spr: 'vil_tree1', anim: 'sway', x: 1600, y: 680, col: [-12, -8, 24, 12] },
      { id: 'tree2', spr: 'vil_tree2', anim: 'sway', x: 1504, y: 384, col: [-12, -8, 24, 12] }, { id: 'tree3', spr: 'vil_tree1', anim: 'sway', x: 704, y: 864, col: [-12, -8, 24, 12] },
      { id: 'tree4', spr: 'vil_tree0', anim: 'sway', x: 1792, y: 1008, col: [-12, -8, 24, 12] }, { id: 'tree5', spr: 'vil_tree2', anim: 'sway', x: 400, y: 1000, col: [-12, -8, 24, 12] },
      { id: 'tree6', spr: 'vil_tree1', anim: 'sway', x: 1328, y: 280, col: [-12, -8, 24, 12] }, { id: 'tree7', spr: 'vil_tree0', anim: 'sway', x: 864, y: 300, col: [-12, -8, 24, 12] },
      { id: 'bush0', spr: 'vil_bush', x: 1216, y: 540 }, { id: 'bush1', spr: 'vil_bush', x: 992, y: 700 }, { id: 'bush2', spr: 'vil_bush', x: 1760, y: 560 }, { id: 'bush3', spr: 'vil_bush', x: 352, y: 560 }
    ],
    statue: { col: [-40, -26, 80, 30] },   // base de la estatua del Hogar (tras vencer a Cenizar), pies en spots.statue
    // 6 parcelas, una por jefe (ALDEA-ISO-ARTE 3.3). acc = color de acento de su jefe
    // parts[1] = obra (andamio y tablas), parts[2] = parcela terminada: piezas de pie con ancla (pies, mundo) y colisión opcional [dx, dy, w, h]. El arte (k) en
    // assets_village_iso.js; aldea_iso.js añade sus colisiones. El centro de cada parcela queda libre en obras (se puede pasear por ella).
    plots: [
      { id: 'redil', boss: 'pastor', name: 'Redil', r: [320, 736, 544, 928], acc: '#9a6ad0', parts: {
        1: [{ k: 'scaffold', x: 376, y: 792, col: [-40, -8, 80, 14] }, { k: 'planks', x: 492, y: 800, col: [-30, -8, 60, 12] }],
        2: [{ k: 'fenceB', x: 320, y: 748, w: 224 }, { k: 'crook', x: 340, y: 760, col: [-6, -6, 12, 10] }, { k: 'trough', x: 496, y: 790, col: [-26, -8, 52, 12] },
          { k: 'sheep', x: 392, y: 812, col: [-16, -6, 32, 10] }, { k: 'sheep', x: 470, y: 862, col: [-16, -6, 32, 10] }, { k: 'sheep', x: 378, y: 892, col: [-16, -6, 32, 10] }] } },
      { id: 'memorial', boss: 'karceron', name: 'Memorial de cadenas', r: [320, 224, 544, 384], acc: '#ff7a2a', parts: {
        1: [{ k: 'scaffold', x: 376, y: 270, col: [-40, -8, 80, 14] }, { k: 'planks', x: 494, y: 280, col: [-30, -8, 60, 12] }],
        2: [{ k: 'bell', x: 432, y: 262, col: [-34, -6, 68, 10] }, { k: 'tomb', x: 364, y: 318, col: [-12, -5, 24, 8] }, { k: 'tomb', x: 500, y: 318, col: [-12, -5, 24, 8] },
          { k: 'chainpost', x: 336, y: 374, col: [-6, -5, 12, 8] }, { k: 'chainpost', x: 528, y: 374, col: [-6, -5, 12, 8] }] } },
      { id: 'estanque', boss: 'letea', name: 'Estanque de los recuerdos', r: [576, 928, 800, 1056], acc: '#3ad0c0', parts: {
        1: [{ k: 'scaffold', x: 632, y: 968, col: [-40, -8, 80, 14] }, { k: 'planks', x: 748, y: 976, col: [-30, -8, 60, 12] }],
        2: [{ k: 'stonelamp', x: 604, y: 952, col: [-8, -5, 16, 8] }, { k: 'stonelamp', x: 772, y: 1040, col: [-8, -5, 16, 8] }, { x: 688, y: 1000, col: [-88, -40, 176, 80] }] } },
      { id: 'lenera', boss: 'yarlak', name: 'Leñera del norte', r: [1664, 224, 1888, 384], acc: '#8ac8ff', parts: {
        1: [{ k: 'scaffold', x: 1720, y: 270, col: [-40, -8, 80, 14] }, { k: 'planks', x: 1838, y: 280, col: [-30, -8, 60, 12] }],
        2: [{ k: 'woodpile', x: 1712, y: 262, col: [-38, -8, 76, 14] }, { k: 'tusk', x: 1812, y: 256, col: [-34, -6, 68, 10] }, { k: 'bluefire', x: 1776, y: 340, col: [-22, -10, 44, 14] }] } },
      { id: 'colmenar', boss: 'melaria', name: 'Colmenar', r: [1696, 736, 1888, 896], acc: '#ffb83a', parts: {
        1: [{ k: 'scaffold', x: 1748, y: 782, col: [-40, -8, 80, 14] }, { k: 'planks', x: 1850, y: 790, col: [-30, -8, 60, 12] }],
        2: [{ k: 'hive', x: 1736, y: 778, col: [-16, -8, 32, 12] }, { k: 'hive', x: 1792, y: 770, col: [-16, -8, 32, 12] }, { k: 'hive', x: 1848, y: 778, col: [-16, -8, 32, 12] },
          { k: 'honey', x: 1792, y: 870, col: [-38, -8, 76, 12] }] } },
      { id: 'mirador', boss: 'cenizar', name: 'Mirador del Hogar', r: [1408, 928, 1664, 1056], acc: '#fff0a0', parts: {
        1: [{ k: 'scaffold', x: 1464, y: 972, col: [-40, -8, 80, 14] }, { k: 'planks', x: 1600, y: 980, col: [-30, -8, 60, 12] }],
        2: [{ k: 'standard', x: 1440, y: 966, col: [-6, -5, 12, 8] }, { k: 'pavilion', x: 1536, y: 1044, col: [-56, -40, 112, 12] }] } }
    ]
  };
})();
