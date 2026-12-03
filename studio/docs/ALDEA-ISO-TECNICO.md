# Aldea isométrica (Rescoldo): análisis y plan técnico

Estado: ANÁLISIS Y PLAN, sin código. Autor: programador. Fecha: 2026-12-03.
Encargo del dueño: "la aldea debería ser más isométrica (como los biomas) y que se pueda explorar o ampliar".
Ámbito: `games/card-swarm/` (Swarm Hand Fusión, guardado v13). Referencias `archivo:línea` sobre `games/card-swarm/src/` salvo que se diga otra cosa.

---

## 0. Resumen en 6 líneas

1. Hoy la aldea es una **postal lateral fija de 960x540**: cielo, colinas, edificios de frente y una franja caminable de 920x200. No hay cámara, ni rejilla, ni mundo más allá de la pantalla.
2. Los biomas **no son isométricos de rombo**: son un suelo cenital prerrenderizado con sprites de pie (vista 3/4) y cámara que sigue a Marlo; existe además una "vista inclinada" opcional (`?view=iso`, `src/view.js`) que aplasta el suelo con `scale(1, 0.62)`. "Como los biomas" significa, técnicamente, **suelo visto desde arriba + cámara**.
3. Propongo un núcleo **independiente de la proyección** (matriz afín 2x2 mundo→pantalla): la misma lógica sirve para isométrica 2:1 (rombo) o para la vista inclinada de los biomas. Cuál de las dos es una decisión de arte (pregunta 1).
4. **Recomiendo la opción intermedia**: escena isométrica con cámara que sigue a Marlo, joystick y "toca para ir", mapa algo mayor que la pantalla y mejoras por nivel como datos del mapa. Las parcelas ampliables quedan como fase posterior, ya preparadas en datos y guardado.
5. El guardado **no necesita subir de v13**: `save.js` conserva claves desconocidas y `adopt()` rellena las que faltan. Subir a v14 rompería 7 aserciones de `tests.js` que comprueban `v === 13`.
6. Si la aldea no llama nunca a `G.rng`, **no cambia ningún hash** de `seed`, `diff`, `wide` ni `cine`. Eso sí, `G.Aldea.open()` corre en el arranque incluso con `?direct=1` (`main.js:711`), así que esta regla es obligatoria.

---

## 1. Cómo funciona hoy la aldea

### 1.1 Estado y bucle
- `G.state === 'aldea'` es la pantalla principal (`main.js:358`). Cada paso fijo llama a `G.Aldea.update(dt)` dentro de `G.column` (`main.js:506-507`). El dibujo hace `A.drawSides` → `G.column(A.draw)` → `sideFill` si hace falta → joystick → barra de sistema (`main.js:602`).
- `G.column` (`main.js:342-351`) traslada el contexto `G.OX` y fija `G.W = 960` mientras dura la llamada. Por eso toda la aldea usa **coordenadas literales de 960x540**. Con pantalla ancha (G.W 1110-1200) las franjas laterales llevan un decorado **en espejo** (`assets_village.js:935`, `A.drawSides` en `aldea.js:610-614`).
- Apertura: `A.open(fromRun)` (`aldea.js:59-92`) cierra paneles y diálogos, guarda, coloca a Marlo (inicio, último sitio o junto al Portal tras una salida) y encola avisos (FTE, Esencia, Carapa, Grum, mejora de nivel, logros, reto diario).

### 1.2 Mapa, datos y render
- Los datos del mapa están en `Assets.VILLAGE` (`assets_village.js:815-822`): `walk` {x 20, y 290, w 920, h 200}, `spots` (inicio, regreso, hoguera, Portal...), `npcs` (`:768`), 54 `props` con ancla abajo-centro y clave `sort` (`:777-803`), 26 `colliders` derivados de `col` (`:805`) y 8 `LIGHTS` (`:812-813`). Si falta el arte, se usa `FALLBACK` (`aldea.js:12-19`, `layout()` en `:29-34`).
- `Assets.drawVillage` (`assets_village.js:961-1001`) pinta el cielo (`vil_sky`, 3 fotogramas de 960x540 mezclados según la hora), nubes y suelo (`vil_ground`, una sola imagen de 960x540). Luego mete props, NPC y "actores" en una lista, la ordena por `y` (`:982`) y la dibuja. Encima van el humo, las luciérnagas y la luz (`drawVillageLight`, `:865`): un velo a media resolución (480x270) con huecos `destination-out` por cada luz y brillos aditivos. Cada fotograma se crean de nuevo todos los `createRadialGradient`.
- `aldea.js` añade capas con **coordenadas fijas de pantalla**: el taller de Carapa como actor en (262, 452) (`:464-469`, `assets_armor.js:173,428`), el brasero o estatua en (790, 505) (`:39`, `:485-495`), las mejoras por nivel 1-6 (`:498-527`, o `Assets.cine3.villageRebuild`, `assets_cine3.js:472`, que es "overlay sobre drawVillage, coords 960x540"), los cosméticos de la racha alrededor de la hoguera en (480, 390) (`reto_ui.js:400-411`), las marcas "!", los emotes, los ladridos, el HUD y los botones.
- Hay un fallback de rectángulos sin arte (`aldea.js:436-446`).
- El reloj de animación es `Date.now()` (`aldea.js:530`). La aldea **no** usa `G.rng`.

