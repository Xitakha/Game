// BALANCE-F2: inventario de costes totales del contenido (árboles, rangos de carta, armaduras) leído de las tablas reales del juego.
// Uso: node tools/card-swarm-bot/calib/balance/costes.js [base=http://localhost:8937]  -> JSON en stdout
const { launch } = require('../../../lib/browser.js');
const base = process.argv[2] || 'http://localhost:8937';
(async () => {
  const b = await launch({ args: ['--no-sandbox'] }), pg = await b.newPage();
  await pg.goto(`${base}/index.html?dev=1&nosw=1&reset=1&cine=0`); await pg.waitForTimeout(600);
  const r = await pg.evaluate(() => {
    const add = (acc, c, mul) => { acc.pf += (c.pf || 0) * (mul || 1); acc.brasas += (c.brasas || 0) * (mul || 1); for (const k in (c.parts || {})) acc.parts[k] = (acc.parts[k] || 0) + c.parts[k] * (mul || 1); return acc; };
    const z = () => ({ pf: 0, brasas: 0, parts: {}, n: 0 });
    // Árbol: por pestaña; los nodos M (mejora con elección A/B) cuentan una vez
    const tree = {}; G.Tree.NODES.forEach(n => { if (n.type === 'root') return; const t = tree[n.tree] = tree[n.tree] || z(); add(t, G.Tree.cost(n)); t.n++; });
    // Rangos de carta: recetas de desbloqueo (las no gratuitas) y rangos II-III
    const cards = z(); G.Cards.defs.filter(d => d && d.id).forEach(d => { for (let rk = 1; rk <= 3; rk++) { let c; try { c = G.Loot.recipe(d.id, rk); } catch (e) { continue; } if (!c) continue; if (rk === 1 && (G.Save.STARTERS.indexOf(d.id) >= 0 || (G.Tree.treeCards && G.Tree.treeCards[d.id]))) continue; add(cards, { brasas: c.brasas, parts: Object.assign({}, c.parts, c.rare ? { rare: c.rare } : {}) }); cards.n++; } });
    // Armadura: fabricar + refuerzos +1..+3 de cada pieza
    const arm = {}; G.ArmorData.PIECES.forEach(p => { const s = arm[p.set] = arm[p.set] || Object.assign(z(), { craft: z(), tro: 0 }); const mx = G.Armor.maxRef(p); for (let rf = 0; rf <= mx; rf++) { const c = G.Armor.cost(p, rf); add(s, c); if (rf === 0) add(s.craft, c); c.items.forEach(it => s.tro += it.n); } s.n++; });
    const D = G.Boss.DEFS, boss = {}; Object.keys(D).forEach(id => { boss[id] = { hp: D[id].hp, brasas: D[id].brasas, brasasPart: D[id].brasasPart, pf: D[id].pf, pfFirst: D[id].pfFirst }; });
    return { tree, cards, arm, boss, PF_CAP: G.Loot.PF_CAP, PF_SOURCES: G.Loot.PF_SOURCES, EXPECT: G.Loot.EXPECT, DROP_MUL: G.Loot.DROP_MUL, BRASAS_MIN: G.Loot.BRASAS_MIN, PEL: G.Boss.PELIGRO.slice(1).map(p => ({ n: p.n, hp: p.hp, dmg: p.dmg, brasas: p.brasas, troph: p.troph, rare: p.rare, gmul: p.gmul, pfx: p.pfx })) };
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
