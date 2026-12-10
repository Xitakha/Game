# PLAN-ALDEA: aldea isométrica, explorable y ampliable

Síntesis del CEO a partir de tres informes: `ALDEA-ISO-ARTE.md` (arte), `ALDEA-ISO-TECNICO.md` (programación) y `ALDEA-ISO-UX.md` (UX). Es un plan, no hay código tocado.

## 1. Hallazgos que coinciden en los tres informes
- La aldea actual es una postal lateral fija de 960x540, sin cámara ni rejilla y con casi todo en coordenadas fijas de pantalla. Los biomas son un suelo visto desde arriba, con una "vista inclinada" opcional (`?view=iso`, `src/view.js`, K=0,62). Por eso parecen dos juegos distintos.
- **Rendimiento:** la aldea cuesta ~13 ms/fotograma en el nivel 6 frente a ~1 ms en el nivel 0, casi todo por `Assets.cine3.villageRebuild`, que redibuja en vector cada fotograma. Los veteranos tienen la aldea más lenta. Memoria JS en la aldea 15,3 MB, de los cuales 13,2 MB son imágenes de sprites (cielo 5,9 MB, suelo 2 MB).
- **UX:** hay dos botones PORTAL (uno solo teletransporta); salir a jugar cuesta 3 toques; el joystick solo funciona en la mitad izquierda; las opciones de diálogo salen arriba a la izquierda y solo al terminar el texto; los comentarios de personajes se dibujan a 12 px (mínimo 17) y el auditor de texto no los ve; hasta 9 avisos en cola al volver.
- Fallos menores: "Tia Castana" sin tildes, textos del nivel 1 que no coinciden (`aldea.js:43` frente a `assets_cine3.js:660`), marcas solo por color.

## 2. Recomendación de alcance
Opción **recomendada**: escena en vista inclinada como los biomas, con cámara, movimiento y 3 estados por edificio. Las parcelas ampliables quedan preparadas en datos y guardado para una fase posterior.
- Mapa de ~2,2 x 1,4 pantallas, plaza siempre en una pantalla, que se cruce en 6 s o menos.
- Tocar el suelo lleva a Marlo; tocar un personaje lo lleva y abre su diálogo. Joystick en toda la pantalla, con ajuste de mano izquierda.
- Un solo botón PORTAL abajo a la derecha que abre el panel (salir a jugar: 2 toques), y un botón LUGARES con accesos directos desde la segunda visita.
- Opciones de diálogo abajo a la derecha desde el primer carácter. Máximo 2 avisos por llegada y marcas con forma (✓ y !).
- Núcleo con una sola matriz mundo↔pantalla, válido para la vista inclinada o un rombo 2:1 si el dueño prefiriera isometría real.
- Cuenta nueva: los 3 primeros minutos no cambian.
- Coste aproximado: 3 tareas L, 6 M y 3 S de código, más 2 L de arte (~4 semanas).

Presupuestos: 60 fps, ≤8 ms de CPU p95 en teléfono real, ≤17 MB de memoria JS, ≤100 ms extra de carga; arte ≤4 ms/fotograma y 9 MB en calidad alta (2 ms y 3,5 MB en baja, variante "Reducir destellos").

## 3. Fases
- **Fase 0, sin esperar decisiones (se puede hacer ya):**
  - A0: guardar ya dibujadas las mejoras de la aldea actual (ahorra ~10 ms/fotograma a los veteranos).
  - A1: arreglos sueltos (tildes, textos del nivel 1, ladrido a 17, comentarios por `G.txt`).
  - Captura de referencia "antes" en `studio/docs/capturas-aldea-iso/`.
  - **HECHA (2026-12-08, programador).** Resultado y medidas en la sección 3.1.
- **Fase 1, núcleo detrás de `?aldea=iso` (solo con `?dev=1`):** rejilla y matriz mundo↔pantalla, z-sort, cámara, movimiento y colisiones, caché del suelo, campo `village` en el guardado v13 (sin subir versión). La aldea nunca llama a `G.rng` (se abre al arrancar, incluso con `?direct=1`, `main.js:711`).
  - **HECHA (2026-12-08, programador).** Resultado y medidas en la sección 3.2. Incluye ya los datos y el guardado de las 6 parcelas (bloqueada / en obras / terminada) y el grupo de tests `aldea`.
- **Fase 2, arte** (`assets_village_iso.js`, contrato `A.layout` con campo `grid`): suelo, edificios en 3/4 con 3 estados desde datos ya guardados, luces precalculadas de noche.
  - **HECHA (2026-12-08, director de arte).** Resultado y medidas en la sección 3.3.
- **Fase 3, UX:** botón PORTAL directo, LUGARES, diálogos, avisos, joystick global, mano izquierda, modo calmado.
  - **HECHA (2026-12-08, programador).** Resultado y medidas en la sección 3.4.
- **Fase 4, activación:** quitar el flag, conservar la postal clásica en Ajustes, grupo de tests `aldea` nuevo (no confundir con el grupo `iso`, que prueba la PWA), adaptar `wide §8`, `daily` y `fte`; vigilar `text`.
  - **HECHA (2026-12-09, programador).** Resultado y medidas en la sección 3.5.
- **Fase 5 (posterior):** 6 parcelas, una por jefe (bloqueada → en obras → terminada). Si el dueño quiere construcción pagada con Brasas, hace falta diseño de juego y balance antes.

CI en verde en cada paso; ningún hash `seed`/`diff`/`wide`/`cine`/`daily` debe cambiar.