### 1.3 Marlo: movimiento y colisiones
- Velocidad de 170 px/s, alcance de interacción de 56 px y medio ancho de pies de 7 (`aldea.js:10`).
- `move(dt)` (`:306-319`) lee WASD/flechas y el joystick `inp.joy` (normalizado), y mueve por ejes separados (primero x, luego y) con `blocked()`.
- `blocked(x, y)` (`:292-305`) prueba, en este orden, el rectángulo `walk`, los colliders del mapa, los del taller de Carapa, la base de la estatua y una caja de 30x18 alrededor de cada NPC visible.
- El joystick es flotante y nace en la mitad izquierda del lienzo (`main.js:276-281`, `295`), solo si `A.joyOK()` (`aldea.js:617`). Un toque corto (<18 px, <600 ms) genera `Mouse0` al soltar (`main.js:319`). **No existe "toca para ir"**.

### 1.4 Interacción
- `ints()` (`:46-51`) devuelve los NPC visibles (filtrados por `G.Fte.npcVisible`, `:27`), el Portal y la estatua. `target()` (`:52-56`) elige el más cercano a menos de 56 px.
- E/Enter o el botón HABLAR (96x96, `:322-326`) llaman a `talk(it)` (`:250-286`). Esa función abre burbujas con `G.Dialog.say(who, líneas, opciones)`, y las opciones abren paneles con `openPanel(name)` (`:288`). El Portal abre su panel directamente (`:253`). Tab o el botón PORTAL hacen un fundido y teletransportan ante el Portal (`:103-107`).
- `who(it)` (`:151`) pasa la **posición en pantalla** del hablante (y - 96) al diálogo, y `dialog.js:32-35` coloca la caja con esa x/y. Lo mismo hacen ladridos (`:380-390`), emotes (`:393-407`), marcas y nombres (`:553-580`) y la burbuja del reto sobre el Portal (`reto_ui.js:354-370`): todos asumen que **mundo = pantalla**.

### 1.5 Paneles
- `panels.js` es independiente del mapa: cada panel se dibuja en la columna de 960 y solo llama a `G.Aldea.openPanel/open/setPanel/fromMenu/applySettings/onCooked` (`panels.js:67, 864, 951-996, 1103`). Con el panel abierto la aldea no se mueve (`aldea.js:341-344`). **Los paneles no hay que tocarlos** en ninguna de las opciones.

### 1.6 Guardado
- La aldea **no guarda posición ni mapa**. El nivel de aldea (0-6) se deriva de `bossKills`/`endingSeen` (`aldea.js:42`). Solo escribe contadores en `flags` (`chat_*`, `told_*`, `smithMet`...: `:152-153`, `:198`, `:248`).
- `save.js`: `VERSION = 13` (`:31`), `fresh()` (`:37-54`), `clean()` copia **todas** las claves (con límites: profundidad 8, listas de 64, 1000 claves, textos de 200, `:108-129`; 512 KB en total, `:74`), `adopt()` rellena las claves ausentes desde `fresh()` (`:464-470`), `migrate()` encadena v1→v13 (`:336-414`) y hace una copia `.vN` antes de migrar (`:442`). `serialize` es `JSON.stringify` del objeto entero (`:104`). Una versión antigua del juego, por tanto, **conserva** un campo nuevo que no entiende.

### 1.7 Lo que hoy cuesta (medido para este documento)
Chromium sin pantalla (GPU por software), 844x390 táctil con DPR 2 (G.W 1168, lienzo 1694x783), cuenta `?all=1`, Marlo caminando en círculo 6 s con `?perf=1`. Script: `/tmp/claude-0/-home-user-Game/ac8df0e6-87e6-5837-9d6a-fa8dcc4300ed/scratchpad/aldea_perf.js`.

| Métrica | Valor | Nota |
|---|---|---|
| Memoria JS (usedJSHeapSize) | 15,3 MB | El plan maestro decía 14,5 MB; coincide |
| Mapas de bits de sprites (todos, estimado w·h·4·fotogramas) | ~47 MB, 2004 fotogramas | Fuera del heap JS. Se rasterizan **todos al cargar** (`assets.js:225-238`, `SCALE = 2`) |
| De ellos, aldea (`vil_*`, `npc_*`, retratos, UI) | 13,2 MB, 164 fotogramas | `vil_sky` 5,9 MB y `vil_ground` 2,0 MB |
| CPU por fotograma en la aldea (update + draw) | media 6,3 ms, p95 19 ms | Relativo: GPU por software |
| `drawVillage` de día / de noche (microprueba) | 25 / 48 ms | La noche cuesta ~2x por los degradados de luz. Solo sirve como comparación relativa |
| Evento `load` | ~4,3 s sin pantalla | 1,8 s en el equipo del plan maestro |

---

## 2. Arquitectura propuesta

