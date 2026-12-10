# Swarm Hand (antes "Fusión": prototipo v1, balance v2)

**Este es el juego publicado en https://xitakha.github.io/Game/card-swarm/** (el dueño aprobó el prototipo Fusión y sustituyó a la versión anterior). La versión clásica (mano de 5 cartas con combos pasivos, v5.6) se retiró de `main` el 2026-11-13 (decisión del dueño): sigue en el historial de git y en la rama remota `archive/card-swarm-clasico-v5.6`. Diseño de partida: `DESIGN-fusion.md`.
Los `DESIGN-v*.md`, `GDD.md`, `MOVIL.md`, etc. de esta carpeta son heredados del clásico (llevan una nota arriba); donde hablan de combos pasivos no aplican.
Arte y audio de los poderes nuevos: `src/assets_fusion2.js` / `src/sfx_fusion2.js` (8 poderes) y `src/assets_fusion3.js` / `src/sfx_fusion3.js` (fusiones 13-15); contrato en `ASSETS_FUSION.md`.

## Qué es
- **Ataque básico automático** del jugador: 10 de daño cada 500 ms (v1: 650) al enemigo más cercano (alcance 440). **Volley (v2)**: +1 disparo extra (80 % de daño) a otro objetivo, prefiriendo arqueros / brujos, por cada 4 niveles de infusión sumados (cada poder activo cuenta 2 por nivel); tope +3.
- Las **cartas de ataque son INFUSIONES** del básico: cada carta da +20 / +35 / +50 % de daño al básico (Nv 1-3) y el efecto de su etiqueta:
  Fuego quema (Nv3 explota), Hielo ralentiza (Nv3 congela 0,5 s la 1.ª vez), Rayo encadena 1 salto (Nv3: 2), Veneno 1 stack, Sangre 20 % de curar 1 HP (Nv3 sangrado), Acero atraviesa 1 (Nv3: 2) y 10 % de crítico.
  Dos cartas iguales = **REFUERZO** de Nv. Los talentos de las cartas proyectil del árbol (Pavesa, Ráfaga, Perforante, Escarcha densa, Dosis doble, Punta afilada) pasan a sus infusiones.
- **Pool completo (v1)**: las 28 cartas originales (con el desbloqueo de la forja). Las cartas que NO son proyectil (Bola de brasa, Nova, Chispazo, Tormenta, Colmillo, Sangría, Charco, Daga, Hacha, Bobina, Murciélago y las orbitales / auras: Anillo ardiente, Escudo de púas, Ventisca, Nube pútrida) conservan además su **arma original como auxiliar**: dispara cada `1,5x` su cooldown y al `60 %` de daño (`?auxmul=`, `?auxcd=`, `?aux=0` las apaga) y su infusión da solo la mitad de bono (+10 / +17,5 / +25 %). Así hay variedad sin duplicar el daño de las armas del original.
  Pasivas: todas las del original (Lana, Pezuñas, Imán, Alforja, Reloj y las de etiqueta: Manto, Cristal, Cascabel, Bilis, Afilar) se mantienen con su efecto original, que aquí actúa sobre la etiqueta de cada golpe (básico, poderes y armas auxiliares). El Reloj de arena baja el cooldown de poderes un 6 % por nivel (tope global -25 %).
- **Fusión**: dos cartas de ataque de etiquetas distintas con receta crean un **PODER ACTIVO** (máx. **4 slots**) con enfriamiento. Re-fusionar la misma receta = Nv2 (tope). Las **15 recetas** (las 15 parejas de las 6 etiquetas: los 12 combos pasivos del original, 1:1, y 3 nuevas):

| Receta | Poder | Efecto Nv1 | Nv2 | CD |
|---|---|---|---|---|
| Fuego + Hielo | **Vapor** | nube r90, 4 s en el grupo más denso: ciega (enemigos normales; élites y jefes +20 % de daño), ralentiza 30 %, 6 por tick de 250 ms | r110, 5 s, 8/tick | 14 s (12) |
| Fuego + Rayo | **Plasma** | rayo perforante (largo 260, ancho 14) que gira 180 grados/s durante 2,5 s, 10 por tick de 140 ms, máx. 12 objetivos, quema | 3,5 s, ancho 20, 12 | 12 s |
| Veneno + Fuego | **Gas inflamable** | granada que deja nube de gas r80 5 s (+1 veneno / 0,5 s) y detona (45, quema) | r100, 70 + 6 por stack | 13 s |
| Sangre + Acero | **Sed de hierro** | 3 dagas orbitan 6 s (8 por contacto, sangrado), el básico +40 % de cadencia, cada 5 golpes curas 1 HP (máx. 6) | 8 s, máx. 10 HP | 18 s |
| Hielo + Rayo | **Tormenta de escarcha** | zona r110 que te sigue 5 s: ralentiza 40 % y cada 0,5 s cae un rayo (18, x1,5 si ralentizado, aturde 0,5 s; si no hay ralentizados, al azar) | r130, 7 s, 24 | 15 s |
| Veneno + Hielo | **Escarcha tóxica** | 3 esporas heladas explotan (r50, 14, ralentiza 50 %, 2 stacks); el veneno dura +3 s en ralentizados y se propaga a 3 al morir | 5 esporas, 18 | 12 s |
| Sangre + Fuego | **Pacto ardiente** | pagas el 12 % de tu HP (nunca bajas de 20) y estallas en nova r120 (30 + 0,8 x HP pagado, quema, empuje); +25 % de daño 6 s | paga 10 %, nova 45, 8 s | 16 s |
| Acero + Rayo | **Imán** | tira de los enemigos pequeños 1,2 s (r150), destruye flechas 3 s y descarga 3 cadenas de 3 saltos (20); aturde 0,4 s (no jefes) | r190, 5 saltos, tirón 1,8 s | 14 s |
| Fuego + Acero | **Forja** | hacha gigante ida y vuelta (3 s), perfora, 35 por pasada + quema, **ignora el escudo frontal** y rompe placas | 2 hachas, 45 | 11 s |
| Hielo + Acero | **Filo gélido** | abanico de 7 lanzas (cono 120 grados, alcance 220), 16 (x2 contra ralentizados), ralentiza 35 % | 12 lanzas, 20 | 10 s |
| Sangre + Veneno | **Hemotoxina** | marca hasta 6 enemigos 6 s: sangrado + veneno x3; los marcados que mueren curan (máx. 2 HP por uso) y propagan veneno | 9 marcados, máx. 3 HP | 13 s |
| Veneno + Rayo | **Descarga tóxica** | rayo sobre todos los envenenados visibles: consume el veneno (12 + 8 por stack); sin envenenados aplica 1 stack a 5 enemigos | 12 por stack | 12 s |

| Sangre + Hielo | **Cristal de sangre** | escudo propio de 30 PV 6 s (se resta tras la Defensa y el escudo del set; no se acumula con el del set, tope 45); quien te toca sufre slow 30 %; al romperse o caducar: onda r100, 20 + 1,5 x PV absorbidos, slow 50 % 2 s y aturde 0,6 s (no jefes) | 45 PV, 8 s, onda r120, 30 + 1,5 x absorbido | 17 s |
| Sangre + Rayo | **Zancada carmesí** | embestida de 180 px hacia donde te mueves (quieto: al enemigo más cercano; sin enemigos no se lanza), invulnerable 0,25 s, 24 de daño a hasta 10 enemigos + 1 salto de rayo, estela 2,5 s (8 por 400 ms, aturde 0,3 s), cura 1 PV por enemigo (máx. 4); respeta paredes y obstáculos | 240 px, **2 cargas** (la 2.ª en 2,5 s), 30, cura máx. 6 | 15 s |
| Veneno + Acero | **Virote corrosivo** | virote al enemigo de más vida (jefe/élite primero, alcance 440): atraviesa 3 (55, -20 % por cada uno), 2 stacks de veneno que se propaga a 2 vecinos y **Corrosión** (+20 % de daño de TODAS tus fuentes 6 s; jefes/élites +10 %, con la debilidad por etiqueta el total no pasa de x1,25). `?corr=<f>` escala el % | 5 atravesados, 80, 8 s, +25 % (jefes +12 %) | 12 s |
- Etiqueta dinámica: cada impacto del básico y de los poderes usa, de las etiquetas que lo componen, la que mejor multiplica contra ese objetivo (debilidades / resistencias de jefes y materiales). Los poderes no reciben bonos de Nv de carta.
- **Topes por uso**: 400 de daño base por objetivo y uso; contra un jefe, 3 % de su vida máxima por uso (`?bosscap=`; se mide en daño base, antes de `cmul`/`bossmul`/debilidades). Los poderes hacen x3 de daño (`?pmul`) y recargan un 40 % antes (`?pcd`).

## Reglas de fusión
- Al subir de nivel, si una carta ofrecida completa una receta con una carta de tu mano, muestra "FUSIÓN: nombre" y al elegirla sale una **ventana**: `FUSIONAR YA` (dice qué cartas se consumen) / `A LA MANO` / `VOLVER`. Fusionar cuenta como tu elección de nivel.
- Botón `FUSIONAR CARTAS DE LA MANO` (en la oferta) para fusionar dos cartas que ya tienes; no gasta la elección.
- **1.ª fusión ayudada**: solo se consume la carta ofrecida; la carta inicial (ancla 1) se conserva. Desde la 2.ª se consumen las dos. La 1.ª oferta tras el inicio garantiza una carta que forme receta.
- Con 4 poderes, un 5.º pide **confirmar cuál reemplazar** (o cancelar); el reemplazado da +20 Ceniza.
- Los 12 combos pasivos del original están **desactivados** (son las recetas). `C.combos` solo se usa como lista informativa (Base, Archivo, consejos de Lanudo, logros "Alquimista" / "Maestro de mezclas" / "Alquimista completo" = crear 5 / 12 / 15 fusiones distintas).

## Controles
| | Móvil (844x390) | Escritorio |
|---|---|---|
| Poderes 1-4 | 4 botones circulares (radio 38 = unos 55 px) en arco en la esquina inferior derecha, con barrido de enfriamiento, segundos, nombre y estado | `Q` `E` `R` `Espacio` (o `1` `2` `3` `4`), o clic en el botón. (`W` queda para moverse.) |
| Modo AUTO | chip "AUTO" a la izquierda del arco | `F` |
| Moverse | joystick flotante en la mitad izquierda | WASD / flechas |
| Mano de cartas | **abajo a la izquierda** (x 8-393); el NV va a su derecha | igual |

Los botones están en x >= 772 (el joystick solo nace en x < 480); no se solapan con la mano, pausa / silencio (arriba a la izquierda) ni con el HUD (probado con dos dedos: joystick mantenido + los 4 botones, `fusion_tests.js touch` / `ui`). Vertical 390x844: solo el aviso "gira el teléfono" (como el original). Modo AUTO: dispara un poder listo si hay objetivo útil (>= 3 enemigos para nubes / tormenta / gas, >= 4 para Imán, 2 para dagas / esporas / filo / marca, 1 para Plasma / Forja, >= 2 envenenados para Descarga, HP >= 40 % para Pacto; jefe presente baja los umbrales).

## Integración con el sistema heredado (v1)
Vuelve a estar activo: **aldea** (`?direct=1` salta directo a la partida, para pruebas), **Portal** (biomas bosque, cripta, asfódelo, tundra, panal, Cráter; duración; Cacería y Práctica), **6 jefes** (Pastor, Karceron, Letea, Yarlak, Melaria, Cenizar) con sus debilidades, **minijefes**, **árbol de forja** (Grum), Rangos de forja, **Archivo** (colección, 3 loadouts), **platos** de Tía Castaña, **misiones** del Tablón / Ruta y Resonancia, todo con la cuenta propia `swarmhand.fusion.save`.
- **Anclas**: 1 slot (la carta inicial, que se conserva en la 1.ª fusión); el nodo del tronco "Segunda ancla" da el 2.º. Cuenta nueva: Chispa de ancla; cartas desbloqueadas = las iniciales (Chispa, Esquirla, Dardo, Daga, Colmillo, Reloj). Rayo se desbloquea en la forja (para Plasma, Tormenta, Imán, Descarga hace falta).
- Efectos de talentos y Rangos: el Rango de forja (+8 % de daño por rango) multiplica la infusión y el arma auxiliar de esa carta; los talentos de armas auxiliares (Nova doble, Hacha II, etc.) siguen funcionando; los de cartas proyectil se trasladan a la infusión; Resonancia (3-4 cartas de la misma etiqueta) y sus sets siguen activos (compiten con fusionar etiquetas distintas: es decisión del jugador).
- **Textos del árbol (v2)**: los talentos de Chispa / Esquirla / Dardo dicen ahora que actúan sobre la infusión del básico y los 5 sets de Resonancia avisan de que valen para básico, poderes y armas auxiliares y que fusionar gasta cartas. Doble pago revisado: los 12 combos pasivos siguen apagados (`C.active = {}`), Pacto no suma el pasivo del original; la Resonancia (+25 % por etiqueta con 3 cartas) sí multiplica poderes de esa etiqueta, pero fusionar consume cartas y suele romper el set, así que es una decisión y no un doble cobro acumulable (no se ha medido con el bot).
- **Queda abierto**: los efectos de plato / Ruta sobre "combos" no existen en el original; no se ha jugado a mano una campaña completa (aldea -> 6 jefes -> Cráter) con el nuevo sistema, solo humo con bots (ver Balance).

