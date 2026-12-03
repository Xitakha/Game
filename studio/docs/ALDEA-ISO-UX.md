# Rescoldo explorable: especificación de UX móvil (aldea inclinada y ampliable)

Estado: ESPECIFICACIÓN, sin código. Autor: ux-designer (Opus 5.5). Fecha: 2026-12-03.
Encargo del dueño: "la aldea debería ser más isométrica (como los biomas), algo que se pueda explorar o ampliar".
Alcance de este documento: interacción, flujo, HUD, avisos, accesibilidad y criterios de aceptación. El arte (proyección, edificios), el contenido de las parcelas nuevas y su economía son de `art-director`, `game-designer` y `balance-designer`; aquí se fijan las reglas que esos trabajos deben cumplir para no estropear el móvil.

Referencias: `src/aldea.js`, `src/panels.js`, `src/dialog.js`, `src/reto_ui.js`, `src/fte.js`, `src/main.js`, `src/view.js`, `src/assets_village.js`, `DESIGN-v3-aldea.md`, `studio/docs/SPEC-T-F1-02-04.md`, `studio/docs/SPEC-T-F1-08.md`, plan maestro (1.3, 1.9, T-F1-02, T-F1-08).

Unidades. "lóg" = píxel lógico del lienzo (alto 540; ancho `G.W` de 960 a 1200). "css" = píxel real del teléfono. Medido con Playwright táctil en esta sesión:

| Pantalla | `G.W` | Escala k (css por lóg) | 17 lóg | 66 lóg | 96 lóg |
|---|---|---|---|---|---|
| 844x390 | 1168 | 0,722 | 12,3 css | 47,7 css | 69 css |
| 740x360 | 1110 | 0,667 | 11,3 css | 44,0 css | 64 css |

Capturas de antes (844x390 y 740x360, táctil): `studio/docs/capturas-aldea-iso/antes-*.jpg`.

---

## 1. Flujo actual y fricciones

### 1.1 Flujo de hoy, de la aldea a la expedición

| Situación | Pasos en táctil | Toques |
|---|---|---|
| Abres el juego (cuenta con progreso) | Marlo aparece junto a la fogata (`aldea.js:63`, `assets_village.js:818`). Tocar PORTAL abajo a la izquierda: fundido de 0,3 s y Marlo queda delante del arco, pero **no se abre nada** (`aldea.js:103-107`). El botón de la derecha pasa a decir PORTAL; tocarlo abre el panel (`aldea.js:253`, `:606`). Tocar SALIR A LA EXPEDICIÓN (`panels.js:379`, `:457`). | 3 |
| Vuelves de una expedición a la aldea | Marlo reaparece junto al Portal (`aldea.js:63`, `portalReturn`), ya en rango: PORTAL (derecha) y SALIR. | 2 |
| Pantalla de fin | OTRA EXPEDICIÓN / REPETIR sin pasar por la aldea (`base.js:45`). | 1 |
| Cuenta nueva | Intro de ~27 s, tarjeta de privacidad y primera expedición directa, sin aldea (`fte.js`, SPEC-T-F1-02-04 punto 1). La aldea se ve por primera vez al volver. | 1 tras la intro |

El panel del Portal está bien resuelto: tres pestañas y SALIR siempre visible abajo a la derecha (`panels.js:372-380`, `:477`; captura `antes-844-4-portal.jpg`). El problema está antes de llegar a él.

### 1.2 Fricciones (por gravedad)

