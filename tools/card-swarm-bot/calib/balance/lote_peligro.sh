#!/bin/bash
# BALANCE-F2 (diagnóstico): tasa de victoria del bot hábil por Peligro I-V, 8 kits x 5 biomas, sin mutadores, sin inmortalidad (el reto la quita siempre).
# Proxy de campaña: kit_bot.js con la potencia de G.Kit.POWER (armadura del tier del bioma, +0 en el Bosque y +1 en el resto, PF 6/9/12/15/18) y SIN el refuerzo de
# firma k2 (solo existe en el reto). Determinista: misma celda + misma semilla = misma partida.
# Uso: bash tools/card-swarm-bot/calib/balance/lote_peligro.sh <puerto> [N=12] [SEED=1] [OUT=peligro_campana.csv] [EXTRA=]
cd "$(dirname "$0")/../../../.."
P=${1:-8937}
D=tools/card-swarm-bot/calib/balance
KIT=${KIT:-all} BIOME=${BIOME:-all} PEL=${PEL:-1,2,3,4,5} N=${N:-12} SEED=${SEED:-1} PAR=${PAR:-4} \
KITSIG='ventisca={};alquimia={}' OUT=${OUT:-$D/peligro_campana.csv} EXTRA=${EXTRA:-} \
node tools/card-swarm-bot/kit_bot.js http://localhost:$P