## v8: Carapa, la Armera (MVP del Herrero de armaduras)
Diseño: `DESIGN-v8-herrero.md` (decisiones del dueño: Carapa tras el Pastor, defensa DEF/(DEF+120) con tope global 45 %, `zoneDmg` creciente por bioma, sin PF en los costes, Marlo vestido en fase posterior, Grum casi igual, meta ~16 h). Arte `src/assets_armor.js`, audio `src/sfx_armor.js` (contratos en `ASSETS_API.md`).
- **Qué hay**: NPC Carapa y su taller en la aldea (aparece al volver de vencer al Pastor con una escena de 4 burbujas y el regalo del set Aldeano; las cuentas con el Pastor vencido la ven en la primera apertura tras actualizar), panel del taller (`src/smith.js`: EQUIPO / FABRICAR / SETS / PEDIDOS, comparación de DEF / HP / Aplomo / bonos antes de equipar, auto-equipar, doble toque = equipar, refuerzos +1..+3, Q/E o deslizar para pestañas, 1-4 slots), chip EQUIPO y "DEF X / recomendada Y" en el Portal, loadouts de Ulalume con `armor`, línea de DEF en la pausa y "Daño evitado por armadura" en el botín.
- **Piezas (12)**: 4 slots (Yelmo +HP, Peto resistencia de familia, Grebas Aplomo + ms de invulnerabilidad, Talismán Afinidad = +% de daño de la etiqueta del set) x 3 sets: Aldeano (T0, bono 2 = +4 HP), Esquila de Hierro (T1, Acero, melee; 4 piezas = Lana gruesa, cada 25 s el siguiente golpe -50 %), Carcelero de Brasa (T2, Fuego, explosiones; 4 piezas = Grilletes ardientes, pulso r70 de 20 de daño cada 6 s). Los sets de Letea, Yarlak, Melaria y Cenizar son solo datos nuevos en `src/armor_data.js`.
- **Defensa**: `DEF_total = sum(DEFbase[tier] x peso_slot x (1 + 0,15 x refuerzo))`, `RD = DEF/(DEF+K)` (K 120), `mult = max(0,55, (1-RD)(1-res familia)(1-Bastión)(1-plato))`. Esquila +1 completo = DEF 13,8 = 10,3 %. Mínimo por golpe >= 1. Topes: HP de armadura +25, Aplomo 40 %, +100 ms de invulnerabilidad, +10 % de daño por etiqueta, resistencia de familia (Peto + bono) 15 %.
- **Costes**: sin PF. Brasas + parte principal (x `TREE_PART_MUL` de la etiqueta) + secundaria + trofeo (Yelmo / Peto / Grebas) o las 2 insignias del bioma (Talismán), por tier T0 80 / T1 140 / T2 220 Brasas (Peto-unidad; Yelmo y Grebas x0,7, Talismán x0,6). Refuerzo +1 = 20 % de las Brasas y partes x0,5 y 1 trofeo; +2 = 30 %, x0,6, 1 trofeo, Rango de forja II (nodo R2 de Grum) y haber vencido al jefe en Peligro II; +3 = 40 %, x0,8, 2 trofeos, 1 Esencia, Rango III y Peligro III. Aldeano solo llega a +1.
- **Trofeos e insignias se gastan**: `trophies` / `insignias` son el saldo; `trophiesEver` / `insigniasEver` son el acumulado (Ruta de Grum, logros, Archivo y Lanudo leen de ahí).
- **Grum**: título "Herrero de armas" en su panel, 3 líneas nuevas sobre Carapa y los refuerzos +2/+3 piden Rango II/III. Nada más cambia en su árbol, PF, Ruta ni anclas.
- **Pedidos de Carapa (7) y logros (4)**: pedidos propios en la pestaña PEDIDOS (Tomar medidas, Costura doble, Mosaico, Refuerzo, Sin rasguños, Cazador de insignias, A pelo); logros Armero aficionado, Cuatro latidos, Refuerzo triple y Mapache sin abrigo.
- **Desvíos del diseño (honestos)**: (1) los refuerzos gastan CUALQUIER trofeo del jefe del set (no el de la pieza concreta; la fabricación sí pide el trofeo concreto): recorta el riesgo de RNG sin pity; no hay pity de trofeos; (2) las insignias pasan a ser saldo gastable (`insignias`) con `insigniasEver` acumulado, igual que los trofeos; (3) (resuelto en v8.1: 7 logros y pedidos también en Vesper); (4) (resuelto en v8.1: `zoneDmg` ya está activo en los 6 biomas); (5) Peto / Grebas del set Aldeano (T0) usan 2 % y 3 % (el doc no da T0); (6) (resuelto en v8.1: efecto de bloqueo, botón EQUIPO en la pausa y modo "probar equipo"); (7) el retroceso de la Tundra se escala con el Aplomo después de su propio multiplicador; (8) `BRASAS_MIN` 21 no está validado con bots (el bot no mide economía).
- **Tiempo de juego**: `Save.data.stats.playMs` (ms reales con la página activa; se guarda cada 30 s) para medir las horas de verdad.
- **Guardado v10** (`swarmhand.fusion.save`; copia `swarmhand.fusion.save.v9` al migrar): `armor { owned, equipped, seen, stats, ped }`, `trophiesEver`, `insigniasEver`, `stats.playMs`, `flags.smithMet / smithGift`, `loadouts[i].armor`. Migración sin pérdida: regala el set Aldeano y, por cada jefe ya vencido (Pastor, Karceron), el Peto de su set, y equipa lo mejor.
- **Perillas por URL**: `?arm=0` (sin armadura, sin `zoneDmg` y `BRASAS_MIN` 18: simulación como antes), `?armk=120`, `?armcap=0.45`, `?zdmg=1,1.1,1.18,1.26,1.34,1.44` (valores por bioma; activa todos), `?zdmgall=0` (zoneDmg solo en Bosque y Cripta), `?armset=esquila:1[,carcelero:2]` o `?armtier=1&armref=1` (equipa ese set en memoria, sin tocar el guardado: para bots), `?armcost=1`, `?armhp=1`, `?armdmg=1`, `?smith=1` (Carapa desbloqueada), `?brasasmin=21`, `?give=horn:3,carnero:2` (trofeos e insignias; ids de `G.Boss.TROPHY` / `G.Minis.D`).

### Valores por defecto (v8 MVP)
| Palanca | Valor |
|---|---|
| `K` (defensa) / tope de reducción | 120 / 45 % (mult. mín. 0,55) |
| `zoneDmg` | Bosque x1,00, Cripta x1,10, Asfódelo x1,18, Tundra x1,26, Panal x1,34, Cráter x1,44 (todos activos desde v8.1). `?zdmgall=0` lo deja solo en Bosque y Cripta, `?zdmg=a,b,c,d,e,f` pone valores propios, `?arm=0` lo apaga |
| `BRASAS_MIN` | 21 (antes 18; `?arm=0` o `?brasasmin=18` lo devuelven) |
| DEFbase T0 / T1 / T2 | 2 / 4 / 6 (x peso 0,7 / 1 / 0,7 / 0,6) |
| Refuerzo | +15 % de DEF y de la estadística por nivel |

### Balance v8 medido (bots, `speed=4`, `PAR=4`, n=12 por celda, cuenta vacía con `?armset=` para equipar el set en memoria)
Referencia sin armadura (`?arm=0`, idéntica bit a bit al código anterior): bosque 412 +- 38 s; la misma configuración por defecto (mismo código en la rama antigua) dio 380 +- 55 s: **el ruido entre lotes iguales es de ~+-30 s (ee 11-16)**, así que diferencias menores de ~40 s no son medibles.
| Celda (play_bot, hasta el jefe a 450 s) | Supervivencia | Daño evitado | HP perdidos/min |
|---|---|---|---|
| Bosque `?arm=0` / por defecto (sin armadura, zoneDmg 1,00) | 412 +- 38 / 380 +- 55 s | 0 % | 34 / 30 |
| Bosque Esquila +1 (DEF 13,8) | 412 +- 56 s | 20 % | 38 |
| Bosque Esquila +3 (DEF 17,4) | 436 +- 40 s | 22 % | 44 |
| Cripta `?arm=0` / sin armadura (zoneDmg 1,10) | 450 / 450 (12/12 llegan al jefe) | 0 % | 24 / 23 |
| Cripta Carcelero +1 (DEF 20,7) / +3 (DEF 26,1) | 450 / 450 | 16 % / 20 % | 24 / 24 |
| Cripta Esquila +1 (un tier menos) | 450 | 22 % | 22 |
| Pelea (boss_fight.js, mano p50 y 4 poderes, `hp0=999`) | Peligro I | Peligro III |
|---|---|---|
| Pastor `?arm=0` / Esquila +1 / Esquila +3 | 11/12, minHp 31 / 11/12, minHp 49 / 12/12, minHp 42 | 8/12, minHp 16 / 10/12, minHp 25 / 9/12, minHp 20 |
| Karceron `?arm=0` / sin armadura (x1,10) / Carcelero +1 / +3 | 10/12 / 11/12 / 11/12, minHp 51 / 12/12, minHp 52 | 8/12 / 7/12, minHp 13 / 8/12, minHp 17 / 8/12, minHp 29 (Aldeano solo: 7/12) |
Lectura honesta:
- Lo que SÍ se cumple: el daño evitado por armadura con el set del tier es del 16-22 % del bruto (objetivo 10-25 %); la vida mínima de la pelea sube (Pastor 31 -> 49, Karceron 34 -> 51 en Peligro I); con `?arm=0` la simulación es idéntica a la de antes y la cuenta vacía en el Bosque no cambia (380-412 s, mismo código).
- Lo que NO se puede confirmar con este bot: (1) el ratio de supervivencia >= 1,25 con set del tier +1 frente a sin armadura: en el Bosque la referencia ya llega a ~400 de los 450 s posibles (tope de ratio ~1,14) y en la Cripta los 12 bots llegan siempre al jefe, así que la supervivencia está saturada; (2) la caída de >= 20 puntos de victorias sin armadura del tier: `zoneDmg` x1,10 en la Cripta no mueve el win-rate (Karceron 10-11/12 en Peligro I; 8/12 -> 7/12 en Peligro III, dentro del ruido de +-3 victorias con n=12); (3) el tope de +20 puntos con +3: nunca se pasa del 100 % porque la línea base ya es 83-92 % en Peligro I; en Peligro III +1 y +3 quedan en 8-10/12 frente a 8/12. El daño medio por minuto del bot (HP perdidos) tiene demasiada dispersión para ver un +10 % de `zoneDmg` (23 frente a 24 por min).
- Por tanto los valores por defecto son los del diseño (sin retocar) y el equilibrio fino del reto (¿es `zoneDmg` 1,10 suficiente?) queda para una sesión humana en móvil; las perillas `?zdmg=`, `?armk=`, `?armcap=`, `?armdmg=` y `?armcost=` permiten ajustarlo sin recompilar. Con el bot no se midió Cripta con el set de un tier más ni Cenizar.

