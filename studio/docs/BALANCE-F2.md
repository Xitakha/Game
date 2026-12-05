# Balance general F2 de Swarm Hand: diagnóstico y plan

Autor: balance-designer. Estado: diagnóstico (secciones 1-5, 1.840 partidas con bot) y **lotes 1-3 aplicados**: sección 6 (Karceron I-III y Peligro II), sección 7 (Letea II) y sección 8 (Peligro IV-V de Karceron, Yarlak y Melaria). Los tres solo afectan a la campaña; el reto diario no cambia.

Resumen:
- Con el bot hábil y sin inmortalidad, la victoria media es **69 / 61 / 48 / 28 / 17 %** en Peligro I-V. Los objetivos son 50/40/30/20/10. Queda **por encima en los cinco niveles**, con +18 a +21 puntos en I-III y +7 a +8 en IV-V. Ningún intervalo toca el objetivo.
- El problema está **en cada jefe más que en la media**:
  - Karceron (Cripta) gana el 92-96 % en I-III.
  - Yarlak y Melaria rondan el 77-79 % en I.
  - El Pastor (Bosque) se queda en el 42 % en I porque el 35 % de las partidas muere en la horda.
  - Letea (Asfódelo) cae al 8 % y al 2 % en IV-V: **por debajo del objetivo**, lo contrario de lo que suponía T-F2-03.
- Un bot "medio" (reacción de 400 ms y 25 % de errores) gana 18 y 16 puntos menos en I y III, con las mismas semillas. Así queda en 52 y 33 %, casi en el objetivo de media. **El valor absoluto depende de lo bien que esquive el jugador.** Ese dato no está medido con humanos y es la decisión que más pesa.
- Sin armadura, el bot pierde 14 puntos en I y 18 en III (p < 0,01). La excepción es el Bosque, donde la armadura no ayuda de forma medible.
- Con las tablas actuales, llegar al final cuesta unas 65-75 expediciones de recursos (~13-14 h). Subir todos los jefes a Peligro V añade unas 130 expediciones con el bot hábil (~20 h); la mitad se va en Letea V. Sin simulador ni bot de economía de campaña, estas horas son una estimación.
Encargo: fase F2 del plan (`PLAN-MAESTRO.md`, T-F2-01 a T-F2-05) y T-FIN-01. Objetivos del dueño para un jugador competente: victoria en Peligro I/II/III/IV/V = **50/40/30/20/10 %**. El reto diario (r2/k2) no se toca. Analítica apagada.

Datos y scripts: `tools/card-swarm-bot/calib/balance/` (`lote_peligro.sh`, `lote_sesgo.sh`, `tabla.py`, `costes.js`, `costes.json`, `peligro_campana.csv/.log`).

---

## 1. Inventario de palancas

Leyenda: **M** = medido con bot alguna vez; **D** = valor de diseño sin medir; **U** = hay perilla por URL (solo con `?dev=1`).

### 1.1 Jefes y Peligro (lo que decide la victoria)

| Palanca | Valor actual | Dónde | Estado |
|---|---|---|---|
| Tabla común de Peligro I-V: `hp` 1/1,15/1,30/1,50/1,75, `dmg` 1/1,10/1,20/1,30/1,40, `tele` 1/0,9/0,9/0,9/0,9, `adds`, `cap`, `fury` (150 s; 120 s en IV-V), `v3` (ataque nuevo desde III), `derr`/`regrow` (IV-V), `x2` (V) | | `src/boss.js`, `S.PELIGRO` y `pel()` | M (J3/P8, clásico y bot antiguo); U `?pelx=hp:1.1,dmg5:1.2` |
| Sobrescrituras por jefe: `pelHp` y `pelOver` | Karceron y Letea `pelHp` 1/1,08/1,18/1,5/1,75 y dmg x1,05/x1,10 en II-III; Cenizar `pelHp` 1-1,4 y dmg 1,05-1,2 | `boss_karceron.js:42`, `boss_letea.js:40`, `boss_cenizar.js:46` | M (P8) |
| Vida base calibrada `hpCal` (y `hpCalFam`) | Pastor 4,0; Karceron 2,3; Letea 3,6 (4,7 con familia); Yarlak 4,5; Melaria 3,6; Cenizar 4,1 | `boss*.js`, usada en `S.bossHp` | M (bot antiguo); U `?hpcal=` |
| Daño y cadencia por jefe `dmgK` / `cadK`, corazones por puerta `gateHearts` | Yarlak 1,45/1,3/1; Melaria 1,45/1,0/1; Cenizar 1,0/1,35/3 | `boss_yarlak.js:39`, `boss_melaria.js:39`, `boss_cenizar.js:46` | M (P8); Cenizar U `?ccadk ?cheart ?cpd5 ?cphp5 ?ctele` |
| Furia (enrage) | +25 % al llegar a `fury`, +10 % cada 15 s, tope x2 | `boss.js`, `furyUpdate` | D |
| Telegrafía: `teleMs` con la tabla `EXIT` (px de salida) y la regla `250 + 1000·px/190 (+100)`; hielo `470 + ...`; `teleK` de Cenizar x1,2 | | `boss.js` `teleMs`, `boss_cenizar.js` `Z.evTele`; minijefes en `G.B.mini` y `families.js` | La regla está en el código, **no hay prueba automática que la recorra en todos los ataques** (la pide T-F2-03) |
| Duración de expedición: `bossHp`, `bossDmg`, `guardHp` por Rápida/Normal/Larga; `durMul` 0,75/1/1,1 | | `loot.js` `L.DUR`; `boss.js` `S.durMul` | M (Larga, Pastor P I) |
| Daño del jugador contra jefes: `bossMul` 0,2, tope por uso `bossCap` 3 % de la vida del jefe, `perTargetCap` 400 | | `fusion.js` `F.P` | M (v2); U `?bossmul ?bosscap` |
| Corrosión del Virote: +20/25 % (élites y jefes +10/12 %); tope combinado con debilidad x1,25 | | `fusion.js` (receta `virote`, `F.corrodeApply`, `F.corrode`) | D; U `?corr=` (T-F2-04) |

### 1.2 Horda (lo que decide si llegas al jefe)

| Palanca | Dónde | Estado |
|---|---|---|
| Enemigos (`hp`, `spd`, `dmg`, `cost`, `from`, `maxAlive`), curva de tiers por minuto `tierCurve`, presupuesto del director | `src/main.js` `G.B.enemy`, `G.B.tierCurve`; familias por bioma en `families.js` | M (v2, solo Bosque) |
| Perfil por calidad `G.B.diff` (ALTA/MEDIA/BAJA) | `main.js` `G.B.diff`, aplicado en `G.startGame` | M (T-F0-05, reto 4.3): sin efecto medible |
| Daño global de cartas `cardDmgMul` (x3,5), poderes `pmul` 3, `pcd` 0,6, `pinf`, `infmul`, volley, auxiliares | `main.js` `G.B.cardDmgMul`; `fusion.js` `F.P` | M (v1-v2) |
| Curación: `lvHeal` 20 %, `fuseHeal` 25 PV, corazones `heartP`, `G.B.heal` | `fusion.js` `F.P`, `main.js` `G.B.player/heal` | M (v2) |

### 1.3 Armadura y daño por zona

| Palanca | Valor | Dónde | Estado |
|---|---|---|---|
| `zoneDmg` (multiplica TODO el daño recibido en el bioma, jefe incluido) | 1,00/1,10/1,18/1,26/1,34/1,44 | `armor.js` `ZT`, `A.zone`, `A.reduce` | Cripta x1,10: M sin efecto visible con n=12; resto **D** (T-F2-02); U `?zdmg= ?zdmgall=` |
| Defensa `RD = DEF/(DEF+K)`, `K` 120, tope 45 % | | `armor.js` `A.K`, `A.CAP`, `A.mult` | M (v8, daño evitado 16-22 %); U `?armk ?armcap` |
| DEF/HP por tier (2..14), pesos de slot, refuerzo +15 %/nivel, bonos de set 2/4 | | `armor_data.js` `D.DEF`, `D.HP`, `D.SLOT_DEF`, `SETS` | D para T3-T6 |
| Multiplicadores de prueba | | `armor.js` `A.HPMUL`, `A.DMGMUL`, `A.COSTMUL` | U `?armhp ?armdmg ?armcost` |

### 1.4 Economía y progresión (16 h)

| Palanca | Valor | Dónde |
|---|---|---|
| Probabilidad de partes `L.DROPS` x `L.DROP_MUL` 0,70; garantías de élites y jefe `L.GUARANTEED`; Esencia `L.RARE_P` 0,8 % + pity | | `loot.js` sección BALANCE |
| Brasas por expedición: `BRASAS_ASH` 1,5 % de la Ceniza + `BRASAS_MIN` 21 x (min + 0,04·min²) | ~205 Brasas por 7,5 min de horda + jefe | `loot.js` `L.BRASAS_*`, `L.endRun` |
| Recompensa del jefe: `brasas` 12-20 + 4-5 por parte, x `PELIGRO.brasas` 1-2; PF 3 la 1.ª vez y 2 después, +1 la 1.ª vez en III y V; trofeos 1-2; `gmul` | | `boss*.js` (DEFS), `boss.js` `S.PELIGRO`, `loot.js` `L.endRun` |
| Costes del árbol `L.NODE_TIER` x `L.COST_MUL.node` x `L.TREE_PART_MUL`; techo `L.PF_CAP` 24; fuentes de PF `L.PF_SOURCES` | | `loot.js`, `tree.js` `T.cost` |
| Recetas y rangos de carta `L.COST`, `L.RANKCOST`, `L.RARE_NEED`, `L.COST_MUL.recipe` | | `loot.js` `L.recipe` |
| Armaduras `D.COST`, `D.REF_COST`, `D.SLOT_COST`; trofeos e insignias gastables | | `armor_data.js`, `armor.js` `A.cost` |
| Comercio: trueque 3:1 (Hebra 6:1, 4 por expedición), venta 3 Brasas, tienda, reespecializar | | `loot.js` `L.TRADE`, `L.SELL`, `L.BUY`, `L.RESPEC` |
| Reloj real del jugador `Save.data.stats.playMs` | | `save.js`, `main.js` |
| Potencia que el reto presta por bioma (tier/ref/PF) | 1/+0/6, 2/+1/9, 3/+1/12, 4/+1/15, 5/+1/18 | `kits.js` `K.POWER` (**solo reto**; aquí lo uso como proxy de campaña) |

