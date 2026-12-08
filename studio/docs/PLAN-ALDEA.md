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
- **Fase 2, arte** (`assets_village_iso.js`, contrato `A.layout` con campo `grid`): suelo, edificios en 3/4 con 3 estados desde datos ya guardados, luces precalculadas de noche.
- **Fase 3, UX:** botón PORTAL directo, LUGARES, diálogos, avisos, joystick global, mano izquierda, modo calmado.
- **Fase 4, activación:** quitar el flag, conservar la postal clásica en Ajustes, grupo de tests `aldea` nuevo (no confundir con el grupo `iso`, que prueba la PWA), adaptar `wide §8`, `daily` y `fte`; vigilar `text`.
- **Fase 5 (posterior):** 6 parcelas, una por jefe (bloqueada → en obras → terminada). Si el dueño quiere construcción pagada con Brasas, hace falta diseño de juego y balance antes.

CI en verde en cada paso; ningún hash `seed`/`diff`/`wide`/`cine` debe cambiar.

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
