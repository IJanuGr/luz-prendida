# Cómo se ve y cómo se usa

Reglas para cada pantalla nueva, de la app y de las páginas gratis. Si una pantalla necesita romper una, se escribe por qué en el pull request.

## Para quién

| Quién | Cómo llega | Qué necesita de la pantalla |
| --- | --- | --- |
| La hija o el hijo | Apurado, con el celular en una mano | Saber quién va y a qué hora, sin buscar |
| La persona mayor | Con letra grande, a veces sin usar el celular | Quién viene hoy y cómo pedir ayuda. Nada más |
| Quien cuida | Desde WhatsApp, con poca señal | Hora, dirección y cuánto cobra, en ese orden |

## Una idea por pantalla

1. **Una acción principal.** Un solo botón lleno por pantalla. Lo demás va con borde o en una lista.
2. **Lo que cambió va primero.** Si hoy va otra persona, eso ocupa la parte de arriba y la visita anterior deja de mostrarse. Dos partes de la misma pantalla nunca dicen cosas distintas.
3. **Lo que casi nadie necesita va cerrado**, con un título que dice qué hay adentro.
4. **Preguntar lo mínimo.** Una opción aparece cuando ya tiene sentido contestarla.

## Presupuesto

| Qué | Tope |
| --- | --- |
| Pedir para hoy, desde que abre la app | 3 toques y ningún campo para escribir |
| Botones llenos por pantalla | 1. La pantalla de la persona mayor puede tener 2: llamar y pedir ayuda |
| Palabras por oración | 20 |
| Largo de una pantalla de uso diario | 2 pantallas de celular |
| Largo de la portada | 3 pantallas y media |

## Tamaños

- Letra: 17 px para leer, 15 px como mínimo para lo secundario. En la pantalla de la persona mayor, 22 px para leer.
- Todo lo que se toca mide 44 px o más de alto. En la pantalla de la persona mayor, 64 px o más.
- Entre dos botones que hacen cosas opuestas, 10 px o más. Entre “Llamar” y “Necesito ayuda”, 18 px.
- Se prueba a 360 px de ancho, en claro y en oscuro.

## Cada color tiene un solo trabajo

| Color | Claro | Oscuro | Para qué |
| --- | --- | --- | --- |
| Azul noche | `#17203a` | `#090d22` | Fondo de lo más importante |
| Azul de acción | `#22306b` | `#eef1fb` | El botón principal y lo elegido |
| Ámbar | `#ffb340` | `#ffb340` | Hay alguien con ella, o esa persona está lista. **Nunca decora** |
| Rojo | `#c2281d` | `#c2281d` | Alarma o pedido de ayuda. Un error de formulario no va en rojo lleno |
| Fondo | `#f2f4fa` | `#0e1430` | La página |
| Tarjeta | `#ffffff` | `#1a2249` | Lo que agrupa |

El color siempre va con palabras. Quien no distingue el ámbar lee “Marta está con tu mamá”.

Títulos en Rosario, texto en Asap. La ventana de Elsa es el dibujo de la marca: apagada, prendida, y prendida con alguien al lado.

## Movimiento

Se mueve lo que cambió de estado: la ventana se prende cuando alguien llega. Dura un segundo o menos y no se repite. Con “reducir movimiento” activado, el cambio aparece de golpe.

## Los estados que faltan siempre

Cada pantalla que pide o manda algo define estos siete antes de programarse:

| Estado | Qué se ve | Ejemplo |
| --- | --- | --- |
| Vacío | Qué va a haber y cómo empezar | “Escribí un nombre arriba y mirá qué ventana se prende” |
| Cargando | El botón conserva su texto y suma un aviso. Recién a los 300 ms | “Pedir ahora” con “Mandando…” |
| Tarda | Qué está pasando y qué puede hacer mientras | “Le preguntamos a tres personas. Podés cerrar: te avisamos” |
| Nadie puede | La verdad y el paso siguiente | “Hoy no puede nadie de tu círculo” y un botón para que lo llamen |
| Falló | Qué pasó, qué quedó guardado y cómo seguir | “No salió el mensaje. Tu pedido está guardado. Probar de nuevo” |
| Sin señal | Lo último que se supo, con la hora | “Sin conexión. Último dato: 16:58” |
| Doble toque | El segundo no hace nada | Un pedido, no dos |

Si no sabemos si alguien llegó, se dice que no sabemos. No se deja la ventana prendida.

## Cómo se escribe en pantalla

- El botón dice qué pasa al tocarlo: “Que vaya Laura”, no “Aceptar”.
- La hora, el nombre y la plata van primero en la oración.
- Un mensaje de WhatsApp separa en renglones hora, lugar y qué hay que hacer.
- Un error no culpa a quien escribe.

## Vender sin apurar

Quien busca esto desconfía, y con razón. Cuando vender y usar bien se contradicen, manda usar bien.

| Lo que suele recomendarse | Lo que hacemos |
| --- | --- |
| Repetir el botón de compra en cada tramo | Una acción arriba, y el resto de la página contesta dudas |
| Cuenta regresiva o “últimos lugares” | Nada. La única fecha que se nombra es la de la ley |
| Testimonios y sellos | Solo de familias reales y con su permiso. Mientras no haya, se dice que recién empezamos |
| Pedir el teléfono para ver el resultado | El resultado se ve siempre. El contacto se ofrece después |
| Prometer un tiempo de respuesta | Se dice como meta hasta tenerlo medido |
| Esconder la baja | Arrepentimiento y baja a la vista en la portada |

## Antes de pedir revisión

- [ ] Una sola acción principal
- [ ] Título principal (`h1`) que dice qué es la pantalla
- [ ] Los siete estados
- [ ] 360 px sin desborde, claro y oscuro
- [ ] Se usa con teclado y el foco se ve
- [ ] La letra al 200% no tapa ni corta nada
- [ ] La leyó alguien que no la programó

## De dónde sale

- Simplificar, y agrandar y separar lo que se toca, son las dos pautas de más peso en una [revisión de 40 estudios con personas de más de 60 años](https://pmc.ncbi.nlm.nih.gov/articles/PMC10557006/).
- Los nombres de los estados, el foco y los tamaños de toque siguen las [Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines).
- La crítica de la portada usó `ux-heuristics` y `refactoring-ui` de [wondelai/skills](https://github.com/wondelai/skills), e [impeccable](https://github.com/pbakaus/impeccable).

**Falta probarlo con personas mayores de verdad.** Hasta entonces, los topes de esta hoja son un punto de partida.
