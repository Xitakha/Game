// Capturas de la aldea nueva (PLAN-ALDEA Fase 2, ?dev=1&aldea=iso) a 844x390 táctil DPR 2: día / ocaso / noche, cuenta nueva (nivel 0, edificios en E0),
// intermedia (3 jefes, E1, una parcela en obras) y veterana (6 jefes, E2), en 4 encuadres (plaza, oeste, este, sur). Informa, no falla.
// Uso:
//   python3 tools/serve.py card-swarm 8923 &      (cierra el servidor por PID)
//   node tools/card-swarm-bot/aldea_shots_f2.js <prefijo: antes|despues> [base=http://localhost:8923] [calidad=alta] [extra=&calm=1...]
// Salida: studio/docs/capturas-aldea-iso/<prefijo>-iso-<cuenta>-<hora>-<encuadre>.jpg (carpeta fuera de git).
const { launch } = require('../lib/browser.js');
const path = require('path'), fs = require('fs');
const pre = process.argv[2] || 'despues', base = process.argv[3] || 'http://localhost:8923', q = process.argv[4] || 'alta', extra = process.argv[5] || '';
const OUT = path.join(__dirname, '..', '..', 'studio', 'docs', 'capturas-aldea-iso');
fs.mkdirSync(OUT, { recursive: true });
const ACC = {
  nuevo: { kills: [], runs: 0, cooked: 0, nodes: [], quests: 0, crafts: 0, loadouts: 0, combos: 0, biomes: ['bosque'], smith: 0, ending: false, obras: [] },
  medio: { kills: ['pastor', 'karceron', 'letea'], runs: 15, cooked: 10, nodes: ['R2'], quests: 5, crafts: 1, loadouts: 1, combos: 6, biomes: ['bosque', 'cripta', 'asfodelo'], smith: 1, ending: false, obras: ['letea'] },
  veterano: { kills: ['pastor', 'karceron', 'letea', 'yarlak', 'melaria', 'cenizar'], runs: 40, cooked: 30, nodes: ['R2', 'R3'], quests: 15, crafts: 6, loadouts: 3, combos: 14, biomes: ['bosque', 'cripta', 'asfodelo', 'tundra', 'panal', 'crater'], smith: 1, ending: true, obras: [] }
};
const VIEWS = { plaza: null, oeste: 'grum', este: 'portal', sur: 'castana', noroeste: [430, 420], sureste: [1560, 900] };
(async () => {
  const b = await launch({ args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto(`${base}/index.html?dev=1&nosw=1&cine=0&reset=1&aldea=iso&q=${q}${extra}`); await pg.waitForTimeout(1500);
  const accs = (process.env.ACC || 'nuevo,medio,veterano').split(','), times = (process.env.TIMES || 'dia,ocaso,noche').split(','), views = (process.env.VIEWS || 'plaza,oeste,este,sur').split(',');
  for (const acc of accs) for (const tm of times) for (const vw of views) {
    await pg.evaluate(([a, tm, v]) => {
      const S = G.Save.data; S.bossKills = {}; a.kills.forEach(k => S.bossKills[k] = 1); S.endingSeen = a.ending; S.runs = a.runs; S.cooked = a.cooked;
      S.nodes = {}; a.nodes.forEach(n => S.nodes[n] = { c: '1' }); S.quest.done = {}; for (let i = 0; i < a.quests; i++) S.quest.done['q' + i] = 1;
      S.armor.stats.crafts = a.crafts; S.loadouts = [0, 1, 2].map(i => i < a.loadouts ? { name: 'M' + i, anchors: ['spark'], dish: null, len: 9 } : null);
      S.combosSeen = {}; for (let i = 0; i < a.combos; i++) S.combosSeen['c' + i] = 1;
      S.portalSeen = {}; a.biomes.forEach(x => S.portalSeen[x] = 1);
      S.flags.smithMet = a.smith; S.flags.smithGift = a.smith; S.flags.fte = { v: 1, step: 'done', legacy: 1 };
      S.village = { v: 1, seen: 1, plots: {}, deco: {}, opt: {} }; a.kills.forEach(k => S.village.plots[k] = { s: a.obras.includes(k) ? 1 : 2, t: 20000 });
      G.Aldea.pos.booted = false; G.Aldea.open(false); G.Dialog.close(); G.Aldea.timeMode = tm;
      if (typeof v === 'string') G.Aldea.goto(v); else if (Array.isArray(v)) { G.Aldea.pos.x = v[0]; G.Aldea.pos.y = v[1]; G.AldeaIso.snap(v[0], v[1]); }
    }, [ACC[acc], tm, VIEWS[vw]]);
    await pg.waitForTimeout(700);
    const f = path.join(OUT, `${pre}-iso-${acc}-${tm}-${vw}.jpg`);
    await pg.screenshot({ path: f, type: 'jpeg', quality: 88 });
    console.log(f);
  }
  console.log('errores de consola: ' + errs.length + (errs.length ? ' -> ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
})();