### 1.5 Coste total del contenido (leído de las tablas reales, `costes.js` -> `costes.json`)

| Bloque | PF | Brasas | Parte que manda (expediciones para reunirla, con el suministro de `L.EXPECT` x 0,70) |
|---|---|---|---|
| Un árbol de etiqueta completo (11 nodos) | 22 | 3.500 | Rayo: Jirón 21 exp.; Acero: Placa 22; Hielo: Escarcha 20; Fuego: Mecha 16,5 |
| Tronco (14 nodos) | 7 | 4.700 | Placa 6 |
| Los 7 árboles | 136 (**techo de PF 24**: no se pueden tener todos a la vez) | 25.200 | |
| Fabricar el set de cada tier T1..T6 (+0) | | 420 / 660 / 960 / 1.320 / 1.800 / 2.400 = 7.560 | Pelaje Glacial: Escarcha 12 exp.; Jalea: Colmillo 16; Brasa Primera: Jirón **22** |
| Los 8 grupos de armadura a +3 | | 16.616 | |
| Rangos II-III de todas las cartas (cota alta) | | ~23.000 | Hebra |

Suministro por expedición Normal que llega al jefe: **~230-280 Brasas** (fórmula de `L.endRun`) y por parte, por ejemplo, Escarcha 3,8, Placa 4,2, Jirón 5,3, Colmillo 6,3.

---

## 2. Tasa de victoria por Peligro y bioma (bot hábil, sin inmortalidad)

### 2.1 Método

- **Herramienta**: `kit_bot.js` (la del reto, calibrada en `CALIBRACION-KITS.md`), por pasos (`?speed=0`, `G.step()`): **determinista**. Bot hábil: horda con la política de `play_bot.js` decidida cada 83 ms; jefe con el esquivador `dodge_fusion.js` (reacción 250 ms, 10 % de errores, azar sembrado). `G.god = false` siempre (el reto lo fuerza; además el navegador de los bots lleva `navigator.webdriver`).
- **Proxy de campaña**: cada partida es una expedición Normal (horda de 7:30 + jefe) en el bioma, con uno de los 8 kits como "cuenta típica de ese punto del juego": armadura nivelada al tier del bioma (+0 en el Bosque, +1 en el resto), 6/9/12/15/18 PF de nodos, ancla, plato y Rango I-II de la baraja del kit. **Sin** el refuerzo de firma k2 (solo existe en el reto) y **sin mutadores**. Peligro forzado I-V.
- **Celda**: 8 kits x 5 biomas x 5 Peligros, semillas `SEED=1`, idx 0-5 (n=6 por kit x bioma x Peligro, 48 por bioma x Peligro, 240 por Peligro). El Peligro solo cambia el jefe, así que **la horda es idéntica entre Peligros con la misma semilla**: las comparaciones entre Peligros van por pares.
- **Ruido**: 0 entre lotes iguales. Comprobado dos veces: (1) 4 partidas de `kits2/base_k1.csv` rehechas con el código actual dan el mismo CSV campo a campo; (2) al reanudar el lote se repitieron 27 partidas y salieron idénticas. Los intervalos son solo de muestreo (Wilson al 95 %).
- **Fuera de la medición**: Cenizar (el Asalto al Cráter no es una expedición y `kit_bot.js` no lo cubre), Peligro con equipo T+3, y la cuenta real de un jugador nuevo (llega al Pastor sin armadura ni PF: más débil que el proxy).

### 2.2 Resultados

Lote `peligro_campana.csv`: 1.200 partidas (8 kits x 5 biomas x 5 Peligros x 6 semillas), 0 errores de consola. Tabla completa: `tabla_peligro_campana.md` (`python3 tools/card-swarm-bot/calib/balance/tabla.py tools/card-swarm-bot/calib/balance/peligro_campana.csv --n=6`).

**Por Peligro (n=240 cada uno):**

| Peligro | victoria % (IC95) | objetivo | desvío | llega al jefe |
|---|---|---|---|---|
| I | **69** (63-75) | 50 | +19 | 90 % |
| II | **61** (55-67) | 40 | +21 | 90 % |
| III | **48** (42-55) | 30 | +18 | 90 % |
| IV | **28** (23-34) | 20 | +8 | 90 % |
| V | **17** (12-22) | 10 | +7 | 90 % |

**Por bioma y jefe (n=48 por celda; IC95 de unos +-13 puntos):**

| bioma (jefe) | I | II | III | IV | V | llega al jefe |
|---|---|---|---|---|---|---|
| Bosque (Pastor) | 42 | 42 | 19 | 15 | 10 | 65 % |
| Cripta (Karceron) | **96** | **94** | **92** | 40 | 21 | 100 % |
| Asfódelo (Letea) | 52 | 54 | 35 | **8** | **2** | 85 % |
| Tundra (Yarlak) | **79** | 48 | 44 | 40 | 23 | 100 % |
| Panal (Melaria) | **77** | **67** | 52 | 40 | 27 | 100 % |
| objetivo | 50 | 40 | 30 | 20 | 10 | |

**Pasos de Peligro por pares** (misma semilla; "a/b" = partidas que gana el nivel bajo y pierde el alto / al revés):

| bioma | I->II | II->III | III->IV | IV->V |
|---|---|---|---|---|
| todos | 32/12 | 43/13 | 58/10 | 38/10 |
| Bosque | **2/2** (II no añade nada) | 12/1 | 4/2 | 4/2 |
| Cripta | **2/1** | **3/2** | 25/0 (salto brusco) | 11/2 |
| Asfódelo | **4/5** | 12/3 | 13/0 | 3/0 |
| Tundra | 18/3 | 9/7 | 8/6 | 11/3 |
| Panal | 6/1 | 7/0 | 8/2 | 9/3 |

**Por kit (media de 5 biomas, n=30):** en I, del 57 % (Ventisca) al 80 % (Lana, Hogar); en V, del 7 % (Pantano, Tempestad) al 27 % (Lana, Hogar). El orden coincide con el del reto.

Lectura (medido):
1. **Peligro I-III es demasiado fácil para el bot hábil**: +18 a +21 puntos, y los intervalos no tocan el objetivo. IV-V quedan +7 a +8 puntos por encima (IV, 23-34; V, 12-22).
2. **La escala no es pareja.** El objetivo pide unos -10 puntos por nivel. Medido: -8, -13, -20 y -11. En tres biomas, **Peligro II no es más difícil que I** (Bosque 2/2, Cripta 2/1, Asfódelo 4/5). En la Cripta, I-III son casi iguales y IV cae de golpe 52 puntos. Cuadra con las tablas: Karceron y Letea tienen `pelHp` 1,08/1,18 en II-III (más bajo que el común, 1,15/1,30) y vuelven al común 1,5/1,75 en IV-V.
3. **Karceron es el caso más claro**: 96/94/92 % en I-III con el set T2 +1, y el bot hábil llega siempre. Ya lo vio `CALIBRACION-KITS.md` (4.1): la potencia del kit no lo mueve. Hace falta tocar al jefe (`hpCal` 2,3 o `pelHp`).
4. **El Pastor se decide en la horda**: el 35 % de las partidas muere antes del jefe, en cualquier Peligro, aun con la Esquila (T1) y 6 PF. Un jugador nuevo llega sin armadura y sin PF, así que este proxy **sobrestima** su primer intento. Contra el jefe gana el 65 % de las veces que llega en I.
5. **Letea IV-V queda por debajo del objetivo** (8 % y 2 %; IC de V 0-11). T-F2-03 suponía que Karceron, Letea y Cenizar estaban "por debajo del objetivo de dificultad". **Medido: Karceron sí está fácil, pero Letea está demasiado dura en IV-V.** Subirla bajaría la dificultad: es decisión del dueño.
6. En Cripta, Tundra y Panal la horda no amenaza al bot hábil: llega al jefe el 100 % de las veces. Ahí `zoneDmg` solo actúa a través del daño del jefe.

### 2.3 Sesgo del bot y efecto de la armadura (por pares, idx 0-3, n=160 por Peligro)

| variante | Peligro I | Peligro III | partidas que solo gana la base / solo la variante | lectura |
|---|---|---|---|---|
| bot hábil (base) | 70 % (62-77) | 49 % (41-56) | | |
| **bot medio** (jefe: reacción 400 ms y 25 % de errores; horda cada 167 ms) | **52 %** (45-60) | **33 %** (26-41) | I: 42/14, p < 0,001; III: 44/19, p = 0,002 | -18 y -16 puntos; mayor en la Cripta (-28 y -41) y la Tundra (-28) |
| **sin armadura** (bot hábil, `zoneDmg` activo) | **56 %** (49-64) | **31 %** (24-38) | I: 41/19, p = 0,006; III: 39/10, p < 0,001 | Asfódelo -40 y -28 (llega al jefe 84 -> 44 %); Tundra III -31; Cripta III -25; **Bosque +18 y +6 (no significativo, p = 0,18 y 0,73)** |

- **Sesgo del bot frente a un jugador (supuesto, no medido con humanos).** El bot hábil ve todas las telegrafías con 250 ms de reacción y conoce las zonas exactas. Con 400 ms y un 25 % de errores pierde 16-18 puntos. Lo único medido antes en el reto es que sin esquiva de telegrafías gana un 3 % (`CALIBRACION-KITS.md` 2), y la fase E (humano) sigue sin hacerse. Es decir: **el resultado va del 3 % al 70 % según la habilidad de esquiva, y no sabemos dónde cae el jugador competente.** Si cae cerca del bot medio, la media ya está en el objetivo en I y III (52 y 33 %). El problema sería solo el reparto por jefe: Cripta 69/50 %, Bosque 25/9 %.
- **Armadura**: con el set de su tier, el bot gana claramente más que sin ella (+14 y +18 puntos), como pide T-F2-02. El Bosque es la excepción: la Esquila no ayuda de forma medible. El daño evitado es del 15 % ahí y del 20-33 % en el resto.