| # | Fricción | Dónde | Evidencia |
|---|---|---|---|
| F1 | **Dos botones "PORTAL" a la vez con funciones distintas.** El de la izquierda teletransporta; el de la derecha (HABLAR rebautizado) abre el panel. El jugador no sabe cuál tocar. | `aldea.js:604`, `:606` | `antes-844-7-fte-vuelta1.jpg` |
| F2 | **El viaje rápido no abre el Portal**: cuesta un toque de más en cada sesión. | `aldea.js:103-107` | — |
| F3 | **El joystick solo nace en la mitad izquierda** y tocar a un NPC no hace nada. Con el teléfono en la mano derecha no se puede caminar. | `main.js:276-281`, `:295` | — |
| F4 | **Hay que parar a menos de 56 lóg y luego tocar HABLAR.** Llegar, frenar y buscar el botón cuesta más que tocar al personaje. | `aldea.js:10`, `:52-56`, `:355` | — |
| F5 | **Las opciones del diálogo solo aparecen cuando termina el texto** y salen junto al NPC, a veces arriba a la izquierda, lejos del pulgar derecho. Fuera de la burbuja el toque no hace nada; en táctil no hay forma de cerrar salvo "Adiós". | `dialog.js:37-43`, `:59-65` | `antes-844-3-dialogo.jpg` (opciones a 80-400 css del borde izquierdo) |
| F6 | **Algunas frases de cierre bloquean** y piden otro toque: "Eso aguantará." tras forjar y "Cobrado. Toma lo tuyo." tras entregar. | `aldea.js:269`, `:411-412` | — |
| F7 | **Ráfaga de avisos al volver.** `open()` puede encadenar llegada de NPC, Esencia, mensaje de vuelta, Carapa, Grum, mejora de la aldea, logros, reto y objetivos. Cada uno dura 3,2 s, así que pueden ser ~20 s de texto en cola. | `aldea.js:66-90`, `:98` | — |
| F8 | **Los ladridos se dibujan a 12 lóg con `fillText`, sin pasar por `G.txt`.** Eso los saca del mínimo de 17 y del auditor: salen a 8,0 css a 740x360. | `aldea.js:383-388` | `textcheck` no los ve (0 avisos en la aldea, pero el ladrido no se graba) |
| F9 | **Solo se rotula el objetivo cercano**: no hay letreros permanentes y los edificios se reconocen solo por el dibujo. | `aldea.js:574` | `antes-844-1-aldea.jpg` |
| F10 | **Las marcas verde ("listo") y dorada ("nuevo") solo se distinguen por el color.** | `aldea.js:564-566` | — |
| F11 | **El mapa es fijo, de una pantalla y sin cámara**: no hay sitio para crecer. En pantalla ancha los lados se rellenan con franjas decorativas. | `aldea.js:3`, `:610-614`; `DESIGN-v3-aldea.md` A.1 | — |
| F12 | **La aldea no usa la vista inclinada de los biomas**: el código dice que "no se proyecta". | `view.js:7` | — |
| F13 | El aviso del sistema "Gráficos: BAJA (automático)" pisa el chip RETO DEL DÍA. | aviso de `G.Sys` | `antes-844-5-veterano-vuelta.jpg` |
| F14 | La escena de llegada de Carapa se dispara sola al entrar y bloquea el paso al Portal hasta leerla (3-4 toques). Ocurre una vez por cuenta. | `aldea.js:346`, `:243-249` | `antes-844-6-escena-carapa.jpg` |

Lo que funciona y hay que conservar: botones de 66 lóg (44 css a 740x360), letra mínima de 17 lóg (0 avisos de `textcheck` con mínimo real de 11 css en aldea, diálogo y Portal a los dos tamaños), sin nombres de teclas en táctil, SALIR del Portal abajo a la derecha, aldea por pasos para la cuenta nueva (`fte.js:133`) y marcas "!" por NPC.

---

## 2. Interacción de una aldea explorable con una mano

### 2.1 Principios (no negociables)

1. **El Portal está siempre a 2 toques**: uno abre el panel y otro sale. Da igual dónde esté Marlo o la cámara.
2. **Lo frecuente vive en la plaza**: el Portal, Grum, Vesper y Lanudo caben en el encuadre inicial. Lo que se amplía, la aldea lo añade **alrededor** de la plaza, nunca entre Marlo y el Portal.
3. **Tocar una cosa es ir a ella y usarla**: el botón HABLAR deja de ser necesario.
4. **Explorar es opcional**: todo lo que hay en una parcela se alcanza también desde LUGARES (2.6).
5. Todo control principal se alcanza con el **pulgar derecho en el tercio inferior derecho**. Hay un ajuste de mano izquierda que refleja el HUD.

### 2.2 Cámara y mapa (requisitos para arte y programación)

- **Proyección:** la misma que la vista inclinada de los biomas (`view.js`: suelo aplastado con `isoK` = 0,62; los sprites de pie no se deforman). La lógica sigue en el plano y el dibujo se proyecta, igual que en combate. Ver la decisión D1.
- **Mundo:** suelo lógico de 2200 x 1200 unidades (unas 2,2 x 1,4 pantallas proyectadas). Su borde exterior es decorado no transitable, así que la cámara nunca enseña vacío, ni siquiera con `G.W` = 1200.
- **Caja de la plaza:** Portal, fogata, Lanudo, Grum, Vesper y el punto de llegada de Marlo caben en un rectángulo proyectado de 900 x 330 lóg, centrado en el encuadre inicial y dentro de la zona libre de HUD (de y = 80 a y = 430). Así se ven enteros incluso a 960 de ancho.
- **Seguimiento:** zona muerta central del 40 % del ancho y del 30 % del alto; fuera de ella la cámara sigue a Marlo con suavizado de 0,15 por fotograma a 60 fps. Se limita a los bordes del mundo.
- **Encuadre al entrar:** al abrir la aldea (desde el título o al volver) la cámara empieza en la caja de la plaza, sin barrido.
- **Sin paneo libre ni zoom por pellizco en la v1**, porque chocan con el uso a una mano (D4).
- **Oclusión:** si un edificio tapa a Marlo o a un NPC, se dibuja su silueta con un contorno de 2 lóg en `#ffe9a0` al 70 % por encima del edificio.
- **Pantalla ancha:** con `G.W` > 960 se ve más mundo a los lados y desaparecen las franjas de `drawVillageSides` en modo caminar (los paneles las conservan). El HUD se ancla con `G.colAnchor()`/`G.anchor()` y respeta las áreas seguras (muesca), con un margen de al menos 12 lóg al borde seguro.
- **Orientación:** el juego sigue siendo solo horizontal; en vertical sale el aviso actual. La cámara no debe suponer una relación de aspecto: si algún día se admite el vertical, el mismo sistema muestra una franja más alta. Al girar o redimensionar, la cámara se recoloca centrada en Marlo en un solo fotograma, sin saltos visibles.

