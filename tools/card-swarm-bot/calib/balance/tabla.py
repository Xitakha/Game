#!/usr/bin/env python3
"""BALANCE-F2: tablas de victoria (Oro = jefe vencido) por Peligro, bioma y kit con IC de Wilson al 95 %, frente a los objetivos del dueño.
Uso: python3 tools/card-swarm-bot/calib/balance/tabla.py <csv> [<csv> ...] [--md]"""
import csv, sys, math, collections
OBJ = {1: 50, 2: 40, 3: 30, 4: 20, 5: 10}
B = ['bosque', 'cripta', 'asfodelo', 'tundra', 'panal']
K = ['fragua', 'ventisca', 'pantano', 'carmesi', 'lana', 'tempestad', 'alquimia', 'hogar']
BOSS = {'bosque': 'Pastor', 'cripta': 'Karceron', 'asfodelo': 'Letea', 'tundra': 'Yarlak', 'panal': 'Melaria'}

def wilson(k, n, z=1.96):
    if not n: return (0, 0)
    p = k / n; d = 1 + z * z / n; c = (p + z * z / (2 * n)) / d; h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (max(0, c - h), min(1, c + h))

def fmt(k, n):
    if not n: return '-'
    lo, hi = wilson(k, n); return '%d (%d-%d)' % (round(100 * k / n), round(100 * lo), round(100 * hi))

files = [a for a in sys.argv[1:] if not a.startswith('--')]
NMAX = int(next((a.split('=')[1] for a in sys.argv[1:] if a.startswith('--n=')), 999))
seen, rows = set(), []   # sin duplicados (partidas rehechas al reanudar; son idénticas bit a bit) y solo idx < NMAX
for f in files:
    for r in csv.DictReader(open(f)):
        k = (r['kit'], r['biome'], r['pel'], r['mut'], r['idx'])
        if k in seen or int(r['idx']) >= NMAX: continue
        seen.add(k); rows.append(r)
m = collections.defaultdict(lambda: [0, 0]); reach = collections.defaultdict(lambda: [0, 0]); bf = collections.defaultdict(list)
for r in rows:
    p = int(r['pel']); w = int(r['won']); md = int(r['medal'])
    for key in [(p,), (p, r['biome']), (p, None, r['kit']), (p, r['biome'], r['kit'])]:
        m[key][0] += w; m[key][1] += 1
        reach[key][0] += 1 if md >= 1 else 0; reach[key][1] += 1
    if md >= 1 and not w: bf[(p, r['biome'])].append(int(r['bossFrac']))
P = sorted({int(r['pel']) for r in rows})
print('n partidas:', len(rows))
print('\n## Victoria por Peligro (media de kits y biomas)')
print('| Peligro | n | victoria % (IC95) | objetivo | llega al jefe % | desvío (puntos) |')
print('|---|---|---|---|---|---|')
for p in P:
    k, n = m[(p,)]; rk, rn = reach[(p,)]
    print('| %s | %d | %s | %d | %d | %+d |' % (['', 'I', 'II', 'III', 'IV', 'V'][p], n, fmt(k, n), OBJ[p], round(100 * rk / rn), round(100 * k / n) - OBJ[p]))
print('\n## Victoria por bioma (jefe) y Peligro, % (IC95); n por celda entre paréntesis en la cabecera')
print('| bioma (jefe) | ' + ' | '.join('P' + ['', 'I', 'II', 'III', 'IV', 'V'][p] for p in P) + ' |')
print('|---|' + '---|' * len(P))
for b in B:
    cells = [fmt(*m[(p, b)]) for p in P]
    print('| %s (%s) | %s |' % (b, BOSS[b], ' | '.join(cells)))
print('| objetivo | ' + ' | '.join(str(OBJ[p]) for p in P) + ' |')
print('\n## Llega al jefe (%) por bioma y Peligro')
for b in B: print(b, [round(100 * reach[(p, b)][0] / max(1, reach[(p, b)][1])) for p in P])
print('\n## Vida del jefe quitada en derrotas tras llegar (mediana %)')
for b in B: print(b, [sorted(bf[(p, b)])[len(bf[(p, b)]) // 2] if bf[(p, b)] else '-' for p in P])
print('\n## Victoria por kit y Peligro (media de 5 biomas)')
print('| kit | ' + ' | '.join('P' + ['', 'I', 'II', 'III', 'IV', 'V'][p] for p in P) + ' |')
print('|---|' + '---|' * len(P))
for kk in K:
    if not any(m[(p, None, kk)][1] for p in P): continue
    print('| %s | %s |' % (kk, ' | '.join(fmt(*m[(p, None, kk)]) for p in P)))
print('\n## Mejor kit por bioma y Peligro (% victoria; n por celda kit x bioma)')
for b in B:
    out = []
    for p in P:
        best = max(K, key=lambda kk: (m[(p, b, kk)][0] / max(1, m[(p, b, kk)][1])))
        k, n = m[(p, b, best)]; out.append('%s %d%% (n=%d)' % (best, round(100 * k / max(1, n)), n))
    print(b, ' | '.join(out))