### 2.4 Qué no se midió

- **Cenizar** (Asalto al Cráter): `kit_bot.js` no lo cubre. `boss_fight.js` corre en tiempo real, con una mano fija y sin armadura de cuenta. Hace falta un modo de asalto en el banco (T-F2-01).
- Equipo del tier +3 y del tier -1, y la cuenta real de un jugador nuevo en el Pastor.
- Duraciones Rápida y Larga (todo es Normal), calidades MEDIA y BAJA (en el reto no cambiaban nada) y mutadores (no existen en campaña).
- n=6 por celda kit x bioma: bastan las medias por bioma (n=48) y por Peligro (n=240), no las celdas sueltas de un kit.

---

## 3. Ritmo de progresión (16 h)

### 3.1 Qué se puede decir hoy (estimación desde tablas, **no medido**)

Camino mínimo hasta el final (vencer a los 5 jefes y a Cenizar en Peligro I) con el set de cada tier a +1, el tronco y un árbol de etiqueta:
- Brasas: sets T1-T6 a +0 (7.560) + su +1 (~1.500) + tronco (4.700) + un árbol (3.500) = **~17.000 Brasas**, es decir **~65-75 expediciones que llegan al jefe** a ~250 Brasas.
- Partes: el cuello son los sets altos (Brasa Primera, 22 expediciones de Jirón solo para fabricarlo; Jalea, 16 de Colmillo). Se solapan con las Brasas, así que no suman, pero imponen un mínimo por tier.
- Tiempo: 70 expediciones x ~9,5 min = **~11 h de partida**, más aldea y menús (supuesto +15-25 %): **~13-14 h**, más los intentos fallidos contra cada jefe (dependen de la tabla de la sección 2).

Los intentos contra los jefes, con las tasas de la sección 2.2 (bot hábil; esperanza de 1/p intentos por nivel):
- **Camino al final en Peligro I**: Pastor 2,4 + Karceron 1,0 + Letea 1,9 + Yarlak 1,3 + Melaria 1,3 = **~8 expediciones** (más Cenizar, sin medir). Los jefes casi no frenan: las horas las ponen los recursos.
- **Escalera completa I-V de los 5 jefes**: Pastor 27 + Karceron 10 + Letea **69** (V al 2 %: 1 de 48 partidas, muy incierto) + Yarlak 12 + Melaria 11 = **~130 expediciones (~20 h)** solo de intentos, con el bot hábil. Con un jugador más flojo, bastante más.

Conclusión provisional: el orden de magnitud cuadra con las 16 h, pero **la cifra depende de dos cosas que no están medidas**: cuánto rinde de verdad una expedición de un jugador (el bot de economía v5 es antiguo: 123 partes y 226 Brasas a 9 min, con `?god=1`) y cuántos intentos necesita cada jefe según la potencia que lleve.

### 3.2 Diseño propuesto del simulador (T-F2-05)

Sin navegador, en Node, `tools/card-swarm-economy/`:
1. **Entrada de tablas**: leer de la página una vez (como `costes.js`) todos los costes, fuentes de PF, drops esperados, recompensas por Peligro, y guardarlos en JSON con hash de versión.
2. **Modelo de expedición**: rendimiento por bioma y duración (partes por tipo, Brasas, Esencias, trofeos, insignias) **medido con un bot de economía** en campaña (no en el reto), separado en "muere en la horda a los t s" y "llega al jefe". Hoy falta: `kit_bot.js` corre el reto, que paga su propia tabla; hay que añadirle un modo campaña que deje correr `L.endRun` y vuelque el botín.
3. **Modelo de victoria**: `p(victoria | jefe, Peligro, potencia)` con potencia = (tier y refuerzo de armadura, PF gastados, rangos). Sale del banco (sección 2) barriendo la potencia: es lo que convierte el balance de combate en horas.
4. **Políticas de jugador**: torpe, medio y hábil (tasa de victoria del banco con el bot correspondiente) y una política de compra (qué fabrica primero; por defecto "set del tier del siguiente jefe, luego tronco, luego árbol de la build").
5. **Salida**: horas hasta cada jefe, cada set, cada rango y el final; recurso que limita en cada tramo; reparto entre tiempo en combate y en aldea (el contador separado de `stats` que pide T-F2-05).
6. **Contraste**: `playMs` del dueño en su partida y en el playtest de T-F2-06.

---

## 4. Plan priorizado

Regla: un cambio cada vez, primero con perilla por URL. Cada paso se mide por pares con las mismas semillas de `lote_peligro.sh`, y el antes y el después se escriben en el README del juego. **Nada de lo que sigue está aplicado.** Sube la dificultad salvo donde se indica.

### 4.1 Se puede cerrar ya con bots (antes de jugar en móvil)

| # | Qué | Palanca y orden de magnitud a barrer | Efecto en la dificultad | Cómo se verifica | Riesgo |
|---|---|---|---|---|---|
| 1 | **Banco T-F2-01** sobre lo hecho aquí: `kit_bot.js` en modo campaña (botín real con `L.endRun`), modo Asalto para Cenizar, equipo del tier +3 y -1, perfil torpe, CSV con muerte por fuente y prueba de humo de 2 celdas en CI | Herramienta | ninguno | Dos lotes iguales dan 0 puntos de diferencia (ya comprobado); el torpe pierde más que el hábil en todas las celdas | Bajo |
| 2 | **Decidir el ancla bot -> humano** (decisión del dueño 1): ¿el objetivo se mide con el bot hábil o con el medio? | | | | Sobreajustar al bot |
| 3 | **Karceron I-III** (el caso más grave): 92-96 % frente a 50/40/30 | `?hpcal=` 2,3 -> 2,6-3,2 y `?pelx=` o `pelHp` II-III 1,08/1,18 -> 1,15/1,30 (la tabla común) | **sube** | Cripta I/II/III con el bot elegido en el paso 2 dentro de +-8 puntos del objetivo; pares McNemar | Que IV-V suban también (vigilar 40/21) |
| 4 | **Escala de Peligro I->II** (en 3 biomas II = I) | Tabla común: `hp` II 1,15 -> ~1,25 o `dmg` II 1,10 -> ~1,20 (`?pelx=hp2:...`) | **sube** II | Paso I->II de -8 a unos -10 puntos por pares, sin tocar I | Bajo; una celda de la tabla |
| 5 | **Yarlak y Melaria en I** (77-79 %) | `hpCal` por jefe (+10-15 %) o `dmgK`; Melaria también II (67 %) | **sube** | Tundra y Panal I dentro de +-8 del objetivo | Yarlak II-III ya está cerca (48/44): tocar solo I con `pelHp` |
| 6 | **Bosque**: decidir si el Pastor I tiene que costar un 42 % aun con equipo T1 | Horda del Bosque (presupuesto del director, `tierCurve`), **no** `zoneDmg` (allí es 1,0) | según el caso | Llega al jefe 65 % -> ? y victoria tras llegar | Es la primera experiencia: medir con la cuenta nueva real (sin armadura ni PF) antes de tocar nada |
| 7 | **`zoneDmg` y armadura (T-F2-02)**: ya cumplen "sin armadura claramente más difícil" (+14 y +18 puntos). Falta medir el tier +3 y si el Bosque necesita algo | Barrer `?zdmg=` en Tundra, Panal y Cráter (1,26-1,44 sin medir) solo si 3-5 no bastan | **sube** | Diferencia con y sin armadura >= 10 puntos en cada bioma; +3 no más de +20 sobre +1 | Endurecer a la vez horda y jefe |
| 8 | **Corrosión (T-F2-04)** | `?corr=` | según el caso | Tiempo de pelea con y sin Virote en 3 jefes, por pares | Bajo |
| 9 | **Prueba automática de la regla de esquiva** (falta) | Recorrer `G.Boss.EXIT`/`teleMs` de cada ataque, de minijefes y familias, en Peligro I-V | ninguno | `tele >= 250 + 1000·px/190` en todos | Bajo; obligatorio antes de acortar telegrafías |

### 4.2 Necesita juego humano en móvil (T-F2-06)

- **Calibrar el sesgo bot -> humano**: 10-15 peleas del dueño con `?god=0` en 2 jefes (Karceron, I y III; Letea, III). Se comparan con el bot hábil y el medio en las mismas condiciones y se elige el perfil del banco. Sin este dato, todos los porcentajes de este documento ordenan los jefes, pero no fijan el valor absoluto.
- **Letea IV-V (8 % y 2 %)**: ¿es injusta o es el techo para expertos? Subirla **baja la dificultad**. Solo con la decisión del dueño y tras revisar los patrones (game-designer).
- **Primer Pastor** con una cuenta nueva y la sensación de la horda del Bosque en móvil.
- **Horas reales**: `playMs` del dueño frente al simulador (T-F2-05).

### 4.3 Pruebas de `tools/card-swarm-bot/tests.js` afectadas (cuando se cambie algo)

- `armor2` (comprobación "zoneDmg por defecto en los 6 biomas", `1,1.1,1.18,1.26,1.34,1.44`) y `armor` (golpe de 10 = 11 en la Cripta): solo si se toca `zoneDmg`.
- Peligro y `hpCal`: hoy no hay pruebas que fijen esas cifras. Propongo añadir una que congele la tabla aprobada al cerrar F2, más la de la regla de esquiva (punto 9).
- `daily`, `seed` y `diff`: el reto calcula la vida del jefe con la misma tabla de Peligro y `hpCal`. **Tocar los puntos 3-5 cambia también la dificultad del reto diario** (que no se debe tocar), aunque no rompa sus pruebas. Hay que medir el reto real (`kit_bot.js DAILY=1`) tras cada cambio o separar las tablas de campaña y reto. Es decisión del dueño (2).