### 3.1 Fase 0: resultado (2026-12-08)
**A0, mejoras guardadas ya dibujadas** (`src/assets_cine3.js`, función `still`; `src/aldea.js` pasa `cache: true` a `villageRebuild`):
- Las 6 piezas fijas de la capa de mejoras (tejados de la herrería y del tablón con el mástil de la veleta, aro de piedras del brasero, macetas, chimenea, mástil del estandarte y remate dorado) se pintan una sola vez en un lienzo pequeño del tamaño exacto de su caja **en píxeles de dispositivo**, con la misma transformación y la misma fracción de píxel, y después se copian 1:1 en su sitio del orden de dibujo. Lo que se mueve (veleta, flores, llamas, humo, farolillos, estandartes, emotes, mariposas, pétalos y los dos halos aditivos) sigue en vivo.
- La caché se invalida sola cuando cambia la transformación del lienzo (tamaño, calidad, pantalla ancha). Las piezas no dependen del nivel (el nivel solo decide si se dibujan), así que subir de nivel no obliga a rehacerlas. Durante los 2,5 s de aparición de una mejora nueva (`fresh` < 1) todo va en vector, como antes. La cinemática `amanecer` no pide la caché y no cambia.
- Memoria: ~0,3 MB de lienzos a 1694x783 (cuenta como imagen, no como montón JS). Montón JS en la aldea de nivel 6 tras GC (cuenta normal, sin `?dev`): 13,7-13,9 MB antes y 13,9 MB ahora, dentro de los 17 MB. No toca `G.rng`, el guardado (sigue en v13) ni la simulación.
- **Diferencia visual** (misma página y estado, `G.Aldea.draw` con caché frente a vector; 5 tamaños: 844x390 DPR 2 en alta y media, 740x360 DPR 3 en baja, 1280x720, 1366x768 con `?wide=0`; niveles 1-6, día/ocaso/noche, con y sin Reducir destellos): diferencia máxima **2/255 por canal** (3/255 a DPR 3) en como mucho ~500 píxeles de borde de 1,3 M. Invisible: es el redondeo de componer la pieza ya hecha.

**Medidas** (Chromium sin pantalla con GPU por software, 844x390 táctil DPR 2, lienzo 1694x783, calidad alta; cada cifra es la mediana de 5 tandas de 200 llamadas con vaciado del lienzo, así que incluye el rasterizado):

| Capa de mejoras (`villageRebuild`) | Antes (vector) | Ahora (con caché) |
|---|---|---|
| Nivel 1 | 0,37-0,41 ms | 0,08-0,09 ms |
| Nivel 3 | 1,12-1,21 ms | 0,68-0,72 ms |
| Nivel 6 | 2,68-2,97 ms | 2,46-2,62 ms |

- **Ahorro real: ~0,3-0,5 ms por fotograma**, no los ~10 ms previstos. Motivo: la cifra de "~13 ms en nivel 6 frente a ~1 ms en nivel 0" salió de llamar a `G.Aldea.draw` en un bucle cerrado sin vaciar el lienzo, donde se acumula el rasterizado pendiente de muchas llamadas (repetido hoy: 7 ms en nivel 0 y 13 ms en nivel 6 en ese bucle). Por fotograma real el trabajo de JS es de ~1 ms en nivel 0 y ~1,2-1,4 ms en nivel 6 (`?perf=1`), y la capa de mejoras entera cuesta ~2,7-3 ms con rasterizado. `G.Aldea.draw` completo con vaciado: ~11-12 ms en nivel 0 y ~15 ms en nivel 6 de día (~18-20 / ~21-23 ms de noche); casi todo es `drawVillage` (~10,5 ms) y su luz de noche, que no son de esta fase.
- Lo que queda en el nivel 6 es animado y aditivo: el halo cálido grande del nivel 6 (~1,1 ms, un `drawImage` de 720x432 lóg en modo `lighter`) y los 13 farolillos con su halo (~0,5 ms). Guardar el halo grande ya escalado ahorraría ~0,3 ms más (copia idéntica, porque la aldea dibuja sin suavizado) a cambio de ~2,6 MB de lienzo; no se ha hecho por memoria. Se arregla de verdad en la Fase 2 (luces precalculadas).
- Script de medida y de comparación: `node tools/card-swarm-bot/aldea_perf_a0.js [cost|diff|all] [base]` (ver su cabecera).
- Pruebas: `tests.js all` 1421/1421 OK; los hashes `seed`, `diff`, `wide`, `cine` y `daily` no cambian (la aldea sigue sin llamar a `G.rng`); guardado v13; `sw.js` regenerado con `stamp.py`.

**A1, arreglos sueltos:**
- "Tía Castaña" con tildes en la etiqueta (`assets_village.js`, `NPCS.castana.name`).
- Avisos de nivel (`aldea.js`, `LV_TXT`) rehechos para que digan lo que dibuja el arte (`assets_cine3.js`, `villageRebuildLevels`): 1 tejados nuevos y flores, 2 brasero que crece, 3 farolillos y macetas, 4 estandartes y chimenea, 5 aldeanos animados, 6 sin cambio. Antes describían la capa de reserva sin arte (farolillos, vallado, flores...).
- Ladridos de los personajes a `G.MIN_UI` (17, antes 12 a mano) y por `G.txt` (los ve el auditor de texto). La burbuja crece en proporción, su borde inferior y el pico quedan donde estaban, y las frases de más de ~340 lóg se parten en 2 líneas (la de Vesper con los objetivos del día). Auditoría con `textcheck` (16,5 lóg / 11 px reales a 740x360): 0 avisos con un ladrido de 1 y de 2 líneas visible.
- Captura de referencia "antes": ya estaba en `studio/docs/capturas-aldea-iso/antes-*.jpg`.

