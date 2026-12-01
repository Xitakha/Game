#!/bin/bash
# BALANCE-F2 (diagnóstico): sensibilidad del resultado a la habilidad del bot y a la armadura, por pares con lote_peligro.sh (mismas semillas, idx 0..N-1).
#   medio   : esquiva de jefe con 400 ms de reacción y 25 % de decisiones erróneas; horda decidida cada 10 ticks (167 ms).
#   torpe   : 550 ms, 35 %, horda cada 19 ticks (el "bot torpe" de kit_bot.js).
#   sinarm  : bot hábil sin ninguna pieza de armadura (zoneDmg sigue activo).
# Uso: bash tools/card-swarm-bot/calib/balance/lote_sesgo.sh <puerto> <medio|torpe|sinarm> [N=4] [PEL=1,3]
cd "$(dirname "$0")/../../../.."
P=${1:-8937}; V=${2:-medio}; D=tools/card-swarm-bot/calib/balance
NONE='fragua=none;ventisca=none;pantano=none;carmesi=none;lana=none;tempestad=none;alquimia=none;hogar=none'
case $V in
  medio)  X="BREACT=400 BMIST=0.25 REACT=10" ;;
  torpe)  X="BREACT=550 BMIST=0.35 REACT=19" ;;
  sinarm) X="KITARMOR=$NONE" ;;
esac
env $X KIT=all BIOME=all PEL=${PEL:-1,3} N=${N:-4} SEED=1 PAR=${PAR:-4} KITSIG='ventisca={};alquimia={}' OUT=$D/sesgo_$V.csv \
node tools/card-swarm-bot/kit_bot.js http://localhost:$P