## v8.1: sets de Letea, Yarlak, Melaria y Cenizar, minijefes y rescate de recortes
- **4 sets nuevos (datos en `src/armor_data.js`, lógica genérica en `armor.js`)**: Escama del Olvido (T3, Veneno, vs proyectiles; B4 Piel de pantano), Pelaje Glacial (T4, Hielo, melee; B4 Corazón de hoguera), Jalea Real (T5, Sangre, élites/jefes; B4 Reina de la colmena) y Brasa Primera (T6, Rayo, élites/jefes; B4 Última brasa). 4 slots x 4 sets = 16 piezas con los trofeos del doc (Letea: Perla / Colmillo ácido / Ojo tormentoso; Yarlak: Colmillo / Placa / Corazón; Melaria: Jalea / Ala / Aguijón; Cenizar: 2 de sus 6 trofeos por pieza, y el Rescoldo pide 1 insignia de cada bioma y 2 Esencias). Costes del Peto-unidad T3 22 / T4 30 / T5 40 / T6 52 partes y 320 / 440 / 600 / 800 Brasas (x `TREE_PART_MUL`), Esencia de T4 en adelante; refuerzos como en el MVP (+2 y +3 con Rango II / III y Peligro II / III del jefe del set).
- **Bonos de 4 piezas implementados**: Piel de pantano (charcos y Lirio a la mitad; 1 baja con Veneno cada 20 s cura 2 HP), Corazón de hoguera (retroceso -50 % en la Tundra y 1 HP/s junto a una hoguera), Reina de la colmena (curas de nivel +5 puntos y escudo de 6 HP cada 20 bajas), Última brasa (golpe mortal -> 1 HP y 1,5 s invulnerable; comparte la "vida extra" con el Corazón de brasa). Bonos de 2: Frío -15 % (Pelaje), miel -25 % (Jalea), +4 % de daño de la etiqueta y resistencia de familia.
- **5 talismanes de minijefe** (set `mini`, sin bono de set, DEF x0,4, 2 Insignias del bioma + 1 Esencia): Colmillo de arrastre (imán +10 %), Llave maestra (+1 HP por corazón), Perla del río (+10 % de XP de gemas en el Asfódelo), Brasa de bolsillo (Frío -10 %) y Gota de ámbar (miel -15 %). Los valores escalan con el refuerzo.
- **zoneDmg activo en los 6 biomas** por defecto (1,00 / 1,10 / 1,18 / 1,26 / 1,34 / 1,44), con `?zdmgall=0` y `?zdmg=` como perillas.
- **Guardado v11** (copia `.v10`): sin campos nuevos; regala el Peto de Escama / Pelaje / Jalea / Brasa por cada jefe ya vencido y equipa el de mayor tier. Cadena v9 -> v10 -> v11 sin pérdida.
- **Recortes rescatados**: 7 logros de armadura (Armero aficionado, Cuatro latidos, Mosaico, Refuerzo triple, Sello de Peligro V, Mapache sin abrigo, Colgante completo); botón EQUIPO en la pausa (panel de Carapa en solo lectura); modo **probar equipo** (pestaña SETS: PROBAR +0..+3 viste un set sin fabricarlo ni gastar; vale para el panel y la Práctica y se retira solo en una salida normal); los 7 pedidos de Carapa salen también en el Tablón de Vesper como encargos de condición (`quests.js`, `kind: 'armped'`): se cobran una sola vez, en cualquiera de los dos sitios; destello de bloqueo (`Assets.fxArmorBlock`) cuando la armadura reduce >= 20 % del golpe; Marlo vestido con casco y peto en la aldea (`Assets.drawMarloArmor`). Arte `src/assets_armor2.js`, audio `src/sfx_armor2.js`.
- **Panel**: listas con scroll (flechas y arrastre vertical) porque el slot Talismán ya tiene 12 piezas; la pestaña SETS lleva los 8 grupos con sus bonos 2 / 4.
- **Pruebas**: `tests.js armor2` (44 comprobaciones: migración v10 -> v11, costes y estadísticas de los sets nuevos, zoneDmg y perillas, los 4 bonos de 4 piezas, bloqueo, scroll, probar equipo, pausa en solo lectura, pedidos sin duplicar, 7 logros, arte). `all` incluye `armor` y `armor2`. Regresión: con Math.random sembrado y reloj sintético, 12 puntos de control idénticos bit a bit entre el commit anterior (207bd24) y la versión actual con `?arm=0` en Bosque, Asfódelo, Tundra y Panal (y con los valores por defecto en una cuenta vacía en el Bosque).
- **Desvíos honestos de v8.1**: (1) el balance no se ha vuelto a medir con bots (se deja para el final): `zoneDmg` 1,18-1,44 en Asfódelo, Tundra, Panal y Cráter es el valor del diseño, sin calibrar, y los sets T3-T6 no se probaron contra jefes; (2) "cada oleada" de Piel de pantano pasa a "cada 20 s"; (3) Perla del río vale para todas las gemas de XP en el Asfódelo (no solo enemigos del Pantano); (4) Marlo vestido solo se ve en la aldea; (5) el equipo de prueba se activa en el panel y se aplica en la Práctica (no hay botón dentro de la Práctica); (6) "Sin rasguños" y "Cazador de insignias" se evalúan al terminar la expedición.

### Pruebas v8
`node tools/card-swarm-bot/tests.js armor` (guardado v10 y migración, panel con toques en 844x390, fabricar / equipar / reforzar, trofeos gastables con `*Ever`, fórmula de defensa y tope, `?arm=0`, `zoneDmg`, `playMs`, escena de Carapa). `all` = 218 comprobaciones, 0 errores de consola. Regresión: con Math.random sembrado y reloj sintético, 12 puntos de control de una partida (jugador quieto, recibiendo daño) son idénticos bit a bit entre el commit anterior (207bd24) y esta versión con `?arm=0`, y también con los valores por defecto en una cuenta vacía.

## Cómo probarlo
```
python3 tools/serve.py card-swarm 8811      # desde la raíz del repo -> http://localhost:8811/index.html
```
**Parámetros de depuración cerrados (T-F0-03):** los parámetros de URL que dan recursos, desbloquean contenido, borran el guardado o cambian la dificultad (`give`, `pf`, `len`, `all`, `reset`, `cmul`, `hand`, `peligro`, `speed`, `smith`, `armset`, las perillas de balance de abajo, etc.; lista completa en `src/dev.js`) solo valen con `?dev=1` (p. ej. `index.html?dev=1&give=all:30`). Sin él se ignoran. `?god` (inmortalidad por defecto hasta T-FIN-01), `?seed`, `?boss`, `?hunt`, `?nointro`, `?direct` y `?cine` siguen abiertos. Las herramientas de `tools/` ya añaden `dev=1`.

Parámetros de balance v2 (todos sin recompilar, valores por defecto entre paréntesis): `?cmul=` (3,5 daño global) `?bossmul=` (0,2 daño a jefes, encima de cmul) `?bosscap=` (0,03 tope de vida del jefe por uso de poder, en daño base) `?pmul=` (3 daño de poderes) `?pcd=` (0,6 factor de cooldown de poderes) `?pinf=` (0,25 bono del básico por nivel de poder activo) `?infmul=` (0,7 bono de las infusiones) `?bcd=` (500 ms cadencia del básico) `?bdmg=` (10) `?vstep=` (4 niveles por disparo extra; 0 = sin volley) `?vmax=` (3) `?vdmg=` (0,8) `?vpow=` (2) `?lvheal=` (0,20 cura de vida máx. al subir de nivel) `?fuseheal=` (25 PV al fusionar) `?xpfirst=` (6) `?xpmul=` (1) `?auxmul=` (0,4 daño de armas auxiliares) `?auxcd=` (1,5). Otros: `?direct=1` (sin aldea), `?all=1` (todas las cartas desbloqueadas), `?actives=vapor,plasma,forja2,hemo` (poderes de inicio; sufijo 2 = Nv2; ids: vapor plasma gas sed tormenta escarcha pacto iman forja filo hemo descarga), `?hand=spark:1,shard:1`, `?boss=pastor&nointro=1&prep=0`, `?assault=1` (Cenizar), `?god=1`, `?speed=4`, `?cmul=` (daño global), `?aux=0&auxmul=&auxcd=`, `?fuseAsh=`, `?bosscap=`, `?nosw=1`, `?reset=1`.

Pruebas y bots (Chromium de `/opt/pw-browsers`, 844x390 táctil, `tools/card-swarm-bot/`):
- `node tools/card-swarm-bot/tests.js [all|seed|cards|iso|flow|powers|ui|village|touch|boss|balance|armor]` (0 errores de consola en cada una; `iso` ahora comprueba PWA: manifest, caché `fusionhand-*`, precache completo, guardado `swarmhand.fusion.*`).
- `play_bot.js <n> <cmul> [sinPoderes] [base] [speed] [all] [extra]` partidas completas con 4 poderes en AUTO; `baseline_bot.js <n>` (OBSOLETO: comparaba con el clásico, que ya no está en `main`; para usarlo hay que recuperar el clásico de la rama de archivo); `boss_bot.js <n> [jefes] [sinPoderes]` pelea por jefe con 4 poderes fijados por URL.

### Calidad: semilla, invariante de la mano y rendimiento
- **`?seed=<n>`** (RNG sembrable). `G.rng()` es la fuente de azar de la SIMULACION (ofertas de cartas, hordas y spawns, botin/drops, azar de combate, fusiones, jugador, jefes y enemigos; `G.rnd(a,b)` la usa). Sin `?seed` `G.rng === Math.random` (mismo comportamiento que antes; el test `seed` lo comprueba). Con semilla es mulberry32: misma semilla + mismas entradas = misma partida. Particulas/fx/sfx/ending siguen con `Math.random` (`G.rndFx` para el azar cosmetico), asi que no consumen la secuencia. `G.rngSeed(n)` resiembra (sin argumento vuelve a Math.random) y `G.step()` avanza un tick fijo (con `?speed=0` el bucle no corre solo): asi el test `seed` corre dos partidas headless con la misma semilla y compara un hash del estado tras 4000 ticks. Limites: con entrada humana o bots en tiempo real (rAF) la partida sigue sin ser reproducible; los bots aceptan `SEED=<n>` (partida i usa n+i) para reducir la varianza, no para repetir exacto. Lo que no esta sembrado: cosas de reloj de pared (`Date.now`: Tablon diario, animaciones).

**Perfil de dificultad por calidad (T-F0-05 parte 2).** La calidad gráfica ya no lleva reglas (`enemyMul` y `projCap` salieron de `src/mobile.js`; el tope de proyectiles es una regla común, `G.B.projCap` = 400 enemigos y 600 del jugador). Las reglas viven en la tabla única `G.B.diff` (`src/main.js`) y se aplican con el perfil `G.D`, que se **fija al empezar la expedición** (`G.startGame`) a partir de la calidad vigente: si la calidad automática baja a mitad de partida cambian solo los gráficos, y la siguiente expedición ya usa el perfil nuevo. `G.D.id` ('alta' | 'media' | 'baja') queda en el resumen (`G.Loot.summary.diff`) y entra en el hash de la prueba de semilla.

| Calidad | `n` enemigos (presupuesto por pulso y tope) | `h` vida | `d` daño | `s` velocidad | `x` recompensa por baja |
|---|---|---|---|---|---|
| ALTA | 1,00 | 1,000 | 1,00 | 1,00 | 1,00 |
| MEDIA | 0,90 | 1,083 | 1,05 | 1,03 | 1,08 |
| BAJA | 0,75 | 1,250 | 1,10 | 1,08 | 1,22 |

Valores de partida, **sin calibrar** (el diseñador de balance los ajusta): `d` de BAJA es una interpolación entre 1,08 y 1,15; `h` y `s` son supuestos. ALTA es exactamente la simulación de antes (mismo hash con semilla). Alcance: solo enemigos normales del director. Quedan fuera jefes, minijefes y su escolta, invocados y la cacería / práctica / Asalto. La velocidad escala solo el desplazamiento (como `speedMul`), no las telegrafías ni las cargas. La recompensa `x` multiplica XP por gema, Ceniza (con el resto fraccionario acumulado en `G.D.ashAcc`), corazón, botín por baja, Colmillo, Pacto ardiente, Sangre envenenada, el escudo del set Reina y el progreso de encargos (`G.D.questAcc`); `G.kills` y el resumen cuentan bajas reales.

Perillas (solo con `?dev=1`, en `src/dev.js`): `?dq=alta|media|baja` fuerza el perfil sin cambiar los gráficos (mide BAJA en un PC con gráficos ALTA) y `?dn= ?dh= ?dd= ?ds= ?dx=` pisan un valor suelto sobre el perfil elegido (p. ej. `?dev=1&dq=baja&dd=1.15`). Medición: `node tools/card-swarm-bot/diff_bot.js [n] [normal|sat|both] [bioma] [alta,media,baja]` (bot de guion por pasos, semillas 1..n, hasta el jefe; la tabla de la primera medición está en `studio/docs/SPEC-T-F0-05.md`, sección 12). Pruebas: `node tools/card-swarm-bot/tests.js diff`.
- **Invariante de la mano**: `node tools/card-swarm-bot/tests.js cards` (incluido en `all`; `SEED=<n> ACTIONS=<n>`, por defecto 12 000 acciones). `cards_bot_page.js` lleva un modelo independiente (cartas, niveles, carta inicial/ancla, poderes, Ceniza, `Fusion.fused`) y lo compara con el juego tras CADA accion aleatoria (elegir, reforzar, mano llena -> reemplazar o descartar, omitir, reroll, FUSIONAR YA y fusion desde la mano con ancla/1.ª fusion asistida, 5.º poder con reemplazo o cancelar, nueva expedicion con ancla). Comprueba un solo hogar por carta/poder, sin duplicados ni perdidas y conteo conservado.
- **`?perf=1`**: overlay (arriba-centro) con fps y avg/p95/max del intervalo de frame y del tiempo de CPU del frame (ultimos ~5 s; tocarlo copia el resumen). `window.__perf.summary()` / `.export()` / `.reset()` devuelven el registro (global y por minuto). Sin `?perf=1` `src/perf.js` sale en la primera linea: sin hooks ni DOM ni coste.
- **`node tools/card-swarm-bot/perf_bot.js [segundos] [base]`**: escenario fijo de peor caso (Crater, 4 poderes en AUTO, enjambre denso, semilla) y REPORTE de p95 (no falla por umbral). Env `SEED SWARM PERF=0|1 RUNS PINF QUALITY EXTRA`. En headless (GPU por software) los ms no son los de un movil: sirve para comparar versiones. Plan de prueba termica en movil real: ver `MOVIL.md` seccion 7.

## Balance
Ver "Balance medido" al final (números reales, ruido y límites del bot).

### F2 lote 1 (studio/docs/BALANCE-F2.md, sección 6): capa de campaña de Peligro
Solo en campaña (`G.Boss.CAMP`, `S.campOn()`; el reto diario conserva la tabla anterior; `?dev=1&baltab=camp|reto` la fuerza):
| Valor | Antes | Después | Bot hábil (n=48 por celda), antes -> después |
|---|---|---|---|
| Peligro II común `hp` / `dmg` | 1,15 / 1,10 | 1,25 / 1,15 | Bosque II 42 -> 29 %, Panal II 67 -> 60 %, Tundra II 48 -> 62 % (ruido, p = 0,14) |
| Karceron `pelHp` I-V | 1 / 1,08 / 1,18 / 1,5 / 1,75 | 1,75 / 1,95 / 2,0 / 1,5 / 1,75 | I 96 -> 67 %, II 94 -> 54 %, III 92 -> 50 %, IV-V sin cambio (40 y 21 %) |
Media de los 5 biomas, I/II/III: 69/61/48 -> 63/52/40 % (objetivo del dueño 50/40/30; el bot hábil sobreestima).

