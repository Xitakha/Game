#!/bin/bash
# BALANCE-F2, lote 5 (banco T-F2-01): expedición de campaña real (kit_bot.js CAMP=1: capa de campaña, horda + jefe, botín por L.endRun) y Asalto (ASSAULT=1)
#   Baraja y semilla del i-ésimo día con ese bioma (2 etiquetas del kit + 2 de acompañamiento + neutrales), como el reto forzado de los lotes 0-4.
#   8 kits x 5 biomas x Peligro I-V x 6 semillas = 48 por celda, con dos perfiles:
#     hábil: horda cada 5 ticks (83 ms), esquiva del jefe 250 ms y 10 % de errores (por defecto)
#     torpe: horda cada 19 ticks, esquiva del jefe 550 ms y 35 % de errores (el de lote_sesgo.sh)
#   Salida: l5_camp_<perfil>.csv y l5_cenizar_<perfil>.csv (columnas nuevas: muerte = fase:fuente del último golpe, dmgH / dmgB = daño recibido de horda / jefe, brasas, partes, pf)
# Uso: bash tools/card-swarm-bot/calib/balance/lote_l5.sh <puerto> [habil|torpe ...]
cd "$(dirname "$0")/../../../.."
P=${1:-8951}; shift; D=tools/card-swarm-bot/calib/balance; X="KITSIG=ventisca={};alquimia={}"
for V in ${@:-habil torpe}; do
  case $V in habil) Y="BREACT=250 BMIST=0.1 REACT=5" ;; torpe) Y="BREACT=550 BMIST=0.35 REACT=19" ;; esac
  env $X $Y CAMP=1 KIT=all BIOME=all PEL=1,2,3,4,5 N=${N:-6} SEED=1 PAR=4 OUT=$D/l5_camp_$V.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -42
  env $X $Y ASSAULT=1 KIT=all PEL=1,2,3,4,5 N=${N:-6} SEED=1 PAR=4 OUT=$D/l5_cenizar_$V.csv node tools/card-swarm-bot/kit_bot.js http://localhost:$P | tail -42
done
