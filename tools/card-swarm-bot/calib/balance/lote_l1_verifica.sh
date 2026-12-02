#!/bin/bash
# BALANCE-F2, lote 1 (verificación con el código nuevo): capa de campaña forzada con ?baltab=camp (kit_bot.js corre el reto, que usa la tabla del reto).
#  - l1v_camp.csv: Cripta I-V, Peligro II en los otros 4 biomas y Peligro I en el Bosque y la Tundra (control: debe salir idéntico a peligro_campana.csv)
#  - l1v_reto.csv: 40 días reales del reto (20401-20440) con el código nuevo y sin perillas (control: idéntico a kits2/reto_real_r2_k2.csv)
cd "$(dirname "$0")/../../../.."
P=${1:-8938}; D=tools/card-swarm-bot/calib/balance
C="KIT=all N=6 SEED=1 PAR=4 KITSIG=ventisca={};alquimia={} EXTRA=&baltab=camp OUT=$D/l1v_camp.csv"
env $C BIOME=cripta PEL=1,2,3,4,5 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -6
env $C BIOME=bosque,asfodelo,tundra,panal PEL=2 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -5
env $C BIOME=bosque,tundra PEL=1 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -3
DAILY=1 SEED=401 N=40 PAR=4 OUT=$D/l1v_reto.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -2