### F2 lote 2 (studio/docs/BALANCE-F2.md, sección 7): Letea II en campaña
| Valor | Antes | Después | Bot hábil (n=96), antes -> después |
|---|---|---|---|
| Letea, daño en Peligro II (`G.Boss.CAMP.boss.letea.pelOver[2].dmg`) | x1,05 | x1,10 | II 51 -> 41 % (I 55 % y III 40 % sin cambio); I frente a II por pares 16 / 2 (p = 0,001), antes 12 / 8 |
Perilla nueva de exploración: `?dev=1&campx=<jefe>.hp<N>:<v>,<jefe>.<campo><N>:<v>` (pisa la capa de campaña de un jefe).

### F2 lote 3 (studio/docs/BALANCE-F2.md, sección 8): Peligro IV-V en campaña
| Valor (`G.Boss.CAMP.boss.<jefe>.pelHp`, IV / V) | Antes | Después | Bot hábil (n=48), IV y V, antes -> después |
|---|---|---|---|
| Karceron | 1,5 / 1,75 (menos que III, 2,0) | 2,0 / 2,2 | 40 -> 19 %, 21 -> 15 % |
| Yarlak | 1,5 / 1,75 | 1,7 / 1,85 | 40 -> 25 %, 23 -> 17 % |
| Melaria | 1,5 / 1,75 | 1,7 / 1,85 | 40 -> 27 %, 27 -> 17 % |
Media de los 5 biomas: IV 28 -> 19 %, V 17 -> 12 % (objetivo 20 / 10). Letea, Pastor y Cenizar sin cambios; reto diario sin cambios.

### F2 lote 4 (studio/docs/BALANCE-F2.md, sección 9): Cenizar II y Peligro I de Yarlak y Melaria, en campaña
| Valor (`G.Boss.CAMP.boss.<jefe>`) | Antes | Después | Bot hábil, antes -> después |
|---|---|---|---|
| Cenizar, HP en II (`pelHp[2]`) y daño en II (`pelOver[2].dmg`) | x1,1 y x1,05 (tabla propia; II >= I) | x1,15 y x1,10 | II 75 -> 55 % (n=96); I 70, III 53, IV 33, V 27 sin cambio |
| Yarlak, HP en I (`pelHp[1]`) | x1,0 | x1,15 | I 79 -> 65 % (n=48) |
| Melaria, HP en I (`pelHp[1]`) | x1,0 | x1,15 | I 77 -> 69 % (n=48) |
Bot: `kit_bot.js ASSAULT=1` (Asalto al Cráter con kits T6 +3; más de 32,5 min de combate cuenta como derrota). `?cphp5=` ya solo actúa en el reto. Prueba nueva: regla de esquiva en todos los ataques con salida declarada (`tests.js boss`). Letea y reto diario sin cambios.

### F2 lote 5 (studio/docs/BALANCE-F2.md, sección 10): banco de campaña T-F2-01, sin cambios de valores
Bot: `kit_bot.js CAMP=1` juega una expedición de campaña real (capa de campaña, botín de `L.endRun`). El CSV gana las columnas `muerte`, `dmgH`, `dmgB`, `brasas`, `partes` y `pf`. Perfiles hábil y torpe en `lote_l5.sh`. Media del hábil en I-V: 65/52/48/22/17 % (objetivo con margen: 60/50/40/30/20). Yarlak I queda a 76 %, pero ninguna palanca dentro de la escalera lo baja. Corrosión del Virote: no acorta la pelea (`?corr` sin cambios). Humo del banco en `tests.js balance`.

## Guardado y PWA (herencia del clásico, ya retirado de `main`)
- **Guardado a prueba de pérdidas (T-F1-11, sigue en v12):** el texto lleva una suma `"_sum"`; cada escritura copia antes la versión anterior a `.reciente` (y por fecha a `.dia` / `.semana`) y comprueba leyendo; con la cuota llena libera lo prescindible y reintenta, y si no puede sigue en memoria y avisa. Al arrancar, un principal ausente, truncado o alterado se recupera de la copia válida más nueva (o de la segunda copia en IndexedDB) con aviso al jugador; un guardado de una versión futura no se pisa. Ajustes > Copias lista y restaura copias; la importación rechaza `__proto__`, textos enormes, valores fuera de rango y versiones futuras, y neutraliza `<` `>`. Recordatorio de exportar cada 10 expediciones (en iPhone sin instalar, aviso propio). **Otro dominio** (portal, itch, TWA): cada origen tiene su almacenamiento, así que el guardado no viaja solo: Exportar en el origen viejo e Importar en el nuevo. Pruebas: `tests.js save2`.
- Guardado en `localStorage` `swarmhand.fusion.save`. El guardado clásico `swarmhand.save` (y sus copias `.v2`-`.v8`) NO se lee, migra ni borra: queda intacto por si se reabre el clásico.
- `sw.js`: caché `fusionhand-<hash>` (NO empieza por `swarmhand-`: el `activate` del clásico borraba las `swarmhand-*` del origen). `manifest.webmanifest`: `id`/`start_url`/`scope` `./` (mismo `id` que el clásico: quien lo tenía instalado recibe el juego nuevo como actualización de la misma app, con sus datos nuevos en blanco).
- `tools/card-swarm-pwa/stamp.py` (único; el precache sale de `index.html`). `.github/workflows/pages.yml` despliega solo `games/card-swarm` en `/card-swarm/`; `/card-swarm-fusion/` es solo una redirección (`tools/site/card-swarm-fusion-redirect.html` + `card-swarm-fusion-sw.js`, que desregistra el SW del prototipo).

## Cambios sobre el código copiado (marcados con `FUSION`)
Nuevos: `src/fusion.js`, `src/assets_fusion.js`, `src/assets_fusion2.js`, `src/sfx_fusion.js`, `src/sfx_fusion2.js`. Editados: `cards.js` (anclas, pool por desbloqueo, ofertas con receta, ventana de fusión, botón, chips de poderes, mano a la izquierda), `weapons.js` (las cartas proyectil ya no disparan; exporta orbitales / auras / FIRE para las auxiliares), `combat.js` (buff de Pacto, marca de Hemotoxina, plaga de Escarcha tóxica), `enemies.js` (`blindT`), `hud.js`, `base.js`, `main.js`, `tree.js` (anclas 1/2), `save.js`, `panels.js` / `quests.js` (textos), `pwa.js`, `sw.js`, `index.html`, `manifest.webmanifest`.

## Balance v2 (medido, bot de esquiva con recogida de gemas)
Herramientas: `play_bot.js <n> <cmul> [sinPoderes] [base] [speed] [all] [extra]` (variable `PAR=4` = 4 partidas en paralelo; **no lanzar dos lotes a la vez: la carga de CPU falsea los resultados**), `baseline_bot.js` (original, puerto 8812), `boss_fight.js` (copia adaptada del `fight.js` del original, con `dodge_fusion.js`; el original no se toca), `speed=4`, n=12-16 por celda. Cambio de método: el bot ahora recoge gemas cuando no hay peligro (como un jugador); esto no altera al original (382 +- 60, 374 +- 45, 409 +- 45 en tres lotes).

| Configuración (bosque, cuenta vacía, hasta el jefe a 450 s) | v1 (antes) | v2 (ahora) |
|---|---|---|
| Original `card-swarm` (referencia) | 374-409 s (n=12) | igual |
| Fusión con 4 poderes en AUTO | 255 +- 59 s (n=16, con gemas); 240 +- 15 sin gemas | **396 +- 55 s (n=12)**, 0 muertes <150 s (v1: 2/16) |
| Fusión SIN fusionar (infusiones + auxiliares) | 241 +- 86 (v1 sin gemas) | 423 +- 41 s (n=12) |
| 1.ª fusión | 48 s (el bot no recogía gemas) | 18 s |
| Pastor, mano normal (p50), 4 poderes | 1/4 (n pequeño) | **8/12 (67 %)** |
| Pastor, misma mano, SIN poderes | 0/3 | **1/12** |
| Pastor original (boss-bot, misma mano) | 6/8 (75 %) | igual |

Victorias del boss-bot con la mano p50 (n=8; original / Fusión v2): Pastor 6/8 / 5/8 (62 %, n=8) y 8/12; Karceron 4/8 / 7/8; Letea 4/8 / 6/8; Yarlak 6/8 / 5/8; Melaria 5/8 / 8/8; Cenizar 0/8 / 0/8. Karceron, Melaria y Letea quedan algo más fáciles que el original; sin ajuste por jefe (`bossmul` es global).

Qué se cambió y por qué (cada paso medido con el bot):
- **Causa del hueco**: el original se cura 130-300 PV por partida con los combos pasivos Pacto / Sangre envenenada, que en la Fusión pasaron a poderes activos. Ahora hay cura por nivel (20 % de vida máx.) y 25 PV por fusión (`lvheal`, `fuseheal`).
- Básico más rápido (650 -> 500 ms) y volley; recoger gemas movió la 1.ª fusión a ~18 s (garantizada en la 1.ª oferta). Con x1,0 de `xpfirst` no cambia nada: la XP la limita recoger gemas.
- Poderes: x3 daño, cooldown x0,6, y cada poder activo sube el básico un 25 % por nivel y cuenta para el volley (compensa las cartas que se consumen al fusionar). Infusiones x0,7 y auxiliares x0,4 para que no fusionar no sea superior.
- Jefes: el x3,5 global dejaba al Pastor en 28 s (original: ~120 s); `bossmul` 0,2 lo lleva a ~95 s y 62-67 % de victoria.
- Sin cambio: `cmul` 3,5, `bosscap` 3 % (no se probó 1,5 %).

Lectura honesta / desvíos:
- **En el bosque, el bot con poderes (396 +- 55) NO sobrevive más que sin ellos (423 +- 41)**: la diferencia no es medible (y es negativa). Contra jefes sí: Pastor 8/12 con poderes frente a 1/12 sin ellos. El bot solo usa el AUTO del juego (no dispara "en el momento útil"); no se ha afinado el AUTO.
- Supervivencia de la Fusión (396) dentro de ~5 % del original (~380). Ningún bot gana el bosque completo (0/12); antes de `bossmul` el bot sin poderes ganaba 5-8/12, lo que indicaba demasiado daño contra el jefe.
- Cada fusión tiene papel (control: Vapor, Tormenta, Imán, Tóxica; área: Gas, Plasma, Filo, Descarga; jefe: Forja, Plasma, Pacto; cura: Sed, Hemo, Pacto/nivel), pero no se midió cada poder aislado.
- Pruebas: `fusion_tests.js all` (incl. `balance`) 0 errores de consola; algunos tests se hicieron robustos (`bcd=60000&aux=0` para que el básico no mate a los blancos). Sin medición en móvil real ni campaña completa.

## Balance medido (v1, histórico)
Herramienta: el MISMO bot de esquiva (solo se mueve, elige cartas, AUTO para los poderes) sobre el original (`baseline_bot.js`, puerto 8812) y sobre la copia (`play_bot.js`), `speed=4`, cuenta vacía salvo indicación, 844x390. Es un bot burdo: **no llega a ganar ninguna partida ni en el original (0/8)**, así que la meta del diseño (victoria del bot 40-60 %, activos = +25 puntos) **no se puede medir con él**; se compara el tiempo de supervivencia (muerte, en s de partida; el jefe aparece a los 450 s). Media +- desviación típica (n); el error típico de la media es sd/raíz(n), es decir 12-30 s.

| Configuración | Supervivencia | Victorias |
|---|---|---|
| **Original** `card-swarm` | **377 +- 51 s** (n=8; rango 312-450; un bot llegó al jefe con el 71 % de su vida) | 0/8 |
| Fusión v1, `cmul` 3,5 (por defecto), con 4 poderes | 264 +- 34 s (n=8) | 0/8 |
| Fusión, `cmul` 5 | 251 +- 72 s (n=8) | 0/8 |
| Fusión, `cmul` 8 | 206 +- 75 s (n=6) | 0/6 |
| Fusión, `cmul` 2 | 195 +- 33 s (n=6) | 0/6 |
| Fusión, `cmul` 3,5, SIN poderes (solo infusiones + auxiliares) | 241 +- 86 s (n=8) | 0/8 |
| Fusión, `cmul` 3,5, todas las cartas desbloqueadas (`all=1`) | 250 +- 48 s (n=6) | 0/6 |

Lectura honesta:
- **El multiplicador x3,5 se mantiene**: entre 3,5 y 8 la supervivencia del bot no mejora (251 / 206: ruido, no tendencia); con x2 sí empeora (195). La supervivencia del bot la limita el cerco de enemigos, no el DPS. Con las armas auxiliares el daño total ya es mayor que en v0 (v0 no las tenía).
- La Fusión es **más difícil que el original para este bot**: ~30 % menos de supervivencia (264 frente a 377 s; diferencia de ~110 s, unos 5 errores típicos, no es ruido). Hay muertes muy tempranas (98-151 s) con cualquier configuración: el arranque con un solo ataque básico sobre el enemigo más cercano es débil hasta la 1.ª fusión (~45-55 s). Es un reto, pero no está calibrado a "igual que el original": hace falta un jugador humano o el bot de balance completo (`tools/card-swarm-balance-bot`, **no adaptado**) para afinar.
- **Los poderes aportan poco para este bot**: 264 +- 34 s con poderes frente a 241 +- 86 s sin ellos (no distinguible con n=8). Contra jefes (boss_bot, mano y 4 poderes fijados por URL, jefe a los 450 s; n=3 salvo Pastor con poderes n=4):

