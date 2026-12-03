# Rescoldo en vista inclinada: plan de arte de la aldea

Autor: art-director. Fecha: 2026-12-03. Estado: PLAN, sin código. Encargo del dueño: "la aldea: me gustaría algo más isométrico como tenemos los biomas, algo que se pueda explorar o ampliar".
Documentos base: `games/card-swarm/DESIGN-v3-aldea.md` (aldea original), `ASSETS_API.md` (sección "Aldea v3"), `src/view.js` (vista inclinada de los biomas), `DESIGN-v9-cinematicas.md` (aldea que mejora con los jefes).

Resumen en tres frases:
1. La aldea de hoy es una postal frontal de una sola pantalla (cielo, horizonte y fachadas). Los biomas son otra cosa: un plano de suelo visto desde arriba con baldosas de 32 px y objetos de pie, con vista inclinada opcional. Por eso parecen dos juegos distintos.
2. Propongo pasar Rescoldo a la misma proyección de los biomas (suelo de baldosas de 32 px aplastado a K = 0,62 y edificios en 3/4), con cámara que sigue a Marlo, un mapa de unas dos pantallas y parcelas que se abren con cada jefe vencido.
3. Antes hay que arreglar un problema de coste que ya existe: con los 6 jefes vencidos la aldea tarda unos 13 ms por fotograma en dibujarse, frente a 1 ms con la aldea vacía. El plan nuevo cachea todo lo estático.

---

## 1. Diagnóstico visual de la aldea actual

### 1.1 Qué se ve hoy

Capturas de referencia a 844x390 (DPR 2, Chromium de `/opt/pw-browsers`): la que ya existe en el repo, `studio/docs/capturas-movil/01-aldea-844x390.png`, y las dos de esta revisión, con nivel 0 y nivel 6 de aldea (fuera del repo por tamaño, ver `studio/docs/CAPTURAS.md`).

- **Composición frontal de "escenario de teatro".** Hay un cielo con sol y colinas que ocupa toda la mitad superior (`vil_sky`, 480x270 base, `src/assets_village.js:640-656`). El suelo empieza en una línea de horizonte en y≈180 (`vil_ground`, `assets_village.js:664-693`). Los cinco edificios (forja, tablón, carpa, archivo y portal) están alineados en fila sobre la misma línea de base, y = 308 (`assets_village.js:780-784`), y se ven de frente, sin tejado desde arriba ni cara lateral.
- **Zona caminable en franja.** Marlo solo puede andar por una banda horizontal de 920x200 px (`src/aldea.js:13` y `assets_village.js:803`). Los edificios son decorado: su colisión es un rectángulo que tapa toda la fachada (`assets_village.js:780-784`, `col: [-96,-78,192,78]`).
- **Mapa fijo de 960x540 sin cámara** (`aldea.js:3`, `DESIGN-v3-aldea.md:17` "Mapa (una pantalla 960x540, sin cámara)"). En pantalla ancha, las franjas laterales son decorado espejado (`Assets.drawVillageSides`, `assets_village.js:935`; `aldea.js:610-614`).
- **El progreso se superpone a mano.** Las mejoras por jefe (`A.level()` de 0 a 6, `aldea.js:42`) se pintan con coordenadas fijas sobre la postal: tejas, farolillos, estandartes, flores y luz (`Assets.cine3.villageRebuild`, `src/assets_cine3.js:472-530`). La capa de reserva de `aldea.js:498-527` hace lo mismo. Si la postal cambia, hay que rehacer todas esas capas.
- **Luz de ambiente** día / ocaso / noche bien resuelta: se elige por resultado y racha (`aldea.js:70`) y la pinta `Assets.drawVillageLight` con un búfer `SHADE` de 480x270 escalado y luces aditivas (`assets_village.js:862-880`). Esta parte se puede reutilizar casi entera.

### 1.2 Qué falla frente a los biomas

