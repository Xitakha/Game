#!/usr/bin/env python3
# BALANCE-F2, lote 5: escalones I->II->...->V por pares (mismas semillas) en un CSV del banco. Uso: python3 l5_escalon.py l5_camp_habil.csv [...]
import csv, sys
from math import comb
def mc(b, c):
    n = b + c; k = min(b, c)
    return min(1, 2 * sum(comb(n, i) for i in range(k + 1)) / 2 ** n) if n else 1
R = {}
for f in sys.argv[1:]:
    for r in csv.DictReader(open(f)): R[(r['kit'], r['biome'], r['pel'], r['idx'])] = r
for b in ['bosque', 'cripta', 'asfodelo', 'tundra', 'panal', 'crater']:
    out = []
    for p in range(1, 5):
        ks = [(k[0], b, str(p), k[3]) for k in R if k[1] == b and k[2] == str(p)]
        ks = [k for k in ks if (k[0], b, str(p + 1), k[3]) in R]
        if not ks: continue
        x = sum(1 for k in ks if R[k]['won'] == '1' and R[(k[0], b, str(p + 1), k[3])]['won'] == '0')
        y = sum(1 for k in ks if R[k]['won'] == '0' and R[(k[0], b, str(p + 1), k[3])]['won'] == '1')
        out.append('%d->%d: %d/%d p=%.2f' % (p, p + 1, x, y, mc(x, y)))
    if out: print(b, ' | '.join(out))