| Jefe | Con 4 poderes: victorias / vida del jefe al morir | Sin poderes |
|---|---|---|
| Pastor | 1/4 (muertes con el jefe al 67, 14, 30 %) | 0/3 (55, 75, 49 %) |
| Karceron | 0/2 (70, 73 %) | 0/3 (85, 74, 76 %) |
| Letea | 0/2 (81, 86 %) | sin medir |
| Yarlak | 0/2 (64, 74 %) | 0/3 (75, 81, 71 %) |
| Melaria | 0/2 (57, 70 %) | 0/3 (70, 47, 75 %) |
| Cenizar | 0/2 (95, 86 %) | sin medir |

  Los poderes quitan de media ~10 puntos de vida del jefe, con mucha dispersión; el Pastor (Forja + Plasma + Pacto, debilidades de Fuego y Acero) es el único derrotado. No se ha medido el boss-bot original (`tools/card-swarm-boss-bot`) para comparar jefe a jefe.
- Topes por uso (400 por objetivo, 3 % de la vida del jefe) sin cambios: con el tope al 3 %, un poder da como máximo ~730 de daño por uso a un jefe de ~24.000 PV; no se han probado 1,5 %.
- Rendimiento: humo en Chromium de escritorio con horda de 100 enemigos, 4 poderes en AUTO y mano completa: ~58 fps, frame máximo 41 ms, 0 errores. Sin medición en móvil real.


## Cinemáticas v9 - fase 1 (motor, título e intro)
- Al abrir el juego (URL limpia, navegador no automatizado) sale el título "TOCA PARA JUGAR" (desbloquea el audio), luego la intro de ~27 s si no está vista (la 1.ª vez no se puede saltar; sí en repeticiones) y la aldea.
- `?cine=0` lo apaga todo; `?cine=1` fuerza título + intro (también con ?direct=, ?boss=...: la partida empieza tras la intro). `?direct=`, `?boss=`, `?hunt=`, `?assault=`, `?practice=` y los bots (navigator.webdriver) no ven el título.
- AJUSTES > CINEMÁTICAS: "Reducir destellos" y "Ver la intro" (repetición saltable, no escribe en el guardado).
- Motor `G.Cine` (`src/cine.js`): pistas, cámara, capas con paralaje, texto máquina de escribir, letterbox, pausa en segundo plano; solo dibuja y suena (sin `G.rng`, sin tocar la simulación). Guardado v12 (`cine{}` y `settings.cine`), con copia `swarmhand.fusion.save.v11`.
- Pruebas: `node tools/card-swarm-bot/tests.js cine` (incluye hash de simulación idéntico con y sin cine).

## Cinemáticas v9 - fase 2 (entradas de jefe)
- Capa de cinemática SOBRE la intro in-world de `boss.js` (`H.intro`, `cadT = 1200`, telegrafías y balance intactos). Código: `src/cine_entry.js` (capa, prerrollo de Cenizar, galería), arte `src/assets_cine2.js` (`Assets.cine2.omen/card/entry/prelude`), audio `src/sfx_cine2.js` (`G.Snd.cine2`).
- Versiones: **larga** (1.ª vez que te enfrentas al jefe, `cine.entrySeen[id]`/`bossSeen`; ~4,5 s: 1 s de presagio + la intro de 3,5 s; NO saltable; cartel y subtítulo de lore de Lanudo); **corta** (resto, ~1,6 s; saltable con Espacio/toque desde 800 ms; práctica siempre corta); **apagada** (`?cine=0`, `?nointro=1`, URLs de prueba `?direct/?boss/?hunt/?assault/?practice` salvo `?cine=1`, y bots): la intro de siempre de 3,5 s. `?cine=short` fuerza la corta.
- La simulación es idéntica en las tres: el presagio de la larga no corre el mundo (`G.Boss.introGate` devuelve 0 pasos) y la corta ejecuta varios pasos de `STEP` por tick; `G.time`, `G.rng` y el estado tras la entrada no cambian (test con hash). Saltar ejecuta de golpe rugido/`cullHorde`, música y `cadT = 1200`.
- Cenizar, 1.ª vez: prerrollo `full` de 6 s bloqueado justo antes de `S.spawn` (no avanza `G.time`), con subtítulos sobre el Hogar quemado y la brasa mansa; después la entrada larga. Las siguientes, corta.
- AJUSTES > CINEMÁTICAS > **Ver entradas de jefe**: galería (solo jefes ya vistos), saltable, no escribe en el guardado. Respeta Reducir destellos (`settings.cine.calm`) y `G.shakeMul`.
- Pruebas: `node tools/card-swarm-bot/tests.js cine` (sección fase 2: modos, duraciones, hash idéntico con `?cine=0`/larga/corta, salto, 6 jefes, prerrollo, galería).

## Cinemáticas v9 - fase 3 (cierre y aldea)
- **Orden del final** (primera victoria sobre Cenizar, no Práctica): victoria in-world de 6 s sobre el mundo (barras, desaturado, la última brasa se apaga; saltable tras 1,5 s) -> **epílogo** en el Hogar (cinemática `full`, ~47 s: Marlo reenciende el fuego con la brasa mansa; llegan Grum, Carapa, Castaña, Ulalume, Vesper, Rufo y Lanudo; amanecer sobre la aldea nueva inclinada, `Assets.cine3.dawnIso`, o la postal si se eligió "Aldea: CLÁSICA"; la 1.ª vez NO saltable, luego sí) -> **créditos** (25,6 s: Xitakha Studio y el equipo con nombres cómicos; saltables siempre tras 3 s) -> pantalla de botín -> aldea con el cartel "Amanece en Rescoldo". Código: `src/ending.js` (`G.Ending.begin/active/playAll/playEpilogue/playCredits`), arte `src/assets_cine3.js` (`Assets.cine3.epilogue/credits/villageRebuild/villageNpcs/dawnIso`), audio `src/sfx_cine3.js` (`G.Snd.cine3`: victory, fire, village, blip, stop; pistas `cine_epilogo`, `cine_creditos`). Sin arte/audio hay reservas simples.
- `?cine=0`, bots, `?direct/?boss/?hunt/?assault/?practice` saltan todo (directo al botín) salvo `?cine=1`. La simulación del combate de Cenizar no cambia (la espera tras la muerte solo pasa de 3 a 6 s con cine, y es solo vista).
- Arreglos del final antiguo: pausa en segundo plano (la lleva `G.Cine`), sin destello blanco de 300 ms (halo cálido; los destellos pasan por Reducir destellos), ya no se pisan `stg_cenizar_win` y `stg_cenizar_ending` (orden: death -> `cine3('victory')` -> pista del epílogo; `cine3('fire')` a 1,6 s del instante en que prende el fuego), y `aldea.js` lee `endingSeen`.
- **Aldea por niveles**: `G.Aldea.level()` = nº de jefes vencidos (0..6, derivado de `bossKills`: no se guarda nada; las cuentas con jefes vencidos lo reciben sin pérdida; Cenizar o `endingSeen` = 6). Mejoras acumulativas (`Assets.cine3.villageRebuild`: tejados, brasero, farolillos, estandartes, aldeanos animados, remates...); al volver tras vencer a un jefe nuevo suena `cine3('village', nivel)` y sale el aviso. Con el nivel 6: estatua, halo de la brasa mansa en Marlo.
- Guardado: `cine.epilogueSeen`, `cine.creditsSeen`, `endingSeen` (se marcan al terminar o saltar; la galería no escribe). Sin cambio de versión (v12).
- AJUSTES > CINEMÁTICAS: **Ver epílogo** (epílogo + créditos) y **Ver créditos** (tras vencer a Cenizar).
- Pruebas: `node tools/card-swarm-bot/tests.js cine` (sección fase 3: victoria -> epílogo bloqueado -> créditos -> botín, pausa, sin destello, orden de jingles, ?cine=0/bots/2.ª victoria/Práctica, hash, niveles de aldea 0..6, galería).

## Legibilidad de textos y Manual (v: textos + manual)
**Textos** (auditoría con Playwright a 844x390 táctil, 960x540 y vertical; herramienta `tools/card-swarm-bot/textcheck.js`, mide cada `G.txt` con `measureText`: fuera de pantalla, solapes, líneas pegadas < 1,25x, desbordes de botón, fuente < 11,5 px y contraste < 4,5:1):
- `G.minFont` (12 px lógicos) se aplica solo en menús, aldea, cartas, pausa y fin de expedición (en combate las etiquetas de jefes y enemigos no cambian); los grises oscuros se aclaran solos (`G.liftColor`) y `G.txtBg` pinta una placa tras las etiquetas sobre dibujos (nodos del árbol). `U.wrap` y el wrap de cartas respetan el mínimo.
- Pantalla de fin de expedición rehecha con rejilla fija (fondo opaco, poderes en filas, resumen del jefe envuelto, botín en 3-4 columnas, filas que se reparten solas y bloques opcionales que solo entran si caben). El mundo ya no se dibuja debajo.
- Portal en dos páginas (SALIDA / CARTAS, Tab o toque); taller de Carapa (sets a 4 filas, interlineado), árbol de Grum, Archivo (sinergias, loadouts, insignias), Vesper, cocina, memorias, ajustes y pausa con interlineado >= 1,3 y 12 px mínimo.
- Test: `node tools/card-swarm-bot/tests.js text` (victoria de los 6 jefes y su peor caso de botín, derrota, pausa y 11 paneles: 0 solapes / desbordes).

**Manual** (`src/manual.js`, `src/assets_manual.js`): desde Pausa (MANUAL), Menú de la aldea y Ajustes. 28 cartas + 15 fusiones con efecto, niveles, etiquetas, receta A+B, cooldown, daño / duración y consejos; páginas de 5 por botones o deslizando, filtro por etiqueta (un toque), buscador (ventana nativa, solo busca en lo descubierto). Desbloqueo: carta desbloqueada en la forja / fusión ya creada (`combosSeen`); el resto `???`; `?manual=all` lo muestra todo. Cada entrada tiene una **demostración animada** en bucle de 5 s dibujada con el arte existente (`G.FusionArt`, `G.FusionArt2`) y escenas esquemáticas para las armas propias y las pasivas; no hay vídeos. La demo tiene reloj propio, no usa `G.rng` ni `Math.random`, no crea entidades, no avanza si no se dibuja (pausa fuera de pantalla), y con Reducir destellos arranca en pausa, a 0,6x y sin destellos. Guardado: `manualSeen` (marca NUEVO) sin subir la versión (sigue en 12). Test: `tests.js manual`.
Desvíos: el Menú de la aldea tiene 5 botones (MANUAL debajo de CERRAR); el visor es una zona del lienzo principal, no un lienzo aparte; el arte lee `G.time` y se sustituye solo durante el dibujo de la demo.

### Ritmo de los primeros 30 s (T-F1-03)

Especificación: `studio/docs/SPEC-T-F1-03.md`. Valen para todas las expediciones en modo `run`. Decisión del dueño: el radio de recogida NO cambia (60 px en todos los niveles), así que solo entran C1+C2+C3.

| # | Qué | Antes | Después |
|---|---|---|---|
| C1 | Rebaño de apertura 1 | no existe | a los 5 s: 8 Corderos juntos (dispersión 55 px), además del goteo; sin gastar presupuesto |
| C2 | Rebaño de apertura 2 | no existe | a los 19 s: 10 Corderos juntos |
| C3 | XP del nivel 2 al 3 | 30 | 39 (`G.B.xp.early`) |
| C4 | Radio de recogida en nivel 1 | 60 px | NO aplicado: `G.B.player.pickup1` = 60 (dato; `?pk1=150` lo prueba) |

Los rebaños escalan con el perfil de calidad (`G.D.n`): ALTA 8+10, MEDIA 7+9, BAJA 6+8. Perillas con `?dev=1`: `?open=0` (sin rebaños), `?pk1=<px>`, `?xp2=<n>`; `?open=0&xp2=0` devuelve el arranque anterior (hash de la prueba de semilla verificado). Reversión: `open.packs: []`, `early: {}`. La prueba de semilla de ALTA (`tests.js diff`) cambió de hash porque los rebaños consumen `G.rng`; se comprueban el hash nuevo y el antiguo con las perillas.

Medición tras implementar (Bosque, cuenta nueva, ALTA, semillas 1..8, `tests.js balance`, punto `ritmo`, sin C4):

| Métrica | Medido | Umbral de la prueba |
|---|---|---|
| Primera oferta, recolector/hábil | 10,7..18,6 s (media 13,3); antes 14,3 | <= 20 s, media <= 15 |
| Primera oferta, novato | 18,0..23,0 s (media 21,6); antes 35,1 (spec) | <= 28 s, media <= 25 |
| Máximo de vivos 10-30 s (recolector) | 17..25 (hábil 16..22) | >= 15 |
| Bajas 0-30 s | 43..51 (hábil 49..59) | >= 42 |
| Nivel a los 180 s | 6 en las 8 | 6 |
| Quieto: primer golpe | 26,4..27,7 s (media 27,1) | 15-35 s |
| `?open=0&pk1=60&xp2=0`: primera oferta (n=4) | media 14,1 s; bajas 0-30 s 37..41 | 13-16 s |

`diff_bot.js 8 normal bosque` (bot de guion, `all=1`, hasta el jefe, n=8, media +- error estándar):

| Calidad | Bajas antes -> después | Nivel final | Ceniza | Daño recibido |
|---|---|---|---|---|
| ALTA | 1078 +- 5 -> 1084 +- 7 | 13,0 -> 13,5 +- 0,3 | 1816 -> 2296 | 410 -> 561 |
| MEDIA | 976 +- 7 -> 991 +- 4 | 13,6 -> 13,3 | 2112 -> 1823 | 426 -> 439 |
| BAJA | 834 +- 14 -> 855 +- 9 | 13,3 -> 13,1 | 1776 -> 1760 | 545 -> 600 |

