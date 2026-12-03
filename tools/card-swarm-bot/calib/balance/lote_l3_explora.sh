#!/bin/bash
# BALANCE-F2, lote 3 (Peligro IV-V, exploración con ?campx=), campaña forzada (?baltab=camp), mismas semillas que lote_peligro.sh. Variantes: V='nombre=bioma=campx ...'
cd "$(dirname "$0")/../../../.."
P=${1:-8940}; D=tools/card-swarm-bot/calib/balance
for v in $V; do
  n=${v%%=*}; r=${v#*=}; b=${r%%=*}; x=${r#*=}
  KIT=all BIOME=$b PEL=${PEL:-4,5} N=${N:-6} SEED=1 PAR=4 KITSIG='ventisca={};alquimia={}' EXTRA="&baltab=camp&campx=$x" OUT=$D/l3_$n.csv \
    node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -2
done