### 2.1 Módulos (nombres orientativos)
| Archivo | Contenido |
|---|---|
| `src/aldea.js` (se queda) | Lógica: NPC, diálogos, `talk`, ladridos, emotes, HUD, botones, apertura. Deja de dibujar el mapa y de decidir colisiones: llama a la vista |
| `src/aldea_view.js` (nuevo) | Proyección, cámara, colisiones de rejilla, ruta (A*), orden de dibujo, caché de suelo, luces |
| `src/aldea_map.js` (nuevo) | Datos del mapa: rejilla, edificios con huella, puntos de interacción, props con `lv` mínimo, parcelas |
| `src/assets_village_iso.js` (nuevo, arte) | Losetas, edificios y props isométricos, registrados de forma **perezosa** (ver 2.10) |

`assets_village.js` y `Assets.drawVillage` **no se borran**: los usa la cinemática del amanecer (`assets_cine3.js:396-415`). Mientras dure la migración, además, la postal es el modo por defecto.

### 2.2 Mundo, rejilla y proyección
- **Mundo**: coordenadas continuas `(u, v)` en losetas (float). La rejilla es `W x H` losetas con un byte de banderas por loseta (caminable, bloqueada, agua/decorado, parcela n). Un `Uint8Array` de 40x40 ocupa 1,6 KB.
- **Proyección afín única**: `sx = a·u + b·v + ox`, `sy = c·u + d·v + oy - z`, con inversa por determinante. Toda la conversión pasa por dos funciones, `V.toScreen(u, v, z)` y `V.toWorld(sx, sy)`, que restan y suman la cámara.

| Modo | a, b, c, d | Uso |
|---|---|---|
| Isométrica 2:1 (rombo) | 32, -32, 16, 16 (loseta 64x32 lógicos) | "Isométrica" literal; los edificios se redibujan en ángulo |
| Inclinada (como `?view=iso` de los biomas) | T, 0, 0, T·0,62 | Coherente con el combate; reutiliza los edificios de frente actuales |
| Postal (compatibilidad) | 1, 0, 0, 1 en px | El modo de hoy expresado con el mismo núcleo (paso M0) |

- El selector táctil (toque → loseta) es `toWorld` más `floor`. En 2:1, para saber si el toque cae sobre un edificio se usa la caja en pantalla del sprite y luego la huella.

### 2.3 Orden de dibujo (z-sort)
- **Capa de suelo** (losetas, caminos, hierba, sombras planas de los edificios), horneada en caché (2.10). No se ordena.
- **Capa de pie**: edificios, props, NPC, Marlo y aldeanos. Clave = profundidad del punto de los pies, `u + v` en 2:1 o `v` en la inclinada.
- Los edificios con huella de varias losetas son el caso difícil. Regla: las huellas son **rectángulos de rejilla no caminables**, de modo que Marlo nunca está "dentro". Para un actor A y un edificio B cuyas cajas en pantalla se solapan, A va delante si `A.u >= B.u1` o `A.v >= B.v1` (prueba exacta para huellas rectangulares en 2:1). Si no, va detrás.
- Coste: los ~60 objetos estáticos se ordenan **una vez** al hornear (orden topológico). Por fotograma solo se insertan los ~10 dinámicos (Marlo y NPC) con la prueba anterior contra los estáticos visibles. Antes de ordenar se descarta todo lo que queda fuera de la cámara.
- Las **capas por encima** (humo, luciérnagas, luz, marcas "!", nombres, ladridos, emotes, diálogo, HUD) se dibujan en pantalla con `toScreen`, como ahora pero proyectadas.

### 2.4 Cámara
- `cam = { x, y }` en píxeles de pantalla del mundo proyectado. Sigue a Marlo con **zona muerta** (~120x60 lógicos), suavizado exponencial (`k ≈ 1 - e^(-dt/120ms)`) y redondeo a píxel entero al dibujar. Se limita a la caja proyectada del mapa más un margen.
- El ancho visible es el **lienzo entero** (`G.W`, de 960 a 1200). La aldea iso deja de usar `G.column` para el mundo, y con ello desaparecen el espejo lateral (`drawVillageSides`) y `sideFill`. El HUD sigue anclado con `G.colAnchor()`/`G.anchor()`.
- Con un diálogo abierto, la cámara se desliza un momento para encuadrar al hablante y luego **queda congelada**, de modo que la caja de `dialog.js` (en coordenadas de pantalla) sigue siendo válida.
- Opción mínima: la cámara está fija (mapa del tamaño de la pantalla) y el núcleo es el mismo.
- La cámara no es la de combate (`G.cam` / `G.simCam`, `main.js:332-337`) y no las toca, así que la simulación queda aislada.