### 2.3 Gestos

| Gesto (fuera de botones del HUD) | Resultado |
|---|---|
| **Toque corto** (se mueve 10 lóg o menos y dura 350 ms o menos) sobre el suelo | Marlo camina hasta ese punto por una ruta (A* en rejilla de 20 unidades, 8 direcciones). Si no se puede llegar, va al punto alcanzable más cercano. Aparece un anillo de 40 lóg de radio durante 400 ms (en modo calmado, anillo fijo de 300 ms). |
| **Toque corto** sobre un NPC, un edificio abierto o un objeto (Portal, estatua, cartel) | Marlo camina hasta su punto de uso y **al llegar se abre solo** su diálogo o panel. Si ya está a menos de 56 lóg, se abre al instante. El área de toque es como mínimo de 96 x 96 lóg (64 css a 740x360) alrededor del sprite visible. Si dos áreas se solapan, gana la de centro más cercano al dedo. |
| **Arrastre** (más de 10 lóg antes de soltar) que empieza en **cualquier** parte libre | Joystick flotante con origen en el punto de inicio y radio de 56 lóg, como el de hoy (`main.js:305`), pero ya no limitado a la mitad izquierda. Cancela la ruta en curso. |
| **Pulsación larga** (más de 400 ms sin moverse) sobre algo | Muestra su rótulo y su estado ("Grum: 2 mejoras listas", "Se abre al vencer a Karceron") sin caminar. Se suelta y desaparece. Sirve para explorar tocando sin comprometerse. |
| Toque durante una ruta | Cambia el destino. |
| Toque en el mundo con un diálogo abierto | Cierra el diálogo, como "Adiós", y no mueve a Marlo. |

El teclado no cambia (WASD/flechas, E/Enter, Tab). Las pistas de tecla solo aparecen en escritorio (`G.hint`).

### 2.4 HUD de la aldea (mano derecha; con mano izquierda se refleja en horizontal)

Coordenadas en lóg desde los bordes seguros (`ca` = `G.colAnchor()`).

| Elemento | Tamaño | Posición | Contenido | Al tocar |
|---|---|---|---|---|
| **PORTAL** | 180 x 96 | `x = ca.R - 180`, `y = ca.B - 96` | "PORTAL" a 20 lóg y debajo el resumen de la salida a 17 lóg ("Bosque · 9 min"; con Peligro mayor que I, "Cripta · 9 min · II") | Fundido de 300 ms; Marlo aparece ante el arco y **se abre el panel del Portal** en la página DESTINO. Sustituye a los dos botones PORTAL de hoy. |
| **LUGARES** | 120 x 96 | a la izquierda de PORTAL, con 12 de hueco | icono de mapa y "LUGARES" a 18 lóg; un punto de 16 lóg con número si hay novedades | Abre o cierra la lista de 2.6. |
| **Acción contextual** | 96 x 96 | sobre PORTAL: `x = ca.R - 96`, `y = ca.B - 96 - 12 - 96` | "HABLAR" o "ENTRAR" | Solo aparece si Marlo está a menos de 56 lóg de algo **y ha llegado con el joystick** (con el toque ya se abrió solo). |
| Recursos | como hoy | arriba a la izquierda | Brasas, PF, Salidas, encargo (`aldea.js:582-596`) | — |
| Menú | 66 x 66 | arriba a la derecha | como hoy | — |
| Chips de racha y reto | como hoy, 66 de alto | abajo a la izquierda desde `ca.L` (ocupan el hueco del PORTAL actual) | como hoy (`reto_ui.js`) | como hoy |
| Avisos (toasts) | 17 lóg | centrados en y = 86, como hoy | máximo 2 por llegada (ver 3.3) | — |
| Avisos del sistema ("Gráficos…") | — | encima de la fila inferior: `y ≤ ca.B - 96 - 12 - alto` | — | No pisan ningún botón (corrige F13). |

