// Medida de la Fase 2 de PLAN-ALDEA (arte de la aldea nueva, ?dev=1&aldea=iso). Informa, no falla (los umbrales duros están en tests.js aldea).
// Uso:
//   python3 tools/serve.py card-swarm 8923 &      (cierra el servidor por PID)
//   node tools/card-swarm-bot/aldea_perf_f2.js [base=http://localhost:8923] [calidades=alta,baja]
// Qué mide (Chromium sin pantalla, GPU por software, 844x390 táctil DPR 2: los ms sirven para comparar, no como absoluto del teléfono):
//  - fotograma COMPLETO (G.Aldea.update + drawSides + G.column(draw), como main.js) con vaciado del lienzo (getImageData) en cada fotograma, así que cuenta
//    el rasterizado (corrección de la Fase 0): 400 fotogramas con Marlo caminando en círculo; media, p95 y máximo.
//  - ARTE = solo G.AldeaIso.drawWorld (suelo, edificios, accesorios, personajes ordenados, partículas y halos) con vaciado: media y p95.
//  - lienzos del arte (Assets.villageIso.mem(): suelo + sprites horneados + copias entintadas), horneado del suelo y montón JS tras GC.
//  Cuentas: nivel 0 (cuenta nueva, edificios en E0) y nivel 6 (veterana, E2 y 6 parcelas terminadas); día, ocaso y noche; con y sin Reducir destellos.
const { launch } = require('../lib/browser.js');
const base = process.argv[2] || 'http://localhost:8923', QS = (process.argv[3] || 'alta,baja').split(',');
const MOBILE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

async function open(b, q, extra) {
  const ctx = await b.newContext(MOBILE), pg = await ctx.newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') pg.errs.push(m.text()); });
  await pg.goto(`${base}/index.html?dev=1&nosw=1&cine=0&reset=1&q=${q}&aldea=iso${extra || ''}`); await pg.waitForTimeout(1500);
  pg.ctx = ctx; return pg;
}
const run = (pg, lv, tm, calm) => pg.evaluate(([lv, tm, calm]) => {
  const ids = G.Save.BOSSES, S = G.Save.data; S.bossKills = {}; S.endingSeen = false; for (let i = 0; i < lv; i++) S.bossKills[ids[i]] = 1;
  const vet = lv >= 6; S.runs = vet ? 40 : 0; S.cooked = vet ? 30 : 0; S.nodes = vet ? { R2: { c: '1' }, R3: { c: '1' } } : {}; S.quest.done = vet ? { a: 15 } : {};
  S.armor.stats.crafts = vet ? 6 : 0; S.portalSeen = vet ? { bosque: 1, cripta: 1, asfodelo: 1, tundra: 1, panal: 1, crater: 1 } : { bosque: 1 };
  S.flags.smithMet = vet ? 1 : 0; S.flags.fte = { v: 1, step: 'done', legacy: 1 }; S.village = { v: 1, seen: 1, plots: {}, deco: {}, opt: {} }; ids.slice(0, lv).forEach(k => S.village.plots[k] = { s: 2, t: 1 });
  G.Cine.setCalm ? G.Cine.setCalm(calm) : (S.settings.cine = Object.assign(S.settings.cine || {}, { calm }));
  G.Aldea.open(false); G.Dialog.close(); G.Aldea.timeMode = tm;
  const cv = document.getElementById('game'), c = cv.getContext('2d'), rs = G.rs || 1, N = 400, full = [], art = [];
  const flush = () => c.getImageData(0, 0, 1, 1);
  const step = i => { G.input.joy = { active: true, id: 1, ox: 100, oy: 400, x: Math.cos(i / 40), y: Math.sin(i / 40) }; G.column(null, () => G.Aldea.update(1000 / 60)); };
  const frame = () => { c.setTransform(rs, 0, 0, rs, 0, 0); c.imageSmoothingEnabled = false; G.minFont = G.MIN_UI; const sides = G.Aldea.drawSides(c); G.column(c, () => G.Aldea.draw(c)); if (!sides && G.sideFill) G.sideFill(c); };
  for (let i = 0; i < 30; i++) { step(i); frame(); } flush();
  const t0 = performance.now(); for (let i = 0; i < 1; i++) { G.Aldea.timeMode = tm; } // (el horneado ya ocurrió en los 30 de calentamiento)
  for (let i = 0; i < N; i++) { step(i); const a = performance.now(); frame(); flush(); full.push(performance.now() - a); }
  const IV = G.AldeaIso;
  for (let i = 0; i < N; i++) { step(i); c.setTransform(rs, 0, 0, rs, 0, 0); const a = performance.now(); IV.drawWorld(c, { now: Date.now(), time: tm, npcs: [], actors: [], calm }); flush(); art.push(performance.now() - a); }
  G.input.joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  const st = a => { a.sort((x, y) => x - y); return { mean: a.reduce((s, v) => s + v, 0) / a.length, p95: a[Math.floor(a.length * 0.95)], max: a[a.length - 1] }; };
  const m = Assets.villageIso.mem();
  return { full: st(full), art: st(art), mem: m, ground: Assets.villageIso.stats.groundMs };
}, [lv, tm, calm]);

(async () => {
  const b = await launch({ args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  for (const q of QS) {
    const pg = await open(b, q);
    console.log(`--- calidad ${q}: fotograma completo / solo arte (ms, con rasterizado) y lienzos del arte`);
    for (const lv of [0, 6]) for (const tm of ['dia', 'ocaso', 'noche']) for (const calm of [false, true]) {
      if (calm && tm === 'ocaso') continue;
      const r = await run(pg, lv, tm, calm);
      console.log(`nivel ${lv} ${tm.padEnd(5)} ${calm ? 'calma' : '     '}  completo media ${r.full.mean.toFixed(2)} p95 ${r.full.p95.toFixed(2)} máx ${r.full.max.toFixed(1)} | arte media ${r.art.mean.toFixed(2)} p95 ${r.art.p95.toFixed(2)} | lienzos ${r.mem.mb} MB (${r.mem.canvases}; suelo ${(r.mem.ground / 1048576).toFixed(2)} MB a ${r.mem.gs.toFixed(3)} x${r.mem.gk}, sprites a ${r.mem.bs.toFixed(2)}) | horneado suelo ${r.ground.toFixed(1)} ms`);
    }
    const mem = await pg.evaluate(() => { if (window.gc) window.gc(); return performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null; });
    console.log(`montón JS tras GC en la aldea: ${mem} MB`);
    if (pg.errs.length) console.log('errores:', pg.errs.slice(0, 3));
    await pg.ctx.close();
  }
  await b.close();
})();
