#!/bin/bash
# BALANCE-F2, lote 5 (T-F2-04): Corrosión del Virote. Ningún kit tiene Veneno + Acero, así que el Virote Nv2 se da al empezar (?actives=virote2) a los 8 kits,
# en campaña (CAMP=1), Cripta, Tundra y Panal, Peligro III, n=48 por jefe; brazo A con Corrosión (?corr=1) y brazo B sin ella (?corr=0: el virote sigue pegando).
# Por pares (mismas semillas): tiempo de pelea (bt) y victoria. -> l5_corr_1.csv / l5_corr_0.csv
cd "$(dirname "$0")/../../../.."
P=${1:-8951}; D=tools/card-swarm-bot/calib/balance
for c in 1 0; do
  KITSIG='ventisca={};alquimia={}' CAMP=1 KIT=all BIOME=cripta,tundra,panal PEL=3 N=6 SEED=1 PAR=4 EXTRA="&actives=virote2&corr=$c" OUT=$D/l5_corr_$c.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -4
done
