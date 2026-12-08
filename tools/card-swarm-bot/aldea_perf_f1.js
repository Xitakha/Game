// Medida de la Fase 1 de PLAN-ALDEA (aldea nueva, ?dev=1&aldea=iso) frente a la postal clásica. Informa, no falla.
// Uso:
//   python3 tools/serve.py card-swarm 8873 &      (cierra el servidor por PID)
//   node tools/card-swarm-bot/aldea_perf_f1.js [base=http://localhost:8873]
// Qué mide (Chromium sin pantalla, GPU por software: los ms sirven para comparar, no como absoluto del teléfono):
//  - fotograma COMPLETO de la aldea (G.Aldea.update + drawSides + G.column(draw), lo mismo que main.js) con vaciado del lienzo (getImageData) en cada
//    fotograma, así que cuenta también el rasterizado (corrección de la Fase 0). 400 fotogramas con Marlo caminando en círculo: media, p95 y máximo.
//    Niveles de aldea 0 y 6, de día y de noche, 844x390 táctil DPR 2 en calidad alta.
//  - montón JS (usedJSHeapSize tras GC) en la aldea, horneado del suelo y A* (peor caso de una esquina a otra).
//  - cruzar el mapa: segundos de un borde del interior caminable al otro andando (paso fijo de 16,67 ms, sin pantalla).
const { launch } = require('../lib/browser.js');
const base = process.argv[2] || 'http://localhost:8873';
const MOBILE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

async function open(b, extra) {
  const ctx = await b.newContext(MOBILE), pg = await ctx.newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') pg.errs.push(m.text()); });
  await pg.goto(`${base}/index.html?dev=1&nosw=1&cine=0&reset=1&all=1&q=alta${extra}`); await pg.waitForTimeout(1500);
  pg.ctx = ctx; return pg;
}
const frames = (pg, lv, night) => pg.evaluate(([lv, night]) => {
  const ids = G.Save.BOSSES, S = G.Save.data; S.bossKills = {}; S.endingSeen = false; for (let i = 0; i < lv; i++) S.bossKills[ids[i]] = 1;
  S.flags.smithMet = 1; G.Aldea.open(false); G.Dialog.close(); G.Aldea.timeMode = night ? 'noche' : 'dia';
  const cv = document.getElementById('game'), c = cv.getContext('2d'), rs = G.rs || 1, N = 400, out = [];
  const flush = () => c.getImageData(0, 0, 1, 1);
  const frame = i => {
    G.input.joy = { active: true, id: 1, ox: 100, oy: 400, x: Math.cos(i / 40), y: Math.sin(i / 40) };
    G.column(null, () => G.Aldea.update(1000 / 60));
    c.setTransform(rs, 0, 0, rs, 0, 0); c.imageSmoothingEnabled = false; G.minFont = G.MIN_UI;
    const sides = G.Aldea.drawSides(c); G.column(c, () => G.Aldea.draw(c)); if (!sides && G.sideFill) G.sideFill(c);
  };
  for (let i = 0; i < 30; i++) frame(i); flush();
  for (let i = 0; i < N; i++) { const a = performance.now(); frame(i); flush(); out.push(performance.now() - a); }
  G.input.joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  out.sort((x, y) => x - y);
  return { mean: out.reduce((s, v) => s + v, 0) / N, p95: out[Math.floor(N * 0.95)], max: out[N - 1] };
}, [lv, night]);

(async () => {
  const b = await launch({ args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  for (const [name, extra] of [['postal', ''], ['iso', '&aldea=iso']]) {
    const pg = await open(b, extra);
    console.log(`--- ${name}: fotograma completo de la aldea (update + dibujo + rasterizado), ms`);
    for (const lv of [0, 6]) for (const night of [false, true]) {
      const r = await frames(pg, lv, night);
      console.log(`nivel ${lv} ${night ? 'noche' : 'día '}   media ${r.mean.toFixed(2)}  p95 ${r.p95.toFixed(2)}  máx ${r.max.toFixed(2)}`);
    }
    const mem = await pg.evaluate(() => { if (window.gc) window.gc(); return performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null; });
    console.log(`montón JS tras GC en la aldea: ${mem} MB`);
    if (name === 'iso') {
      const r = await pg.evaluate(() => {
        const IV = G.AldeaIso, M = G.Aldea.pos, w = G.AldeaMap.walk, st = IV.stats;
        G.Aldea.open(false); G.Dialog.close();
        const ast = []; for (let i = 0; i < 20; i++) { IV.path(w.x + 20, w.y + 20, w.x + w.w - 20, w.y + w.h - 20); ast.push(st.astarMs); }
        ast.sort((a, b) => a - b);
        // cruzar: de un borde a otro del interior por una fila libre, con el teclado (flecha derecha), pasos fijos
        let row = null; for (let y = w.y + 40; y < w.y + w.h && !row; y += 8) { let ok = true; for (let x = w.x + 8; x < w.x + w.w - 8 && ok; x += 4) if (IV.blocked(x, y)) ok = false; if (ok) row = y; }
        const x0 = w.x + IV.FEET + 1, x1 = w.x + w.w - IV.FEET - 3; M.x = x0; M.y = row; G.input.keys.ArrowRight = true; let t = 0; while (M.x < x1 && t < 20000) { G.column(null, () => G.Aldea.update(1000 / 60)); t += 1000 / 60; } G.input.keys.ArrowRight = false;
        const gc = IV.ground();
        return { bakeMs: st.bakeMs, bakes: st.bakes, ground: gc.width + 'x' + gc.height, groundMB: +(gc.width * gc.height * 4 / 1048576).toFixed(1), astarMed: ast[10], astarMax: ast[19], exp: st.astarExp, cross: t / 1000, row, width: Math.round(x1 - x0) };
      });
      console.log(`suelo horneado ${r.ground} (${r.groundMB} MB de lienzo), horneado ${r.bakeMs.toFixed(1)} ms; A* esquina a esquina: mediana ${r.astarMed.toFixed(2)} ms, máx ${r.astarMax.toFixed(2)} ms (${r.exp} nodos)`);
      console.log(`cruzar el interior en horizontal (${r.width} de mundo, fila y=${r.row}): ${r.cross.toFixed(2)} s`);
    }
    if (pg.errs.length) console.log('errores:', pg.errs.slice(0, 3));
    await pg.ctx.close();
  }
  await b.close();
})();
