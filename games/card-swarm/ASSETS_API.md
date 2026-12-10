# Assets API (src/assets.js)

Generador de recursos 100% original, sin dependencias ni ficheros externos. Script clasico:
`<script src="src/assets.js"></script>` -> `window.Assets`. Todo se genera al cargar (sprites) o tras un gesto (audio).

## Sprites
Dibujo vectorial por codigo en canvas (desde v3; antes pixel-art), rasterizado a x2 (`Assets.scale`). Los personajes miran a la DERECHA (voltear con scale -1 o rotar al apuntar). Tamanos = pixeles finales.

`Assets.sprite(name, frame)` -> `HTMLCanvasElement`. `frame`: numero (cicla), `'anim'` o `'anim:n'` (p. ej. `'walk:2'`).
`Assets.animFrame(name, anim, tMs)` -> canvas segun fps. `Assets.frames(name)`, `Assets.info(name)`, `Assets.list()`.
`Assets.addToPhaser(scene.textures)` registra cada frame como textura `"name:frame"` (p. ej. `player:3`).

| name | tam | frames / animaciones |
|---|---|---|
| player | 48x48 | 0-1 idle, 2-5 walk, 6-8 attack (windup/golpe/recuperacion), 9-12 roll, 13 hurt |
| worm | 32x32 | 0-1 walk |
| archer | 40x40 | 0-1 walk, 2 shoot |
| boar | 48x36 | 0-1 walk, 2 charge |
| bomb | 32x32 | 0-1 walk, 2-3 lit (parpadeo) |
| warlock | 40x48 | 0-1 idle, 2 cast |
| boss (Pastor Corrupto) | 96x96 | 0-1 idle, 2 swing (cayado), 3 slam |
| arrow / thorn / fireball | 24x10 / 20x10 / 20x20 | arrow 0-1, thorn 0, fireball 0-1 (proyectiles, apuntan a la derecha) |
| slash | 44x64 | 0-2 arco del tajo; origen = centro del jugador (x=4, y=32) |
| explosion | 64x64 | 0-2 |
| spark, ember | 6x6 | 0-1 |
| smoke, dust | 16x16, 12x12 | 0-2, 0-1 |
| flame | 16x20 | 0-2 |
| shadow | 28x12 | 0 (sombra bajo personajes) |
| ground0..ground5 | 32x32 | tiles de suelo oscuro de bosque, sin costuras (ground0 = liso, usar mayoritariamente) |
| rock0 rock1 rock2 | 28x22, 36x26, 18x14 | decoracion |
| grass0..2, mushroom | 16x16 | decoracion |
| rune0, rune1 | 32x32 | runas brillantes semitransparentes para el suelo |
| ritual_circle | 128x128 | circulo ritual central semitransparente |

Animaciones con nombre (`Assets.info(n).anims`): player idle/walk/attack/roll/hurt; worm walk; archer walk/shoot; boar walk/charge; bomb walk/lit; warlock idle/cast; boss idle/swing/slam; slash swing; etc.
Los tintes (flash blanco, rojo de dano, rabia del jefe) se hacen en el juego (tint de Phaser o globalCompositeOperation).

## Audio (WebAudio, sin muestras)
- `Assets.unlock()` -> `Promise<boolean>`: crea/reanuda el AudioContext. Llamar dentro de un gesto (click/tecla). Ademas el script se engancha solo al primer pointerdown/keydown. Antes del gesto `sfx()` no suena (devuelve false) y `music.start()` queda pendiente y arranca al desbloquear.
- `Assets.sfx(name, {pitch=1, vol=1})`: `hit, hit_heavy, roll, hurt, enemy_die, pickup, card_select, special, boss_roar, wave_start` y extras `shoot, explosion, game_over`. Tip: golpes 1/2/3 -> `sfx('hit',{pitch:1}/{pitch:1.15}/{pitch:1.3})` y `hit_heavy` en el remate.
- `Assets.music.start() / stop() / setIntensity(0|1) / isPlaying()`: loop procedural oscuro (bajo saw, bombo/caja/charles, arpegio menor, pad; Am-Am-F-E-Am-Dm-F-E, 108 BPM; intensidad 1 = jefe: 128 BPM, bombo a negras, mas arpegio).
- `Assets.setVolume({master, sfx, music})` (0-1), `Assets.setMuted(bool)`, `Assets.isUnlocked()`, `Assets.sfxNames()`.

