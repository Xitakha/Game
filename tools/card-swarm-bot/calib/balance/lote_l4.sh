#!/bin/bash
# BALANCE-F2, lote 4: (1) Cenizar en el Asalto de campaña (kit_bot.js ASSAULT=1; kits con potencia T6 +3 y 21 PF; esquiva de jefe con burst y horizonte 2,8 s),
# 8 kits x Peligro I-V x 6 semillas = 48 por Peligro -> l4_cenizar.csv; (2) Yarlak y Melaria en Peligro I con ?campx= (por pares con peligro_campana.csv) -> l4_<var>.csv
cd "$(dirname "$0")/../../../.."
P=${1:-8941}; D=tools/card-swarm-bot/calib/balance; X="KITSIG=ventisca={};alquimia={}"
[ -z "$SKIPC" ] && env $X ASSAULT=1 KIT=all PEL=1,2,3,4,5 N=6 SEED=1 PAR=4 EXTRA='&baltab=camp' OUT=$D/l4_cenizar.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -6
for v in ${V:-Y115=tundra=yarlak.hp1:1.15 Y130=tundra=yarlak.hp1:1.3 M115=panal=melaria.hp1:1.15 M130=panal=melaria.hp1:1.3}; do
  n=${v%%=*}; r=${v#*=}; b=${r%%=*}; x=${r#*=}
  env $X KIT=all BIOME=$b PEL=1 N=6 SEED=1 PAR=4 EXTRA="&baltab=camp&campx=$x" OUT=$D/l4_$n.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
done