**Opciones de diálogo (corrige F5):** la burbuja sigue sobre el NPC, pero las opciones se apilan en una **bandeja fija abajo a la derecha**, encima de PORTAL. Cada opción mide 260 x 66 lóg y hay 8 de hueco entre ellas; con 3 opciones la bandeja ocupa `y` de `ca.B - 96 - 12 - 214` a `ca.B - 96 - 12`. Las opciones **se muestran desde el primer carácter** del texto: no hay que esperar a que termine de escribirse. La opción principal (Forjar, Entregar, Comerciar, Cartas, Taller, Cocinar) va siempre la primera, abajo del todo, la más cercana al pulgar. "Adiós" va arriba.

**Frases de cierre (corrige F6):** "Eso aguantará.", "Costura doble…" y "Cobrado. Toma lo tuyo." + recompensa pasan a ser un ladrido de 3,4 s que no bloquea. La recompensa del encargo también sale como aviso.

### 2.5 Paneles

Los paneles (`G.Panels`, `tree.js`, `smith.js`, `reto_ui.js`) no cambian de diseño. Solo cambia esto:
- Cada panel se abre **en la última pestaña usada en la sesión** (Rufo en COMPRAR si allí compraste la última vez; el Portal, en DESTINO).
- Al cerrar un panel, Marlo sigue donde estaba y la cámara no se mueve.
- La X de 66 lóg sigue arriba a la derecha. Además, el gesto "atrás" del sistema (Android) y Esc cierran el panel.

### 2.6 LUGARES (accesos directos)

Es una lista anclada abajo a la derecha (se refleja con mano izquierda): 440 lóg de ancho, desde `y = ca.T + 76` hasta `ca.B - 96 - 12`. Caben 5 filas de 66 de alto; si hay más, la lista se desplaza arrastrando en vertical. Fondo `rgba(10,6,18,0.92)` con borde de 2 lóg en `#8a7aa6`.

Cada fila tiene un icono de 44, el nombre a 18 lóg en `#ffd27a`, el estado a 17 lóg alineado a la derecha y su marca (3.4).

Orden de las filas:
1. **Portal**, siempre la primera ("Bosque · 9 min").
2. Lugares con algo listo para cobrar (marca verde).
3. Lugares con novedad (marca dorada).
4. El resto, en orden del mapa de izquierda a derecha.
5. Última fila, solo si existe: **"Próximo: <parcela>"**. No se puede tocar como acceso; muestra el requisito y el progreso (3.2).

Al tocar una fila: fundido de 300 ms, Marlo aparece en el punto de uso y se abre **directamente el panel principal**, sin el saludo:

| Fila | Abre |
|---|---|
| Grum | forja |
| Vesper | Tablón (allí está ENTREGAR) |
| Rufo | Mercader en su última pestaña |
| Ulalume | Archivo |
| Castaña | Cocina |
| Carapa | Taller |
| Lanudo | su diálogo (no tiene panel) |
| Estatua | su diálogo (no tiene panel) |

Se cierra al tocar LUGARES otra vez, al tocar fuera o con atrás/Esc. Los NPC que la cuenta nueva aún no conoce (`G.Fte.npcVisible`) no aparecen en la lista.

### 2.7 Velocidad y distancias

- Velocidad de Marlo: 190 unidades de suelo por segundo. En la vista inclinada el movimiento vertical se ve más corto; la cifra se afina para que cruzar la plaza en horizontal tarde lo mismo que hoy (unos 4 s de lado a lado).
- **Andando desde el Portal**, Grum, Vesper y Lanudo están a 2,5 s o menos. Cualquier otro lugar abierto, a 6 s o menos. Hoy, Grum está a 4,2 s (de `portalReturn` (850,360) a (130,330) a 170 lóg/s).

---

## 3. Cómo se comunica la ampliación

### 3.1 Parcelas: estados

| Estado | Qué se ve | Se puede tocar |
|---|---|---|
| Oculta | Bosque o niebla en el borde del mundo. No se anuncia. | No |
| **Anunciada** | Solar vallado con un poste y un cartel: icono de 32 lóg y una línea de 24 caracteres como máximo a 17 lóg ("Vence a Karceron"). Texto `#fff0c8` sobre madera `#2a1d1a` (contraste mayor de 10:1). | Sí: abre la ficha (3.2). |
| Recién abierta | La obra terminada con un "!" dorado. La primera vez, revelado (3.3). | Sí: se usa. |
| Abierta | Normal, con su rótulo permanente (5.3). | Sí |

**Regla de saturación:** como máximo **1 parcela anunciada** a la vez; la siguiente se anuncia cuando la anterior se abre. Durante el flujo de cuenta nueva (`G.Fte.engaged()`, hasta la 4.ª salida) **no se anuncia ninguna**: los puestos de los NPC aún no presentados siguen con su "VUELVO PRONTO".