### 2.5 Movimiento del jugador
- **Joystick y teclado**: el vector de pantalla `(jx, jy)` se convierte a mundo con la inversa de la matriz y se escala para que la **velocidad percibida en pantalla** siga siendo de ~170 lógicos/s. "Arriba" en el joystick mueve hacia arriba en la pantalla. Con teclado, W sube en pantalla (en 2:1 es la diagonal del mundo).
- **Toca para ir**: un `Mouse0` en el mundo (que no caiga en HUD, chips ni botones) fija un destino. Sobre un NPC, edificio o el Portal, el destino es su **loseta de interacción** y al llegar se ejecuta `talk()` (configurable). La ruta es **A\*** en la rejilla de 8 vecinos sin cortar esquinas, con tope de 2000 nodos expandidos (<1 ms en 40x40), y se suaviza con línea de visión. Cualquier entrada de joystick o teclado cancela la ruta. Se marca el destino con un anillo en el suelo.
- El toque corto ya existe en la mitad izquierda aunque allí nazca el joystick (`main.js:295, 319`), así que el toque para ir funciona en toda la pantalla sin tocar `main.js`.

### 2.6 Colisiones
- **Rejilla** para lo estático (huellas de edificios, vallas, agua, bordes y parcelas cerradas) y **círculo** de radio 0,22 losetas para Marlo, resuelto por ejes separados como hoy (`aldea.js:315-317`) para que se deslice por las paredes.
- Los NPC son círculos de 0,3 losetas que bloquean igual que hoy (`:303`).
- Los colliders de hoy (rectángulos en px) se convierten a celdas al cargar el mapa. En el modo postal (M0) se siguen usando tal cual.

### 2.7 Interacción con edificios y NPC
- Cada interactuable tiene `pos` (pies, mundo), `door` (loseta de interacción) y `range` (1,4 losetas, el equivalente a los 56 px actuales). `ints()`/`target()` siguen igual pero miden en mundo.
- `who(it)` pasa la posición **ya proyectada** a `dialog.js`, y lo mismo hacen ladridos, emotes, marcas, nombres y la burbuja del Portal (`reto_ui.js:354`, que recibe el punto proyectado en lugar de `Lay.spots.portal`). Si el Portal está fuera de pantalla, la burbuja se ancla al borde con una flecha.
- `A.goto(id)` y `A.talk(id)` (`aldea.js:622-623`) **conservan su contrato**: `goto` pone a Marlo en la loseta de interacción, dentro del alcance. Las pruebas que los usan siguen valiendo.
- Las capas con coordenadas fijas pasan a **datos del mapa**: mejoras por nivel como props con `lv` mínimo (sustituye a `drawUpgrades`, `aldea.js:498-527`, y a `villageRebuild` en la aldea), brasero o estatua como prop con condición, cosméticos de la racha como props con condición `streak >= n` y el taller de Carapa como edificio. Si hace falta, el taller se puede pintar con un adaptador: `translate(destino - (262, 452))` y llamar a `Assets.drawWorkshop`.

### 2.8 Parcelas desbloqueables (opción máxima)
- Una **parcela** es un rectángulo de rejilla con estado `cerrada → disponible → construida(nivel)`. Mientras está cerrada sus celdas no son caminables y se dibuja vallada, con un cartel legible de 17 px.
- **Qué la desbloquea**: progreso derivado (jefes vencidos, como el nivel de aldea) más, opcionalmente, un coste en Brasas o partes. El coste lo decide balance-designer. El estado **derivable** no se guarda; solo se guardan las **decisiones** del jugador (qué edificio, qué variante, decoración).
- Cada edificio de parcela es un interactuable nuevo que abre un panel existente o uno pequeño nuevo en `panels.js`. Esto encaja con "ampliar" sin crear sistemas nuevos de economía hasta que el diseño los pida.

### 2.9 Datos de ampliación en el guardado (v13 sin subir versión)
- **Campo nuevo** en `fresh()`:
  `village: { v: 1, plots: {}, deco: {}, opt: {} }`
  donde `plots` es `id → { b: 'id_edificio', lv: 1, t: dia }`, `deco` es `'u,v' → 'id_prop'` (máx. ~200), y `opt` guarda las preferencias de la aldea (por ejemplo `tap: 1`).
- Hay que añadir `'village'` a la lista de objetos de `adopt()` (`save.js:468`) para que un valor corrupto se sustituya, y validar rangos en `rules()` (ids conocidos, `lv` de 0 a 5 y como máximo 64 parcelas). Se usan **mapas y no listas**, por el límite de 64 elementos por lista de `clean()`.
- **Compatibilidad**: una cuenta v13 sin el campo lo recibe por `adopt()`. Si el jugador vuelve a una versión anterior del juego, esta conserva `village` porque `clean` copia las claves desconocidas y `serialize` escribe el objeto entero. El dato interno `village.v` permite migrar el subcampo sin tocar `VERSION`.
- **Cuándo sí habría que subir a v14**: solo si cambia el significado de un campo existente, por ejemplo si el nivel de aldea dejara de derivarse de `bossKills`. En ese caso: `VERSION = 14`, un paso `if (d.v === 13)` en `migrate()` (la copia `.v13` sale sola, `:442`), y actualizar las aserciones `v === 13` de `tests.js` (líneas 505, 518, 611, 1037, 1038, 1375 y 1627). **No lo recomiendo**.
- La posición de Marlo **no** se guarda (hoy tampoco). Al abrir se usan los `spots`.