Orden entre calidades en bajas (ALTA > MEDIA > BAJA) conservado. Ceniza y daño tienen errores de 150-190 y 80-190: las diferencias no son distinguibles con n=8. No verificado: expedición entera con cuenta nueva y biomas 2-6.

## v10 retención: reto diario, kits semanales, objetivos y racha (T-F1-05 / T-F1-06)
Diseño: `DESIGN-v10-retencion.md` (sección 8, "Estado de la implementación", recoge lo hecho, los desvíos y lo pendiente).
- **Reto del día** (`src/daily.js`, `G.Daily`): se abre tras la 3.ª expedición. Día UTC; semilla de reglas `hash('SH-reto|AAAA-MM-DD|r1')` (bioma, Peligro II-IV, hasta 2 mutadores del MVP, 2 etiquetas de acompañamiento, 3 pasivas neutrales) y de la simulación `...|s1`. Siempre 9 min, **siempre mortal** (`G.god = false`, también con `?dev=1&god=1`; se restaura al terminar) y sin compras ni plato de la cuenta. 1 intento con premio al día (se gasta al pulsar EMPEZAR), reintentos sin premio con la misma semilla, punto de control cada 15 s (si se cierra a mitad, al volver a la aldea se cierra con lo guardado y se paga una vez). Premio por medalla (Participación / Bronce / Plata / Oro): 40 / 90 / 130 / 180 Brasas, 10 / 25 / 35 / 45 partes y 1 Esencia con Oro. Sin PF, trofeos ni insignias; no toca runs, victorias, jefes, Peligro, encargos ni tienda.
- **Kits semanales** (`src/kits.js`, `G.Kit`): 8 kits (fragua, ventisca, pantano, carmesi, lana, tempestad, alquimia, hogar), bolsa de 8 por ciclo y cambio el lunes 00:00 UTC. El bioma del día nivela la potencia (tier / refuerzo de la armadura y presupuesto de PF del árbol). Todo en memoria: `Armor.kitOvr`, `Tree.fx`, rangos prestados por `Save.rank`, ancla, plato; `G.Kit.end()` lo quita y llama a `Tree.sync()`. Las piezas que no tienes salen como **PRESTADO** y no cuentan como descubiertas.
- **Objetivos y racha** (`src/objectives.js`, `G.Obj`): 3 diarios + 2 semanales tras la 1.ª expedición, rotan por semilla de calendario solo en la aldea, se cobran solos, 1 cambio gratis al día y tope semanal duro (360 Brasas, 130 partes, 1 Esencia). Racha "Hoguera de Rescoldo": día de gracia, Leña (máx. 2, +1 cada 5 días), mitad en vez de cero; recompensas solo cosméticas (farolillos, guirnalda, chispas, hoguera mayor junto a la hoguera de la aldea).
- **Interfaz** (`src/reto_ui.js`): chips RACHA y RETO DEL DÍA en la aldea (junto a PORTAL), MENÚ > RETO Y OBJETIVOS y pestaña DIARIO de Vesper; panel del reto con confirmación, ficha VER KIT (ARMADURA / FORJA / MANO), panel DIARIO (OBJETIVOS / HOGUERA), chip "RETO n" en el HUD, TERMINAR INTENTO en la pausa y pantalla de resultado con COMPARTIR (`navigator.share` o portapapeles). Letra 17 y botones de 66 en la columna de 960 (`G.column`). Textos en las tablas `G.Daily.TXT` y `G.Obj.TXT` (preparadas para la capa de traducción).
- **Guardado v13**: campo `daily` (+ `stats.dailyRuns`, `flags.dseen`), migración v12 -> v13 con copia `.v12`, validador de rangos (al cargar corrige, al importar rechaza), sellado `_sum` y copias rotativas sin cambios. El kit nunca se guarda.
- **Analítica** (envío apagado en producción): `daily_start`, `daily_end`, `obj_done`, `streak` por `G.Track`, sin identificadores.
- **Parámetros** (solo con `?dev=1`): `today=AAAA-MM-DD` (fecha simulada), `kit=<id>` (kit forzado), `reto=0` / `obj=0` (apagados). Con `?dev=1` y cualquier parámetro cerrado el intento es **PRUEBA** (paga, pero no gasta el intento ni guarda marca); las pruebas usan `G.Daily.forceOfficial = true` y `G.Daily.setNow(ms)`.
- **Pruebas**: `node tools/card-swarm-bot/tests.js daily` (131 comprobaciones: firma k2, reglas e instantánea, 365 días, rotación de 104 semanas, potencia nivelada, R1-R6, determinismo con dos cuentas en ALTA y BAJA, un cobro, reloj atrás / adelante, corte y recuperación, modo PRUEBA, campaña intacta, mutadores, migración y guardado, objetivos, racha 5 de 7 y pantallas a 844x390). `SHOTS=<carpeta>` guarda capturas.
- **Calibración del reto (r2, `studio/docs/CALIBRACION-KITS.md`)**: bot del banco `tools/card-swarm-bot/kit_bot.js` (`KIT= BIOME= PEL= MUT= Q= N= SEED= DAILY=1`, por pasos y reproducible). Antes (r1): Peligro del día 35/45/20 en todos los biomas -> Oro del bot el 54 % de los días (IC95 48-61; Cripta y Panal 80 %). Después (r2): Peligro por bioma `G.Daily.PEL_W` (Bosque III 70 / IV 30; Cripta, Tundra y Panal IV; Asfódelo III 90 / IV 10) y el mutador "Dos etiquetas" fuera del MVP (facilitaba Bronce y Plata) -> **35 % (29-42)** en los mismos 200 días, biomas entre 22 % y 41 %. Sube la dificultad. Kits, premios, puntuación y objetivos sin cambios; las diferencias entre kits (~35 puntos) quedan abiertas para el dueño.
- **Kits k2 (opción (c) del dueño, `CALIBRACION-KITS.md` 13)**: `G.Kit.KV = 'k2'` (cambia la rotación semanal). Ventisca y Alquimia reciben un **refuerzo de firma** (`sig` en `kits.js`, aplicado por `G.Kit.sigL` / `G.Fusion.lvOf` solo con el kit puesto y solo a su fusión firma): Tormenta de escarcha con zona de radio 150 / 170 (antes 110 / 130); Hemotoxina cuyas marcas hacen 6 / 8 de daño cada 0,5 s (`L.hit`, nuevo) y recarga 9 s (antes 13). Alquimia cambia además 4 elecciones de nodo (Dosis doble, Pantano, Berserker, Sangrado profundo). Bot hábil, "kit en su día r2" (Bosque y Asfódelo III, el resto IV), n=160 por kit, mismas semillas: **Ventisca 23 % -> 38 %** (19 / 43 partidas, p = 0,003), **Alquimia 18 % -> 39 %** (14 / 48, p < 0,001); los otros 6 kits, 120 de 120 partidas idénticas. Baja la dificultad de las semanas de esos dos kits (decisión del dueño). Reto real k2 (200 días): 43 % (36-50), por encima del objetivo 25-35 %: queda pendiente bajar a Fragua (56 %, el kit dominante). Fuera del reto nada cambia (`seed` y `diff` idénticos).
- **Pulido del reto (8.2 del diseño; sin cambios de balance, reglas r2 / k2 ni `G.god`)**:
  - *Objetivos en las pantallas de fin*: `G.Obj.summary(done0)` devuelve `{ done, n, fresh, next }` (cumplidos de hoy, lo cumplido en ESTA salida, diarios y semanales, y el diario pendiente más avanzado). `G.RetoUI.drawObjEnd` pinta "Objetivos: 2/3 de hoy cumplidos" (C9) y debajo "¡Cumplido! ..." o "Derrota a 300 enemigos  120/300" en la pantalla de fin de expedición (columna izquierda), en el resultado del reto (columna izquierda, encima del jefe) y, si cabe, en el detalle de cacería y Asalto. El aviso `obj_done` de `G.Track` sigue igual.
  - *Burbuja del Portal (D3)*: con el reto abierto (`G.Daily.isOpen()`: 3 salidas contadas o un jefe vencido), "Reto del día listo" dorada con medalla mientras el intento con premio de hoy esté pendiente y "Reto de hoy: Plata" apagada tras jugarlo. Dentro de la columna y de la zona segura; tocarla abre el panel del reto (zona de 66 de alto).
  - *Emblemas y sonidos de kit* (`src/assets_kits.js`, nuevo): `Assets.kitEmblem(c, id, x, y, size)` (disco partido con los colores de las 2 etiquetas y un símbolo de silueta propia: yunque, copo, gota, colmillo, escudo, rayo, matraz, casa) en el panel del reto, la ficha VER KIT, el chip RETO del HUD y el resultado. `G.Snd.V.kit_<id>` (< 0,6 s, timbres de sus 2 etiquetas y una nota propia) suena al avisar del kit nuevo y al abrir VER KIT (nunca en combate); `Assets.kitSnd(id)` cae en `card_select` si el audio no está listo.
  - *Manual "Lo viste prestado en el reto"* (A10k): `daily.reto.lent { c, f }` guarda las cartas que entraron en tu mano en el reto sin tenerlas (`G.Kit.ownRank`) y las fusiones creadas por primera vez en el reto (se borran al crearlas fuera). La carta sigue cerrada; el Manual pone PRESTADO en la fila y la línea A10k en la ficha. Campo nuevo dentro de `daily` (lo rellena `adopt`, sin subir la versión del guardado; el validador lo comprueba).
  - *`d_hunt`* (medio): "Derrota a N [presa]" con un encargo de caza del Tablón factible en algún bioma abierto (`Q.feasible`, sin el tutorial ni los de cauterización), elegido por semilla del día y fijado en la entrada (`e.q`, `e.goal` = 60 % de la meta, hacia arriba). Cuenta 1 por baja del rol (respeta `noQuest` y el bioma del encargo), no toca el director. Premio y tope semanal de dificultad media sin cambios. El catálogo diario pasa a 19.
  - Pruebas: `daily` (131), y casos nuevos en `text` (fin con objetivos, peor caso, a 844x390 y 740x360) y `wide` (burbuja y chip RETO dentro de la zona segura con muesca, con y sin pantalla ancha).

## Trofeos de guardián: las Insignias dentro de Trofeos (F2 de T-F1-07, `studio/docs/SPEC-T-F1-07.md` 8.1, opción A)
- **Un recurso menos en pantalla** (6 en vez de 7): las 10 Insignias de minijefe se llaman ahora **trofeos de guardián** y van dentro del recurso **Trofeos** junto a los de jefe. Archivo RECURSOS con 6 filas (Trofeos = de jefe + de guardián), COLECCIÓN "TROFEOS DE GUARDIÁN x/10", aviso de combate `TROFEO: <NOMBRE>  (¡NUEVO!)`, Carapa "Trofeo de guardián: ..." y logros / pedidos renombrados (mismos ids, condiciones y premios). "Insignia de Cuerno" y "de Raíz" pasan a "Cuerno del Carnero" y "Raíz de la Tejedora".
- **Sin cambio de balance ni de guardado**: mismos costes, gotas y premios; el guardado sigue en v13 con `trophies` / `trophiesEver` (jefe) e `insignias` / `insigniasEver` (guardián). `G.Res.visible('insignias')` es un alias de `trofeos` (los dos con Carapa).
- **Pruebas**: grupo `save2` (`saveF2`) con un guardado v13 real hecho con el código de antes (`tools/card-swarm-bot/fixtures/save-v13-pre-f2.json`, generador al lado): carga sellado sin reparaciones, sin pérdida, mismos costes de las 33 piezas, piezas listas, logros y pedidos, import estricto e ida y vuelta, y migración v12 -> v13; grupo `res` (6 recursos, escena de Carapa, aviso) y legibilidad de los talismanes en `text`.

## Aldea: Fase 0 de PLAN-ALDEA (A0 + A1, `studio/docs/PLAN-ALDEA.md` 3.1)
- **A0, mejoras guardadas ya dibujadas**: `Assets.cine3.villageRebuild(c, nivel, t, { cache: true, ... })` (solo lo pide `aldea.js`) copia ya dibujadas las 6 piezas fijas de la capa de mejoras (tejados y mástil de la veleta, aro de piedras del brasero, macetas, chimenea, mástil del estandarte, remate dorado). Cada pieza se pinta una vez en un lienzo del tamaño de su caja en píxeles de dispositivo (misma transformación y fracción de píxel) y se copia 1:1 en su sitio del orden de dibujo; lo animado sigue en vivo. Se rehace sola si cambia la transformación del lienzo (tamaño, calidad, pantalla ancha); no depende del nivel. Durante la aparición de una mejora (2,5 s) y en la cinemática `amanecer` todo va en vector, como antes. ~0,3 MB a 1694x783; sin `G.rng`, guardado v13 sin cambios.
- Medido (headless, 844x390 DPR 2, alta, con rasterizado): capa de mejoras nivel 1 0,4 -> 0,09 ms, nivel 3 1,2 -> 0,7 ms, nivel 6 2,8 -> 2,5 ms. Diferencia visual máx 2/255 por canal (3/255 a DPR 3) en unos cientos de píxeles de borde. El "~13 ms en nivel 6" del análisis era un artefacto de medir en bucle cerrado; lo que queda en el nivel 6 es el halo aditivo grande y los farolillos, animados (Fase 2).
- Medida y comparación: `node tools/card-swarm-bot/aldea_perf_a0.js [cost|diff|all] [base]`.
- **A1**: "Tía Castaña" con tildes; los avisos "Rescoldo mejora: ..." dicen lo que dibuja el arte (tejados y flores, brasero, farolillos y macetas, estandartes y chimenea, aldeanos animados, amanecer); los ladridos de los personajes van a 17 lóg (`G.MIN_UI`) por `G.txt` (los ve `textcheck`), con la burbuja proporcional y 2 líneas si la frase es larga.

