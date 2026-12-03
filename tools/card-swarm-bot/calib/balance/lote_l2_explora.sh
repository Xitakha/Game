#!/bin/bash
# BALANCE-F2, lote 2 (Letea, exploración con ?campx=): Asfódelo Peligro II con la capa de campaña (?baltab=camp), mismas semillas que lote_peligro.sh.
# Uso: bash lote_l2_explora.sh <puerto> [PEL=2] [N=6] ; variantes en V (nombre=campx;...)
cd "$(dirname "$0")/../../../.."
P=${1:-8939}; D=tools/card-swarm-bot/calib/balance
for v in ${V:-A=letea.hp2:1.25 B=letea.dmg2:1.15,letea.tele2:0.9 C=letea.hp2:1.25,letea.dmg2:1.15,letea.tele2:0.9 D=letea.hp2:1.4,letea.dmg2:1.15,letea.tele2:0.9}; do
  n=${v%%=*}; x=${v#*=}
  KIT=all BIOME=asfodelo PEL=${PEL:-2} N=${N:-6} SEED=1 PAR=4 KITSIG='ventisca={};alquimia={}' EXTRA="&baltab=camp&campx=$x" OUT=$D/l2_$n.csv \
    node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
done
