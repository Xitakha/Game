// Medida de la Fase 0 de PLAN-ALDEA (A0): coste de la capa de mejoras de la aldea (Assets.cine3.villageRebuild) en vector frente a la caché
// de piezas fijas, y diferencia en píxeles de G.Aldea.draw con y sin caché en la MISMA página y estado. Informa, no falla.
// Uso:
//   python3 tools/serve.py card-swarm 8833 &      (cierra el servidor por PID)
//   node tools/card-swarm-bot/aldea_perf_a0.js [cost|diff|all=all] [base=http://localhost:8833]
// cost: mediana de 5 tandas de 200 llamadas con vaciado del lienzo (getImageData), así que cuenta también el rasterizado; niveles 1, 3 y 6, día/noche,
//       con y sin Reducir destellos, a 844x390 táctil DPR 2 en calidad alta. En headless (GPU por software) los ms sirven para comparar, no como absoluto.
// diff: G.Aldea.draw con la caché frente a villageRebuild forzado a vector (cache:false), niveles 1-6, día/ocaso/noche, con y sin calma, varios tamaños.
const { launch } = require('../lib/browser.js');
const mode = process.argv[2] || 'all', base = process.argv[3] || 'http://localhost:8833';
const MOBILE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

async function open(b, vp, q, extra) {
  const ctx = await b.newContext(vp), pg = await ctx.newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') pg.errs.push(m.text()); });
  await pg.goto(`${base}/index.html?dev=1&nosw=1&reset=1&all=1&q=${q}${extra || ''}`); await pg.waitForTimeout(1500);
  pg.ctx = ctx; return pg;
}

async function cost(b) {
  const pg = await open(b, MOBILE, 'alta');
  const r = await pg.evaluate(() => {
    const cv = document.getElementById('game'), c = cv.getContext('2d'), rs = G.rs || cv.height / G.H, N = 200, ox = (G.W - 960) / 2;
    const flush = () => c.getImageData(0, 0, 1, 1);
    const time = fn => { for (let i = 0; i < 10; i++) fn(); flush(); const a = performance.now(); for (let i = 0; i < N; i++) fn(); flush(); return (performance.now() - a) / N; };
    const o = {}; let t = 1e6;
    for (const calm of [false, true]) for (const tm of [0, 1]) for (const n of [1, 3, 6]) {
      const v = [], k = [];
      for (let rep = 0; rep < 5; rep++) for (const cache of [false, true]) (cache ? k : v).push(time(() => { c.save(); c.setTransform(rs, 0, 0, rs, ox * rs, 0); c.imageSmoothingEnabled = false; Assets.cine3.villageRebuild(c, n, t += 16, { calm, cache, fresh: 1, time: tm }); c.restore(); }));
      const med = a => +a.sort((x, y) => x - y)[2].toFixed(2);
      o[`nivel ${n} ${tm ? 'noche' : 'día'}${calm ? ' calma' : ''}`] = { vector: med(v), cache: med(k) };
    }
    return o;
  });
  console.log('--- coste de la capa de mejoras (ms por llamada, con rasterizado)');
  for (const [k, v] of Object.entries(r)) console.log(`${k.padEnd(22)} vector ${v.vector.toFixed(2)}  caché ${v.cache.toFixed(2)}  ahorro ${(v.vector - v.cache).toFixed(2)}`);
  if (pg.errs.length) console.log('errores:', pg.errs.slice(0, 3));
  await pg.ctx.close();
}

async function diff(b) {
  const VPS = { '844x390 DPR2 alta': [MOBILE, 'alta'], '844x390 DPR2 media': [MOBILE, 'media'],
    '740x360 DPR3 baja': [{ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }, 'baja'],
    '1280x720': [{ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }, 'alta'],
    '1366x768 wide=0': [{ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1.25 }, 'alta', '&wide=0'] };
  console.log('--- diferencia de G.Aldea.draw con caché frente a vector (niveles 1-6 x día/ocaso/noche x calma)');
  for (const [name, [vp, q, extra]] of Object.entries(VPS)) {
    const pg = await open(b, vp, q, extra);
    const r = await pg.evaluate(() => {
      const ids = G.Save.BOSSES, real = Date.now, U = Assets.cine3.villageRebuild, res = [];
      const cv = document.getElementById('game'), cnv = document.createElement('canvas'); cnv.width = cv.width; cnv.height = cv.height;
      const c = cnv.getContext('2d'), rs = G.rs || 1;
      const img = () => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cnv.width, cnv.height); c.setTransform(rs, 0, 0, rs, 0, 0); c.imageSmoothingEnabled = false; G.column(c, () => G.Aldea.draw(c)); return c.getImageData(0, 0, cnv.width, cnv.height).data; };
      try {
        for (const calm of [false, true]) for (const tm of ['dia', 'ocaso', 'noche']) for (let n = 1; n <= 6; n++) {
          G.Save.data.bossKills = {}; G.Save.data.endingSeen = false; for (let i = 0; i < n; i++) G.Save.data.bossKills[ids[i]] = 1;
          Date.now = () => 1900000000000; G.Aldea.open(false); try { G.Dialog.close(); } catch (e) { /* */ }
          Date.now = () => 1900000004321;   // la mejora ya asentada (fresh = 1): es cuando se usa la caché
          const S = G.Save.data; S.settings = S.settings || {}; S.settings.cine = Object.assign({ textSpeed: 1, soundCaps: true }, S.settings.cine || {}, { calm });
          G.Aldea.timeMode = tm;
          Assets.cine3.villageRebuild = (ctx, lv, t, o) => U(ctx, lv, t, Object.assign({}, o, { cache: false }));
          img(); const A = img();
          Assets.cine3.villageRebuild = U;
          img(); const B = img();
          let px = 0, mx = 0; for (let i = 0; i < A.length; i += 4) { let d = 0; for (let j = 0; j < 4; j++) d = Math.max(d, Math.abs(A[i + j] - B[i + j])); if (d) { px++; if (d > mx) mx = d; } }
          res.push({ px, mx });
        }
      } finally { Date.now = real; Assets.cine3.villageRebuild = U; }
      return { res, size: cnv.width + 'x' + cnv.height };
    });
    const mx = Math.max(...r.res.map(x => x.mx)), px = Math.max(...r.res.map(x => x.px)), same = r.res.filter(x => !x.px).length;
    console.log(`${name.padEnd(20)} lienzo ${r.size}: ${r.res.length} casos, ${same} idénticos, diferencia máx ${mx}/255 en <= ${px} píxeles` + (pg.errs.length ? '  errores: ' + pg.errs.slice(0, 3).join(' | ') : ''));
    await pg.ctx.close();
  }
}

(async () => {
  const b = await launch({ args: ['--no-sandbox'] });
  if (mode === 'cost' || mode === 'all') await cost(b);
  if (mode === 'diff' || mode === 'all') await diff(b);
  await b.close();
})();