| # | Problema | Evidencia | Por qué importa |
|---|---|---|---|
| D1 | **Proyección distinta.** Los biomas son un plano de suelo de baldosas de 32 px (16 base x2) visto desde arriba (`src/assets.js:865-917`, relleno en `assets.js:1446`), con opción de aplastarlo a K = 0,62 (`src/view.js:11`). La aldea es un alzado frontal con horizonte. | Capturas de aldea frente a `bosque_iso` | El jugador salta de "mapa" a "decorado de teatro" cada vez que vuelve: se pierde la sensación de mundo continuo que pide el dueño. |
| D2 | **No hay nada que explorar.** Todo cabe en una pantalla y está a la vista desde el primer segundo. | `aldea.js:3`, `DESIGN-v3-aldea.md:17` | Falta curiosidad y el "¿qué habrá ahí?" que hace volver. |
| D3 | **Las mejoras no tienen sitio.** Cada mejora se dibuja encima de la postal con coordenadas fijas. Los textos de nivel no coinciden entre archivos: `aldea.js:43` dice "1 = farolillos" y `assets_cine3.js:660` dice "1 = tejados nuevos y flores". | `aldea.js:43`, `assets_cine3.js:660` | El jugador lee un aviso que no corresponde con lo que aparece. Además no se puede ampliar sin rehacer la imagen. |
| D4 | **Coste que crece con el progreso.** `villageRebuild` se redibuja en vector cada fotograma, con degradados, llamas y pétalos. | Medido: `G.Aldea.draw` = 1,0 ms en nivel 0 y unos 13 ms en nivel 6; solo la capa N4 cuesta unos 13 ms (Chromium sin GPU, 844x390, DPR 2) | En un móvil medio el jugador veterano, con la aldea completa, es el que peor fps tendrá en la pantalla donde más tiempo pasa. |
| D5 | **El HUD inferior tapa la zona de juego.** Los chips de RACHA y RETO DEL DÍA (`src/reto_ui.js:344-379`) y los botones PORTAL y HABLAR ocupan la franja y ≈ 462-528. Marlo puede bajar hasta y = 490 (`aldea.js:13`, `walk.h = 200`) y la estatua del Hogar está en y = 505 (`aldea.js:39`). | Captura de nivel 6: la estatua queda pegada a la valla y a HABLAR | Incumple la regla "nada tapa al jugador". |
| D6 | **Fachadas en fila, profundidad pobre.** Todo está a la misma distancia de la cámara, así que el orden por y casi no se nota y no hay oclusión interesante. | `assets_village.js:780-784` (todos con `sort: 308`) | Se ve plano incluso comparado con la vista plana de los biomas, que sí tiene objetos en 3/4. |
| D7 | **Detalles de texto.** El ladrido usa letra de 12 px fijada a mano (`aldea.js:383`), por debajo del mínimo de 17 de la aldea (`src/main.js:189-191`). El nombre "Tia Castana" sale sin tildes (`assets_village.js:774`; la etiqueta usa `npcName`, `aldea.js:36`). | | Legibilidad y acabado. |
| D8 | **Puntos de interacción poco legibles.** El Portal se interactúa a 900,340 con un radio de 56 px y el edificio ocupa 168 px de ancho. Las tiendas no tienen una puerta clara. | `aldea.js:10`, `:48` | En el teléfono no se sabe dónde hay que pararse para hablar. |

Lo que funciona y se conserva: los 8 personajes (sprites `npc_*` de 80x84 y Marlo a x1,3, `aldea.js:420`), su lectura de silueta y color, las marcas "!" verdes y doradas, los emotes, la luz por momento del día, el humo, las luciérnagas y la gramática de dibujo (contorno `#1b1124`, color plano con una sombra y un brillo, rasterizado a x2; `assets_village.js:4`).

**Personajes frente al guion.** Coinciden con `DESIGN-v3-aldea.md:61-73` y v8: Grum oso, Vesper zorra, Rufo mapache, Ulalume búho, Lanudo carnero, Castaña erizo, Carapa armadilla y Marlo mapache. No hay que preguntar nada al CEO. El texto que llamaba "corderito" a Marlo es asunto de T-F0-07, no de este plan.

---

## 2. Dirección visual propuesta

### 2.1 Proyección: la misma que los biomas

- **Plano lógico en rejilla ortogonal de 32 px**, igual que la arena (`assets.js:1446`). Las coordenadas de juego de la aldea (colisión, NPC, `A.goto` y pruebas) siguen siendo planas, y el dibujo se proyecta.
- **Suelo aplastado a K = 0,62**, el mismo valor que `G.B.isoK` (`view.js:11`). Se dibuja dentro de `scale(1, K)` y los objetos de pie se envuelven con el patrón `Proj.up` / `Proj.down` (`view.js:68-76`). La aldea usa siempre K, aunque el ajuste "Vista inclinada" esté en NO: es un sitio para pasear, no para esquivar, y es lo que pide el dueño. El combate sigue obedeciendo al ajuste.
- **Edificios en 3/4.** Se ve la fachada sur (con la puerta hacia la cámara), el tejado desde arriba y, como mucho, un poco de pared lateral derecha en sombra. No es una isometría de rombo 2:1. Así los edificios casan con las rocas, columnas y tocones de los biomas, y el joystick conserva "arriba es arriba".
- **Sin cielo ni horizonte.** El borde del mapa es bosque denso o un acantilado con la cara de roca visible, como la plataforma de los biomas (`assets.js:1438-1441`). Si se quiere cielo, que sea solo en las cinemáticas.