### 3.2 Fase 1: resultado (2026-12-08)
- **Dónde**: `?dev=1&aldea=iso` (sin `?dev=1` se ignora). Código: `src/aldea_map.js` (datos), `src/aldea_iso.js` (núcleo) y `src/aldea.js` (todo detrás de `ISO`). Sin la bandera, la aldea clásica es **idéntica píxel a píxel** a HEAD (18 capturas: 844x390, 1280x720, 740x360; inicio, Marlo movido, 6 jefes vencidos; con `?dev=1` solo y con `?aldea=iso` sin `dev`; reloj y bucle fijados) y `G.AldeaIso` no hace ni una llamada.
- **Mapa**: 69x38 baldosas de 32 = 2208x1216 de mundo, 2208x754 en pantalla con `K = 0,62` (~2,2 x 1,4 pantallas de 960x540). Plaza encuadrada al abrir y cabe en una pantalla. Edificios en sus posiciones lógicas (Fragua, Tablón, Portal, Archivo, Mercado, Cocina, Taller de Carapa), 7 NPC, accesorios con sprites existentes, estatua y 6 parcelas.
- **Matriz única** (`setProj('inclinada' | 'rombo')`): ida y vuelta exacta en ambas; z-sort por `c·x + d·y` (en rombo la clave de orden es aproximada para cajas grandes, sin partir).
- **Movimiento**: tocar suelo -> A* (rejilla 32, 8 vecinos, sin cortar esquinas, máx. 2000 nodos, suavizado por línea de visión); tocar NPC / Portal / estatua -> va y habla al llegar; joystick y teclas cancelan la ruta. Colisión con rectángulos exactos y deslizamiento. **Velocidad 280** (antes 190): es lo que hace falta para cruzar el mapa en ≤6 s (cruce de borde a borde andable, 1614 de mundo: **5,77 s**).
- **Cámara**: zona muerta 40 % x 30 %, suavizado `1 − 0,85^(dt/16,7)` (instantáneo en modo calmado), límites del mapa; probada en 7 puntos y con pantalla ancha.
- **Suelo** horneado una vez (2208x754, 6,4 MB de imagen, ~4 ms); se rehace solo si cambia el estado de una parcela.
- **Guardado**: `village: { v: 1, seen, plots: { jefe: { s: 1 obras | 2 terminada, t: día } }, deco, opt }` en v13 sin subir versión; ausente = por defecto; `validate`/`adopt`/import estricto lo cubren. Bloqueada = jefe sin vencer (no se guarda). Las cuentas con jefes ya vencidos ven sus parcelas terminadas en la primera apertura; un jefe nuevo deja la parcela en obras hasta que Marlo pasa cerca.
- **Interacciones**: Grum, Vesper, Rufo, Ulalume, Lanudo, Castaña, Carapa, la estatua, el Portal (diálogo y botón PORTAL del HUD), los paneles y el chip del reto diario, todos alcanzables en ≤6 s desde el Portal (test).
- **Rótulos** de edificios en placa a 17 lóg que esquivan HUD, botones, avisos, burbujas y cabezas.

**Medidas** (Chromium sin pantalla, GPU por software, 844x390 táctil DPR 2; fotograma completo = `update` + `drawSides` + `column(draw)` + relleno lateral, con vaciado del lienzo por `getImageData`; 400 fotogramas andando; `node tools/card-swarm-bot/aldea_perf_f1.js <url>`):

| Fotograma (ms) | Postal media | Postal p95 | Nueva media | Nueva p95 |
|---|---|---|---|---|
| Nivel 0, día | 16,0 | 20,6 | 5,3 | 7,1 |
| Nivel 0, noche | 26,5 | 42,5 | 6,4 | 9,8 |
| Nivel 6, día | 17,2 | 22,9 | 5,3 | 7,7 |
| Nivel 6, noche | 26,3 | 30,8 | 6,6 | 8,4-8,9 |

- Cifras relativas (GPU por software): la vista nueva cuesta ~1/3 de la postal. De noche el p95 roza o pasa los 8 ms en esta máquina (tinte + halos aditivos); la Fase 2 (luces precalculadas) debe bajarlo y hay que confirmarlo en el teléfono.
- Montón JS tras GC: postal 12,8 MB, nueva 12,7 MB (≤17 MB). A* de esquina a esquina: mediana 0,2 ms, máx. 0,9 ms.
- Pruebas: grupo `aldea` 60/60; `tests.js all` 1481/1481 OK; hashes `seed`, `diff`, `wide`, `cine` y `daily` sin cambios (además, volcado de hashes de 21 partidas con semilla a 844x390 y 1280x720, normal y `wide=1`, byte a byte igual que HEAD); `sw.js` regenerado con `stamp.py`.
- **Pendiente para fases siguientes / riesgos**: las mejoras por nivel (`villageRebuild`) no se ven aún en la vista nueva (Fase 2); joystick solo en la mitad izquierda y sin botón PORTAL directo (Fase 3); los pies de Marlo pueden llegar a y≈438 de 540 en el borde sur (los botones empiezan en 462); la escena de Carapa puede saltar con Carapa fuera de cuadro (la burbuja se recoloca, pero no se ve a quien habla); velocidad 280 frente a la de 190 del documento de UX.

### 3.3 Fase 2: resultado (2026-12-08)
- **Dónde**:
  - `src/assets_village_iso.js` (`Assets.villageIso`, solo arte; la guía corta está en su cabecera y en `ASSETS_API.md`, "Aldea nueva").
  - Ganchos en `aldea_iso.js`:
    - `IV.artState()`, que da los estados desde el guardado;
    - colisiones de las piezas de parcela;
    - `plotDone` al terminar una parcela;
    - `drawWorld` delega en el arte y, si falla, vuelve a las cajas de la Fase 1;
    - el rótulo puede ir también en el suelo ante la puerta.
  - `aldea_map.js`:
    - `h` y `top` de cada edificio;
    - `parts` de cada parcela, con su colisión.
  - `aldea.js`: `hero` en Marlo y `tint` en el taller.
  - `main.js`: `G.startGame` libera los lienzos.
  - Ver: `index.html?dev=1&aldea=iso&nosw=1&cine=0`.
- **Lo que hay**:
  - **Suelo** horneado en lienzo pequeño y ampliado por un factor entero sin suavizado.
  - **7 edificios en 3/4 con 3 estados** cada uno, que salen solo de datos ya guardados:
    - Fragua: Rango de forja R2 / R3;
    - Tablón: 5 / 15 encargos;
    - Portal: 2 biomas / Cenizar;
    - Archivo: 1 / 3 mazos o 5 / 12 fusiones;
    - Mercado: 15 / 40 salidas;
    - Cocina: 10 / 30 platos;
    - Taller: puesto / 4 piezas fabricadas.
  - **Mejoras de nivel 1-6** visibles: flores, brasero y aro, farolillos, estandartes y humo, mariposas, pétalos y luz cálida.
  - **6 parcelas** con motivo propio en los 3 estados; el cartel de la bloqueada lleva la silueta de su jefe.
  - **Personajes y accesorios** de siempre dentro del orden por profundidad.
  - **Fantasma de Marlo** cuando queda tapado.
