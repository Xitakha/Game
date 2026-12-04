#!/bin/bash
# BALANCE-F2, lote 4 (verificación con el código nuevo, ?baltab=camp, sin campx):
#   l4v_cenizar_s1/_s2.csv: Asalto de Cenizar, Peligro II, n=96 (deben coincidir con la variante l4_C2h115d110_s1/_s2) y controles I y III (n=16, iguales a l4_cenizar.csv)
#   l4v_camp.csv: Tundra y Panal I n=48 (iguales a l4_Y115 / l4_M115); controles Letea I-V, Tundra y Panal II (n=16 cada uno, iguales a la campaña de antes)
#   l4v_reto.csv: días 20401-20440 del reto sin perillas (idénticos a kits2/reto_real_r2_k2.csv)
cd "$(dirname "$0")/../../../.."
P=${1:-8941}; D=tools/card-swarm-bot/calib/balance; X="KITSIG=ventisca={};alquimia={}"
for s in 1 2; do env $X ASSAULT=1 KIT=all PEL=2 N=6 SEED=$s PAR=4 EXTRA='&baltab=camp' OUT=$D/l4v_cenizar_s$s.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1; done
env $X ASSAULT=1 KIT=all PEL=1,3 N=2 SEED=1 PAR=4 EXTRA='&baltab=camp' OUT=$D/l4v_cenizar_s1.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
C="KIT=all SEED=1 PAR=4 EXTRA=&baltab=camp OUT=$D/l4v_camp.csv"
env $X $C BIOME=tundra,panal PEL=1 N=6 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
env $X $C BIOME=asfodelo PEL=1,2,3,4,5 N=2 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
env $X $C BIOME=tundra,panal PEL=2 N=2 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
DAILY=1 SEED=401 N=40 PAR=4 OUT=$D/l4v_reto.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