Alternativa descartada, aunque se le ofrece al dueño (decisión 1): **isometría real de rombo 2:1**. Da el aspecto "isométrico de libro", pero no casa con ningún bioma. Obliga a rehacer todos los edificios a 45 grados y a girar el joystick (arriba pasaría a ser arriba-derecha), y en el móvil confunde al caminar. Además `view.js:6` reserva ese paso (Nivel 2) para todo el juego a la vez, no solo para la aldea.

### 2.2 Guía corta de la aldea inclinada (se aplica a todo el arte nuevo)

| Tema | Regla |
|---|---|
| Rejilla | Baldosa de 32x32 lógicos (16 base x2). Las huellas de los edificios son múltiplos de baldosa. Las puertas siempre en la cara sur. |
| Proyección | Suelo a K = 0,62. Altura de pie sin aplastar. Ancla de cada objeto: centro de la base (pies), como los `PROPS` actuales. |
| Línea | Contorno `#1b1124`. Edificios de 1,4 a 1,7 base (unos 3 px en pantalla). Props de 1,0 a 1,3. Personajes de 1,7, como ahora. Líneas interiores de 0,6 a 45 % de alfa (`ln()` de `assets_village.js:329`). |
| Color | Plano, con una sombra y un brillo (`v.part`). Base de la aldea: hierba `#3a6232` / `#5e8c3a` / `#86a83e`; tierra `#8a6640` / `#b8905e` / `#c9a470`; piedra `#6a5a58` / `#9a8a86` / `#c0b0aa`; madera `#7a4a28`; tejas `#b8452c` / `#d8683c`; brasa `#ff8a2a` / `#ffd23a`. Cada parcela de jefe añade un solo color de acento: Pastor morado, Karceron naranja, Letea turquesa, Yarlak azul y blanco, Melaria ámbar, Cenizar blanco y oro (los mismos de la viñeta `rescoldos`, `ASSETS_API.md:1486`). |
| Luz | Fija desde arriba-izquierda, como en `v.part`: brillo arriba-izquierda y sombra abajo-derecha (`assets.js:171-180`). Caras sur iluminadas y caras este en sombra un tono más oscuro. |
| Sombras | Personajes y props pequeños: sprite `shadow` con proporción 0,43 y alfa 0,5 (`Proj.drawShadow`, `view.js:82`). Edificios: sombra de contacto horneada en el suelo, desplazada 6 px abajo-derecha, `#1b1124` al 25 %. Nunca sombras que se muevan con la hora. |
| Tamaños | Personajes como ahora (NPC de 80x84, Marlo a x1,3). Edificio principal: huella de 4x3 a 6x4 baldosas y como máximo 200 px de alto en pantalla. Props: de 1x1 a 2x1 baldosas. Nada alto en la fila de baldosas inmediatamente al sur de una puerta. |
| Texto en el mundo | Solo letreros con icono. El nombre del NPC o del edificio aparece al acercarse, a 17 px o más (`G.MIN_UI`, `main.js:191`). |
| Animación | Como mucho 4 a 6 fotogramas por prop, a 4-8 fps. Humo y chispas en partículas baratas. Con "Reducir destellos" (`cine.js:10`): sin parpadeo de farolillos, la llama oscila sin picos de brillo y no hay pétalos. |

### 2.3 Luz y ambiente por progreso

- **Momento del día**: se conservan las cuatro luces actuales. Día tras ganar, ocaso tras perder, noche con 3 derrotas seguidas o cada 5 expediciones (`aldea.js:70`) y "Amanece en Rescoldo" tras el final (`aldea.js:83`). La capa de luz pasa a pantalla: búfer `SHADE` de media resolución del tamaño de la vista (no del mapa), con las luces que entran en cámara.
- **Ambiente por progreso** (nivel de aldea de 0 a 6, derivado de `bossKills` como hoy, sin datos nuevos en el guardado):
  - 0, "Rescoldo herido": tejados con remiendos, parcelas valladas con ceniza, pocas luces, paleta algo desaturada (10 %).
  - 1 a 5: cada jefe abre su parcela (sección 3.3) y la plaza gana una luz más. La saturación sube un 2 % por nivel.
  - 6, "Hogar completo": la plaza tiene la estatua en el centro, cálida de noche, y aparecen los remates dorados.
