// Medida del amanecer final redibujado sobre la aldea nueva (PLAN-ALDEA decisión 6: Assets.cine3.dawnIso). Informa, no falla.
// Uso:
//   python3 tools/serve.py card-swarm 8963 &      (cierra el servidor por PID)
//   node tools/card-swarm-bot/amanecer_perf.js [base=http://localhost:8963] [calidades=alta,baja]
// Qué mide (Chromium sin pantalla, GPU por software, 844x390 táctil DPR 2, estilo de aldea_perf_f4.js: los ms sirven para comparar):
//  1. Fotograma COMPLETO del estado 'cine' (G.step + franjas + G.column(G.Cine.draw), como main.js) con vaciado del lienzo (getImageData) en cada fotograma,
//     durante los 6 s de la viñeta 'amanecer' (360 fotogramas), en la aldea nueva y con la postal clásica elegida en Ajustes; con y sin Reducir destellos.
//  2. El peor fotograma ANTES de la viñeta (ahí cae la precarga, dawnPreload, en el negro inicial) y el primer fotograma de la viñeta.
//  3. Lienzos del arte nuevo (Assets.villageIso.mem()) durante la viñeta y tras terminar el epílogo (deben liberarse), y montón JS tras GC.
const { launch } = require('../lib/browser.js');
const base = process.argv[2] || 'http://localhost:8963';
const QS = (process.argv[3] || 'alta,baja').split(',');
const MOBILE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

const run = (pg, classic, calm) => pg.evaluate(([classic, calm]) => {
  const S = G.Save.data, ids = G.Save.BOSSES; S.bossKills = {}; ids.forEach(k => S.bossKills[k] = 1); S.endingSeen = false; S.runs = 40;
  S.village = { v: 1, seen: 1, plots: {}, deco: {}, opt: {} }; ids.slice(0, 5).forEach(k => S.village.plots[k] = { s: 2, t: 1 });
  G.Aldea.setClassic(classic); G.Cine.setCalm(calm);
  try { Assets.villageIso.free(); Assets.cine3.free(); } catch (e) { /* */ }
  G.Cine.off = false; G.Ending.playEpilogue({ replay: true, returnState: 'aldea' }); G.state = 'cine';
  const cv = document.getElementById('game'), c = cv.getContext('2d'), rs = G.rs || 1, flush = () => c.getImageData(0, 0, 1, 1);
  const frame = () => { c.setTransform(rs, 0, 0, rs, 0, 0); c.imageSmoothingEnabled = false; if (G.OX) { c.fillStyle = '#000'; c.fillRect(0, 0, G.W, G.H); } G.column(c, () => G.Cine.draw(c)); };
  const AM = 41126, info = () => G.Cine.info();
  let pre = 0, preAt = -1; while (info() && info().t < AM - 8) { G.step(); const tt = info().t; if (tt > 1300 && tt < AM - 2000) continue; const a = performance.now(); frame(); flush(); const d = performance.now() - a; if (d > pre) { pre = d; preAt = Math.round(info().t); } }   // aquí cae la precarga (en el negro inicial); se dibuja hasta 1,3 s y los 2 s antes del corte
  const full = []; let first = -1, mem = null, heap = null;
  for (let i = 0; i < 360 && info(); i++) { G.step(); const a = performance.now(); frame(); flush(); const d = performance.now() - a; if (first < 0) first = d; else full.push(d); if (i === 180) { mem = Assets.villageIso.mem(); if (window.gc) { window.gc(); window.gc(); } heap = performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null; } }
  full.sort((x, y) => x - y);
  let m = 0; while (info() && m++ < 2000) G.step();   // hasta el final del epílogo (onEnd libera)
  const after = Assets.villageIso.mem();
  G.Cine.setCalm(false); G.Aldea.setClassic(false);
  return { heap, mean: full.reduce((s, v) => s + v, 0) / full.length, p95: full[Math.floor(full.length * 0.95)], max: full[full.length - 1], first, pre, preAt, mem: mem && mem.mb, memBy: mem && mem.by, after: after.mb, afterN: after.canvases, st: G.state };
}, [classic, calm]);

(async () => {
  const b = await launch({ args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  for (const q of QS) {
    const ctx = await b.newContext(MOBILE), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
    await pg.goto(`${base}/index.html?dev=1&nosw=1&reset=1&speed=0&q=${q}`); await pg.waitForTimeout(1500);
    console.log(`--- calidad ${q}: viñeta 'amanecer' (fotograma completo con vaciado, ms)`);
    for (const classic of [false, true]) for (const calm of [false, true]) {
      const r = await run(pg, classic, calm);
      console.log(`${(classic ? 'postal clásica' : 'aldea nueva').padEnd(15)} ${calm ? 'calma' : '     '}  media ${r.mean.toFixed(2)}  p95 ${r.p95.toFixed(2)}  máx ${r.max.toFixed(1)}  | 1.er fotograma ${r.first.toFixed(1)}  peor fotograma antes del amanecer ${r.pre.toFixed(1)} (t ${r.preAt} ms)` + `  | montón JS ${r.heap} MB` + (classic ? '' : `  | lienzos del arte ${r.mem} MB ${JSON.stringify(r.memBy)}  tras el epílogo ${r.after} MB (${r.afterN})`));
    }
    const heap = await pg.evaluate(() => { if (window.gc) { window.gc(); window.gc(); } return performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null; });
    console.log(`montón JS tras GC: ${heap} MB`);
    if (errs.length) console.log('errores:', errs.slice(0, 3));
    await ctx.close();
  }
  await b.close();
})();