### 2.10 Caché y atlas de sprites procedurales
- **Hoy**: `addV` rasteriza todos los fotogramas al cargar (`assets.js:233-238`) a `SCALE = 2`. Ya hay ~13 MB de aldea en mapas de bits.
- **Suelo horneado**: la capa de suelo se pinta **una vez** en lienzos de trozo (chunk) de 512x512 lógicos a 1x, con suavizado, igual que hoy se pinta `vil_ground`. Un mapa núcleo de ~28x28 losetas 2:1 mide unos 1800x900 lógicos, es decir 2 trozos de alto por 4 de ancho y ~6,5 MB, frente a los 7,9 MB de `vil_sky` + `vil_ground` que dejan de usarse. Con mapas mayores se usa un **LRU de 12 trozos** como máximo, horneando uno por fotograma (≤ 4 ms cada uno) y empezando por los cercanos a la cámara. Se re-hornea al cambiar de nivel o de parcela.
- **Losetas**: un atlas de 10-16 variantes de 64x32 (a `SCALE` 2, ~0,3 MB) solo se usa para hornear, nunca por fotograma.
- **Registro perezoso**: se añade `addLazyV(name, ...)` en `assets.js`, que guarda la función y rasteriza en el primer `sprite()`. Los sprites iso se registran así, de modo que con `?aldea=postal` (o mientras la bandera esté apagada) cuestan **0 bytes y 0 ms**. Los edificios de parcelas cerradas o de niveles no alcanzados tampoco se rasterizan.
- **Luz**: se sustituyen los `createRadialGradient` por luz con **un sprite de luz prerrenderizado** (un único lienzo de 128x128) dibujado con `drawImage` escalado. El velo sigue a media resolución (a un cuarto en calidad baja) y solo procesa las luces visibles. Así se ataca el x2 de la noche medido en 1.7.
- Límites de iOS Safari: ningún lienzo debe pasar de 4096 px de lado ni de 16 Mpx, y la suma de lienzos se vigila (2.4 / 4).

### 2.11 Reglas que no se negocian
1. La aldea **no llama nunca a `G.rng`**. El ruido se hace con `rrand(semilla)` propio (como `assets_village.js:898`) o con un hash de `(u, v)`.
2. La aldea no toca `G.cam`, `G.simCam`, `G.Proj` ni nada de la simulación.
3. Los textos de la aldea respetan `G.minFont = 17` (`main.js:599`) y las zonas seguras.
4. Todo archivo nuevo de `src/` entra en el precache: hay que ejecutar `python3 tools/card-swarm-pwa/stamp.py`. El grupo de pruebas `iso` (que en realidad prueba la PWA, `tests.js:35-60`) falla si falta.

---

## 3. Tres opciones de alcance

Costes: S ≈ medio día, M ≈ 1-2 días, L ≈ 3-5 días de un agente. "Arte" son tareas del art-director o del tools-engineer.

### Opción A — Mínima: re-skin isométrico de la pantalla fija
Se mantienen la pantalla fija de 960x540, la misma lógica y las mismas colisiones en px. Se quitan cielo y horizonte, se pinta un suelo visto desde arriba (rombos o inclinado) y se recolocan y redibujan los edificios en ángulo alto.

| Tarea | Coste |
|---|---|
| Arte: suelo iso de la plaza, edificios (forja, tablón, carpa, archivo, Portal, carro, taller) en ángulo alto | L (arte) |
| `VILLAGE`: nuevas posiciones, `walk` como polígono (rombo) y colliders | M |
| Recolocar capas con coordenadas fijas: mejoras 1-6, `villageRebuild`, brasero/estatua, racha, luces, humo | M |
| Franjas laterales de pantalla ancha con el nuevo estilo | S |
| Pruebas: capturas, solapes de texto y que los niveles 0-6 dibujan sin error | S |

- **Riesgo**: bajo en código, medio en arte. No cumple "explorar ni ampliar". El caminable en rombo con colisiones de rectángulos queda raro en las esquinas.
- **Pruebas**: casi nada. `wide` (burbuja del Portal en la columna: hay que mover el punto `pos 600,300` si cambia el caminable), `text` (`kbdOnly 'aldea'` y solapes), `cine` (`G.Aldea.draw` en niveles 0-6, `tests.js:1130`). `fte`/`daily`/`armor` siguen valiendo con `goto`. **Ningún hash cambia.**

### Opción B — Recomendada: escena isométrica con cámara y movimiento
Todo lo de la sección 2 salvo las parcelas. Mapa núcleo de ~28x28 losetas (unas 1,7 pantallas de ancho y 1,6 de alto), cámara que sigue a Marlo, joystick mapeado, toca para ir con A\*, interacción por loseta, mejoras por nivel como datos y suelo horneado.

