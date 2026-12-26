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

## La idea: una casa con la luz prendida

Todo sale de una sola imagen, una casa de noche con la ventana iluminada. Los colores son los de esa casa: el verde de las persianas para tocar, el ámbar de la lámpara para decir que hay alguien, el azul del cielo atrás del título.

Se eligió así por tres cosas que muestra la evidencia:

- Una pantalla gusta más cuando es **simple y se parece a las que la persona ya conoce**. Por eso el resto es lo más común posible: fondo gris, tarjetas blancas, un botón lleno, barra de cuatro lugares abajo.
- La **cara** de quien ofrece el servicio pesa en la confianza. Por eso cada persona va con su foto. La misma evidencia muestra que una foto también trae prejuicios: va siempre al lado de datos comprobados, y nadie se ordena ni se filtra por cómo se ve.
- Quien hizo la app no es quien la va a usar. El gusto cambia con la edad, así que esto se confirma mostrándoselo a familias, no entre nosotros.

| No | Sí |
| --- | --- |
| Varias imágenes, o una foto comprada de gente sonriendo | Una sola imagen propia, `web/comun/casa.webp`, arriba de todo |
| La casa como adorno | La casa muestra un estado: queda el velador si está sola, y se prende la lámpara cuando alguien llega |
| Una cara inventada en una página pública o en un aviso | La foto real, con permiso por escrito. Hasta tenerla, las iniciales |
| Una tarjeta adentro de otra | Una tarjeta por tema. Adentro, líneas finas |
| Un ícono al lado de cada título | Un ícono solo si ayuda a encontrar algo en una lista |
| Tres columnas iguales con beneficios | Un pedido de ejemplo, con sus horas |

La demo usa caras hechas por computadora, de uso libre, y lo dice arriba en todas las pantallas. Ninguna sale de la demo.

## Presupuesto

| Qué | Tope |
| --- | --- |
| Pedir para hoy, desde que abre la app | 3 toques y ningún campo para escribir |
| Botones llenos por pantalla | 1. La pantalla de la persona mayor puede tener 2: llamar y pedir ayuda |
| Palabras por oración | 20 |
| Largo de una pantalla de uso diario | 2 pantallas de celular |
| Largo de la portada | 4 pantallas, con el botón en la primera |
| Imágenes de una página gratis | 40 KB en total |

## Letra

Una sola familia: **Hanken Grotesk**. Las cifras van alineadas (`tabular-nums`) en horas y precios.

| Uso | Tamaño | Peso |
| --- | --- | --- |
| Título de la portada | 30 px | 700 |
| Título de pantalla | 27 px | 700 |
| Título de una tarjeta | 19 px | 700 |
| Lo que contó la cuidadora | 19 px | 400. Es lo que la hija abre la app para leer |
| Texto | 16 px | 400, o 650 para lo que se busca con la vista |
| Dato secundario | 15 px | 400. Es el mínimo |
| Precio o total | 21 px o más | 700 |
| Pantalla de la persona mayor | 21 px para leer, 34 px el título | 400 y 700 |

- Todo lo que se toca mide 44 px o más de alto. En la pantalla de la persona mayor, 64 px o más.
- Entre dos botones que hacen cosas opuestas, 10 px o más. Entre “Llamar” y “Necesito ayuda”, 18 px.
- Las tarjetas se separan con 12 px. Esquinas: 18 px en la tarjeta, 14 px en el botón, 12 px en un campo o una opción.
- Sobre la imagen, el texto va en blanco y con un degradé oscuro atrás. Se mide el contraste en el peor lugar: 4,5 a 1 o más.
- Se prueba a 360 px de ancho, en claro y en oscuro.

## Cada color tiene un solo trabajo