## Aldea nueva: Fase 1 de PLAN-ALDEA (núcleo detrás de `?aldea=iso`, `studio/docs/PLAN-ALDEA.md` 3.2)
- **Cómo verla**: `index.html?dev=1&aldea=iso` (añade `&nosw=1&cine=0` para saltar la caché y el título). Sin `?dev=1` el parámetro se ignora (`dev.js`, lista `CLOSED`). Sin la bandera la aldea clásica es idéntica píxel a píxel a la de antes.
- **Archivos**: `src/aldea_map.js` (`G.AldeaMap`: datos del mapa: 69x38 baldosas de 32 = 2208x1216 de mundo = 2208x754 en pantalla, unas 2,2 x 1,4 pantallas; zona andable, plaza, edificios, NPC, accesorios, 6 parcelas), `src/aldea_iso.js` (`G.AldeaIso`: matriz, colisiones, A*, cámara, suelo horneado, dibujo provisional, parcelas) y `src/aldea.js` (todo lo nuevo detrás de `ISO`; la escena, los diálogos, los paneles y el HUD son los mismos).
- **Matriz única** mundo↔pantalla `sx = a·x + b·y + ox`, `sy = c·x + d·y + oy − z`: vista inclinada como los biomas (`K = 0,62`) y rombo 2:1 (`G.AldeaIso.setProj('rombo')`, probado solo en tests). Profundidad (z-sort) = `c·x + d·y`.
- **Movimiento**: tocar el suelo lleva a Marlo (A* en rejilla de 32 con 8 vecinos, sin cortar esquinas, recorte por línea de visión); tocar un personaje, el Portal o la estatua lo lleva y habla al llegar. Joystick y teclas siguen igual (cancelan la ruta). Colisiones con rectángulos precisos de edificios, accesorios, estatua y parcelas bloqueadas; se desliza por las paredes.
- **Cámara**: sigue a Marlo con zona muerta (40 % x 30 %) y suavizado, dentro de los límites del mapa; al abrir encuadra la plaza (cabe entera en una pantalla). Modo calmado: sin suavizado.
- **Suelo** horneado una vez en un lienzo de 2208x754 (6,4 MB de imagen, ~4 ms); se rehace solo si cambia el estado de alguna parcela.
- **Parcelas** (una por jefe): bloqueada (jefe sin vencer) -> en obras (al volver tras vencerlo) -> terminada (al pasar Marlo cerca, aviso "Obra terminada"). Las cuentas que ya tenían jefes vencidos las ven terminadas la primera vez. Arte provisional: cartel / andamio / caseta.
- **Guardado**: campo `village` `{ v: 1, seen, plots: { jefe: { s: 1|2, t } }, deco, opt }` en v13, sin subir versión; ausente = valores por defecto; `validate`/`adopt` lo normalizan y el import estricto rechaza valores malos.
- **Rótulos** (nombre de cada edificio, placa 17 lóg) evitan HUD, botones, avisos, burbujas y cabezas; si no caben no salen.
- **No llama a `G.rng`** (pruebas con contador). Lo que no hay todavía: arte final (Fase 2), mejoras de nivel `villageRebuild` en la vista nueva, botón PORTAL directo, LUGARES, joystick global y mano izquierda (Fase 3).
- **Pruebas**: `node tools/card-swarm-bot/tests.js aldea <url>` (60 comprobaciones: bandera apagada, matriz, colisiones, cámara, toque para ir, cruce ≤6 s, determinismo, migración `village`, interacciones con todos los NPC / Portal / reto diario, auditor de texto a 844x390 y 740x360). Medida: `node tools/card-swarm-bot/aldea_perf_f1.js <url>`.

## Aldea nueva: Fase 2 de PLAN-ALDEA (arte, `studio/docs/PLAN-ALDEA.md` 3.3)
- **Cómo verla**: igual que la Fase 1, `index.html?dev=1&aldea=iso&nosw=1&cine=0`. Día / ocaso / noche con el botón de hora de siempre. Sin la bandera no se carga nada: `Assets.villageIso` no hornea ni crea lienzos, y la aldea clásica sale igual que antes (comparada píxel a píxel con HEAD a 844x390 y 1280x720, niveles 0 / 3 / 6, día y noche).
- **Archivo**: `src/assets_village_iso.js` (`Assets.villageIso`; la guía de estilo corta está en su cabecera y en `ASSETS_API.md`, "Aldea nueva"). `G.AldeaIso.drawWorld` le pasa el dibujo; si falla, vuelven las cajas de la Fase 1 y el error va a `Diag`.
- **Suelo** horneado una vez a baja resolución y ampliado por un factor entero sin suavizado (alineado a píxel de dispositivo): hierba, caminos, plaza empedrada, aro del brasero, umbrales, sombras de contacto, macizos de flores (nivel 1+), el suelo de cada parcela y el borde del bosque. Al terminar una parcela se rehornea solo su trozo.
- **Edificios en 3/4** (Fragua, Tablón, Portal, Archivo, Mercado, Cocina, Taller de Carapa), horneados como sprites y copiados 1:1. **3 estados** sacados solo de datos ya guardados (`G.AldeaIso.artState()`):

  | Edificio | Se basa en | E1 | E2 |
  |---|---|---|---|
  | Fragua | Rango de forja | R2 | R3 |
  | Tablón | encargos entregados | 5 | 15 |
  | Portal | biomas abiertos | 2 | Cenizar vencido |
  | Archivo | mazos guardados / fusiones vistas | 1 / 5 | 3 / 12 |
  | Mercado | salidas | 15 | 40 |
  | Cocina | platos | 10 | 30 |
  | Taller | Carapa en la aldea / piezas fabricadas | puesto | 4 piezas: cabaña con vitrina |

  Cada estado se distingue por forma y no solo por color: tejado, anexo, rótulo colgante con icono, piedras de bioma en el arco, cúpula y cartas, toldo y cajas, chimenea.
- **Mejoras de nivel (`villageRebuild`) en la vista nueva**:

  | Nivel | Mejora |
  |---|---|
  | 1 | macizos de flores |
  | 2 | brasero mayor y aro de piedras |
  | 3 | guirnaldas de farolillos |
  | 4 | estandartes del Archivo y humo del Tablón |
  | 5 | mariposas |
  | 6 | pétalos y luz cálida |

- **6 parcelas**: la bloqueada lleva valla y un cartel con la silueta de su jefe (gris si aún no lo has visto). En obras: andamio, tablones y martillo. Al terminarla se levanta en 2,5 s; con Reducir destellos aparece con un fundido. Motivo de cada una:

  | Parcela | Motivo |
  |---|---|
  | Redil | ovejas, abrevadero y cayado |
  | Memorial | campana y lápidas |
  | Estanque | estanque y faroles de piedra |
  | Leñera | leña y hoguera azul |
  | Colmenar | colmenas, miel y abejas |
  | Mirador | pabellón y estandarte |

  Sus piezas tienen colisión.
- **Noche y ocaso**:
  - El tinte y los charcos de luz van horneados: el suelo con el velo ya agujereado por cada luz, y los sprites entintados con su ventana encendida.
  - Lo único que se dibuja en vivo son 2 halos y el halo de cada farol.
  - Los personajes no se entintan, para que se lean bien.
  - El puesto de Carapa se pinta aparte a 10 fps (5 en BAJA) y se entinta.
- **Nada tapa a Marlo**: si queda detrás de un edificio o de una pieza alta, se repinta encima a media opacidad.
- **BAJA / Reducir destellos**:

  | | BAJA | Reducir destellos |
  |---|---|---|
  | Sprites | escala 0,75 | — |
  | Fotogramas | menos (remolino del Portal, estandartes) | remolino quieto |
  | Efectos que quita | humo, abejas, mariposas, pétalos y el halo vivo de los faroles | parpadeo, pétalos, mariposas y chispas |
  | Otros | — | martillo lento |
- **Memoria y vida**:
  - Al empezar una expedición (`G.startGame`) se liberan todos sus lienzos con `Assets.villageIso.free()`; se rehornean al volver.
  - No llama a `G.rng` ni a `Math.random`: todo sale de hashes de posición y del reloj.
- **Medido** (headless, GPU por software, 844x390 DPR 2, con vaciado del lienzo):

  | | ALTA | BAJA |
  |---|---|---|
  | Arte, media | 1,4-2,0 ms | 1,2-1,8 ms |
  | Arte, p95 | 1,5-2,4 ms | 1,4-3,0 ms, con ruido |
  | Fotograma completo, p95 | 2,2-4,4 ms | 1,7-5,3 ms |
  | Noche, p95 | 2,2-4,4 ms, antes 8,4-9,8 | — |
  | Lienzos | 6,4-7,8 MB | 2,4-3,0 MB |
  | Horneado del suelo | 4-8 ms | — |

  El montón JS en la aldea es de 13,3-13,8 MB tras GC.
- **Pruebas y medidas**:
  - `tests.js aldea`: las 80 comprobaciones incluyen el contrato `A.layout`, los 3 estados, las parcelas, el determinismo, la memoria ALTA/BAJA, el coste y la liberación.
  - Medida: `node tools/card-swarm-bot/aldea_perf_f2.js <url>`.
  - Capturas: `node tools/card-swarm-bot/aldea_shots_f2.js despues <url>`, que guarda en `studio/docs/capturas-aldea-iso/`, ignorada por git.

## Aldea nueva: Fase 3 de PLAN-ALDEA (UX de una mano, `studio/docs/PLAN-ALDEA.md` 3.4)
- **Cómo verla**: igual que las fases 1 y 2, `index.html?dev=1&aldea=iso&nosw=1&cine=0`. Sin la bandera nada de esto existe: la aldea clásica, su HUD, su diálogo, su joystick (mitad izquierda) y Ajustes (sin "Mano") siguen como antes.
- **Código**: casi todo en `src/aldea.js` (bloque "Fase 3", tras `if (ISO)`); ganchos pequeños en `src/dialog.js` (`D.tray`), `src/main.js` (`G.Aldea.joyAt`), `src/reto_ui.js` (`G.Aldea.isoChips`), `src/panels.js` (Rufo recuerda la pestaña, el Portal abre en DESTINO, botón "Mano") y `src/tree.js` (la X del detalle cierra la forja). Todos miran `G.Aldea.iso` / `D.tray`, que son `null` sin la bandera.
- **HUD (mano derecha)**:

  | Elemento | Tamaño | Dónde | Qué hace |
  |---|---|---|---|
  | PORTAL | 180x96 | abajo a la derecha | fundido de 300 ms, Marlo ante el arco y el panel del Portal ya abierto en DESTINO. Debajo, el resumen de la salida ("Bosque · 9 min", con el Peligro si es mayor que I; se acorta si no cabe). Sustituye a los dos botones PORTAL. Tab hace lo mismo. |
  | LUGARES | 120x96 | a la izquierda de PORTAL | abre o cierra la lista de accesos directos (también la tecla L). Punto dorado con el número de lugares con marca. Solo aparece con más de dos lugares (desde la 2.ª llegada de una cuenta nueva). |
  | HABLAR | 96x96 | encima de PORTAL | solo si Marlo llegó con el joystick o las teclas (al tocar a alguien ya se abre solo) |
  | Chips RACHA y RETO | 236 y 230 x 66 | abajo a la izquierda, desde el borde | como siempre |
  | Bandeja de opciones | 260x66 cada una | abajo a la derecha, encima de PORTAL | la principal abajo, junto al pulgar; "Adiós" arriba |

  Con **mano izquierda** (Ajustes > PARTIDA Y DATOS > "Mano: IZQUIERDA") todo eso se refleja: `x' = ca.L + (ca.R - x - w)`. Se guarda en `village.opt.left` (campo ya existente del guardado v13, valores 0/1 que ya valida `save.js`): sin subir versión ni migración.