- **Ciclo continuo de reloj real**: solo en el nivel máximo (2.4). En el recomendado, la hora sigue marcándola el resultado de la expedición, que ya cuenta una historia.

### 2.4 Tres niveles de ambición

| | Mínimo, "Plaza inclinada" | Recomendado, "Rescoldo explorable" | Máximo, "Rescoldo vivo" |
|---|---|---|---|
| Mapa | Una pantalla de 960x540 visibles, con el suelo de 30x22 baldosas aplastado (unas 4 filas de margen). Sin cámara. | 60x40 baldosas (1920x1280 lógicos, unos 1920x794 en pantalla). La cámara sigue a Marlo con zona muerta y mira hacia donde camina. | 90x60 baldosas, unas tres pantallas por lado. |
| Proyección | K = 0,62 y edificios en 3/4 | Igual | Igual |
| Edificios | Los 6 actuales y el taller de Carapa, redibujados en 3/4, con 1 estado cada uno | Los mismos con 3 estados de mejora (3.2) y una casa de Marlo con trofeos | 4 estados y variantes estacionales |
| Ampliación | Las mejoras de nivel 1 a 6 como props horneados en sitios fijos (sustituyen a `villageRebuild` en la aldea) | 6 parcelas, una por jefe (3.3): bloqueada, en obras y terminada | Parcelas que el jugador elige y construye con Brasas, con decoración colocable |
| Navegación | Joystick, HABLAR, PORTAL (sin cambios) | Además: flecha en el borde hacia los NPC con "!" fuera de cámara, silueta de Marlo y NPC tras los edificios, "tocar un edificio = ir hasta él" (A* sobre la rejilla) | Además: minimapa plegable y viaje rápido a cualquier distrito |
| Ambiente | 4 luces actuales | Más paleta por nivel y luces que entran en cámara | Reloj real, lluvia, nieve y aldeanos de fondo que caminan por rutas |
| Riesgo | Bajo | Medio (cámara, HUD, pruebas) | Alto (economía nueva, más memoria) |
| Tamaño | M (unas 1,5 semanas) | L (unas 4 semanas) | L+ (más de 7 semanas, depende de diseño y balance) |

**Recomiendo el nivel recomendado, en dos entregas.** Primero el mínimo, que ya arregla D1, D4, D5 y D6 y valida la proyección. Después el mapa con cámara y las parcelas. El máximo, solo si el dueño quiere un sumidero de Brasas: eso es decisión de game-designer y balance-designer, no de arte.

---

## 3. Catálogo de edificios y props

### 3.1 Distritos del mapa recomendado (60x40 baldosas)

```
   N  bosque denso / acantilado (borde no caminable)
 +---------------------------------------------------------------+
 | [P2 Memorial de    [Colina del Archivo]       [P4 Leñera del   |
 |  cadenas]           Ulalume (torre)            norte]          |
 |                                                                |
 | [Calle de la Forja]      ( PLAZA DEL HOGAR )     [Puerta del   |
 |  Grum + taller Carapa     hoguera / estatua        Portal]     |
 |  yunque, agua            Lanudo en su banco      Portal+Vesper |
 |                                                  (tablón)      |
 | [P1 Redil]        [Mercado] Rufo (carro)        [P5 Colmenar]  |
 |                    Castaña (carpa+olla)                        |
 | [P3 Estanque de    [Casa de Marlo]              [P6 Mirador     |
 |  los recuerdos]     trofeos                      del Hogar]     |
 +---------------------------------------------------------------+
   S  valla y camino de entrada
```

- La **plaza** está en el centro del mapa. Marlo empieza junto a la hoguera. A la vuelta de una expedición aparece en la Puerta del Portal (`spots.portalReturn`), como hoy.
- **Vesper se muda junto al Portal**: el tablón de encargos se lee justo antes de salir, que es cuando importa. Con esto, la secuencia "volver, cobrar el encargo, salir" ocurre en la misma zona.
- Distancias: ningún NPC de uso frecuente (Grum, Vesper, Castaña, Portal) a más de 4 s a pie desde la plaza, a 170 px/s. Las parcelas son paseo opcional.

### 3.2 Edificios y estaciones, con sus estados

