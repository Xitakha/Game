// Medida de la Fase 3 de PLAN-ALDEA (UX de la aldea nueva, ?dev=1&aldea=iso). Informa, no falla (los umbrales duros están en tests.js aldea).
// Uso:
//   python3 tools/serve.py card-swarm 8937 &      (cierra el servidor por PID)
//   node tools/card-swarm-bot/aldea_perf_f3.js [base=http://localhost:8937] [calidades=alta,baja]
// Qué mide (Chromium sin pantalla, GPU por software, 844x390 táctil DPR 2: los ms sirven para comparar, no como absoluto del teléfono):
//  fotograma COMPLETO (G.Aldea.update + drawSides + G.column(draw), como main.js) con vaciado del lienzo (getImageData) en cada fotograma, 400 fotogramas
//  con Marlo caminando en círculo, en los 3 estados del HUD nuevo: caminar (PORTAL, LUGARES, chips, marcas con forma y flechas de borde), lista LUGARES abierta
//  y diálogo con la bandeja de opciones. Cuenta veterana (nivel 6) y nueva (nivel 0), de día y de noche; montón JS tras GC.
const { launch } = require('../lib/browser.js');
const base = process.argv[2] || 'http://localhost:8937', QS = (process.argv[3] || 'alta,baja').split(',');
const MOBILE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

async function open(b, q) {
  const ctx = await b.newContext(MOBILE), pg = await ctx.newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') pg.errs.push(m.text()); });
  await pg.goto(`${base}/index.html?dev=1&nosw=1&cine=0&reset=1&speed=0&q=${q}&aldea=iso&give=all:30,brasas:900&pf=6`); await pg.waitForTimeout(1500);
  pg.ctx = ctx; return pg;
}
const run = (pg, lv, tm, hud) => pg.evaluate(([lv, tm, hud]) => {
  const ids = G.Save.BOSSES, S = G.Save.data; S.bossKills = {}; S.endingSeen = false; for (let i = 0; i < lv; i++) S.bossKills[ids[i]] = 1;
  const vet = lv >= 6; S.runs = vet ? 40 : 6; S.flags.smithMet = 1; S.flags.fte = { v: 1, step: 'done', legacy: 1 };
  S.village = { v: 1, seen: 1, plots: {}, deco: {}, opt: {} }; ids.slice(0, lv).forEach(k => S.village.plots[k] = { s: 2, t: 1 });
  G.Panels.closeAll(); G.Aldea.setPanel(null); G.Dialog.close(); G.Aldea.open(false); G.Dialog.close(); G.Aldea.timeMode = tm;
  const cv = document.getElementById('game'), c = cv.getContext('2d'), rs = G.rs || 1, N = 400, full = [];
  const flush = () => c.getImageData(0, 0, 1, 1);
  const click = q => { G.column(null, () => { G.input.mouse.x = q.x + 20 + (G.OX || 0); G.input.mouse.y = q.y + 20; }); G.input.pressed.Mouse0 = true; G.column(null, () => G.Aldea.update(16)); G.input.pressed = {}; };
  if (hud === 'lugares') click(G.column(null, () => G.Aldea.hudRects().lugares));
  const step = i => {
    if (hud === 'dialogo') { if (!G.Dialog.active()) { G.Aldea.goto('grum'); G.Aldea.talk('grum'); } G.column(null, () => G.Aldea.update(1000 / 60)); return; }
    if (hud === 'caminar') G.input.joy = { active: true, id: 1, ox: 100, oy: 400, x: Math.cos(i / 40), y: Math.sin(i / 40) };
    G.column(null, () => G.Aldea.update(1000 / 60));
  };
  const frame = () => { c.setTransform(rs, 0, 0, rs, 0, 0); c.imageSmoothingEnabled = false; G.minFont = G.MIN_UI; const sides = G.Aldea.drawSides(c); G.column(c, () => G.Aldea.draw(c)); if (!sides && G.sideFill) G.sideFill(c); };
  for (let i = 0; i < 30; i++) { step(i); frame(); } flush();
  for (let i = 0; i < N; i++) { step(i); const a = performance.now(); frame(); flush(); full.push(performance.now() - a); }
  G.input.joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  const st = G.Aldea.state(); G.Dialog.close();
  full.sort((x, y) => x - y);
  return { mean: full.reduce((s, v) => s + v, 0) / full.length, p95: full[Math.floor(full.length * 0.95)], max: full[full.length - 1], st: st.lugares ? 'lista' : st.dialog ? 'diálogo' : st.mode };
}, [lv, tm, hud]);

(async () => {
  const b = await launch({ args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  for (const q of QS) {
    const pg = await open(b, q);
    console.log(`--- calidad ${q}: fotograma completo con el HUD de la Fase 3 (ms, con rasterizado)`);
    for (const lv of [0, 6]) for (const tm of ['dia', 'noche']) for (const hud of ['caminar', 'lugares', 'dialogo']) {
      const r = await run(pg, lv, tm, hud);
      console.log(`nivel ${lv} ${tm.padEnd(5)} ${hud.padEnd(8)} (${r.st.padEnd(7)})  media ${r.mean.toFixed(2)}  p95 ${r.p95.toFixed(2)}  máx ${r.max.toFixed(1)}`);
    }
    const mem = await pg.evaluate(() => { if (window.gc) { window.gc(); window.gc(); } return performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null; });
    console.log(`montón JS tras GC en la aldea: ${mem} MB`);
    if (pg.errs.length) console.log('errores:', pg.errs.slice(0, 3));
    await pg.ctx.close();
  }
  await b.close();
})();