## 5. Decisiones que necesito del dueño

1. **¿Contra qué se mide el 50/40/30/20/10?** (a) Bot hábil: hay que subir la dificultad en I-III unos 20 puntos. (b) Bot medio: la media ya cuadra en I y III, y solo se corrigen los jefes desviados. (c) Esperar al playtest humano (T-F2-06) para fijar el ancla. Recomiendo (c) para el valor absoluto y empezar ya con lo que vale con cualquier ancla: Karceron I-III y el escalón I->II.
2. **Reto diario**: los cambios en jefes y Peligro también lo mueven. ¿Separamos las tablas (campaña y reto) o aceptamos remedirlo tras cada cambio?
3. **Letea IV-V** está por debajo del objetivo (8 % y 2 %). ¿Se suaviza (baja la dificultad) o se deja como techo?
4. **Primer Pastor**: ¿cuánto debe costar el primer jefe a un jugador sin equipo?
5. **"Final" para las 16 h**: ¿vencer a Cenizar una vez, o incluye la escalera de Peligro V y todos los sets? Cambia el objetivo del simulador en un factor 2.

---

## 6. Lote 1 aplicado: Karceron I-III y escalón de Peligro II (aprobado por el dueño)

**Objetivos medibles** (bot hábil, que sobreestima: se apunta por encima de 50/40/30 pero con la pendiente correcta):
- Karceron: I entre 65 y 75 %, II entre 50 y 65 %, III entre 40 y 55 %, siempre I > II > III > IV. IV-V sin cambios.
- Peligro II: por debajo de I en cada bioma, y por encima de III.
- Reto diario: **sin cambios**. Sin Letea, Yarlak, Melaria (ajustes propios) ni Peligro IV-V.

### 6.1 Qué cambia

| Valor | Archivo y función | Antes | Después |
|---|---|---|---|
| Peligro II común (`hp`, `dmg`) | `src/boss.js`, `S.CAMP.pel[2]`, leído por `pel()` | 1,15 / 1,10 | **1,25 / 1,15** (solo en campaña) |
| HP de Karceron por Peligro I-V | `src/boss.js`, `S.CAMP.boss.karceron.pelHp`, leído por `S.bossHp` -> `S.pelHpOf` | 1,0 / 1,08 / 1,18 / 1,5 / 1,75 | **1,75 / 1,95 / 2,0** / 1,5 / 1,75 (solo en campaña) |

**Aislamiento del reto.** La capa `S.CAMP` solo actúa cuando `G.daily` es nulo (`S.campOn()`). El reto sigue con `PELIGRO` y con los `pelHp` y `pelOver` de cada jefe tal cual. La perilla `?dev=1&baltab=camp|reto` fuerza una capa; los bots del reto la usan para medir la campaña. `?pelx=` también pisa la capa de campaña.

**Qué toca de verdad el Peligro II común.** Karceron, Letea y Cenizar tienen `pelHp` y `pelOver` propios, así que el cambio común en II solo llega al Pastor, a Yarlak y a Melaria. Letea no se toca (orden del encargo), así que **el Asfódelo sigue con II igual que I** (52 frente a 54 %).

**Paneles.** El Portal y Vesper muestran ahora el HP y el daño que ve el jugador (`S.pelHpOf`, `S.pelDmgOf`). Antes, la ficha de la cacería mostraba el HP de la tabla común y no el `pelHp` del jefe.

### 6.2 Exploración con perillas (sin tocar el código; `lote_l1_explora.sh`, por pares con `peligro_campana.csv`)

| Karceron, factor de HP sobre el actual (`?hpcal=`) | I | II | III |
|---|---|---|---|
| x1,0 (base) | 96 | 94 | 92 |
| x1,3 (2,99) | 83 | 88 | 73 |
| x1,6 (3,68) | 81 | 75 | 54 |
| x1,9 (4,37) | 60 | 54 | 35 |

| Peligro II común (`?pelx=`) | Bosque | Tundra | Panal |
|---|---|---|---|
| base 1,15 / 1,10 | 42 | 48 | 67 |
| 1,25 / 1,15 (n=48) | 29 (8/2, p = 0,11) | 62 (5/12, p = 0,14) | 60 (6/3, p = 0,51) |
| 1,30 / 1,20 (incompleto, n=36-41) | 22 | 50 | 56 |

Elegí 1,25 / 1,15: es el escalón más pequeño que deja II por debajo de I y deja II por encima de III en el Bosque y el Panal. Con 1,30 / 1,20, el Bosque en II quedaba al nivel de III.

### 6.3 Verificación con el código nuevo (`lote_l1_verifica.sh`, `l1v_camp.csv`, `l1v_reto.csv`; 568 partidas, 0 errores)

Karceron (Cripta), n=48 por celda, por pares con la base:

| Peligro | antes | **después** | solo antes / solo después | p |
|---|---|---|---|---|
| I | 96 (86-99) | **67 (53-78)** | 14 / 0 | < 0,001 |
| II | 94 (83-98) | **54 (40-67)** | 20 / 1 | < 0,001 |
| III | 92 (80-97) | **50 (36-64)** | 20 / 0 | < 0,001 |
| IV | 40 (27-54) | 40 (27-54) | 0 / 0, partidas idénticas | |
| V | 21 (12-34) | 21 (12-34) | 0 / 0, partidas idénticas | |

Peligro II, n=48: Bosque 42 -> 29 % (18-43); Panal 67 -> 60 % (46-73); Tundra 48 -> 62 % (48-75; 5/12, p = 0,14, ruido del cambio de ritmo del jefe); Asfódelo 54 -> 54 % (idénticas).

Tabla completa, con las celdas que no cambian tomadas de `peligro_campana.csv`:

| bioma | I | II | III | IV | V | I->II por pares (solo I / solo II) |
|---|---|---|---|---|---|---|
| Bosque | 42 | **29** | 19 | 15 | 10 | 8 / 2 (antes 2 / 2) |
| Cripta | **67** | **54** | **50** | 40 | 21 | 8 / 2 (antes 2 / 1) |
| Asfódelo | 52 | 54 | 35 | 8 | 2 | 4 / 5 (sin cambio: Letea fuera del lote) |
| Tundra | 79 | **62** | 44 | 40 | 23 | 15 / 7 |
| Panal | 77 | **60** | 52 | 40 | 27 | 12 / 4 |
| **media** (n=240) | **63** (57-69) | **52** (46-58) | **40** (34-46) | 28 (23-34) | 17 (12-22) | 47 / 20 (antes 32 / 12) |
| antes | 69 (63-75) | 61 (55-67) | 48 (42-55) | 28 | 17 | |
| objetivo | 50 | 40 | 30 | 20 | 10 | |

**Resultado.** **Sube la dificultad** de I-III: -6, -9 y -8 puntos de media. Los escalones entre niveles quedan en -11 / -12 / -12 / -11, frente a -8 / -13 / -20 / -11 antes: la pendiente queda pareja. La media sigue 11-13 puntos por encima del objetivo, que es lo buscado con el bot hábil. Karceron cumple los tres objetivos.

**Controles (medido).**
- Peligro I en Bosque y Tundra y Karceron IV-V: 192 partidas idénticas campo a campo a las de antes.
- Reto real, días 20401-20440 con el código nuevo y sin perillas: los 40 días son idénticos a `kits2/reto_real_r2_k2.csv` (16 Oros de 40). El aislamiento es por construcción (`G.daily`), así que no remedí los 200 días.

### 6.4 Riesgos

- **Karceron en III tiene más HP que en IV** (34.500 frente a 25.875 en Normal). IV sigue siendo más difícil (40 frente a 50 %) por el daño x1,3, la Furia a 120 s y el rebrote de partes, pero el Portal mostrará "HP jefe x2,00" en III y "x1,50" en IV. Se corrige en el lote de Peligro IV-V (IV ya está 20 puntos por encima del objetivo).
- **Karceron en I sube un 75 % de HP**: es el 2.º jefe y el primer muro de la campaña. Con el bot medio (sección 2.3) Karceron I estaba en el 69 %; con este cambio cabe esperar en torno al 40-50 % humano. Hay que confirmarlo en móvil.
- **Asfódelo II sigue igual que I**: hay que tocar Letea (otro lote, con el visto bueno del dueño).
- Las cacerías usan la misma capa: en la cacería de Karceron I-III también sube el HP.

### 6.5 Qué debe probar el dueño en el móvil (`?god=0`)

1. Karceron en Peligro I con el set Carcelero: ¿la pelea dura demasiado o se hace pesada? Antes rondaba los 135 s; ahora habrá algo más de vida.
2. Karceron en II y III: ¿se nota el escalón?
3. Pastor y Melaria en Peligro II frente a I: ¿II se siente más duro, pero justo?

### 6.6 Pruebas

- `tests.js boss`: 3 comprobaciones nuevas (HP de Karceron por Peligro en campaña y en el reto; Peligro II común en los dos modos; el resto de la tabla, Letea y Karceron IV-V sin tocar).
- `seed`, `diff` y `daily`: no fijan hashes de peleas de campaña contra Karceron ni de Peligro II. Las semillas de jefe comparan dos corridas del mismo código y las partidas normales paran antes del jefe. Ningún hash cambia. `armor` y `armor2`: sin cambios (no se tocó `zoneDmg`).

---

## 7. Lote 2 aplicado: Letea (Asfódelo), Peligro II más duro que I (aprobado por el dueño)

**Objetivo medible** (bot hábil, que sobreestima unos 10 puntos):
- En campaña, la victoria en Letea II tiene que quedar **claramente por debajo de I**: diferencia por pares significativa (McNemar p < 0,05) con n >= 96.
- I-III van hacia la escalera 50/40/30. No se baja la dificultad de ningún nivel sin el visto bueno del dueño.
- Fuera del lote: Karceron, Yarlak, Melaria y Peligro IV-V. El reto diario no cambia.