Regla: **cada estado se deduce de datos que ya existen en el guardado** (como `A.level()`, `aldea.js:42`). El arte no añade campos al guardado. Los estados se hornean, así que solo existe en memoria el estado actual (y el siguiente mientras dura la animación de mejora).

| Estación (id) | NPC | Huella (baldosas) | Fuente del estado | E0 | E1 | E2 |
|---|---|---|---|---|---|---|
| Hoguera / estatua (`hearth`) | Lanudo (banco) | 3x3 | `A.level()` 0..6 | Hoguera de piedras, banco viejo | Brasero que crece (N2-N4, el actual de `villageRebuild` N2) | Estatua del Hogar en el centro, con seis llamas (`Assets.drawHearthStatue`, `assets_p7.js:60`) |
| Forja (`forge`) | Grum | 5x3 | Rango de forja del tronco (nodos II y III de `tree.js`) | Choza con chimenea y yunque | Muro de piedra, segunda chimenea, cubo de temple | Tejado de pizarra, fuelle grande, armas en un estante |
| Taller (`workshop`) | Carapa | 4x3 | `G.Armor.smithOn()` y sets de armadura fabricados | Toldo cerrado "Vuelvo pronto" (el actual) | Toldo abierto, maniquí y perchero (el actual, `ASSETS_API.md:1427`) | Caseta de madera con escaparate de los sets conseguidos |
| Tablón (`board`) | Vesper | 3x2 | Encargos entregados (`G.Quests`) | Poste con 3 papeles | Tablón techado con 6 papeles | Tablón con trofeos de caza clavados y farol |
| Carro (`cart`) | Rufo | 4x2 | Salidas (`S.runs`: 0, 15, 40) | Carro con lona | Carro y puesto con toldo | Tienda pequeña con el carro aparcado al lado |
| Carpa (`tent`) | Castaña | 4x3 | Platos cocinados (`S.cooked`: 0, 10, 30) | Carpa y olla | Mesa larga con bancos | Cocina con horno de barro y ristras |
| Archivo (`archive`) | Ulalume | 4x4 (torre) | Colección y mazos guardados (`S.loadouts`) | Torre baja | Torre con observatorio | Torre con cúpula y cartas que orbitan (animado, con tope de coste) |
| Portal (`portal`) | (objeto) | 5x3 | Biomas abiertos (`S.portalSeen`) | Arco de piedra con brasas | Una piedra de color por bioma abierto, encendida (6 en total) | Arco completo con la llama blanca arriba (tras Cenizar) |
| Casa de Marlo (`home`, nueva) | (objeto) | 4x3 | Trofeos de jefe y logros | Cabaña | Cabaña con huerto | Casa con vitrina de trofeos en el porche |

La casa de Marlo es una **propuesta**. Que se pueda entrar o tocar para ver los trofeos es diseño (game-designer). En arte es solo un sitio visible donde lucen los trofeos que ya se ganan.

### 3.3 Cómo se amplía la aldea: parcelas por jefe

Cada parcela tiene tres estados visuales:

1. **Bloqueada**: valla de ceniza, suelo gris y un cartel con la silueta del jefe (sin nombre si aún no se ha visto: `bossSeen`). Funciona como un adelanto de lo que viene.
2. **En obras** (solo en la primera visita tras vencer al jefe): andamio, montón de tablas y un aldeano martillando. Al acercarse se reproduce la animación de 2,5 s "se levanta" (la idea de `fresh` de `villageRebuild`) con el jingle `village` (`aldea.js:78`).
3. **Terminada**: la parcela decorada y caminable.

| Parcela | Jefe | Contenido visual | Acento |
|---|---|---|---|
| P1 Redil | Pastor | Ovejas mansas, cayado restaurado colgado en la cerca y un comedero | Morado y crema |
| P2 Memorial de cadenas | Karceron | Verja hecha con sus cadenas rotas, campana pequeña y lápidas con flores | Naranja brasa |
| P3 Estanque de los recuerdos | Letea | Estanque turquesa, asfódelos, un puente y peces de luz de noche | Turquesa |
| P4 Leñera del norte | Yarlak | Pila de leña, arco con un colmillo de marfil y hoguera azulada | Azul y blanco |
| P5 Colmenar | Melaria | Colmenas, abejas mansas (con tope de partículas) y tarros de jalea | Ámbar |
| P6 Mirador del Hogar | Cenizar | Mirador sobre el acantilado, banderines y el estandarte del Hogar | Blanco y oro |

