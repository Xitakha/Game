#!/usr/bin/env python3
# BALANCE-F2, lote 5: tablas del banco T-F2-01 (l5_camp_<perfil>.csv + l5_cenizar_<perfil>.csv).
# Uso: python3 l5_tabla.py [habil torpe]   (desde tools/card-swarm-bot/calib/balance)
import csv, math, sys, os
from collections import Counter, defaultdict
from math import comb
OBJ = {1: 50, 2: 40, 3: 30, 4: 20, 5: 10}
JEFE = {'bosque': 'Pastor', 'cripta': 'Karceron', 'asfodelo': 'Letea', 'tundra': 'Yarlak', 'panal': 'Melaria', 'crater': 'Cenizar'}
ORD = ['bosque', 'cripta', 'asfodelo', 'tundra', 'panal', 'crater']
def W(k, n, z=1.96):
    if not n: return '-'
    p = k / n; d = 1 + z * z / n; c = (p + z * z / (2 * n)) / d; h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return '%d (%d-%d)' % (round(100 * p), round(100 * (c - h)), round(100 * (c + h)))
def mc(b, c):
    n = b + c; k = min(b, c)
    return min(1, 2 * sum(comb(n, i) for i in range(k + 1)) / 2 ** n) if n else 1
def load(v):
    R = []
    for f in ('l5_camp_%s.csv' % v, 'l5_cenizar_%s.csv' % v):
        if os.path.exists(f): R += list(csv.DictReader(open(f)))
    seen = {}; [seen.__setitem__((r['kit'], r['biome'], r['pel'], r['idx']), r) for r in R]
    return seen
def cat(src):
    s = src.split(':', 1)[-1]
    if src in ('-', 'tablas'): return src
    if s.startswith('boss') or s.startswith('c_') or s.startswith('z_'): return 'ataque del jefe'
    if s.startswith('mini'): return 'minijefe'
    return 'horda/invocación'
P = sys.argv[1:] or ['habil', 'torpe']
D = {v: load(v) for v in P}
print('## Victoria por jefe y Peligro (n por celda; IC95 de Wilson; objetivo 50/40/30/20/10)\n')
print('| jefe | perfil | ' + ' | '.join('P' + 'I II III IV V'.split()[i] for i in range(5)) + ' | ¿monótona? |')
print('|---|---|' + '---|' * 6)
for b in ORD:
    for v in P:
        cel = []; ws = []
        for p in range(1, 6):
            a = [r for k, r in D[v].items() if k[1] == b and k[2] == str(p)]
            w = sum(int(r['won']) for r in a); cel.append('%s n=%d' % (W(w, len(a)), len(a)) if a else '-'); ws.append(100 * w / len(a) if a else None)
        mono = all(ws[i] is None or ws[i - 1] is None or ws[i] <= ws[i - 1] for i in range(1, 5))
        print('| %s | %s | %s | %s |' % (JEFE[b], v, ' | '.join(cel), 'sí' if mono else '**no**'))
print('\n## Llega al jefe (medalla >= 1) y muerte por fase (de las derrotas)\n')
print('| jefe | perfil | llega al jefe % | derrotas | muere en la horda | muere ante el jefe | tablas | fuentes más letales (último golpe) |')
print('|---|---|---|---|---|---|---|---|')
for b in ORD:
    for v in P:
        a = [r for k, r in D[v].items() if k[1] == b]
        if not a: continue
        reach = sum(1 for r in a if int(r['medal'] or 0) >= 1); L = [r for r in a if r['won'] == '0']
        h = sum(1 for r in L if r['muerte'].startswith('H:')); j = sum(1 for r in L if r['muerte'].startswith('J:')); t = sum(1 for r in L if r['muerte'] == 'tablas')
        top = Counter(r['muerte'] for r in L if r['muerte'] not in ('-', 'tablas')).most_common(4)
        print('| %s | %s | %d | %d | %d | %d | %d | %s |' % (JEFE[b], v, round(100 * reach / len(a)), len(L), h, j, t, ', '.join('%s %d' % x for x in top)))
print('\n## Daño recibido por fuente (media por partida) y botín de campaña (media por partida)\n')
print('| jefe | perfil | daño horda | daño jefe | Brasas (gana / pierde) | partes (gana / pierde) | PF (gana) |')
print('|---|---|---|---|---|---|---|')
mean = lambda xs: round(sum(xs) / len(xs)) if xs else '-'
for b in ORD:
    for v in P:
        a = [r for k, r in D[v].items() if k[1] == b]
        if not a: continue
        g = [r for r in a if r['won'] == '1']; l = [r for r in a if r['won'] == '0']
        f = lambda rs, c: mean([float(r[c]) for r in rs if r[c] not in ('', None)])
        print('| %s | %s | %s | %s | %s / %s | %s / %s | %s |' % (JEFE[b], v, f(a, 'dmgH'), f(a, 'dmgB'), f(g, 'brasas'), f(l, 'brasas'), f(g, 'partes'), f(l, 'partes'), f(g, 'pf')))
if len(P) == 2:
    print('\n## %s frente a %s por pares (mismas semillas)\n' % tuple(P))
    print('| jefe | Peligro | %s | %s | solo %s / solo %s | p |' % (P[0], P[1], P[0], P[1]))
    print('|---|---|---|---|---|---|')
    worse = 0; cells = 0
    for b in ORD:
        for p in range(1, 6):
            ks = [k for k in D[P[0]] if k[1] == b and k[2] == str(p) and k in D[P[1]]]
            if not ks: continue
            w0 = sum(int(D[P[0]][k]['won']) for k in ks); w1 = sum(int(D[P[1]][k]['won']) for k in ks)
            x = sum(1 for k in ks if D[P[0]][k]['won'] == '1' and D[P[1]][k]['won'] == '0'); y = sum(1 for k in ks if D[P[0]][k]['won'] == '0' and D[P[1]][k]['won'] == '1')
            cells += 1; worse += w1 < w0
            print('| %s | %d | %d | %d | %d / %d | %.3f |' % (JEFE[b], p, round(100 * w0 / len(ks)), round(100 * w1 / len(ks)), x, y, mc(x, y)))
    print('\nCeldas en que %s gana menos que %s: %d de %d' % (P[1], P[0], worse, cells))