Asignación con el contenido que ya existe (sin economía nueva). Las parcelas nuevas con funciones nuevas son una decisión (D5).

| Parcela | Contenido | Se abre | Lugar |
|---|---|---|---|
| Plaza | Portal, fogata, Lanudo | siempre | centro |
| Fragua y Tablón | Grum, Vesper | 2.ª salida (`fte.js:133`) o cuenta antigua | plaza |
| Mercado | Rufo, Ulalume | 3.ª salida | primer anillo, a la derecha |
| Cocina | Castaña | 4.ª salida | primer anillo |
| Taller | Carapa | vencer al Pastor (`aldea.js:28`) | primer anillo, a la izquierda |
| Monumento | Estatua del Hogar | vencer a Cenizar (`aldea.js:40`) | segundo anillo |
| Mejoras 1-6 | farolillos, vallado, flores, humo, banderines, amanecer (`aldea.js:43`, `A.level()`) | un jefe nuevo cada una | se reparten por las parcelas abiertas; no son parcelas |
| Libres (para `game-designer`) | por definir | por definir | segundo anillo |

### 3.2 Ficha de una parcela anunciada

Se abre al tocar el cartel o con una pulsación larga. Es una tarjeta centrada de 560 x 240 lóg con:
- Título a 20 lóg: "Taller de Carapa".
- Una o dos líneas a 17 lóg sobre lo que ofrecerá: "Armaduras por piezas: aguantas más golpes."
- Requisito con número, no solo con barra: "Vence al Pastor Corrupto (0/1)" o "Jefes vencidos 2/3". Debajo, una barra de 400 x 12 lóg.
- Botón VALE de 200 x 66.

No tiene botón de ir al Portal: el de siempre está a la vista.

**Progreso general de la aldea:** al tocar el cartel "RESCOLDO", que ya está en el arte, se abre una ficha igual con "Rescoldo: nivel 2 de 6" y la siguiente mejora (`A.levelText`). No hay barra de progreso permanente en el HUD.

### 3.3 El momento del desbloqueo y los avisos

- **Revelado:** a la primera llegada tras un desbloqueo, la cámara viaja de Marlo a la parcela, muestra la obra terminada (jingle `G.Cine.snd3('village', lv)` de hoy) y vuelve. Dura 2 s como máximo y **un toque lo salta**. En modo calmado no hay barrido: fundido a la parcela (300 ms), 1,5 s fijo y fundido de vuelta. Solo hay un revelado por llegada; si se abren dos cosas, la segunda queda con su "!".
- **Cupo de avisos: 2 por llegada.** Prioridad:
  1. Desbloqueo o llegada de un NPC.
  2. Algo listo para cobrar (encargo completado, piezas de Carapa, mejoras de Grum).
  3. Mensaje de vuelta ("Rescoldo celebra tu regreso.").
  4. Logros, reto y objetivos.

  Lo que no entra en el cupo se queda como marca en el mapa y como estado en LUGARES, no se pierde. Corrige F7.
- **Cuentas antiguas** que entran por primera vez a la aldea nueva: las parcelas que ya les correspondían salen abiertas, sin revelados en cadena. Ven un único aviso: "Rescoldo ha crecido. Toca LUGARES para ver todo."

### 3.4 Marcas "hay algo" (sin depender del color)

| Significado | Forma | Color | En LUGARES |
|---|---|---|---|
| Listo para cobrar o usar | círculo con **✓** | verde `#7dff9a` | estado "Listo" |
| Nuevo o sin ver | círculo con **!** | dorado `#ffd24a` | estado "Nuevo" |
| Cantidad | número a 17 lóg en una píldora junto a la marca | el de la marca | número en la fila |

Cada lugar muestra como máximo una marca (manda la verde). Las marcas se ven aunque el lugar quede fuera de cámara: en el borde de la pantalla, del lado del lugar, aparece una flecha de 44 lóg con la marca. Máximo 3 flechas; si hay más, solo cuenta el punto de LUGARES.

### 3.5 Primeros 3 minutos de una cuenta nueva

| Tiempo | Qué ve | Qué hace |
|---|---|---|
| 0-1 s | Título | Toca |
| 1-28 s | Intro (no se salta, decisión del dueño) | — |
| 28-33 s | Tarjeta "Antes de salir" (privacidad, dos botones) | Toca uno: **expedición 1 directa** (ya implementado; no cambia) |
| 33 s-3 min | Combate con los 4 avisos de `fte.js` | Juega |

**La aldea nueva no aparece en los 3 primeros minutos** salvo que muera o abandone antes. La regla es que el flujo de cuenta nueva no cambie (criterio C10).