**Por qué el lote 1 no llegaba a Letea.** Letea tiene `pelHp` (1,08 en II) y `pelOver` (daño x1,05 y telegrafía x1 en II) propios, que pisan la fila común de Peligro.

### 7.1 Qué cambia

| Valor | Archivo y función | Antes | Después |
|---|---|---|---|
| Daño de Letea en Peligro II | `src/boss.js`, `S.CAMP.boss.letea.pelOver[2]`, leído por `pel()` mediante `bossOver()` | x1,05 | **x1,10** (solo en campaña; igual que el de III) |

- **Mecanismo nuevo.** `S.CAMP.boss[id].pelOver[n]` pisa el `pelOver` del jefe solo en campaña (`S.campOn()`). `S.pelDmgOf` lo usa, así que el Portal muestra "daño +10 %".
- **Perilla de exploración nueva** `?dev=1&campx=letea.hp2:1.25,letea.dmg2:1.15` (`hpN` = HP del jefe en el Peligro N; cualquier otro campo va a su `pelOver` de campaña). Está en la lista cerrada de `dev.js`.
- **Sin cambios:** el HP de Letea en todos los Peligros, su telegrafía (x1 en II, así que la regla de esquiva no cambia), I y III-V, y la tabla del reto.

### 7.2 Exploración (`lote_l2_explora.sh`, Asfódelo II, campaña forzada, por pares con la base)

Base en campaña con el código del lote 1 (`l2_base.csv`, n=96, idx 0-11; las 144 partidas de idx 0-5 son idénticas a `peligro_campana.csv`): **I 55 % (45-65), II 51 % (41-61), III 40 % (30-50)**. I frente a II por pares: 12 / 8, sin diferencia.

| Variante de Letea II | n | victoria II | solo base / solo variante | p |
|---|---|---|---|---|
| A: HP 1,08 -> 1,25 | 48 | 31 (20-45) | 12 / 1 | 0,003 |
| B: daño 1,15 y telegrafía 0,9 | 48 | 27 (17-41) | 14 / 1 | < 0,001 |
| C: A + B | 48 | 23 (13-37) | 15 / 0 | < 0,001 |
| D: HP 1,4, daño 1,15 y telegrafía 0,9 | 48 | 17 (9-30) | 18 / 0 | < 0,001 |
| E: HP 1,15 | 96 | 40 (30-50) | 16 / 5 | 0,027 |
| **F: daño 1,10** | 96 | **41 (31-51)** | 12 / 2 | 0,013 |
| G: HP 1,12 y daño 1,08 | 96 | 33 (25-43) | 22 / 5 | 0,002 |
| H: daño 1,08 | 96 | 42 (32-52) | 11 / 2 | 0,022 |
| J: F + daño III 1,10 -> 1,15 (medido en III) | 96 | III 38 (28-47) frente a 40 | 7 / 5 | 0,77: **no es un resultado** |

Letea II es muy sensible: con cualquier cambio de los grandes (A-D), II queda por debajo de III. Elegí **F**, el cambio más pequeño y fácil de leer: el daño de II pasa al mismo valor que el de III, que ya tenía 1,10. F, E y H dan lo mismo dentro del ruido (40-42 %). Que G, más suave que A, quite más que E o H es ruido del cambio de ritmo de la pelea, no una tendencia. Tocar III (J) no mueve nada medible, así que III no cambia.

### 7.3 Verificación con el código nuevo (`lote_l2_verifica.sh`, `l2v_camp.csv`, `l2v_reto.csv`; 472 partidas, 0 errores)

Letea (Asfódelo), campaña, por pares con las mismas semillas:

| Peligro | n | antes | **después** | solo antes / solo después | objetivo |
|---|---|---|---|---|---|
| I | 96 | 55 (45-65) | 55 (45-65) | partidas idénticas | 50 |
| II | 96 | 51 (41-61) | **41 (31-51)** | 12 / 2 (p = 0,013) | 40 |
| III | 96 | 40 (30-50) | 40 (30-50) | partidas idénticas | 30 |
| IV | 48 | 8 (3-20) | 8 (3-20) | partidas idénticas | 20 |
| V | 48 | 2 (0-11) | 2 (0-11) | partidas idénticas | 10 |

- **I frente a II, después**, por pares con n=96: 16 partidas las gana solo I y 2 solo II (p = 0,001). **II queda claramente por debajo de I** (antes, 12 / 8).
- **II frente a III**: 12 / 11, iguales para el bot.
- **Controles.** Las 96 partidas de II son idénticas a las de la variante F de la exploración. Karceron II sale idéntico a `l1v_camp.csv` (48 de 48).
- **Reto real**, días 20401-20440 sin perillas: los 40 días son idénticos campo a campo a `kits2/reto_real_r2_k2.csv` (16 Oros).

**Resultado.** **Sube la dificultad de Letea II** (-10 puntos). Con esto, Peligro II queda por debajo de I en los 5 biomas de la campaña.

Tabla de la campaña tras los lotes 1 y 2 (bot hábil). Para Letea uso n=96; el resto, como en la sección 6.3:

| bioma | I | II | III | IV | V |
|---|---|---|---|---|---|
| Bosque | 42 | 29 | 19 | 15 | 10 |
| Cripta | 67 | 54 | 50 | 40 | 21 |
| Asfódelo | 55 | **41** | 40 | 8 | 2 |
| Tundra | 79 | 62 | 44 | 40 | 23 |
| Panal | 77 | 60 | 52 | 40 | 27 |

### 7.4 Riesgos y pendientes

- **Letea II y III quedan iguales para el bot** (41 y 40 %). III solo se distingue por el HP (x1,18 frente a x1,08) y por el ataque nuevo `v3`. Dejarlos separados pide tocar III: el daño no se mostró eficaz (J), así que habría que probar HP o el ataque nuevo, en otro lote.
- **Letea I (55 %) y III (40 %)** están cerca del objetivo bruto (50/30), es decir, más duros que la regla de "bot +10". Llevarlos a 60/40 **bajaría la dificultad**: no lo hago sin el visto bueno del dueño.
- **Letea IV-V** sigue muy por debajo del objetivo (8 y 2 %; decisión 3 de la sección 5).
- Un +5 % de daño solo en II es poco visible para el jugador. El efecto viene de que Letea II pega como III, sin el HP de III.

### 7.5 Qué debe probar el dueño en el móvil (`?god=0`)

1. Letea en I y luego en II, con el set del Asfódelo: ¿II se nota más dura?, ¿algún golpe de Letea II se siente injusto?
2. Letea II frente a III: ¿III ofrece algo distinto (ataque nuevo) o se siente igual?

### 7.6 Pruebas

- `tests.js boss`: 2 comprobaciones nuevas. (1) Letea II: daño x1,10 en campaña y x1,05 en el reto, con la telegrafía en x1. (2) El HP y los Peligros I y III-V de Letea son iguales en campaña y en el reto. Además, el texto de la comprobación del lote 1 dice ahora "el HP de Letea".
- `seed`, `diff` y `daily`: **ningún hash cambia**. Las partidas con semilla de jefe se comparan entre dos corridas del mismo código, las normales paran antes del jefe y el reto usa la tabla del reto.

---

## 8. Lote 3 aplicado: Peligro IV y V (aprobado por el dueño)

**Objetivos medibles:**
- En campaña, la escalera es monótona para los 6 jefes: el HP y el daño en IV son >= que en III, y en V >= que en IV. El Portal muestra valores crecientes.
- Victoria del bot hábil hacia 20 % en IV y 10 % en V, con el margen habitual (~+10). V no debe bajar de ~8-10 % e IV no debe ser más fácil que III.
- Letea no se toca en ningún Peligro (decisión del dueño: IV-V, 8 y 2 %, son el techo para expertos). El reto diario no cambia.

**Diagnóstico.** Antes del lote, solo Karceron rompía la escalera: x2,0 de HP en III frente a x1,5 en IV y x1,75 en V (por el lote 1). Pastor, Yarlak y Melaria usan la tabla común, que ya crecía. Cenizar y Letea tienen tablas propias crecientes. Victoria en IV / V: Pastor 15 / 10 (ya en el objetivo), Karceron 40 / 21, Yarlak 40 / 23 y Melaria 40 / 27, los tres 10-20 puntos por encima.

### 8.1 Qué cambia (solo campaña, `src/boss.js`, `S.CAMP.boss`, leído por `S.bossHp` -> `S.pelHpOf`)

| Jefe | HP x Peligro I / II / III / IV / V, antes | después |
|---|---|---|
| Karceron | 1,75 / 1,95 / 2,0 / **1,5 / 1,75** | 1,75 / 1,95 / 2,0 / **2,0 / 2,2** |
| Yarlak | 1 / 1,25 / 1,3 / **1,5 / 1,75** (tabla común de campaña) | 1 / 1,25 / 1,3 / **1,7 / 1,85** |
| Melaria | igual que Yarlak | 1 / 1,25 / 1,3 / **1,7 / 1,85** |

- No cambia ningún daño ni ninguna telegrafía: la regla de esquiva no se ve afectada.
- I-III de Yarlak y Melaria repiten la tabla común de campaña (ahora escrita en su `pelHp`); el control lo confirma, partida por partida.
- Pastor, Letea y Cenizar no cambian.
- Arreglo en la perilla `?campx=`: para un jefe sin `pelHp` propio, partía de la tabla del reto en vez de la de campaña en II. Solo afectaba a la exploración.

### 8.2 Exploración (`lote_l3_explora.sh`, campaña forzada, n=48 por celda, por pares con `peligro_campana.csv`)

