#!/bin/bash
# BALANCE-F2, lote 3 (verificación con el código nuevo, ?baltab=camp, sin campx): l3v_camp.csv
#   Cripta, Tundra y Panal IV-V n=48 (deben coincidir con las variantes K3, Y1 y M1 de la exploración)
#   Controles (deben ser idénticos a peligro_campana.csv / l2v_camp.csv): Letea I-V, Bosque IV-V, Cripta/Tundra/Panal III (n=16 cada uno)
#   l3v_reto.csv: días 20401-20440 del reto sin perillas (idénticos a kits2/reto_real_r2_k2.csv)
cd "$(dirname "$0")/../../../.."
P=${1:-8940}; D=tools/card-swarm-bot/calib/balance
C="KIT=all SEED=1 PAR=4 KITSIG=ventisca={};alquimia={} EXTRA=&baltab=camp OUT=$D/l3v_camp.csv"
env $C BIOME=cripta,tundra,panal PEL=4,5 N=6 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -7
env $C BIOME=asfodelo PEL=1,2,3,4,5 N=2 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
env $C BIOME=bosque PEL=4,5 N=2 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
env $C BIOME=cripta,tundra,panal PEL=3 N=2 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
DAILY=1 SEED=401 N=40 PAR=4 OUT=$D/l3v_reto.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