Las parcelas son **decorado caminable**. Si alguna debe tener función (por ejemplo, P3 como sitio para reproducir cinemáticas, o P6 como sala de logros), lo decide el dueño con game-designer (decisión 3). Los textos de nivel quedan unificados en una sola tabla de datos (arregla D3).

### 3.4 Props comunes (biblioteca)

Se reutilizan y se redibujan en 3/4 los siguientes: árbol (3 variantes con balanceo), arbusto, barril, caja, paca de heno, valla (tramo horizontal y vertical), farol de poste, antorcha, banderines, letrero, pozo (nuevo), camino de tierra y adoquín (baldosas de suelo con transiciones de 4 bordes), flores (4 colores) y agua (1 baldosa animada de 4 fotogramas, solo en P3). Cada prop indica huella, ancla y si colisiona.

---

## 4. Producción procedural, memoria y legibilidad

### 4.1 Cómo se genera (sin recursos externos)

- **Archivo nuevo `src/assets_village_iso.js`**, cargado tras `assets_village.js`. Define **propiedades nuevas** y no redefine las existentes (regla de no definir la misma propiedad desde dos archivos):
  - `Assets.VILLAGE_ISO`: datos del mapa (rejilla de suelo, distritos, edificios con huella y estados, parcelas, `spots`, `npcs` y luces).
  - `Assets.drawVillageIso(ctx, cam, t, opts)`: dibuja el suelo (trozos), los objetos ordenados por y (edificios, props, NPC y `opts.actors`) y la luz. Las opciones son las de `drawVillage` (`time`, `npcs`, `actors`, `light`) más `cam`, `level`, `states` y `calm`.
  - `Assets.villageIsoBake(level, states, quality)`: hornea o rehornea lo estático; devuelve una promesa o hace el trabajo por pasos.
  - Los sprites `npc_*`, `emote`, `ui_mark_*` y `ui_bubble*`, `Assets.drawNPC` y `drawWorkshop` siguen igual y se reutilizan.
- **Suelo**: las baldosas se generan con la misma técnica que `groundFn` (`assets.js:866`) y una paleta de aldea (hierba, tierra, adoquín y ceniza), con transiciones de borde por máscara (16 combinaciones por par de materiales; solo las necesarias). El mapa se compone en **trozos de 512x512 lógicos ya aplastados** (512x318 en pantalla). Se dibujan solo los trozos visibles (2 a 6 por fotograma).
- **Edificios**: una función por edificio y por estado con la gramática `v.part`, `v.flat` y `v.line` de `Assets._h`, rasterizada a x2 en un lienzo propio. El tejado, la fachada y la cara lateral se dibujan como tres polígonos con el tono de luz de la guía. La sombra de contacto se hornea en el trozo de suelo.
- **Rasterizado perezoso**: hoy `addV` rasteriza todo al cargar (`assets.js:233-238`). El arte nuevo **no** usa `addV` al cargar: se hornea al abrir la aldea por primera vez, repartido en pasos de 6 ms o menos por fotograma durante el fundido de entrada, con la aldea actual como reserva mientras tanto. Si la memoria aprieta, se libera al entrar en combate.
- **Capas por fotograma** (orden): trozos de suelo, objetos ordenados por y (edificios horneados, props animados, NPC, Marlo), siluetas de oclusión (2.2), partículas (humo, chispas, luciérnagas), luz (`SHADE` de pantalla) y después el HUD (aldea.js, sin cambios de lógica).

### 4.2 Presupuesto de coste y memoria

Base medida hoy (Chromium sin GPU, 844x390, DPR 2): `G.Aldea.draw` = 1,0 ms en nivel 0 y unos 13 ms en nivel 6. `Assets.drawVillage` = 0,4 ms. `drawVillageLight` = 1,3 ms. Montón JS en la aldea: 16,6 MB (el plan maestro, línea 14, daba 14,5 MB).