| Tarea | Coste |
|---|---|
| M0: núcleo `aldea_view.js` con proyección identidad (postal) y `aldea.js` pasando por `toScreen`/`toWorld`, sin cambio visible | M |
| Formato de mapa (`aldea_map.js`): rejilla, huellas, puertas, props con `lv`, luces, spots | M |
| Render: suelo horneado en trozos, orden de dibujo (2.3) y descarte fuera de cámara | L |
| Cámara con zona muerta, encuadre de diálogo y límites | S |
| Entrada: joystick y teclado mapeados, toca para ir con A\*, marca de destino y cancelación | M |
| Colisiones de rejilla + círculo y NPC | S |
| Capas proyectadas: `who`, ladridos, emotes, marcas, nombres, burbuja del Portal (`reto_ui.js`) y racha | M |
| Luz nueva (sprite de luz, solo luces visibles, calidad baja) | M |
| Mejoras 1-6, estatua/brasero y taller de Carapa como datos/actores | M |
| Arte: losetas, edificios iso y props (registro perezoso) | L (arte) |
| Pruebas: grupo nuevo `aldea`, adaptar `wide`/`daily`/`fte`/`text`, bot de rendimiento de la aldea | M |
| Documentación: `README.md`, `ASSETS_API.md` (contrato de la aldea iso) y este documento | S |

- **Riesgos**: (1) coste de arte y coherencia de estilo; (2) fricción: más camino hasta el Portal, que se mitiga conservando el botón PORTAL/Tab, el toque para ir y un mapa núcleo pequeño (cruzarlo ≤ 6 s); (3) rendimiento nocturno en móviles flojos; (4) solapes de etiquetas flotantes en `text`; (5) capas antiguas con coordenadas fijas que se olviden (lista completa en 1.2).
- **Pruebas que hay que adaptar**:
  - `wide` §8 (`tests.js:2293-2300`): pone `G.Aldea.pos.x = 600; y = 300` y exige que la burbuja esté en x de 0 a 960 de la columna. Con cámara hay que usar `goto('portal')` y medir la zona segura del lienzo, no de la columna.
  - `daily` (`tests.js:2601, 2701`) y `fte` (`:2021`): asignan `pos.x/y` en px antiguos. Hay que pasarlos a `goto()` o a coordenadas de mundo.
  - `text` (`:1330`): `kbdOnly(pg, 'aldea')` sigue igual. Las etiquetas nuevas deben medir ≥ 17 px y no solaparse.
  - `armor` (`:592-593`): sigue valiendo si `goto` mantiene el contrato.
  - `cine` (`:1101, 1130`): dibujar los niveles 0-6 sin error. También en iso.
  - `res` (`:2877, 2954`): sin cambios (escena de Carapa por `update`).
  - Los grupos que pidió el CEO **`ui`, `touch` y `flow` no se ven afectados**: prueban el HUD de combate con `?direct=1`; `flow` solo comprueba que sin `direct` se abre la aldea. Las pruebas táctiles de la aldea (joystick mapeado, toca para ir, HABLAR) van al grupo nuevo `aldea` o se añaden a `touch`.
- **Hashes**: ninguno debe cambiar. Habría que vigilar estos si se rompe la regla 2.11.1:
  - `seed`: 18 escenarios más el de 99 (`tests.js:795-810`).
  - `diff`: GOLD `114209734, 4015489566, 1778485474` y, con `?open=0&pk1=60&xp2=0`, `3569930420, 1065409925, 1194979460` (`tests.js:898-923`).
  - `wide` §2 y §7: la simulación debe dar el mismo resultado con distintos anchos.
  - `cine`: hash idéntico con `?cine=0` y `?cine=1`, `:1041-1056` y `:1170-1193`.

### Opción C — Máxima: aldea ampliable con parcelas
Todo lo de B más parcelas (2.8), el campo `village` en el guardado (2.9), un panel de "obras" y, opcionalmente, colocar decoración.

| Tarea | Coste |
|---|---|
| Todo lo de la opción B | (B) |
| Diseño de parcelas, edificios y desbloqueos (game-designer) y costes (balance-designer) | M + M |
| Guardado: `village` en `fresh/adopt/rules` y pruebas de ida y vuelta, importación estricta, vuelta a versión anterior y fixture v13 (`tests.js:1689+`) | M |
| Estado de las parcelas (cerrada / disponible / construida), re-horneado, valla y cartel | M |
| Panel de obras (`panels.js`) o diálogo de Grum/Lanudo para construir | M |
| Animación y aviso de construcción y nivel de parcela | S |
| Arte de cada edificio de parcela (3-4) con variantes de nivel | L (arte) |
| Modo de colocar decoración (opcional) | L |

- **Riesgos**: todos los de B, más la **economía** (un sumidero nuevo de Brasas cambia los grupos `balance`/`kit` y la calibración: `tools/card-swarm-bot/calib/`), el guardado (datos del jugador que ya no se pueden derivar) y el alcance de diseño, que todavía no existe.
- **Pruebas**: lo de B, más `save2` y los grupos que comprueban el guardado (claves nuevas, `rules`, importación). `balance` solo si hay costes. Los hashes no cambian (la aldea no entra en la simulación), salvo que un edificio dé ventajas en combate, cosa que habría que diseñar aparte.