- **Diálogos**: las opciones se ven y se pueden tocar **desde el primer carácter**; la caja se aparta de la bandeja y, si el hablante está arriba, la cámara baja lo justo para que la caja no lo tape. Tocar fuera de la caja y de las opciones cierra el diálogo como "Adiós" y no mueve a Marlo. "Eso aguantará.", "Costura doble..." y "Cobrado. Toma lo tuyo." pasan a ser ladridos que no bloquean; la recompensa del encargo sale como aviso. Rufo se abre en la última pestaña usada en la sesión y la X del detalle de la forja cierra la forja.
- **LUGARES**: lista de 440 de ancho anclada abajo a la derecha (filas de 66, 5 a la vista y se desplaza arrastrando). Orden: Portal, lo listo (✓ "Listo"), lo nuevo (! "Nuevo"), el resto de izquierda a derecha del mapa y, al final, "Próximo: <parcela>" con su requisito ("Vence a Letea (0/1)"), que no se toca. Tocar una fila hace un fundido, pone a Marlo en el punto de uso y abre **directamente** el panel principal: Fragua -> forja, Tablón -> encargos, Mercado -> Rufo, Archivo, Cocina, Taller (o la escena de Carapa si aún no la conoces); Lanudo y la estatua, su diálogo. Se cierra con LUGARES, Esc o tocando fuera.
- **Avisos**: como mucho **2 por llegada**, por prioridad (1 desbloqueo o llegada de alguien, 2 algo listo para cobrar, 3 mensaje de vuelta, 4 logros, reto y objetivos). Lo demás se queda como marca en el mapa y estado en LUGARES. Una cuenta con progreso que entra por primera vez en la aldea nueva ve un solo aviso: "Rescoldo ha crecido. Toca LUGARES para ver todo."
- **Marcas con forma**: círculo verde con ✓ (listo) o dorado con ! (nuevo), contorno oscuro de 2 y, si hay cantidad, una píldora con el número a 17. Si el lugar está fuera de cámara, una flecha de 44 en el borde de su lado (máximo 3; se pueden tocar, zona de 66, y Marlo va hacia allí). Con la lista abierta o con el ladrido del personaje a la vista, la marca se calla.
- **Escena de Carapa**: ya no salta al entrar. Sale un aviso ("Carapa ha llegado a Rescoldo: búscala en su taller.") y su marca "!"; la escena empieza al acercarse al taller, al tocarla o desde LUGARES.
- **Joystick en toda la pantalla**: nace en cualquier punto libre (no sobre PORTAL, LUGARES, HABLAR, chips, la burbuja del reto, las flechas ni los botones del sistema) y no con la lista abierta.
- **Modo calmado** (`settings.cine.calm`): cámara sin suavizado (quieta si Marlo está quieto), marcas, flechas, ladridos y emotes quietos, anillo del toque fijo; PORTAL y LUGARES usan fundido.
- **Marlo nunca bajo los botones**: la cámara puede bajar un poco más allá del borde sur (`G.AldeaIso.padB`, calculado con la fila de botones y la zona segura), así que en el borde andable más al sur los pies de Marlo quedan al menos 12 por encima de PORTAL.
- **Velocidad de Marlo**: `G.AldeaIso.SPEED = 280` en `src/aldea_iso.js` es el único sitio donde se fija (pendiente de decisión del dueño; la UX pedía 190).
- **Toques medidos** (bot táctil, 844x390): salir a jugar al empezar la sesión **2** (PORTAL, SALIR); comprar a Rufo **4** (Rufo, Comerciar, COMPRAR, X; por LUGARES también 4, más un arrastre si Rufo no está entre las 5 primeras filas); forjar **5** (Grum, Forjar, nodo, FORJAR, X; por LUGARES igual); entregar encargo **2** (Vesper, Entregar); reto diario **3** (chip, JUGAR, SÍ). PORTAL abre el panel en ~210-230 ms desde 5 sitios del mapa.
- **Medido** (headless, GPU por software, 844x390 DPR 2, fotograma completo con vaciado del lienzo, `node tools/card-swarm-bot/aldea_perf_f3.js <url>`): p95 2,3-5,7 ms en ALTA y BAJA, niveles 0 y 6, día y noche, caminando, con LUGARES abierta y con la bandeja. Montón JS tras GC 14,0-14,1 MB.
- **Pruebas**: el grupo `tests.js aldea` pasa a 133 comprobaciones. Las nuevas cuentan los toques con toques reales, y prueban PORTAL en <= 400 ms desde 5 sitios, la bandeja desde el primer carácter, el cupo de avisos, la escena de Carapa, LUGARES (orden, filas, cuenta nueva), el joystick global (y que no nace en un botón), la mano izquierda (reflejo, guardado y recarga), el modo calmado, las zonas seguras con muesca, que Marlo no quede bajo los botones, el auditor de texto a 844x390 y 740x360, el determinismo (sin `G.rng`), el coste y que sin la bandera todo sigue siendo clásico.

## Aldea nueva: Fase 4 de PLAN-ALDEA (activación, `studio/docs/PLAN-ALDEA.md` 3.5)
- **La aldea nueva es la de por defecto** para todas las cuentas (nuevas y antiguas), sin `?aldea=iso` ni `?dev=1`. Lo dicho en "Cómo verla" de las fases 1-3 ya no hace falta.
- **Postal clásica en Ajustes**: Ajustes > PARTIDA Y DATOS > "Aldea: NUEVA / CLÁSICA" (320x66, abajo a la izquierda de la 2.ª página; la pista de teclado "Q / E" pasa a su derecha). Se aplica al momento, con Ajustes aún abierto: Marlo vuelve al punto de inicio de esa aldea y, al pasar a la postal, se liberan los lienzos del arte nuevo. Se guarda en `village.opt.classic` (0/1), campo ya existente del guardado v13 que ya validaba `save.js`: sin subir versión ni migración. Sin el campo (todas las cuentas de hoy) = nueva. "Mano" solo sale con la aldea nueva.
- **URL de pruebas**: `?dev=1&aldea=iso` fuerza la nueva y `?dev=1&aldea=clasica` (o `postal`) fuerza la postal, encima del ajuste guardado. Sin `?dev=1` se ignoran (`dev.js`). Tocar el ajuste en Ajustes quita el forzado hasta la siguiente carga.
- **Código**: `src/aldea_iso.js` (`IV.force`, `IV.wanted()`: URL > ajuste > nueva) y `src/aldea.js` (`ISO` ya no es fijo: `setMode()` / `switchMode()` al final del archivo, llamados en cada `A.open` y desde `A.setClassic`; cambian velocidad y alcance, estatua, `A.iso`, `D.tray`, `A.isoChips` y `A.joyAt`). Botón en `src/panels.js` (`SB.village`).
- **Cuenta nueva**: los 3 primeros minutos no cambian (intro, tarjeta "Antes de salir" y salida directa; la aldea se ve al volver). El grupo `fte` pasa sin tocarlo (58/58). La primera apertura (al arrancar, antes de la intro) marca `village.seen = 1`, así que al volver de la 1.ª salida la cuenta nueva no recibe el aviso de "cuenta antigua".
- **Medido** (headless, GPU por software, 844x390 DPR 2, fotograma completo caminando con vaciado del lienzo, `node tools/card-swarm-bot/aldea_perf_f4.js <url> [url_anterior]`):

  | | Aldea nueva media / p95 | Postal clásica media / p95 |
  |---|---|---|
  | ALTA, nivel 0 día / noche | 2,4 / 3,3 · 2,8 / 6,0 ms | 15,3 / 20,2 · 23,1 / 24,4 ms |
  | ALTA, nivel 6 día / noche | 3,8 / 4,8 · 3,9 / 4,9 ms | 18,3 / 25,1 · 28,7 / 34,1 ms |
  | BAJA, niveles 0 y 6 | 2,5-3,2 / 2,7-3,8 ms | 4,4-10,1 / 4,6-10,7 ms |
  | Montón JS tras GC | 13,6-13,7 MB | 14,1 MB |

  Arranque (evento load -> primer fotograma de la aldea, mediana de 7, cuenta nueva): **152,8 ms** con la nueva por defecto, 123,4 ms con `?aldea=clasica` y 133,7 ms con el código anterior: **+19 ms** de carga (presupuesto 100). La postal clásica sigue costando lo mismo que antes (por encima de 8 ms de p95 en ALTA): es la opción de reserva, no la de por defecto.
- **Build de producción**: `tools/build/build.js` (normal y `--no-god`) lee el orden de `index.html`, así que ya incluye `aldea_map.js`, `aldea_iso.js` y `assets_village_iso.js`; comprobado sirviendo `dist/` (aldea nueva por defecto con su arte, ajuste a la clásica y vuelta, salida y regreso, 0 errores).
- **Pruebas** (`tests.js all` 1565/1565; `aldea` 144; hashes `seed`/`diff`/`wide`/`cine`/`daily` sin cambios): el grupo `aldea` cubre las dos aldeas (nueva por defecto; clásica por el botón de Ajustes, por recarga y por `?dev=1&aldea=clasica`, sin una sola llamada al núcleo nuevo; `?aldea=` sin `dev` ignorado en los dos sentidos). `wide` §8 y `daily` ya no ponen a Marlo en píxeles de la postal (600,300 / 700,300): abren la aldea con Marlo en su inicio y la cámara encuadrando la plaza. `armor` y `res` esperaban la escena de Carapa al entrar (postal); en la nueva salta al acercarse al taller, así que llevan a Marlo junto a ella con `goto('carapa')`.

## Aldea nueva: cierre de la UX de la Fase 3 (`studio/docs/ALDEA-ISO-UX.md` 2.3, 3.1, 3.2 y 3.5; `studio/docs/PLAN-ALDEA.md` 3.7)
Cinco cosas que la Fase 3 dejó sin hacer. Solo existen en la aldea nueva: con la postal clásica (Ajustes > "Aldea: CLÁSICA") `G.Aldea.guide()` vale `null`, `G.Aldea.lpAt()` devuelve `false`, el toque de 450 ms sigue contando como toque y no se llama a nada de `aldea_iso.js`.
- **Pulsación larga** (más de 400 ms, quieto, con el dedo a 10 lóg o menos de donde empezó): sobre un personaje, un edificio abierto, el Portal, la estatua o una parcela tocable sale un rótulo de madera con el nombre (18) y el estado (17) ("Fragua · Grum" / "2 mejoras listas", "Estanque de los recuerdos" / "Se abre al vencer a Letea"), sin caminar ni abrir nada, y **al soltar no cuenta como toque**. Sobre suelo vacío o un botón no sale nada y, como siempre, soltar a los 500 ms es un toque. Mientras dura, se callan el nombre del objetivo, el ladrido y la burbuja del reto, y los rótulos de edificios esquivan el rótulo. Código: `inp.hold()` y la supresión del clic al soltar en `src/main.js`; el resto en `src/aldea.js` (`thingAt`, `lpThing`, `A.lpAt`). Con ratón no hay pulsación larga (el escritorio tiene el nombre al acercarse).
- **Ficha de parcela**: tocar una parcela tocable abre una tarjeta centrada de 560x240 (también `A.openCard(id)`): nombre, motivo decorativo ("Campana y lápidas de cadenas."), "Estado: bloqueada / en obras / terminada", el jefe ("Vence a Karceron (0/1)", o "Abierta al vencer al Pastor (1/1)") con una barra de 400x12 y VALE (200x66). Se cierra con VALE, tocando fuera, Esc o Enter. No camina (se abre al momento), el joystick no nace con ella abierta y el mundo calla (sin rótulos ni marcas). Sin economía nueva: es información. Tocables: la anunciada (el cartel y su solar) y las parcelas en obras o terminadas (96x96 sobre su centro); las bloqueadas que esperan en cola, no.
- **Una sola parcela anunciada** (UX 3.1): `IV.announced()` (en `aldea_iso.js`) es la bloqueada del siguiente jefe en el orden de `G.Save.BOSSES` (Redil, Memorial, Estanque, Leñera, Colmenar, Mirador); la siguiente se anuncia al abrirse la anterior, y con `Fte.engaged()` (cuenta nueva, hasta la 4.ª salida) no hay ninguna. Se deriva del guardado (sin campo nuevo). Solo esa lleva su cartel (`artState().ann`, `lockedParts`); las demás esperan con su valla y su suelo de ceniza, sin cartel y sin ficha. LUGARES ya mostraba la misma como "Próximo: ...".
- **Mano "Toca a Lanudo"** (UX 3.5): en la 1.ª llegada de una cuenta nueva (`Fte.lanudoWelcome()`), una mano que toca (con un anillo que crece) y la píldora "Toca a Lanudo" a 17 sobre su cabeza; con calma, quieta y sin anillo. Se retira para siempre al abrir su diálogo (`village.guide.hand = 1`) o si el jugador sale/vuelve a abrir la aldea sin tocarle (solo vive en UNA llegada). Se aparta mientras hay un rótulo de pulsación larga.
- **Latido de PORTAL** (UX 3.5): en esa misma primera llegada (`fromRun` + `Fte.engaged()`), tras 8 s sin tocar nada el borde de PORTAL late 1 s de cada 4 (seno suave, un solo cambio de brillo por segundo); cualquier toque o el joystick reinician los 8 s, tocar PORTAL lo apaga y tras 5 latidos se apaga solo. Con calma, borde fijo y más grueso. Sigue a PORTAL con mano izquierda. Se marca al empezar (`village.guide.pulse = 1`): no se repite tras recargar.
- **Guardado** (sigue v13, sin migrar): campo nuevo `village.guide = { hand, pulse }` (0/1). `save.js`: `freshVillage()` lo crea vacío, `villageRules` exige que sea un objeto con valores 0/1 (valores fuera de rango se recortan al cargar y se rechazan como `rango` al importar), y las cuentas v13 sin el campo lo reciben vacío en `adopt()`.
- **Pruebas**: el grupo `aldea` pasa de 144 a 216 comprobaciones (72 nuevas) (toque real frente a pulsación larga sobre un personaje, un edificio, una parcela, el suelo, un botón y un arrastre; ficha: abrir, cerrar de tres formas, los tres estados y la parcela en cola; cola de 0 a 6 jefes y cartel solo en la anunciada; mano, latido y calma, mano izquierda, recarga y cuenta antigua; auditor de texto a 844x390 y 740x360; validación de `village.guide`; clásica intacta; sin `G.rng`; coste).
- **Medido** (`aldea_perf_f4.js` y el coste de las pruebas): ver `studio/docs/PLAN-ALDEA.md` 3.7.
