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

## Que parezca un producto, no una plantilla

Lo que delata a una interfaz hecha en serie es el adorno repetido. Estas son las reglas para que no pase:

| No | Sí |
| --- | --- |
| Un dibujo o una foto genérica arriba | El formulario que resuelve el problema |
| Personas dibujadas | Su foto real, con permiso. Hasta tenerla, las iniciales |
| Cada cosa en su tarjeta | Una lista con líneas finas. La tarjeta queda para un formulario o un pedido |
| Fondos de color | Fondo blanco. El color marca una acción o un estado |
| Un ícono al lado de cada título | Un ícono solo si ayuda a encontrar algo en una lista |
| Tres columnas iguales con beneficios | Un pedido de ejemplo, con sus horas |
| Todo redondeado | 8 px en botones y campos, 12 px en un formulario |

La única marca propia es **la ventana**: contorno si no hay nadie con ella, ámbar si hay alguien. Está en el logo y en el estado, y en ningún otro lado.

## Presupuesto

| Qué | Tope |
| --- | --- |
| Pedir para hoy, desde que abre la app | 3 toques y ningún campo para escribir |
| Botones llenos por pantalla | 1. La pantalla de la persona mayor puede tener 2: llamar y pedir ayuda |
| Palabras por oración | 20 |
| Largo de una pantalla de uso diario | 2 pantallas de celular |
| Largo de la portada | 4 pantallas, con la acción en la primera |

## Letra

Una sola familia: **Hanken Grotesk**. Las cifras van alineadas (`tabular-nums`) en horas y precios.

| Uso | Tamaño | Peso |
| --- | --- | --- |
| Título de la portada | 29 px | 700 |
| Título de pantalla | 26 px | 700 |
| Título de un tramo | 18 px | 600 |
| Texto | 16 px | 400, o 600 para lo que se busca con la vista |
| Dato secundario | 15 px | 400. Es el mínimo |
| Pantalla de la persona mayor | 21 px para leer, 34 px el título | 400 y 700 |

- Todo lo que se toca mide 44 px o más de alto. En la pantalla de la persona mayor, 64 px o más.
- Entre dos botones que hacen cosas opuestas, 10 px o más. Entre “Llamar” y “Necesito ayuda”, 18 px.
- Un tramo se separa del otro con una línea fina y 24 px de aire.
- Se prueba a 360 px de ancho, en claro y en oscuro.

## Cada color tiene un solo trabajo

| Color | Claro | Oscuro | Para qué |
| --- | --- | --- | --- |
| Tinta | `#15181d` | `#eceef1` | Texto |
| Gris | `#59606c` | `#a3a9b4` | Dato secundario |
| Azul | `#1f3f94` | `#a5b9f5` | Lo que se toca y lo elegido. El botón lleno en oscuro es claro: `#e6eaf5` |
| Ámbar | `#f2a51f` | `#f2a51f` | Hay alguien con ella, o esa persona puede ir. **Nunca decora** |
| Rojo | `#b3261e` | `#b3261e` | Alarma o pedido de ayuda. Un error de formulario no va en rojo lleno |
| Fondo | `#ffffff` | `#111419` | La página |
| Gris de apoyo | `#f3f4f6` | `#1b1f26` | Un dato que acompaña |
| Borde de lo que se toca | `#878e9b` | `#717987` | Campos y botones con borde |

El color siempre va con palabras. Quien no distingue el ámbar lee “Marta está con tu mamá”.

Los valores viven en `web/comun/estilos.css`. La app usa los mismos.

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
- La lista de lo que delata a una plantilla sale de [unslop](https://github.com/heydamir/unslop), y las reglas de celular, de [mobile-app-ui-design](https://github.com/ceorkm/mobile-app-ui-design).

**Falta probarlo con personas mayores de verdad.** Hasta entonces, los topes de esta hoja son un punto de partida.