| Variante (HP IV / V) | IV | V | solo antes / solo variante (IV; V) |
|---|---|---|---|
| Karceron base 1,5 / 1,75 | 40 | 21 | |
| K3: 2,0 / 2,2 (**elegida**: el mínimo para que IV >= III) | 19 | 15 | 12 / 2 (p = 0,013); 5 / 2 |
| K1: 2,05 / 2,2 | 19 | 15 | 13 / 3; 5 / 2 |
| K2: 2,2 / 2,45 | 19 | 17 | 15 / 5; 5 / 3 |
| Yarlak base 1,5 / 1,75 | 40 | 23 | |
| **Y1: 1,7 / 1,85** (elegida) | 25 | 17 | 11 / 4 (p = 0,12); 8 / 5 |
| Y2: 1,85 / 2,0 | 17 | 15 | 15 / 4 (p = 0,02); 7 / 3 |
| Melaria base 1,5 / 1,75 | 40 | 27 | |
| **M1: 1,7 / 1,85** (elegida) | 27 | 17 | 8 / 2 (p = 0,11); 7 / 2 |
| M2: 1,85 / 2,0 | 23 | 23 | 11 / 3; 4 / 2 |

En Karceron IV no hay margen: con cualquier HP >= III, IV cae al 19 %. Las tres variantes dan lo mismo, así que me quedo con la más pequeña que cumple la escalera. Para Yarlak y Melaria elegí los mismos valores (1,7 / 1,85): quedan en el margen del bot (25-27 % en IV y 17 % en V), son fáciles de leer y no se pasan. Con Y2 y M2, IV bajaba al 17-23 %.

### 8.3 Verificación con el código nuevo (`lote_l3_verifica.sh`, `l3v_camp.csv`, `l3v_reto.csv`; 488 partidas, 0 errores)

**Controles (medido):**
- Las 288 partidas de Cripta, Tundra y Panal en IV-V son idénticas a las variantes K3, Y1 y M1.
- Letea I-V (80 partidas), Bosque IV-V (32) y Cripta, Tundra y Panal III (48) son idénticos, partida por partida, a la campaña de antes.
- Reto real, días 20401-20440 sin perillas: los 40 días son idénticos a `kits2/reto_real_r2_k2.csv` (16 Oros).

| bioma (jefe) | IV antes | **IV después** | V antes | **V después** | IV: solo antes / solo después | V: solo antes / solo después |
|---|---|---|---|---|---|---|
| Cripta (Karceron) | 40 (27-54) | **19 (10-32)** | 21 (12-34) | **15 (7-27)** | 12 / 2 (p = 0,013) | 5 / 2 (p = 0,45) |
| Tundra (Yarlak) | 40 (27-54) | **25 (15-39)** | 23 (13-37) | **17 (9-30)** | 11 / 4 (p = 0,12) | 8 / 5 (p = 0,58) |
| Panal (Melaria) | 40 (27-54) | **27 (17-41)** | 27 (17-41) | **17 (9-30)** | 8 / 2 (p = 0,11) | 7 / 2 (p = 0,18) |
| los 3 juntos (n=144) | 40 (33-48) | **24 (18-32)** | 25 (19-33) | **17 (11-24)** | 31 / 8 (p < 0,001) | 20 / 9 (p = 0,06) |
| Bosque y Asfódelo | 15 y 8 | sin cambio | 10 y 2 | sin cambio | idénticas | idénticas |
| **media de los 5 biomas** (n=240) | 28 (23-34) | **19 (14-24)** | 17 (13-22) | **12 (9-17)** | | |
| objetivo | 20 | | 10 | | | |

**Resultado.** **Sube la dificultad** de IV (-9 puntos de media) y de V (-5). En los tres jefes juntos, la bajada de IV es clara (p < 0,001); la de V está en el borde (p = 0,06). Por jefe, con n=48, solo Karceron IV es significativo por separado. La media queda en 19 % en IV y 12 % en V, casi en el objetivo bruto. Ningún jefe tocado baja del 15 % en V.

Escalera de la campaña tras los lotes 1-3 (bot hábil, %):

| bioma (jefe) | I | II | III | IV | V |
|---|---|---|---|---|---|
| Bosque (Pastor) | 42 | 29 | 19 | 15 | 10 |
| Cripta (Karceron) | 67 | 54 | 50 | 19 | 15 |
| Asfódelo (Letea) | 55 | 41 | 40 | 8 | 2 |
| Tundra (Yarlak) | 79 | 62 | 44 | 25 | 17 |
| Panal (Melaria) | 77 | 60 | 52 | 27 | 17 |

### 8.4 Riesgos

- **Karceron salta de 50 % en III a 19 % en IV.** La escalera de HP ya es correcta, pero el salto en victorias es el más grande del juego: IV suma daño x1,3, Furia a 120 s y rebrote de partes. Para el bot, IV queda en el objetivo bruto (20 %), sin margen. Si el humano esquiva peor, puede sentirse como un muro. La alternativa sería quitar HP en III, pero eso **baja la dificultad** de III y se fue del objetivo en el lote 1. Decisión del dueño tras jugarlo.
- Con n=48 por celda, IV-V de Yarlak y Melaria no son significativos uno a uno. El efecto conjunto sí lo es en IV (p < 0,001).
- **Cenizar sin medir** (el banco no cubre el Asalto). Su tabla ya crecía, así que no se tocó. (Medido en el lote 4, sección 9.)
- El Portal mostrará "HP jefe x2,00" en III y en IV para Karceron (iguales, pero ya no decrecientes) y "x2,20" en V.

### 8.5 Qué debe probar el dueño en el móvil (`?god=0`)

1. Karceron en III y luego en IV: ¿IV es un muro injusto o un reto?
2. Yarlak y Melaria en IV: ¿la pelea dura demasiado? Tienen un 13 % más de vida que antes.
3. Mirar en el Portal que los multiplicadores de HP y daño crezcan de I a V en cada jefe.

### 8.6 Pruebas

- `tests.js boss`:
  - Se actualiza la comprobación del HP de Karceron (campaña 1,75 / 1,95 / 2 / 2 / 2,2).
  - La comprobación "la capa no toca..." ya no compara Karceron IV-V entre modos, porque ahora cambia a propósito.
  - 4 comprobaciones nuevas: HP y daño no decrecen en ningún jefe en campaña; los valores de Yarlak y Melaria en campaña y en el reto; Letea (I, III-V), Pastor (III-V) y Cenizar iguales en los dos modos; el reto mantiene x1,5 / x1,75 en IV-V para Karceron, Yarlak y Melaria.
- `seed`, `diff` y `daily`: **ningún hash cambia**, por las mismas razones de los lotes 1 y 2.

## 9. Lote 4: Cenizar en el Asalto, Yarlak y Melaria en Peligro I, regla de esquiva y lo que queda sin medir

**Objetivos medibles:**
- Cenizar (Asalto al Cráter, campaña): victoria del bot hábil, por Peligro, cerca de 50/40/30/20/10 con el margen habitual (~+10, es decir, ~60/50/40/30/20). Solo se ajusta si una celda queda a más de 15 puntos o si un escalón no es monótono. Los cambios van en `S.CAMP`, solo en campaña.
- Yarlak y Melaria en Peligro I: ~60 % (50 + margen), sin quedar por debajo de II.
- Regla de esquiva (tele >= 250 + 1000 x salida / 190 ms; hielo: 470 + ...) comprobada por prueba automática sobre todos los ataques con salida declarada, en Peligro I-V, en campaña y en el reto.
- Letea y el reto diario no cambian.

**Método:**
- `kit_bot.js` tiene un modo nuevo, `ASSAULT=1`. Arranca el Asalto real (`G.launchReq` con `mode:'hunt'`, `final:true`) con:
  - los 8 kits con armadura T6 +3 y 21 PF;
  - el mazo de las 2 etiquetas del kit más las neutrales;
  - esquiva del jefe con ráfaga y horizonte de 2,8 s (`BHOR`).
- Si la pelea pasa de 32,5 min de combate (`__capMs`, 1950 s), cuenta como derrota ("tablas"). Sin ese tope, 25 de 240 partidas no terminaban.
- n=48 por celda y semilla. Cenizar I-III con 2 bloques de semillas (n=96). Comparación por pares con McNemar exacto. IC95 de Wilson.
- Guion: `lote_l4.sh`. Datos: `l4_cenizar.csv` (semilla 1) y `l4_cenizar_s2.csv` (semilla 2, I-III).

### 9.1 Cenizar antes del cambio (medido)

| Peligro | n | victoria % (IC95) | tablas (>= 32,5 min) | objetivo + margen |
|---|---|---|---|---|
| I | 96 | 70 (60-78) | 9 | 60 |
| II | 96 | **75 (65-83)** | 3 | 50 |
| III | 96 | 53 (43-63) | 12 | 40 |
| IV | 48 | 33 (22-47) | 7 | 30 |
| V | 48 | 27 (17-41) | 3 | 20 |

**Diagnóstico.**
- II no era más difícil que I. Por pares, I frente a II: 11 / 16 (p = 0,44). Además, II quedaba 25 puntos por encima de su objetivo.
- La causa: Cenizar tiene tabla propia (HP 1 / 1,1 / 1,2 / 1,3 / 1,4; daño 1 / 1,05 / 1,1 / 1,15 / 1,2) y no recibe la subida común de II de la capa de campaña (lote 1).
- III-V quedan a 3-13 puntos de su objetivo con margen: dentro de la regla, no se tocan.
- Por semillas, II salió 67 % con la semilla 1 y 83 % con la semilla 2. Es el ruido normal con n=48 (±13), y por eso este lote usa n=96 en I-III.

### 9.2 Exploración de Cenizar II (`?campx=`, n=96, por pares con la base)

| Variante II (HP / daño) | victoria % (IC95) | solo base / solo variante | ¿monótona? |
|---|---|---|---|
| base 1,1 / 1,05 | 75 (65-83) | | no (II >= I) |
| daño 1,20 | 61 (51-71) | 18 / 5 (p = 0,011) | **no**: daño de II mayor que el de III (1,1). Descartada |
| daño 1,10 (n=48, semilla 1) | 69 | 2 / 3 | sin efecto medible |
| HP 1,2 / daño 1,1 (igual que III) | 50 (40-60) | 29 / 5 | sí, pero 21 tablas de 96 (base: 3) |
| **HP 1,15 / daño 1,1** (elegida) | **55 (45-65)** | **26 / 7 (p = 0,001)** | sí |