| Concepto | ALTA | MEDIA | BAJA |
|---|---|---|---|
| Dibujo de la aldea por fotograma (objetivo en un móvil medio) | 4 ms o menos | 3 ms o menos | 2 ms o menos |
| Trozos de suelo en memoria (1920x794 aplastado, a 4 bytes por px) | unos 6,1 MB (todos) | unos 6,1 MB | unos 1,5 MB (a media resolución, escalados con suavizado) |
| Edificios horneados (unos 10, solo el estado actual, de unos 200x220 px) | unos 1,8 MB | unos 1,8 MB | unos 0,9 MB (a x1 escalado) |
| Parcelas terminadas (horneadas en el suelo, sin coste aparte) | 0 | 0 | 0 |
| Búfer de luz `SHADE` (media resolución de la vista) | unos 0,6 MB | unos 0,6 MB | sin búfer: solo tinte plano y 3 luces |
| Partículas (humo, chispas, luciérnagas, abejas) | 40 | 20 | 6 y estáticas |
| **Total de lienzos nuevos** | **9 MB o menos** | **9 MB o menos** | **3,5 MB o menos** |
| Horneado inicial (primera apertura) | 150 ms o menos repartidos en 25 fotogramas o menos | igual | 80 ms o menos |
| Horneado al subir de nivel | solo los trozos y el edificio afectados, 40 ms o menos | igual | igual |

**Reducir destellos** (`calm`): sin parpadeo de luces (factor `fl` = 0), llamas sin picos de brillo y sin pétalos ni chispas rápidas. Las marcas "!" laten en escala, no en brillo.

**Corrección inmediata, también para la aldea actual**: hornear `villageRebuild` por nivel (todo lo que no se anima) en un lienzo de 960x540 al cambiar de nivel, y dejar animado solo lo que se mueve (llamas, humo y pétalos con tope). Ahorra unos 10 ms por fotograma a los jugadores veteranos. Es la tarea A0, independiente del resto.

### 4.3 Legibilidad en móvil y riesgos

- **Texto**: nada por debajo de 17 px lógicos (`G.MIN_UI`, `main.js:191`). El ladrido pasa de 12 a 17 (`aldea.js:383`) y los nombres y letreros usan `G.txt`. Unas 11 px reales a 740x360 es el mínimo aceptado (T-F1-08).
- **Zonas táctiles**: botones de la aldea de 66 o más (unos 44 px reales) y HABLAR de 96 (`aldea.js:322-325`). En el recomendado, "tocar un edificio" usa como zona la huella entera más 1 baldosa: un blanco grande. Para no chocar con el joystick, tocar para caminar solo funciona en la mitad derecha de la pantalla o con un toque corto sin arrastre (lo comprueba ux-designer).
- **Pantalla ancha**: con cámara, el mundo se pinta **a todo el ancho del lienzo** (`G.W` de 960 a 1200, `main.js:8`), como la arena con `G.cam`. `drawVillageSides` deja de hacer falta en la aldea inclinada (se mantiene para la reserva). El HUD sigue anclado con `G.colAnchor()` (`main.js:356`, `aldea.js:325`). La cámara guarda un margen inferior: Marlo nunca baja del 70 % del alto visible, así que los chips de RACHA y RETO y los botones nunca lo tapan (arregla D5). En el mínimo, sin cámara, la zona caminable termina 30 px por encima de la fila de chips.
- **Oclusión**: si Marlo o un NPC con "!" queda detrás de un edificio, el edificio baja al 55 % de alfa en la zona de solape y el personaje se dibuja encima en silueta (contorno `#fff6df`, relleno `#1b1124` al 60 %). Así ningún edificio tapa al jugador.
- **NPC fuera de cámara**: si un NPC tiene "!" y no se ve, aparece una flecha en el borde con el color de la marca y el retrato pequeño (`Assets.drawPortrait`). Sin esto se perderían avisos que hoy se ven siempre.
- **Lectura de puertas**: delante de cada puerta, una baldosa de umbral más clara. El radio de interacción (56 px, `aldea.js:10`) se mide desde ese umbral, no desde el centro del edificio (arregla D8).
- **Velocidad aparente**: en K = 0,62 el movimiento vertical se ve más lento. Se queda igual que en los biomas por coherencia. Si las pruebas en el teléfono lo piden, se sube la velocidad de la aldea de 170 a 190.
- **Riesgos**:
  - **Pruebas**: `tests.js` usa `A.goto`, `A.talk`, `A.hudRects` y `A.state`. Hay que conservar los ids y la semántica de coordenadas lógicas.
  - **Contrato `A.layout`**: `{walk, spots, npcs, colliders}` (`aldea.js:32`) gana un campo `grid`. Programmer tiene que conocer el cambio; la aldea actual queda como reserva mientras dure el cambio, detrás de `?aldea=iso` o de un ajuste.
  - **Cinemáticas**: `assets_cine3.js:413-415` usa la postal frontal en el final. La propuesta es mantener la postal como ilustración de cinemática, sin cambios.
  - **Memoria en móviles viejos**: la calidad BAJA pasa el suelo a media resolución.
  - **Primera sesión**: T-F1-02 manda la primera expedición directa sin pasar por la aldea, así que el horneado no afecta al primer toque.

