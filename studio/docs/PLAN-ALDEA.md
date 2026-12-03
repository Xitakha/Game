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
- **Fase 1, núcleo detrás de `?aldea=iso` (solo con `?dev=1`):** rejilla y matriz mundo↔pantalla, z-sort, cámara, movimiento y colisiones, caché del suelo, campo `village` en el guardado v13 (sin subir versión). La aldea nunca llama a `G.rng` (se abre al arrancar, incluso con `?direct=1`, `main.js:711`).
- **Fase 2, arte** (`assets_village_iso.js`, contrato `A.layout` con campo `grid`): suelo, edificios en 3/4 con 3 estados desde datos ya guardados, luces precalculadas de noche.
- **Fase 3, UX:** botón PORTAL directo, LUGARES, diálogos, avisos, joystick global, mano izquierda, modo calmado.
- **Fase 4, activación:** quitar el flag, conservar la postal clásica en Ajustes, grupo de tests `aldea` nuevo (no confundir con el grupo `iso`, que prueba la PWA), adaptar `wide §8`, `daily` y `fte`; vigilar `text`.
- **Fase 5 (posterior):** 6 parcelas, una por jefe (bloqueada → en obras → terminada). Si el dueño quiere construcción pagada con Brasas, hace falta diseño de juego y balance antes.

CI en verde en cada paso; ningún hash `seed`/`diff`/`wide`/`cine` debe cambiar.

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
