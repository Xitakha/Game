#!/bin/bash
# BALANCE-F2, lote 2 (verificación con el código nuevo, Letea II dmg 1,10 en campaña; ?baltab=camp, sin campx):
#  l2v_camp.csv: Asfódelo I-III n=96 (idx 0-11) y IV-V n=48; Cripta II n=48 (control: idéntica a l1v_camp.csv)
#  l2v_reto.csv: días 20401-20440 del reto sin perillas (control: idénticos a kits2/reto_real_r2_k2.csv)
cd "$(dirname "$0")/../../../.."
P=${1:-8939}; D=tools/card-swarm-bot/calib/balance
C="KIT=all SEED=1 PAR=4 KITSIG=ventisca={};alquimia={} EXTRA=&baltab=camp OUT=$D/l2v_camp.csv"
env $C BIOME=asfodelo PEL=1,2,3 N=12 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -3
env $C BIOME=asfodelo PEL=4,5 N=6 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -2
env $C BIOME=cripta PEL=2 N=6 node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
DAILY=1 SEED=401 N=40 PAR=4 OUT=$D/l2v_reto.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -1