Primera llegada a la aldea (al terminar o caer en la 1.ª expedición):
1. La cámara encuadra la plaza. Marlo está ante el Portal y solo se ven el Portal y Lanudo; los demás puestos muestran "VUELVO PRONTO" y no hay carteles de parcela.
2. Aviso único: "Lanudo quiere hablar contigo." (o "Entra al Portal para salir otra vez." si la salida no contó: `fte.js:153`).
3. **Pista de hacer, no de leer:** sobre Lanudo aparece una mano que toca, con el texto "Toca a Lanudo" a 17 lóg. En modo calmado la mano está quieta. Desaparece en cuanto Marlo se mueve o se toca algo, y no vuelve a salir en esa cuenta.
4. Al tocar a Lanudo, Marlo camina (eso enseña el "toca para ir") y el diálogo se abre solo (eso enseña "tocar es usar"). El saludo de bienvenida (`fte.js:156`, que usa `aldea.js:210-213`) termina con las opciones **[AL PORTAL]** (primera, junto al pulgar) y [Adiós]. AL PORTAL abre el panel del Portal.
5. Si en 8 s no se toca nada, el borde de PORTAL late durante 1 s cada 4 s (en modo calmado, borde fijo más grueso). Solo en esta primera llegada.

Coste: de la llegada a la expedición 2 hay 3 toques (Lanudo, AL PORTAL, SALIR), o 2 si ignora a Lanudo (PORTAL, SALIR).

Llegadas 2.ª a 4.ª: cada llegada presenta su NPC (`fte.js:142-146`) con un "!" y un aviso; no hay pistas nuevas, porque el gesto ya se aprendió. LUGARES aparece a partir de la 2.ª llegada, cuando hay más de dos lugares. Hasta entonces no tiene sentido.

---

## 4. Toques de las acciones frecuentes

Contados en táctil, desde la aldea con Marlo junto al Portal (lo normal al volver). "Arrastre" es un gesto de joystick de 1 a 4 s. "(+1)" es el toque para acabar de escribir el saludo antes de que salgan las opciones (`dialog.js:59`).

| Acción | Hoy | Toques hoy | Propuesta (tocando en el mapa) | Toques | Propuesta (LUGARES) | Toques |
|---|---|---|---|---|---|---|
| Salir a la expedición (al empezar la sesión) | PORTAL izq. (teletransporte), PORTAL der., SALIR | **3** | PORTAL, SALIR | **2** | — | — |
| Salir (al volver de una partida) | PORTAL der., SALIR | 2 | PORTAL, SALIR | 2 | — | — |
| Salir desde la pantalla de fin | OTRA EXPEDICIÓN | 1 | sin cambio | 1 | — | — |
| Comprar Tónico a Rufo | arrastre, HABLAR, (+1), Comerciar, pestaña COMPRAR, COMPRAR, X | **6 + arrastre (+1)** | tocar a Rufo, Comerciar, COMPRAR (pestaña recordada; la 1.ª vez +1), X | **4** | LUGARES, Rufo, COMPRAR, X | 4 |
| Forjar un nodo | arrastre, HABLAR, (+1), Forjar, nodo, FORJAR, X, toque en "Eso aguantará." | **6 + arrastre (+1)** | tocar a Grum, Forjar, nodo, FORJAR, X | **5** | LUGARES, Grum, nodo, FORJAR, X | 5 |
| Entregar un encargo | arrastre, HABLAR, (+1), Entregar, toque en "Cobrado" | **3 + arrastre (+1)** | tocar a Vesper, Entregar | **2** | LUGARES, Vesper, ENTREGAR, X | 4 |
| Reto diario | chip RETO DEL DÍA, JUGAR, SÍ (`reto_ui.js:85-96`) | 3 | sin cambio: la confirmación protege el único intento con premio | 3 | — | — |
| Ir a la parcela nueva tras un desbloqueo | no existe | — | tocar la flecha del borde o la parcela | 1 + caminar | LUGARES, fila | 2 |

Con la propuesta desaparecen todos los arrastres obligatorios y todas las esperas de texto antes de elegir.

---

## 5. Accesibilidad y legibilidad

### 5.1 Texto
- Todo texto de la aldea pasa por `G.txt`/`G.fs`, incluidos ladridos, carteles, rótulos y fichas: **mínimo 17 lóg**, es decir, 11,3 css a 740x360. Corrige F8: el ladrido sube de 12 a 17 lóg y su burbuja crece en proporción.
- Ladridos: como máximo 28 caracteres por línea y 2 líneas.
- El texto que va sobre el mundo (rótulos, carteles, ladridos) siempre lleva su propio fondo opaco, no un simple contorno: la aldea tiene cielos claros.

### 5.2 Contraste
- Texto sobre fondo propio: 4,5:1 como mínimo (el auditor `textcheck` ya lo mide).
- Las marcas y flechas llevan un contorno oscuro `#0c0814` de 2 lóg, para que se lean igual sobre hierba, piedra o cielo.