| Color | Claro | Oscuro | Para qué |
| --- | --- | --- | --- |
| Tinta | `#14181f` | `#eef0f3` | Texto |
| Gris | `#5a626f` | `#a6adb8` | Dato secundario |
| Verde persiana | `#1b5e4b` | `#8fd0b8` | Lo que se toca y lo elegido |
| Ámbar | `#f4a93c` | `#f4a93c` | Hay alguien con ella, o esa persona puede ir. **Nunca decora** |
| Rojo | `#b3261e` | `#b3261e` | Alarma o pedido de ayuda. Un error de formulario no va en rojo lleno |
| Fondo | `#eff1f4` | `#0e1115` | La página |
| Tarjeta | `#ffffff` | `#1a1f26` | Cada tema |
| Gris de apoyo | `#f4f5f7` | `#242a33` | Un dato que acompaña, adentro de una tarjeta |
| Borde de lo que se toca | `#7c8492` | `#76808e` | Campos y botones con borde |

El color siempre va con palabras. Quien no distingue el ámbar lee “Marta está con tu mamá”.

Los valores viven en `web/comun/estilos.css`. La app usa los mismos.

## Movimiento

Se mueve lo que cambió de estado: la lámpara se prende cuando alguien llega. Dura dos segundos o menos y no se repite. Con “reducir movimiento” activado, el cambio aparece de golpe.

## Qué contesta cada paso de un pedido

La hija abre la app con una pregunta distinta en cada momento. La pantalla la contesta arriba de todo.

| Momento | Qué quiere saber | Qué va primero |
| --- | --- | --- |
| Elegir | ¿Quién es? | Cuántas veces fue, cuánto cobra y su ficha. La foto nunca va sola: al lado van los datos comprobados |
| Esperar | ¿Alguien se está ocupando? | Un registro con hora de cada paso: a quién se le preguntó y qué contestó |
| En camino | ¿A qué hora llega? | La hora, y los botones para llamar o escribirle |
| Durante la visita | ¿Está todo bien? | Cuándo entró y, si quien cuida quiere, una línea suya |
| Al terminar | ¿Cómo la encontró? | El informe. Recién después, el pago |

- **La línea durante la visita es voluntaria.** Si no la manda, no se nota, no se reclama y no cambia su lugar en la lista. Está cuidando, no informando.
- **El orden de la lista lo cambia la familia**, desde la ficha de cada persona. La app no lo cambia sola.
- **Un informe es un solo texto.** Lo que quien cuida escribe en su teléfono es lo que lee la hija, sin reescribirlo.
- A la persona mayor se le avisa quién va, con foto y hora, en el mismo momento que a la hija.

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

Si no sabemos si alguien llegó, se dice que no sabemos. No se deja la luz prendida.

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
- Simple y parecido a lo conocido: [Tuch y otros, 2012](https://research.google/pubs/the-role-of-visual-complexity-and-prototypicality-regarding-first-impression-of-websites-working-towards-understanding-aesthetic-judgments/), con 119 capturas de sitios reales.
- La foto y la confianza: [Ert y otros, 2016](https://papers.ssrn.com/abstract=2624181), con avisos de Airbnb. El prejuicio, en la [repetición de Tilburg](https://research.tilburguniversity.edu/en/publications/the-effects-of-facial-attractiveness-and-trustworthiness-in-onlin/).
- Qué quiere saber una familia antes, durante y después de que vaya alguien nuevo: [entrevistas sobre reemplazos en casa](https://pmc.ncbi.nlm.nih.gov/articles/PMC8075491). Fueron 18 personas en Estados Unidos, así que orienta y no prueba.
- Mostrar el trabajo mientras se espera: [Buell y Norton, 2011](https://ideas.repec.org/a/inm/ormnsc/v57y2011i9p1564-1579.html).
- La lista de lo que delata a una plantilla sale de [unslop](https://github.com/heydamir/unslop), y las reglas de celular, de [mobile-app-ui-design](https://github.com/ceorkm/mobile-app-ui-design).

**Falta probarlo con familias y con personas mayores de verdad.** Hasta entonces, los topes de esta hoja son un punto de partida.