### 9.3 Qué cambia (solo campaña, `src/boss.js`, `S.CAMP.boss`)

| Valor | Antes | Después |
|---|---|---|
| Cenizar, HP x Peligro (`cenizar.pelHp`) | 1 / **1,1** / 1,2 / 1,3 / 1,4 | 1 / **1,15** / 1,2 / 1,3 / 1,4 |
| Cenizar, daño en II (`cenizar.pelOver[2].dmg`) | x1,05 | x1,10 (igual que III) |
| Yarlak, HP en I (`yarlak.pelHp[1]`) | x1,0 | x1,15 |
| Melaria, HP en I (`melaria.pelHp[1]`) | x1,0 | x1,15 |

- No cambia ninguna telegrafía.
- La perilla `?cphp5=` (HP de Cenizar en V) ahora solo actúa en el reto: en campaña manda la tabla de la capa.

### 9.4 Yarlak y Melaria en Peligro I (n=48, por pares con `peligro_campana.csv`)

| Variante | Tundra (Yarlak) | solo antes / solo variante | Panal (Melaria) | solo antes / solo variante |
|---|---|---|---|---|
| base x1,0 | 79 (66-88) | | 77 (63-87) | |
| **x1,15** (elegida) | **65 (50-77)** | 12 / 5 (p = 0,14) | **69 (55-80)** | 7 / 3 (p = 0,34) |
| x1,3 | 50 | 16 / 2 (p = 0,001) | 50 | 15 / 2 (p = 0,002) |

- Con x1,3, I quedaba por debajo de II (62 / 60 %). Por eso elijo x1,15, que es menos que II (x1,25) y mantiene la escalera.
- Juntos (n=96), la bajada es 19 / 8 (p = 0,052): está en el borde. Por separado, ninguno es significativo.
- I queda 5-9 puntos por encima de 60 y muy cerca de II (65 frente a 62; 69 frente a 60).

### 9.5 Verificación con el código nuevo (`lote_l4_verifica.sh`, `l4v_cenizar_s1/_s2.csv`, `l4v_camp.csv`, `l4v_reto.csv`; 376 partidas, 0 errores)

- Cenizar II, n=96: idéntica, partida por partida, a la variante elegida (96 / 96).
- Controles Cenizar I y III (32): idénticos a `l4_cenizar.csv`.
- Tundra y Panal I: idénticos a `l4_Y115.csv` y `l4_M115.csv` (48 + 48).
- Letea I-V (80): idéntica a `l3v_camp.csv`.
- Tundra y Panal II (32): idénticos a `l1v_camp.csv`.
- Reto real, días 20401-20440 sin perillas: los 40 días son idénticos a `kits2/reto_real_r2_k2.csv` (16 Oros).

Escalera de Cenizar después del cambio (bot hábil, %): **I 70, II 55, III 53, IV 33, V 27** (objetivo + margen: 60/50/40/30/20).

**Resultado.**
- **Sube la dificultad** de Cenizar II (-20 puntos) y de Yarlak y Melaria I (-14 y -8).
- II de Cenizar ya es más difícil que I (por pares 25 / 11, p = 0,03).
- II y III quedan casi iguales (55 frente a 53; por pares 14 / 16). Es monótono en valores, pero el escalón II-III no se nota en el bot.

### 9.6 Regla de esquiva (medido, `tests.js boss`)

- Prueba nueva: recorre `G.Boss.ATKS` con salida declarada (`G.Boss.EXIT`) x Peligro I-V x campaña y reto, con `S.teleMs` (exportado para la prueba). Son 450 telegrafías, y todas cumplen la regla.
- `y_cornada` da 891 ms frente a 891,05 por el redondeo de `teleMs`. La prueba tolera 1 ms.
- Los lotes 1-4 no cambian ningún `tele` ni ninguna salida, porque la capa de campaña solo toca HP y daño. El `tele: 1` de los `pelOver` de Karceron, Letea y Cenizar sigue igual.
- **Sin cubrir por la prueba:**
  - 15 ataques sin salida declarada: invocaciones y mecánicas de arena (`llamada`, `k_penitentes`, `l_sumersion`, `l_marea`, `l_planideras`, `y_llamada`, `m_llamada`, `m_panal`, `m_jalea`, `c_llamada`, `c_requiem`, `c_coro`, `c_invierno`, `c_enjambre`, `c_chain`);
  - los avisos propios de Cenizar (`Z.evTele`);
  - los minijefes y las familias de la horda.
  
  Para cubrirlos habría que declararles salida.

### 9.7 Riesgos

- **Las peleas con Cenizar duran mucho más de lo diseñado** (medido en el bot). La victoria típica llega a 15-24 min de combate (mediana; II nuevo: 23 min), frente a 10,5-11,5 min de diseño. Además, entre el 3 y el 21 % de las partidas por celda acaban en tablas. Con el cambio, II pasa de 3 a 14 tablas de 96.
  - No hay enfurecimiento final que cierre la pelea.
  - Puede ser cosa del bot (esquiva mucho y pega poco), pero también puede ser un problema real de ritmo. Bajar el HP acortaría la pelea, pero **bajaría la dificultad**: es decisión del dueño, con playtest.
- El escalón II-III de Cenizar es plano en el bot (55 frente a 53).
- I de Yarlak y Melaria queda muy cerca de II.
- Con n=48, Cenizar IV-V tienen ±13 puntos.

### 9.8 Qué queda sin medir (no empezado)

| Tarea | Qué falta | Por qué importa |
|---|---|---|
| **T-F2-01, banco completo** | `kit_bot.js` en modo campaña con botín real (`L.endRun`), tier +3 y -1, perfil torpe, muerte por fuente, humo en CI. El modo Asalto ya existe (`ASSAULT=1`) | Todo este documento usa un hábil con equipo coherente; falta el jugador medio |
| **Corrosión del Virote (T-F2-04)** | Tiempo de pelea con y sin Virote (`?corr=`) en 3 jefes, por pares | Valor de diseño sin medir (+20/25 %, jefes +10/12 %) |
| **Coste del primer Pastor** | Expediciones y minutos hasta la primera victoria sobre el Pastor desde una cuenta nueva (economía real) | Es la primera barrera del juego; el banco empieza con kits ya hechos |
| **Horas reales (`playMs`)** | `Save.data.stats.playMs` del dueño y del playtest (T-F2-05/06) frente al simulador de 16 h | Las horas estimadas no están contrastadas con un humano |
| Duración del Asalto con humano | Minutos de combate de Cenizar con `?god=0` | El bot da 15-24 min de mediana; el diseño, 10,5-11,5 |

### 9.9 Pruebas

- `tests.js boss`:
  - Cambia la comprobación de Yarlak y Melaria (campaña 1,15 / 1,25 / 1,3 / 1,7 / 1,85).
  - La de Cenizar compara entre modos solo I y III-V.
  - Hay 2 comprobaciones nuevas: Cenizar II (1,15 / 1,1 en campaña y 1,1 / 1,05 en el reto) y la regla de esquiva.
- `seed`, `diff` y `daily`: hashes, ver el informe del lote.

## 10. Lote 5: banco de campaña T-F2-01 (hábil y torpe, muerte por fuente, botín real), Yarlak I y Corrosión

**Objetivos medibles:**
- Banco: dos lotes iguales dan el mismo resultado. El torpe gana menos que el hábil en todas las celdas. Cada partida guarda la fuente de la muerte y el botín de campaña.
- Escalera: el bot hábil, por jefe y Peligro, queda cerca de 50/40/30/20/10 + ~10 (60/50/40/30/20). Se ajusta solo si una celda se desvía más de 15 puntos o si un escalón se invierte por pares. El ajuste va solo en campaña (`S.CAMP`); Letea y el reto no se tocan.
- T-F2-04: con la Corrosión, la pelea no es más de un 15 % más corta que sin ella (cifra del plan, pendiente de confirmar por el dueño).

### 10.1 Herramienta (`kit_bot.js`, `lote_l5.sh`, `l5_tabla.py`, `l5_escalon.py`)

`CAMP=1` es una **expedición de campaña real**:
- Sin reto: rige la capa de campaña (`S.campOn()`) y paga `L.endRun`.
- El kit se instala como cuenta (`G.Kit.begin`) y la cuenta elige bioma y Peligro. La expedición es normal, con horda y jefe.
- Baraja y semilla salen del i-ésimo día con ese bioma: 2 etiquetas del kit, 2 de acompañamiento y las neutrales. Son las mismas que en el reto forzado de los lotes 0-4.

**Una lección del primer intento:** con solo las 2 etiquetas del kit (una sola receta de fusión), Karceron y Letea I caían de ~55-70 % a ~33 % en las primeras 376 partidas. La baraja pesa tanto como cualquier perilla. Esos datos se descartaron.

**Columnas nuevas del CSV** (los CSV viejos siguen con sus 26 columnas):
- `muerte`: fase y fuente del último golpe (`H:` horda, `J:` jefe, `tablas` o `-`).
- `dmgH` / `dmgB`: daño recibido de la horda y del jefe.
- `brasas`, `partes`, `pf`: botín de `L.summary`.

**Perfiles:**
- Hábil: decide la horda cada 5 ticks; esquiva al jefe con 250 ms de reacción y 10 % de errores.
- Torpe: horda cada 19 ticks; 550 ms y 35 % de errores (el mismo de `lote_sesgo.sh`).

**Método:**
- 8 kits x 5 biomas x Peligro I-V x 6 semillas = 48 por celda y perfil. Cenizar con `ASSAULT=1`, igual que en el lote 4 (baraja de 2 etiquetas).
- 2 880 partidas, 0 errores.
- Determinista: el mismo lote repetido da filas idénticas (`tests.js balance`, humo de 2 celdas).
- Cenizar hábil repite el lote 4 en 238 de 240 partidas. Las 2 que cambian ganaban tras más de 32,5 min antes de que existiera el tope y ahora cuentan como tablas: IV pasa de 33 a 31 % y V de 27 a 25 %.

### 10.2 Victoria por jefe y Peligro (IC95 de Wilson; n=48 por celda; Tundra y Panal I-II con n=96)