## Uso rapido
```js
ctx.drawImage(Assets.sprite('player', 'walk:' + step), x - 24, y - 24);
Assets.sfx('hit', { pitch: 1.15 }); Assets.music.start();
```
Vista previa: `tools/asset-preview/index.html` (abrir con un servidor estatico o file://).


---
# Ampliacion v2 (todo aditivo: nada de lo anterior cambia de nombre ni de indice de frame)

## Estilo
Shading automatico a 4 tonos (base, luz calida arriba-izquierda, sombra violeta abajo-derecha, sombra profunda inferior) + contorno oscuro unico `#120c1a`. Paleta: violetas oscuros, lana crema, acentos rojo/naranja.
`frame` acepta tambien `'anim:n'` para cualquier animacion; las de una pasada (`loop:false`, p. ej. `die`) se quedan en el ultimo frame. Nuevas utilidades: `Assets.animDuration(name, anim)` (ms), `Assets.hasAnim(name, anim)`.

## Animaciones nuevas (los frames viejos conservan su indice; los nuevos van detras)
| sprite | anims |
|---|---|
| player | `idle` (respira + parpadeo), `walk` (6 frames: 2,3,14,4,5,15), `attack` (anticipacion 16, windup 6, impacto 7, recuperacion 8, retorno 17), `die` (13 + 19-23: cae, disuelve en brasas) |
| worm | `walk` 6, `attack` (6-8), `die` |
| archer | `walk` 6, `shoot` (nock 7, draw 2, release 8, rec 9), `aim`, `idle`, `die` |
| boar | `walk` 6, `attack` (escarba 7, carga 2, impacto 8, rec 9), `charge`, `idle`, `die` |
| bomb | `walk` 6, `lit`, `prime` (se hincha), `die` |
| warlock | `idle` (parpadeo), `cast` (anticipacion 3, cast 2, rec 4), `die` |
| boss | `idle` (balanceo + ojos), `swing` (6,2,7), `slam` (8,3,9), `die` |
`die` existe en todos los enemigos y el jugador (5 frames, 9 fps, no cicla). Uso: `Assets.animFrame(spr, 'die', msDesdeMuerte)`.

## VFX nuevos
| name | tam | notas |
|---|---|---|
| slash_1, slash_2, slash_3 | 44x64 | estela por golpe del combo (1: baja, 2: sube, 3: remate ancho con doble arco). 4 frames, mismo origen que `slash` (x=4,y=32). Usar `slash_<paso+1>` |
| shockwave | 96x96 | onda de choque, 5 frames, centrada |
| hitspark | 32x32 | chispas de impacto, 4 frames, centrada |
| smoke_big | 32x32 | humo 3 tonos, 5 frames |
| curse_flame | 20x28 | llama de la maldicion animada (6 frames, purpura-rojo-naranja) |
| torch_flame, torch_light | 16x24, 64x64 | llama (6 frames) y halo aditivo (3 frames de parpadeo) |
| shadow | 28x12 | ahora con borde suave |
| flame, explosion | | mismos frames/nombres, mejor dibujo; explosion 0-4 |
Ambiente: `Assets.vignette(w,h,{strength,inner,tint})` canvas cacheado; `Assets.drawFog(ctx,w,h,tMs,{alpha,layers,speed})`; `Assets.drawLight(ctx,x,y,tMs,scale)`; `Assets.drawTorch(ctx,x,y,tMs)` / `drawTorchFire` (base del poste en x,y).

## Biomas
`Assets.setBiome('bosque'|'cripta')` (defecto bosque), `getBiome()`, `biomes()`, `biomeInfo(name)`. Cambia los sprites por nombre: `ground0..ground9` (10 tiles; 6-9 nuevos), `rock0-2`, `grass0-2`, `mushroom`, `rune0..rune3`, y nuevos `bush0 bush1`, `bones0-2`, `stump0 stump1` (tocon / columna rota), `grave`, `torch`, `fog0 fog1`. Llamar antes de construir el suelo (el juego acepta `?biome=cripta`).
`Assets.decorate(ctx, w, h, {seed, wall, avoid, torches, density})` esparce arbustos/huesos/tocones/tumbas/runas del bioma sobre un canvas y devuelve `{torches:[{x,y}]}` para animar con `drawTorchFire`.
`addToPhaser` registra ademas `name@bioma:i`.

## Audio
- SFX: capas golpe grave + chasquido + ruido filtrado + reverb compartida (convolucion). `Assets.sfx(name,{pitch,vol,vary})`: `vary` (defecto 0.07) = variacion aleatoria de pitch por llamada. Nuevos: `hit_1 hit_2 hit_3` (combo), `whoosh`, `shockwave`, `flame`, `boss_die`, `step`.
- Musica en capas `pad / bass / perc / arp / melody`: `music.setIntensity(0..1)` las activa progresivamente (0: pad+bajo, .2-.4 percusion, .4-.6 arpegio, .65-.85 melodia; `true/false` = 1/0). `music.setTrack('normal'|'boss')`: la pista del jefe (Re menor, 142 BPM, galope de bajo, bombo doble) fuerza todas las capas. `getIntensity/getTrack/tracks/layers`.
  Cambio de comportamiento: `setIntensity(1)` ya no significa jefe; usar `setTrack('boss')` (waves.js ya lo hace).
- `Assets.getVolume()`.
- Export: `Assets.renderSfx(name,{pitch,vol,vary})` -> Promise<AudioBuffer>; `renderMusic({track,intensity,bars})`; `audioBufferToWav(buf)` -> Blob; `exportSfxWav`, `exportMusicWav` (OfflineAudioContext, sin red).

## Integracion en el juego (solo visual/audio, sin tocar logica)
fx.js: `hitspark/shockwave/puff/curse/corpse/drawCorpses` (particulas animadas con `anim:true`); player.js: walk/idle/die por anim, `slash_n`, onda + llamas en la maldicion; enemies.js: cadaver con anim `die`, walk de 6 frames, llama de maldicion; main.js: suelo con 9 variantes, `decorate`, antorchas con luz, niebla y vineta, `?biome=`; waves.js: intensidad por oleada y pista de jefe.

## Herramienta
`tools/asset-preview/index.html`: exporta PNG spritesheet (por sprite o atlas+JSON) y WAV (por SFX y musica), sliders de volumen/pitch/variacion, selector de bioma/pista e intensidad.


---
# v3: pasada de arte (estilo Cult of the Lamb + Hades). Tamanos, nombres e indices de frame NO cambian
- Sprites vectoriales: contorno oscuro grueso e irregular, color plano + 1 sombra + 1 brillo (ya no hay shading/contorno automatico por pixel). Jugador: cordero de lana cream, cara gris, ojos grandes, capa roja con ribete y cascabel, corona con ojo rojo. Enemigos: gusano morado, arquero azul, jabali naranja, bomba roja, brujo-ciervo amarillo, jefe carnero morado con astas.
- VFX: tajos gruesos naranja/blanco con contorno rojo oscuro y lineas de velocidad; llamas rojas/naranjas (verdes en `asfodelo`); explosion/humo con contorno.
- `ritual_circle` ahora depende del bioma (anillo de piedra + pentagrama brillante; calaveras en cripta). Nuevos sprites por bioma: `column` (28x44 base -> 56x88), `edge0/edge1` (80x56), y compartido `candle` (12x20).
- Biomas: `bosque` (claro de piedra musgosa, velas, hierba alta, lapidas con simbolo rojo), `cripta` (Hades: adoquin oscuro, huesos, costillas, urnas, antorchas grandes, borde de lava), `asfodelo` (nuevo: losas esmeralda, fuegos verdes). `?biome=asfodelo` funciona; `torch_flame`/`torch_light` cambian de color por bioma.
- `Assets.arena(w,h,{seed,wall})` -> `{canvas, torches:[{x,y,o}], ritual:{x,y,r}}`: fondo completo (exterior azul oscuro/lava, plataforma, circulo ritual central, decoracion, bordes). main.js lo usa en `buildGround`.
- Animar en runtime: `Assets.drawTorchFire(ctx,x,y,t,o)` acepta `o` de cada entrada de `torches` (`candle`, `scale`); `Assets.drawRitualGlow(ctx,x,y,t,r)` pulso aditivo del pentagrama; `Assets.drawFireflies(ctx,w,h,t,{count,view})` luciernagas (bosque) / brasas (cripta, asfodelo). `Assets.vignette` mas fuerte, tinte por bioma (azul/morado, rojo oscuro, verde oscuro).
- Cambios en src/main.js (solo visual): `buildGround` usa `Assets.arena`; draw anade glow ritual, luciernagas y vineta 0.8. Sin cambios de logica ni hitboxes.


---
# Swarm Hand v2 - sprites nuevos (src/assets_enemies2.js, cargado tras assets.js)
Nombres y frames EXACTOS (contrato; no cambian). Todos miran a la DERECHA. Tamano final = base x2. `die` = 5 frames, 9 fps, no cicla (`Assets.animFrame(n,'die',ms)`). Los indices `die` van justo despues de los frames normales.
Uso: `Assets.sprite('enemy_fanner','walk:'+i)`, `Assets.animFrame('enemy_fanner','walk',t)`, `Assets.info(n).anims`.

| sprite | final | frames normales | anims (fps) | die |
|---|---|---|---|---|
| enemy_fanner (Espinoso) | 40x36 | 0 idle, 1 idle2, 2-5 walk, 6 aim (inflado), 7 fire | idle [0,1] 4; walk [0,2,1,3,4,5] 8; aim [6]; shoot [7,1] 8 | 8-12 |
| enemy_shield (Escudero) | 48x48 | 0 idle, 1 idle2, 2-5 walk, 6 wind, 7 bash, 8 rec | idle [0,1] 4; walk [0,2,1,3,4,5] 7; bash [6,7,8] 10; wind [6]; rec [8] | 9-13 |
| enemy_moth (Polilla) | 40x40 | 0-3 alas (arriba, media, abajo, media2), 4 charge, 5 throw | fly [0,1,2,3] 14; charge [4]; throw [5,0] 8 | 6-10 |
| enemy_sower (Sembrador) | 44x44 | 0 idle, 1 idle2, 2-5 walk, 6 sow-down, 7 sow-up | idle [0,1] 4; walk [0,2,1,3,4,5] 7; sow [6,7,0] 8 | 8-12 |
| enemy_blinker (Espectro) | 40x48 | 0 float, 1 float2, 2 fade (alpha .4 + anillo), 3 fade2 (alpha .15), 4 slash-wind, 5 slash-hit | idle [0,1] 5; fade [2,3] 10; slash [4,5,0] 12 | 6-10 |
| enemy_scorcher (Ascua) | 56x32 | 0 idle, 1 idle2, 2-5 slither, 6 wind (enrollado), 7 dash (estirado), 8 rec (jadeo) | idle [0,1] 4; walk [0,2,1,3,4,5] 9; charge [6,7] 10; rec [8] | 9-13 |
| enemy_mini_bulwark (Coloso) | 64x64 | 0 idle, 1 idle2, 2-5 walk, 6 bash-wind, 7 bash, 8 stomp-wind, 9 stomp, 10 rec | idle [0,1] 3; walk [0,2,1,3,4,5] 6; bash [6,7] 8; stomp [8,9] 8; rec [10] | 11-15 |
| enemy_mini_hive (Madre Colmena) | 64x64 | 0 idle, 1 idle2, 2-5 float, 6 spit, 7 acid, 8 swell, 9 burst | idle [0,1] 3; float [0,2,1,3,4,5] 7; spit [6]; acid [7]; swell [8,9] 8 | 10-14 |

Nota: `idle` del Espectro/Polilla se usa tambien como "flotar". Los sprites del Espectro en `fade` ya llevan alpha y anillo dibujados; `fx_blink_ring` es el anillo en el SUELO del punto de reaparicion.

Proyectiles / VFX (anim `loop` en los de varios frames, salvo indicado):
| sprite | final | frames | notas |
|---|---|---|---|
| proj_thorn_small | 16x8 | 0-1 (`loop` 10fps) | espina del Espinoso, apunta a la derecha (rotar al angulo) |
| proj_frost_orb | 24x24 | 0-1 (`loop` 8fps) | orbe de hielo centrado |
| fx_spore_zone | 96x96 | 0 arm (punteado), 1-2 active (`active` [1,2] 4fps) | centrado, disco que ocupa todo el lienzo (r=48 final); escalar a r deseado (r 30..55 de juego => escala r/48 sobre el canvas) |
| fx_fire_cell | 44x44 | 0-2 (`loop` 10fps) | celda de 22 px de juego; centrada |
| fx_blink_ring | 48x48 | 0-1 (`loop` 8fps) | anillo violeta en el suelo, centrado |
| fx_shield_spark | 24x24 | 0 | chispa blanca centrada (usar con `fx.part`) |
| fx_freeze_ring | 40x16 | 0-1 (`loop` 6fps) | aro de hielo bajo los pies del jugador, centrado |

Helpers de dibujo (para extender): `Assets._h` expone `addV, V, Pclosed, Ppoly, Pblob, Prr, Pcirc, dyingFrames, DIE_ANIM, PH, OLC, rrand, puff, mkCanvas`.

# Swarm Hand v2 - protagonista
`player` (24x24 -> 48x48): ahora Marlo, el Tahur (mapache gris azulado, chaleco teal, visera jade, abanico de cartas en vez de espada). Indices de frame y anims IDENTICOS a v1 (idle, walk, attack, attack_hit, roll, hurt, die; frames 0-23).


---
# Aldea v3 "Rescoldo" (src/assets_village.js, cargado tras assets_ui.js; solo arte, sin logica)
Script clasico que extiende `window.Assets`. Mismo estilo (contorno grueso, color plano + sombra + brillo). Todos los tamanos "final" = base x2 = pixeles reales en el canvas 960x540. Los NPC miran a la DERECHA (voltear con `scale(-1,1)`). `t` SIEMPRE en milisegundos (`performance.now()`/`Date.now()`), igual que `Assets.animFrame`.

## 1) Funcion principal
`Assets.drawVillage(ctx, t, opts)` dibuja la aldea completa en 960x540 (cielo, suelo, caminos, edificios, props, NPCs, humo, luciernagas, luz).
opts (todos opcionales):
- `time`: 0..1 ciclo (0 = dia, 0.5 = ocaso [defecto], 1 = noche) o `'dia'|'ocaso'|'noche'`. Interpola cielo, tinte y luces. Nunca queda ilegible (tinte maximo ~55 %, la fogata/farolas/portal abren luz).
- `actors`: `[{ y, draw(ctx) }]` entidades a ordenar con el decorado por `y` (pies). Marlo va aqui: `{y: marlo.y + pies, draw: c => c.drawImage(...)}`. Un actor con `y` menor que el `sort` de un prop se dibuja detras de el.
- `npcs`: `true` (defecto: dibuja los 6 NPC idle en su sitio) | `false` (los dibujas tu con `Assets.drawNPC`) | `{ grum:{anim:'work', flip:true, x, y, hidden:true}, ... }` (override por NPC).
- `light` (true): capa de luz/tinte/brillos; `false` para dibujarla aparte con `Assets.drawVillageLight(ctx, t, opts)` (despues de actores y antes de la UI).
- `fireflies` (true), `smoke` (true: humo de la chimenea, olla y chispas), `vignette` (true).
`Assets.villageTime(name)` -> numero (`'dia'->0`, `'ocaso'->0.5`, `'noche'->1`).

## 2) Datos para la logica: `Assets.VILLAGE`
- `VILLAGE.w/h` 960/540; `VILLAGE.walk` = `{x:20,y:290,w:920,h:200}` zona caminable sugerida.
- `VILLAGE.spots`: `{ marloStart:{x,y}, portalReturn:{x,y}, bonfire:{x,y}, portal:{x,y}, forge:{x,y}, board:{x,y}, archive:{x,y}, tent:{x,y}, cart:{x,y} }` (px; y = base/puerta de cada edificio; `portal` = donde ponerse para entrar).
- `VILLAGE.npcs`: `{ grum:{name,title,x,y,flip,color,icon...}, vesper, rufo, ulalume, lanudo, castana }`. `x,y` = PIES del NPC (ancla), `flip` = orientacion por defecto.
- `VILLAGE.colliders`: `[{x,y,w,h,id}]` rectangulos sugeridos (edificios, anvil, cart, fogata, olla, troncos, vallas).
- `VILLAGE.props`: lista de props `{id,spr,x,y,sort}` (x,y = ancla bottom-center del sprite; `sort` = y de ordenacion).

## 3) NPCs (6)
Sprites `npc_grum`, `npc_vesper`, `npc_rufo`, `npc_ulalume`, `npc_lanudo`, `npc_castana`. TODOS 40x42 base = **80x84 final**, ancla = pies en (40, 80): `ctx.drawImage(Assets.sprite('npc_grum',0), x-40, y-80)`. Frames comunes: 0 idle, 1 idle2 (inspira), 2 parpadeo, 3-6 accion, 7 hablar (boca pequena), 8 hablar (boca abierta), 9 feliz (ojos ^ ^).
Anims: `idle` (respira + parpadeo cada ~5 s), `work` (accion propia), `talk` (mueve la boca), `happy`.
| NPC | animal / rasgo | `work` |
|---|---|---|
| grum | oso grande marron, pañuelo rojo, delantal de cuero, martillo al hombro | martillazo con chispas (golpea hacia la derecha-abajo: yunque a su derecha) |
| vesper | zorra delgada naranja/blanca, orejas altas, capa verde con papeles clavados | escribe con pluma en un pergamino |
| rufo | mapache grueso gris oscuro/antifaz negro, sombrero granate con pluma, chaleco mostaza, mochila ENORME | cuenta monedas (la moneda salta) |
| ulalume | buho morado, ojos amarillos enormes, sombrero de cartomante, cartas flotando | baraja/gira las cartas |
| lanudo | carnero crema, cuernos enroscados, baston, sentado en un tronco (ya incluido en el sprite) | gesticula/cuenta batallitas, golpea el baston |
| castana | erizo rosado, gorro de chef, delantal, cuchara | remueve la olla |
Helpers: `Assets.drawNPC(ctx, name, x, y, t, {anim:'idle', flip:false, scale:1, shadow:true, alpha:1, tOff})` (dibuja sombra + frame animado; x,y = pies). `Assets.NPC_NAMES`.
Retratos/emotes: `portrait_<npc>` (96x96 final, marco incluido; frames 0 neutro, 1 feliz, 2 hablando). `Assets.drawPortrait(ctx, name, x, y, {mood:0|1|2, size:96})` (x,y esquina sup. izq.).
Emotes sueltos: `emote` 16x16 base = 32x32 final, frames 0 corazon, 1 '!', 2 '?', 3 nota musical, 4 '...', 5 moneda, 6 destello, 7 gota de sudor. Se dibujan sobre la cabeza (~y-90).

## 4) UI de aldea
- `ui_bubble`: 9-slice de globo de dialogo, 24x24 base = 48x48 final, **borde de corte 16 px** por lado; frames 0 crema (NPC), 1 violeta oscuro (Marlo/narracion), 2 dorado (encargo). `ui_bubble_tail` 14x10 base = 28x20 final, mismos 3 frames, apunta ABAJO (rotar/voltear para arriba).
  `Assets.drawBubble(ctx, x, y, w, h, {style:0|1|2, tail:'down'|'up'|null, tailX:<x absoluta de la punta>, alpha:1})`: x,y = esquina sup. izq. de la caja; padding de texto recomendado 12 px. Colores de texto: estilo 0 `#2a1e3c`, estilo 1 `#fdf6e3`, estilo 2 `#3a2410`.
- `ui_mark_gold` / `ui_mark_green` (marcador '!' de misión: dorado = encargo nuevo, verde = completado/forjable): 14x22 base = 28x44 final, frames 0-3 (brillo girando), anim `shine` 6 fps. Poner centrado sobre la cabeza (y-96) con rebote `sin(t/300)*3` por codigo.
- `ui_key_e` 18x18 base = 36x36 final, frames 0 normal, 1 pulsada; anim `pulse` 2 fps. `ui_key_tab` 28x18 base = 56x36 final (mismos frames). `ui_arrow` flecha ABAJO 14x14 base = 28x28 final, frames 0-1 (anim `bob` 3 fps); rotar para otras direcciones.
- `fx_portal_glow` 64x64 base = 128x128 final, 4 frames (anim `loop` 6 fps): brillo del portal para dibujar centrado con `globalCompositeOperation='lighter'`. (drawVillage ya lo pone en el portal.)

## 5) Props / edificios como sprites sueltos (por si quieres componer tu escena)
Ancla = bottom-center salvo cielo/suelo (origen 0,0 a 960x540). Tamano final:
`vil_sky` 960x540 (frames 0 dia, 1 ocaso, 2 noche) | `vil_ground` 960x540 (transparente arriba, camino y plaza horneados) | `vil_forge` 192x152 | `vil_anvil` 44x28 | `vil_board` 128x136 (anim `wave` 3 fps, 3 frames) | `vil_archive` 144x192 | `vil_portal` 168x192 (anim `swirl` 8 fps, 6 frames) | `vil_tent` 144x128 | `vil_pot` 52x48 (anim `fire`, 3 frames) | `vil_cart` 136x104 | `vil_bonfire` 80x68 (anim `fire` 10 fps, 6 frames) | `vil_tree0` 112x144, `vil_tree1` 88x140, `vil_tree2` 88x120 (anim `sway` 1.2 fps, 2 frames) | `vil_lantern` 28x84 | `vil_torch` 24x68 (anim `fire` 9 fps, 4 frames) | `vil_fence` 64x32 | `vil_barrel` 32x40 | `vil_crate` 36x32 | `vil_hay` 44x28 | `vil_bush` 48x32 | `vil_bunting` 200x48 (anim `sway` 2 fps, 3 frames) | `vil_sign` 88x68 | `vil_cloud` 96x32 (2 frames).

## Notas finales Aldea v3 (valores reales del codigo)
- `VILLAGE.npcs[n]` = `{name, title, x, y, flip, color, top, sw, off}`: `top` = altura de la cabeza sobre los pies (px, para anclar burbuja/marcador `!`: y - top - 8), `sw` = radio X de sombra. Posiciones: grum (108,340), vesper (352,348), rufo (744,436 flip), ulalume (772,352 flip), lanudo (438,410), castana (538,352). Interaccion sugerida a <56 px de (x,y).
- `VILLAGE.spots`: marloStart (470,440), portalReturn (850,360), bonfire (480,402), portal (872,330; el arco ocupa x 788-956, y 116-308), forge (130,308), board (300,308), archive (715,308), tent (560,308), cart (668,426).
- Burbuja: la caja visible ocupa `x+2..x+w-2, y+3..y+h-4`; con `tail:'down'` la colita sale por debajo (+20 px), con `'up'` por arriba (-14 px). Sin `tail` (`tail:null`) solo caja.
- Orden de dibujo: cada prop tiene `sort`; los actores usan SUS PIES (`y`). Marlo con `y` > 308 queda delante de los edificios; con y<308 detras.
- `Assets.drawVillageLight(ctx,t,opts)` incluye vineta y el brillo del portal. Coste medido: ~5 ms/frame para `drawVillage` completo (Chromium headless).
- Vista previa: `tools/asset-preview/index.html?game=card-swarm` (seccion "Aldea Rescoldo": hora, animacion de NPC, colisiones). Capturas: `studio/docs/capturas-aldea/`.


---
# Aldea nueva (vista inclinada) (src/assets_village_iso.js, tras assets_village.js; solo arte, PLAN-ALDEA Fase 2)
Solo se usa con la aldea nueva, la de por defecto desde la Fase 4 de PLAN-ALDEA (la postal clásica de Ajustes no lo llama). Los datos del mapa y de las colisiones siguen en `aldea_map.js` y `aldea_iso.js`. El contrato de datos es `G.Aldea.layout`: `{ walk, spots, npcs, colliders, grid: { tile, w, h, cells }, iso: true }`. Este archivo solo dibuja.

**API de `Assets.villageIso`**:

| Función o campo | Qué hace |
|---|---|
| `drawWorld(ctx, IV, o)` | Devuelve `true` si ha dibujado. Solo dibuja con `IV.P.name === 'inclinada'`; con el rombo devuelve `false` y dibuja el núcleo. `IV` es `G.AldeaIso`. `o = { now, time: 'dia' \| 'ocaso' \| 'noche', npcs, actors, mark, calm }`. Opcional `o.st`: campos que sustituyen a los de `IV.artState()` solo en este dibujo (p. ej. `{ level: 6, statue: true, plots: [2, ...] }`; lo usa la cinemática del amanecer; no escribe en el guardado). Pinta el suelo, los objetos de pie ordenados por profundidad (edificios, accesorios, piezas de parcela, guirnaldas, NPC y actores), el fantasma de Marlo si queda tapado, las partículas y los halos. |
| `plotDone(p, now)` | El núcleo la llama cuando una parcela pasa a terminada. Rehornea solo ese trozo de suelo y anima "se levanta" durante 2,5 s. |
| `ground()` | Devuelve el lienzo del suelo, o `null` si aún no se ha dibujado. |
| `mem()` | Devuelve `{ canvases, bytes, mb, ground, gs, gk, bs, by: { suelo, b, p, g, ban, sw, actor, tinte, azul, halo, velo } }`. |
| `nightVeil(IV, o)` | Para la cinemática del amanecer. Devuelve `{ veil, s }`: un lienzo del mapa entero (pantalla del mapa, sin cámara, a escala `o.s`, 0,25 por defecto) con el velo de noche (`o.a`), los huecos de las mismas luces del horneado de noche y su calor (`o.warm`) pintado encima. Se hornea una vez por clave; `free()` lo suelta. |
| `free()` | Suelta todos los lienzos. Lo llama `G.startGame`. |
| `stats` | `{ groundBakes, groundMs, spriteBakes, spriteMs, lastBakeMs, lastDrawMs }`. |
| `buildingSig(id)` | Huella de los píxeles del sprite del edificio, para las pruebas. |
| `BUILD_IDS`, `PIECES` | Listas de ids de edificios y de piezas. |

**Datos que lee**:
- `IV.artState()` (en `aldea_iso.js`) devuelve `{ level, statue, plots[6], ann, seen, biomes, sets, b: { forge, board, portal, archive, cart, tent, workshop } }`. `ann` es el id de la ÚNICA parcela bloqueada anunciada (`IV.announced()`: la del siguiente jefe en orden; `''` si no hay ninguna o durante el flujo de cuenta nueva): solo esa lleva la pieza `sign` (el cartel); las demás bloqueadas dibujan valla y suelo de ceniza, sin cartel. Si `ann` falta (p. ej. un `o.st` o un estado de pruebas sin él), el arte las anuncia todas como antes. Los estados `b` van de 0 a 2 y salen del guardado; la tabla está en el README, Fase 2.
- Edificios del mapa: `h` es la altura del alero (los rótulos van debajo) y `top` la altura total del sprite (rótulo alternativo y caja de toque).
- Parcelas: `parts[1|2] = [{ k, x, y, w?, col? }]`. `k` es una pieza de `PIECES`; una entrada sin `k` es solo colisión.
- Actores (`aldea.js`):
  - `hero: true` marca a Marlo para el fantasma.
  - `tint: [x, y, w, h]` y `tintId` piden entintado de noche en un lienzo propio a 10 fps. Hoy solo lo usa el taller.

**Guía corta** (la versión completa está en la cabecera del archivo):

| Aspecto | Regla |
|---|---|
| Vista | Inclinada, K = 0,62. El suelo va aplastado; lo que está de pie, no. Edificios en 3/4: fachada sur más tejado visto desde arriba, sin caras laterales. |
| Contorno | `#1b1124`. Edificios a 3 lóg, accesorios a 2-2,4. Líneas interiores a 1-1,2 con un 40-45 % de alfa. |
| Color | Plano, con 1 sombra y 1 brillo. Luz desde arriba a la izquierda. |
| Sombras | De contacto, horneadas en el suelo. |
| Tamaño | Edificios de 200 lóg de alto como mucho. |
| Letreros | Con icono, sin texto en el mundo. Los rótulos a 17 los pinta `aldea.js`. |
| Noche | Tinte y luces horneados. Los personajes nunca se entintan. |

**Coste y variantes**:

| Calidad | Arte por fotograma | Lienzos |
|---|---|---|
| ALTA | 4 ms como mucho | 9 MB como mucho |
| BAJA | 2 ms como mucho | 3,5 MB como mucho |

- BAJA:
  - suelo y sprites a menor escala;
  - menos fotogramas de remolino, estandartes y llama azul;
  - sin humo, bichos ni halo vivo de los faroles;
  - el taller se entinta a 5 fps.
- Reducir destellos: sin parpadeo, pétalos, mariposas ni chispas; remolino quieto.

# Jefes v4 (J1): Pastor Corrupto, centauro-carnero (src/assets_boss.js, cargado tras assets_village.js; solo arte, sin logica)
Script clasico que extiende `window.Assets`. Estilo del juego (contorno grueso, color plano + sombra + brillo). Tamanos "final" = base x2. Todo mira a la DERECHA (el dibujo compuesto voltea con `facing`). `t` SIEMPRE en ms. Diseno: `DESIGN-v4-jefes.md` 3.2. Vista previa: `tools/asset-preview/index.html?game=card-swarm` -> seccion "Jefe" (selector de ataque/progreso, fase, vel., salto, herido/furia/desesperado/ventana/aturdido/inmune/rugido, partes rotas, muerte, anclajes). Capturas: `studio/docs/capturas-jefes-j1/`.

## 1) Dibujar al jefe compuesto (lo unico que necesita la logica)
`Assets.drawBoss('pastor', ctx, x, y, state)` dibuja sombra grande + aura + jefe + efectos propios (polvo, esporas, estrellas, aro de ventana, campo de inmunidad). Devuelve `{canvas,ox,oy,pose,layout}`.
- **(x,y) = posicion logica de la entidad = centro del cuerpo (circulo de colision `r` 74)**. El sprite se coloca solo: los pies quedan en `y + 88` (`Assets.BOSS.pastor.gy`), la sombra en `y + 82`. **Ordenar por profundidad con `y + 88`** (pies) contra Marlo.
- Tamano visual aprox.: 250 de alto x 250 de ancho (incl. cuernos y cayado en reposo: de y-182 a y+88; de x-100 a x+130). El circulo logico `r` 74 cubre el barril; cuernos/cabeza/cayado sobresalen (usar `bossAnchors` para hitboxes hijas).
- Coste medido: ~2.8 ms/frame en Chromium headless sin GPU (1 canvas 640x470 compartido + 20 drawImage). Cachea sprites una sola vez; no hay `shadowBlur`.
- `Assets.renderBoss('pastor', state)` -> `{canvas, ox, oy}`: solo el jefe (sin sombra/aura/fx de suelo), el canvas es COMPARTIDO y se sobrescribe en cada llamada (para subirlo a una textura Phaser: origen del suelo en (ox,oy), el pie queda en oy, la posicion logica en (ox, oy-88)).
- `Assets.drawBossShadow(ctx,x,y,state)` (sombra sola; con `state.lift` se encoge y oscurece = telegrafia del salto). `state.noShadow`/`state.noFx` desactivan sombra / aura+fx.

### state (todo opcional salvo `t`; el jefe no guarda estado propio, lo pintas desde tu IA)
| campo | tipo | efecto |
|---|---|---|
| `t` | ms | reloj para idle/trote/parpadeos (obligatorio) |
| `facing` | 1 / -1 | 1 mira a la derecha, -1 a la izquierda |
| `phase` | 1-3 | ojos: F1 naranja, F2 rojo, F3 blanco; F3 suma brasas en el lomo |
| `moving` | 0..1 o bool | trote de patas (4 frames, diagonales alternas) |
| `speed` | px/s | velocidad real: marca el ritmo de trote (65 F1 / 80 F2 / 95 F3 = lento y pesado; >=400 = galope) |
| `hurt` | 0..1 o bool | flash blanco sobre la silueta + retroceso + cabeza "dano" (usar 0.6-1 durante ~100 ms) |
| `broken` | `{cuernos,cayado,vellon}` bool | cuernos: muñones; cayado: palo astillado y SIN farol (ni brillo); vellon: manto quemado con grietas y brasas que suben |
| `windup` + `wp` | nombre + 0..1 | **telegrafia** del ataque; `wp` = progreso (tiempo/duracion_telegrafia). Sin `wp` hace bucle de 1,1 s (solo preview) |
| `strike` + `sp` | nombre + 0..1 | **golpe/ejecucion** del ataque; `sp` = progreso. `strike` tiene prioridad sobre `windup` |
| `lift` | px | altura del salto (0 = suelo). Con `lift>2` se pliegan las patas, el cuerpo se alza `lift` px y la sombra se achica |
| `enraged` | bool | Furia: ojos rojos, tinte rojo pulsante y llamas rojas de aura |
| `desperate` | bool | Exstasis del Rebano: cayado clavado, puas al maximo, ojos blancos, aura morada, anillo de runas, temblor. Equivale a `windup:'extasis'` |
| `exposed` | bool | ventana de dano: aro dorado en el suelo (fx_window_ring) + tinte dorado pulsante |
| `stun` | bool | aturdido tras chocar (embestida): cabeza gacha, estrellitas, cayado caido |
| `immune` | bool | puerta de fase (3 s): tinte azulado + campo de puntos alrededor |
| `roar` | 0..1 | rugido (intro / cambio de fase): cabeza arriba boca abierta, brazos abiertos, temblor |
| `dying` + `dt` | bool + ms | muerte (ver 4); `dt` = ms desde que muere; `Assets.BOSS.pastor.deathMs` = 3200 (a partir de ahi no dibuja nada) |
| `alpha` | 0..1 | transparencia global (p. ej. entrada) |

Nombres de ataque (`windup` / `strike`; `Assets.bossPoseNames()`): `barrido` (arco con cayado), `embestida`, `pisoton`, `salto`, `abanico`, `llamada`, `esporas`, `estampida`, `extasis`. Lectura de cada pose (para que la telegrafia por silueta funcione, regla 1 del doc):
| ataque | windup (wp 0->1) | strike (sp 0->1) |
|---|---|---|
| barrido | cayado se alza hacia atras/arriba sobre la cabeza, torso atras | barrido de 180 grados hacia delante, torso adelante, cabeza ruge |
| embestida | cabeza y cuernos bajan, agacha el tren delantero, la pata delantera escarba, polvo, ojos rojos, cayado como lanza | galope (`speed` >= 520), cabeza gacha, lineas de velocidad y polvo detras |
| pisoton | se encabrita (tren delantero arriba, patas plegadas, brazos arriba) | pisa de golpe: cuerpo +8 px, temblor, polvo (la onda la dibujas con `drawBossWave`) |
| salto | se agacha (cuerpo aplastado), ojos se encienden | aterrizaje: aplasta, cayado se clava hacia delante, polvo |
| abanico | puas del lomo se erizan y brillan, brazos abiertos, retrocede 3 px | puas al maximo con brillo naranja, rebote |
| llamada | cayado en vertical, cabeza arriba y aullido, anillo de runas moradas en el suelo, farol brillante | pisotazo con cayado |
| esporas | se encorva, el vellon tiembla y suelta nubes verdes (fx_spore_puff) | estallido de esporas |
| estampida | igual que embestida pero mas rapida/agitada | galope |
| extasis | (estado fijo) cayado clavado, aura morada | - |
Duraciones de telegrafia: las del doc (barrido 800, embestida 900, pisoton 700, salto 1000, abanico 600, llamada 800, esporas 1000, estampida 700 ms): el dibujo no impone tiempos, solo reparte la pose por `wp`.

## 2) Anclajes y hitboxes hijas
`Assets.bossAnchors('pastor', state)` -> objeto con `{x,y,r}` en px **relativos a (x,y) de la entidad**, ya con `facing` y `lift` aplicados (sumar a la posicion del jefe). Sigue las animaciones: usa el MISMO state que `drawBoss`.
| clave | que es | r | reposo (facing 1) |
|---|---|---|---|
| `body` | centro del barril (hurtbox de contacto) | 74 | (0, -4) |
| `head` | cabeza | 26 | (55, -105) |
| `cuernos` | parte rompible "cuernos" | 30 | (51, -130) |
| `cayado` | parte rompible "cayado" (farol) | 26 | (87, -58) |
| `vellon` | parte rompible "vellon" (lomo) | 34 | (-26, -40) |
| `hand` / `shoulder` / `mouth` / `eyes` / `staffTip` | mano que agarra el cayado, hombro, hocico (origen de esporas/rugido), ojos, punta del cayado | 12/10/10/8/8 | - |
| `feet` | suelo bajo el cuerpo (orden de profundidad) | 0 | (0, 88) |
| `groundShadow` | centro de la sombra | 86 | (0, 82) |
Valores de reposo exactos: llamar a la funcion (cambian con la pose, p. ej. en `embestida` la cabeza avanza a x=104 y en `barrido` el cayado sube a y=-126).

## 3) Piezas sueltas (sprites; anclas y pivotes para quien quiera recomponer)
Todos en `Assets.sprite(name, frame)`. El dibujo compuesto usa jerarquia cuerpo -> torso -> cabeza/hombros -> cuernos/ojos; mano y cayado por cinematica inversa simple (el brazo se estira 0,7-1,45x hasta la mano). Coordenadas en espacio L: origen = suelo bajo el centro del cuerpo, +x adelante, +y abajo (la entidad esta en (0,-88)).
| sprite | final | frames | pivote/ancla (px finales, dentro del sprite) -> colocacion en L |
|---|---|---|---|
| `boss_pastor_body` | 192x144 | 0-1 idle (respiracion, ~1,6 Hz) | arriba-izq en (-96,-174); rota/aplasta alrededor de los pies traseros (-55,-8) |
| `boss_pastor_leg` | 40x72 | 0-3 trote lado cercano (contacto, bajo el cuerpo, atras, levantada), 4-7 lado lejano (mas oscuro) | cadera (20,10) -> caderas en x -62 (lejana trasera), -50, 44 (lejana delantera), 56 (cercana delantera), y=-62. Diagonales en fase |
| `boss_pastor_torso` | 96x112 | 0 idle, 1 windup (puas erizadas), 2 golpe | cintura = centro-abajo (48,112) -> (46,-84); gira alrededor de la cintura |
| `boss_pastor_head` | 64x64 | 0 neutro, 1 rugido, 2 dano/aturdido | cuello (32,56) -> torso+(8,-80), escala x1,2 al dibujar |
| `boss_pastor_eyes` | 24x12 | 0 naranja, 1 rojo, 2 blanco | centro (12,6) -> cabeza (0,-33). Brillo aditivo aparte |
| `boss_pastor_horn_l` / `_r` | 48x64 | 0 entero, 1 roto (muñon) | base (16,60) -> cabeza (-20,-42) rot -0.42 (lejano) y (-6,-44) (cercano), escala 0,78 |
| `boss_pastor_staff` | 40x176 | 0-1 entero (farol, 6 fps), 2 roto | agarre (20,100) -> en la mano; punta de hierro 76 px bajo el agarre; farol 66 px sobre el agarre |
| `boss_pastor_arm` | 44x84 | 0 cercano, 1 lejano (oscuro), 2 punyo | hombro (22,12); mano a ~56 px |
| `boss_pastor_fleece` | 112x80 | 0 entero (manto + 8 puas moradas), 1 roto/brasas | base-centro (56,80) -> (-26,-96); se escala en y con `abanico` |
| `boss_pastor_portrait` | 96x96 | 0 neutro, 1 furia, 2 herido (marco incluido) | `Assets.drawBossPortrait('pastor', ctx, x, y, {size:96, mood:0|1|2})` (x,y esquina sup. izq.) para barra e intro |

## 4) Muerte espectacular (`dying:true, dt:ms`)
0-150 ms flash blanco; 0-800 tambalea (parpadeos blancos, temblor, rugido de dolor); 500 ms: cuernos, cayado y vellon salen despedidos girando (solo las piezas que no estuvieran ya rotas); 800-1800 cae de rodillas (patas plegadas, cabeza gacha); 1800-3200 se desintegra en brasas (cuadros + brasas aditivas). A los 3200 no pinta nada (puedes quitar la entidad). Recomendado: `fx.shake(12, 900)`, hit-stop 120 ms, y para "congelado de 400 ms" del Exstasis basta con no avanzar `dt`.

## 5) Telegrafias y ondas (dibujan en `ctx`, coordenadas de juego)
- `Assets.drawBossTele(ctx, kind, x, y, o)`: `kind` = `circle{r}` | `arc{r,inner,arc}` (barrido: `arc` 180 grados, `inner` 40 = rosquilla) | `cone{r,arc}` (abanico 70 grados) | `rect`/`lane{w,len}` (embestida 90x520, estampida 90x420) | `ring{r,th,gap}` (pisoton: anillo creciente con hueco de 60 grados y chevrones verdes en el hueco) | `donut{r,inner}` | `summon{r}` (llamada, morado con runas) | `spore{r}` (esporas, verde punteado que se cierra).
  `o`: `p` 0..1 progreso (relleno alfa 0,12->0,40 + capa de progreso), `a` angulo (rad), `color` (`red|green|purple|orange|gold|blue`; por defecto rojo, `summon` morado, `spore` verde), `fix` (por defecto `p>=0.75`: contorno SOLIDO = objetivo fijado; antes es discontinuo y animado), `sig:true` ataque firma (doble contorno), `t` ms. Alfa maximo ~0,4: Marlo siempre se ve debajo.
- `Assets.drawBossWave(ctx, x, y, r, {th:24, gap:rad (0 = sin hueco), a:centro del hueco, style:0 rojo|1 morado (extasis)|2 verde, alpha})`: onda anular con hueco, hecha con `fx_shockwave_seg` (un segmento por ~46 px).
- `Assets.drawBossVignette(ctx, W, H, p, '255,30,20')` vineta roja de ataque firma; `Assets.drawBossArenaTint(ctx, W, H, t, a)` tinte morado de arena del Exstasis.

## 6) VFX / proyectiles / arena / iconos nuevos (nombre, tam final, frames, ancla)
| sprite | final | frames (anim) | notas |
|---|---|---|---|
| `proj_boss_thorn` | 32x16 | 0-1 (`loop` 10 fps) | pua grande morada con punta naranja; apunta a la derecha (rotar al angulo); centrada |
| `fx_shockwave_seg` | 128x32 | 0 rojo, 1 morado, 2 verde | segmento de onda (lo usa `drawBossWave`) |
| `fx_boss_crack` | 96x96 | 0-2 (`grow`, no cicla) | grieta del suelo (salto, pisoton), centrada |
| `fx_part_break` | 128x128 | 0-4 (`burst` 14 fps, no cicla) | estallido al romper una parte; centrado en la parte |
| `fx_window_ring` | 128x128 | 0-3 (`loop` 8 fps) | aro dorado; el dibujo compuesto ya lo usa si `exposed` |
| `fx_boss_spike` | 28x44 | 0-3 (`rise` [0,1,2] 12 fps; `sink` [3,0]) | estaca de suelo (espinas del Salto, F2); ancla = base-centro (14,42) |
| `fx_charge_trail` | 96x56 | 0-3 (`puff` 10 fps) | polvo de la embestida; centrado, mira a la derecha (voltear segun direccion) |
| `fx_spore_puff` | 32x32 | 0-3 (`puff` 8 fps) | nube de espora/vellon, centrada (escalar 1-2,5x) |
| `obs_log` | 64x64 | 0 entero, 1 agrietado, 2 escombro | tronco de arena; ancla = centro del circulo de colision (32,40) -> dibujar en (x-32, y-40); r de colision 28 |
| `fx_thorn_patch` | 80x56 | 0-2 (`sway` [0,1,2,1] 3 fps) | zarzal de espinas de borde F2 (verde): ancla centro (40,38); escalable para cubrir la zona lenta |
| `trophy_pastor_horn` / `_staff` / `_fleece` | 32x32 | 0 normal, 1 ROTO (gris con aspa roja) | icono de parte para la barra (dibujar a 16x16 = escala 0,5) y trofeo de botin |
| `icon_weak` / `icon_resist` | 24x24 | 1 | flecha verde arriba / gris abajo (12 px a escala 0,5) |
Reusa existentes: `fx_fire_cell` (44x44, celdas del perimetro ardiendo F3, naranja), `shockwave` (onda sin dano del aterrizaje de la entrada), `smoke_big`, `explosion`.

## 7) Notas para la logica / HUD
- **No tapar a Marlo**: todas las telegrafias <= 0,4 de alfa y sin relleno solido; el jefe se ordena por `y + 88` (si Marlo esta mas abajo se dibuja delante). El aura/aro de ventana van en el suelo bajo el jefe.
- Entrada: `drawBoss` con `windup:'salto', wp` (agachado) -> `lift` creciente (aire) -> `strike:'salto'` al aterrizar + `shockwave` + `fx.shake(8,220)`. Rugido de intro/fase: `roar` 0->1 ~600 ms.
- Partes: hitboxes hijas = `bossAnchors().cuernos/cayado/vellon`; al romperse pon `broken.X=true` y lanza `fx_part_break` en el ancla.
- Cayado roto: sin farol (la Llamada del rebano pasa a gusanos); cuernos rotos: se ve el muñon; vellon roto: brasas visibles desde cualquier distancia.
- Nombres de jefes/fases para la barra: `Assets.BOSS.pastor` = `{name:'El Pastor Corrupto', title:'Bestia del Rebaño', phases:['El Rebaño','La Corrupción','Cenizas'], despair:'Éxtasis del Rebaño', r:74, gy:88, w:250, h:250, deathMs:3200}`; `Assets.bossIds()`, `Assets.bossInfo(id)`.
- Karceron y Letea (J2) usaran la misma API (`drawBoss(id,...)`, `bossAnchors`, `drawBossPortrait`); sus sprites iran en `assets_boss_karceron.js`/`assets_boss_letea.js` segun la lista 6.1 del diseno.


---
# Jefes v4 (J2): Karceron y Letea (src/assets_boss2.js, cargado tras assets_boss.js; solo arte, sin logica)
Misma API que el Pastor (`assets_boss.js` NO cambia): `Assets.drawBoss(id, ctx, x, y, state)`, `Assets.renderBoss(id, state)`, `Assets.bossAnchors(id, state)`, `Assets.drawBossShadow(ctx, x, y, state)` (para los jefes nuevos exige `state.id`), `Assets.drawBossPortrait(id, ctx, x, y, {size, mood})`, `Assets.BOSS[id]`, `Assets.bossIds()` (= pastor, karceron, letea), `Assets.bossInfo(id)`. `Assets.bossPoseNames(id)` devuelve los nombres de ataque (sin id = los del Pastor, como antes). `drawBossTele` se AMPLIA con kinds nuevos (los viejos no cambian). (x,y) = centro del cuerpo (circulo de colision `r`); ordenar por profundidad con `y + Assets.BOSS[id].gy`. Todo en px de juego (final = base x2), `t` en ms. Vista previa: `tools/asset-preview/index.html?game=card-swarm&boss=karceron|letea` (seccion "Jefe": selector de jefe, ataque, progreso, estados, partes rotas, muerte, anclajes, arena de ejemplo; y seccion "Arbol de forja"). Capturas: `studio/docs/capturas-jefes-j2/`.
Coste medido (Chromium headless sin GPU, mediana de 700 frames con ataques variados, jefe + sombra + aura + fx): Pastor 0,9 ms, Karceron 1,9 ms, Letea 1,6 ms por frame. Un canvas compartido por jefe con rect sucio (solo se limpia/copia lo dibujado); sin `shadowBlur`; resplandores con sprites cacheados.

| id | `r` (cuerpo) | `gy` (charco: pies/sombra) | tamano visual | deathMs | fases (barra) | desesperado |
|---|---|---|---|---|---|---|
| `karceron` | 90 | 78 | torso+cabeza 256 de ancho, y -142..+118; brazos de reposo hasta x +-250, y +190; al atacar los brazos llegan a ~400 px | 3600 | Despertar / La Fragua / Marea de lava | Réquiem de Fuego |
| `letea` | 80 | 56 | cuerpo 224x128 y estanque 360x128 (y -52..+120); cuellos+cabezas hasta y -230 / x +-180 en reposo; mordisco hasta 320 px desde la base del cuello | 3600 | Tres memorias / Marea / Antídoto | Coro del Olvido |
`Assets.BOSS[id]` = `{id, name, title, r, gy, w, h, deathMs, windups, phases, despair, parts}` (`parts` de Karceron: `maza grillete nucleo` r34; de Letea: `acid ice bolt` r26).

## State comun (todo opcional salvo `t`)
`t` ms | `phase` 1-3 (ojos/tinte; Letea F3 = sangre muda, tinte verde toxico) | `hurt` 0..1 (flash blanco) | `enraged` | `desperate` (pose fija del ataque desesperado) | `exposed` (ventana: aro dorado + tinte) | `stun` (derribo: cabeza gacha, brazos/cabezas caidos, estrellas) | `immune` (puerta de fase: tinte azul + campo punteado) | `roar` 0..1 | `dying`+`dt` (ms desde la muerte; a `deathMs` no pinta nada) | `alpha` | `windup`+`wp` (telegrafia, wp 0..1) | `strike`+`sp` (ejecucion, sp 0..1; tiene prioridad) | `noShadow` / `noFx` (quita sombra / aura+efectos de frente). Sin `wp`/`sp` las poses hacen bucle (solo preview).
**Karceron** (se dibuja de frente: NO se voltea con `facing`; `facing` solo desplaza un poco la mirada):
- `broken:{maza, grillete, nucleo}` bool. `maza`: el brazo DER desaparece (queda un muñon; la logica coloca `obs_karceron_arm` como cobertura); `grillete`: el IZQ desaparece y queda una cadena suelta, sin cadena sobre el pecho; `nucleo`: nucleo hecho esquirlas, pecho entreabierto y modo hambriento.
- `open` 0..1 pecho abierto (si no se da: lo deduce de `windup:'erupcion'` y `desperate`). Para la ventana de 4 s: `open:1, exposed:true`.
- `sunk` 0..1 hundido en la lava (1 = invisible, los brazos se desvanecen) | `emerge` 0..1 entrada (~1500 ms: 0 = bajo tierra con grietas de lava y ceniza; 0.35 empieza a subir; 1 = completo) | `hungry` (ojos rojos, mas brasas; se activa solo con `broken.nucleo`) | `moving`/`speed` (arrastre: ondas en el charco).
- `tx,ty` punto de impacto del martillazo, relativo a (x,y) (se recorta a 400 px) | `aim` rad (centro del arco del `barrido`; direccion del `aliento`) | `stuck` (tras el golpe, maza clavada en tx,ty).
- Ataques (`windup` / `strike`; `Assets.bossPoseNames('karceron')`): `martillazo` (brazo DER: wp la maza sube sobre el hombro; sp 0-0.4 baja a (tx,ty) y se clava, salpica lava; despues temblor), `barrido` (brazo IZQ: wp se arma en el extremo del arco (aim-70 grados); sp barre 140 grados con la cadena arrastrando), `brasas` (ambos brazos arriba, cabeza atras, brasas; sp: golpean el suelo), `aliento` (cabeza hacia `aim`, mandibula abierta; en sp sale el chorro de fuego desde `mouth` hasta 560 px siguiendo `aim` cada frame), `costillas` (puas de hueso asoman entre las costillas, brazos al pecho; sp: las abre), `erupcion` (wp abre el pecho y el nucleo late; sp: pulso naranja de r 250 desde el pecho), `penitentes` (brazos arriba, cadenas laxas, grilletes brillan), `marea` (se hunde un poco, brazos abiertos, ruge, grietas de lava alrededor del charco; sp: golpea el suelo), `requiem` (= `desperate`: semi-hundido, pecho abierto, brazos al cielo, ojos blancos).
**Letea** (`facing` 1/-1 voltea cuerpo y cola; cabezas y cuellos usan coordenadas absolutas relativas a (x,y), no se voltean):
- `submerge` 0..1 (0 fuera, 1 hundida: desaparece bajo la linea de agua con cuellos y cabezas, burbujas y ondas) | `emerge` 0..1 entrada (~1800 ms: el cuerpo sube, luego cada cabeza emerge escalonada 300 ms en orden acid, ice, bolt; la ultima ruge) | `roar`.
- `heads:{acid:H, ice:H, bolt:H}`, `H = {windup, wp, strike, sp, aim, tx, ty, hurt, broken, regrow, cauter, exposed, down}`:
  - ataques de cabeza (`windup`/`strike`): `mordisco` (cualquiera: wp tira atras y abre la boca; sp 0-0.45 se lanza en linea recta 320 px desde la base del cuello hacia `aim` y 0.45-1 vuelve), `escupitajo` (acid: se yergue y brilla verde; sp: embiste 36 px y escupe), `aliento` (ice: inhala; sp: boca abierta + niebla helada en cono de 420 px hacia `aim`), `rayo` (bolt: mira al cielo, chisporrotea; sp: baja la cabeza), `coro` (canta; arcos de sonido).
  - `aim` rad hacia donde ataca | `tx,ty` (opcional) posicion ABSOLUTA de la cabeza, manda sobre la animacion (la logica puede mover la cabeza ella misma y usar `bossAnchors` para el hitbox) | `hurt` 0..1 (cabeza "dano" + brillo blanco) | `broken` = cabeza cortada (muñon corto con herida abierta de su color) | `regrow` 0..1 (brote que crece en el muñon; a 0.97 vuelve la cabeza entera) | `cauter` 0..1 (llamas sobre el muñon; con 1 queda un muñon negro sin rebrote) | `exposed` (aro dorado en la cabeza) | `down` (cabeza caida).
- Ataques de cuerpo (`windup`/`strike` en el state raiz): `coletazo` (wp se enrosca; sp la cola barre 360 grados a radio 85-225 con estela; empieza en el lado opuesto a `facing`), `sumersion` (wp: se hunde con burbujas; sp: emerge con erupcion de agua; maneja `submerge` solo si no se pasa), `marea` (se yergue, cabezas arriba, rugido), `plañideras` (las 3 cabezas cantan con brillo morado), `coro` (= `desperate`: cabezas arriba cantando; combinar con `heads.X.strike:'coro'` si se quiere cada una por separado). Los nombres de cabeza (`mordisco`, `escupitajo`, `aliento`, `rayo`) tambien salen en `Assets.bossPoseNames('letea')`.

## Anclas (`Assets.bossAnchors(id, state)`, `{x,y,r}` relativas a (x,y); siguen la animacion: usar el MISMO state que `drawBoss`)
**karceron** (reposo): `body` (0,0) r90 | `skull` (0,-102) r30 | `maza` (205,30) r34 = cabeza de la maza (parte Brazo-Maza; con martillazo/stuck = (tx,ty) recortado) | `grillete` (-170,112) r34 = mano IZQ (parte Brazo-Grillete) | `nucleo` (0,-10) r34 (pecho; la logica lo activa solo en ventana) | `mouth` (0,-66) (origen del aliento) | `chest` (0,-10) (origen de costillas y erupcion) | `shoulderR/L` (+-98,-58) | `elbowR/L` (+-169,12) r16 | `feet` (0,78) | `groundShadow` (0,86) r130. Con `broken.maza/grillete` el ancla de la parte pasa al hombro.
**letea** (reposo, las cabezas oscilan +-9 px): `body` (0,0) r80 | `acid` (-140,-109) | `ice` (8,-170) | `bolt` (132,-122) (r26: centro de cada cabeza; cabeza cortada = el muñon) | `mouth_acid/ice/bolt` (origen de proyectil/cono: 26 px delante de la cabeza) | `neckBase_acid/ice/bolt` (-52,-24) (0,-34) (52,-24) | `tail` (punta de la cola, reposo (-204,54)) r30 | `feet` (0,56) | `groundShadow` (0,64) r170. Mordisco: la cabeza llega a `neckBase + 320*(cos aim, sin aim)`.

## Telegrafias nuevas: `Assets.drawBossTele(ctx, kind, x, y, o)` (mismas `o`: `p` 0..1, `a`, `color`, `fix`, `sig`, `t`; alfa maximo ~0,4)
| kind | parametros | uso |
|---|---|---|
| `mace` | `r:90` | martillazo: circulo rojo con la sombra de la maza que cae y mira |
| `meteor` | `r:55` | lluvia de brasas: naranja (lava/fuego persistente) con aspa de impacto |
| `ribs` | `n:12, len:420, a` | estallido de costillas: lineas radiales finas con flechas |
| `breath` | `r:560, arc:50 grados (rad), sweep:40 grados (rad), a` | aliento: cono + arco de barrido con flecha |
| `erupt` | `r:250` | erupcion: anillo rojo con ondas que convergen |
| `flood` | `rect:{x,y,w,h}, islands:[{x,y,r}]` | marea de lava: suelo se tine de naranja y se agrieta; islas blancas pulsantes; `p` = cuenta atras |
| `acid` | `r:50` | escupitajo: verde con burbujas |
| `frost` | `r:420, arc:40 grados (rad), a` | aliento helado: cono azul con cristales (origen = boca de la cabeza) |
| `bolt` | `r:45` | rayo: amarillo con aspa de rayo |
| `bubbles` | `r:140` | sumersion: marca roja de emersion con burbujas |
Sirven los viejos: `donut {r:240, inner:110}` coletazo, `lane {w:70, len:320}` mordisco (origen = `neckBase`), `arc {r:340, inner:110, arc:140 grados}` barrido de grilletes, `summon {r}` penitentes/plañideras. `drawBossBand(ctx, x, y, a, len, th, o)` = ola/marea: (x,y) centro del borde delantero, `a` direccion de avance, `len` ancho perpendicular, `th` grosor detras del borde, `o.gaps:[[desde,hasta],...]` huecos en px a lo largo del borde (0..len), `o.style` 'water'|'lava', `o.tele:true` (rojo con flechas, usa `o.p`), `o.alpha`, `o.t`.

## Arena y VFX (funciones; (x,y) siempre = centro del circulo de colision; r = radio de colision del juego)
- `Assets.drawPillar(ctx, 'bone'|'crystal', x, y, {hp:0..1, rebuild:0..1, struck:bool, alpha})`: elige entero (hp>0.5), agrietado (>0) o escombro (0); con hp 0 y `rebuild`>0 se dibuja el aviso de reconstruccion. Ordenar por `y`+18.
- `Assets.drawLavaPool(ctx, x, y, r, t, {alpha})` (r 70) | `drawWaterPool(ctx, x, y, r, t, {acid:bool, alpha})` (agua r90, acido r50) | `drawEmberPatch(ctx, x, y, r, t, a)` (r~30) | `drawIsland(ctx, x, y, r, {lit:0..1, crack:bool, alpha, t})` (r120) | `drawLightning(ctx, x, y, p, {r, scale, t})` (p 0..1: aparece, destella y se apaga; (x,y) = punto de impacto) | `drawLavaFlood(ctx, rect, islands, t, a)` (marea activa: lava con borde amarillo en cada isla; dibujar las islas despues) | `drawLavaEdge(ctx, rect, margin, t, a)` (borde de lava de la F2).
- Sprites (final, ancla): `obs_bone_pillar` 60x96 (frames 0 entero, 1 agrietado, 2 escombro, 3 reconstruyendo; ancla (30,66)) | `fx_lava_pool` 160x160 (disco r70 centrado; anim `bubble`) | `fx_lava_tile` 64x64 tileable (`flow`) | `fx_island_stone` 256x256 (disco r120; 0 normal, 1 iluminada, 2 agrietada) | `fx_ember_patch` 72x72 (3 fr) | `fx_boss_crack_lava` 96x96 (3 fr `grow`) | `fx_lava_splash` 96x96 (5 fr `burst`) | `proj_ember_big` 32x32 (3 fr `loop`, cae hacia abajo, centrado) | `proj_bone_spike` 28x12 (2 fr `loop`, apunta a la derecha, centrada) | `obs_karceron_arm` 112x64 (brazo caido como cobertura: 0 entero, 1 agrietado; ancla centro) | `boss_karceron_mace` 80x128 (maza suelta; agarre en (40,100)).
- Letea: `fx_water_pool` 200x200 (disco r90; `ripple`; escalar r/90) | `fx_acid_puddle` 120x120 (disco r50; `bubble`) | `obs_crystal_pillar` 52x104 (0 entero, 1 agrietado, 2 escombro, 3 reflejo de rayo; ancla (26,78)) | `fx_lightning_strike` 96x320 (3 fr `strike`; punto de impacto = (48,312)) | `proj_acid_glob` 28x28 (2 fr `loop`) | `fx_water_splash` 96x96 (5 fr `burst`) | `fx_letea_pond` 360x128 (estanque propio, ya incluido en el dibujo del jefe) | `boss_letea_head_acid|ice|bolt` 64x64 (0 neutro, 1 preparacion, 2 ataque, 3 dano, 4 herida abierta, 5 brote, 6 cauterizada; cuello en (10,32), centro (28,32), mira a +x) | `boss_letea_body` 224x128 (0 idle, 1 hundiendose, 2 emergiendo) | `boss_letea_tail` 96x64 (aleta de la punta; union en (8,32)).
- Piezas de Karceron (por si se recompone): `boss_karceron_cavity|torso` 192x160 (0 cerrado, 1 abriendo, 2 abierto), `_skull` 80x80 (0 neutro, 1 rugido, 2 dano; cuello (40,72)), `_eyes` 56x16 (3 fases), `_shoulder` 72x64, `_bone` 28x80 (hueso largo, se estira), `_joint` 44x44, `_hand_l|r` 68x72, `_stump`, `_core` 56x56 (0 latido, 1 expuesto, 2 roto), `_lava_pool` 224x80.
- Retratos: `boss_karceron_portrait`, `boss_letea_portrait` (96x96, mood 0 neutro, 1 furia, 2 herido) via `drawBossPortrait`. Trofeos (32x32, frame 0 normal / 1 ROTO con aspa roja; dibujar a 16x16 = escala 0,5): `trophy_karceron_mace` `trophy_karceron_shackle` `trophy_karceron_core` `trophy_letea_acid` `trophy_letea_ice` `trophy_letea_bolt`. Icono de debilidad/resistencia con etiqueta: `Assets.drawWeakIcon` (ver Arbol).

## Notas para la logica / HUD (J2)
- Marlo nunca queda tapado por telegrafias (alfa <= 0,4, sin relleno solido); el jefe se ordena por `y + gy`. Los brazos de Karceron se ven delante de Marlo si este esta mas abajo que `y + gy`.
- Karceron: la maza clavada y los brazos al atacar salen fuera del circulo `r`; usar `bossAnchors().maza/grillete` para las hitboxes. El pulso de la erupcion y el chorro del aliento ya los dibuja el jefe (solo visual; el dano lo pone la logica).
- Letea: para el mordisco pasa `heads.X.windup='mordisco', wp` y luego `strike`, con `aim`; el hitbox sigue `anchors[X]`. `submerge` y `emerge` dibujan burbujas y ondas solos; el splash de la emersion sale en `sumersion` (strike) y en la entrada.
- Ventanas: `exposed` (aro dorado en el suelo; en Karceron ademas aro sobre el nucleo si `open>0.5`; en Letea, `heads.X.exposed` marca una sola cabeza).

---
# Arbol de forja (Fase 2b) (src/assets_tree.js, tras assets_boss2.js; solo arte)
Todo dibuja en `ctx` con coordenadas de juego (960x540), sin `shadowBlur`. Colores de etiqueta = `G.TAGS` (`Assets.TREE_TAGS`): fire `#ff7a2a`, ice `#6ac8ff`, lightning `#ffe45a`, poison `#7be34a`, blood `#d02048`, steel `#b8c0cc`, neutral `#c8b8e8`.
- `Assets.drawTreeNode(ctx, x, y, o)`: marco del nodo (centro x,y). `o`: `type` ('root'|'C'|'M'|'P'|'X'|'S'|'Ma'|'R'), `tag`, `state` ('locked'|'avail'|'owned'|'excluded'), `choice` ('A'|'B'|null; para M comprado resalta esa mitad), `sel` bool (anillo de seleccion), `t` ms, `r` (28 por defecto), `dim`. Dibuja halo pulsante (`avail`), base, mitades A|B (`M`), anillo punteado (`X`), anillo dorado (`S`, `Ma` con 4 puntas), hexagono (`R`), candado (`locked`), relleno+brillo y destello (`owned`), aspa roja (`excluded`). NO dibuja el icono ni el nombre ni el coste.
- `Assets.drawTreeIcon(ctx, name, x, y, s, o)`: icono centrado de radio ~s (12-15 en un nodo de 28). `name`: `root card upgrade passive branch set mastery rank trunk tag_fire tag_ice tag_lightning tag_poison tag_blood tag_steel`. `o.color` (defecto: color de la etiqueta / blanco), `o.dim`. Devuelve false si el nombre no existe (usar `G.Cards.glyph` para los iconos de carta existentes).
- `Assets.drawTreeLink(ctx, x0, y0, x1, y1, o)`: conector entre CENTROS de nodos. `o`: `state` ('locked' gris | 'avail' punteado animado | 'owned' brillante con puntos que fluyen), `color`, `kind` ('and' | 'or' rombo central | 'xor' "V" punteada roja), `inset` (radio a recortar en cada extremo; 28), `t`.
- `Assets.drawTreeTab(ctx, x, y, tag, o)`: pestana 48x48 (x,y = esquina sup. izq.; incluye 'neutral' para el tronco); `o`: `sel`, `dim`, `t`, `badge` (numero de nodos disponibles, chapa dorada).
- `Assets.drawTreeBurst(ctx, x, y, p, color)`: destello al comprar (p 0..1, ~600 ms): anillo + rayos aditivos.
- `Assets.drawWeakIcon(ctx, tag, x, y, {resist:bool, mult:'1.25', size:24})`: icono de etiqueta con flecha verde arriba (debilidad) o gris abajo (resistencia, icono apagado) y multiplicador opcional a la derecha; (x,y) = esquina sup. izq.
- Sprites: `tree_tag_<tag>` (48x48; frame 0 color, 1 apagado) para fire ice lightning poison blood steel neutral; `tree_ico_<name>` (32x32, blanco, para tintar) para root card upgrade passive branch set mastery rank trunk.

---
# Audio familias P1 (Bosque y Cripta) (src/sfx_fam1.js, tras sfx.js; solo audio)
Procedural WebAudio, se llama igual que el resto: `Assets.sfx('nombre', {pitch=1, vol=1, vary=0.1})` (pitch +-10 % por defecto; devuelve false si aun no hay gesto, si esta silenciado o si se supera el limite). Limites por nombre: <= 4 voces simultaneas y una separacion minima (ms) para que muchos enemigos no saturen. `Assets.sfxNames()` y `Assets.renderSfx/exportSfxWav` los incluyen; `Assets.sfxFam1[nombre]` = `{kind, fam, min}`. Los SFX existentes no cambian.
Tipos: **tele** = telegrafia (bajo, tono distintivo; usar `vol` ~0.6-1 al inicio del aviso, NUNCA en el impacto), **impact** = golpe/disparo/explosion, **move** = movimiento/ambiente.

| Nombre | Tipo | Cuando llamarlo |
|---|---|---|
| `lamb_bleat` | move | Cordero corrupto: aparicion/muerte esporadica (min 140 ms) |
| `thorn_shot` | impact | Zarzal dispara espina(s) (min 60) |
| `moth_flutter` | move | Polilla de lana volando/cargando (min 120) |
| `wool_puff` | impact | Orbe de lana lanzado / impacto del orbe (min 80) |
| `spore_puff` | tele | Micelio: inicio del `arm` de 900 ms (min 150) |
| `zampona_pipe` | tele | Zamponero: inicio del `cast` de 500 ms (min 300) |
| `dog_bark` | tele | Perro pastor: inicio del ladrido de 450 ms (dos ladridos; min 300) |
| `dog_dash` | move | Perro pastor: arranque del arreo (min 150) |
| `bone_rattle` | move | Esqueleto: traqueteo al andar/aparecer (min 130) |
| `bone_arrow` | impact | Arquero de huesos lanza el hueso (min 70) |
| `skull_explode` | impact | Calavera explosiva detona (min 90) |
| `skull_roll` | tele | Calavera rodante: inicio del `wind` de 600 ms y del aviso del segundo tramo (min 200) |
| `skull_bounce` | impact | Calavera rodante rebota en pared (min 80) |
| `chain_rattle` | tele | Guardian de cadenas: grillete/cadena durante el `wind` de 700 ms (min 160) |
| `chain_throw` | move | Guardian lanza la cadena (min 120) |
| `chain_hit` | impact | La cadena alcanza al jugador (ralentiza; min 120) |
| `shield_bash` | impact | Carcelero: golpe/empellon de escudo (min 120) |
| `ember_crackle` | move | Ascua (magma): chisporroteo al moverse (min 100) |
| `lava_trail_hiss` | move | Salamandra/Ascua dejando rastro (min 150) |
| `lava_pool` | tele | Charco de lava: al empezar el `arm` de 600 ms (burbujeo; min 160) |
| `soul_whisper` | tele | Alma prisionera: inicio del `fade` de 500 ms (min 250) |
| `soul_blink` | move | Alma prisionera: teletransporte (min 150) |

Consejos: llamar a los `tele` una vez al empezar el aviso (no por frame); los `move` a lo sumo cada 0.3-1 s por enemigo; para un enjambre usar `vol` 0.5-0.7 si hay > 5 en pantalla. Vista previa: `tools/asset-preview/index.html?game=card-swarm` (los `tele` tienen borde dorado).


---
# Familias P1 (Bosque y Cripta) (src/assets_fam1.js, cargado tras assets_enemies2.js; solo arte, sin logica)
Script clasico que extiende `window.Assets`. Mismo estilo que `assets_enemies2.js`. Diseno: `DESIGN-v5-biomas.md` A.3, A.4, C.4-A. Todos miran a la DERECHA (voltear con scale -1). Tamano "base" x2 = final (px reales del canvas devuelto por `Assets.sprite`). `die` = 5 frames, 9 fps, no cicla, indices justo despues de los normales (`Assets.animFrame(n,'die',msDesdeMuerte)`). Los frames se precomponen al cargar: en juego es un `drawImage`. `Assets.FAM1 = {bosque:[nombres], cripta:[nombres]}` lista todo. Ancla sugerida de enemigos: pies = (final_w/2, final_h-4).
Paleta (para que 100 enemigos se lean): Bosque = lana crema/negra, puas moradas, ojos naranja, granate, corteza marron. Cripta = hueso, hierro gris, magma naranja, cuero/rojo oscuro. Ninguna usa el verde/azul/rojo planos de los sprites antiguos.

## Bosque
| sprite | base -> final | frames (indices) | anims (fps) | notas |
|---|---|---|---|---|
| `enemy_bos_cordero` | 20x20 -> 40x40 | 11: 0-1 idle, 2-5 walk, 6-10 die | idle [0,1] 4; walk [0,2,1,3,4,5] 9; die | oveja crema con cara negra y puas moradas en el lomo (`worm`) |
| `enemy_bos_zarzal` | 24x24 -> 48x48 | 13: 0-1 idle, 2-5 walk, 6 aim, 7 fire, 8-12 die | idle 3; walk 7; aim [6]; fire [7]; shoot [7,1] 8; die | arbusto de corteza con espinas moradas (`archer`; Zarzal mayor = mismo sprite a escala 1,15 + tinte). `aim` = espinas amarillas y cuerpo inflado; `fire` = una espina saliendo a la derecha |
| `enemy_bos_perro` | 26x18 -> 52x36 | 14: 0-1 idle, 2-5 walk, 6 bark, 7-8 dash, 9-13 die | idle 4; walk 11; bark [6]; dash [7,8] 14; die | border collie negro/crema con collar granate; `bark` = hocico arriba y boca abierta con rayitas de sonido (anillo rojo lo pone el juego) |
| `enemy_bos_polilla` | 20x20 -> 40x40 | 11: 0-3 fly, 4 charge, 5 throw, 6-10 die | fly [0,1,2,3] 14 (`idle` = igual); charge [4]; throw [5,0] 8; die | polilla de lana crema/marron con antenas naranja. `charge` lleva el orbe de lana con anillo azul claro entre las patas |
| `enemy_bos_zamponero` | 20x24 -> 40x48 | 9: 0-1 idle, 2-3 cast, 4-8 die | idle [0,1] 4 (`walk` = igual, 6 fps); cast [2,3] 6; cast_hold [3]; die | fauno de cuernos de cabra, tunica granate, zampona. `cast` 3 = anillo morado y notas |
| `proj_wool_orb` | 12x12 -> 24x24 | 2 | `loop` [0,1] 8 | orbe de lana crema con anillo azul claro punteado (azul = ralentiza), centrado |

Reusados SIN arte nuevo (como pide el doc): Jabalí = `boar`; Micelio = `enemy_sower`; espina del Zarzal = `proj_thorn_small` (16x8 final, apunta a la derecha); Zarzal mayor = `enemy_bos_zarzal` x1,15 con tinte oscuro. No hay pieles de Jabalí (el doc no las pide).

## Cripta
| sprite | base -> final | frames (indices) | anims (fps) | notas |
|---|---|---|---|---|
| `enemy_cri_esqueleto` | 20x22 -> 40x44 | 11: 0-1 idle, 2-5 walk, 6-10 die | idle 4; walk [0,2,1,3,4,5] 8; die | esqueleto con garrote, grillete y paño violeta (`worm`) |
| `enemy_cri_arquero` | 22x22 -> 44x44 | 13: 0-1 idle, 2-5 walk, 6 aim, 7 fire, 8-12 die | idle 4; walk 8; aim [6]; fire [7]; shoot [6,7,1] 8; die | calavera con capucha violeta y arco de hueso; `aim` = cuerda tensa + flecha encajada |
| `proj_bone_arrow` | 16x6 -> 32x12 | 2 | `loop` [0,1] 10 | flecha de hueso con plumas naranja, apunta a la derecha (rotar al angulo), centrada |
| `enemy_cri_calavera_exp` | 18x18 -> 36x36 | 12: 0-3 walk, 4-5 lit, 6 prime, 7-11 die | walk [0,1,2,3] 9 (`idle` = igual); lit [4,5] 10; prime [6]; die | calavera flotante con mecha y grietas de magma; `prime` = hinchada, aro rojo, grietas blancas |
| `enemy_cri_calavera_rod` | 24x24 -> 48x48 | 15: 0-1 idle, 2-3 walk, 4 wind, 5-8 roll, 9 stun, 10-14 die | idle 3; walk [2,3] 5; wind [4]; roll [5,6,7,8] 16; stun [9]; die | calavera grande con aro de hierro y puas; `roll` gira 90 grados por frame con rayas de velocidad (el juego puede ademas rotar el sprite) |
| `enemy_cri_carcelero` | 26x26 -> 52x52 | 14: 0-1 idle, 2-5 walk, 6 wind, 7 bash, 8 rec, 9-13 die | idle 4; walk 7; wind [6]; bash [6,7,8] 10; rec [8]; die | casco de hierro con ranura naranja y puerta de celda como escudo (`shield`). `wind` = escudo atras con marco naranja, `bash` = impacto, `rec` = jadeando y bajo |
| `enemy_cri_salamandra` | 30x16 -> 60x32 | 11: 0-1 idle, 2-5 slither, 6-10 die | idle 3; slither [0,2,1,3,4,5] 8 (`walk` = igual); die | lagarto negro con grietas de magma y vientre naranja. El charco es `fx_fire_cell` (existente) |
| `enemy_cri_guardian_cadenas` | 28x30 -> 56x60 | 14: 0-1 idle, 2-5 walk, 6 wind, 7-8 throw, 9-13 die | idle 3; walk 6; wind [6]; throw [7,8] 8; die | encapuchado rojo oscuro con cadenas cruzadas y candado dorado. `wind` = cadena girando sobre la cabeza; `throw` = brazo extendido (frame 8 con chispas) |
| `proj_chain` | 24x8 -> 48x16 | 3 | `loop` [0,1,2] 12 | cadena con gancho a la DERECHA (cabeza); rotar al angulo; centrada; para alargarla dibujar varios o estirar en x |
| `fx_chain_link` | 16x16 -> 32x32 | 1 | - | eslabon grande con halo azul claro: marca de impacto/ralentizado de la cadena (azul = ralentizado). Centrado |
| `enemy_cri_alma` | 22x26 -> 44x52 | 11: 0-1 float, 2-3 fade, 4-5 slash, 6-10 die | float [0,1] 5 (`idle` = igual); fade [2,3] 10; slash [4,5,0] 12; die | espiritu palido con uniforme de preso y grillete con cadena rota. Los frames `fade` ya llevan alpha y el anillo naranja en el suelo (sin `fx_blink_ring`); el resto alpha 0,9 |

Reusados sin arte nuevo: Ascua = `enemy_scorcher`; charco de lava = `fx_fire_cell` (44x44 final, centrado). Calavera explosiva usa la telegrafia circular existente.
Vista previa: `tools/asset-preview/index.html?game=card-swarm` -> seccion "Familias P1" (cada sprite con todas sus animaciones y prueba de 100 enemigos mezclados). Capturas: `studio/docs/capturas-p1/`.

---
# Audio familias P2 (Asfodelo del Olvido) (src/sfx_fam2.js, tras sfx_fam1.js; solo audio)
Mismo patron y API que P1: `Assets.sfx('nombre', {pitch=1, vol=1, vary=0.1})`; <= 4 voces por nombre y separacion minima (ms); `Assets.sfxNames()`, `renderSfx`, `exportSfxWav` los incluyen; `Assets.sfxFam2[nombre]` = `{kind, fam:'asfodelo', min}`. Tipos: **tele** (bajo, distintivo, solo al inicio del aviso, `vol` 0.6-1), **impact**, **move**. Los SFX existentes no cambian.
Timbres: charco = burbujas ascendentes; hielo = cristalino agudo; olvido = campana/zumbido turquesa que BAJA de tono (tiempo lento); anguila = chasquido seco (sin crepitar largo).

| Nombre | Tipo | Cuando llamarlo |
|---|---|---|
| `pond_swim` | move | Sanguijuela/Alma en charco: nada, ondas (min 160) |
| `pond_bubble` | tele | Sanguijuela: burbujas al inicio del aviso de emboscada de 500 ms (min 200) |
| `leech_lunge` | move | Sanguijuela: lance de 330 ms (min 110) |
| `frog_crouch` | tele | Rana: inicio de la agachada de 500 ms / circulo rojo (min 200) |
| `frog_hop` | move | Rana: despegue del salto (min 120) |
| `frog_land` | impact | Rana: aterrizaje (min 100) |
| `frog_splash` | impact | Rana: chapoteo al crearse el charco acido (min 110) |
| `head_emerge` | tele | Cabeza menor: brota del charco, 700 ms (min 220) |
| `head_bite` | impact | Cabeza menor: mordisco (min 90) |
| `head_regrow` | tele | Cabeza menor: inicio del rebrote de 8 s / su `regrow` (min 250) |
| `head_burn` | impact | Cabeza menor muere quemada (cauterizacion; Fuego) (min 100) |
| `medusa_charge` | tele | Medusa: carga de 450 ms del orbe (min 220) |
| `medusa_throw` | move | Medusa: lanza el orbe (min 110) |
| `orb_shatter` | impact | Orbe de hielo destruido por un golpe (min 80) |
| `olvido_sow` | move | Lirio: siembra la zona (min 140) |
| `olvido_chime` | tele | Zona del olvido: inicio del `arm` de 900 ms; tono que baja (min 260) |
| `olvido_hum` | move | Zona activa / jugador dentro (ralentizado, baja de tono; a lo sumo cada 1-2 s; min 400) |
| `eel_charge` | tele | Anguila: inicio del `wind` de 700 ms (min 200) |
| `eel_zap` | impact | Anguila: rayo instantaneo de 150 ms (seco y corto, distinto a rayos de cartas; min 90) |
| `eel_dash` | move | Anguila: arranque de la carga (min 130) |
| `priestess_chant` | tele | Sacerdotisa: inicio del `cast` de 500 ms (min 350) |
| `priestess_summon` | impact | Sacerdotisa: aparecen las 2 Almas (min 150) |
| `drown_whisper` | tele | Alma errante: susurro esporadico/aparicion (bajar `vol` en enjambre; min 260) |
| `drown_wail` | move | Alma errante: lamento al morir/disiparse (min 300) |

Consejo: con muchos enemigos usar `vol` 0.5-0.7 en `drown_*`, `pond_swim` y `head_*`. Vista previa: `tools/asset-preview/index.html?game=card-swarm` (los `tele` con borde dorado).


---
# Familias P2 (Asfodelo) (src/assets_fam2.js, cargado tras assets_fam1.js; solo arte, sin logica)
Script clasico que extiende `window.Assets` (mismo estilo y reglas que P1: miran a la DERECHA, base x2 = final, `die` = 5 frames 9 fps sin ciclo al final de los frames, ancla de enemigos = (final_w/2, final_h-4)). Diseno: `DESIGN-v5-biomas.md` A.5, C.4-A. `Assets.FAM2.asfodelo` lista todo. Paleta: verde azulado #2f6f6a, crema #e8e4d4, acentos acido #7be34a / hielo #6ac8ff / rayo #ffe45a; olvido #7fffe0.

| sprite | base -> final | frames (indices) | anims (fps) | notas |
|---|---|---|---|---|
| `enemy_asf_alma_errante` | 20x22 -> 40x44 | 11: 0-1 idle, 2-5 walk, 6-10 die | idle 4; walk [0,2,1,3,4,5] 8; die | voluta teal clara con alpha 0,8 YA horneado (no volver a aplicar alpha) |
| `enemy_asf_sanguijuela` | 18x10 -> 36x20 | 10: 0-1 swim, 2-3 lunge, 4 exposed, 5-9 die | swim [0,1] 7 (`idle` = igual); lunge [2,3] 14; exposed [4]; die | gusano oliva con franja roja y ventosa dentada; `exposed` = panza crema boca arriba |
| `enemy_asf_rana` | 26x22 -> 52x44 | 11: 0-1 idle, 2 crouch, 3 air, 4 land, 5 rest, 6-10 die | idle 3; crouch [2]; air [3]; land [4] (salpicaduras); rest [5]; hop [2,3,4] 6; die | rana verde acido, ojos saltones; `rest` = ojos cerrados y lengua fuera |
| `enemy_asf_medusa` | 24x28 -> 48x56 | 11: 0-3 float, 4 charge, 5 throw, 6-10 die | float/idle [0..3] 6; charge [4] (orbe azul entre tentaculos); throw [5,0] 8; die | proyectil: `proj_frost_orb` (existente, 12x12 base) |
| `enemy_asf_cabeza_menor` | 28x36 -> 56x72 | 17: 0-3 emerge, 4-5 idle, 6-7 bite, 8 stump, 9-11 regrow, 12-16 die | emerge [0..3] 7 sin ciclo; idle [4,5] 3; bite [6,7] 8 (6 = aviso, cabeza atras; 7 = embestida a +x, alcance ~+20 px final); stump [8]; regrow [9,10,11] 4 sin ciclo; die | cuello+cabeza de serpiente con cresta acido/hielo/rayo, incluye su aro de agua en la base (pies = base del aro) |
| `enemy_asf_lirio` | 22x24 -> 44x48 | 13: 0-1 idle, 2-5 walk, 6-7 sow, 8-12 die | idle 3; walk [0,2,1,3,4,5] 7; sow [6,7] 6; die | nenufar con flor crema y bulbo turquesa; `sow` = petalos abiertos con esporas |
| `enemy_asf_anguila` | 40x14 -> 80x28 | 14: 0-1 idle, 2-5 slither, 6 wind, 7 dash, 8 rec, 9-13 die | idle 4; slither/walk [2..5] 10; wind [6] (chispas, rayas encendidas); dash [7] (recta, boca abierta, estela); rec [8] (apagada, ojos X); die | |
| `enemy_asf_sacerdotisa` | 24x28 -> 48x56 | 12: 0-1 idle, 2-4 float, 5-6 cast, 7-11 die | idle 3; float/walk [2,3,4] 5; cast [5,6] 6; cast_hold [6]; die | el anillo morado del `cast` va dibujado a los pies |

## VFX / props (nombre, base -> final, frames, anims)
- `fx_pond_ripple` 48x24 -> 96x48, 3 fr (`ripple` 3 fps): SOLO anillos de ondas centrados (donde se oculta la Sanguijuela).
- `fx_pond` 80x48 -> 160x96, 3 fr (`ripple` 3 fps): charco fijo; agua de ~r36-40 final centrada en (80,52) con juncos y piedras (sobresalen del radio). Dibujar en el suelo, ordenar por y.
- `fx_olvido_zone` 48x48 -> 96x96, 3 fr: 0 = aviso (`arm`, aro punteado), 1-2 = activa (`active` 3 fps); disco turquesa #7fffe0 de r42 final centrado.
- `fx_lightning_lane` 32x32 -> 64x64, 3 fr (`loop` 18 fps): tile de rayo horizontal repetible en x (empalma en y central). Para el carril de 300 px: repetir y rotar al angulo; el rayo ocupa ~+-22 px de alto final.
- `fx_frog_acid` 30x30 -> 60x60, 3 fr (`bubble` 4 fps): charco acido de la rana (r28 final), centrado.
- `icon_olvido` 16x16 -> 32x32, 2 fr (`loop` 2 fps): reloj roto turquesa para el estado 'olvido' (dibujar a 16x16 = escala 0,5 si hace falta).
- `fx_ambush_bubbles` 24x24 -> 48x48, 4 fr (`rise` 8 fps, 3 = estallido): burbujas del aviso de emboscada/brote.
Vista previa: `tools/asset-preview/index.html?game=card-swarm` -> "Familias P1 y P2", familia Asfodelo, casilla "mezclar las 3 familias" (prueba de 100). Capturas: `studio/docs/capturas-p2/`. Nota: `sw.js` aun no precachea `assets_fam2.js`.

# Audio Tundra P3 (src/sfx_fam3.js, tras sfx_fam2.js; solo audio)
Mismo patron y API que P1/P2: `Assets.sfx('nombre', {pitch=1, vol=1, vary=0.1})`; <= 4 voces por nombre y separacion minima (ms); `sfxNames()`, `renderSfx`, `exportSfxWav` los incluyen; `Assets.sfxFam3[nombre]` = `{kind, fam:'tundra', min}`. Tipos: **tele** (glissando sostenido/ascendente o crujido en cadena, solo al inicio del aviso, `vol` 0.6-1), **impact** (golpe grave + ruido corto), **move** (bajo y sutil). Los SFX existentes no cambian. Con muchos enemigos: `vol` 0.4-0.6 en `ice_slide`, `ice_brake`, `snow_step`, `ice_step`, `wolf_run`, `bat_flap`.

| Nombre | Tipo | Cuando llamarlo |
|---|---|---|
| `ice_slide` | move | Derrape en hielo (jugador/enemigos); subtil, `pitch` segun velocidad (0.9-1.2), `vol` 0.5 en enjambre (min 260) |
| `ice_brake` | move | Frenada/cambio de sentido en hielo (min 220) |
| `snow_step` | move | Paso en nieve firme: crunch apagado (min 140; `vol` 0.5 enemigos) |
| `ice_step` | move | Paso en hielo: tic agudo y duro, distinto de la nieve (min 140) |
| `ice_crack` | tele | Hielo que se fisura antes de romperse (min 220) |
| `ice_break` | impact | Rotura de hielo (min 90) |
| `wind_gust` | tele | Aviso de rafaga de ventisca (min 600) |
| `cold_warn` | tele | Frio al 70 %: tiritona (min 700) |
| `cold_freeze` | impact | Frio al 100 %: Escarcha (min 800) |
| `cold_slow` | move | Jugador ralentizado por el Frio (tono que baja; min 500) |
| `heart_beat` | move | Latido, cuando el Frio > 85 % (cada ~1 s; min 380) |
| `campfire_crackle` | move | Hoguera cercana (<= 250 px): llamar cada ~1 s, `vol` por distancia (min 500) |
| `wolf_howl` | tele | Lobo de escarcha: howl/agacha de 700 ms (min 350) |
| `wolf_lunge` | move | Lobo: lance de 300 px/s (min 110) |
| `wolf_run` | move | Lobo/Lobezno: carrera (pasos; min 160) |
| `yeti_wind` | tele | Yeti: wind del empellon de 800 ms (min 300) |
| `yeti_bash` | impact | Yeti: empellon/golpe (min 110) |
| `yeti_step` | move | Yeti: pisada pesada (min 240) |
| `bat_flap` | move | Murcielago de hielo: aleteo errático (min 120) |
| `bat_screech` | tele | Murcielago: inicio de la linea de pica de 700 ms (min 250) |
| `bat_dive` | impact | Murcielago: impacto de la pica (min 110) |
| `stalag_crack` | tele | Estalagmita viva: fisuras/anillo de 800 ms (min 250) |
| `stalag_erupt` | impact | Estalagmita viva: erupcion de puas (min 110) |
| `snow_whisper` | tele | Espiritu de nieve: fade/remolino de 600 ms (min 260) |
| `snow_slash` | impact | Espiritu de nieve: tajo que empuja (min 100) |
| `hunter_aim` | tele | Cazador: aim de 700 ms (min 250) |
| `hunter_shot` | move | Cazador: disparo de la flecha helada (min 120) |
| `bear_roar` | tele | Oso polar: wind de 900 ms (rugido grave, un solo rugido a la vez; min 400) |
| `bear_charge` | move | Oso polar: arranque de la embestida (min 140) |
| `bear_slide` | move | Oso polar: patina 180 px al acabar (min 200) |
| `icicle_fall` | tele | Carambano que cae: silbido descendente (min 200) |
| `icicle_hit` | impact | Carambano impacta (min 80) |

## Ventisca ambiental: `Assets.wind(intensity)`
Bucle suave de viento (ruido filtrado con rachas y silbido). `intensity` 0..1 regula el volumen (se puede llamar cada frame o al cambiar ciclo: calma ~0.25, rafaga ~0.8); `Assets.wind(0)` lo apaga con fundido y libera los nodos. Sigue mute/volumen SFX/suspend. Devuelve false si apagado o sin gesto. `Assets.windLevel()` = ultimo valor.

## Musica `tundra`: `Assets.music.setTrack('tundra')`
Sin tocar `assets.js` ni la logica: `sfx_fam3.js` intercepta `Assets.music` (start/stop/setIntensity/setTrack/getTrack/tracks/isPlaying) y toca la pista en su propio contexto (62 BPM, Re menor/pentatonica, bajo grave + pad helado siempre; campanas con eco desde intensidad ~0.15, cristales desde ~0.4, pulso de corazon desde ~0.6). `setTrack('normal'|'boss')` vuelve a las originales y reanuda si estaba sonando. `tracks()` incluye 'tundra'; `renderMusic({track:'tundra',bars,intensity})` y `exportMusicWav` funcionan. No incluye aun `boss_yarlak` ni stingers (pendiente: piden hooks de Boss).


---
# Tundra P3 (src/assets_fam3.js, cargado tras assets_fam2.js; solo arte, sin logica; NO incluye a Yarlak = P4)
Script clasico que extiende `window.Assets`. Mismo estilo que P1/P2 (contorno #1b1124, color plano + sombra + brillo, miran a la DERECHA, base x2 = final, `die` = 5 frames 9 fps sin ciclo). `Assets.FAM3.tundra` lista todos los sprites. Diseno: `DESIGN-v5-biomas.md` B.1, B.3, C.4-B. `t` en ms. Ancla de enemigos = (final_w/2, final_h-4). Vista previa: `tools/asset-preview/index.html?game=card-swarm` -> "Familias" -> Tundra (hoja, anims, arena con parches, ventisca regulable, prueba de 100). Capturas: `studio/docs/capturas-p3/`.
Paleta: pelaje #e8eef5/#8fa4bf, hielo #9fd8ff/#5aa8e8/#2a4f8a/#1b2f66, marfil #f1ead2, ojos cian #5ff0ff. Acentos: lobezno orejas rosa palido; cazador bufanda ambar; lobo puas de hielo en el lomo; oso cristales azules + cicatriz; yeti cara azul + placa; murcielago alas de cristal + cuerpo indigo; estalagmita ojos ROJIZOS tenues; espiritu lila; chaman craneo de lobo + runas VIOLETA.

## Familia (9)
| sprite | base -> final | frames | anims (fps) | notas |
|---|---|---|---|---|
| `enemy_tun_lobezno` (worm) | 20x16 -> 40x32 | 11: 0-1 idle, 2-5 walk, 6-10 die | idle 4; walk [0,2,1,3,4,5] 9; die | cachorro esponjoso |
| `enemy_tun_cazador` (archer) | 24x28 -> 48x56 | 14: 0-1 idle, 2-5 walk, 6 aim, 7 shoot (suelta), 8 recupera, 9-13 die | idle 3; walk 7; aim [6]; shoot [7,8] 8; die | `aim` = arco tensado con flecha helada (proyectil `proj_ice_arrow`); sale por la derecha |
| `enemy_tun_lobo` (frostwolf) | 28x20 -> 56x40 | 15: 0-1 idle, 2-5 walk, 6 howl, 7 crouch, 8-9 lunge, 10-14 die | idle 3; walk 10; howl [6]; crouch [7]; lunge [8,9] 8; die | howl = hocico al cielo con ondas; crouch = agachada con orejas atras; lunge 8 en el aire, 9 aterrizando |
| `enemy_tun_oso` (boar) | 40x32 -> 80x64 | 15: 0-1 idle, 2-5 walk, 6 wind, 7-8 charge, 9 slide, 10-14 die | idle 3; walk 8; wind [6]; charge [7,8] 12; slide [9]; die | wind = cabeza baja y zarpa que escarba; slide = patina con las patas por delante y nieve |
| `enemy_tun_yeti` (shield) | 34x36 -> 68x72 | 24: 0-1 idle, 2-5 walk, 6 wind, 7 bash, 8 rec, 9 melt (placa agrietada y goteando), 10-14 die, y SIN PLACA: 15-16 idle_np, 17-20 walk_np, 21 wind_np, 22 bash_np, 23 rec_np | idle 3; walk 6; wind [6]; bash [6,7,8] 10; rec [8]; melt [9]; die; `idle_np walk_np wind_np bash_np rec_np` | Al perder la placa (30 de dano de Fuego) cambia a las anims `*_np`. `fx_ice_slab` = la placa suelta |
| `enemy_tun_murcielago` (moth) | 24x16 -> 48x32 | 11: 0-3 flap, 4-5 dive, 6-10 die | flap/idle/fly/walk [0..3] 14; dive [4,5] 10; die | |
| `enemy_tun_estalagmita` (sower) | 20x30 -> 40x60 | 12: 0 dormant, 1-2 wake, 3-4 erupt, 5-6 crawl, 7-11 die | dormant/idle [0]; wake [1,2] 8 sin ciclo; erupt [3,4] 10 sin ciclo; crawl/walk [5,6] 4; die | ojos rojizos TENUES (la del jefe es azul liso y sin ojos) |
| `enemy_tun_espiritu` (blinker) | 22x28 -> 44x56 | 11: 0-1 float, 2-3 fade, 4-5 slash, 6-10 die | idle/float/walk [0,1] 5; fade [2,3] 10; slash [4,5,0] 12; die | `fade` ya lleva alpha 0,42/0,16 y aro punteado en el suelo; el remolino es `fx_snow_whirl` |
| `enemy_tun_chaman` (warlock) | 26x30 -> 52x60 | 11: 0-1 idle, 2-3 walk, 4-5 howl, 6-10 die | idle 3; walk [2,3] 5; howl [4,5] 5; die | el aura r 200 la dibuja el juego (el sprite solo da las ondas del aullido) |

## Guardianes (variantes; MISMOS indices y anims que el Coloso/Madre Colmena)
| sprite | base -> final | frames | anims |
|---|---|---|---|
| `enemy_mini_yeti` (Yeti Centinela) | 32x32 -> 64x64 | 16: 0-1 idle, 2-5 walk, 6 bash-wind, 7 bash, 8 stomp-wind, 9 stomp, 10 rec, 11-15 die | idle [0,1] 3; walk [0,2,1,3,4,5] 6; bash [6,7] 8; stomp [8,9] 8; rec [10]; die. Hombreras y escudo de hielo (se derrite con Fuego) |
| `enemy_mini_ventisquero` | 32x32 -> 64x64 | 15: 0-1 idle, 2-5 float, 6 spit (carambano), 7 acid = ventisca local, 8 swell, 9 burst, 10-14 die | idle 3; float/walk 7; spit [6]; acid/blizzard [7]; swell [8,9] 8; die. Flota (sin patas) |

## Proyectiles y VFX (base -> final, frames, anims, ancla)
| sprite | final | frames | notas |
|---|---|---|---|
| `proj_ice_arrow` | 32x12 | 2 (`loop` 10) | flecha, apunta a la derecha, centrada |
| `proj_icicle` | 28x56 | 2 (`loop` 8) | carambano con la PUNTA ABAJO (cae), centrado |
| `fx_ice_slab` | 48x56 | 2 (0 entera, 1 agrietada; `melt` sin ciclo 3) | placa del Yeti, centrada |
| `fx_snow_whirl` | 72x72 | 4 (`loop` 8) | disco r ~33 final, centrado: remolino del Espiritu (ralentiza) |
| `fx_ice_crack` | 192x48 | 3 (`grow` 3 fps sin ciclo; `closed` [0], `open` [2]) | grieta horizontal centrada: 0 cerrada, 1 abriendose, 2 abierta (agua helada); rotar/escalar a lo largo |
| `obs_ice_pillar` | 52x104 | 3 (0 entero, 1 agrietado, 2 escombro) | pilar r 22; ancla de la colision = (26,82) final (base elipse en y 94): dibujar en (x-26, y-82). Azul liso sin ojos |
| `fx_campfire` | 40x48 | 4 (`burn` 8) | ancla (20,38) = centro del suelo de la hoguera |
| `fx_blizzard_tile` | 256x256 | 3 (`loop` 10) | loseta SIN costuras de rayas diagonales (20 grados), alfa propio |
| `fx_ice_block` | 44x44 | 3 (0 entero, 1 agrietado, 2 derritiendose; `melt` sin ciclo 3) | bloque del Alud, centrado |
| `fx_ice_burst` | 96x96 | 5 (`burst` 14 sin ciclo) | estallido de esquirlas (pilar roto, bloque), centrado |
| `fx_skid_trail` | 96x32 | 3 (`fade` 6 sin ciclo) | estela de derrape: dos rayones, apunta a la derecha (extremo derecho = el que patina); rotar |
| `fx_ice_breath` | 128x128 | 4 (`puff` 10 sin ciclo; `loop`) | nube de aliento helado, centrada (tick del Aliento polar) |
| `fx_snow_puff` | 64x64 | 4 (`puff` 12 sin ciclo) | polvareda de nieve (lance, patinazo, impacto), centrada ligeramente baja |
| `fx_ice_debris` | 96x64 | 3 (`glint` 3) | hielo roto en el suelo |
| `fx_snow_pool` | 96x64 | 3 (`idle` 2) | charco de nieve/aguanieve (ralentiza) |
| `decor_tundra` | 56x56 | 6: 0 cristales, 1 estalagmitas, 2 monton de nieve, 3 monton con hierba seca, 4 roca con nieve, 5 rama seca | ancla base-centro (28,52) |
| `tile_ice` | 64x64 | 6 | losetas de hielo SIN costuras (diagonales brillantes) |
| `tile_snow_patch` | 64x64 | 3 | losetas de nieve firme SIN costuras (PUNTOS) |
| `icon_frio` | 24x24 | 2 (0 normal, 1 helado; `loop` 2) | copo, icono del medidor |

## Bioma `tundra` (`Assets.setBiome('tundra')`)
- `Assets.biomes()` incluye `'tundra'`; `getBiome()` devuelve `'tundra'`; `biomeInfo('tundra')`. Se implementa por envoltorio sobre las funciones existentes (assets.js NO se toca): con tundra activa, `sprite('ground0..9')` = hielo (32x32 final), `rock/grass/mushroom/bush/bones/stump/grave/column/edge/torch/fog0/fog1/rune` = versiones de tundra (`runeN` vacias); `vignette()` por defecto azul; `drawFireflies()` dibuja nieve (`drawSnowfall`); `drawRitualGlow()` no hace nada; `decorate()` esparce `decor_tundra`; `addToPhaser` registra tambien `name@tundra:i`.
- `Assets.arena(w,h,{seed,wall,snowR})` en tundra -> `{canvas, torches:[], ritual:null, snow:[{x,y,r}], fires:[{x,y,r:64}], cracks:[{x,y,len,a}], pillars:[{x,y,r:22}]}`. Posiciones del doc B.1.1 escaladas por `w/1440` (`Assets.TUNDRA_SPOTS` = coordenadas base 1440x810). `snowR` 110 por defecto (90/70 en F3/F4: regenerar la arena o dibujar encima). El canvas lleva horneados: hielo con diagonales/brillos, 5 parches de NIEVE (disco crema con borde festoneado y PUNTOS + transicion de 24 px punteada), 5 grietas largas (visuales, seguras), estalagmitas decorativas del borde, viñeta azul. Las hogueras y los pilares NO estan horneados (dinamicos): usar `fires`/`pillars` con las funciones de abajo. Coste de generacion ~10 ms.

## Funciones de dibujo
- `Assets.drawBlizzard(ctx, t, intensity, o)`: capa de ventisca de PANTALLA. `intensity` = alfa del doc (0,15 calma / 0,45 rafaga / 0,6 desesperado; <=0 no dibuja). `o`: `w,h` (defecto el canvas), `px,py` centro despejado en pantalla (el jugador; defecto el centro), `clear` 330, `outer` 520 (bruma blanca sube a ~intensity*1,22 en `outer`), `quality` `'alta'|'media'|'baja'` (o 2|1|0; defecto alta), `wind` rad (0,35). Alta = bruma + 2 capas de rayas; Media = 1 capa; Baja = solo degradado estatico en bordes (sin particulas). **Orden de dibujo: mundo -> drawBlizzard -> telegrafias, proyectiles enemigos y barras del jefe -> HUD** (la funcion nunca dibuja encima de lo que pintes despues). Coste medido (Chromium headless SIN GPU, 960x540, mediana): ~0,8 ms por encima de un blit a pantalla completa en Alta/Media y ~0,1 ms en Baja; con GPU es menor. Un canvas de trabajo interno de media resolucion se reutiliza (sin asignaciones por frame).
- `Assets.drawSnowfall(ctx, w, h, t, {count 70, view})`: copos y destellos en coordenadas de mundo (= lo que hace `drawFireflies` en tundra).
- `Assets.drawCampfire(ctx, x, y, t, {r 64, scale 1, ring true, light true, alpha})`: hoguera con luz calida aditiva y aro punteado del radio de calor (`r`; en el desesperado pasar `r:120`, `scale` 1,4).
- `Assets.drawIcePillar(ctx, x, y, {hp 0..1, rebuild 0..1, struck, alpha})`: igual que `drawPillar` (entero hp>0,5, agrietado >0, escombro 0; con hp 0 y `rebuild`>0 aro de aviso + fantasma). (x,y) = centro de la colision; ordenar por y+12.
- `Assets.drawColdBar(ctx, x, y, value, t, {w 140, h 10, text true, frozen, alpha})`: icono de copo + barra 140x10 + "NN%"; `value` 0-100; marcas en 40 y 70; azul claro <40, mas blanco con pulso desde 70, borde destellante a 100 / `frozen`. (x,y) esquina sup. izq.; devuelve el ancho total (w+58). Pensada bajo la barra de vida.
- `Assets.drawColdVignette(ctx, W, H, value, t, {alpha})`: escarcha azul en bordes y esquinas (canvas cacheado + alfa): nada <20, suave 20-40, clara >=40, intensa >=70, blanqueada a 100.
- `Assets.drawFlake(ctx, x, y, r, {color, rot, alpha})`: copo vectorial suelto.

---
# Audio Yarlak P4 (src/sfx_yarlak.js, tras sfx_fam3.js; solo audio)
Mismo patron y API que P1-P3: `Assets.sfx('nombre', {pitch=1, vol=1, vary=0.1})` (pitch final +-10 % max), <= 4 voces por nombre y separacion minima `min` (ms); `sfxNames()`, `renderSfx`, `exportSfxWav` los incluyen; `Assets.sfxYarlak[nombre]` = `{kind, fam:'yarlak', min, dur}`. Tipos: **tele** (rumor/glissando que SUBE y se sostiene, solo al INICIO del aviso, `vol` 0.8-1), **impact** (golpe grave + ruido/cristal, al golpear), **move** (movimiento), **stinger** (jingle de evento, una vez). Cada ataque tiene su tele distinguible de su impacto (la tele nunca tiene golpe seco). Lo existente no cambia. Duraciones reales en `Assets.sfxYarlak[n].dur`.

## Musica `boss_yarlak` (78 BPM, Re menor, procedural, 4 capas)
- `Assets.music.setTrack('boss_yarlak')` al empezar la pelea (igual que 'tundra': intercepta `Assets.music`; `setTrack('normal'|'boss'|'tundra')` vuelve y reanuda). `tracks()` la incluye; `renderMusic({track:'boss_yarlak', bars, phase:1..4, despair:bool})` y `exportMusicWav` funcionan.
- Siempre: bajo grave, bordon de quinta fria y ventisca. **F1** ostinato de cuernos graves + golpe de hielo en 1 y 3 + campanas escasas; **F2** + aullidos de manada (glissando), mas golpes, mas campanas; **F3** + bombo "dum-dum" al ritmo del Corazon y coro de quintas, crujidos; **F4** + golpes en negras, barrido de ventisca ascendente cada 8 compases, coro grave; **desesperado** = F4 + triton disonante, golpes a corcheas, ventisca al maximo.
- **Cambio de fase**: `Assets.music.setPhase(n)` (1..4; lo mas claro, entra en el siguiente 1/16) o `Assets.music.setIntensity(v)` (con la pista activa: v < 0.375 -> F1, < 0.625 -> F2, < 0.875 -> F3, si no F4; ojo: los valores actuales de Boss 0.55 / 0.78 / 1.0 darian F2/F3/F4, usar 0.25 / 0.5 / 0.75 / 1.0). **Desesperado**: `Assets.music.setDespair(true)` (a < 8 %; `false` al terminar). `Assets.music.getPhase()`. Al llamar `setTrack('boss_yarlak')` se reinicia a F1 sin desesperado.
- Stingers por G.Boss.stinger (sin tocar boss.js): `G.Snd.V.stg_yarlak_<intro|p2|p3|p4|despair>` y `stg_yarlak_<part_tusk|part_armor|part_heart|window|death|victory>` delegan en los `yar_stg_*` de abajo.

## SFX y cuando llamarlos
| Nombre | Tipo | Cuando llamarlo |
|---|---|---|
| `boss_roar_yarlak` | tele | Rugido (~2,5 s): entrada y arranque del desesperado. Un solo rugido a la vez |
| `mammoth_step` | move | Pisada al caminar (cada ciclo de pata; F1-F4 `pitch` 1.0 -> 1.1 con la velocidad; min 240) |
| `yar_step_big` | impact | 3er paso de la entrada (shake 8/220) y onda de nieve |
| `yar_stomp_tele` / `yar_stomp` / `yar_ring` | tele / impact / move | Ataque 1 Pisoton: tele al inicio de los 1100 ms; `yar_stomp` al pisar; `yar_ring` al lanzar el anillo de hielo |
| `yar_spike_tele` / `yar_spike` | tele / impact | Estalagmita: aviso de 900 ms (`vol` 0.5 si hay 3 a la vez) / al brotar |
| `yar_charge_tele` | tele | Ataque 2 Embestida: inicio de los 1200 ms del carril |
| `yar_charge_go` | move | Arranque de la aceleracion (750 ms) |
| `yar_skid` | move | Inicio del tramo de derrape (220 px) |
| `tusk_crash` | impact | Choque contra pared/estalagmita (aturdido, ventana x1,35) |
| `yar_gore_tele` / `yar_gore` | tele / impact | Ataque 3 Cornada: inicio de los 950 ms / al barrer los colmillos |
| `yar_trunk` | impact | Golpe de trompa (empuje o remate; no hay ataque propio en B.2) |
| `yar_breath_tele` | tele | Ataque 4 Aliento: inicio de los 1150 ms |
| `ice_breath` | move | Inicio del barrido de 1,2 s (una vez; min 1000) |
| `yar_breath_tick` | impact | Cada tick de 7 + Frio (250 ms): `vol` 0.5 |
| `yar_call_tele` / `yar_call` | tele / move | Ataque 5 Llamada: inicio de los 900 ms / al invocar los lobos |
| `yar_slide_tele` | tele | Ataque 6 Alud: inicio de los 1000 ms |
| `yar_block_tele` | tele | Sombra de cada bloque (si se quiere por bloque; `vol` 0.5) |
| `yar_block` | impact | Cada bloque que cae (cada 220 ms, 8 seguidos: `vol` 0.6, `pitch` 0.9-1.1) |
| `yar_pulse_tele` | tele | Ataque 7 Latido gelido (firma): inicio de los 1300 ms (latidos que se aceleran = cuenta atras) |
| `yar_pulse` | impact | Estalla el pulso de r 280 |
| `yar_window_loop` | move | Pecho abierto: cada ~0,6 s mientras dura la ventana (min 380) |
| `yar_blizz_tele` | tele | Ataque 8 Ventisca blanca: inicio de los 1250 ms |
| `yar_blizz_wave` | move | Cada una de las 3 olas (cada 1,5 s) |
| `icicle_rain` | move | Desesperado: cada oleada de 12 carambanos (cada 1,4 s; min 800) |
| `yar_chasm` | impact | Se abre una grieta de hielo (F2+) |
| `yar_stg_intro` | stinger | Titulo de la intro (Boss.stinger('intro')) |
| `yar_stg_p2` / `p3` / `p4` | stinger | Transicion a F2 / F3 / F4 (junto con `setPhase`) |
| `yar_stg_despair` | stinger | Entra el desesperado (< 8 %), junto con `boss_roar_yarlak` si se quiere |
| `yar_stg_part_tusk` / `_armor` / `_heart` | stinger | Parte rota: Colmillo / Armadura / Corazon |
| `yar_stg_window` | stinger | Se abre la ventana de dano (inicio de los 4 s) |
| `yar_stg_death` | stinger | Muerte: desmoronamiento largo (~6,6 s); parar la musica antes |
| `yar_stg_victory` | stinger | Victoria / pantalla de botin (~4 s) |
Las telegrafias de ataque son las del ritmo B.2 (todas >= 900 ms) y estan hechas para durar menos que ellas; `min` evita que dos jefes/adds saturen. Viento ambiente de la arena: `Assets.wind(intensity)` (P3), subir a 0.9 en F4 y desesperado.


---
# Jefes v4 (P4: Yarlak, el Coloso Gelido) (src/assets_boss3.js; solo arte, sin logica)
Misma API que Pastor/Karceron/Letea: `Assets.drawBoss('yarlak', ctx, x, y, state)`, `renderBoss`, `bossAnchors`, `drawBossShadow(ctx,x,y,{id:'yarlak',...})`, `drawBossPortrait('yarlak', ctx, x, y, {size, mood})`, `bossPoseNames('yarlak')`, `Assets.BOSS.yarlak`, `bossIds()` (= pastor, karceron, letea, yarlak). Diseno: `DESIGN-v5-biomas.md` B.2 y C.4-B. Vista previa: `tools/asset-preview/index.html?game=card-swarm&boss=yarlak` (seccion "Jefe": ataque, telegrafia/golpe, progreso, fase 1-4, armadura, pecho abierto, derrape, partes rotas, muerte, anclajes, arena de Tundra con hogueras y pilares). Capturas: `studio/docs/capturas-p4/`.
**Orden de carga**: `<script src="src/assets_boss3.js">` va DESPUES de `assets_boss2.js` (envuelve sus funciones; `assets_fam3.js` ya esta cargado antes y aporta fx_ice_*, drawCampfire, drawBlizzard). Si falta `Assets.drawBoss` imprime un error y no registra nada.
Coste medido (Chromium headless sin GPU, 700 frames mezclando ataques, muerte, derribo y anclas): ~2,1 ms/frame (jefe + sombra + aura + fx). Un canvas compartido 640x520 con rect sucio; sin `shadowBlur`.

| dato | valor |
|---|---|
| `Assets.BOSS.yarlak` | `{id, name:'Yarlak', title:'El Coloso Gélido', r:96, gy:100, w:300, h:250, deathMs:3500, windups, phases:['Primera nevada','La manada','Corazón helado','Invierno eterno'], despair:'Invierno Eterno', parts:{colmillos:{r:30}, armadura:{r:46}, corazon:{r:24}}, windowColor:'#cfeeff', speeds:[55,65,75,85], eyes:[...4 colores]}` |
| (x,y) | centro del cuerpo = circulo de colision `r` 96. Pies en `y + 100` (ordenar por profundidad con `y + 100`), sombra en `y + 106` (elipse 176x48) |
| tamano visual | ~306 x 250: x -116..+190 (trasera a punta de colmillo/trompa), y -125 (placas) .. +104 (patas); con la trompa en alto llega a y -170 |
| `facing` | 1 mira a la DERECHA, -1 lo voltea (el dibujo compuesto se refleja; anclas y efectos tambien) |

## state (todo opcional salvo `t`)
`t` ms | `facing` | `phase` 1-4 (ojos: F1 azul claro, F2 blanco, F3 cian, F4 amarillo palido; **nunca rojo**; F2+ caen carambanos del flequillo, F3+ vaho en la trompa y costra del pecho agrietada) | `moving` bool/0..1 + `speed` px/s (ciclo de paso de 4 frames: cadencia `speed/70` ciclos/s, 2 pisadas por ciclo con polvo y cabeceo; con `speed` 0 y `moving` true usa 60) | `hurt` 0..1 (flash blanco + retroceso + cabeza "dano") | `broken:{colmillos, armadura, corazon}` bool | `armor` 0..1 (salud restante de la Armadura: las 5 placas del lomo se van rompiendo de atras hacia el cuello cuando `armor` baja de 0,8 / 0,6 / 0,4 / 0,2 / 0; las que estan a punto de caer salen agrietadas; `broken.armadura` = ninguna, solo munones) | `open` 0..1 pecho abierto (la costra se parte y se ve el Corazon grande; con `exposed:true` ademas aro blanco-azulado) | `windup`+`wp`, `strike`+`sp` (como en los demas; `strike` manda; sin `wp`/`sp` hacen bucle: solo preview) | `aim` rad (centro del aliento; direccion de la embestida) | `skid` 0..1 (derrape tras la embestida: cuerpo hacia atras, patas delanteras clavadas, nieve y rayones; pasar 1 mientras patina) | `enraged` (furia: tinte blanco-cian pulsante + brillo; no hay rojo) | `desperate` (= `windup:'invierno'`) | `exposed` (ventana: tinte + aro blanco-azulado en el suelo y sobre el Corazon si `open>0.5`) | `stun` (derribo/aturdido: cabeza gacha ojos cerrados, patas abiertas, estrellitas de hielo) | `immune` (puerta de fase: tinte azul + elipse punteada) | `roar` 0..1 (intro/cambio de fase: se encabrita, trompa arriba, boca abierta) | `dying`+`dt` | `alpha` (entrada entre la ventisca) | `noShadow` / `noFx`. `lift`/`emerge` se ignoran.
**Ataques** (`Assets.bossPoseNames('yarlak')` = `pisoton embestida cornada aliento llamada alud latido ventisca invierno`; para el ataque numero N del doc B.2 usar el nombre homonimo):
| ataque | windup (wp 0->1) | strike (sp 0->1) |
|---|---|---|
| `pisoton` | se encabrita (tren delantero y patas arriba, trompa en alto, ruge) | pisa de golpe: cuerpo +8 px, temblor 6, polvo (la onda: `drawBossWave(..., {style:3})`) |
| `embestida` | agacha el cuerpo, cabeza y colmillos hacia delante, la pata delantera escarba (alterna) y levanta nieve | galope con inercia (`speed` >= 400: cadencia 5 ciclos/s), cabeza gacha, rastro de derrape detras; al acabar pasar `skid:1` |
| `cornada` | agacha la cabeza y recoge la trompa, colmillos hacia abajo/atras | barre de abajo arriba (cabeza -0,68 rad) con estela blanca de la punta del colmillo |
| `aliento` | inhala: cabeza y trompa se alzan hacia `aim` (la trompa apunta, limitada a -66..+57 grados), vaho | cono de aliento polar desde la punta de la trompa (`anchors.breath`) hasta 480 px, sigue `aim` cada frame; el barrido de 30 grados lo hace la logica variando `aim` |
| `llamada` | cabeza atras, trompa en alto, boca abierta; anillo morado punteado en el suelo | pisotazo + rugido; el anillo sigue visible |
| `alud` | se alza, 4 bloques de hielo flotan sobre el lomo y las placas brillan | la trompa golpea hacia delante, los bloques salen despedidos hacia arriba |
| `latido` | se encorva, cabeza gacha, el Corazon late fuerte a traves de la costra (pecho se entreabre) | pulso de onda r 280 desde el pecho (lo dibuja el jefe) y el pecho se abre (`open` sube a 1); despues usar `open:1, exposed:true` durante la ventana |
| `ventisca` | se encabrita, trompa arriba, remolinos de nieve alrededor | ruge y pisa; remolinos al maximo (las olas las dibuja `drawBossBand(...,{style:'ice'})`) |
| `invierno` (= `desperate`) | (pose fija) planta en el centro, ruge, pecho abierto, ojos amarillos, anillo de carambanos girando en el suelo, ventisca alrededor | - |
Lo que cada pose dibuja ya solo es el jefe; el dano y las telegrafias las pone la logica.

## Anclas (`Assets.bossAnchors('yarlak', state)`, `{x,y,r}` relativos a (x,y), con `facing` aplicado; MISMO state que `drawBoss`)
| clave | que es | r | reposo (facing 1) |
|---|---|---|---|
| `body` | hurtbox de contacto | 96 | (0,0) |
| `head` | cabeza | 40 | (123,-38) |
| `colmillos` | parte rompible Colmillos (centro del colmillo cercano; con `broken.colmillos` pasa al munon) | 30 | (175,67); roto (154,26) |
| `armadura` | parte rompible Armadura (lomo) | 46 | (-26,-78) |
| `corazon` | parte rompible Corazon (pecho; apuntable solo con el pecho abierto) | 24 | (60,0) |
| `mouth` | boca/hocico (rugido) | 10 | (159,22) |
| `trunkTip` = `breath` | punta de la trompa = origen del Aliento polar | 12 | (195,102); con `aliento` apunta a `aim` (p. ej. aim 0,3: (267,-16)) |
| `chest` | origen del pulso del Latido | 0 | (60,0) |
| `tuskTip` / `tuskBase` / `tuskFar` | punta, raiz del colmillo cercano y raiz del lejano (la Cornada barre con la punta) | 8/10/10 | (184,82) / (146,10) / (134,6) |
| `eyes` / `hump` | ojos / joroba | 8/30 | (143,-36) / (-28,-92) |
| `plate0..plate4` | cada placa del lomo (de atras al cuello; sirven para lanzar `drawYarlakShards`) | 18 | (-84,-78) (-58,-102) (-30,-114) (0,-109) (30,-93) |
| `feet` / `groundShadow` | suelo bajo el cuerpo / centro de la sombra | 0/190 | (0,100) / (0,108) |
| `step` | `{u, impact}`: fase del ciclo de paso y envolvente 0..1 de la pisada (para `fx.shake`/`mammoth_step`); `Assets.yarlakGait(speed, t)` da lo mismo sin state | - | - |
Cambian con la pose (tilt, cabeza, trompa): llamar a la funcion cada frame. Las placas rotas siguen teniendo ancla.

## Telegrafias nuevas: `Assets.drawBossTele(ctx, kind, x, y, o)` (mismas `o`: `p` 0..1, `a`, `color`, `fix` (por defecto p>=0,7), `sig`, `t`; alfa maximo ~0,4; se amplian las de J1/J2)
| kind | parametros | uso en B.2 |
|---|---|---|
| `skidlane` | `w:110, len:560, skid:220, a` (origen (x,y), avanza hacia `a`) | Embestida: carril rojo + tramo de derrape punteado y mas claro con flechas blancas |
| `polar` | `r:480, arc:50 grados (rad), sweep:30 grados (rad), a` | Aliento polar: cono azul con flecha de barrido y bordes punteados (origen = `anchors.breath`) |
| `stalag` | `r:26` | aviso de 900 ms de cada estalagmita del Pisoton (circulo rojo con puas) |
| `block` | `r:50` | sombra de un bloque del Alud (cuadrado de hielo que cae sobre la cruz) |
| `avalanche` | `pts:[{x,y,fix}], r:50, stag:0.1` | los 8 bloques del Alud a la vez, escalonados |
| `heartbeat` | `r:280, inner:100, cd` (cd = segundos que faltan: numero grande encima) | Latido gelido: rosquilla roja, zona segura interior blanca-azulada punteada, ondas que convergen |
Sirven los viejos: `circle {r:130}` Pisoton, `cone {r:220, arc:90 grados}` Cornada, `summon {r:120}` Llamada, `donut`, y `drawBossBand(ctx, x, y, a, len, th, {tele:true, style:'water', gaps:[[desde,hasta]], p})` para la banda roja de la Ventisca blanca. **Ampliaciones de funciones existentes**: `drawBossWave(ctx,x,y,r,{style:3, th:24, gap, a, alpha})` = anillo de hielo con hueco (usa `fx_ice_shockwave`); `drawBossBand(ctx,x,y,a,len,th,{style:'ice', gaps, t, alpha})` = ola blanca de la Ventisca (borde dentado, huecos, nieve).

## VFX en funciones (dibujan en `ctx`, coordenadas de juego)
- `Assets.drawYarlakSkid(ctx, x, y, a, len, p, {t, snow, alpha})`: estela de derrape (3 rayones + nieve); (x,y) = origen, `a` = direccion en la que se EXTIENDE (detras del jefe = direccion de carga + pi). El jefe ya la pinta solo en `strike:'embestida'` y con `skid>0`.
- `Assets.drawYarlakBreath(ctx, x, y, a, p, {len:480, arc, t})`: cono de aliento (3 capas aditivas + nubes + cristales), p = despliegue. Lo pinta el jefe en `strike:'aliento'`.
- `Assets.drawYarlakPulse(ctx, x, y, p, {r:280, t})`: onda del Latido (anillo + chispas); lo pinta el jefe en `strike:'latido'`.
- `Assets.drawYarlakSpike(ctx, x, y, p, {scale 1.25, sink})`: estaca de hielo que brota (p 0..1); (x,y) = centro de la colision (r 26).
- `Assets.drawYarlakShards(ctx, x, y, p, {kind:'plate'|'tusk'|'heart', n})`: fragmentos que salen volando al romper una parte (~800 ms) + `fx_ice_burst`.
- `Assets.drawYarlakIcicle(ctx, x, y, p, {h:140, scale})`: carambano que cae hasta (x,y); p 0..1.
- El propio jefe suelta carambanos del flequillo (F2+), polvo/nieve en cada pisada, vaho en F3+, anillo morado (Llamada), bloques flotantes (Alud), remolinos (Ventisca), anillo de ventana blanco-azulado y estrellitas de hielo.

## Sprites (nombre, base -> final, frames)
| sprite | final | frames | notas |
|---|---|---|---|
| `boss_yarlak_body` | 224x160 | 2: 0 pecho cerrado, 1 abierto | origen de dibujo (-116,-100) |
| `boss_yarlak_head` | 112x112 | 4: 0 neutra, 1 rugido, 2 herida, 3 aturdida | cuello (24,76) -> se dibuja a escala 1,15 |
| `boss_yarlak_tusk_l` / `_r` | 56x120 | 2+2: 0 entero, 1 roto (munon) | l = lejano (oscuro), r = cercano; raiz (16,8) -> punta (+38,+72) |
| `boss_yarlak_plate` | 48x60 | 3: 0 entera, 1 agrietada, 2 munon | ancla centro-base (24,56) |
| `boss_yarlak_armor` | 160x96 | 3: 0 entera, 1 agrietada, 2 rota | las 5 placas compuestas (retrato/preview) |
| `boss_yarlak_heart` | 56x56 | 3: 0 late, 1 expuesto (aro), 2 roto | |
| `boss_yarlak_crust` | 48x56 | 3: 0 costra translucida, 1 agrietada, 2 abierta (borde astillado) | |
| `boss_yarlak_leg` | 48x112 | 8: 0-3 cercana (apoyada, contacto, levantada, adelantando), 4-7 lejana | |
| `boss_yarlak_eyes` | 48x20 | 4 (una por fase) | |
| `boss_yarlak_portrait` | 96x96 | 3: neutro, furia (ojos amarillos), herido | `drawBossPortrait('yarlak', ctx, x, y, {size:96, mood})` |
| `trophy_yarlak_tusk` / `_plate` / `_heart` | 32x32 | 2: 0 normal, 1 ROTO (gris, aspa roja) | **Colmillo de Yarlak, Placa Glaciar, Corazon de Escarcha**; dibujar a 16x16 = escala 0,5 |
| `fx_yarlak_breath` | 64x64 | 4 (`puff` 10 sin ciclo; `loop`) | particula de aliento |
| `fx_yarlak_pulse` | 128x128 | 4 (`loop` 10) | anillo del Latido |
| `fx_ice_shockwave` | 128x32 | 1 | segmento de onda de hielo (borde exterior dentado arriba) |
| `fx_yarlak_shard` | 32x32 | 4 formas (`s0..s3`) | fragmentos de armadura / marfil (1) |
| `fx_yarlak_icicle` | 16x36 | 3: 0 colgando, 1 agrietandose, 2 cayendo | punta abajo |
| `fx_yarlak_spike` | 28x48 | 4 (`rise` [0,1,2] 12 sin ciclo; `sink` [3,0]) | estaca del Pisoton, azul LISO sin ojos; ancla base-centro (14,44) |
| `fx_yarlak_window` | 128x128 | 4 (`loop` 8) | aro de ventana blanco azulado (el dorado `fx_window_ring` no se usa) |
Reusan (P3): `proj_icicle` (los 12 carambanos del desesperado), `fx_ice_block` (Alud), `obs_ice_pillar` (estalagmitas), `fx_ice_crack` (grietas), `fx_ice_burst`, `fx_snow_puff`, `drawCampfire`, `drawBlizzard`, `drawColdBar`.

## Muerte (`dying:true, dt:ms`; `deathMs` 3500)
0-150 ms flash blanco; 0-900 tambalea (parpadeos, temblor) mientras grietas de escarcha blancas recorren el cuerpo; 500-1800 colmillos y placas salen despedidos girando (solo los que no estuvieran rotos); 900-1800 se arrodilla (patas plegadas, cuerpo -46 px, cabeza gacha, Corazon late en la cavidad abierta); 1800-3300 el cuerpo se parte en celdas de hielo que caen y se amontonan al pie (cada celda es un bloque azul con contorno); 3000-3500 el monton se desvanece; a 3500 no pinta nada (quitar la entidad). Recomendado: `fx.shake(12, 900)`, hit-stop 120 ms y, si muere en el desesperado, "congelado" 400 ms sin avanzar `dt`.

## Notas para la logica / HUD
- No tapa a Marlo: telegrafias <= 0,4 de alfa; el jefe ordena por `y + 100`; el aro de ventana y el anillo de la Llamada van en el suelo; el pulso y el aliento son aditivos (los pinta el jefe encima: dibujar telegrafia ANTES y Marlo DESPUES si se quiere verlo siempre).
- Entrada: `alpha` 0->1 en 500 ms + `moving:true, speed:55` (pasos pesados) y la onda de nieve con `fx_snow_puff`/`drawBossWave style 3` sin dano; rugido de intro: `roar` 0->1.
- Partes: al romperse poner `broken.X = true` y lanzar `drawYarlakShards(ctx, ancla.x, ancla.y, p, {kind})` (plate/tusk/heart) en el ancla; con `armor` (0..1) las placas se rompen una a una antes de la rotura total.
- Furia: `enraged` pone tinte blanco-cian (el rojo se reserva para peligro). Barra del jefe en ventana: usar `Assets.BOSS.yarlak.windowColor` (#cfeeff, blanco azulado).
- Pisadas: `anchors.step.impact` > 0,5 es el instante de la pisada (2 por ciclo; `foot` rear/front en `Assets.yarlakGait`).

---
# Jefes v4 (P6: Melaria, la Reina Abeja) (src/assets_boss4.js; solo arte, sin logica)
Misma API que Pastor/Karceron/Letea/Yarlak: `Assets.drawBoss('melaria', ctx, x, y, state)`, `renderBoss`, `bossAnchors`, `drawBossShadow(ctx,x,y,{id:'melaria',...})`, `drawBossPortrait('melaria', ctx, x, y, {size, mood})`, `bossPoseNames('melaria')`, `Assets.BOSS.melaria`, `bossIds()` (= pastor, karceron, letea, yarlak, melaria). **Alias `'reina'`** (id logico del jefe del bioma, `Boss.BIOME_BOSS.panal`): `drawBoss/renderBoss/bossAnchors/bossPoseNames/bossInfo/BOSS` y `drawBossPortrait('reina')` funcionan igual (no sale en `bossIds()`). Diseno: `DESIGN-v5-biomas.md` B.5 y C.4-C. Vista previa: `tools/asset-preview/index.html?game=card-swarm&boss=melaria` (seccion "Jefe": 9 ataques + desesperado, telegrafia/golpe, fase 1-3, aterrizada, atrapada en miel, abdomen hinchado, partes rotas Alas/Aguijon/Corona, muerte por dt, anclajes, aguijon apuntable, tira de piezas/VFX/trofeos). Capturas: `studio/docs/capturas-p6/`.
**Orden de carga**: `<script src="src/assets_boss4.js">` DESPUES de `assets_boss3.js` (envuelve sus funciones). Si falta `Assets.drawBoss` imprime un error y no registra nada.
Coste medido (Chromium headless sin GPU, mezcla de estados): del orden de Yarlak (~1,0-1,3x); un canvas compartido 720x620 con rect sucio ajustado a la pose (~26 drawImage + 2-3 brillos), sin `shadowBlur`.

| dato | valor |
|---|---|
| `Assets.BOSS.melaria` | `{id, name:'Melaria', title:'La Reina Abeja', r:70, gy:84, w:300, h:260, deathMs:3500, hover:40, windups, phases:['Corte real','Enjambre','Reina furiosa'], despair:'Zumbido Mortal', parts:{alas:{r:52}, aguijon:{r:24}, corona:{r:24}}, windowColor:'#e6f7ff', speeds:[60,70,80], eyes:['#c8f5a0','#ffc440','#ffe6f2'], weak:[['fire',1.25],['ice',1.25]], resist:[['poison',0.5],['lightning',0.8]], immuneStates:['poison']}` |
| (x,y) | posicion logica = **centro del cuerpo posado** (circulo de colision `r` 70). Vuela: el cuerpo se pinta **`hover` px por encima** (40 por defecto), la sombra queda en el suelo en `y + 88`. Pies/suelo en `y + 84` (`gy`): ordenar por profundidad con `y + 84`. Las anclas ya incluyen la altura (cuerpo en `(0,-hover)`). |
| tamano visual | ~300 x 260 con alas abiertas: x -190 (aguijon) .. +110 (cabeza), y -210 (alas arriba) .. +125 (patas/aguijon bajo el cuerpo), todo restando `hover`. Con alas plegadas ~240 x 230. Mira a la DERECHA; `facing:-1` lo refleja (anclas y efectos tambien). |
| ojos | F1 verde palido, F2 ambar, F3 blanco-rosado (**nunca rojo**) |

## state (todo opcional salvo `t`; mismos nombres que los otros jefes)
`t` ms | `facing` 1/-1 | `phase` 1-3 (F2: celdas del abdomen mas vivas; F3: la Reina brilla: aura, abdomen y corona luminosos) | `hurt` 0..1 (flash blanco + retroceso + cabeza "dano") | `enraged` (furia: tinte ambar pulsante, aleteo x1,25; sin rojo) | `desperate` (= `windup:'zumbido'`) | `exposed` (ventana: aro hexagonal **blanco azulado** en el suelo `#e6f7ff` + tinte; el dorado no se usa porque la Reina es ambar) | `stun` (aturdida: aterriza, alas plegadas, patas abiertas, ojos en X, estrellas de miel) | `immune` (puerta de fase 3 s: cupula de celdas hexagonales blanco azulada + tinte) | `roar` 0..1 (zumbido de rugido: cabeza arriba, mandibulas abiertas, ondas desde la boca, alas a tope; para intro/cambio de fase) | `windup`+`wp` 0..1, `strike`+`sp` 0..1 (sin `wp`/`sp` hacen bucle: solo preview; `strike` manda sobre `windup`) | `aim` rad (angulo mundo hacia el objetivo: lo usan `estocada` y `lluvia` para apuntar el aguijon) | `dying`+`dt` (muerte) | `alpha` 0..1 | `noShadow`/`noFx`.
**Especificos de Melaria**: `lift` px = altura EXTRA sobre el vuelo normal (el Picado: sube con `lift` creciente y cae a 0; negativo hasta -40 = posada) | `landed` 0..1 o bool = aterrizada (hover->0, patas abiertas): se activa sola con `broken.alas`, `stun` y `stuck` | `stuck` = atrapada en miel (Picado sobre miel, 2,4 s: aterrizada, charco de miel bajo ella, gotas pegadas, forcejea) | `swollen` 0..1 = abdomen hinchado (3 s tras la Eclosion masiva, x1,3 de dano: tinte calido y pulso; la propia `eclosion` lo sube sola) | `broken:{alas, aguijon, corona}` bool: **alas** = munones desgarrados + aterriza (sin aleteo); **aguijon** = munon del aguijon (la estocada/lluvia dejan de pintar su brillo; usar `alazo`); **corona** = munon de cera con gota de miel (sin brillo de jalea).
`drawBoss` pinta: sombra (separada, se encoge y aclara con la altura) + aura calida + jefe + efectos propios (polen que cae de las alas, estela de la estocada, aguijones erizados + fogonazo, lineas del picado y polvo, ondas de zumbido, anillo morado y abejitas de la llamada, goteo/salpicadura de miel, remolinos del torbellino, aura y cruces de jalea, chorro de la eclosion, estela del alazo, estrellas, aro de ventana, cupula inmune, miel pegada, anillos hexagonales del desesperado).

**Ataques** (`Assets.bossPoseNames('melaria')` = `estocada picado lluvia llamada panal torbellino jalea eclosion alazo zumbido`; el numero N del doc B.5 = la N-esima en ese orden salvo `alazo`, que es el golpe de ala corto de la Reina sin Aguijon, y `zumbido` = Zumbido Mortal):
| ataque | windup (wp 0->1) | strike (sp 0->1) |
|---|---|---|
| `estocada` (1) | el abdomen se curva por debajo del cuerpo hasta apuntar a `aim` (el aguijon se enciende), el torax se echa atras, alas rapidas | estocada: abdomen estirado al maximo hacia `aim`, torax adelante, estela incandescente detras de la punta |
| `picado` (2, firma) | sube: alas arriba y muy rapidas, torax atras, abdomen recogido (la altura la pone la logica con `lift`) | cae de cabeza (alas barridas atras, lineas de velocidad) y al impactar (sp>=0,3) aplasta: onda de polvo/cera; con `broken.alas` = **salto corto** (sin ascenso, alas rotas) |
| `lluvia` (3) | abdomen apunta a `aim`, aguijones erizados en abanico, punta brillante | rafaga: abdomen vibra, fogonazo y 5 chispas en abanico en la punta (los proyectiles: `proj_boss_quill`, los lanza la logica) |
| `llamada` (4) | alas vibrando muy alto, cabeza arriba con mandibulas abiertas, ondas de zumbido y anillo morado de enjambre en el suelo con abejitas orbitando | pisoton de zumbido, anillo y ondas al maximo |
| `panal` (5) | el abdomen apunta al suelo y gotea miel (`fx_melaria_drip`) | bombea el abdomen, gotas y salpicadura de miel en el suelo (las celdas las pinta el mundo) |
| `torbellino` (6) | alas cada vez mas rapidas y planas, torax atras, remolinos de viento | **gira** (el cuerpo se comprime/voltea en x como un trompo), alas desenfocadas, 9 remolinos de viento ambar; la rosquilla de dano la pone la telegrafia `whirl` |
| `jalea` (7) | canal: se endereza, aleteo lento, corona con brillo, aura blanco-verdosa, cruces de jalea suben hacia la corona (`wp` = progreso del canal 0..1) | pulso de curacion (anillo) |
| `eclosion` (8) | el abdomen se hincha y se agrieta con luz (`abF` 0->2->3), tiembla | revienta: chorro de miel y celdas; despues queda hinchado (`swollen:1`) |
| `alazo` | ala/cuerpo hacia atras | manotazo corto hacia delante con estela de arco (alcance 110) |
| `zumbido` (= `desperate`) | (pose fija) en el aire, alas planas y borrosas a tope, mandibulas abiertas, ojos blanco-rosados, brillo total, ondas y tres anillos hexagonales en el suelo | - |
El aguijon solo gira por el hemisferio ventral (de -0,3 a 3,3 rad en el marco del jefe); si `aim` queda fuera, el cuerpo se inclina hasta 0,7 rad para compensar. **Usa siempre `anchors.stingTip.a` (angulo real del aguijon en el mundo) como direccion del carril/cono**, no el `aim` crudo.

## Anclas (`Assets.bossAnchors('melaria'|'reina', state)`, `{x,y,r}` relativos a (x,y), con `facing`, `hover`/`lift` y giro aplicados; MISMO state que `drawBoss`)
| clave | que es | r | reposo (facing 1, hover 40) |
|---|---|---|---|
| `body` / `thorax` | hurtbox de contacto (circulo logico, ya elevado) | 70 / 46 | (0,-40) |
| `head` | cabeza | 30 | (66,-54) |
| `corona` (= `crown`) | parte rompible Corona (la jalea de la frente) | 24 | (69,-88) |
| `alas` | parte rompible Alas (centro entre las alas cercanas; con `broken.alas` cae sobre el torax) | 52 | (4,-115); rotas (facing -1) (-8,-4) |
| `aguijon` | parte rompible Aguijon (la punta) | 24 | (-173,53) |
| `stingTip` | **origen de la Estocada y la Lluvia**; extra `a` = angulo mundo (rad, 0..2pi) hacia donde apunta | 8 | (-173,53), a 2,62 |
| `stingBase` / `abdomen` / `spawn` | raiz del aguijon / centro del abdomen (hurtbox hinchada si `swollen`) / **donde salen las Larvas de la Eclosion** | 10 / 44 / 0 | (-64,-10) / (-90,5) / (-90,5) |
| `wingFront` / `wingBack` / `wingTip` / `wingTipBack` | centro de cada ala cercana / punta (el Torbellino golpea con las alas) | 30/30/14/14 | (43,-117) (-36,-112) (79,-170) (-70,-157) |
| `mouth` / `eyes` | boca (ondas de zumbido) / ojos | 10 / 8 | (92,-43) / (76,-59) |
| `jelly` | punto sobre la corona donde caen las gotas de la Jalea real | 0 | (69,-96) |
| `feet` / `groundShadow` | suelo bajo el cuerpo (orden de profundidad) / sombra | 0 / 130 | (0,84) / (0,88) |
| `hover` | `{x:0,y:-hover,r:0,h:hover}` altura actual del vuelo (px) | - | h 40 |
Cambian con la pose (inclinacion, abdomen que apunta, alas): llamar cada frame.

## Telegrafias nuevas: `Assets.drawBossTele(ctx, kind, x, y, o)` (mismas `o`: `p` 0..1, `a`, `color`, `fix` (por defecto p>=0,7), `sig`, `t`; alfa maximo ~0,4; con un filo oscuro bajo el contorno para leerse sobre la cera clara)
| kind | parametros | uso en B.5 |
|---|---|---|
| `stinglane` | `w:70, len:420, a` (origen = `anchors.stingTip`; `a` = `stingTip.a`) | Estocada real: carril rojo en punta de flecha con chevrons y cruz en el extremo (fijo los ultimos 300 ms: `fix:true` con p>=0,67) |
| `dive` | `r:100` | Zumbido en picado: circulo rojo r100 que se llena + sombra oscura creciente + 6 flechas hacia el centro + cruz (con `sig:true` doble contorno + `drawBossVignette`) |
| `quills` | `r:420, arc:80 grados (rad), n:9/11/13, a` | Lluvia de aguijones: cono rojo con n lineas punteadas y puntas que avanzan |
| `swarm` | `r:150` | Llamada del enjambre: anillo morado con abejitas en espiral |
| `honeycells` | `cells:[{x,y,nest}], r:44` (radio del hexagono; coordenadas absolutas) | Panal abierto: hexagonos con contorno **marron punteado** que se llenan de **ambar** (miel, sin dano) y los `nest:true` pulsan en **rojo** con una larva dentro; escalonados |
| `whirl` | `r:260, inner:100` | Torbellino: rosquilla roja con flechas girando y zona segura interior blanco-azulada punteada |
| `jelly` | `r:130, hit:0..1` | Jalea real: circulo verde-blanco con barra de canal circular y cruz; `hit` = barra "dano acumulado para interrumpir" (pasa a amarillo > 0,8) |
| `larvae` | `pts:[{x,y}], r:46` | Eclosion masiva: marca roja con larva en cada punto de aparicion (explosion), escalonadas |
| `pollen` / `honey` | `r` | zonas sin dano (nube de polen del Polinizador / charco de miel): ambar punteado con motas/burbujas |
Sirven los viejos: `circle`, `cone {r, arc}`, `arc {r, inner:0, arc:140 grados}` (alazo), `summon`, `donut`.

## VFX en funciones (dibujan en `ctx`, coordenadas de juego)
- `Assets.drawMelariaRing(ctx, x, y, R, {state:'idle'|'warn'|'hit', p, gaps:[rad,...], gapHalf:0.25, th:26, ry:1, alpha, t})`: **anillo hexagonal plano** (vertices a 0/60/...) de radio R al vertice, banda de grosor `th`; `warn` = rojo que se llena con `p`, `hit` = destello blanco-rojo, `idle` = marron punteado; los `gaps` (centros en rad) dejan huecos con dos puntos blancos de borde (zonas seguras). `ry` aplasta en y (vista oblicua, p. ej. 0,55). Para los 5 anillos del Zumbido Mortal (R = k*83 en la arena real).
- `Assets.drawMelariaShards(ctx, x, y, p, {kind:'wing'|'sting'|'crown', n})`: esquirlas (retales de ala / astillas / gotas de jalea) + `fx_part_break` al romper una parte (~800 ms, en la ancla).
- `Assets.drawMelariaBuzz(ctx, x, y, p, {r})` ondas de zumbido; `Assets.drawMelariaJelly(ctx, x, y, p, {t})` aura+cruces de Jalea real (el jefe ya los pinta solo); `Assets.drawMelariaPollen(ctx, x, y, t, {n, r, alpha})` motas de polen.
- Iconos: `Assets.drawWeakIcon(ctx, 'poison', x, y, {resist:true, immune:true, size})` (envuelto: con `immune` pinta `icon_immune` y la etiqueta "INM" = **Veneno inmune a estados**, sin el "x0,5"; el dano directo x0,5 se indica aparte con `{resist:true, mult:'0.5'}`). Debilidades: `['fire','ice']` x1,25; resistencias `['lightning']` x0,8.

## Sprites (nombre, final px, frames, notas)
| sprite | final | frames | notas |
|---|---|---|---|
| `boss_reina_thorax` | 112x92 | 2 | respiracion; centro (56,46) |
| `boss_reina_abdomen` | 140x92 | 4: 0 normal, 1 brillo, 2 hinchado, 3 hinchado con grietas luminosas | apunta a la IZQUIERDA; engancha por la derecha (128,46), punta (8,46) |
| `boss_reina_sting` | 48x24 | 3: 0 entero, 1 cargado, 2 roto (munon) | apunta a la izquierda; base (44,12) |
| `boss_reina_head` | 68x64 | 4: 0 neutra, 1 zumbido (mandibulas abiertas), 2 herida, 3 aturdida (X) | sin antenas (van en el compuesto) |
| `boss_reina_eyes` | 32x18 | 3 (F1 verde palido, F2 ambar, F3 blanco-rosado) | sobre el ojo compuesto |
| `boss_reina_crown` | 44x34 | 3: 0 entera, 1 brillo, 2 rota (munon + gota) | |
| `boss_reina_wing_front` / `_back` | 132x72 / 116x64 | 5 c/u: 0-3 aleteo (escorzo), 4 rota | translucidas; raiz a la izquierda (6,36)/(6,32), apuntan a la derecha |
| `boss_reina_legs` | 80x64 | 8: 0-1 colgando, 2 recogidas, 3 abiertas (posada); 4-7 lado lejano (oscuro) | tres patas por lado |
| `boss_reina_portrait` (= `boss_melaria_portrait`) | 96x96 | 3: neutro, furia (ojos blanco-rosados), herido | `drawBossPortrait('melaria'|'reina', ctx, x, y, {size:96, mood})` |
| `trophy_reina_wing` / `_sting` / `_jelly` | 32x32 | 2: 0 normal, 1 ROTO (gris, aspa roja) | **Ala de Reina, Aguijon Real, Jalea Real**; a 16x16 = escala 0,5 |
| `icon_immune` | 24x24 | 1 | gota barrada (Veneno inmune) |
| `fx_royal_jelly` | 48x48 | 4 (`loop` 8) | cruz de curacion verde-blanca con gota |
| `fx_hex_ring` | 128x112 | 3: `idle` marron punteado, `warn` relleno rojo, `hit` destello | hexagono plano de radio ~58 (una celda/anillo escalable) |
| `fx_melaria_window` | 128x128 | 4 (`loop` 8) | aro hexagonal blanco azulado de la ventana |
| `fx_melaria_shield` | 128x128 | 1 | cupula de celdas (el jefe pinta una version grande propia) |
| `fx_melaria_drip` | 16x32 | 3: `hang`, `stretch`, `fall` | gota de miel |
| `fx_melaria_chip` | 32x32 | 6: cera, retal de ala, astilla de aguijon, gota de jalea, hexagono de miel, hexagono de cera | esquirlas |
| `fx_melaria_buzz` | 64x64 | 4 (`loop` 10) | onda de zumbido |
| `proj_boss_quill` | 28x12 | 2 (`loop` 12) | aguijon de la Lluvia (apunta a la derecha, rotar al angulo; ancla centro) |
Reusa existentes: `fx_part_break`, `shockwave`, `drawBossWave`, `drawBossVignette`, `icon_weak`/`icon_resist`, y del mundo (`assets_fam4.js`): `fx_honey_cell`, `fx_cell_open`, `fx_nest_cell`, `fx_honey_puddle`, `fx_smoke_puff`, `obs_wax_pillar`.

## Muerte (`dying:true, dt:ms`; `deathMs` 3500)
0-150 ms flash blanco; 0-1000 tambalea (parpadeos blancos, temblor, cae del vuelo a tierra, aleteo que se apaga); **500 ms: la corona sale despedida, rebota y queda brillando en el suelo hasta 3100**; 600: las cuatro alas se desgarran y caen girando; 1000-1800 se desploma (patas abiertas, cabeza gacha, abdomen hinchado que rezuma miel por las grietas y gotea; abejitas huyen del cuerpo); 1800-3300 el cuerpo se **deshace en hexagonos de miel y cera** que caen y se amontonan en un charco de miel que crece bajo ella; 3000-3500 charco y restos se desvanecen; a 3500 no pinta nada (quitar la entidad). Recomendado: `fx.shake(12, 900)`, hit-stop 120 ms, "congelado" 400 ms si muere en el Zumbido Mortal (no avanzar `dt`).

## Notas para la logica / HUD
- No tapa a Marlo: telegrafias <= 0,4 de alfa; el jefe ordena por `y + 84`; el aro de ventana, el anillo de la Llamada, el charco de miel y los anillos hexagonales van en el suelo.
- Entrada: techo que se abre (lo pone el mundo), `lift` 160 -> 0 en 700 ms mientras `roar` 0->1; `shake(6,180)` al llegar.
- Partes: al romperse poner `broken.X = true` y llamar `drawMelariaShards(ctx, ancla.x, ancla.y, p, {kind})` (`wing` en `alas`, `sting` en `aguijon`, `crown` en `corona`). Alas rotas = aterriza sola; el Picado pasa a "Salto corto" con la misma pose `picado`. Aguijon roto: usar `alazo` en lugar de `estocada`/`lluvia`. Corona rota: sin brillo de jalea y la `jalea` ya no se debe lanzar.
- Jalea real: `windup:'jalea'` con `wp` = progreso del canal (1600 ms); telegrafia `jelly` con `hit` = dano acumulado/umbral. Si se interrumpe: `stun` 1 s.
- Eclosion masiva: windup 1200 ms; al `strike` suelta Larvas en `anchors.spawn`; luego `swollen:1` 3 s (x1,3). Atrapada en miel: `stuck:true` 2,4 s (ventana x1,35 en la logica; poner tambien `exposed` si se quiere el aro).
- Colores: miel = ambar oscuro (celdas), ventana/inmune = blanco azulado (`windowColor`); el rojo solo para dano.

---

# Minijefes P4.5 (Cripta y Tundra) (src/assets_mini2.js, cargado tras assets_boss3.js; solo arte, sin logica)
Script clasico que extiende `window.Assets`. Mismo estilo que fam1/fam3 (contorno #1b1124, color plano + sombra + brillo, miran a la DERECHA, base x2 = final, `die` = 5 frames 9 fps sin ciclo). Diseno: `DESIGN-v6-minijefes.md` 4.3, 4.4, 4.7, 4.8. Todo precompuesto al cargar (offscreen): en juego es un `drawImage` (`Assets.animFrame(n, anim, ms)` o `Assets.sprite(n, 'anim:i')`). Ancla de pies = (final_w/2, final_h-4). `Assets.MINI2 = {cripta:[...], tundra:[...]}` lista todo. Los indices de frame de `enemy_mini_yeti` y `enemy_mini_ventisquero` YA existentes NO cambian: se anaden frames y anims detras (al final, tras sus `die`). Los `*_np` = "no part" = parte rota (escudo / nucleo / placa / corazon).
Vista previa: `tools/asset-preview/index.html?game=card-swarm` -> "Familias" -> "Minijefes Cripta (P4.5)" / "Minijefes Tundra (P4.5)".

## Cripta
| sprite | base -> final | frames | anims (fps) |
|---|---|---|---|
| `enemy_mini_alcaide` | 36x36 -> 72x72 | 31: 0-1 idle, 2-5 walk, 6 bash-wind, 7 bash, 8 keys-wind, 9 keys-orbit, 10 chain-wind, 11 chain-sweep, 12 rec, 13 hurt, 14 roar, 15-19 die, 20-21 idle_np, 22-25 walk_np, 26 punch-wind_np, 27 punch_np, 28 chain-wind_np, 29 chain-sweep_np, 30 rec_np | idle [0,1] 3; walk [0,2,1,3,4,5] 6; bash [6,7] 8; keys [8,9] 8; chain [10,11] 8; rec [12]; hurt [13]; roar [14]; die [15..19] 9; idle_np [20,21] 3; walk_np [20,22,21,23,24,25] 6; bash_np [26,27] 8; chain_np [28,29] 8; rec_np [30] |
| `enemy_mini_centinela` | 32x40 -> 64x80 | 29: 0-1 idle, 2-5 walk, 6 charge-wind, 7 charge, 8 fan-wind, 9 fan-cast, 10 core-wind, 11 core-open, 12 rec, 13 hurt, 14 roar, 15-19 die, 20-21 idle_np, 22-25 walk_np, 26 charge-wind_np, 27 fan-wind_np, 28 fan-cast_np | idle [0,1] 3; walk [0,2,1,3,4,5] 6; charge [6,7] 8; fan [8,9] 8; core [10,11] 6 (el juego mantiene 11); rec [12]; hurt [13]; roar [14]; die [15..19] 9; idle_np [20,21]; walk_np [20,22,21,23,24,25]; charge_np [26]; fan_np [27,28] |
| `fx_shackle_ball` | 24x24 -> 48x48 | 2: 0 volando (girando, rayas), 1 clavada | `fly` [0] ; `pin` [1]; `loop` [0,1] 6. Centrada. Cadena: dibujarla por codigo con `fx_chain_link` / `proj_chain` |
| `proj_mini_key` | 12x12 -> 24x24 | 2 (giro) | `loop` [0,1] 10. Centrada. Llave dorada |
| `proj_magma_glob` | 16x16 -> 32x32 | 2: 0 vuelo (cola de goteo hacia la izquierda; rotar al angulo), 1 impacto/salpicadura | `loop` [0,1] 8; `fly` [0]; `splash` [1]. Centrada |

Paletas: Alcaide hierro #6b7385 / oscuro #3a4050 / brillo #aab4c8, ranura y mirilla naranja #ff6a1a, llaves doradas #ffd23a, pano violeta #4a3a6a. Centinela roca #201a2e, magma #ff6a1a, lava #ffd23a, hierro #6b7385, nucleo #ff9a2a (apagado #5a3a30).

## Tundra
| sprite | base -> final | frames NUEVOS (se suman a los 16 / 15 existentes) | anims NUEVAS (fps) |
|---|---|---|---|
| `enemy_mini_yeti` (32x32 -> 64x64; el juego lo escala x1,25) | 31 en total: 0-15 igual que P3; 16-17 idle_np, 18-21 walk_np, 22 bash-wind_np, 23 bash_np, 24 stomp-wind_np, 25 stomp_np, 26 rec_np, 27 charge-wind, 28 charge-slide, 29 hurt, 30 roar | `charge` [27,28] 8; `idle_np` [16,17] 3; `walk_np` [16,18,17,19,20,21] 6; `bash_np` [22,23] 8; `stomp_np` [24,25] 8; `rec_np` [26]; `hurt` [29]; `roar` [30]. Sin placa: sin casco ni escudo de hielo, pelo mojado y goteando |
| `enemy_mini_ventisquero` (32x32 -> 64x64) | 27 en total: 0-14 igual que P3; 15 wave-wind, 16 wave-cast, 17 hurt, 18 roar, 19-20 idle_np, 21-24 float_np, 25 blow_np, 26 wave-wind_np | `wave` [15,16] 8; `hurt` [17]; `roar` [18]; `idle_np` [19,20] 3; `float_np` [19,21,20,22,23,24] 7; `blow_np` [25]; `wave_np` [26,16] 8. Corazon roto: pecho agrietado sin brillo |
| `fx_blizz_wave` | 32x32 -> 64x64 | 4 | `loop` [0,1,2,3] 10. Loseta de la banda de la ola, SIN costuras en x e y (el bucle desplaza las rayas a lo largo de +x): repetir a lo largo de 520 px y 100 px de grosor; alfa propio ~0,55, dibujar bajo la telegrafia |
Notas: `fx_blizz_wave` y los auxiliares no llevan contorno grueso (alfa propio). Coste: todo precompuesto, 1 `drawImage` por minijefe y frame. `Assets._h` ahora expone `reg` y `vframe` (una linea en assets.js) para poder ampliar sprites ya registrados.

---
# Audio minijefes P4.5 (src/sfx_minis.js, tras sfx_yarlak.js; solo audio)
Mismo patron y API que P1-P4: `Assets.sfx('nombre', {pitch=1, vol=1, vary=0.1})` (pitch final +-10 % max), <= 4 voces por nombre y separacion minima `min` (ms); `sfxNames()`, `renderSfx`, `exportSfxWav` los incluyen; `Assets.sfxMinis[nombre]` = `{kind, fam:'minis', biome, min, dur}`. 67 SFX + 4 stingers (nombres exactos de DESIGN-v6-minijefes.md s.8). Lo existente no cambia.
- **Tipos y mezcla**: `tele` = aviso (sube y se sostiene, ~6 dB mas suave que el golpe; solo al INICIO del aviso, `vol` 0.8-1), `impact` = golpe (la firma +3 dB), `move` = movimiento/ambiente. La tele nunca lleva golpe seco, asi se distingue con muchos enemigos. Con muchos a la vez usar `vol` 0.5 y no repetir: `min` ya los separa.
- **Un solo rugido a la vez**: `mini_spawn_roar`, `mini_enrage_roar`, `yetim_roar` y `vent_howl` se bloquean entre si mientras suena uno (Assets.sfx devuelve false). No bloquea a `boss_roar*` de jefes.
- **Timbres**: bosque = lana/madera/viento; cripta = metal/cadenas/magma; asfodelo = agua/almas/olvido; tundra = hielo/viento.
- **Stingers** (1 vez por evento): `G.Snd.play('stg_mini_spawn'|'stg_mini_enrage'|'stg_mini_part'|'stg_mini_die')` (registrados en `G.Snd.V`; tambien `Assets.sfx` con el mismo nombre). Spawn al aparecer (~1,6 s), enrage al 50 % (junto con `mini_enrage_roar`), part al romper la parte (junto con el SFX de rotura del minijefe), die en la muerte (junto con `mini_die`). La pista de run no cambia.

| Nombre | Tipo | Cuando llamarlo |
|---|---|---|
| `mini_spawn_roar` | tele | Entrada (rugido ~1,5 s) |
| `mini_enrage_roar` | tele | Al 50 % (enrage), ~1,3 s |
| `mini_part_break` | impact | Rotura de parte, generico (si el minijefe no tiene propio; los de abajo ya lo incluyen) |
| `mini_expose_chime` | move | Se abre una ventana (aturdido/descanso/pecho abierto/cabeza expuesta) |
| `mini_die` | impact | Muerte (~1,8 s), con `stg_mini_die`; los `*_burst` van encima |
| `mini_insignia` | move | Suelta la Insignia (tintineo corto) |
| `ram_snort` | tele | Carnero P1 Cornada: inicio de los 650 ms |
| `ram_horn_scrape` | impact | Cornada: al embestir con la cabeza (tambien la Coz sin cuernos, `pitch` 0.8) |
| `ram_charge_wind` | tele | Embestida (firma): inicio de los 900 ms (2.a embestida enrage: otra vez) |
| `ram_charge_crash` | impact | Choque contra pared/obstaculo y onda final |
| `ram_stun` | move | Aturdido con cuernos clavados (1,6 s), una vez al empezar |
| `ram_horn_break` | impact | Se rompen los CUERNOS (con `stg_mini_part`) |
| `ram_bleat` | tele | P2 Balido: inicio de los 800 ms |
| `weaver_root_tele` | tele | Tejedora P1 Raices: inicio de los 900 ms |
| `weaver_root_erupt` | impact | Cada raiz que erupciona (cada 250 ms, `vol` 0.7) |
| `weaver_bloom` | tele | P2 Floracion: inicio de los 800 ms; al brotar cada vaina `weaver_pod_pop` `pitch` 0.8 `vol` 0.5 |
| `weaver_pod_pulse` | move | Pulso de cura de una vaina (cada 1,5 s; `vol` 0.6 si hay 2) |
| `weaver_pod_pop` | impact | Muere una vaina |
| `weaver_thorn_arm` | tele | Maraña de espinas (firma): inicio de los 1000 ms; al activarse las zonas `weaver_root_erupt` `pitch` 0.8 |
| `weaver_rootmother_break` | impact | Se rompe la RAIZ MADRE |
| `weaver_burst` | impact | Estallido final de zarzas (muerte, con `mini_die`) |
| `warden_bash` | impact | Alcaide P1 Golpe de reja: al golpear (tele: reutilizar `warden_chain_wind` `pitch` 1.4 `vol` 0.5) |
| `warden_key_jingle` | tele | P2 Llavero: inicio de los 650 ms |
| `warden_key_orbit` | move | Las llaves giran (3,2 s): llamar al empezar y cada ~1,4 s |
| `warden_key_launch` | tele | Aviso de lanzamiento de 500 ms; el disparo puede usar `warden_shield_hit` `vol` 0.4 |
| `warden_chain_wind` | tele | Barrido de grilletes (firma): inicio de los 1000 ms |
| `warden_chain_sweep` | impact | La cadena barre el arco |
| `warden_chain_pin` | impact | El grillete queda clavado (ventana x1,4) |
| `warden_shield_hit` | impact | Golpe recibido en el escudo/reja (min 90; usar `vol` 0.5 si es continuo) |
| `warden_shield_break` | impact | Se rompe la parte (escudo) |
| `sentinel_ember_charge` | tele | Centinela P1 Arremetida: inicio de los 800 ms |
| `sentinel_dash` | move | Empieza la carga a 340 px/s |
| `sentinel_fan_wind` | tele | P2 Abanico: inicio de los 750 ms |
| `sentinel_fan_spit` | impact | Cada globulo de magma (min 55; `vol` 0.6 con 5 seguidos) |
| `sentinel_puddle_hiss` | move | Aparece un charco de lava (min 300) |
| `sentinel_core_open` | tele | Erupcion del nucleo (firma): inicio de los 1200 ms |
| `sentinel_core_pulse` | impact | Estalla el pulso r 200 y se abre el pecho |
| `sentinel_core_break` | impact | Se rompe el NUCLEO |
| `hydra_lunge_wind` | tele | Hidra P1 Mordisco: inicio de los 700 ms |
| `hydra_lunge` | impact | La cabeza se lanza |
| `hydra_spit_wind` | tele | P2 Escupitajo: inicio de los 900 ms |
| `hydra_spit` | impact | Cada charco acido que aterriza (min 90; `vol` 0.6 con 3) |
| `hydra_dive` | tele | Sumersion (firma): inicio de los 1000 ms y se hunde |
| `hydra_emerge` | impact | Emerge bajo el jugador |
| `hydra_sever` | impact | Se corta la cabeza (parte rota) |
| `hydra_sizzle` | move | Cauterizacion (~1,1 s) |
| `hydra_regrow` | move | Rebrota la cabeza (~1,1 s) |
| `weeper_wail_wind` | tele | Plañidera P1 Lluvia de almas: inicio de los 750 ms |
| `weeper_soul_rain` | impact | Cada impacto de alma (min 60; `vol` 0.5 con 5-7) |
| `weeper_zone_hum` | tele | P2 Marea del olvido: inicio de los 1000 ms (opcional al activarse, `vol` 0.5) |
| `weeper_choir` | tele | Coro de plañideras (firma): inicio de los 800 ms |
| `weeper_veil_tear` | impact | Se rasga el velo (parte rota) |
| `weeper_burst` | impact | Estallido de almas (muerte, con `mini_die`) |
| `yetim_roar` | tele | Yeti Mayor: entrada o rugido propio (un solo rugido a la vez) |
| `yetim_bash` | impact | P1 Empellon: al golpear (tele: `yar_charge_tele` `vol` 0.5) |
| `yetim_stomp` | impact | P2 Pisoton: al pisar (tele: `yar_stomp_tele` `vol` 0.6) |
| `yetim_charge_wind` | tele | Embestida con derrape (firma): inicio de los 850 ms |
| `yetim_slide` | move | Tramo de carga/derrape; `pitch` 0.8-1.1 segun velocidad |
| `yetim_ring` | impact | Anillo final tras parar (r 100) |
| `yetim_plate_crack` | impact | Grieta de la placa (a 66 % y 33 % del medidor) |
| `yetim_plate_break` | impact | Se rompe la PLACA |
| `vent_howl` | tele | Ventisquero: entrada o aullido propio (un solo rugido a la vez) |
| `vent_zone_hum` | tele | P2 Ventisca local: inicio de los 1000 ms |
| `vent_wave_wind` | tele | Ola de ventisca (firma): inicio de los 1150 ms |
| `vent_wave` | move | Cada ola (cada 1,2 s) |
| `vent_heart_crack` | impact | Se rompe el CORAZON |
| `vent_burst` | impact | Estallido de hielo (muerte, con `mini_die`) |
Notas: los `*_burst` son el estallido de muerte propio de cada bioma (capa extra a `mini_die`). La Lluvia del Ventisquero reutiliza `icicle_rain`/Yarlak; sus tele de ataque sin SFX propio reutilizan los `yar_*_tele` indicados. Vista previa: `tools/asset-preview` (los nombres salen en la lista de sonidos; borde dorado = tele, azul = stinger).

---
# Minijefes P4.5 (Bosque y Asfodelo) (src/assets_mini1.js, tras assets_boss3.js; solo arte, sin logica)
Script clasico que extiende `window.Assets`. Diseno: `DESIGN-v6-minijefes.md` 4.1, 4.2, 4.5, 4.6. Mismo estilo (contorno #1b1124, color plano + sombra + brillo, miran a la DERECHA, base x2 = final, ancla de pies = (w/2, h-4)). Son sprites normales (NO `drawBoss`): se dibujan con `Assets.animFrame(nombre, anim, t)`; no hay `state` ni telegrafias nuevas (cono, rectangulo, circulos, anillos y hilos van por codigo). `die` = 5 frames, 9 fps, sin ciclo. Una sola `drawImage` por minijefe. `Assets.MINI1 = {bosque:[...], asfodelo:[...], anchors:{...}}`.
Anclas en px FINALES desde la esquina superior izquierda (sin voltear; al voltear, x -> w - x): ver `Assets.MINI1.anchors`.

| sprite | base -> final | frames | anims (fps) |
|---|---|---|---|
| `enemy_mini_carnero` | 44x32 -> 88x64 | 29: 0-1 idle, 2-5 walk, 6 horn-wind (cuernos con brillo naranja), 7 horn-hit, 8 charge-wind, 9 charge, 10 stun, 11 call (notas moradas), 12 hurt, 13 roar (ojos rojos), 14-18 die, 19-20 idle_np, 21-24 walk_np, 25 charge-wind_np, 26 charge_np, 27 stun_np, 28 coz-hit_np | idle [0,1] 3; walk [0,2,1,3,4,5] 7; horn [6,7] 8; charge_wind [8]; charge [9]; stun [10]; call [11]; hurt [12]; roar [13]; die [14..18]; idle_np; walk_np [19,21,20,22,23,24]; charge_wind_np [25]; charge_np [26]; stun_np [27]; horn_np [28] |
| `enemy_mini_tejedora` | 40x40 -> 80x80 | 30: 0-1 idle, 2-5 walk, 6 roots-wind, 7 roots-cast, 8 bloom-wind, 9 bloom-cast, 10 thorn-wind, 11 thorn-cast, 12 burst-wind, 13 burst, 14 hurt, 15 roar, 16-20 die, 21-22 idle_np (sin bulbo), 23-26 walk_np, 27 roots-wind_np, 28 thorn-wind_np, 29 burst_np | idle 3; walk 6; roots [6,7] 8; bloom [8,9] 8; thorn [10,11] 8; burst [12,13] 8; hurt [14]; roar [15]; die [16..20]; idle_np [21,22]; walk_np [21,23,22,24,25,26]; roots_np [27]; thorn_np [28]; burst_np [29] (sin bloom_np) |
| `enemy_mini_hidra` (cuerpo) | 40x32 -> 80x64 | 26: 0-1 idle, 2-5 slither, 6 dive-wind, 7 dive (solo ondas y burbujas), 8 emerge (columna de agua), 9 tail-wind, 10 tail-hit, 11 hurt, 12 roar, 13-17 die, 18-19 idle_np (herida), 20-23 slither_np, 24 burn_np (cauterizado, humo), 25 bud_np (brote) | idle 3; slither/walk [0,2,1,3,4,5] 7; dive [6,7] 6; emerge [8]; tail [9,10] 8; hurt [11]; roar [12]; die [13..17]; idle_np [18,19]; slither_np/walk_np [18,20,19,21,22,23] 7; burn_np [24]; bud_np [25] |
| `enemy_mini_hidra_head` | 24x24 -> 48x48 | 9: 0 idle, 1 lunge-wind, 2 lunge, 3 spit-wind, 4 spit, 5 hurt, 6 exposed, 7 severed, 8 regrow (brote) | idle [0]; lunge [1,2] 8; spit [3,4] 8; hurt [5]; exposed [6]; severed [7]; regrow [8] |
| `enemy_mini_hidra_neck` | 12x12 -> 24x24 | 1 | idle [0] (segmento; encadenar 3) |
| `enemy_mini_planidera` | 36x40 -> 72x80 | 32: 0-1 idle, 2-5 float, 6 rain-wind, 7 rain-cast, 8 tide-wind, 9 tide-cast, 10 choir-wind, 11 choir-cast, 12 burst-wind, 13 burst, 14 hurt, 15 roar, 16-20 die, 21-22 idle_np (sin velo, rostro), 23-26 float_np, 27-28 tide_np, 29-30 choir_np, 31 burst_np | idle 3; float/walk [0,2,1,3,4,5] 7; rain [6,7] 8; tide [8,9] 8; choir [10,11] 8; burst [12,13] 8; hurt [14]; roar [15]; die [16..20]; idle_np; float_np [21,23,22,24,25,26]; tide_np [27,28]; choir_np [29,30]; burst_np [31] (sin rain_np) |
| `enemy_mini_pod` (Vaina) | 14x14 -> 28x28 | 9: 0-1 idle, 2-3 pulse (halo), 4-8 die | idle [0,1] 3; pulse [2,3] 6; die [4..8] 9 |
| `fx_root_spike` | 24x48 -> 48x96 | 4: 0-1 emerge, 2 clavada, 3 retrae | emerge [0,1,2] 12 sin ciclo; stuck [2]; retract [3]. Base de la raiz en el borde inferior (y 92 final), centrada en x |
| `fx_mini_thorn_patch` (el diseno la llama `fx_thorn_patch`, nombre YA usado por el Pastor) | 64x64 -> 128x128 | 3: 0 aviso, 1-2 activa | arm [0]; active/idle [1,2] 4. Disco r ~55 final + puas en el borde (hasta r ~62), centrado |
| `fx_horn_shard` | 16x16 -> 32x32 | 4 | spin/loop 14 (esquirlas, particulas) |
| `fx_mini_crack_carnero` / `_tejedora` / `_planidera` | igual que su minijefe | 2 (0 = grieta 66 %, 1 = 33 %, mas brillo) | `loop`. Superponer en el MISMO ancla sobre idle/walk (y con `*_np` NO): cuernos, Raiz madre, velo |

Notas para la logica:
- Partes rompibles (anclas finales): Carnero cuernos `[73,35]`, Tejedora Raiz madre `[17,52]` (bulbo, a la espalda/izquierda), Plañidera velo/rostro `[36,20]`; Hidra: cuello `enemy_mini_hidra.neck=[63,26]` (donde engancha el cuello/herida) y `enemy_mini_hidra_head.neck=[8,28]` (union de la cabeza). Segmentos de cuello: interpolar de la base a la cabeza.
- Hidra: los frames 9-10 (`tail`) llevan ya la herida (solo se usa Coletazo con la cabeza perdida); el resto de frames no-`np` llevan el collar del cuello. En `die` el cuerpo no incluye cabeza: ocultar cabeza y cuello (o dibujar `severed`).
- Cabeza: en `severed` no hay cuello; `regrow` es un brote con base herida.
- Las anims `*_np` solo existen para las partes rotas indicadas; ataques sin frame propio reutilizan `walk`/`idle`.
- Vista previa: `tools/asset-preview/index.html?game=card-swarm` -> "Minijefes P4.5 (Bosque y Asfodelo)". Capturas en `studio/docs/capturas-p45/`. Pendiente fuera de arte: `sw.js` aun no precachea `assets_mini1.js`.


---
# Audio Panal P5 (src/sfx_fam4.js, tras sfx_minis.js; solo audio)
Mismo patron y API que P1-P4: `Assets.sfx('nombre', {pitch=1, vol=1, vary=0.1})` (pitch final +-10 % max), <= 4 voces por nombre y separacion minima `min` (ms); `sfxNames()`, `renderSfx`, `exportSfxWav` los incluyen; `Assets.sfxFam4[nombre]` = `{kind, fam:'panal', min, dur}` (`dur` = duracion sintetizada; el sonido real queda por debajo de la telegrafia). Tipos: **tele** (zumbido/tono que SUBE y se sostiene, solo al INICIO del aviso, `vol` 0.8-1; ~6 dB menos que el golpe), **impact** (golpe), **move** (movimiento/ambiente, bajo y sutil). Timbres: insectos = sierra con tremolo rapido; cera = golpes sordos y crujidos; miel = chapoteo/gotas; polen = campanitas. Nada cambia en lo existente. Un unico rugido a la vez (`reinaj_roar` y `boss_roar_reina` se bloquean entre si).

## Zumbido ambiente: `Assets.hum(intensity)`
Bucle del enjambre (dos sierras de ~118/125 Hz que baten + sub + ruido, con tremolo). `intensity` 0..1 se llama cada frame o cuando cambie el nº de abejas vivas: **intensidad = min(1, abejas_vivas / 30)** aprox. (0 = apagado con fundido, ~0.15 = calma, ~0.5 = 15 abejas, 1 = enjambre). Sube a la vez volumen, brillo y rapidez del tremolo (5 -> 14 Hz). `Assets.hum(0)` al salir del Panal / en la aldea. `Assets.humLevel()` = ultimo valor. Sigue mute/volumen SFX/suspend; devuelve false si apagado o sin gesto.

## Musica `panal`: `Assets.music.setTrack('panal')`
Calida y resonante, 96 BPM, La dorico: bordon de dos sierras con tremolo, bajo redondo sincopado, marimba de cera con eco (desde intensidad ~0.1), rafagas de enjambre y pizzicato (desde ~0.4), bombo suave (desde ~0.65). Usar `Assets.music.setIntensity(v)` como en las demas pistas. `setTrack('normal'|'boss'|'tundra'|...)` vuelve y reanuda. `renderMusic({track:'panal', bars, intensity})` y `exportMusicWav` funcionan; `tracks()` la incluye.

## SFX y cuando llamarlos
| Nombre | Tipo | Cuando llamarlo |
|---|---|---|
| `cell_tele` / `cell_open` / `cell_close` | tele / move / move | Celda que se abre o cierra: `cell_tele` al empezar el aviso de 1000-1200 ms (si hay varias celdas, UNA vez por evento, no por celda); `cell_open` (pop de cera) al abrirse (varias a la vez: vol 0.6); `cell_close` al sellarse con el fundido de 1 s |
| `honey_squelch` | move | Pasos del jugador / terrestres sobre miel (cada ~280 ms, `pitch` 0.9-1.1) |
| `honey_drip` | move | Goteo ambiente en celdas de miel / fin de un charco (esporadico, vol 0.6) |
| `caramel_seal` | impact | Fuego carameliza y sella una celda de miel (max 2/s, ya limitado) |
| `smoke_puff` / `smoke_hiss` | move / move | Nace una nube de humo (max 6) / insectos sedados dentro de ella (1 vez al entrar, vol 0.6) |
| `swarm_pass` | move | Pasada de enjambre (packs Abejorros/Avispero, Llamada del enjambre) |
| `worker_buzz` | move | Obrera: zumbido al aparecer o cada 1-2 s en pantalla (muy suave; en miel `pitch` 0.8) |
| `bee_aim` / `bee_sting` / `stinger_hit` | tele / move / impact | Abeja aguijonera: `aim` 400 ms (inicio) / aguijon disparado (vel 230) / aguijon que alcanza al jugador (8) |
| `larva_fuse` / `larva_burst` / `larva_hatch` | tele / impact / move | Larva: mecha 700 ms (inicio) / explosion r 55 (18) y charco / eclosion desde un nido o por invocacion (Nodriza, Panal abierto) |
| `drone_wind` / `drone_charge` / `drone_crash` | tele / move / impact | Zangano: `wind` 600 ms / carga 360 px/s (inicio) / choque con pilar o muro (aturdido 1 s) |
| `guard_shove_tele` / `wax_shield_hit` / `wax_shield_melt` / `wax_shield_break` | tele / impact / move / impact | Guardia de cera: empellon 500 ms / impacto en el escudo frontal x0,2 (vol 0.7 si hay muchos) / Fuego derrite el escudo (1 vez al empezar a recibir Fuego) / escudo destruido (40 de dano) |
| `slug_crawl` / `honey_glob_tele` / `honey_spit` / `honey_splat` | move / tele / move / impact | Babosa: arrastre (cada ~0.5 s, vol 0.5) / circulo ambar de 500 ms / lanza el proyectil / aterriza y deja miel r 34 (charco de enemigo) |
| `pollen_tele` / `pollen_chime` | tele / move | Polinizador: `pulse` 500 ms (inicio) / el pulso cura a los aliados en r 120 (suena una vez por pulso, no por aliado) |
| `wasp_fade` / `wasp_zip` / `wasp_slash` | tele / move / impact | Avispa: `fade` 500 ms (borron, en la posicion de reaparicion) / reaparece / tajo 350 ms (14) |
| `nurse_cast` | tele | Nodriza: `cast` 500 ms antes de invocar 2 Larvas (luego `larva_hatch` vol 0.6) |
| `reinaj_roar` | tele | Reina Joven: entrada (rugido ~2 s) |
| `reinaj_spit_tele` / `reinaj_honey_squelch` | tele / move | Reina Joven: Escupitajo (inicio del aviso) / el Acido de miel (charcos r 50) toca el suelo (reservado v6) |
| `reinaj_swell` / `reinaj_burst` / `reinaj_hatch` | tele / impact / move | Reina Joven: el saco se hincha (aviso del Estallido, 1 vez) / estalla / larvas que eclosionan (Eclosion; reservado v6) |
| `avispon_buzz` / `avispon_charge` / `avispon_sting` | tele / move / impact | Avispon Real: Picado de aguijon: `buzz` al empezar el aviso de 650 ms / durante el picado / al clavar (24); reservados v6 |
| `avispon_sting_tele` | tele | Avispon: Estocada real (firma): aviso de 900 ms, inicio; el golpe es `avispon_sting` (+3 dB) |
| `avispon_orbit_tele` / `avispon_orbit` | tele / move | Avispon: Zumbido envolvente: aviso 600 ms / durante la orbita de 2 s (una vez al empezar; luego usar `bee_sting` por aguijon, vol 0.5) |
| `avispon_stun` | impact | Avispon choca con pilar/muro: aturdido 1 s |
Notas de intensidad: el aviso (tele) siempre va a `vol` 0.8-1 y el golpe a 1; en grupos (> 6 del mismo tipo vivos) bajar `vol` a 0.6 y ampliar `min` a mano no es necesario: el `min` interno y el limite de 4 voces ya protegen. Las telegrafias no tienen transiente: nunca se confunden con `stinger_hit`, `larva_burst` ni `avispon_sting`.

---
# Audio Melaria P6 (src/sfx_melaria.js, tras sfx_fam4.js; solo audio)
Mismo patron y API que P1-P5: `Assets.sfx('nombre', {pitch=1, vol=1, vary=0.1})`, <= 4 voces/nombre, `min` (ms); `Assets.sfxMelaria[nombre]` = `{kind, fam:'melaria', min, dur}`. Cada ataque tiene su tele (SUBE y se sostiene, solo al inicio del aviso; aviso < telegrafia de B.5) distinguible de su impacto. Lo existente no cambia.

## Musica `boss_melaria` (124 BPM, La frigio dominante, procedural)
- `Assets.music.setTrack('boss_melaria')` al empezar la pelea (reinicia a F1 sin desesperado); `setTrack('normal'|'boss'|'panal'|'boss_yarlak'|...)` vuelve y reanuda. `tracks()` la incluye; `renderMusic({track:'boss_melaria', bars, phase:1..3, despair:bool})` y `exportMusicWav` funcionan.
- Siempre: sierra detonada con tremolo (zumbido) + bajo sincopado + golpe de cera. **F1** ostinato de marimba de cera; **F2** + pizzicato de enjambre y rafagas de zumbido; **F3** + coro disonante, bombo a negras, caja y hats; **desesperado** = F3 + tritono, sirena ascendente y bombo a corcheas.
- **Fase**: `Assets.music.setPhase(n)` (1..3, lo mas claro; entra en el siguiente 1/16) o `Assets.music.setIntensity(v)` (con la pista activa: v < 0.4 -> F1, < 0.7 -> F2, si no F3; usar 0.25 / 0.55 / 0.85). **Desesperado**: `Assets.music.setDespair(true)` a < 8 %; `false` al terminar. `Assets.music.getPhase()`. Con otra pista activa `setPhase/setDespair` delegan en la anterior (p. ej. `boss_yarlak` sigue funcionando).
- Stingers por `G.Boss.stinger` sin tocar boss.js (se registran en `G.Snd.V`): `stg_melaria_<intro|p2|p3|despair>` (alias `stg_reina_<...>` del diseno B.5) y los extras `G.Snd.play('stg_melaria_<part_wings|part_stinger|part_crown|window|death|victory>')`: part_* al romperse Alas / Aguijon / Corona, `window` al abrirse una ventana de dano (aturdida, expuesta, hinchada), `death` al morir (parar antes la musica con `music.stop()`), `victory` en la pantalla de victoria. Tambien con `Assets.sfx('mel_stg_<k>')`.

## SFX y cuando llamarlos
| Nombre | Tipo | Cuando llamarlo |
|---|---|---|
| `mel_hover_down` / `boss_roar_reina` | tele / tele | Entrada: techo se abre y desciende (700 ms) / la llamada final (~2,5 s; tambien al arrancar el desesperado). Un solo rugido a la vez; se acompana del stinger `intro` |
| `mel_wing_buzz` | move | Zumbido de alas mientras vuela: llamar cada ~0,5 s (min 420) con `pitch` 1.0 / 1.08 / 1.16 (F1/F2/F3) y `vol` 0.6 -> 0.9; no mientras esta aterrizada |
| `mel_land` | impact | Aterriza aturdida (Alas rotas, fin del Zumbido Mortal) |
| `mel_stab_tele` / `mel_stab_dash` / `mel_stab` / `mel_exposed` | tele / move / impact / move | 1 Estocada real: aviso 900 ms / se echa atras 150 ms y se lanza / **aguijonazo** (26) / fallo: queda expuesta 1,0 s |
| `mel_dive_tele` / `mel_dive` / `mel_trapped` / `mel_rise` | tele / impact / impact / move | 2 Zumbido en picado (firma, +3 dB): sube y la sombra crece, 1000 ms / aterriza (28) y onda de aire / aterriza sobre miel: atrapada 2,4 s (en lugar del sonido de `mel_rise`) / se eleva en 0,8 s |
| `mel_stingrain_tele` / `mel_stingrain` | tele / move | 3 Lluvia de aguijones: cono 600 ms / salva de 9-13 aguijones (un solo sonido; luego `stinger_hit` al impactar, max 4 voces) |
| `mel_call_tele` / `mel_call` | tele / move | 4 Llamada del enjambre: anillo morado 800 ms / aparecen los adds |
| `mel_comb_tele` / `mel_comb_open` / `mel_comb_fall` | tele / move / impact | 5 Panal abierto: celdas y nidos 1200 ms (en lugar de N `cell_tele`) / las celdas se abren y llenan de miel / panal que cae sobre las celdas (bloque de cera + miel); nidos: `larva_hatch` a los 1,5 s |
| `mel_whirl_tele` / `mel_whirl` / `mel_whirl_hit` | tele / move / impact | 6 Torbellino: rosquilla 1100 ms / gira y empuja (~1,2 s, una vez) / golpe de la rosquilla (18) |
| `mel_jelly_channel` / `mel_jelly_heal` / `mel_jelly_break` | tele / move / impact | 7 Jalea real: canal 1600 ms (brillante y limpio, distinto del resto) / cura completada (+2,5 %) / canal interrumpido o Corona rota, aturdida 1 s |
| `mel_hatch_tele` / `mel_hatch` | tele / impact | 8 Eclosion masiva: abdomen se hincha 1200 ms (latidos que aceleran) / suelta 4-6 larvas |
| `mel_ring_tele` / `mel_ring` | tele / impact | Desesperado Zumbido Mortal: cada anillo se enciende 900 ms (1 por anillo, min 250) / hiere 200 ms (18) |
| `mel_stg_<intro,p2,p3,despair,part_wings,part_stinger,part_crown,window,death,victory>` | stinger | Equivalentes a `stg_melaria_*` de arriba (preferir `G.Snd.play`) |
Mapa de ataques: 1 Estocada, 2 Picado, 3 Lluvia, 4 Llamada, 5 Panal abierto, 6 Torbellino, 7 Jalea real, 8 Eclosion masiva. Con adds en pantalla: los tele de Melaria son mas graves y largos (>= 0,6 s, banda 80-700 Hz + zumbido) que los de la familia (agudos y cortos), asi se oyen aunque haya 20+ insectos; el golpe de firma (`mel_dive`) lleva +3 dB.
Vista previa: `tools/asset-preview/index.html?game=card-swarm` (botones de SFX con borde amarillo = tele, azul = stinger; boton `hum (on/off)`; pistas `panal` y `boss_melaria` en el selector).

---
# Panal P5 (src/assets_fam4.js, cargado tras assets_mini2.js; solo arte, sin logica; NO incluye a Melaria = P6, assets_boss4.js)
Script clasico que extiende `window.Assets`. Mismo estilo que fam1/fam3/mini* (contorno #1b1124, color plano + sombra + brillo, miran a la DERECHA, base x2 = final, `die` = 5 frames 9 fps sin ciclo, ancla de pies/centro = (final_w/2, final_h-4)). Diseno: `DESIGN-v5-biomas.md` B.4, B.6, C.4-C; `DESIGN-v6-minijefes.md` 5. `Assets.FAM4.panal` lista todo. Vista previa: `tools/asset-preview/index.html?game=card-swarm` -> "Familias" -> "Panal (P5)" (hoja, anims, arena con celdas/miel/humo/polen, prueba de 100 con "mezclar"). Capturas: `studio/docs/capturas-p5/`.
Paleta: ambar #f3a31f, negro #2a1b10, cera #f0d98a (borde #7a4a14), miel #c97a14 (nunca dorado puro), alas #e9f4ff. Acentos: obrera saco de polen amarillo; aguijonera naranja rojizo con ojos lima; larva crema con mecha de cera; zangano pardo con ojos azul oscuro; guardia casco ambar + escudo hexagonal; babosa miel translucida con ojos en tallo; polinizador crema/verde palido #b8ff9a + flor rosa; avispa limon/negro delgada; nodriza crema con velo MORADO.

## Familia (9) (volar = `fly` en el doc B.6: aguijonera, zangano, polinizador, avispa, nodriza)
| sprite | base -> final | frames | anims (fps) |
|---|---|---|---|
| `enemy_pan_obrera` (worm) | 18x18 -> 36x36 | 11: 0-1 idle, 2-5 walk, 6-10 die | idle 4; walk [0,2,1,3,4,5] 9; die |
| `enemy_pan_aguijonera` (archer) | 22x22 -> 44x44 | 14: 0-1 idle, 2-5 fly, 6 aim, 7-8 shoot, 9-13 die | idle 4; fly/walk [2,3,4,5] 14; aim [6] (abdomen curvado, aguijon brilla); shoot [7,8] 8 (destello; el proyectil sale a la DERECHA a ~(+14,+4) de la esquina sup. izq. final); die |
| `enemy_pan_larva` (bomb) | 18x14 -> 36x28 | 12: 0-3 crawl, 4-5 lit, 6 prime, 7-11 die | idle/crawl/walk [0..3] 5-9; lit [4,5] 10 (mecha encendida); prime [6] (hinchada, grietas blancas); die |
| `enemy_pan_zangano` (boar) | 28x24 -> 56x48 | 15: 0-1 idle, 2-5 fly, 6 wind, 7-8 charge, 9 stun, 10-14 die | idle 4; fly/walk [2..5] 14; wind [6]; charge [7,8] 12 (rayas de velocidad a la izq.); stun [9] (estrellas); die |
| `enemy_pan_guardia` (shield) | 26x26 -> 52x52 | 17: 0-1 idle, 2-5 walk, 6 wind, 7 bash, 8 rec, 9 melt (escudo agrietado y goteando miel), 10-14 die, SIN ESCUDO: 15-16 | idle 3; walk [0,2,1,3,4,5] 6; wind [6]; bash [6,7,8] 10; rec [8]; melt [9]; die; `idle_np` [15,16] 3; `walk_np` [15,16] 7; `wind_np` [15]; `bash_np` [16,15] 10; `rec_np` [15]. Al fundirse el escudo (40 de Fuego) pasar a `*_np`; `fx_wax_shield` = el escudo suelto |
| `enemy_pan_babosa` (honeyslug) | 30x16 -> 60x32 | 13: 0-1 idle, 2-5 crawl, 6-7 spit, 8-12 die | idle 3; crawl/walk [2..5] 6; spit [6,7] 6 (7 = escupe el glob a +x); die |
| `enemy_pan_polinizador` (pollinator) | 24x24 -> 48x48 | 15: 0-3 float, 4-5 pulse, 6-10 die, +4: 11-12 flee, 13-14 sedated | idle/float/fly/walk [0..3] 8-12; pulse [4,5] 6 (halo verde + cruz); flee [11,12] 14; sedated [13,14] 2 (ojos cerrados, zz: usar dentro del humo); die |
| `enemy_pan_avispa` (blinker) | 22x22 -> 44x44 | 15: 0-1 idle, 2-5 fly, 6-7 fade, 8-9 sting, 10-14 die | idle 6; fly/walk [2..5] 15; fade [6,7] 10 (alpha 0,42/0,16 y aro punteado ya horneados en el sprite); sting [8,9] 12 (9 = tajo con arco a +x); die |
| `enemy_pan_nodriza` (warlock) | 26x28 -> 52x56 | 13: 0-1 idle, 2-5 fly, 6-7 cast, 8-12 die | idle 4; fly/walk [2..5] 13; cast [6,7] 6; cast_hold [7] (aro morado a los pies, larvas asomando); die |

## Guardianes (DESIGN-v6 5: sustituyen a "Guardia Real"/Madre Colmena de B.6). Las anims `*_np` = parte rota
| sprite | base -> final | frames | anims (fps) |
|---|---|---|---|
| `enemy_mini_reina_joven` (slot 2, 5:30; crisalida de Melaria: saco de celdas, alas sin formar, corona de cera a medio hacer) | 36x36 -> 72x72 | 26: 0-1 idle, 2-5 float, 6 spit, 7 honey, 8 swell, 9 burst, 10 rain-wind, 11 hurt, 12 roar, 13-17 die, 18-19 idle_np, 20-23 float_np, 24 spit_np, 25 honey_np | idle [0,1] 3; float/walk [0,2,1,3,4,5] 7; spit [6]; honey/acid [7]; swell [8,9] 8; burst [9]; rain [10]; hurt [11]; roar [12]; die [13..17] 9; idle_np [18,19] 3; float_np/walk_np [18,20,19,21,22,23] 7; spit_np [24]; honey_np/acid_np [25]. Sin Saco: saco deshinchado, roto y goteando |
| `enemy_mini_avispon` (slot 1, 3:30; avispon negro/ambar, gorguera dorada, aguijon largo) | 30x28 -> 60x56 | 26: 0-1 idle, 2-5 fly, 6 dash-wind, 7 dash, 8 stun, 9 sting-wind, 10 sting, 11 hurt, 12 roar, 13-17 die, 18-19 idle_np, 20-23 fly_np, 24 wing-wind_np, 25 wing_np | idle [0,1] 6; fly/walk [2..5] 14; dash_wind [6]; dash [7]; stun [8]; sting_wind [9] (abdomen apunta, aguijon brilla = carril); sting [10]; stab [9,10] 8; hurt [11]; roar [12]; die [13..17]; idle_np [18,19]; fly_np/walk_np [20..23] 14; wing_wind_np [24]; wing_np [25]; wing_hit_np [24,25] 10. Sin Aguijon: muñon con gota |
Insignias/partes: anclas sugeridas en px finales: Saco = (22,48) del sprite de la Reina Joven; Aguijon del Avispon = punta del abdomen (hacia abajo-izq. en idle/fly, ~(2,46)).

## Proyectiles y VFX (final, frames, anims, ancla)
| sprite | final | frames | notas |
|---|---|---|---|
| `proj_stinger` | 32x12 | 2 (`loop` 10) | aguijon, apunta a la derecha, centrado (rotar al angulo) |
| `proj_honey_glob` | 28x28 | 2 (`loop` 8) | glob de miel de la Babosa, cola a la izq., centrado |
| `fx_wax_shield` | 48x56 | 2 (0 entero, 1 fundido/goteando; `melt` 3 fps sin ciclo) | escudo hexagonal suelto, centrado |
| `fx_honey_puddle` | 72x72 | 3 (`idle` 2) | charco de miel, disco r ~33 final centrado: escalar a r 36 (larva) / 34 (babosa) / 26 (rastro) |
| `tile_hex_wax` | 96x84 | 4 (variantes) | celda de cera r 48 "flat-top", centrada |
| `fx_honey_cell` | 112x96 | 4 (`idle`/`loop` 3) | celda de MIEL (ambar oscuro #c97a14 con burbujas, borde marron): hexagono de 96x84 centrado + brillo |
| `fx_cell_open` | 112x96 | 4 (`open` 3,5 fps sin ciclo) | aviso de apertura: contorno marron punteado que se llena de ambar (0 = solo contorno, 3 = llena) |
| `fx_nest_cell` | 112x96 | 3 (0-1 `idle` 2: larva dormida; 2 = `hatch`: aro ROJO de eclosion) | nido |
| `fx_smoke_puff` | 40x40 | 4 (`puff` 3 fps sin ciclo) | nube gris calida #9a8f84, centrada (usar `drawSmokeCloud`) |
| `fx_pollen_pulse` | 120x120 | 4 (`pulse` 8 fps sin ciclo) | anillo verde #b8ff9a con cruz; radio del anillo (final): 28/37/46/56 en los frames 0-3; escalar para que el anillo = radio de curacion (`drawPollenPulse`) |
| `fx_heal_mote` | 20x20 | 3 (`rise` 6) | cruz verde que sube (particula de curacion de aliados), centrada |
| `icon_sedado` | 24x24 | 2 (`loop` 2) | burbuja "zz" sobre un insecto sedado |
| `obs_wax_pillar` | 56x104 | 3 (0 entero, 1 agrietado, 2 escombro) | pilar r 28; ancla de la colision = (28,82) final: dibujar en (x-28, y-82) (o `drawWaxPillar`) |
| `fx_swarm_cloud` | 64x48 | 4 (`loop` 8) | nube de abejitas, centrada |
| `fx_wax_wall` | 64x64 | 3 (0 entero, 1 agrietado, 2 escombro) | segmento de muro de cera |
| `fx_wax_burst` | 96x96 | 5 (`burst` 14 sin ciclo) | esquirlas de cera (pilar/escudo roto), centrado |
| `decor_panal` | 56x56 | 4: 0 pila de hexagonos, 1 flores, 2 vela de cera con miel, 3 trozos de panal | ancla base-centro (28,52) |
| `tile_wax_plain` | 64x64 | 3 | losetas de cera lisas SIN costuras (para `ground0..9` del bioma) |

## Bioma `panal` (`Assets.setBiome('panal')`)
- `Assets.biomes()` incluye `'panal'`; `getBiome()` -> `'panal'`; `biomeInfo('panal')`. Envoltorio sobre fam3 (mismo mecanismo que tundra; `setBiome('tundra'|otro)` lo desactiva): `ground0..9` = cera lisa (32x32 final), `rock/grass/bush/bones/stump/column/torch/fog` = versiones del panal, `vignette()` por defecto AMBAR (`tint '58,28,4'`), `drawFireflies()` = `drawPollen`, `drawRitualGlow()` nada, `decorate()` no esparce nada (todo va horneado), `addToPhaser` registra `name@panal:i`.
- `Assets.arena(w,h,{seed})` en panal -> `{canvas, torches:[], ritual:null, cells:[{id,q,r,x,y}], cellR, walls:[{x1,y1,x2,y2}x6], pillars:[{x,y,r:28}x4], nests:[{id,x,y}x6], lights:[{x,y,r}]}` (coordenadas escaladas por `w/1440`, `h/810`). El canvas lleva horneados: exterior de panal oscuro, hexagono de vertices (180,0)(1260,0)(1440,405)(1260,810)(180,810)(0,405) con el MURO de cera (borde marron/ambar/crema, gotas de miel, esquinas), 166 celdas de cera (r 48, `#f0d98a` borde `#7a4a14`) con variacion de tono, 6 nidos marcados (aro punteado + huevos), luces calidas en los vertices, rayos de luz oblicuos y viñeta ambar. Pilares, miel, celdas dinamicas, humo y polen NO estan horneados. Generacion ~7-60 ms (una vez).
- Geometria exacta para la logica (`Assets.PANAL`, coordenadas base 1440x810): `R` 48, `center` [720,405], `verts`, `cells` (166; `id = (q+12)*40 + (r+20)`, hex flat-top axial: `x = 720+72q`, `y = 405+83,138(r+q/2)`), `byId`, `cellAt(x,y)` -> celda o null (O(1), conversion pixel-celda), `cellId(q,r)`, `nests` (6, la celda mas cercana al anillo r 330), `pillars` [[480,300],[960,300],[480,510],[960,510]], `lights`, `cellStates`.

## Estados de celda y `Assets.drawCells(ctx, state, t, o)`
`state = {cellId: {s, p}}` (sin entrada = cera, no se dibuja; 1 `drawImage` por celda activa, ~0,1-0,5 ms con 36). `o`: `{s (escala del mundo, 1 = 1440 de ancho), alpha}`.
| `s` | `p` | aspecto |
|---|---|---|
| `tele` | 0..1 progreso del aviso (1000-1200 ms) | contorno marron punteado que se llena de ambar (frame de `fx_cell_open` = floor(p*4)) |
| `honey` | - | celda abierta con miel (10 s): `fx_honey_cell` con burbujas animadas |
| `seal` | 1 -> 0 (fundido de 1 s) | la miel se endurece (tinte cera) y se desvanece a cera |
| `caramel` | 1 -> 0 | carameliza por Fuego: se oscurece a marron brillante y se funde (sellado inmediato) |
| `nest` | - | nido con larva dormida |
| `nesttele` | - | eclosion inminente: aro rojo pulsante (Panal abierto / Eclosion) |
Contraste: la miel (#c97a14, borde oscuro, burbujas claras) es muy distinta del suelo crema; el "dorado/blanco" se reserva a la ventana de dano.

## Funciones de dibujo (todas dibujan en `ctx`, coordenadas de juego; (x,y) = centro de la colision/efecto)
- `Assets.drawHoney(ctx, x, y, {r 36, alpha, t, fade 0..1})`: charco suelto (larva r36, babosa r34, rastro r26). `fade` <1 lo encoge y aclara antes de sellar.
- `Assets.drawHoneyTele(ctx, x, y, r, p, t)`: aviso del escupitajo (circulo ambar punteado que se llena, 500 ms).
- `Assets.drawPollenPulse(ctx, x, y, r, p, {alpha})`: aviso/HoT del Polinizador (`r` 120; `p` 0..1: el anillo crece hasta `r`; verde #b8ff9a con cruz).
- `Assets.drawSmokeCloud(ctx, x, y, r, p, t)`: nube de humo sedante de Fuego (`r` 36, `p` = edad 0..1 de 1,8 s, gris calido #9a8f84). Coste ~0,04 ms cada una.
- `Assets.drawSmoke(ctx, t, intensity, {w,h,quality})`: bruma AMBAR ambiental de pantalla; **dibujar debajo de las telegrafias** (mundo -> humo -> telegrafias -> proyectiles enemigos -> HUD). `intensity` = alfa (0 nada; 0,12 calma; 0,3 humo intenso). Alta 2 capas a la deriva, Media/Baja 1 capa (Baja estatica). Coste: ~1,5 blends a pantalla completa (usar solo cuando haya humo).
- `Assets.drawPollen(ctx, w, h, t, {count 24, view, quality, rays false, tint false})`: motas de polen (= `drawFireflies` en panal): Alta 24, Media 12, Baja 0. Zumbido visual. Rayos de luz y luces calidas ya van horneados en el arena; `rays:true`/`tint:true` los repintan en vivo (tinte rgba(255,170,40,0.06); cuestan un blend completo cada uno).
- `Assets.drawWarmLights(ctx, lights, t, {alpha, quality})`: luces calidas aditivas extra (p. ej. sobre `arena().lights`; ya horneadas, solo para luces dinamicas; costosa: ~0,6 blend por luz grande).
- `Assets.drawWaxPillar(ctx, x, y, {hp 0..1, rebuild 0..1, struck, alpha})`: igual que `drawIcePillar` (entero hp>0,5, agrietado >0, escombro 0; con hp 0 y `rebuild`>0 aro de aviso + fantasma). Ordenar por y+12.
Calidad Baja: motas 0, humo 1 capa estatica, sin parpadeo de luces. Coste medido (Chromium headless sin GPU, 960x540, mediana, incluyendo volcado): drawCells(36) ~0,3-0,5 ms, polen Alta ~0,17 ms, Baja ~0,02 ms; un blit del arena entero ~2,3 ms de referencia en este entorno (el humo ambiental ~1,5x un blit, mucho menos con GPU).
Notas: `sw.js` aun no precachea `assets_fam4.js`. La Reina Joven y el Avispon usan los nombres `enemy_mini_reina_joven` / `enemy_mini_avispon`; insignias `trophy_mini_*` siguen pendientes (P6).

---
# Audio Cenizar P6.5 (src/sfx_cenizar.js, tras sfx_melaria.js; solo audio; el programador anade el `<script>` en index.html y sw.js)
Mismo patron y API que P1-P6: `Assets.sfx('nombre', {pitch=1, vol=1, vary=0.1})`, <= 4 voces/nombre, `min` (ms), un solo rugido a la vez (comparte `_roarUntil`); `Assets.sfxCenizar[nombre]` = `{kind, fam:'cenizar', min, dur}`. Los tele SUBEN y se sostienen (los firmas llevan ademas un aviso 400 -> 1200 Hz) y nunca suenan en el impacto. Lo existente no cambia.

## Musica `boss_cenizar` (96 BPM; 132 BPM en F7; Mi frigio; procedural, 4 capas)
- `Assets.music.setTrack('boss_cenizar')` al empezar la pelea (reinicia a F1, sin desesperado y cadena 0); `setTrack('normal'|'boss'|'boss_melaria'|...)` vuelve y reanuda. `tracks()` la incluye; `renderMusic({track:'boss_cenizar', bars, phase:1..7, despair:bool, chain:0..6})` y `exportMusicWav` funcionan.
- **Fase**: `Assets.music.setPhase(n)` (1..7, lo mas claro; entra en el siguiente 1/16). `Assets.music.getPhase()`. Capas acumulativas, siempre bordon grave + tambor de guerra + cuerda frotada + tema del fuego (Mi-Sol-La-Do, 4 notas cada 4 compases): **F1** solo eso; **F2** + zampona disonante (Pastor) y tambor en negras; **F3** + yunque, cadenas y sirena (Karceron); **F4** + arpegio acuatico con eco (Letea); **F5** + viento, campana y cuerdas heladas (Yarlak); **F6** + enjambre sintetizado (Melaria); **F7** collage de los cinco motivos con el tema en cada compas, caja y hats, a **132 BPM**.
- `Assets.music.setIntensity(v)` tambien funciona con la pista activa (fase = floor(v*7)+1, tope 7). Preferir `setPhase`; si hace falta intensidad, valores libres (sin usar 0.55 / 0.78 / 1.0 reservados): 0.07 / 0.21 / 0.36 / 0.50 / 0.64 / 0.79 / 0.93 = F1..F7.
- **Desesperado (Cadena Final)**: `Assets.music.setDespair(true)` a < 6 %; `false` al terminar: tema a pleno, tritono, bombo a corcheas, coro sintetico y sirena.
- **`Assets.music.setChain(n)`** (n = 0..6; `getChain()`): marca el ritmo del Rosario de F7. Cada eslabon sube un tono (escala 0,3,5,7,10,12 semitonos sobre la tonica) y suma un tambor: n>=1 bombo en negras, 2 contratiempos, 3 toms en semicorcheas impares, 4 caja, 5 hats, 6 rampa de bajo ascendente. Al subir `n` suena de inmediato `chain_tick` (pitch segun eslabon). Llamar con el numero del eslabon que se telegrafia/ejecuta y `setChain(0)` al acabar la cadena (tambien se pone a 0 solo al llamar `setPhase(<7)` o `setTrack`). Solo actua con `boss_cenizar` activa.
- Con otra pista activa `setPhase/setDespair` delegan en la anterior (`boss_melaria`, `boss_yarlak` siguen funcionando).

## Cinematica final y creditos (pistas en bucle, 2 mas)
- `Assets.music.setTrack('cenizar_ending')` (66 BPM, el tema del fuego en MAYOR sobre bordon calido, chasquidos de lena, campana) para la cinematica de 40-60 s; `Assets.music.setTrack('cenizar_credits')` (84 BPM, mas alegre: latido suave, escobillas, arpegio y campana con el tema) para los creditos. Ambas en `tracks()` y `renderMusic({track, bars})`. Volver a la aldea con `setTrack('normal')` (o la pista de aldea).
- Jingles de un solo disparo: `stg_cenizar_win` (fanfarria de 4 compases + silencio + brasa; en la pantalla de victoria, tras `music.stop()`), `stg_cenizar_ending` (~9 s, acordes calidos y campanas; al arrancar la cinematica, antes/sobre `cenizar_ending`) y el SFX `ending_hearth` (~5 s, el brasero vuelve a arder).

## Stingers (en `G.Snd.V`; los dispara `G.Boss.stinger` sin tocar boss.js, o `G.Snd.play('stg_cenizar_<k>')`; tambien `Assets.sfx('cen_stg_<k>')`)
| Nombre | Cuando |
|---|---|
| `stg_cenizar_intro` | Intro de 3,5 s: 5 chispas = 5 notas, la 5.a es el tema (con `cenizar_roar` al final) |
| `stg_cenizar_p2` / `p3` / `p4` / `p5` / `p6` / `p7` | Puerta de fase a F2 (zampona+tambor) / F3 (yunque+sirena) / F4 (arpegio con eco) / F5 (viento+campana) / F6 (enjambre) / F7 (collage + tema); junto con `setPhase(n)` y `gate_thud` |
| `stg_cenizar_chain` | Inicio del Rosario (tras el Anuncio, 6 golpes ascendentes) |
| `stg_cenizar_despair` | Arranca la Cadena Final (< 6 %), junto con `setDespair(true)` |
| `stg_cenizar_win` | Pantalla de victoria (parar antes la musica con `music.stop()`) |
| `stg_cenizar_part` | Reliquia rota (junto con `relic_break`) |
| `stg_cenizar_window` | Se abre una ventana de dano (derribo, Corazon de Ceniza, Sol agotado) |
| `stg_cenizar_death` | Muerte de Cenizar (~6 s; parar antes la musica) |
| `stg_cenizar_ending` | Cinematica final (ver arriba) |

## SFX y cuando llamarlos (22 + `chain_tick`)
| Nombre | Tipo | Cuando llamarlo |
|---|---|---|
| `cenizar_roar` | tele | Rugido de intro (shake 10/600) y al arrancar el desesperado (~2,4 s; uno a la vez) |
| `cenizar_hover` | move | Flota a ras: cada ~0,6 s (min 450), `pitch` 1.0 -> 1.12 segun fase, `vol` 0.5 |
| `relic_glow` | tele | La Reliquia de la fase se enciende / pasa a apuntable |
| `relic_break` | impact | Reliquia rota (con `stg_cenizar_part`) |
| `ash_fall` / `ash_puddle` | move / move | F1: cae ceniza de Cometas o Barra / charco de Ceniza viva (5 s) |
| `ember_wave` | move | F2 y F5: oleada de anillos o ráfaga de brasas (cada ~1,3-1,4 s) |
| `spike_ring` | impact | F2: aparece cada anillo de espinas (7 oleadas) |
| `lane_charge` | tele | F2 / eslabon 1: carril de embestida (firma, aviso 400 -> 1200 Hz, 900 ms) |
| `island_rotate` | move | F3: islas girando, cada ~1,2 s |
| `lava_rise` | move | F3: al empezar el Requiem (sube la lava) |
| `echo_ping` | tele | F4: la voz suena y se enciende su Eco (contorno punteado; otra vez al disparar el eco) |
| `ice_creak` | move | F5: hoguera crece / la ceniza blanquea el suelo |
| `ember_flare` | impact | F5: la hoguera se enciende en brasa (cada 2,8 s, 16 de dano) |
| `hex_ring_in` / `hex_ring_out` | move / move | F6 y eslabon 5: anillo hexagonal que contrae (baja) / expande (sube) |
| `chain_announce` | tele | Anuncio de 1500 ms con los glifos 1-6 (firma: aviso ascendente + 6 pings) |
| `chain_tick` | move | Marca de eslabon (la dispara `setChain`; tambien a mano, pitch 1.0 -> 1.5) |
| `chain_hit` | impact | Cada eslabon ejecuta su impacto |
| `sol_charge` / `sol_pulse` | tele / impact | Eslabon 6 Sol de Cenizar: 1300 ms de carga / onda de rosquilla (r 330) |
| `gate_thud` | impact | Puerta de fase (inmune 3 s, shake 10/600) |
| `ending_hearth` | move | Cinematica final: el brasero vuelve a arder |
| `cen_stg_<intro,p2..p7,chain,despair,win,part,window,death,ending>` | stinger | Equivalentes a `stg_cenizar_*` (preferir `G.Snd.play`) |
Reglas heredadas: pitch +-10 %, <= 4 voces por nombre. Vista previa: `tools/asset-preview/index.html?game=card-swarm` (el `<script>` de `sfx_cenizar.js` va despues de `sfx_melaria.js` en index.html y sw.js). Validado en Chromium headless: carga sin errores, los 37 sonidos renderizan con `renderSfx` y las 3 pistas con `renderMusic`.


---

# Jefe final v7 (P6.5: Cenizar, el Incendio Primero) (src/assets_boss5.js; solo arte, sin logica)
Misma API que Pastor/.../Melaria: `Assets.drawBoss('cenizar', ctx, x, y, state)`, `renderBoss`, `bossAnchors`, `drawBossShadow(ctx,x,y,{id:'cenizar',...})`, `drawBossPortrait('cenizar'|'incendio', ctx, x, y, {size:96, mood})`, `bossPoseNames('cenizar')`, `Assets.BOSS.cenizar`, `bossIds()` (ahora termina en `cenizar`). **Alias `'incendio'`** (no sale en `bossIds()`). Diseno: `DESIGN-v7-jefe-final.md` (sec. 1, 3, 6-8, 13). Capturas: `studio/docs/capturas-p65-arte/`.
**Orden de carga**: `<script src="src/assets_boss5.js">` DESPUES de `assets_boss4.js` **y de `assets_fam4.js`** (envuelve `setBiome/arena/sprite/...` del Panal para el bioma `crater`; si falta `Assets.drawBoss` imprime un error y no registra nada). Tambien va en `sw.js` (precache).
Coste medido (Chromium headless sin GPU, mezcla de poses/fases): ~5 ms por `drawBoss` (1,1x Melaria); un canvas compartido 760x720 con rect sucio, ~20 `drawImage`, sin `shadowBlur`. Convencion de tamanos: **final** = px reales del canvas (base x2).

| dato | valor |
|---|---|
| `Assets.BOSS.cenizar` | `{id, name:'Cenizar', title:'El Incendio Primero', r:96, gy:112, w:300, h:310, deathMs:4000, hover:30, windups (20), phases:[7 nombres], despair:'Cadena Final', parts:{cayado:22, nucleo:20, ojo:16, colmillo:18, corona:22, corazon:18}, windowColor:'#dff4ff', speeds:[40,50,60,65,70,75,85], eyes:[7 colores], weak:[['ice',1.25],['steel',1.1]], resist:[['fire',0.8]], relics, relicPhase, relicLink, linkColors}` (weak/resist = F1; la logica los cambia por fase) |
| (x,y) | centro del cuerpo (circulo de colision `r` 96). Vuela a ras: se pinta **`hover` px (30)** por encima; sombra en el suelo `y + 116`; pies/suelo `y + 112` (`gy`): ordenar por profundidad con `y + 112`. Las anclas ya incluyen la altura |
| tamano visual | ~300 x 310: x -150..+150 (brazos abiertos hasta +-190), y -206 (Corona de cera) .. +128 (capa), todo restando `hover`. Mira a la DERECHA; `facing:-1` refleja jefe, anclas y efectos |
| ojos por fase | F1 brasa, F2 violeta, F3 naranja, F4 turquesa, F5 azul hielo, F6 ambar, F7 blanco-amarillo (**nunca rojo**). Aura/ambiente de cada fase del mismo color (F2 espinas violetas, F3 chispas, F4 burbujas, F5 nieve, F6 hexagonos, F7 cinco motas de los colores de los jefes) |
| corona de cinco puntas | gemas de los colores de los 5 jefes (morado, naranja, turquesa, azul-blanco, ambar). `crownLit` 0..5 las enciende una a una (intro: 5 chispas = 5 notas; `drawBoss` no dibuja la chispa, usar `anchors.tips[i]` + `drawCenizarGlyph`/`fx_cenizar_shatter`) |

## state (todo opcional salvo `t`; mismos nombres que los otros jefes)
`t` ms | `facing` 1/-1 | `phase` 1-7 (cambia ojos, aura, ambiente y estado de las Reliquias) | `hurt` 0..1 | `enraged` (tinte brasa) | `desperate` (= `windup:'cadena'`) | `exposed` (ventana: tinte blanco azulado + aro blanco azulado `#dff4ff` en el suelo; en F7 abre el pecho y muestra el Corazon grande) | `open` 0..1 (pecho abierto manual; >0,5 = abierto) | `stun` (agotado tras el Sol: baja al suelo, cabeza gacha, pecho abierto en F7, estrellas) | `immune` (puerta de fase 3 s: cupula de brasas + tinte) | `roar` 0..1 (intro/puerta: brazos arriba, boca abierta, ondas) | `windup`+`wp`, `strike`+`sp` (sin `wp`/`sp` hacen bucle: solo preview; `strike` manda) | `aim` rad (mundo; lo usan `barra` y `estocada`) | `dying`+`dt` | `alpha` | `noShadow`/`noFx` | `lift` px extra de altura (negativo = posado).
**Especificos de Cenizar**: `broken:{cayado, nucleo, ojo, colmillo, corona, core}` bool (Reliquia rota = frame roto; `cayado`/`colmillo` rotos dejan el brazo apagado; `core` = hueco con una brasa) | `relics:{id:'active'|'off'|'burning'|'broken'}` fuerza el aspecto (por defecto sale de `phase`/`broken`, ver tabla) | `crownLit` 0..5 gemas encendidas (por defecto 5) | `voice` 0|1|2 (voz activa del Coro: acido verde / helado azul / rayo amarillo; por defecto cicla) | `chain:{links:[1,2,3,5,6], done:k, announce:0..1}` (glifos de la cadena sobre la cabeza: `links` = eslabones que existen en F7, `done` = ejecutados (apagados), `announce` = aparicion uno a uno del Anuncio; ademas orbitan cuentas del Rosario) | `linkNums:false` apaga los numeros pequenos sobre las Reliquias que siguen ardiendo en F7.
`drawBoss` pinta: sombra, aura de fase, cuerpo (capa de humo, brazos, torso con costillas de brasa, Nucleo, Corazon (F7), Colmillo, cabeza con corona/ojos, Ojo, Corona de cera, brazo con el Cayado), brillos aditivos, ceniza viva ambiente, efectos de ataque, glifos/cuentas de cadena, aro de ventana, cupula inmune, estrellas del derribo y la muerte.

## Reliquias: estado visible (`relicSt`, tambien `Assets.cenizarRelicState(state, id)`)
| Reliquia | fase propia | eslabon de F7 | antes de su fase | en su fase | despues (si no se rompio) | rota |
|---|---|---|---|---|---|---|
| `cayado` | F2 | 1 Doble Embestida | `off` (gris, invulnerable) | `active` (brillo fuerte + pulso) | `burning` (brillo suave; en F7 con numero) | frame roto |
| `nucleo` | F3 | 2 Doble Martillazo | idem | idem | idem | idem |
| `ojo` | F4 | 3 Coro de tres conos | idem | idem | idem | idem |
| `colmillo` | F5 | 4 Ventisca doble | idem | idem | idem | idem |
| `corona` | F6 | 5 Zumbido en espiral | idem | idem | idem | idem |
| `core` (Corazon de Ceniza) | F7 | (el 6, Sol, siempre queda) | oculto (solo zocalo) | latido; `exposed`/pecho abierto = frame expuesto | - | hueco |
Anclas de las Reliquias en la tabla de abajo; todas siguen la pose (el Cayado va en la mano derecha, el Ojo/Corona con la cabeza). Dibujar un medidor de rotura: `Assets.drawRelic(ctx, id, x, y, {state, hp 0..1})`.

## Ataques (`Assets.bossPoseNames('cenizar')` = `zarpazo cometas barra llamada extasis embestida requiem martillazo lluvia coro mordisco coletazo invierno ventisca cornada zumbido estocada sol rosario cadena`)
Cada uno acepta `windup`+`wp` (telegrafia) y `strike`+`sp`. Atajo por fase (el numero de eslabon de la cadena entre parentesis; los eslabones reutilizan estas poses):
| fase | poses (wp 0->1 / sp 0->1) |
|---|---|
| F1 | `zarpazo` (brazo atras -> tajo con arco), `cometas` (ambas manos con orbes), `barra` (brazo hacia `aim`; golpe = rayo desde la mano `hand_r`, 560 px), `llamada` (anillo morado en el suelo, ascuas) |
| F2 | `extasis` (posa, clava el Cayado en el suelo, anillos violetas desde el cayado; `anchors.staffTip` = punto del cayado clavado = centro de los huecos), `embestida` (inclinado, lineas de velocidad; eslabon 1) |
| F3 | `requiem` (brazos en cruz, pecho/Nucleo al maximo, ondas naranjas), `martillazo` (punos arriba -> golpe, onda y polvo; eslabon 2), `lluvia` (manos arriba, brasas cayendo) |
| F4 | `coro` (cabeza atras, boca abierta, ondas de color por `voice`; eslabon 3), `mordisco` (cabeza en picado, `anchors.head`), `coletazo` (la capa de humo barre) |
| F5 | `invierno` (escarcha y copos, tinte frio), `ventisca` (empuja con ambas manos, rafagas), `cornada` (cabeza baja, lineas de cono) |
| F6 | `zumbido` (pose fija: brazos abiertos, tres hexagonos de ambar en el suelo; eslabon 5), `estocada` (brazo a `aim`, estela ambar desde `hand_r`) |
| F7 | `sol` (brazos arriba y sol sobre la cabeza `fx_sol_pulse`; golpe = anillo que se expande por `sp` de 60 a 340 px; luego `stun`), `rosario` (cuentas de los 6 colores orbitando, glifos), `cadena` (= `desperate`: igual con aura y ojos F7) |
La cadena usa `chain` + las poses de cada eslabon. El golpe del `sol` usa `sp` para el anillo: pasar `sp` siempre.

## Anclas (`Assets.bossAnchors('cenizar'|'incendio', state)`, `{x,y,r}` relativos a (x,y), con `facing`, `hover`/`lift` y pose aplicados; MISMO state que `drawBoss`)
| clave | que es | r | reposo (facing 1, hover 30) |
|---|---|---|---|
| `body` / `torso` | hurtbox de contacto (circulo logico, elevado) / centro del torso | 96 / 70 | (0,-30) |
| `head` / `eyes` / `mouth` | cabeza (para `mordisco`/`cornada`) / ojos / boca (ondas del Coro) | 34 / 8 / 10 | (22,-110) / (26,-106) / (34,-78) |
| `crown` | corona de cinco puntas (decorativa) | 22 | (22,-152) |
| `tips[0..4]` | las cinco puntas (colores: morado, naranja, turquesa, azul-blanco, ambar) | 6 | (-14,-144) .. (58,-144) |
| `corona` | **Reliquia Corona de cera** (parte rompible F6) | 22 | (24,-182) |
| `ojo` | **Reliquia Ojo del Olvido** (frente, F4) | 16 | (24,-130) |
| `nucleo` (= `origin`) | **Reliquia Nucleo** (pecho, F3; origen de Requiem/Sol) | 20 | (40,-46) |
| `core` / `corazon` | **Corazon de Ceniza** (F7, solo en la ventana) | 18 | (-12,2) |
| `colmillo` | **Reliquia Colmillo glacial** (hombro izquierdo, F5) | 18 | (-96,-128) |
| `cayado` | **Reliquia Cayado** (cabeza curva del baculo en la mano derecha, F2) | 22 | (101,-19) |
| `staffTip` | pie del baculo (clavado en `extasis`: centro del Exodo de Cenizas) | 8 | (102,39) |
| `hand_r` / `hand_l` | manos (origen de `cometas`, `barra`, `estocada`, rayo y orbes) | 14 | (100,13) / (-96,14) |
| `aim` | `{x,y} = hand_r, a = aim del state normalizado 0..2pi` (direccion de barra/estocada) | 0 | - |
| `glyphs` | centro de la fila de glifos del Anuncio (sobre la cabeza) | 0 | (22,-230) |
| `feet` / `groundShadow` / `hover` | suelo bajo el cuerpo / sombra / `{x:0,y:-hover,h:hover}` | 0 / 150 | (0,112) / (0,116) / h 30 |
Cambian con la pose (brazos, cabeza, inclinacion): llamar cada frame. Todas las Reliquias se apuntan con su ancla (`r` = radio de acierto sugerido).

## Telegrafias nuevas: `Assets.drawBossTele(ctx, kind, x, y, o)` (mismas `o`: `p` 0..1, `a`, `color`, `fix` (por defecto p>=0,7), `sig`, `t`; alfa maximo ~0,4)
| kind | parametros | uso en DESIGN-v7 |
|---|---|---|
| `barrido` | `w:60, len:520, sweep:1.745 (100 grados), a` (angulo inicial), `sp` 0..1 (progreso del giro del golpe) | Barra de Rescoldo F1: sector rojo + barra inicial/final + barra actual con flecha de sentido |
| `faros` | `r:360, gaps:[rad..], dir:+1/-1, inv:0..1` (centro (x,y) = cayado clavado) | Exodo de Cenizas F2: anillo guia con faros blancos en los huecos y flecha del giro; con `inv>0` las flechas se invierten parpadeando (avisar 700 ms antes de la inversion). Sin relleno |
| `islas` | `pts:[{x,y,r}]` (islas SEGURAS, blanco azulado) | Requiem Abrasador F3: islas pulsantes con check; el resto es lava (lo pinta el mundo) |
| `eco` | `r` (circulo) o `arc`+`a` (cono) | Eco del Coro F4: contorno punteado + aspa en la posicion espejo (dibujar desde que suena la voz con `p`=0; `p` sube hasta el aviso lleno de 900 ms) |
| `sol` | `r:330, inner:120` | Sol de Cenizar: rosquilla letal con la zona segura central blanco azulada y rayos |
| `brasa` | `r:120` | brasa sobre hoguera F5 (naranja, no rojo: es dano pero distinto del carril rojo) |
Para los demas eslabones sirven los viejos (`lane`/`rect` carril 100x560, `circle` martillazo r90, `cone` 40 grados alcance 420, `donut`) y las funciones de abajo. **Cualquier telegrafia acepta `link:1..6`**: dibuja el glifo numerado encima (en `gx,gy` o en (x,y)).

## VFX en funciones (dibujan en `ctx`, coordenadas de juego)
- `Assets.drawChainGhost(ctx, link, shape, x, y, o)`: contorno fantasma de un eslabon (alpha 0,25 por defecto; `solid:true` y `alpha` 0,9 en el ultimo 30 %) con el color del jefe original (`Assets.CENIZAR_LINK_COLORS` = morado Pastor, naranja Karceron, turquesa Letea, azul-blanco Yarlak, ambar Melaria, blanco Cenizar) y el numero. `shape`: `'lane'|'wave'` `{w,len,a}`, `'circle'` `{r}`, `'cone'` `{r,arc,a}`, `'donut'` `{r,inner}`, `'hexring'` `{R,th,gaps,gapHalf}`; `o.num:false` sin numero, `o.gx/gy` posicion del numero. Es la vista previa de toda la cadena y el contorno del eslabon activo (relleno rojo = la telegrafia normal).
- `Assets.drawCenizarGlyph(ctx, x, y, n, {state:'active'|'done', size:40, alpha, pulse, t})`: glifo 1-6 (usa `fx_cenizar_glyph`).
- `Assets.drawRelic(ctx, id, x, y, {state:'active'|'off'|'burning'|'broken', scale:1 (1 = tamano del sprite final), hp:0..1 (anillo de medidor), link (numero si burning), alpha, t})`: Reliquia suelta para el HUD (marcas de la barra) y el mundo.
- `Assets.drawCenizarShards(ctx, x, y, p, {kind:'cayado'|'nucleo'|'ojo'|'colmillo'|'corona'|'core', n})`: rotura de Reliquia (~800 ms, p 0..1) en el ancla; usa `fx_cenizar_shatter` + esquirlas `fx_cenizar_chip`.
- `Assets.drawEmberRing(ctx, x, y, R, {state:'idle'|'warn'|'hit', p, gaps:[rad..], gapHalf:0.39 (45 grados), th:22, style:'spine'|'ice'|'ember', alpha, t})`: oleada circular con huecos (anillos de espinas del Exodo F2 y de hielo/brasa F5), mismo contrato que `drawMelariaRing`; marcas blancas en los bordes de cada hueco; `warn` rojo que se llena con `p` (ultimo 30 % solido).
- `Assets.drawAshPuddle(ctx, x, y, {r:40, age:0..1 (de 5 s), ignite:0..1, alpha, t})`: Ceniza viva de F1 (charco gris = peligro de suelo; con `ignite` el Fuego la limpia: destello + humo, sin dano).
- `Assets.drawAshPillar(ctx, x, y, {hp 0..1, rebuild 0..1, struck, alpha})`: igual que `drawWaxPillar` (entero hp>0,5, agrietado >0, escombro 0; en 0 con `rebuild` aro de aviso + fantasma). Ancla de colision (final) (28,82): se dibuja en (x-28, y-82). Ordenar por y+12.
- `Assets.drawCraterSeals(ctx, {cx:720, cy:405, R:300, ry:0.6, lit:[1,1,1,1,1], t, alpha})`: los cinco sellos de F7 en el suelo (pentagrama por jefe, del color de cada jefe; apagado = gris).
- `Assets.drawAshFall(ctx, w, h, t, {count:30, quality:'alta'|'media'|'baja', intensity})`: ceniza y brasas que suben, de pantalla (= `drawFireflies` en el bioma crater); Alta 30, Media 15, Baja 0.
- Iconos: `drawWeakIcon` ya sirve; Cenizar usa Hielo x1,25/Acero x1,1 en F1 (la logica cambia `weak/resist` por fase).

## Sprites (nombre, final px, frames, notas)
| sprite | final | frames | notas |
|---|---|---|---|
| `boss_cenizar_torso` | 224x192 | 4: 0 idle, 1 rugido (costillas al blanco), 2 ventana abierta (cavidad con luz), 3 dano | centro (112,96); zocalos del Nucleo (152,80) y del Corazon (100,128) |
| `boss_cenizar_head` | 96x96 | 4: 0 neutra, 1 rugido (mandibula abierta), 2 herida, 3 abatida | corona de 5 puntas SIN gemas (las pone el compuesto: `A.CENIZAR_TIPS` = coordenadas finales de las 5 puntas); visor oscuro para `boss_cenizar_eyes` |
| `boss_cenizar_eyes` | 48x20 | 7 (`phase1`..`phase7`) | dos ojos oblicuos; encima del visor en (2,4) desde el centro de la cabeza |
| `boss_cenizar_arm_l` / `_arm_r` | 80x128 | 3 c/u: `rest`, `attack` (mano abierta con garras), `broken` (agrietado/apagado) | pivote del hombro (40,16); mano en (40,112); el brazo derecho porta el Cayado |
| `boss_cenizar_cloak` | 192x128 | 4 (`sway` 5 fps) | capa de humo detras del cuerpo; arrastra a la izquierda |
| `reliq_cayado` | 40x72 | 3: `active`, `off`, `broken` | punto de agarre (20,44); cabeza curva arriba |
| `reliq_nucleo` | 56x56 | 3 | esfera de brasas con nucleo blanco-amarillo |
| `reliq_ojo` | 40x32 | 3 | ojo turquesa de hendidura vertical |
| `reliq_colmillo` | 40x64 | 3 | colmillo glacial apuntando arriba |
| `reliq_corona` | 64x48 | 3 | corona de cera con gemas ambar y llamas |
| `boss_cenizar_core` | 56x56 | 3: `beat`, `exposed` (blanco, grande), `broken` | Corazon de Ceniza (solo F7) |
| `boss_cenizar_portrait` (= `boss_incendio_portrait`) | 96x96 | 3: neutro, furia, herido | `drawBossPortrait('cenizar'|'incendio', ctx, x, y, {size:96, mood})` |
| `trophy_cenizar_cayado` / `_nucleo` / `_ojo` / `_colmillo` / `_corona` / `_corazon` | 32x32 | 2 c/u: 0 normal, 1 ROTO/sin conseguir (gris, aspa roja) | trofeos (Cayado de Ceniza, Nucleo Ceniciento, Ojo Anegado, Colmillo de Ceniza, Corona de Ceniza, Corazon de Ceniza) |
| `insignia_brasa_primera` | 32x32 | 2: `won`, `locked` | Insignia 11 "Brasa Primera" |
| `fx_cenizar_glyph` | 64x64 | 12: 0-5 activos (1-6), 6-11 ejecutados; anims `g1..g6`, `d1..d6` | anillo del color del jefe original + numero |
| `fx_chain_ghost` | 128x128 | 1 | anillo punteado generico (para escalar; el contorno real de eslabon es `drawChainGhost`) |
| `fx_ash_puddle` | 72x72 | 3: `fresh`, `settled`, `fade` | disco r ~31 final: escalar a r 40 |
| `fx_ember_ring` | 256x256 | 4: `idle`, `warn`, `hit`, `fade` | anillo de espinas de brasa, radio ~112 final |
| `fx_sol_pulse` | 256x256 | 4: `charge` (0-1 sol pequeno/grande), `pulse` (2-3 anillo, radio ~104 final) | |
| `fx_cenizar_shatter` | 128x128 | 5 (`burst` 14 fps sin ciclo) | rotura de Reliquia |
| `fx_cenizar_chip` | 32x32 | 6: ceniza, brasa, cera, hielo, astilla de baculo, fragmento de ojo | esquirlas |
| `obs_ash_pillar` | 56x104 | 3: `whole`, `cracked`, `rubble` | pilar r 28, ancla (28,82) |
| `tile_crater` | 64x64 | 6 variantes SIN costuras (0-1 lisas, 2 facetas, 3-5 con vetas de brasa) | suelo de vidrio volcanico (ground0..9 del bioma = estas a 32x32) |
| `decor_crater` | 64x64 | 6: pila de brasas, esquirla de vidrio, tablon, cuenco, piedra agrietada, tizon | ancla base-centro (32,56) |
| `decor_hearth` | 192x160 | 3: `chimney`, `table`, `chair` | ruinas del Hogar (sin colision), ancla base-centro (96,152) |
Presupuesto real: **38 sprites / ~113 frames** (la arena reutiliza fx_hex_ring de Melaria, `proj_icicle`, `fx_lava_tile`, `obs_ice_pillar`, `fx_fire_cell` y la hoguera, sin arte nuevo).
Reusa: `fx_part_break` (alternativa), `drawBossWave`, `drawBossVignette`, `icon_weak`/`icon_resist`, `drawMelariaRing` (anillos hexagonales de F6 bidireccionales: R = k*83, 2 huecos), `drawWaxPillar`/`drawIcePillar` (pilares de cristal de F4).

## Bioma `crater` (`Assets.setBiome('crater')`) y arena
- `Assets.biomes()` incluye `'crater'`; `getBiome()` -> `'crater'`; `biomeInfo('crater')`. Mismo mecanismo que `panal`/`tundra`: `ground0..9` = vidrio volcanico (32x32 final), `rock/grass/bush/bones/stump/column/torch/fog` = versiones del Crater, `vignette()` por defecto con tinte `44,10,4`, `drawFireflies()` = `drawAshFall`, `drawRitualGlow()` nada, `decorate()` nada (el decorado va horneado). `setBiome('otro')` lo desactiva. Pasa por `addToPhaser` (`name@crater:i`).
- `Assets.arena(w,h,{seed})` en crater -> `{canvas, torches:[], ritual:null, pillars:[{x,y,r:28}x6], seals:[{x,y}x5], hearth:{x,y}, lights:[{x,y,r}]}` (coordenadas escaladas por `w/1440`, `h/810`). El canvas lleva horneados: suelo de vidrio con 9 grietas de brasa que irradian del hogar, resplandor, ~26 piezas de decorado (fuera del centro), borde de roca oscura y viñeta; en el centro las ruinas del Hogar (chimenea, mesa y silla quemadas, sin colision).
- `Assets.CRATER` (geometria base 1440x810, **sugerida**; la logica manda): `{W,H,center:[720,405], hearth:[720,392], pillars:[6 x [x,y]] (hexagono 430x240 alrededor del centro), pillarR:28, seals:[5 x [x,y]] (pentagono 300x180)}`. Los sellos solo se pintan en F7 con `drawCraterSeals`; los pilares se pintan dinamicamente con `drawAshPillar` (no van horneados).
- Mutaciones por fase (lava de F3, charcos de F4, hielo de F5, anillos de F6): las pinta el mundo con los sistemas ya hechos; el arena base no cambia.

## Cinematica final y creditos (arte simple, procedural; sin dependencias del mundo)
- `Assets.ENDING = {duration:50000, stages:[[0,0.14,'ruinas: solo queda una brasa'],[0.14,0.45,'la brasa prende el hogar'],[0.45,0.7,'la casa se recompone, llegan los amigos'],[0.7,0.9,'amanece'],[0.9,1,'fundido calido a creditos']]}`.
- `Assets.drawEndingScene(ctx, w, h, p, {t})`: escena a pantalla completa (w x h), `p` 0..1 = progreso de la cinematica (recomendado `elapsed/duration`); `t` ms opcional para el parpadeo (por defecto `p*duration`). Habitacion del Hogar de noche con la chimenea y una sola brasa; el fuego prende y crece (luz calida, chispas); la mesa y la silla quemadas se reparan; aparecen cinco siluetas con luz de borde en este orden: Lanudo, Vesper, Castana, Grum, Ulalume (marcadores: nube de lana, orejas puntiagudas, delantal, anchos hombros, capucha: **placeholders** hasta tener el arte de los NPC de `assets_village.js`; si se quieren los sprites reales, dibujarlos encima en las posiciones `hx + xs[i]`); la ventana pasa de noche a amanecer; fundido a oscuro calido al final para empezar los creditos. Coste: ~40 trazados, sin offscreen.
- `Assets.drawCredits(ctx, w, h, tMs, lines, {speed:38 px/s, size, color, y0})`: creditos que suben; `lines` = array de strings (`''` = espacio) u objetos `{h:'Titulo'}`; devuelve `true` cuando la ultima linea ya salio. Dibujar sobre el fundido de `drawEndingScene(p=1)` o un fondo oscuro. Los textos los pone la logica.
- Las 3 mejoras visuales de la aldea reconstruida (sec. 11 del diseno) las integra el programador con el arte de la aldea (el brasero ya existe: campfire).

## Muerte (`dying:true, dt:ms`; `deathMs` 4000)
0-150 ms flash blanco; 0-900 tambalea (parpadeos, temblor, baja del vuelo a tierra); **200-1000 las cinco gemas de la corona se apagan una a una (de la ultima a la primera) con destello del color de cada jefe**; **500: las Reliquias que no se rompieron salen despedidas, rebotan y se apagan** (las rotas ya no estan); 600-1800 se desploma (cabeza gacha, pecho abierto, costillas que se apagan, ojos apagados desde 1500); 1800-3300 el cuerpo se **deshace de arriba abajo en ceniza** (cuadrados grises que caen) y **brasas que suben**, y se amontona un charco gris; **la ultima brasa queda en el pecho, parpadea, cae al suelo y se apaga hasta 4000** (la brasa que no se apagaba); 3000-4000 humo gris; a 4000 no pinta nada (quitar la entidad). Recomendado: `fx.shake(12, 900)`, hit-stop 120 ms, congelar 400 ms si muere durante la Cadena Final (no avanzar `dt`).

## Notas para la logica / HUD
- No tapa a Marlo: telegrafias <= 0,4 de alfa; jefe ordenado por `y + 112`; aro de ventana, anillos y sellos van en el suelo. Zona segura = blanco azulado (islas, interior del Sol, huecos de anillo); dano = rojo; brasa/hoguera = naranja; ceniza viva = gris.
- Entrada (3,5 s): `roar` 0->1 con `crownLit` 0->5 (una gema cada ~400 ms) y `shake(10, 600)`; retrato en la tarjeta: `drawBossPortrait('cenizar', ctx, x, y, {size:96, mood:0})`.
- Puerta de fase: `immune:true` 3 s (cupula de brasas) + `roar`; la mutacion de arena la hace la logica. `phase` cambia ojos/aura al instante.
- Reliquias: al romper una poner `broken.<id> = true` y lanzar `drawCenizarShards(ctx, ancla.x, ancla.y, p, {kind:id})` (+ derribo: `stun:true`). Con el Cayado roto, `extasis` sigue usando el baculo (roto = sin brillo): la logica es quien acorta el patron.
- Cadena F7: Anuncio = `chain:{links, done:0, announce:0->1 en 1500 ms}` + `windup:'rosario'` + `drawChainGhost` de todos los eslabones (alpha 0,25); cada eslabon: su pose (`embestida`, `martillazo`, `coro`, `ventisca`, `zumbido`, `sol`), `chain.done` sube al ejecutarse, y telegrafia normal con `link:n`. Tras el Sol: `stun:true` 4 s + `exposed:true` (ventana, Corazon x2).
- Cadena Final (desesperado): `desperate:true`, mismos `chain` pero con los 6 eslabones y `exposed` entre eslabones.
- HUD: marcas de Reliquia con `drawRelic` (`state` por reliquia, `hp` en la fase propia); glifos 1-6 con `drawCenizarGlyph`; trofeos `trophy_cenizar_*`; insignia `insignia_brasa_primera`.

---

## P7 (Integración): `src/assets_p7.js`
Arte procedural mínimo, mismo estilo que la aldea (contorno `#1b1124`, color plano). Se carga tras `assets_tree.js`; sin él el Portal y la plaza usan su dibujo de reserva.
- `Assets.drawDestIcon(ctx, id, cx, cy, size, o)` -> `true` si existe el icono. `id`: `'bosque'` (abeto), `'cripta'` (lápida), `'asfodelo'` (flor), `'tundra'` (copo), `'panal'` (hexágono con miel), `'crater'` (llama sobre brasa). Base 32 x 32 escalada a `size`; `o.dim` = destino cerrado (alfa 0,35).
- `Assets.drawHearthStatue(ctx, x, y, t, o)`: estatua del Hogar con los pies en (x, y), ~110 x 120 px y resplandor. `t` = ms (parpadeo de las llamas); `o.lit` = cuencos encendidos (0-5, uno por jefe vencido), `o.final` = Brasa Primera dorada (Cenizar vencido).


## P8: rendimiento (sin cambios de contrato)
- `Assets.drawFog(ctx, w, h, tMs, { alpha, layers, view })`: con `view` ({x, y, w, h} del mundo visible) cada capa se pinta una vez en un lienzo que se repite cada 3 columnas y por fotograma se copian 1-2 trozos de la vista; sin `view` es el dibujo teselado de antes. `?fogc=0` fuerza el teselado.
- `Assets.rthr(id, s, render)`: usada por `Assets.drawBoss` de los 6 jefes; repinta el lienzo del cuerpo como mucho cada 24 ms y reutiliza el resultado entre medias (no se aplica con `s.dying`). `?thr=0` la desactiva. El contrato del estado `s` no cambia.
- `G.txt` cachea las cadenas con contorno que se repiten (lienzo pequeño por cadena + escala); `?txc=0` lo desactiva.


---

## Armadura y taller de Carapa (v8): `src/sfx_armor.js`
Audio procedural (sin muestras). **Cargar tras `sfx_fusion2.js`** (necesita `G.Snd.V/tone/hiss`; si no existen, no hace nada). El programador anade el `<script>` y engancha. Todo suena con `G.Snd.play(nombre, pitch)` (respeta mute/volumen master, tope 4 voces por nombre). Los niveles estan medidos (pico 0,03-0,27 antes del master, sin saturar; ni `fuse` ni `card_select` quedan tapados).
Atajo: `G.Snd.armor(tipo, arg, pitch)`; `G.Snd.armornames` lista todos los ids.

| Id | Atajo | Uso |
|---|---|---|
| `smith_hammer1/2/3`, `smith_hammer` (aleatorio de los 3, con micro-variacion de tono) | `armor('hammer')` | martillazos al trabajar en el yunque (repetir cada 0,4-0,8 s) |
| `armor_anvil` | `armor('anvil')` | yunque ligero, dos golpes agudos, al fabricar |
| `smith_sparks` | `armor('sparks')` | chispas tras un martillazo |
| `smith_quench` | `armor('quench')` | templar / enfriar (siseo, ~0,7 s) |
| `smith_open` / `smith_close` | `armor('open')` / `armor('close')` | abrir / cerrar el panel del taller |
| `armor_stitch` | `armor('stitch')` | costura (piezas de tela/Aldeano) |
| `smith_voice1/2/3`, `smith_voice` | `armor('voice')` | tick-tick de Carapa; uno por letra o por palabra (muy corto) |
| `armor_equip_leather` / `_metal` / `_charm` (alias `armor_equip_light` / `_heavy`) | `armor('equip','leather'\|'metal'\|'charm')` | equipar por slot: cuero (hebilla), metal (placa), talisman (campanilla) |
| `armor_unequip_leather` / `_metal` / `_charm` | `armor('unequip', slot)` | desequipar, version mas seca y corta |
| `armor_upgrade1/2/3` (`armor_upgrade` = +1) | `armor('upgrade', 1..3)` | mejora: golpe + campanilla ascendente (2, 3 y 4 notas); +3 con eco y brillo |
| `armor_craft` | `armor('craft')` | fabricar pieza: martillazo + jingle de 3 notas (~0,3 s) |
| `armor_set2` / `armor_set4` | `armor('set2')` / `armor('set4')` | stingers al activar bono de set de 2 / 4 piezas |
| `armor_deny` | `armor('deny')` | error / no alcanza material (dos pulsos graves, sin estridencia) |
| `armor_hit_soft` / `armor_hit` / `armor_hit_heavy` | `armor('hit', reduccion 0..1)` | golpe amortiguado que acompana a `hurt`: <20 % soft, 20-40 % normal, >=40 % heavy. Lanzar al mismo tiempo que `hurt` |
| `workshop_amb` | `armor('amb')` | ambiente opcional de ~1,6 s (fuelle, martillo lejano, brasas), muy bajo; repetir cada ~1,8 s solo mientras Marlo este cerca del toldo |

`pitch` (2.o argumento de `play`, 3.o del atajo) multiplica la frecuencia (defecto 1). Verificado en Chromium headless: carga sin errores, renderizado offline de los 34 sonidos sin silencio ni clipping.

### Armadura v8, sets nuevos y extras: `src/sfx_armor2.js` (cargar DESPUES de `sfx_armor.js`; el programador anade el `<script>`)
Procedural, no toca `sfx_armor.js`. Atajo `G.Snd.armor2(tipo, arg, pitch)`; `G.Snd.armor2names` (32 ids) y tambien anadidos a `G.Snd.armornames`. `set` = `letea|yarlak|melaria|cenizar`; `arg` de equip/set/upgrade acepta `'letea'`, `'letea:2'` (nivel) o `{set,lvl}`.

| Id | Atajo | Uso |
|---|---|---|
| `a2_equip_<set>` | `armor2('equip', set)` | equipar pieza del set: letea burbujas de pantano, yarlak cristal de hielo, melaria cera/miel, cenizar brasa y ceniza |
| `a2_upgrade_<set>_1/2/3` | `armor2('upgrade', 'set:n')` | mejora +1/+2/+3 (2, 3, 4 notas con escala propia por set; +3 con brillo y cola) |
| `a2_set_<set>` | `armor2('set', set)` | set completo, stinger distinto por set (~0,8 s) |
| `a2_talisman_mini` | `armor2('talisman')` | talisman de minijefe obtenido (campanilla mistica + pulso grave) |
| `a2_hit_<mat>` | `armor2('hit', mat)` | golpe amortiguado con `hurt`; mat = `leather|metal|charm|letea|yarlak|melaria|cenizar` (otro -> metal) |
| `a2_equipo_open` / `a2_equipo_close` / `a2_equipo_try` | `armor2('open'/'close'/'try')` | boton EQUIPO: abrir, cerrar y probar equipo |
| `a2_achv` | `armor2('achv')` | logro de armadura (fanfarria ~0,9 s) |

Verificado en Chromium headless (Playwright): carga sin errores y los 32 ids suenan sin excepciones.


---

# Armaduras v8 "Carapa" (src/assets_armor.js, cargar DESPUES de assets_village.js; solo arte, sin logica)
MVP: Carapa + 12 piezas (sets Aldeano, Pastor y Karceron x slots Yelmo/Peto/Grebas/Talisman). Mismo estilo que la aldea (contorno `#1b1124`, rasterizado x2, `t` en ms). Todas las funciones son SEGURAS: con ids desconocidos o sin `Assets._h` devuelven/dibujan una reserva simple y nunca lanzan (un `console.warn` unico). No toca `index.html` ni `sw.js`: el programador anade `<script src="src/assets_armor.js">` (y a la lista de `sw.js`).

## 1) Ids aceptados
- `setId`: `'aldeano'` (T0, cuero/lana tostado `#b8a878`), `'pastor'` (alias `'esquila'`, T1, acero `#9aa4b0` con lana y cuernos), `'karceron'` (alias `'carcelero'`, T2, hierro oscuro con brasa `#ff6a1a`). Desconocido -> `'aldeano'`.
- `slot`: `'yelmo'`, `'peto'`, `'grebas'`, `'talisman'` (alias en ingles `helmet|chest|legs|charm`, y con tilde). Desconocido -> `'yelmo'`.
- Silueta por slot: Yelmo = cupula (aldeano gorro con borla / pastor casco con cuernos de carnero / karceron yelmo con rejilla de brasa y pinchos); Peto = torso con hombros (jubon con cordones / placas con cuello de lana / coraza con nucleo de brasa y cadena); Grebas = DOS piernas con bota (cuero / acero con rodillera y lana / pinchos y grillete); Talisman = colgante en cordon (amuleto con casita / cuerno curvo con cascabel / llave de la cripta).
- `Assets.ARMOR_ART` = `{ready, sets, slots, setAlias, slotAlias, rarityColors[5], rarityNames[5], refColors[4], setColors, defaultRarity, normSet(id), normSlot(id), pieceCanvas(set,slot)}`.

## 2) Iconos de pieza (32x32 base = 64x64 final)
- `Assets.armorIcon(setId, slot, refuerzo=0, {rarity, locked})` -> `canvas 64x64` **cacheado** (no modificar; es seguro dibujarlo con `drawImage`/`textures.addCanvas('armor_<set>_<slot>_<n>', c)`). 12 piezas x 4 refuerzos = 48 variantes, creadas en 1ª peticion (~0,005 ms al dibujar, ya cacheado).
- `Assets.drawArmorIcon(ctx, setId, slot, x, y, size=32, {ref, rarity, locked, alpha})`: x,y = esquina sup. izq. Con `size<64` suaviza.
- Capas: fondo degradado del color del set (tan / azul acero / rojo brasa) + pieza + **marco de rareza** (borde 1,5 px: 0 comun `#8f8898`, 1 poco comun `#4ac86a`, 2 raro `#4a9aff`, 3 epico `#b06aff`, 4 legendario `#ffb030`; por defecto aldeano 0, pastor 1, karceron 2; `rarity` lo sobrescribe) + **refuerzo**: +0 nada; +1 filete bronce `#c98a4a` y chapita "+1"; +2 plata `#dfe6f4` y "+2"; +3 oro `#ffd23a`, "+3" y destellos. `locked:true` = oscurecido (sin fabricar/sin tener).
- `Assets.armorSlotIcon(slot, {hot})` -> canvas 64x64 cacheado: **slot vacio** (silueta tenue sobre casilla discontinua; `hot` = resaltado al arrastrar/seleccionar). `Assets.drawArmorSlotIcon(ctx, slot, x, y, size=32, {hot})`.
- Defensa/HUD: sprite `icon_def` (escudo azul petroleo con aspa y gema dorada; 24x24 base = 48x48 final, 1 frame) y `Assets.drawDefIcon(ctx, x, y, size=24, {alpha})` (legible desde 16 px). Para HP de armadura / Aplomo / Afinidad reusar `icon_hp`/`icon_hp_armor` existentes o las piezas; no hay iconos nuevos de esos stats en el MVP.

## 3) Carapa (NPC)
- Sprite `npc_carapa`: 40x42 base = **80x84 final**, pies en (40,80), mira a la DERECHA (igual que los demas NPC). Armadilla azul petroleo `#3a7a86` con caparazon en bandas, hocico largo, gafas de taller en la frente, cinta metrica al cuello, delantal de cuero y martillito.
- Frames: 0 idle, 1 idle2 (inspira), 2 parpadeo, **3-5 martillar** (3 alza, 4 golpe, 5 golpe con chispas), 6 sorpresa, 7 hablar (boca pequena), 8 hablar (boca abierta), 9 feliz.
- Anims (`Assets.animFrame('npc_carapa', anim, t)`): `idle` (4 fps, respira + parpadeo ~5 s), `work` = martillar (6 fps; el martillo cae hacia la derecha-abajo: yunque a su derecha), `talk` (8 fps), `happy`, `surprise`.
- `Assets.drawCarapa(ctx, x, y, t, {anim='idle', flip, scale, shadow, alpha})`: x,y = PIES (defecto sugerido 262,452). `Assets.drawNPC(ctx,'carapa',x,y,t,{anim})` tambien funciona (esta registrada en `Assets.VILLAGE.npcs.carapa` = `{name:'Carapa', title:'Armera', x:262, y:452, flip:false, color:'#3a7a86', top:66, sw:22}`; `top` para burbuja/marca `!` en y-top-8).
- **NO se anade a `Assets.NPC_NAMES`**: `drawVillage` NO la pinta sola; la logica decide cuando aparece (tras vencer al Pastor) y la dibuja con `drawWorkshop`/`drawCarapa`.
- Retrato: sprite `portrait_carapa` 48x48 base = **96x96 final** (marco incluido; frames 0 neutro, 1 feliz, 2 hablando; anims `neutral`, `happy`, `talk` 7 fps). `Assets.drawCarapaPortrait(ctx, x, y, {mood:0|1|2, size:96})` o `Assets.drawPortrait(ctx,'carapa',x,y,{mood})`.

## 4) Taller-toldo (decor) y maniqui
Sprites (ancla = bottom-center, tamanos finales): `vil_workshop` **192x144** (frames 0 abierto, 1-2 parpadeo del farolillo, 3 CERRADO con lona y cartel "VUELVO PRONTO"; anims `lamp` 4 fps y `closed`) | `vil_mannequin` 56x96 (base de madera + torso de tela, 1 frame) | `vil_armorrack` 80x112 (perchero con escudo, gorro y peto de cuero, 1 frame). El yunque es el `vil_anvil` de la aldea (44x28).
- `Assets.ARMOR_WORKSHOP` (px del canvas 960x540): `carapa` (datos NPC), `workshop {x:262,y:440,sort:440}`, `mannequin {212,455}`, `rack {310,452}`, `anvil {292,454}` (golpe del martillo cae en `hammerTarget {291,436}`, chispas en `sparks {298,437}`), `colliders [{id,x,y,w,h}]` (toldo base `166,410,192x30`, maniqui, perchero, yunque), `lights [{x:342,y:340,...}]` opcional para `VILLAGE.lights`. Nota: la cumbre del toldo (y 296-308) tapa ~12 px el pie del tablon de misiones (300,308); es intencional (profundidad), no hay colision ahi.
- `Assets.drawMannequin(ctx, x, y, equip, t, {scale})`: x,y = base-centro. `equip = {yelmo, peto, grebas, talisman}` con cada valor `'aldeano'|'pastor'|'karceron'` o `{set, ref}` o `null` (vacio). Superpone las siluetas de pieza sobre el maniqui.
- `Assets.drawWorkshop(ctx, t, {open=true, carapa=true|false|{anim,flip}, equip, hammer=false, sparks=true})`: dibuja TODO el taller ordenado por y en coords de aldea. Pensado como UN actor de `drawVillage`: `actors:[{y:452, draw:c=>Assets.drawWorkshop(c,t,{open:bossKills.pastor>0, equip, hammer:crafting})}]`. `open:false` = toldo cerrado "Vuelvo pronto" (sin Carapa/maniqui/perchero). `hammer:true` (o `carapa:{anim:'work'}`) martilla con chispas; `carapa:{anim:'talk'}` mientras dialoga. Marlo debe ordenar con sus pies (y>452 queda delante).

## 5) Fallbacks y rendimiento
- Sin `Assets` o `_h`: `armorIcon`/`armorSlotIcon` devuelven cuadro 64x64 con letra del slot y "+n"; `drawCarapa`/`drawDefIcon` dibujan rectangulos; `drawWorkshop`/`drawMannequin` no pintan. Con `Assets` pero sin `assets_village`, `Assets.VILLAGE` puede faltar (se omite el registro de datos).
- Coste: se crean 3 sprites NPC/retrato + 4 de decor (~25 canvases) al cargar; los iconos son perezosos y cacheados. Probado en Chromium: 0 errores; 500 `drawArmorIcon` = ~2 ms.
- Pendiente (fuera del MVP): `fx_armor_block`, `vil_trophy_wall`, iconos `icon_set_*`/`icon_aplomo`/`icon_afinidad`, sets Letea/Yarlak/Melaria/Cenizar, overlay completo de Marlo vestido.

---

# Armaduras v8 parte 2 (src/assets_armor2.js, cargar DESPUES de assets_armor.js; solo arte)
Extiende `assets_armor.js` sin tocarlo: sets T3-T6, 5 talismanes de minijefe, Marlo vestido y `fx_armor_block`. Seguro (no lanza; si falta `assets_armor.js` solo avisa y no hace nada). El programador anade `<script src="src/assets_armor2.js">` justo tras `assets_armor.js` (e `sw.js`).
- **Sets nuevos** (mismos slots `yelmo|peto|grebas|talisman`, `ref` 0..3, misma API que los 3 del MVP): `'letea'` (alias `escama`, veneno, verde-azulado `#2f6f6a` + acido; rareza 3), `'yarlak'` (alias `glacial`, hielo `#9fd8ff` con pelaje y colmillos; rareza 3), `'melaria'` (alias `jalea`, panal dorado `#ffd23a` con alas; rareza 4), `'cenizar'` (alias `brasa_primera`, ceniza con brasa `#ff9a3c`/`#ffe45a`; rareza 4). `Assets.armorIcon(set, slot, ref, {rarity, locked})`, `Assets.drawArmorIcon(ctx, set, slot, x, y, size, {ref,...})` y `drawMannequin` los aceptan; los otros sets delegan en `assets_armor.js`. `Assets.ARMOR_ART.sets/setColors/defaultRarity/setAlias` incluyen los nuevos (`pieceCanvas` tambien).
- **Talismanes de minijefe** (1 por bioma, piezas 29-33; rareza 2 por defecto): `Assets.armorIcon('mini', id, ref, opts)` (o `Assets.miniTalismanIcon(id, ref, opts)`, `Assets.drawMiniTalisman(ctx, id, x, y, size, opts)`; `drawArmorIcon(ctx,'mini',id,...)` tambien). `id` = minijefe o bioma: `bosque`=carnero|tejedora (Colmillo de arrastre), `cripta`=alcaide|centinela (Llave maestra), `asfodelo`=hidra|planidera (Perla del rio), `tundra`=yeti_mayor|ventisquero (Brasa de bolsillo), `panal`=avispon|reina_joven (Gota de ambar). `Assets.ARMOR_ART.mini` = `{biomes, alias, info{nombre,bonus,ids,bg}, norm(id)}`. En maniqui: `talisman: {set:'mini', id:'panal'}`.
- **Marlo vestido**: `Assets.drawMarloArmor(ctx, x, y, t, {set, flip, scale=1, anim:'idle|walk|hurt', by, equip:{yelmo,peto}, alpha})`. x,y = CENTRO del sprite `player` (mismo punto que `G.fx.spr` / `drawMarlo`; en la aldea scale 1.3). Dibujarlo justo despues del sprite. `set` admite los 7 sets (`aldeano|pastor|karceron|letea|yarlak|melaria|cenizar` + alias) o null; `equip` mezcla sets por pieza. Devuelve true si dibujo. Cache por set/pose (24x24 -> 48x48).
- **fx_armor_block**: sprite `fx_armor_block` (32x32 base, 3 frames: impacto, escudo hexagonal, disipacion; anim `block`) y `Assets.fxArmorBlock(ctx, x, y, t, {scale=1, dur=300, alpha})`: x,y = centro, `t` = ms desde el golpe; devuelve false al pasar `dur` (el llamador lo descarta). Usa `lighter`, sin `shadowBlur`.
- Captura de verificacion: `studio/docs/capturas-herrero/5-armaduras-t3-t6.jpg`. 500 `drawArmorIcon` ~3 ms.

---

# Audio de cinematicas v9 (src/sfx_cine.js; cargar DESPUES de sfx_cenizar.js; solo audio procedural)
Contexto WebAudio propio que sigue desbloqueo, mute, volumen y suspend de Assets. No usa `G.rng` ni toca la simulacion. Seguro (try/catch; sin audio devuelve `false`). Tono: cuento junto al fuego, pero oscuro. Sin voz: solo bips de texto.

## Pistas (`Assets.music.setTrack(nombre); Assets.music.start()`; `Assets.music.stop()` al salir)
| Pista | Duracion | Contenido |
|---|---|---|
| `cine_intro` | 25 s exactos desde `start()` (100 pasos de 0,25 s) | 0-3 s crepitar de fogata y aire; bordon La1; melodia triste de caja de musica (La menor) desde 3 s; cuerda baja; 16,5-25 s crescendo oscuro (tritono, rugido, latido que se acelera) y golpe grave final en 25 s. Pasados 25 s queda un lecho de brasas y bordon suave: la logica lo deja o llama a `music.stop()`/cambia de pista |
| `cine_title` | bucle indefinido (8 compases, 72 BPM) | pantalla de titulo: bordon, arpegio lento de caja de musica (Am-F-Dm-E / Am-F-C-E), latido y brasas. Entra con fundido de 1,5 s |

- `Assets.cineMusicTime()` -> segundos sonados de `cine_intro` (0 si no suena); util para sincronizar vinetas, aunque el reloj del motor `G.Cine` manda. Para sincronizar mejor, llamar a `setTrack('cine_intro')`+`start()` al empezar la vineta 1 (fundido de entrada de 0,8 s).
- `renderMusic({track:'cine_intro'|'cine_title', bars?, steps?})` y `renderSfx('cine_*')` (OfflineAudioContext) para el visor de audio.

## SFX: `G.Snd.cine(tipo, arg, pitch)` (tambien `Assets.cine`) -> true si sono
| tipo | arg | Uso | Notas |
|---|---|---|---|
| `'blip'` | `'lanudo'` (o `'narrador'`) = narrador grave y calido; cualquier otro (`'vesper'`, `'grum'`, `null`...) = neutro (tecla cuadrada) | Bip de maquina de escribir. Llamarlo **uno por palabra** (diseno sec. 1), no por letra | `pitch` (defecto 1) multiplica; ademas hay +-8 % aleatorio. Sugerido: 0.9-1.2 segun la entonacion / personaje. Separacion minima 28 ms |
| `'title'` | - | Golpe de titulo/logo (~3,9 s con cola): impacto grave + campana oscura + brasas | al aparecer "SWARM HAND" |
| `'tap'` | - | Confirmacion de "TOCA PARA JUGAR" (calida, ascendente, ~1 s) | **Llamar DENTRO del gesto del usuario**: hace `Assets.unlock()` y `resume()` del contexto propio. Llamarlo ANTES de `music.setTrack/start` |
| `'trans'` | `'in'` (defecto, soplo que entra) / `'out'` (soplo que se apaga) / `'cut'` (corte seco) | Transicion entre vinetas | |
| `'next'` | - | Tic de madera al completar/avanzar una linea con un toque | |
| `'spark'` | 0..4 | Chispa = nota del leitmotiv en la vineta 4 (La, Do, Re, Fa, La 8va) | |
| `'skip'` | - | Stinger de salto de cinematica: barrido descendente + golpe seco + brasas (~0,5 s) | llamar al saltar, junto con `music.stop()` |

- Nombres internos (para `renderSfx`/visor): `cine_blip_lanudo`, `cine_blip_neutro`, `cine_title`, `cine_tap`, `cine_trans_in|out|cut`, `cine_next`, `cine_spark`, `cine_skip`; lista en `Assets.sfxCine`.
- Flujo sugerido: titulo `setTrack('cine_title')` al primer toque ('tap') -> intro `setTrack('cine_intro')` -> vineta 8 `cine('title')` -> `setTrack(<pista del contexto>)`. Si falta la pista/funcion, silencio.
- Pruebas: Playwright+Chromium, 0 errores; todos los SFX y las dos pistas se renderizan offline (intro 30 s con cola, pico 0,67).

---

# Cinematicas v9 - intro y titulo (src/assets_cine.js, FASE 1 de arte)
Archivo nuevo, solo arte. Cargar DESPUES de `assets.js` y `assets_village.js` (usa los sprites `player` y `npc_*`; sin ellos dibuja siluetas). El programador anade `<script src="src/assets_cine.js">` (y `sw.js`). Tono: cuento junto al fuego pero OSCURO (paleta calida baja, bordes casi negros, brasas). Procedural, sin librerias; nunca lanza (devuelve `false` si falla).
```
Assets.cine.scene(id, ctx, w, h, t, opts) -> bool   // pinta la vineta a pantalla completa en (0,0,w,h)
Assets.cine.title(ctx, w, h, t, opts)     -> bool   // pantalla de titulo
Assets.cine.list  // [{id,name,dur}]  ;  Assets.cine.ids ; Assets.cine.dur(id)
```
- `t` = ms desde el inicio de la vineta (anima fuego/brasas/latido). `opts`: `p` (0..1, progreso; por defecto `t/dur`; manda en parallax, zoom, y hitos), `calm` (Reducir destellos: llama y luces casi estables, sin titilar de estrellas, brasas mas lentas/escasas, sin destello al encender; en titulo el "TOCA PARA JUGAR" pulsa suave en vez de parpadear), `lite` (capas al 60 %), `vignette` (false = sin vineta), `vig` (fuerza 0..2), `bars` (0..1: letterbox integrado; o usar `letterbox`).
- **Vinetas** (`dur` sugerida en ms; es solo una guia, el ritmo lo manda `p`): `fogata` 5000 (aldea de noche, Lanudo y Marlo junto al fuego, push-in a Lanudo) | `hogar` 6000 (flashback ambar: casa grande, siluetas en las ventanas, el Pastor y su rebano) | `brasa` 6000 (chimenea; una brasa salta y vira de ambar a naranja sucio; zoom) | `rescoldos` 9000 (panel que se desplaza: Pastor morado, Karceron naranja, Letea turquesa, Yarlak azul-blanco, Melaria ambar; cada uno se enciende en `p = i/5`, con chispa = 1 nota; usar 5 hitos de audio en `p` 0, .2, .4, .6, .8) | `ruinas` 7000 (Rescoldo en ruinas: Grum, Vesper, Ulalume, Castana, Rufo con sprites reales y luz de brasas; brasero apagado) | `bufanda` 6000 (Marlo en primer plano, la brasa mansa late en la bufanda; Lanudo senala) | `portal` 6000 (arco de piedra; se enciende en p .35-.62, Marlo camina hacia el, al final aparecen las seis llamas: cinco de color + una blanca arriba). Orden de la intro propuesto (6 vinetas, ~25 s): fogata 4 s, hogar+brasa (solo `brasa` ~4 s), rescoldos 6 s, ruinas 4 s, bufanda 4 s, portal 4 s, y `title`.
- **Titulo**: `title(ctx,w,h,t,{calm,text,sub,prompt,logoP,fadeIn,vig})`. `t` desde que aparece la pantalla: fundido desde negro 0-0,9 s, el logo se enciende 0,3-1,9 s, el prompt "TOCA PARA JUGAR" aparece a 1,8 s y parpadea (calm: pulso suave). `text` cambia el prompt (p. ej. "CONTINUAR"), `prompt:false` lo oculta, `sub` cambia el subtitulo ("Apaga las seis llamas."), `fadeIn:false` quita el fundido inicial.
- **Piezas sueltas**: `logo(ctx, cx, cy, w, t, {p, calm, sub})` (SWARM / HAND de brasa, `p` 0..1 aparicion; `sub:false` sin subtitulo; ocupa ~`w` x `0,42w`) | `marlo(ctx, pose, x, y, t, {scale=2.4, flip, calm})` poses `idle|walk|look|scarf` (x,y = pies; `scarf` hace latir la brasa mansa) | `lanudo(ctx, pose, x, y, t, {scale=2, flip})` poses `idle|talk|point` | `silhouette(ctx, bossId, x, y, s, {color, eye, t})` siluetas de `pastor|karceron|letea|yarlak|melaria` (reutilizables para presagios de jefe) | `vignette(ctx,w,h,{strength})` | `letterbox(ctx,w,h,p,{size=0.1,color})` | `fade(ctx,w,h,a,color)`.
- **Espacio**: cada escena se compone en un espacio virtual de 540 px de alto (ancho = `w/h*540`), asi que sirve igual para 960x540 que para 844x390. Los textos/globos los pone el motor de logica ENCIMA (franja inferior, ~y > 70 % de `h`, queda sombra para legibilidad).
- **Memoria y rendimiento**: capas de fondo (cielo, lejano, medio, suelo, primer plano) cacheadas en offscreen, recortadas en vertical y las lejanas a menor resolucion; cache LRU de 2 escenas (+ titulo): ~6-9 MB por escena a 960x540. `preload(id,w,h,opts)` construye las capas con antelacion (llamar durante la vineta anterior; construir tarda 5-25 ms en CPU lenta, ~1 ms en GPU). `free()` vacia todas las caches (llamar al terminar la intro). Cada fotograma: unas pocas docenas de drawImage + glows cacheados (sin `shadowBlur`, sin `filter`); medido en Chromium sin GPU (software) 6-10 ms por fotograma con lectura forzada, 0 errores en 148 llamadas (calm/lite/bars).
- Notas: Marlo se dibuja con el sprite real `player` (mapache); el primer plano de la vineta `bufanda` es un busto vectorial propio. Los personajes se oscurecen por codigo (cache por fotograma) con luz de fogata para encajar con el tono. Capturas: `studio/docs/capturas-herrero/cine-1.jpg`, `cine-2.jpg`, `cine-3.jpg`.

---

# Audio de entradas de jefe v9 - FASE 2 (src/sfx_cine2.js; cargar DESPUES de sfx_cine.js)
Solo audio procedural (WebAudio), contexto propio que sigue desbloqueo, mute, volumen y suspend de Assets. No usa `G.rng` ni toca la simulacion. Seguro (try/catch; sin audio devuelve `false`). Tono oscuro. Sin pistas: son SFX.

## `G.Snd.cine2(tipo, bossId, opts, pitch)` (tambien `Assets.cine2`) -> true si sono
`bossId` = `pastor | karceron | letea | yarlak | melaria | cenizar` (desconocido = pastor). `pitch` (defecto 1) multiplica las frecuencias.
| tipo | opts | Uso | Contenido |
|---|---|---|---|
| `'appear'` | `{short:true}` = ~1,6 s (resto de veces); sin opts = ~4,5 s (1.a vez) | Lanzar UNA vez en **t = 0** de la intro del jefe (a la vez que `S.spawn` pone `mode='intro'`) | Presagio + aparicion con firma propia: Pastor (silbido de caida, zampona disonante, cencerros torcidos), Karceron (rumor de lava, cadenas, yunque), Letea (goteo, 3 cabezas con 3 notas disminuidas, siseo), Yarlak (ventisca, 3 pasos con crujido, vaho, campana de hielo), Melaria (enjambre estereo, cera, descenso), Cenizar (5 chispas = 5 notas, rugido) |
| `'plate'` | - | Golpe de cartel con el nombre (~1,4-2,8 s con cola); un tono por jefe | Impacto grave + tono/campana del jefe. Larga: lanzarlo a ~1,0 s; corta: a ~0,2 s |
| `'preroll'` | `bossId` ignorado | Prerrollo de Cenizar (6 s, solo 1.a vez, antes de `S.spawn`) | 0-2 s aire y latido lejano; 2-4 s cinco grietas con el timbre de Pastor, Karceron, Letea, Yarlak y Melaria (cada 0,38 s) + latido acelerado y crescendo; 3,5-4,0 succion y corte a negro; 4,1 golpe de cartel "CENIZAR"; cola que muere hacia 6 s |
| `'stop'` | - | Al saltar la cinematica: fundido de 150 ms de todo lo de cine2 | Luego el motor ejecuta los efectos de estado como siempre |

## Encaje con `boss.js` (para no pisar la pista de combate)
- La energia de `appear` se concentra antes de `0,69 x len` (la pista `S.track` y `stg_<jefe>_intro` entran ahi): impacto/rugido en `0,51 x len` (2,3 s larga / 0,8 s corta, igual que el hito `roar`), y despues solo cola baja (RMS < 5 % del cuerpo en la larga). El stinger `stg_<jefe>_intro` y el `sfx('boss_roar')` existentes se pueden mantener; `appear` no los sustituye ni los duplica en frecuencias graves: si se quiere limpiar, quitar `boss_roar` en la entrada larga.
- Aterrizaje del Pastor ~1,0 s (larga) / 0,36 s (corta).
- Re-disparo del mismo sonido < 300 ms se ignora. Maximo 6 reproducciones vivas (para `stop`).
- Nombres internos (para `renderSfx`/visor): `cine2_appear_<id>_long|short`, `cine2_plate_<id>`, `cine2_preroll_cenizar`; metadatos en `Assets.sfxCine2` (`len`, `dur`).
- Pruebas: Playwright+Chromium, 0 errores; las 19 definiciones se renderizan offline (sin NaN, pico <= 0,93).

# Cinematicas v9 - entradas de jefe y prerrollo de Cenizar (src/assets_cine2.js, FASE 2 de arte)
Archivo nuevo, solo arte, procedural (canvas 2D, sin librerias, sin offscreen grandes: ~0 MB; solo un brillo 64x64 por color y geometria de grietas en arrays). Cargar DESPUES de `assets_boss5.js` (usa `Assets.drawBoss` y `Assets.BOSS[id].gy`; sin ellos pinta solo el presagio). El programador anade `<script src="src/assets_cine2.js">` (y `sw.js`). Tono cuento oscuro. Nunca lanza (devuelve `false` si falla o el id no existe). Ids: `pastor, karceron, letea, yarlak, melaria, cenizar`.
```
Assets.cine2.entry(id, ctx, w, h, p, opts)  -> bool  // TOMA: presagio + aparicion del sprite real + zoom/sacudida/destello
Assets.cine2.card(id, ctx, w, h, p, opts)   -> bool  // CARTEL: nombre + epiteto (+ lore), entra/sale con p
Assets.cine2.prelude(ctx, w, h, p, opts)    -> bool  // Cenizar, prerrollo 'full' de 6 s (incluye su cartel al final)
Assets.cine2.omen(id, ctx, w, h, p, opts)   -> bool  // solo el presagio, para pintar SOBRE el mundo real (sin fondo ni sprite)
Assets.cine2.dur(id|'prelude', short) -> ms   // 4500 larga, 1600 corta, 6000 prelude
Assets.cine2.list [{id,name,epi,lore,color,dur,durShort}] ; .ids ; .info(id) ; .free()
```
- `p` 0..1 = `elapsed/dur`; todo lo temporal se deriva de `p` (sin estado interno, se puede saltar/rebobinar). `opts`: `calm` (Reducir destellos: sin sacudida, sin flash de color a pantalla completa -> brillo suave, particulas mas lentas, sin titilar), `short` (version de 1,6 s: presagio comprimido, cartel sin lore), `lite` (menos particulas), `bg:false` (no pinta fondo; oscurece el mundo en vez de taparlo; para superponer sobre la arena real), `boss:false` (no dibuja el sprite: dibuja tu `drawBoss` real y deja solo el presagio), `gy` (linea de pies, fraccion de h; por defecto 0,72), `facing` (por defecto -1), y en `card`: `y` (centro vertical, fraccion de h; por defecto 0,8; en prelude 0,5), `name`/`epi`/`lore` (sustituir texto; `lore:false` lo oculta), `color`.
- **Linea de tiempo de `entry`** (fracciones de p). Larga: presagio 0-0,28 (1,26 s), aparicion 0,24-0,52, rugido en 0,54 (pulso de zoom + sacudida acotada a 6 px escalados + destello del color del jefe, decae ~0,3 s), reposo. Corta: presagio 0-0,22, aparicion 0,1-0,38, rugido en 0,4. Entra desde negro en los primeros 4 % (si hay fondo). El zoom es un push-in de 12 % y el pulso +5 % (+1,5 % con calm).
- **Presagios** (uno por jefe): Pastor = cono de luz cenital, sombra que crece, rebano (siluetas) que se aparta y 1.ª brasa del cayado; Karceron = grietas de magma que se abren, cadenas que caen y brasas; Letea = niebla verdosa, ondas del estanque con el color de cada cabeza (acido, hielo, rayo) y sombra bajo el agua; Yarlak = escarcha desde los bordes, grietas de hielo, ventisca, vaho y huellas; Melaria = cera/miel que gotea del techo, charco, avispas que orbitan; Cenizar = ceniza que cae, grietas y brasas, y cinco chispas de la corona con los colores de los jefes. Aparicion: Pastor y Melaria caen del techo, Karceron/Letea/Cenizar surgen del suelo (recortados en la linea de pies), Yarlak asoma de la ventisca.
- **Cartel** `card(id,ctx,w,h,p,{short,calm,y})`: placa casi negra con filete de luz que crece, esquinas de hierro y color del jefe; fundido de entrada 0-18 % (corta 0-30 %) y de salida en el ultimo 14 %. Textos (ES): EL PASTOR CORRUPTO / Bestia del Rebano / "El Pastor era el mejor de nosotros." | KARCERON / Coloso de Huesos y Magma / "Desperto entre sus propios grilletes." | LETEA / la Hidra del Asfodelo / "El rio del olvido tiene tres voces." | YARLAK / El invierno que camina / "Guardaba la ultima hoguera del norte." | MELARIA / la Reina Abeja / "Devoro la jalea de sus hermanas." | CENIZAR / El Incendio Primero / "Nacio de la primera brasa que nadie apago." (con tildes en el codigo; `short` omite el lore). Colores: `#c090ff, #ff9a3c, #5fd6c8, #bfeaff, #f3a31f, #fff2b0`.
- **Prerrollo de Cenizar** `prelude(ctx,w,h,p,{calm,lite,y})` p sobre 6 s: 0-2 s el Hogar Quemado desde arriba (losas, vigas caidas, escombros, haz de luz por el techo roto con polvo; camara que entra con zoom); 2-4 s el brasero y las grietas que se encienden una a una hacia los cinco sellos del pentagono (usa `Assets.CRATER.seals`) en `#c090ff #ff9a3c #5fd6c8 #bfeaff #f3a31f`; 3,7-4,2 s corte a negro; 4,2-6 s cartel CENIZAR / El Incendio Primero (+ lore). Tras 6 s, la logica arranca la intro estandar. Pinta fondo opaco propio (pantalla completa).
- Uso tipico (sobre el mundo real, el programador): `Assets.cine2.omen(id,ctx,w,h,p,{short,calm})` durante el presagio, tu propio sprite, y `Assets.cine2.card(...)` encima; o toma completa autonoma con `entry` (para galeria/pruebas). Rendimiento (Chromium sin GPU, 844x390, con lectura forzada): ~6-7 ms por llamada `entry`+`card` (domina el sprite del jefe), 0 errores. Capturas: `studio/docs/capturas-herrero/cine2-entradas.jpg` (6 jefes x p 0,12/0,4/0,6/1) y `cine2-prelude-cenizar.jpg`.

---

# Audio del cierre v9 - FASE 3 (src/sfx_cine3.js; cargar DESPUES de `sfx_cine2.js`; el programador anade el `<script>` en index.html y sw.js)
Solo audio procedural (WebAudio), contexto propio que sigue desbloqueo, mute, volumen y suspend de Assets. No usa `G.rng` ni toca la simulacion. Seguro (try/catch; sin audio devuelve `false`). Tono oscuro con esperanza al final; sin voz, solo bips. Encadena `Assets.music` igual que `sfx_cine.js` (las pistas anteriores siguen funcionando).

## Pistas (`Assets.music.setTrack(nombre); Assets.music.start()`; `Assets.music.stop()` al salir, fundido de 0,4 s)
| Pista | Duracion | Contenido |
|---|---|---|
| `cine_epilogo` | 35 s exactos desde `start()` (60 BPM, 140 pasos de 0,25 s); entra con fundido de 1,5 s | 0-16 s ceniza: viento, crepitar escasisimo, bordon casi inaudible, caja de musica que duda (Mi frigio). **16,0 s = el fuego prende** (rugido corto + latido; tema del fuego Mi-Sol#-La-Do# en mayor, acordes Mi-La-Do#m-Si-Mi, crepitar creciente). 24-35 s crescendo suave (cuerda, octava grave de la caja) y acorde de Mi mayor a 32 s. Despues de 35 s queda un lecho de bordon y brasas (parar con `music.stop()`) |
| `cine_creditos` | 25,6 s (75 BPM, 8 compases) con cierre; entra con fundido de 0,8 s | Calido y esperanzado: bordon, latido, escobillas, arpegio de marimba/campana (Mi-La-Si-Do#m-Mi-La-Si-Mi) y acorde final de Mi mayor en el compas 8 (~22,4 s). Despues queda un lecho suave de brasas (no se repite el tema) |

- `Assets.cineMusicTime3()` -> segundos sonados de la pista cine3 actual (0 si no suena); util para disparar el reencendido a 16 s.
- `renderMusic({track:'cine_epilogo'|'cine_creditos', steps?})` y `renderSfx('cine3_*')` (OfflineAudioContext) para el visor.

## SFX: `G.Snd.cine3(tipo, arg, pitch)` -> true si sono
(`Assets.cine3` es solo el arte, de `assets_cine3.js`; el audio no cuelga de `Assets.cine3`.)
| tipo | arg | Duracion | Uso |
|---|---|---|---|
| `'victory'` | - | 6,0 s (audible hasta ~5,5 s) | Stinger de victoria sobre Cenizar: latido, vacio, notas de caja de musica Mi-Si-Sol (menor, la herida) y Sol# (llega la esperanza), acorde de Mi mayor suave; cola que muere a 6 s. Sin eco largo |
| `'fire'` | - | 4,2 s | Reencendido del fuego (Marlo suelta la brasa mansa): chispa, brasa que respira, rugido que sube, el fuego prende a 1,6 s, crepitar creciente, 3 campanas mansas. Sin destello: pensado para halo calido |
| `'village'` | nivel 1..6 (se acota) | ~1,5 s (cuerpo <= 1,2 s) | Jingle "la aldea mejora" al vencer cada jefe: cada nivel anade una nota/capa (2 notas menores al 1, 7 notas con latido y chispas al 6) |
| `'blip'` | `'carapa'` (defecto: yunque metalico claro) o `'rufo'` (cuadrada corta, rapida) | 0,05-0,1 s | Bip de texto, uno por palabra. Separacion minima 28 / 20 ms; +-8 % aleatorio x `pitch` |
| `'stop'` | - | fundido 150 ms | Corta victory/fire/village vivos (al saltar) |

- Nombres internos: `cine3_victory`, `cine3_fire`, `cine3_village_1..6`, `cine3_blip_carapa|rufo`; metadatos (`len`, `dur`, `min`) en `Assets.sfxCine3`. Re-disparo del mismo SFX bajo su `min` (victory 1,5 s, fire 1 s, village 0,4 s) se ignora.

## Orden recomendado del cierre (arregla el pisado de jingles; hoy `stg_cenizar_win` y `stg_cenizar_ending` suenan a la vez)
1. Muerte de Cenizar: `stg_cenizar_death` (~6 s) como hoy. **No** llamar a `stg_cenizar_win` ni a `stg_cenizar_ending` en la ruta con cinematica (ni `G.Snd.play('stg_cenizar_win')` en `main.js`).
2. `music.stop()`; silencio de 1,5 s; `cine3('victory')` (6 s). El epilogo empieza **despues** de 6,2 s (o antes solo si se salta: `cine3('stop')`).
3. Epilogo: `setTrack('cine_epilogo'); start()`. A los **16,0 s** de pista (`cineMusicTime3() >= 16`, o `t` de la escena) lanzar `cine3('fire')` (y `ending_hearth` ya no hace falta). Bips: `cine('blip', ...)` para el resto y `cine3('blip','carapa'|'rufo')`.
4. A ~35 s: `setTrack('cine_creditos'); start()` (cambio con fundido de 0,45 s); al terminar `music.stop()` y de vuelta a la pista del contexto con `setTrack('normal')`.
5. Al saltar la cinematica: `cine3('stop'); music.stop()`.
6. Aldea: al volver tras vencer a un jefe, `cine3('village', nivel)` con nivel = jefes vencidos (1..6).
- Pruebas: Playwright+Chromium, 0 errores; todas las definiciones (10 SFX + 2 pistas) renderizan offline sin NaN, pico <= 0,56 (SFX) / 0,84 (creditos, con compresor); epilogo RMS 0,002 -> 0,18 (ceniza a calidez).

---

# Cinematicas v9 - epilogo, creditos y aldea reconstruida (src/assets_cine3.js, FASE 3 de arte)
Archivo nuevo, solo arte, procedural (canvas 2D, sin librerias). Cargar DESPUES de `assets.js`, `assets_village.js` y `assets_armor.js` (Carapa); `assets_cine.js` es opcional (aporta el logo SWARM HAND de los creditos; sin el, texto). El programador anade `<script src="src/assets_cine3.js">` (y `sw.js`). Tono: cuento junto al fuego oscuro con esperanza al final. Nunca lanza (devuelve `false` si falla o el id no existe). Todo lo temporal sale de `t`/`p` (sin estado interno: se puede saltar o rebobinar).
```
Assets.cine3.epilogue(id, ctx, w, h, t, opts) -> bool   // vineta del epilogo a pantalla completa (0,0,w,h)
Assets.cine3.credits(ctx, w, h, t, opts)      -> bool   // pantalla de creditos con scroll (25 s por defecto)
Assets.cine3.villageRebuild(ctx, level, t, opts) -> bool // overlay "aldea reconstruida", level 0..6, coords de aldea 960x540
Assets.cine3.villageNpcs(level, t)            -> {npc:{anim}}  // animaciones de aldeanos por nivel (para opts.npcs de drawVillage)
Assets.cine3.list  // [{id,name,dur}]  ;  .ids ; .dur(id|'credits') ; .total (36000) ; .creditsDur (25000) ; .maxLevel (6)
Assets.cine3.logo(ctx, cx, cy, w, t, {calm, p}) ; .preload(id,w,h,opts) ; .free()
Assets.cine3.dawnIso(ctx, t, opts) -> bool     // amanecer final sobre la aldea NUEVA (vista inclinada); ver "Amanecer en la aldea nueva"
Assets.cine3.dawnPreload(ctx, opts) -> bool    // hornea antes lo que pinta dawnIso ; .dawnDur (6000)
```
## Epilogo (6 vinetas, 36 s; el orden de `ids` es el de reproduccion)
| id | dur ms | Contenido |
|---|---|---|
| `victoria` | 6000 | Crater de Cenizar: la corona se deshace y las seis llamas desfallecen una a una (purpura, naranja, turquesa, hielo, ambar y al final la blanca grande); queda una unica brasa que sube. Hito: la brasa aparece en `p` ~ 0,72 |
| `apagado` | 5000 | El Hogar apagado: sala en ruinas, techo roto con haz de luna y polvo, chimenea fria. Marlo entra caminando desde la izquierda en `p` > 0,5 |
| `brasa` | 7000 | Marlo y la brasa mansa: se acerca (hasta p 0,3), la brasa late fuerte en la bufanda (0,25-0,38), sale en arco hasta los troncos (0,38-0,83) y queda latiendo en la chimenea. Sin destello blanco: solo halo calido. Hito de audio sugerido: `cine_give_ember` en `p` ~ 0,80 |
| `renace` | 6000 | El fuego renace: la ascua prende y la llama crece (0-0,62); la sala se recompone por fundido ruina -> reconstruida (0,3-0,88), ventanas y estandartes se encienden, motas doradas suben |
| `reunidos` | 7000 | Reunidos junto al fuego: Grum, Carapa, Castana, Ulalume, Vesper y Rufo en fila, Lanudo sentado (habla) y Marlo delante. Cada ~1,1 s habla uno distinto (`anim` talk); Grum y Rufo celebran (`happy`) a partir de p 0,45 |
| `amanecer` | 5000 | La aldea real (`drawVillage`) al amanecer con la reconstruccion completa (nivel 6), sol y rayos, travelling lento y Marlo junto al brasero. Es la vineta mas cara (~8-17 ms, domina `drawVillage`) |
- `opts`: `p` (0..1; manda; por defecto `t/dur`), `calm` (Reducir destellos: llama/luces casi estables, polvo y brasas mas lentas y escasas, sin titilar de brillos), `lite` (capas al 60 %), `vignette` (false), `vig` (0..1), `bars` (0..1 letterbox), `fade:false` (quita el fundido desde negro del primer 7 % de `p` y el de salida; por defecto cada vineta entra desde negro).
- Espacio virtual de 540 px de alto (ancho = `w/h*540`): igual de valido en 960x540, 844x390 y 4:3. Los textos/dialogos los pone el motor ENCIMA (franja inferior, y > 70 % de `h`; queda suelo oscuro). Dialogo sugerido por vineta: `reunidos` (Lanudo, Vesper, Castana, Grum, Carapa, Rufo, Ulalume); `amanecer` el cartel "Amanece en Rescoldo.".
- Memoria: capas de fondo en offscreen (cielo/lejano/suelo/primer plano, recortadas en vertical, lejanas a menor resolucion), cache LRU de 2 vinetas: ~5-8 MB por vineta a 960x540. `preload(id,w,h,opts)` construye las capas con antelacion (llamar durante la vineta anterior; 10-25 ms en CPU lenta); `free()` la vacia (llamar al terminar el epilogo). Sprites reales (`player`, `npc_*` incl. `npc_carapa`) con grado oscuro cacheado por fotograma.
## Creditos
`credits(ctx,w,h,t,{p, dur=25000, calm, lite, bg:false, fadeOut})`: fondo de amanecer con la aldea en silueta (cacheado a media resolucion), placa oscura suave tras la columna, texto con borde oscuro y tamano que se ajusta al ancho. Orden: logo **Xitakha Studio** (X de brasa con llama, vectorial; tambien suelto con `cine3.logo`), "presenta", logo SWARM HAND (`Assets.cine.logo`), equipo con nombres comicos (cabecera ambar / nombre / chiste: Don Cetro Mandon = CEO, Dulcinea Reglasdetres = diseno, Bugo Parches = programador, Tuerca Martillazo = herramientas, Pixela Pincelloco = arte, Sonia Pitidos = audio, Pepe Rompetodo = QA, Marta Encuestas y Rastro Buscatesoros = mercado y assets, "Nuestro jefe supremo" = el dueno), gracias especiales (Lanudo y el resto del pueblo) y cierre "Y a ti, Marlo, que apagaste las seis llamas. / GRACIAS POR JUGAR". Los bloques se colocan en secuencia con alturas fijas, asi que **no se superponen**; scroll lineal hasta centrar el cierre al 88 % de `dur`, que se queda quieto el resto. Fundido desde negro (0-5 %) y a negro (96-100 %; `fadeOut:0` lo quita). Para editar nombres/orden: array `CRED` del archivo. Texto minimo 17 unidades virtuales (~12 px en 844x390).
## Aldea reconstruida
`villageRebuild(ctx, level, t, {calm, fresh=1, time})` dibuja ENCIMA de `drawVillage` (mismas coords 960x540; `level` = numero de jefes vencidos 0..6, se redondea y acota; 0 no dibuja nada). Mejoras acumulativas y sutiles:
| nivel | Se anade |
|---|---|
| 1 Pastor | tejados nuevos (herreria rojiza, tablon turquesa con veleta) + primeras 8 flores |
| 2 Karceron | brasero de la plaza con aro de piedras y llama que crece (mas luz y chispas) + mas humo en la forja |
| 3 Letea | guirnaldas de farolillos (forja-tablon-carpa-torre), maceta con flores en el tablon + 12 flores mas |
| 4 Yarlak | estandartes rojo-ambar (torre y plaza), chimenea nueva con humo en el tablon, brasero con segunda llama |
| 5 Melaria | aldeanos animados (corazones/notas sobre Castana, Vesper, Grum, Rufo, Ulalume), mariposas (no en calm) + 10 flores |
| 6 Cenizar | remates dorados en la torre, halo calido sobre la plaza, petalos al viento, chispas doradas en el brasero y el resto de flores |
- `fresh` (0..1) anima la mejora del nivel recien alcanzado (aparece escalada/transparente); usar p. ej. `fresh = min(1, ms desde subir de nivel / 2500)`. `time` = el mismo valor que pasas a `drawVillage` (0 dia, 0,5 ocaso, 1 noche; ajusta el brillo de los farolillos). `calm`: banderas y petalos sin ondear, sin parpadeo, sin mariposas.
- Uso: `Assets.drawVillage(ctx, t, {time, npcs: Object.assign({}, Assets.cine3.villageNpcs(level, t), tusNpcs), ...}); Assets.cine3.villageRebuild(ctx, level, t, {time, calm});` Si usas luz (`light` por defecto), el overlay queda bajo la oscuridad solo si pasas `light:false` a `drawVillage` y llamas despues a `Assets.drawVillageLight(ctx,t,{time})`; si no, se dibuja sobre ella (valido de dia). `villageNpcs(level,t)` devuelve `{grum:{anim:'work'},...}` (Grum trabaja desde el nivel 2, Castana cocina/descansa nivel 2, Vesper nivel 3, Rufo nivel 4, Ulalume y Lanudo nivel 5; con nivel 6 tambien `happy`); los aldeanos que no aparecen quedan por defecto. Rinde ~1-2 ms por llamada.
- `opts.cache` (PLAN-ALDEA A0, lo usa la aldea): las piezas fijas (tejados y mastil de la veleta, piedras del brasero, macetas, chimenea, mastil del estandarte, remate dorado) se copian ya dibujadas desde lienzos del tamano de su caja en pixeles de dispositivo; se rehacen solas si cambia la transformacion del contexto. Solo con `fresh` = 1, `globalAlpha` 1 y `source-over`; sin la opcion (cinematica `amanecer`) todo va en vector como antes. Diferencia maxima 2-3/255 por canal en bordes. `free()` la vacia.
## Amanecer en la aldea nueva (PLAN-ALDEA decisión 6, 2026-12-09)
`dawnIso(ctx, t, opts)` sustituye a la viñeta `amanecer` cuando la aldea nueva es la elegida (`G.AldeaIso.wanted()`: por defecto; la postal clásica de Ajustes, `village.opt.classic = 1`, sigue viendo la viñeta `amanecer` de siempre). La llama `ending.js` en el mismo tramo del epílogo (6 s, con el cartel "Amanece en Rescoldo.", los diálogos, la música y las barras de siempre).
- `opts = { iv: G.AldeaIso, map: G.AldeaMap, p (0..1, manda), calm, low (calidad BAJA), ox: G.colOX, vw: G.colW (ancho del lienzo lógico), h: G.H }`. `ctx` dentro de `G.column` (como el resto del epílogo): pinta TODO el ancho del lienzo. Devuelve `false` sin pintar nada si falta el núcleo, `Assets.villageIso` o la proyección no es la inclinada (entonces `ending.js` usa la viñeta `amanecer`).
- Arte: no dibuja edificios propios. Llama a `Assets.villageIso.drawWorld` de día con `o.st = { level: 6, statue: true, plots }` (cada parcela de jefe vencido, terminada; solo lectura, no toca el guardado) y la estatua del Hogar como actor. La noche es `Assets.villageIso.nightVeil` (el velo con las luces del horneado de noche), que una línea de luz barre de este a oeste (p 0,2-0,62); detrás, la luz cálida del alba (se queda, más suave, de día) y el sol por la esquina de arriba a la derecha con 5 rayos. Toda esa luz se compone en un lienzo a 1/3 de resolución de dispositivo (1/4 en BAJA) y se copia sin suavizado en una pasada.
- Reparto (el del guion): Marlo (delante, a la izquierda de la estatua), Lanudo, Carapa, Vesper, Castaña, Rufo, Grum y Ulalume en corro en la plaza, pintados encima de la luz (se leen siempre). Al llegarles la luz se vuelven hacia el sol, dan un saltito y sueltan un emote (sprite `emote`); Lanudo pasa a `talk`; a p 0,72 un corazón sobre Marlo. La cámara de la aldea (`G.AldeaIso.cam`) se mueve solo mientras dibuja y se deja como estaba.
- `calm`: sin saltos, sin vaivén de emotes ni de rayos, sin pétalos ni mariposas (los quita `drawWorld`). BAJA: velo a 1/6, sin rayos.
- Memoria: los lienzos de `Assets.villageIso` (ALTA ~7,2 MB con el velo de 0,4 MB; BAJA ~2,6 MB) más el lienzo de luz (ALTA 563x260 = 0,6 MB a 844x390 DPR 2). `ending.js` hornea todo con `dawnPreload` en el negro inicial del epílogo (el tirón no se ve) y lo suelta al terminar (`cine3.free()` + `villageIso.free()`).
- Medida: `node tools/card-swarm-bot/amanecer_perf.js [base]`.
- Pruebas: Playwright+Chromium (sin GPU, lectura forzada): 5-17 ms por fotograma de vineta (960x540, 844x390 y 720x540), creditos 5-7 ms, 0 errores con `calm`, `lite`, ids invalidos y `level` fuera de rango. Capturas: `studio/docs/capturas-herrero/cine3-epilogo.jpg`, `cine3-aldea-niveles.jpg`, `cine3-creditos.jpg`.

# FX 2 - escudo en perspectiva, hielo facetado, impactos con particulas y estados (src/assets_fx2.js; Director de arte)
Cargar DESPUES de `assets_fusion3.js` y antes de `fusion.js` (el `<script>` ya esta en index.html y sw.js). Tecnicas inspiradas en la web de efectos
pixelfx (MIT: facetas con 3 tonos, destello barrido, chispas con gravedad y rebote, fuego que acaba en humo, estelas de N puntos, flare de 8 rayos),
reescritas en canvas 2D suave y procedural. Sin lectura/escritura de pixeles, sin dependencias, sin tocar simulacion ni `G.rng` (azar cosmetico con `G.rndFx`).
`?fx2=0` desactiva todo y devuelve el arte anterior (A/B y rollback). `?fx2prof=1` acumula ms por funcion en `G.Fx2.prof` (lo imprime `tools/fx2-lab/perf_fx2.js`).

## Funciones nuevas en `G.FusionArt2` (todas seguras: save/restore y errores en `lastError`)
- `wardBackAuto(c)` -> mitad LEJANA del escudo del Cristal; la llama `fusion.js drawGround` (detras del personaje). Lee `p.ward` y el poder `cristal` activo.
- `wardFront(c, x, y, r, t, alpha, u)` -> mitad CERCANA (delante del personaje); la llama `fusion.js drawAir` (cae a `ward` si fx2 esta apagado).
- `ward(...)` (existente) ahora pinta las dos mitades seguidas (lo usa la demo del Manual).
- `fx2Draw(c)` -> particulas (chispas, escombros, brasas->humo, flares) y marcas de estado sobre enemigos; la llama `fusion.js drawAir` al final.
- `fx2Clear()` -> vacia el pool (tambien se vacia solo si `G.time` retrocede, p. ej. al reiniciar).
Envueltas con el mismo contrato (misma firma): `lance`, `fan`, `storm`, `nova` (`'ice'`, `'shatter'`, `'pact'`, `'toxic'`), `strike`, `impact`, `axe`, `icon('cristal')`.
Arte de Tundra/Yarlak (`Assets.drawIcePillar`, `drawYarlakSpike/Icicle/Pulse`): se les suma escarcha de suelo debajo; el resto no cambia.

## `G.Fx2` (utilidades reutilizables)
`explode(x, y, pal, nChispas, nEscombros, nBrasas, flare)` con `pal` = fire | plasma | forja | descarga | ice | cristal | gas;
`frost(c, x, y, r, a)`, `crystal(c, x, y, escala, 'ice'|'pink', rot)`, `flare(c, x, y, escala, 'r,g,b')`, `TONE` (paletas luz/medio/sombra), `cap()` (tope vivo).

## Reglas de rendimiento y accesibilidad
- Pool de 72 particulas, tope vivo = `G.Q.partCap x 0,22` (alta 72, media 48, baja 19); como mucho 2 explosiones por 100 ms; solo se generan en combate real (`G.state==='play'` y Manual cerrado: la demo del Manual sigue siendo determinista).
- Sprites cacheados offscreen a x2 (cristal, lanza, escarcha, flares, llamas, caparazon de hielo, placas de oxido); sin gradientes por frame (resplandor = sprite aditivo).
- Marcas de estado (quemado, helado, envenenado, corroido): hasta 22 / 14 / 6 enemigos (alta / media / baja), 2 estados por enemigo; helado >= 55 % de lentitud = caparazon facetado con destello.
- Reducir destellos (`G.Cine.cfg().calm`): sin flares, brillos <= 25 %, la mitad de chispas, humo mas tenue.
- Vista inclinada (iso): todo lo vertical se dibuja en espacio de pantalla (`scale(1, 1/K)`), el suelo (escarcha, anillos) en espacio de suelo.
- Herramienta de comparacion: `tools/fx2-lab/` (`lab.js` hoja ANTES | DESPUES; `perf_fx2.js` A/B de ms por frame con `EXTRA='&fx2=0'`).