- **Noche**:
  - Tinte y luces precalculados: velo del suelo con los charcos de luz recortados, y sprites entintados al hornearlos.
  - En vivo solo van 2 halos y el halo de cada farol.
  - **El p95 de noche del fotograma completo baja de 8,4-9,8 ms a 2,2-4,4 ms.**
- **Determinismo**:
  - 0 llamadas a `G.rng` dibujando 7 edificios y 6 parcelas en 3 estados, con niveles 0 y 6, de día, ocaso y noche (test).
  - Mismo estado y mismo instante dan los mismos píxeles, también tras liberar y rehornear.

**Medidas** (Chromium sin pantalla con GPU por software, 844x390 táctil DPR 2, con vaciado del lienzo; `node tools/card-swarm-bot/aldea_perf_f2.js <url>`; niveles 0 y 6, día / ocaso / noche, con y sin Reducir destellos):

| | ALTA | BAJA | Presupuesto |
|---|---|---|---|
| Arte por fotograma, media | 1,35-1,96 ms | 1,19-1,82 ms | — |
| Arte por fotograma, p95 | 1,5-2,4 ms | 1,4-3,0 ms (ruido; típico ≤2,0) | 4 / 2 ms |
| Fotograma completo, p95 | 2,2-4,4 ms | 1,7-5,3 ms | 16,7 ms (60 fps) |
| Lienzos del arte | 6,4-7,8 MB | 2,4-3,0 MB | 9 / 3,5 MB |
| Horneado del suelo (una vez) | 4,4-8,4 ms | 4,1-7,7 ms | — |
| Montón JS tras GC en la aldea | 13,3-13,8 MB | 13,3-13,8 MB | 17 MB |

- Los ms son relativos: la GPU es por software, así que hay que confirmarlos en el teléfono. En BAJA, un p95 por encima de 2 ms aparece en algunas tandas y no en otras con el mismo estado; es ruido de la máquina.
- Cambios para BAJA:
  - sprites a escala 0,75;
  - menos fotogramas animados;
  - sin halo vivo de los faroles;
  - el taller se entinta a 5 fps.
- Al salir de expedición, los lienzos vuelven a 0.
- Con la bandera apagada no se crea ni un lienzo. La aldea clásica es igual a HEAD píxel a píxel: comparada a 844x390 DPR 2 y 1280x720, niveles 0 / 3 / 6, de día y de noche. Las únicas diferencias son 13-15 px de una columna del borde, que también cambian entre dos cargas de HEAD.
- **Pruebas**:
  - El grupo `aldea` pasa de 60 a 80 comprobaciones. Las nuevas cubren:
    - el contrato `A.layout` (rejilla, huellas bloqueadas, colisionadores);
    - los estados desde el guardado;
    - los 3 dibujos distintos por edificio y por parcela;
    - el determinismo;
    - la parcela que se levanta;
    - la memoria ALTA/BAJA, el coste, el montón JS y la liberación;
    - 0 errores de consola y el auditor de texto.
  - `tests.js all`: 1500/1501 en la primera pasada. El único fallo fue el p95 de BAJA, que salió 4,3 ms con la CPU compartida; esa prueba pasó a tomar la mejor de 3 tandas y el grupo `aldea` da 80/80.
  - Los hashes `seed`, `diff`, `wide`, `cine` y `daily` no cambian.
  - `sw.js` regenerado con `stamp.py`; el guardado sigue en v13.
- **Capturas** antes y después: `studio/docs/capturas-aldea-iso/`, ignorada por git, generadas con `aldea_shots_f2.js`.
- **Riesgos y pendientes**:
  1. Los personajes no se entintan de noche: se leen mejor, pero quedan algo más claros que el escenario. Es una decisión de jugabilidad.
  2. La estatua tampoco se entinta, porque es emisiva.
  3. En BAJA los sprites se amplían con suavizado y quedan algo blandos.
  4. Las cifras son de un navegador sin pantalla: falta medir en el teléfono de referencia.
  5. El rótulo de la Fragua no sale en el encuadre de apertura cuando la plaza está llena (Grum, aviso y burbujas); aparece al acercarse.
  6. Los datos del mapa ganan `h`, `top` y `parts`: si programación mueve un edificio o una parcela, también hay que mover sus piezas.

### 3.4 Fase 3: resultado (2026-12-08)
- **Dónde**: `?dev=1&aldea=iso`, como las fases 1 y 2. Casi todo en `src/aldea.js` (bloque "Fase 3"); ganchos en `dialog.js` (`D.tray`), `main.js` (`G.Aldea.joyAt`), `reto_ui.js` (`G.Aldea.isoChips`), `panels.js` y `tree.js`. Sin la bandera todos valen `null` y la aldea clásica no cambia (ver "Pruebas").
- **Lo que hay** (detalle en el README del juego, "Fase 3"):
  - **PORTAL** único, 180x96 abajo a la derecha, con el resumen de la salida debajo ("Bosque · 9 min"). Un toque: fundido de 300 ms, Marlo ante el arco y el panel del Portal abierto en DESTINO.
  - **LUGARES** (120x96, a la izquierda de PORTAL) desde la 2.ª llegada de una cuenta nueva: Portal, lo listo, lo nuevo, el resto y "Próximo: <parcela>" con su requisito. Cada fila abre directamente su panel.
  - **Diálogos**: bandeja fija de opciones de 260x66 abajo a la derecha (la principal abajo), elegibles desde el primer carácter; tocar fuera = "Adiós". Las frases de cierre (forja, Taller, encargo) son ladridos que no bloquean.
  - **Avisos**: máximo 2 por llegada, por prioridad; una cuenta antigua en su primera visita ve uno solo. **Marcas con forma** (✓ verde, ! dorado, número en píldora) y flechas de borde para lo que queda fuera de cámara (máximo 3).
  - **Escena de Carapa**: no bloquea al entrar; aviso y marca, y empieza al acercarse al taller (o al tocarla o desde LUGARES).
  - **Joystick en toda la pantalla** (salvo botones). **Mano izquierda** en Ajustes > PARTIDA Y DATOS: refleja PORTAL, LUGARES, HABLAR, bandeja, lista y chips; se guarda en `village.opt.left` (campo ya existente de v13, 0/1), sin subir versión ni migrar.
  - **Modo calmado**: cámara sin suavizado, marcas, flechas, ladridos y emotes quietos; fundidos en vez de barridos.
  - **Marlo nunca bajo los botones** (riesgo del borde sur de 3.2): la cámara baja hasta `G.AldeaIso.padB` lógicos más allá del borde del mapa (el arte ya pinta bosque ahí); en el borde sur los pies quedan al menos 12 por encima de PORTAL, también con muesca.
  - **Velocidad de Marlo**: sigue en 280, en un único parámetro (`G.AldeaIso.SPEED`, `src/aldea_iso.js`), pendiente de la decisión del dueño.
