#!/usr/bin/env python3
"""BALANCE-F2: compara una variante con la base por pares de semilla (kit, bioma, Peligro, idx), por bioma y Peligro.
Victoria con IC de Wilson al 95 % y McNemar exacta (solo base / solo variante).
Uso: python3 tools/card-swarm-bot/calib/balance/pares.py <base.csv> <variante.csv> [--n=6]"""
import csv, sys, math, collections
NMAX = int(next((a.split('=')[1] for a in sys.argv[1:] if a.startswith('--n=')), 6))
f = [a for a in sys.argv[1:] if not a.startswith('--')]

def load(fn):
    d = {}
    for r in csv.DictReader(open(fn)):
        if int(r['idx']) < NMAX: d[(r['kit'], r['biome'], int(r['pel']), r['idx'])] = int(r['won'])
    return d

def wil(k, n, z=1.96):
    if not n: return '-'
    p = k / n; d = 1 + z * z / n; c = (p + z * z / (2 * n)) / d; h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return '%d (%d-%d)' % (round(100 * p), round(100 * max(0, c - h)), round(100 * min(1, c + h)))

def mcn(a, c):
    m = a + c
    return 1.0 if not m else min(1.0, 2 * sum(math.comb(m, i) for i in range(min(a, c) + 1)) / 2 ** m)

B, V = load(f[0]), load(f[1])
g = collections.defaultdict(list)
for k in V:
    if k in B: g[(k[1], k[2])].append(k)
print('| bioma | Peligro | n | base | variante | solo base / solo variante | p |')
print('|---|---|---|---|---|---|---|')
for (b, p), ks in sorted(g.items()):
    n = len(ks); a = sum(B[k] and not V[k] for k in ks); c = sum(V[k] and not B[k] for k in ks)
    print('| %s | %d | %d | %s | %s | %d / %d | %.3g |' % (b, p, n, wil(sum(B[k] for k in ks), n), wil(sum(V[k] for k in ks), n), a, c, mcn(a, c)))