### 5.3 Rótulos de edificios
- Cada lugar abierto lleva un **rótulo permanente** sobre la puerta: icono de 24 y nombre a 17 lóg, en madera `#2a1d1a` con texto `#fff0c8`. Los nombres son "Fragua", "Tablón", "Mercado", "Archivo", "Cocina", "Taller" y "Portal". El nombre del NPC aparece al acercarse, como hoy (`aldea.js:574`).
- Si dos rótulos se tapan en pantalla, se esconde el del lugar más lejano a Marlo. Nunca se pisan.
- En LUGARES y en las fichas los nombres son los mismos: un solo vocabulario.

### 5.4 Modo reducido de movimiento (`settings.cine.calm`, que por defecto sigue a `prefers-reduced-motion`)
- Cámara: sigue a Marlo sin suavizado y sin inercia. Viaje rápido y revelados con fundido, sin barridos.
- Marcas, flechas y la mano de la pista: quietas, sin balanceo (hoy se balancean: `aldea.js:564`, `:400`).
- Anillo de destino: fijo, sin crecer.
- El borde de PORTAL no late; se ve más grueso.

### 5.5 Reducir destellos y sacudidas
- La aldea no sacude la pantalla nunca.
- El remolino del Portal, las chispas de la obra y el amanecer (nivel 6, `aldea.js:522-524`) no superan 3 cambios de brillo por segundo. Con "reducir destellos" activo, su brillo máximo se queda en el 60 %.

### 5.6 Otros
- Mano izquierda: ajuste "Mano: DERECHA / IZQUIERDA" en Ajustes > Controles (botón de 66). Refleja PORTAL, LUGARES, la acción contextual, la bandeja de opciones y la lista de LUGARES.
- La velocidad del texto de diálogo usa el ajuste que ya existe (`settings.cine.textSpeed`) e incluye "instantáneo".
- Ningún dato depende solo del color: marcas con forma (3.4), requisitos con número (3.2) y estados con texto en LUGARES.

---

## 6. Criterios de aceptación y guion de prueba

### 6.1 Criterios medibles (bot con Playwright a 844x390 y 740x360, táctil)

| # | Criterio | Cómo se mide |
|---|---|---|
| C1 | Desde cualquier punto de la aldea, 1 toque en PORTAL deja el panel del Portal abierto en 400 ms o menos, y 1 toque más lanza la partida. | `G.Aldea.state().panel === 'portal'` tras tocar el rectángulo de `hudRects().portal`, desde 5 posiciones repartidas por el mundo |
| C2 | Al abrir la aldea (desde el título y al volver), el Portal, Marlo y la fogata están dentro de la pantalla y fuera de la franja del HUD (y de 80 a 430 lóg). | Coordenadas proyectadas frente al encuadre |
| C3 | Todo botón o área tocable mide al menos 66 lóg por su lado menor (44 css o más a 740x360). PORTAL mide 96 lóg o más de alto (64 css o más), y las áreas de NPC y edificios, 96 x 96 lóg o más. | `textcheck` (cajas de botón) y un volcado de áreas de toque |
| C4 | `textcheck` con `minSize` 16,5 y `minReal` 11 da 0 avisos en: aldea, aldea con ladrido visible, diálogo, LUGARES, ficha de parcela, cartel, revelado y Portal. Ningún texto de la aldea se dibuja sin `G.txt`. | `snap`/`analyze` en cada estado más una búsqueda de `fillText` en `aldea.js` |
| C5 | Tocar un NPC lejano abre su diálogo al llegar, sin más toques. Si el destino es inalcanzable, Marlo no se queda atascado más de 1 s. | bot: toque en el sprite, esperar `state().dialog` |
| C6 | Andando desde el Portal: Grum, Vesper y Lanudo a 2,5 s o menos; cualquier lugar abierto, a 6 s o menos. | bot con ruta, cronometrado |
| C7 | Como máximo 2 avisos por llegada, y como máximo 1 parcela anunciada visible (0 durante `Fte.engaged()`). | contadores en una llegada con todo pendiente (encargo listo, logros, piezas, jefe nuevo) |
| C8 | Los toques de la tabla del apartado 4 se cumplen. | un guion de bot por acción |
| C9 | En táctil no aparece ningún nombre de tecla en la aldea, en LUGARES ni en las fichas. | `textcheck`: ningún texto contiene "[E]", "Tab", "Enter" ni "Esc" con `isTouch` |
| C10 | En una cuenta nueva no cambia nada antes de la 1.ª aldea: del final de la intro al primer enemigo, menos de 30 s (criterio de T-F1-02). | grupo de pruebas `fte` |
| C11 | Modo calmado: el desplazamiento de la cámara entre fotogramas es 0 salvo cuando Marlo se mueve; no hay barridos; marcas y flechas quedan quietas. | 3 s quieto con `calm` y comparar fotogramas |
| C12 | Rendimiento: en calidad BAJA, el tiempo de fotograma p95 en la aldea no supera el de un bioma en vista inclinada con el mismo perfil, ni el de la aldea actual en más de un 10 %. | `perf_bot.js` (`performance-engineer`) |
| C13 | Las cuentas con progreso (guardados v9 a v13) ven sus parcelas abiertas sin revelados en cadena y con un solo aviso. | carga de los guardados de `fixtures` |
| C14 | Con mano izquierda, todos los rectángulos de 2.4 y 2.6 quedan reflejados: `x' = ca.L + (ca.R - x - w)`. | volcado de `hudRects()` en los dos ajustes |

