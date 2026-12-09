// Medida de la Fase 4 de PLAN-ALDEA (activación: aldea nueva por defecto, postal clásica en Ajustes). Informa, no falla (los umbrales duros están en tests.js aldea).
// Uso:
//   python3 tools/serve.py card-swarm 8937 &      (cierra el servidor por PID)
//   node tools/card-swarm-bot/aldea_perf_f4.js [base=http://localhost:8937] [base_anterior] [calidades=alta,baja]
//   (base_anterior: opcional, otro servidor con el código de antes de la Fase 4 para comparar el arranque)
// Qué mide (Chromium sin pantalla, GPU por software, 844x390 táctil DPR 2: los ms sirven para comparar, no como absoluto del teléfono):
//  1. Fotograma COMPLETO (G.Aldea.update + drawSides + G.column(draw), como main.js) con vaciado del lienzo (getImageData) en cada fotograma, 400 fotogramas
//     con Marlo caminando en círculo, en las DOS aldeas: la nueva (por defecto, sin parámetros) y la postal clásica elegida con el ajuste (G.Aldea.setClassic).
//     Niveles 0 y 6, de día y de noche; montón JS tras GC en cada aldea.
//  2. Arranque: desde el evento load hasta terminar el primer fotograma de la aldea (G.init + A.open + primer dibujo, que hornea el arte), mediana de 7 cargas,
//     con la aldea por defecto, con ?dev=1&aldea=clasica y (si se da) con el código anterior.
const { launch } = require('../lib/browser.js');
const base = process.argv[2] || 'http://localhost:8937', prev = process.argv[3] && /^http/.test(process.argv[3]) ? process.argv[3] : null;
const QS = ((prev ? process.argv[4] : process.argv[3]) || 'alta,baja').split(',');
const MOBILE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

async function open(b, q, extra) {
  const ctx = await b.newContext(MOBILE), pg = await ctx.newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') pg.errs.push(m.text()); });
  await pg.goto(`${base}/index.html?dev=1&nosw=1&cine=0&reset=1&speed=0&q=${q}&give=all:30,brasas:900&pf=6${extra || ''}`); await pg.waitForTimeout(1500);
  pg.ctx = ctx; return pg;
}
const run = (pg, lv, tm, classic) => pg.evaluate(([lv, tm, classic]) => {
  const ids = G.Save.BOSSES, S = G.Save.data; S.bossKills = {}; S.endingSeen = false; for (let i = 0; i < lv; i++) S.bossKills[ids[i]] = 1;
  const vet = lv >= 6; S.runs = vet ? 40 : 6; S.flags.smithMet = 1; S.flags.fte = { v: 1, step: 'done', legacy: 1 };
  S.village = { v: 1, seen: 1, plots: {}, deco: {}, opt: {} }; ids.slice(0, lv).forEach(k => S.village.plots[k] = { s: 2, t: 1 });
  G.Panels.closeAll(); G.Aldea.setPanel(null); G.Dialog.close();
  G.Aldea.setClassic(classic);   // el ajuste de Ajustes (village.opt.classic)
  G.Aldea.pos.booted = false; G.Aldea.open(false); G.Dialog.close(); G.Aldea.timeMode = tm;
  const cv = document.getElementById('game'), c = cv.getContext('2d'), rs = G.rs || 1, N = 400, full = [];
  const flush = () => c.getImageData(0, 0, 1, 1);
  const step = i => { G.input.joy = { active: true, id: 1, ox: 100, oy: 400, x: Math.cos(i / 40), y: Math.sin(i / 40) }; G.column(null, () => G.Aldea.update(1000 / 60)); };
  const frame = () => { c.setTransform(rs, 0, 0, rs, 0, 0); c.imageSmoothingEnabled = false; G.minFont = G.MIN_UI; const sides = G.Aldea.drawSides(c); G.column(c, () => G.Aldea.draw(c)); if (!sides && G.sideFill) G.sideFill(c); };
  for (let i = 0; i < 30; i++) { step(i); frame(); } flush();
  for (let i = 0; i < N; i++) { step(i); const a = performance.now(); frame(); flush(); full.push(performance.now() - a); }
  G.input.joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  full.sort((x, y) => x - y);
  return { iso: !!G.Aldea.iso, mean: full.reduce((s, v) => s + v, 0) / full.length, p95: full[Math.floor(full.length * 0.95)], max: full[full.length - 1] };
}, [lv, tm, classic]);

async function boot(b, url) {   // load -> fin del primer fotograma (mediana de 7 cargas en contextos nuevos: cuenta nueva, sin título)
  const ts = [];
  for (let k = 0; k < 7; k++) {
    const ctx = await b.newContext(MOBILE), pg = await ctx.newPage();
    await pg.addInitScript(() => { window.addEventListener('load', () => { const t0 = performance.now(); requestAnimationFrame(() => requestAnimationFrame(() => { window.__boot = performance.now() - t0; })); }); });
    await pg.goto(url); await pg.waitForFunction(() => window.__boot != null, null, { timeout: 15000 });
    ts.push(await pg.evaluate(() => window.__boot)); await ctx.close();
  }
  ts.sort((x, y) => x - y); return { med: ts[3], min: ts[0], max: ts[6] };
}

(async () => {
  const b = await launch({ args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  for (const q of QS) {
    const pg = await open(b, q);
    console.log(`--- calidad ${q}: fotograma completo caminando (ms, con rasterizado)`);
    for (const classic of [false, true]) {
      for (const lv of [0, 6]) for (const tm of ['dia', 'noche']) {
        const r = await run(pg, lv, tm, classic);
        console.log(`${(classic ? 'postal clásica' : 'aldea nueva').padEnd(15)} ${r.iso ? '(iso)' : '(postal)'} nivel ${lv} ${tm.padEnd(5)}  media ${r.mean.toFixed(2)}  p95 ${r.p95.toFixed(2)}  máx ${r.max.toFixed(1)}`);
      }
      const mem = await pg.evaluate(() => { if (window.gc) { window.gc(); window.gc(); } return performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null; });
      console.log(`montón JS tras GC en la ${classic ? 'postal clásica' : 'aldea nueva'}: ${mem} MB`);
    }
    if (pg.errs.length) console.log('errores:', pg.errs.slice(0, 3));
    await pg.ctx.close();
  }
  console.log('--- arranque: load -> primer fotograma de la aldea (mediana de 7, ms)');
  const rows = [['aldea nueva (por defecto)', `${base}/index.html?nosw=1&cine=0`], ['postal clásica (?dev=1&aldea=clasica)', `${base}/index.html?dev=1&nosw=1&cine=0&aldea=clasica`]];
  if (prev) rows.push(['código anterior (postal por defecto)', `${prev}/index.html?nosw=1&cine=0`]);
  for (const [name, url] of rows) { const r = await boot(b, url); console.log(`${name.padEnd(38)} mediana ${r.med.toFixed(1)}  (mín ${r.min.toFixed(1)}, máx ${r.max.toFixed(1)})`); }
  await b.close();
})();