### Comparación
| | A mínima | B recomendada | C máxima |
|---|---|---|---|
| Cumple "más isométrica" | Sí (visual) | Sí | Sí |
| Cumple "explorar" | No | Sí | Sí |
| Cumple "ampliar" | No | Preparado (datos) | Sí |
| Código | ~3 M | ~3 L + 6 M + 3 S | B + ~5 M + 1 L |
| Arte | 1 L | 2 L | 3-4 L |
| Riesgo | Bajo | Medio | Medio-alto |
| Toca el guardado | No | No | Sí (campo nuevo, v13) |
| Hashes | No | No | No |

---

## 4. Presupuestos de rendimiento, memoria y carga

### 4.1 Objetivos
| Métrica | Hoy (1.7) | Objetivo con la aldea iso | Cómo se mide |
|---|---|---|---|
| FPS objetivo | - | **60 fps** en el teléfono de referencia. Nunca por debajo de 30 sostenidos en calidad baja | `?perf=1` (overlay, `src/perf.js`) |
| CPU por fotograma (update + draw), p95 | 19 ms (software) | **≤ 8 ms** en el teléfono de referencia. En headless, ≤ 1,1x la postal de día y ≤ 1,0x la postal de noche (comparación relativa) | `__perf.summary().work`; bot nuevo |
| Intervalo entre fotogramas, p95 | - | ≤ 18 ms. Fotogramas > 33 ms: < 1 % (el horneado se reparte, uno por fotograma) | `__perf.summary().interval`, `over33` |
| Memoria JS en la aldea | 14,5-15,3 MB | **≤ 17 MB** (+2 MB para mapa, rejilla, rutas y listas) | `performance.memory` (Chrome) |
| Mapas de bits de la aldea | 13,2 MB | **≤ 13 MB netos**: se quitan `vil_sky` y `vil_ground` (7,9 MB) y entran ≤ 7,5 MB de suelo horneado y sprites iso | `Assets.memStats()` (nuevo: suma w·h·4 de lo rasterizado) |
| Carga (evento `load`) | 1,8 s (equipo del plan) | **+100 ms como máximo**. Con registro perezoso, +0 ms con la bandera apagada | `performance.getEntriesByType('navigation')`; `performance.mark` alrededor del registro de assets |
| JS añadido | aldea.js 56 KB, assets_village.js 85 KB | ≤ 60 KB de código + ≤ 90 KB de arte sin comprimir | Tamaño de archivo; `stamp.py` |
| Primera entrada a la aldea iso | - | ≤ 150 ms para hornear lo visible, repartido en ≤ 4 ms por fotograma | `performance.now()` en el horneado |
| A\* por toque | - | ≤ 1 ms | Medición en el bot |

### 4.2 Calidad adaptativa
La aldea usa los niveles de `G.Q` (`alta/media/baja`):
- **media**: sin luciérnagas fuera de cámara y velo de luz a media resolución.
- **baja**: velo a un cuarto, sin nubes de humo, props animados limitados a los visibles y animación de NPC a 8 fps.

Además, conviene medir el **reposo**: sin entrada durante 20 s, la aldea puede dibujar a 30 fps para ahorrar batería. Lo decide el performance-engineer.

### 4.3 Cómo medir
1. **Bot de rendimiento de la aldea** (`tools/card-swarm-bot/aldea_perf_bot.js`, tomando como modelo `perf_bot.js` y `tools/card-swarm-iso/perf.js`): 844x390 con DPR 2 y 3, `?perf=1&cine=0&all=1`, Marlo recorriendo un guion fijo (joystick sintético) 30 s de día y 30 s de noche, en `?aldea=postal` y `?aldea=iso` **en la misma corrida**. Informa del p95 de trabajo y de intervalo, memoria JS y `Assets.memStats()`. Solo informa, sin umbral duro, como `perf_bot.js`. La comparación relativa es lo que vale en headless.
2. **Teléfono real** (dueño o QA): abrir `?perf=1&aldea=iso&dev=1`, caminar 1 minuto de día y 1 de noche y tocar el overlay para copiar el JSON. Se repite con la postal y se comparan.
3. **Memoria de lienzos**: `Assets.memStats()` y el panel Memory de Chrome remoto. En iOS, Safari Web Inspector (pestaña Graphics/Canvas).
4. **Carga**: `performance.mark('assets-start'/'assets-end')` y `loadEventEnd`, con y sin la bandera.

---

## 5. Plan de migración incremental (sin romper lo publicado)

Reglas para todos los pasos: la postal sigue siendo el valor por defecto hasta M4. `node tools/card-swarm-bot/tests.js all` en verde. `stamp.py` si cambian archivos. Comprobar que los GOLD de `diff` no cambian. Cada cambio de `src/` lo revisa otro agente (STUDIO.md). La bandera **`?aldea=iso|postal`** se añade a `CLOSED` de `dev.js:7-15`, así que solo funciona con `?dev=1` y ningún jugador la activa por accidente. El nombre es distinto de `?view=iso`, que es la vista inclinada del combate.