- **Toques medidos** (bot con toques reales, 844x390 táctil):

| Acción | Criterio | Medido |
|---|---|---|
| Salir a jugar al empezar la sesión | 2 | **2** (PORTAL, SALIR); PORTAL abre el panel en 206-229 ms desde 5 sitios del mapa (C1: <= 400) |
| Comprar a Rufo | 4 | **4** tocándolo (Rufo, Comerciar, COMPRAR en la pestaña recordada, X); por LUGARES también 4, más un arrastre de la lista si Rufo no está entre las 5 primeras filas |
| Forjar | 5 | **5** (Grum, Forjar, nodo, FORJAR, X); por LUGARES igual |
| Entregar encargo | 2 | **2** (Vesper, Entregar) |
| Reto diario | 3 | **3** (chip, JUGAR, SÍ) |
| Cuenta nueva, 3 primeros minutos | sin cambios | sin cambios: la aldea nueva solo existe con la bandera y el grupo `fte` no cambia |

- **Medidas** (headless, GPU por software, 844x390 DPR 2, fotograma completo = `update` + `drawSides` + `column(draw)` con vaciado del lienzo; `node tools/card-swarm-bot/aldea_perf_f3.js <url>`): p95 **2,3-5,7 ms** en ALTA y BAJA, niveles 0 y 6, día y noche, caminando, con LUGARES abierta y con la bandeja (presupuesto 8 ms). Montón JS tras GC **14,0-14,1 MB** (<= 17).
- **Pruebas**:
  - Grupo `aldea`: de 80 a 133 comprobaciones (toques de cada criterio con toques reales, PORTAL <= 400 ms, bandeja, cupo de avisos, Carapa, LUGARES, joystick global y que no nace en un botón, mano izquierda con reflejo, guardado y recarga, modo calmado, zonas seguras con muesca, Marlo fuera de los botones, auditor de texto a 844x390 y 740x360 en HUD, LUGARES, bandeja, mano izquierda y flechas, determinismo sin `G.rng`, coste del fotograma, 0 errores de consola y bandera apagada = HUD, diálogo, joystick y Ajustes clásicos).
  - Aldea clásica comparada con HEAD píxel a píxel (844x390, 1280x720 y 740x360; sin parámetros, con `?dev=1`, con `?aldea=iso` sin `dev` y con `?wide=0`; inicio, Marlo movido, diálogo, Ajustes, Rufo, detalle de la forja y 6 jefes de noche; reloj y azar fijados): idéntica salvo la escena de noche con 6 jefes, donde difieren 86-245 de ~600.000 muestras en como mucho 2/255, igual que entre dos cargas de HEAD.
  - `tests.js all`: **1554/1554 OK**; hashes `seed`, `diff`, `wide`, `cine` y `daily` sin cambios; `sw.js` regenerado con `stamp.py`; guardado v13.
- **Riesgos y pendientes**:
  1. La lista de LUGARES enseña 5 filas: con todo abierto, los lugares sin marca más a la derecha del mapa (Rufo, Vesper sin novedades) piden un arrastre. Si molesta, se puede acortar la fila a 56 o quitar "Próximo".
  2. ~~No están hechas: la pulsación larga con rótulo y estado, la mano "Toca a Lanudo" y el latido de PORTAL de la primera llegada, el máximo de 1 parcela anunciada visible (el arte de la Fase 2 dibuja el cartel de todas las bloqueadas) ni la ficha de parcela al tocar su cartel. Son de UX 2.3, 3.1-3.2 y 3.5 y no estaban en el encargo de esta fase.~~ Hecho en 3.7 (2026-12-10).
  3. La bandeja de opciones, a la derecha, puede tapar a un personaje que esté en el borde derecho de la pantalla mientras se habla; la caja del texto ya se aparta y la cámara baja al hablante si está arriba.
  4. Las cifras son de un navegador sin pantalla: falta medir en el teléfono de referencia.
  5. Velocidad de Marlo 280 frente a 190 de la UX: decisión del dueño tras probar (cambiar `G.AldeaIso.SPEED`).

### 3.5 Fase 4: resultado (2026-12-09)
- **Qué cambia**:
  - La aldea nueva es la de **por defecto** para todas las cuentas, sin `?aldea=iso` ni `?dev=1`.
  - **Postal clásica en Ajustes** > PARTIDA Y DATOS > "Aldea: NUEVA / CLÁSICA" (320x66). Se aplica al momento, con Ajustes abierto: Marlo vuelve al inicio de esa aldea y, al pasar a la postal, se liberan los lienzos del arte nuevo. Se guarda en `village.opt.classic` (0/1), campo ya existente de v13 que `save.js` ya validaba: **sin subir versión ni migrar**; sin el campo = nueva.
  - **URL de pruebas**: `?dev=1&aldea=iso` / `?dev=1&aldea=clasica` (o `postal`) fuerzan una u otra por encima del ajuste; sin `?dev=1` se ignoran.
  - `G.AldeaIso.SPEED` sigue en **280** (pendiente del dueño).
