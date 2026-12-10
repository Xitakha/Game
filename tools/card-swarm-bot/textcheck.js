// Auditoría de texto de Swarm Hand: graba cada G.txt / U.panel / U.button de UN fotograma y detecta solapes, desbordes, fuentes pequeñas y bajo contraste.
// Uso desde tests.js (modo 'text') y desde la herramienta de capturas. Todo en coordenadas LÓGICAS de lienzo (G.W x 540; G.W de 960 a 1200 con la pantalla ancha de T-F1-08, por defecto; 960 con ?wide=0). d.k = escala real (px CSS por px lógico).
const REC = () => {
  if (window.__TC) return;
  const T = window.__TC = { on: false, list: [], boxes: [], f: 0 };
  const cvm = document.createElement('canvas').getContext('2d');
  const origTxt = G.txt;
  const lg = (c) => { const m = c.getTransform(), rs = G.rs || 1; return { m, rs }; };
  G.txt = function (c, s, x, y, size, color, align) {
    if (T.on) {
      const { m, rs } = lg(c); s = String(s); if (G.minFont && size < G.minFont) size = G.minFont;
      cvm.font = 'bold ' + size + 'px "Courier New", monospace';
      const w = cvm.measureText(s).width, sc = m.a / rs, px = (m.a * x + m.c * y + m.e) / rs, py = (m.b * x + m.d * y + m.f) / rs;
      const W = w * sc, H = size * sc, al = align || 'left', x0 = al === 'center' ? px - W / 2 : al === 'right' ? px - W : px;
      if (m.b === 0 && m.c === 0 && !(sc < 0.05)) T.list.push({ f: T.f, s, x0, x1: x0 + W, y0: py - H * 0.5, y1: py + H * 0.5, size: size * sc, color: (G.minFont ? G.liftColor(color) : color) || '#fff', al, py });
    }
    return origTxt.apply(this, arguments);
  };
  const oP = G.UI.panel, oB = G.UI.button;
  G.UI.panel = function (c, x, y, w, h, o) { if (T.on) { const { m, rs } = lg(c); if (m.b === 0 && m.c === 0) T.boxes.push({ k: 'panel', x0: (m.a * x + m.e) / rs, y0: (m.d * y + m.f) / rs, x1: (m.a * (x + w) + m.e) / rs, y1: (m.d * (y + h) + m.f) / rs }); } return oP.apply(this, arguments); };
  G.UI.button = function (c, r, label, o) { if (T.on) { const { m, rs } = lg(c); if (m.b === 0 && m.c === 0) T.boxes.push({ k: 'button', label, x0: (m.a * r.x + m.e) / rs, y0: (m.d * r.y + m.f) / rs, x1: (m.a * (r.x + r.w) + m.e) / rs, y1: (m.d * (r.y + r.h) + m.f) / rs }); } return oB.apply(this, arguments); };
};
// Graba 2 fotogramas (uno basta; el 2.º ayuda con animaciones) y devuelve los textos únicos
async function snap(pg, frames = 2) {
  await pg.evaluate(REC);
  return pg.evaluate(async n => {
    const T = window.__TC; T.list = []; T.boxes = []; T.on = true; if (G.state === 'paused') n = 1;
    for (let i = 0; i < n; i++) { T.f = i; await new Promise(r => requestAnimationFrame(r)); }
    T.on = false;
    if (G.state === 'paused') { const k = T.list.findIndex(t => t.s === 'PAUSA'); if (k > 0) T.list = T.list.slice(k); T.boxes = T.boxes.filter(b => b.k === 'button'); }   // el HUD de debajo queda tapado por el velo
    const md = G.state === 'cards' && G.Cards.off && G.Cards.off.modal;   // ventana de la oferta (FUSIÓN, reemplazo...): lo de debajo queda tapado por su velo
    if (md) { const k = T.list.map(t => t.s).lastIndexOf(md.title); if (k > 0) T.list = T.list.slice(k); }
    const seen = new Set(), out = [];
    // Un mismo rótulo que se mueve unos px ENTRE fotogramas (la burbuja del Portal flota +-2 px) es UN texto, no dos: se funde con el de otro fotograma (misma cadena, mismo x, |dy| <= 3).
    // Dos copias en el MISMO fotograma (un rótulo dibujado dos veces de verdad) NO se funden y siguen contando como solape.
    for (const t of T.list) { const k = t.s + '|' + Math.round(t.x0) + '|' + Math.round(t.py); if (seen.has(k)) continue; seen.add(k);
      if (out.some(o => o.f !== t.f && o.s === t.s && Math.abs(o.x0 - t.x0) < 1.5 && Math.abs(o.py - t.py) <= 3 && !T.list.some(u => u !== o && u.f === o.f && u.s === o.s && Math.abs(u.x0 - o.x0) < 1.5 && Math.abs(u.py - o.py) <= 3))) continue;
      out.push(t); }
    return { texts: out, boxes: T.boxes, W: G.W || 960, OX: G.OX || 0, safe: G.safe || null, k: (G.Sys && G.Sys.layout && G.Sys.layout.k) || null };
  }, frames);
}
// contraste WCAG aproximado contra un fondo oscuro estimado (los fondos del juego son #07050c .. #2a1d3a); todos los textos llevan contorno oscuro
const lum = (hex) => { let h = String(hex).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); if (!/^[0-9a-f]{6}$/i.test(h)) { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(hex); if (!m) return 1; h = [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, '0')).join(''); }
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(parseInt(h.slice(0, 2), 16)) + 0.7152 * f(parseInt(h.slice(2, 4), 16)) + 0.0722 * f(parseInt(h.slice(4, 6), 16)); };
const contrast = (fg, bg = '#1a1226') => { const a = lum(fg), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
// opciones: minSize (px lógicos), minReal (px reales: tamaño lógico x d.k, la escala del lienzo en el teléfono; T-F1-08: 11 en menús y 9,5 en el HUD a 740x360), W/H pantalla
// Mínimos del juego (SPEC T-F1-08, 3.4): menús 17 lógicos (G.MIN_UI), HUD de combate 15, etiquetas del mundo 12. MIN_MENU = umbral lógico de las pruebas de menús.
const MIN_MENU = 16.5, MIN_HUD = 14.5;
function analyze(d, o = {}) {
  const minSize = o.minSize || 11, W = o.W || d.W || 960, H = o.H || 540, issues = [], T = d.texts, k = o.minReal ? (o.k || d.k || 1) : 0;
  for (const t of T) {
    if (t.size < minSize - 0.01 && !/^\s*$/.test(t.s)) issues.push({ k: 'size', msg: `fuente ${t.size.toFixed(1)} < ${minSize}: "${t.s.slice(0, 40)}"` });
    else if (k && t.size * k < o.minReal - 0.01 && !/^\s*$/.test(t.s)) issues.push({ k: 'size', msg: `fuente ${(t.size * k).toFixed(1)} px reales < ${o.minReal}: "${t.s.slice(0, 40)}"` });
    if (t.x1 < 0 || t.x0 > W || t.y1 < 0 || t.y0 > H) continue;   // fuera por completo (texto flotante del mundo): invisible
    if (t.x0 < -1 || t.x1 > W + 1 || t.y0 < -1 || t.y1 > H + 1) issues.push({ k: 'fuera', msg: `fuera de pantalla (${Math.round(t.x0)}..${Math.round(t.x1)}, y ${Math.round(t.py)}): "${t.s.slice(0, 40)}"` });
    if (lum(t.color) >= 0.03 && contrast(t.color) < 4.5 && t.s.trim()) issues.push({ k: 'contraste', msg: `contraste ${contrast(t.color).toFixed(1)} (${t.color}): "${t.s.slice(0, 40)}"` });
  }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i], b = T[j];
    const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0); if (ox <= 1) continue;
    const dy = Math.abs(a.py - b.py), mh = Math.max(a.size, b.size), mn = Math.min(a.size, b.size), need = (a.size + b.size) / 2 + 0.25 * mn;   // hueco visual >= 25 % del cuerpo menor (= interlineado 1,25 con el mismo tamaño)
    if (dy < mh * 0.55) issues.push({ k: 'solape', msg: `se pisan (${Math.round(ox)} px): "${a.s.slice(0, 28)}" / "${b.s.slice(0, 28)}"` });
    else if (dy < need - 0.01 && dy > 0.5) issues.push({ k: 'pegadas', msg: `lineas pegadas (dy ${dy.toFixed(1)} < ${need.toFixed(1)}): "${a.s.slice(0, 28)}" / "${b.s.slice(0, 28)}"` });
  }
  for (const bx of d.boxes) {
    if (bx.k !== 'button') continue;
    for (const t of T) if (t.py > bx.y0 && t.py < bx.y1 && (t.x0 + t.x1) / 2 > bx.x0 && (t.x0 + t.x1) / 2 < bx.x1 && (t.x0 < bx.x0 + 2 || t.x1 > bx.x1 - 2)) issues.push({ k: 'desborde', msg: `texto desborda su boton (${Math.round(bx.x0)}-${Math.round(bx.x1)}): "${t.s.slice(0, 40)}" (${Math.round(t.x0)}..${Math.round(t.x1)})` });
  }
  return issues;
}
module.exports = { snap, analyze, contrast, MIN_MENU, MIN_HUD };