| Paso | Qué entra | Visible para el jugador | Pruebas |
|---|---|---|---|
| **M0** Refactor sin cambio visible | `aldea_view.js` con proyección **identidad** (postal). `aldea.js` pasa por `toScreen/toWorld`, `blocked()` delega en la vista y `who`, marcas, ladridos y emotes usan `toScreen` | Nada (píxel a píxel igual) | Todas igual. Captura antes y después idéntica (`studio/docs/capturas-aldea-iso/antes-*.png` sirve de referencia) |
| **M1** Escena iso fija tras la bandera | `aldea_map.js` con el mapa núcleo del tamaño de una pantalla, render iso con suelo horneado y orden de dibujo, arte provisional (losetas simples y adaptadores de los sprites actuales), registro perezoso | Nada sin `?dev=1&aldea=iso` | Grupo nuevo **`aldea`**, que con `?aldea=iso` abre, camina, choca, habla con cada NPC, abre cada panel, dibuja los niveles 0-6, sin errores ni `G.rngLeaks` |
| **M2** Cámara y movimiento | Mapa núcleo completo, cámara, joystick mapeado, toca para ir con A\*, capas proyectadas, burbuja del Portal en el borde | Nada sin bandera | `aldea` amplía con toques (`tap`) y joystick por `PointerEvent` como `touch`, y prueba el contrato de `goto`. Bot de rendimiento (solo informe) |
| **M3** Arte y luz | Losetas y edificios definitivos (art-director), luz con sprite, calidad baja, mejoras 1-6 como datos | Nada sin bandera | `aldea` + `text` con `?aldea=iso` en paralelo (etiquetas ≥ 17 px) + capturas `capturas-aldea-iso/despues-*.png` |
| **M4** Cambio de valor por defecto | `iso` por defecto. `postal` se queda como reserva una o dos versiones (bandera, y quizá un ajuste si el dueño quiere) | Sí | Adaptar `wide §8`, `daily`, `fte` a `goto()`/mundo. QA en teléfono real. Revisión de cierre |
| **M5** (opción C) Parcelas | `village` en el guardado (sin subir de v13), parcelas, panel de obras, costes | Sí | `save2` (ida y vuelta, importación estricta, vuelta a versión anterior, fixture v13), `balance` si hay costes |
| **M6** Limpieza | Retirar la postal de la aldea (no de la cinemática), el fallback de rectángulos si ya no aplica y la bandera | - | Todas |

Si M1-M3 se alargan, la versión publicada no cambia: el código iso está detrás de una bandera cerrada y el arte perezoso no cuesta memoria ni carga.

---

## 6. Preguntas abiertas para el dueño

1. **¿Qué "isométrica" quieres?** (a) Rombos 2:1 clásicos (más "iso", pero hay que redibujar todos los edificios en ángulo), o (b) la misma vista cenital inclinada del combate (coherente con los biomas y más barata en arte). Propongo que el art-director enseñe una maqueta de cada una antes de M1.
2. **¿Alcance?** Recomiendo la opción B (explorar) y dejar preparada la C (ampliar) para una fase posterior. ¿Te vale, o quieres las parcelas desde el principio?
3. **¿Tamaño del mundo?** Más grande es más exploración pero más camino hasta el Portal. Propongo un núcleo que se cruce en ≤ 6 s, sin perder el botón PORTAL ni Tab.
4. **"Toca para ir"**: ¿al tocar un NPC Marlo va y **habla solo** al llegar, o solo camina y luego hay que pulsar HABLAR?
5. **Ampliar (si C)**: ¿las parcelas se abren solas con el progreso (jefes) o cuestan Brasas o partes? Si cuestan, ¿pueden dar alguna ventaja en combate, o son solo estéticas o de comodidad? Esto define si toca la economía y el balance.
6. **¿Hay que conservar la postal de siempre como opción en Ajustes**, o desaparece al terminar?
7. **¿Teléfono de referencia** para medir los 60 fps? (modelo concreto; si no, uno Android de gama media de 2022).
8. **Cinemáticas**: el amanecer final usa la aldea postal (`assets_cine3.js:396`). ¿Se queda así o se rehace en iso más adelante?

---

## Anexo: puntos del código con coordenadas fijas de 960x540 que hay que migrar
- `aldea.js:12-19` (FALLBACK), `:39` (estatua 790,505), `:322-325` (botones en la columna, se quedan), `:384` (ladrido en `p.y-132`), `:400-404` (emotes en `p.y-106`), `:436-446` (fallback), `:464-469` (taller 262,452), `:472-482`, `:485-495` (brasero), `:498-527` (mejoras), `:550` (fundido a toda la columna), `:565-578` (marcas y nombres).
- `assets_village.js:777-813` (props, colliders, luces), `:865-904` (velo a 480x270 en coordenadas de pantalla y brillo del Portal en 872,236), `:935-959` (espejo lateral), `:961-1001` (humo en 176,156 y 576,326, chispas en 100,270 y 480,376).
- `assets_armor.js:173-174, 426-435` (taller y Carapa).
- `assets_cine3.js:472-531` (`villageRebuild`, overlay de 960x540; en la aldea iso pasa a datos, en la cinemática se queda).
- `reto_ui.js:354-370` (burbuja del Portal) y `:400-411` (racha alrededor de 480,390).
- `dialog.js:32-35` (caja colocada con `who.x/y` de pantalla: basta con proyectar en `who()`).