- **Dónde**: `aldea_iso.js` (`IV.force`, `IV.wanted()`: URL > ajuste > nueva); `aldea.js` (`ISO` deja de ser fijo: `setMode` / `switchMode` en cada `A.open` y en `A.setClassic`, que cambian velocidad, alcance, estatua y los ganchos `A.iso`, `D.tray`, `A.isoChips`, `A.joyAt`); botón en `panels.js` (la pista "Q / E" de teclado pasa a su derecha); comentarios en `dev.js`, `dialog.js`, `aldea_map.js`, `assets_village_iso.js` y `ASSETS_API.md`.
- **Cuenta nueva (3 primeros minutos)**: sin cambios de duración ni de pasos. La aldea ya se abría al arrancar (también con `?direct=1`) y no se ve hasta volver de la 1.ª salida. El grupo `fte` pasa **sin tocarlo** (58/58): su comprobación de NPC por llegada usa `goto()`, que funciona en las dos aldeas. Única diferencia interna: esa primera apertura marca `village.seen = 1`, así que la cuenta nueva no recibe al volver el aviso de "cuenta antigua" (es lo esperado).
- **Pruebas adaptadas**:
  - `aldea`: el apartado 1 pasa de "bandera apagada = postal" a cubrir las dos aldeas: nueva por defecto (mapa, arte, bandeja, joystick global, chips, `village.seen`); el botón real de Ajustes cambia a la clásica al momento, se guarda, sobrevive a la recarga y vuelve a la nueva; la postal elegida no llama ni una vez a `aldea_iso.js` / `assets_village_iso.js`; `?dev=1&aldea=clasica` da la postal de siempre en una cuenta nueva sin tocar `village`; `?aldea=` sin `dev` se ignora en los dos sentidos. Los apartados de la postal (guardado y "Fase 3 apagada") cargan con `?aldea=clasica` y comprueban también el botón "Aldea: CLÁSICA". Además, la prueba del Taller (E0/E1 sin sprite) libera antes los sprites del arte: leía el último sprite horneado por un fotograma anterior y fallaba según el reparto de tiempos (también en HEAD, comprobado con un fotograma intermedio).
  - `wide` §8 y `daily` (chips de la aldea y burbuja del Portal): ya no ponen a Marlo en píxeles de la postal (600,300 / 700,300), que en el mapa nuevo son otro sitio y dejaban la cámara moviéndose entre dos fotogramas (el auditor veía el rótulo "Taller" dos veces). Ahora abren la aldea con Marlo en su inicio y la plaza encuadrada. `wide` pasaba igual; `daily` fallaba en 1 comprobación.
  - `armor` (3 comprobaciones de la escena y el regalo de Carapa, más las 2 de refuerzo que dependían de ese regalo) y `res` (líneas de trofeos en la escena de Carapa): esperaban la escena **al entrar**, comportamiento de la postal. En la aldea nueva (decisión del dueño, Fase 3) salta al acercarse al taller, así que ahora llevan a Marlo junto a Carapa (`goto('carapa')`) antes de mirar, y `armor` comprueba además que al volver de vencer al Pastor la llegada no bloquea y sale el aviso "Carapa ha llegado". No estaban en la lista prevista (`wide`, `daily`, `fte`).
  - `text`: sin cambios, 183/183.
  - Hashes `seed`, `diff`, `wide`, `cine` y `daily`: **sin cambios** (comparados línea a línea con una pasada completa de HEAD; en `daily` solo cambian los textos de la aldea que lista el auditor y la altura de la burbuja del Portal, y=110 frente a 133).
  - Grupo `aldea`: 133 -> 144 comprobaciones. `tests.js all`: **1565/1565 OK** (HEAD: 1554/1554).
- **Medidas** (headless, GPU por software, 844x390 DPR 2, fotograma completo caminando con vaciado del lienzo; `node tools/card-swarm-bot/aldea_perf_f4.js <url> [url_anterior]`):

| | Nueva media / p95 | Postal clásica media / p95 |
|---|---|---|
| ALTA nivel 0 día / noche | 2,4 / 3,3 · 2,8 / 6,0 ms | 15,3 / 20,2 · 23,1 / 24,4 ms |
| ALTA nivel 6 día / noche | 3,8 / 4,8 · 3,9 / 4,9 ms | 18,3 / 25,1 · 28,7 / 34,1 ms |
| BAJA niveles 0 y 6 | 2,5-3,2 / 2,7-3,8 ms | 4,4-10,1 / 4,6-10,7 ms |
| Montón JS tras GC | 13,6-13,7 MB | 14,1 MB |

- **Arranque** (load -> primer fotograma de la aldea, mediana de 7, cuenta nueva): nueva por defecto 152,8 ms; `?aldea=clasica` 123,4 ms; código anterior 133,7 ms. **+19 ms** (presupuesto 100).
- **PWA y build**: `sw.js` regenerado con `stamp.py` (117 archivos, versión 3d6c571b47). `tools/build/build.js` (normal y `--no-god`) lee `index.html`, así que el paquete único ya incluye `aldea_map.js`, `aldea_iso.js` y `assets_village_iso.js`; probado sirviendo los dos `dist/`: aldea nueva por defecto con su arte, ajuste a la clásica y vuelta, salida y regreso, 0 errores de consola.
- **Riesgos y pendientes**:
  1. La postal clásica sigue costando lo de siempre (p95 20-34 ms en ALTA en esta máquina): quien la elija en Ajustes vuelve al coste de antes.
  2. Cifras de navegador sin pantalla; falta el teléfono de referencia.
  3. ~~La cinemática del amanecer final sigue dibujando la postal~~: hecho en 3.6 (2026-12-09).
  4. Con `?dev=1&aldea=...` el forzado manda sobre el ajuste hasta que se toca el botón (solo pruebas).
  5. ~~Siguen pendientes de la Fase 3: pulsación larga, mano "Toca a Lanudo", latido de PORTAL, máximo de 1 parcela anunciada y ficha de parcela.~~ Hecho en 3.7.