| jefe | perfil | I | II | III | IV | V |
|---|---|---|---|---|---|---|
| Pastor | hábil | 56 (42-69) | 38 (25-52) | 46 (33-60) | 23 (13-37) | 12 (6-25) |
| | torpe | 27 (17-41) | 10 (5-22) | 8 (3-20) | 0 (0-7) | 0 (0-7) |
| Karceron | hábil | 71 (57-82) | 50 (36-64) | 48 (34-62) | 12 (6-25) | 17 (9-30) |
| | torpe | 19 (10-32) | 15 (7-27) | 10 (5-22) | 2 (0-11) | 2 (0-11) |
| Letea | hábil | 54 (40-67) | 50 (36-64) | 38 (25-52) | 6 (2-17) | 8 (3-20) |
| | torpe | 29 (18-43) | 17 (9-30) | 17 (9-30) | 0 (0-7) | 0 (0-7) |
| Yarlak | hábil | **76 (67-83)** | 55 (45-65) | 52 (38-66) | 25 (15-39) | 15 (7-27) |
| | torpe | 38 (25-52) | 19 (10-32) | 21 (12-34) | 8 (3-20) | 2 (0-11) |
| Melaria | hábil | 65 (55-73) | 55 (45-65) | 52 (38-66) | 33 (22-47) | 27 (17-41) |
| | torpe | 27 (17-41) | 17 (9-30) | 10 (5-22) | 4 (1-14) | 6 (2-17) |
| Cenizar | hábil | 69 (55-80) | 54 (40-67) | 50 (36-64) | 31 (20-45) | 25 (15-39) |
| | torpe | **0 (0-7)** | 2 (0-11) | 2 (0-11) | 0 (0-7) | 0 (0-7) |
| **media de los 6** | hábil | 65 (60-71) | 52 (46-58) | 48 (42-53) | 22 (17-27) | 17 (13-22) |
| | torpe | 23 (19-28) | 13 (10-18) | 11 (8-16) | 2 (1-5) | 2 (1-4) |
| objetivo (+ margen del hábil) | | 50 (60) | 40 (50) | 30 (40) | 20 (30) | 10 (20) |

**Diagnóstico (medido):**
- **La escalera se confirma en campaña real con el bot hábil.** La media de los 6 jefes queda a -8/+8 puntos del objetivo con margen en cada Peligro.
- Por pares, ningún escalón se invierte de forma significativa (`l5_escalon.py`). Las inversiones de la tabla son de 2-8 puntos (Pastor II-III, Karceron IV-V, Letea IV-V) y entran en el ruido, con p >= 0,34.
- **El escalón II-III es plano** en casi todos los jefes: la media pasa de 52 a 48, y por pares ningún jefe da p < 0,15. III queda +8 sobre su objetivo con margen.
- **Fuera de la regla:** solo Yarlak I, +16 con n=96. En el reto forzado del lote 4 daba 65 % (n=48).
- **El torpe gana menos que el hábil en las 30 celdas** (25 de 30 con p < 0,05 por pares).
  - Con el torpe, IV-V quedan en 0-8 % y **Cenizar en 0-2 % en todos los Peligros**: el jefe final es un muro para un jugador torpe.
  - Que el objetivo se refiera al jugador competente (el hábil) es la decisión vigente.

### 10.3 Yarlak I: exploración (Tundra I, campaña, n=96, por pares con la base)

| variante (Peligro I) | victoria % | solo base / solo variante | I frente a II por pares |
|---|---|---|---|
| base: HP x1,15, daño x1,0 | 76 (67-83) | | |
| HP x1,20 | 78 (69-85) | 3 / 5 (p = 0,73) | 23 / 1 |
| HP x1,25 (= II) | 71 (61-79) | 13 / 8 (p = 0,38) | 20 / 5 |
| daño x1,10 (< II, x1,15) | 71 (61-79) | 10 / 5 (p = 0,30) | 20 / 5 |

**No se aplica nada.** Dentro del margen que deja la escalera (I <= II en HP y daño), ninguna palanca baja Yarlak I de forma medible. El salto de I a II viene de los otros campos de Peligro II (telegrafías x0,9, refuerzos), no del HP. La celda queda a +16, en el borde de la regla, y los dos instrumentos no coinciden (65 frente a 76). Ajustarla de verdad exige tocar también II (subir II y III de Yarlak) o un patrón: es una decisión del dueño, después de jugarlo.

### 10.4 Muerte por fuente (último golpe; derrotas del hábil / del torpe)

- **Bosque:** 16 de cada 48 partidas mueren en la horda antes del Pastor, con los dos perfiles. Todas mueren por las esporas del `sower` (80 de 80), y en todos los Peligros, porque la horda no depende del Peligro. El Pastor no puede pasar del 67 % con este bot.
- **Asfódelo:** 35 muertes en la horda con el hábil (25 de ellas por `olvido`). Se llega a Letea en el 85 % de las partidas.
- **Ataques más letales del jefe:**

| jefe | hábil | torpe |
|---|---|---|
| Pastor | `extasis` y `salto` | `salto` (78) |
| Karceron | `brasas` (52) | `martillo` y `grilletes` |
| Letea | `mordisco` (100 de 130) | `mordisco` (128 de 195) |
| Yarlak | `pisoton` (54) | `pisoton` (71) |
| Melaria | `picado` (90 de 129) | `picado` (175 de 209) |
| Cenizar | `acido`, `extasis`, `estocada` y `lava` (repartido) | `extasis` y `zarpazo` |

- Concentración: Melaria `picado` y Letea `mordisco` hacen el 65-85 % de las muertes ante esos jefes. Conviene que game-designer revise si esos dos ataques se leen bien.
- **Daño recibido:** el de la horda pesa en el Bosque (214 de media) y en el Asfódelo (284), y casi nada en Cripta, Tundra y Panal (33-61).
- **Tablas:** solo en Cenizar, 32 de 240 con el hábil y ninguna con el torpe.

### 10.5 Botín de campaña por expedición (media, hábil)

- **Por expedición:**
  - Brasas: 264-270 si gana y 210-245 si pierde.
  - Partes: 142-150 si gana y 116-135 si pierde.
  - PF: 5 si gana.
- **El Asalto** paga 38 Brasas, 25 partes y 2 PF si gana.
- **Cambia muy poco con el Peligro:** perder en I paga casi lo mismo que ganar en V. Es un dato para el simulador de T-F2-05; no lo he tocado.

### 10.6 Corrosión del Virote (T-F2-04; `lote_l5_corr.sh`, `l5_corr_1.csv` / `l5_corr_0.csv`)

**Método:**
- Ningún kit tiene Veneno + Acero, así que se da el Virote Nv2 al empezar (`?actives=virote2`).
- Campaña, Cripta, Tundra y Panal en Peligro III, n=48 por jefe.
- Brazo A con `?corr=1` y brazo B con `?corr=0` (el virote sigue pegando; solo se quita la Corrosión). Comparación por pares.

| | con Corrosión | sin Corrosión | solo con / solo sin | tiempo de pelea (ganadas por ambos; mediana) |
|---|---|---|---|---|
| Cripta | 52 (38-66) | 60 (46-73) | 4 / 8 | 219 frente a 219 s |
| Tundra | 46 (33-60) | 48 (34-62) | 8 / 9 | 251 frente a 251 s |
| Panal | 52 (38-66) | 58 (44-71) | 1 / 4 | 234 frente a 226 s |
| los 3 (n=144) | 50 (42-58) | 56 (47-63) | 13 / 21 (p = 0,23) | razón mediana 1,00 (59 pares) |

**Resultado:**
- La Corrosión no acorta la pelea de forma medible (razón 1,00), así que cumple de sobra el tope del 15 %. No se toca `?corr`.
- Lo que sí indica el dato es que, con este bot, el Virote apenas aporta contra el jefe. Puede ser por el tope del 3 % por uso (`bossCap`) o porque casi no apunta al jefe. Antes de subirlo hay que medirlo con una build humana (pregunta para el playtest).
- La tabla no prueba la interacción con debilidades ni el tope combinado x1,25: falta esa comprobación de T-F2-04.

### 10.7 Verificación y pruebas

- **El juego no cambia en este lote** (`src/` intacto).
- **Reto real:** días 20401-20440 con el `kit_bot.js` nuevo. Los 40 días son idénticos a `kits2/reto_real_r2_k2.csv` (24 columnas comunes, 16 Oros).
- **`tests.js balance`:** humo del banco nuevo (`banco()`), con 3 comprobaciones:
  - 2 celdas x 1 partida, dos veces, dan filas idénticas;
  - el CSV trae las columnas nuevas;
  - la partida paga Brasas y partes y da la muerte con fase y fuente.
- **Hashes:** `seed`, `diff` y `daily` sin cambios, porque el juego no cambia.

### 10.8 Qué queda sin medir (no empezado)

| Tarea | Qué falta |
|---|---|
| T-F2-01, matriz de equipo | Sin armadura / tier +1 / tier +3 por bioma en `CAMP=1`, con `KITARMOR` y `KITPOW`. Aquí solo se midió el equipo coherente |
| T-F2-01, perfil medio | El banco tiene el hábil y el torpe; falta el medio (400 ms, 25 %) para fijar el ancla bot -> humano |
| Cenizar con baraja ancha | El Asalto usa 2 etiquetas (como el lote 4), y la campaña, 4. Medirlo con 4 diría si el 0 % del torpe se debe a la baraja |
| T-F2-04, resto | Interacción con debilidades y tope combinado x1,25; Virote en una build que lo forme jugando |
| Coste del primer Pastor | Expediciones desde una cuenta nueva (sin kit, con compras); hace falta una política de compra en el bot |
| Horas reales (`playMs`) | Partida y playtest del dueño frente al simulador (T-F2-05) |
| Bosque: esporas del `sower` | Un tercio de las expediciones muere antes del Pastor, en todos los Peligros. Hay que confirmar con un humano si es un muro o cosa del bot |