---

## 5. Tareas ordenadas

Leyenda de tamaño: S = 1 o 2 días, M = de 3 a 5 días, L = de 1,5 a 2 semanas. Responsable sugerido entre paréntesis.

| # | Tarea | Tam. | Depende de | Nivel |
|---|---|---|---|---|
| A0 | Hornear `villageRebuild` por nivel y dejar animado solo lo que se mueve, en la aldea actual. Medir antes y después (art-director con programmer) | S | | Ya |
| A1 | Arreglos sueltos: ladrido a 17 px, "Tía Castaña" con tildes, unificar los textos de nivel (`aldea.js:43` frente a `assets_cine3.js:660`), estatua y zona caminable lejos de los chips (programmer) | S | | Ya |
| A2 | Maqueta de proyección: 1 trozo de suelo de aldea, forja y hoguera en 3/4 a K = 0,62, comparada a 844x390 con el bosque inclinado. Visto bueno del dueño (art-director) | S | decisión 1 | Mínimo |
| A3 | Biblioteca de baldosas de aldea (hierba, tierra, adoquín, ceniza y transiciones) y horneado por trozos (art-director, Sonnet) | M | A2 | Mínimo |
| A4 | Los 7 edificios actuales en 3/4, en estado E1 (art-director) | M | A2 | Mínimo |
| A5 | `assets_village_iso.js`: `VILLAGE_ISO`, `drawVillageIso`, horneado perezoso, luz de pantalla y variantes BAJA y "Reducir destellos". Actualizar `ASSETS_API.md` (art-director) | M | A3, A4 | Mínimo |
| A6 | Integración en `aldea.js` detrás de `?aldea=iso`: rejilla de colisión, umbrales de puerta y reserva a la aldea actual (programmer) | M | A5 | Mínimo |
| A7 | Capturas antes y después a 844x390 y 740x360, medida de ms y MB en las 3 calidades y paso de `tests.js all` (qa-tester con art-director) | S | A6 | Mínimo |
| B1 | Mapa de 60x40 con distritos y Vesper junto al Portal. Cámara con zona muerta y margen inferior (programmer con ux-designer) | M | A7 | Recomendado |
| B2 | Oclusión con silueta y flechas de borde para NPC con "!" (art-director con programmer) | S | B1 | Recomendado |
| B3 | Estados E0 y E2 de los 7 edificios y la casa de Marlo, con sus fuentes de datos (art-director, Sonnet) | L | A4 | Recomendado |
| B4 | 6 parcelas en sus 3 estados y animación "se levanta" con el jingle (art-director) | L | B1 | Recomendado |
| B5 | Tocar un edificio para ir (A* sobre la rejilla; ux-designer valida el choque con el joystick) (programmer) | M | B1 | Recomendado |
| B6 | Paleta por nivel y partículas con tope por calidad (art-director, Sonnet) | S | B4 | Recomendado |
| B7 | Revisión de cierre: rendimiento en un móvil real (`?perf=1`), legibilidad, `textcheck.js` y pruebas. Retirar la bandera y dejar la aldea frontal solo como reserva (performance-engineer, qa-tester) | M | B2-B6 | Recomendado |
| C1 | Diseño de la construcción a elección con Brasas y decoración colocable (game-designer, balance-designer) | M | decisión 3 | Máximo |
| C2 | Reloj real, clima, aldeanos que caminan y minimapa (art-director con programmer) | L | B7 | Máximo |

Camino crítico del recomendado: A2, A3/A4, A5, A6, A7, B1, B4, B7. Unas 4 semanas con art-director y programmer en paralelo desde A5. A0 y A1 se pueden hacer ya, sin esperar decisiones.

---

## Decisiones del dueño

1. **Proyección.** ¿Vista inclinada 3/4 como los biomas (K = 0,62, recomendada) o isometría real de rombo 2:1 (más "isométrica", pero distinta de todo el juego y con el joystick girado)?
2. **Ambición y orden.** ¿Mínimo primero y luego recomendado (propuesta), solo el mínimo, o ir directos al máximo?
3. **Para qué sirve ampliar.** ¿Las parcelas se abren solas al vencer a cada jefe y son decorado para pasear (propuesta), o el jugador las construye gastando Brasas (más juego y más trabajo de diseño y balance)?