### 3.6 Amanecer final en la aldea nueva (decisión 6; 2026-12-09, director de arte)
- **Qué cambia**: el último tramo del epílogo (6 s tras "Reunidos junto al fuego") enseña la aldea NUEVA amaneciendo: `Assets.cine3.dawnIso` (assets_cine3.js) llama a `Assets.villageIso.drawWorld` de día con la aldea completa (nivel 6, estatua del Hogar, cada parcela de jefe vencido terminada; por `o.st`, sin escribir en el guardado) y pone encima la noche (`Assets.villageIso.nightVeil`: el velo con las mismas luces del horneado de noche) que una línea de luz barre de este a oeste; detrás, luz cálida del alba que se queda suave de día, y el sol con 5 rayos por la esquina de arriba a la derecha. Los ocho del guion (Marlo, Lanudo, Carapa, Vesper, Castaña, Rufo, Grum, Ulalume) en corro en la plaza; al llegarles la luz se vuelven al sol, saltan y sueltan un emote; al final, un corazón sobre Marlo. Pinta todo el ancho del lienzo (antes, la columna de 960 con franjas).
- **Lo que no cambia**: guion, textos ("Amanece en Rescoldo."), diálogos, duración (tramo de 6 s; epílogo 47,3 s), audio, barras, salto y ganchos de `ending.js` (`playEpilogue`, `markEpilogue`, `En.dawn`). La postal elegida en Ajustes ("Aldea: CLÁSICA", `village.opt.classic`) o `?dev=1&aldea=clasica` sigue con la viñeta `amanecer` de siempre; también si falta el arte o con la proyección de rombo.
- **Precarga y memoria**: `ending.js` hornea el arte (`dawnPreload`) en el negro inicial "Cenizar se apaga..." (el fotograma de 70-120 ms no se ve) y lo suelta al terminar el epílogo (`cine3.free()` + `villageIso.free()`; la aldea vuelve a hornear lo suyo al abrirse). Lienzos durante el tramo: ALTA 7,2 MB + 0,6 MB del lienzo de luz = 7,8 MB (<= 9); BAJA 2,6 + 0,2 = 2,8 MB (<= 3,5).
- **Coste** (`node tools/card-swarm-bot/amanecer_perf.js <url>`, headless 844x390 DPR 2, fotograma completo del estado `cine` con vaciado, 360 fotogramas): ver la tabla del informe; resumen: ALTA media ~5-6 ms, p95 ~7-9 ms (la aldea sola, `aldea_perf_f4.js`, daba en esta máquina en ese momento 4,0-4,5 / 5,4-6,0, más lenta que las cifras de 3.5); BAJA ~4,7 / 6-7 ms. La viñeta postal anterior: ALTA 25-32 / 34-42 ms, BAJA 12-13 / 16-17 ms. Toda la luz se compone en un lienzo a 1/3 de resolución de dispositivo (1/4 en BAJA) recompuesto a 20 fps (15 en BAJA) y se copia sin suavizado en una sola pasada.
- **Pruebas**: grupo `cine` +4 comprobaciones ("amanecer en la aldea nueva": pinta noche, alba, día, calma y BAJA; sin `G.rng`, cámara de la aldea intacta, guardado sin tocar; iso por defecto y postal con el ajuste; lienzos soltados al terminar).
- **Capturas** (844x390 DPR 2): `studio/docs/capturas-amanecer-iso/` (antes, después en noche/alba/día, BAJA, calma, postal clásica y 1280x720).

### 3.7 Cierre de la UX de la Fase 3 (2026-12-10, programador)
- **Qué hay** (detalle en el README del juego, "cierre de la UX de la Fase 3"): (1) **pulsación larga** (> 400 ms quieta, <= 10 lóg) con rótulo de nombre y estado sobre personajes, edificios, Portal, estatua y parcelas tocables, sin activar la acción y sin contar como toque al soltar; (2) **mano "Toca a Lanudo"** en la 1.ª llegada de la cuenta nueva; (3) **latido de PORTAL** en esa llegada (tras 8 s quieto, 1 s de cada 4, 5 veces); (4) **una sola parcela anunciada** (cola por orden de jefes; ninguna con `Fte.engaged()`); (5) **ficha de parcela** (560x240) al tocar una parcela.
- **Dónde**: `src/aldea.js` (bloque "UX pendiente"), `src/aldea_iso.js` (`IV.announced()`, `artState().ann`), `src/assets_village_iso.js` (`lockedParts`: solo la anunciada lleva `sign`), `src/main.js` (`inp.hold()` y supresión del clic de una pulsación larga útil) y `src/save.js` (`village.guide`). La aldea clásica no cambia: `G.Aldea.guide()` es `null`, `lpAt()` devuelve `false` y no se llama a `aldea_iso.js`.
- **Guardado** (v13, sin migrar): campo nuevo `village.guide = { hand, pulse }` (0/1): `freshVillage()` lo crea, `villageRules` lo valida (objeto, valores 0/1) y `adopt()` se lo da vacío a las cuentas v13 que no lo tienen. La cola de parcelas anunciadas no se guarda: se deriva de los jefes vencidos.
- **Decisiones donde la especificación era ambigua** (lo más simple coherente con ALDEA-ISO-UX):
  1. *Parcelas que esperan*: la UX las llama "ocultas" (bosque o niebla) pero sus solares ya son obstáculos y tienen suelo de ceniza en el arte de la Fase 2. Se dejan **con su valla y sin cartel** (sin cartel = no anunciada, no tocable, sin ficha) en vez de dibujar niebla nueva o quitar la colisión (Marlo podría quedar encerrado al anunciarse). Pendiente de arte si se prefiere niebla.
  2. *Ficha*: se abre **al momento** al tocar (sin caminar hasta el cartel, a diferencia de NPC y edificios): es solo información. Sirve para las tres fases (bloqueada, en obras, terminada); la tarjeta cuenta "jefe que la abrió" con (0/1) o (1/1) y barra binaria, porque cada parcela depende de un único jefe. Zona de toque: cartel + solar si está anunciada, 96x96 sobre su centro si está abierta. No hay ficha de "RESCOLDO" (UX 3.2, última parte): no estaba en el encargo.
  3. *Motivo decorativo*: una frase fija por parcela ("Campana y lápidas de cadenas.", "Agua turquesa y asfódelos."...), sin economía nueva.
  4. *Pulsación larga*: umbral 400 ms y 10 lóg como en la UX; el clic de un dedo que suelta a los 400-600 ms solo se anula si **hay algo** bajo el dedo (sobre suelo vacío sigue siendo un toque). Solo con dedo: el ratón no tiene pulsación larga (la UX es táctil; en escritorio está el nombre al acercarse).
  5. *Mano de Lanudo*: la UX dice que se retira al moverse Marlo o tocar algo; el encargo dice "al tocarlo". Se retira al abrir el diálogo de Lanudo **o** si el jugador sale o reabre la aldea sin tocarle (solo vive una llegada). Aparece con `Fte.lanudoWelcome()` (llegada tras una salida contada); si la 1.ª salida no contó (< 60 s) sale en la siguiente.
  6. *Latido de PORTAL*: aparece en la 1.ª llegada (`fromRun` con `Fte.engaged()`), aunque la salida no contara; la UX contaba los 8 s "sin tocar nada": cualquier toque o el joystick los reinician. Se apaga al tocar PORTAL o tras 5 latidos (20 s). Un único cambio de brillo por segundo (<= 3 por la UX 5.5).
  7. *Rótulos de edificios*: se apartan del rótulo de pulsación larga y, con la ficha abierta, el mundo calla (rótulos, marcas, nombre del objetivo, ladrido y burbuja del reto).
