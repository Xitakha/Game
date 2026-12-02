#!/bin/bash
# BALANCE-F2, lote 1 (exploración con perillas, sin tocar el código): Karceron I-III con ?hpcal= y Peligro II común con ?pelx=.
# Mismas semillas que lote_peligro.sh (SEED=1, idx 0-5): comparación por pares con peligro_campana.csv.
cd "$(dirname "$0")/../../../.."
P=${1:-8938}; D=tools/card-swarm-bot/calib/balance
run() { KIT=all BIOME=$1 PEL=$2 N=6 SEED=1 PAR=4 KITSIG='ventisca={};alquimia={}' EXTRA="$3" OUT=$D/l1_$4.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1; }
for h in 2.99 3.68 4.37; do run cripta 1,2,3 "&hpcal=$h" kar_hpcal$h; done
run bosque,tundra,panal 2 "&pelx=hp2:1.25,dmg2:1.15" p2_125_115
run bosque,tundra,panal 2 "&pelx=hp2:1.30,dmg2:1.20" p2_130_120