### 6.2 Guion de prueba para el dueño (su móvil, en horizontal, sujeto con la mano derecha)

Hace falta un cronómetro (el del móvil vale) y unos 10 minutos. Anota "sí" o "no" y lo que te extrañe.

1. **Cuenta nueva.** Ajustes > Borrar partida, o una ventana privada. Mira la intro y toca un botón de la tarjeta. *Debe:* empezar a jugar sin pasar por la aldea.
2. Juega hasta caer o llegar al jefe. Vuelve a la aldea. *Debe:* ver la plaza con el Portal y Lanudo, un aviso arriba y una mano sobre Lanudo.
3. **Sin leer nada más**, toca a Lanudo. *Debe:* Marlo va andando y el diálogo se abre solo. ¿Las opciones están cerca de tu pulgar derecho?
4. Toca AL PORTAL y luego SALIR. Cronometra desde que viste la aldea. *Objetivo:* menos de 20 s.
5. Vuelve a la aldea (partida 2). Toca el suelo en varios sitios. *Debe:* Marlo va adonde tocas y la cámara le sigue sin marear.
6. Arrastra el pulgar derecho desde la mitad derecha de la pantalla. *Debe:* Marlo se mueve como con el joystick.
7. Toca LUGARES. ¿Lees todas las filas sin acercarte el móvil? Toca la de Grum. *Debe:* abrirse la forja directamente.
8. Cierra la forja. Con una sola mano, toca PORTAL. *Debe:* abrirse el panel del Portal en un toque. Ciérralo.
9. **Cuenta avanzada** (la tuya de siempre). Entra en la aldea. *Debe:* no ver más de 2 avisos, ver un solo cartel de "Próximo" y, si tienes un encargo listo, la marca ✓ sobre Vesper. Toca a Vesper y luego Entregar: 2 toques.
10. Toca el cartel de la parcela anunciada. ¿Entiendes qué se abrirá y cuánto te falta?
11. Ajustes > Cinemáticas > Modo calmado: SÍ. Pasea por la aldea. *Debe:* la cámara no se balancea y las marcas están quietas.
12. Gira el móvil a vertical y vuelve a horizontal mientras Marlo camina. *Debe:* sin saltos raros y Marlo centrado.

Lo que más nos importa: los pasos 3, 4, 7 y 8, y si algún texto te obligó a acercar el móvil.

---

## 7. Decisiones que necesita el dueño

| # | Pregunta | Recomendación |
|---|---|---|
| D1 | ¿"Isométrica" quiere decir la **vista inclinada** de los biomas (tipo Hades, `view.js`; ojo: los biomas son planos por defecto y la inclinada es un ajuste) o una **isométrica real de 45°** con rombos? | La inclinada: comparte técnica y estilo con los biomas y el arte actual de la aldea se adapta con menos coste. |
| D2 | Tamaño del mundo: plaza más un anillo (~1,5 pantallas) o plaza más dos anillos (~2,2 x 1,4). | 2,2 x 1,4, con la plaza siempre en una pantalla. |
| D3 | ¿Accesos directos de LUGARES? Ahorran tiempo y ayudan a una mano, pero hacen menos necesario explorar. | Sí, desde la 2.ª llegada. |
| D4 | ¿Zoom por pellizco o paneo libre de la cámara? | No en la v1: chocan con el uso a una mano. |
| D5 | "Ampliar": ¿solo con lo que ya existe (NPC por salidas, Carapa, estatua, mejoras por jefe) o con **parcelas nuevas con funciones o construcción pagada**? Lo segundo necesita a `game-designer` y `balance-designer` (economía). | Primero con lo existente; las parcelas nuevas, en una segunda fase. |
| D6 | PORTAL abre el panel directamente (un toque menos) y la escena de Carapa deja de bloquear: espera a que Marlo se acerque al taller. | Sí a las dos. |
| D7 | Ajuste de mano izquierda. | Sí: el coste es bajo. |