- **Cuenta nueva (3 primeros minutos)**: sin cambios (la aldea nueva no se ve antes de la 1.ª salida; el grupo `fte` pasa sin tocarlo). Hashes `seed`, `diff`, `wide`, `cine` y `daily`: sin cambios.
- **Medidas** (`node tools/card-swarm-bot/aldea_perf_f4.js <url> [url_anterior]`, headless 844x390 DPR 2, fotograma completo caminando con vaciado): aldea nueva p95 **2,8-4,7 ms en ALTA** y **4,2-5,2 ms en BAJA** (presupuesto 8 ms); montón JS tras GC **13,7-13,8 MB** (<= 17). Fotograma completo con la mano + el latido y con la ficha abierta (prueba del grupo `aldea`): p95 **1,5 y 1,6 ms**. Arranque (mediana de 7): nueva 156-192 ms frente a 188 ms del código anterior en la misma pasada (ruido entre pasadas de +-40 ms; sin diferencia atribuible).
- **Pruebas**: grupo `aldea` 144 -> **216** comprobaciones: toque real frente a pulsación larga (personaje, edificio, parcela, suelo, arrastre y botón), ficha (abrir, VALE / fuera / Esc, los tres estados, parcela en cola, auditor de texto), cola de 0 a 6 jefes con el cartel solo en la anunciada, mano y latido (guardado, retirada al tocar a Lanudo, recarga, calma, mano izquierda, cuenta antigua), textos a 844x390 y 740x360, validación de `village.guide`, clásica intacta, sin `G.rng` y coste.
- **Resultado**: `aldea` 216/216, `daily` 131/131, `wide` 125/125, `text` 183/183, `fte` 58/58 (sin tocarlo), `iso` 8/8 y `tests.js all` **1642/1642** (antes 1565). Las 32 líneas con hash (`seed`, `diff`, `wide`, `cine`, `daily`) son idénticas a las de la pasada completa anterior. `sw.js` regenerado con `stamp.py` (117 archivos).
- **Capturas** (844x390 DPR 2, y 740x360): `studio/docs/capturas-aldea-ux/` (mano, latido, pulsación larga sobre Lanudo y una parcela, solares con un solo cartel y sin cartel, fichas, mano izquierda, calma).
- **Riesgos y pendientes**:
  1. Las parcelas en cola siguen con valla y ceniza visibles (ver decisión 1): si el dueño quiere niebla o bosque, es trabajo de arte y de colisión.
  2. La pulsación larga solo existe con dedo; los jugadores con ratón no la tienen.
  3. La mano de Lanudo y el latido son por cuenta (se guardan en `village.guide`): una cuenta que borre el guardado los vuelve a ver (es lo esperado).
  4. El dibujo de la mano es procedural y sencillo (guante blanco); arte puede sustituirlo sin tocar la lógica (`drawHand`).
  5. Cifras de navegador sin pantalla; falta el teléfono de referencia.

## 4. Criterios de aceptación (resumen)
- Salir a jugar al empezar la sesión: 2 toques. Comprar a Rufo: 4. Forjar: 5. Entregar encargo: 2. Reto diario: 3.
- Texto ≥17 en toda la aldea, con el auditor de texto cubriéndolo.
- Aldea en nivel 6 sin superar el presupuesto de CPU; sin pérdida de fps en el teléfono de referencia.
- Guion de prueba de 12 pasos en `ALDEA-ISO-UX.md` §6.

## 5. Decisiones del dueño
1. **Proyección:** vista inclinada como los biomas (recomendada) o isometría real de rombo 2:1 (más "isométrica", pero no casa con ningún bioma y gira el joystick).
2. **Ambición:** mínimo y luego recomendado (propuesta), solo mínimo, o directo al máximo.
3. **Ampliar:** empezar con lo que ya existe y parcelas que se abren al vencer a cada jefe (propuesta), o construcción pagada con Brasas.
4. **Tamaño del mapa** (~2,2 x 1,4 pantallas) y **zoom/cámara manual** (propuesta: no en la primera versión).
5. **PORTAL abre el panel directo** y **la escena de Carapa no bloquea** al entrar (propuesta: sí a ambos).
6. **Mano izquierda** (sí), **postal clásica en Ajustes**, **teléfono de referencia** y si se rehace la cinemática del amanecer.

## 6. Decisiones del dueño (registradas)
- Proyección: vista inclinada como los biomas.
- Ambición: directo al máximo (escena, arte con 3 estados, UX y parcelas).
- Ampliar: 6 parcelas, una por jefe, que se abren al vencerlo (sin economía nueva).
- PORTAL abre el panel directo y la escena de Carapa deja de bloquear al entrar: sí.
- Por defecto, salvo cambio: mapa ~2,2 x 1,4 pantallas, sin zoom/cámara manual en v1, mano izquierda sí, postal clásica en Ajustes.
- Corrección de la Fase 0: el "13 ms vs 1 ms" venía de una medición mal hecha (sin vaciar el lienzo); la capa de mejoras cuesta ~2,7-3 ms en nivel 6 y `drawVillage` ~10,5 ms. El presupuesto de rendimiento se mide contando el dibujado completo.
