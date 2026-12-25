# Pedir ayuda como en Uber, con gente que ya conocés

Fecha: 25 de diciembre de 2026. Estado: propuesta. Se aprueba al aceptar el primer pull request.

## Para qué

Una hija tiene a su mamá en casa y hoy la cuidadora no fue. Tiene que poder pedir a alguien en menos de un minuto, ver quién va, cuánto sale y cuándo llega, y pagar sin pelearse con papeles. Se siente como Uber. La diferencia es que quien toca el timbre no es un desconocido.

## Qué se copia y qué no

Se copia: pedir en pocos toques, precio antes de aceptar, estado en vivo, control en la puerta, compartir con los hermanos, calificación de los dos lados, que quien trabaja vea cuánto cobra antes de decir que sí.

No se copia: asignar al desconocido más cercano, subir el precio cuando hay apuro, ordenar o castigar a quien rechaza.

La razón es de producto: el cuidado se le confía a alguien conocido, y quien trabaja elige libremente qué toma.

## Objetivos

- Pedido hecho en menos de 60 segundos cuando el círculo ya está armado.
- La promesa es de respuesta, no de llegada: "en 15 minutos te decimos sí o no".
- Nadie entra a hacer cuidado personal si la persona mayor no lo conoció antes.
- Cada peso para ella se ve separado de lo nuestro.

## Lo que no hace esta versión

- Mapa en vivo. Una web no puede leer la ubicación con la pantalla bloqueada. Ella toca "Salgo" y dice cuántos minutos tarda.
- Cobrar el sueldo de la cuidadora. La familia le paga a ella directo.
- Elegir por la familia. El orden del círculo lo pone la familia.
- Contraofertas de horario ("puedo, pero a las 18"). Queda para la versión siguiente.

## Lo que sería un fracaso aunque ande

- Que una persona mayor le abra a alguien que no es.
- Que una familia crea que va alguien y no vaya nadie.
- Que un dato de salud viaje por WhatsApp o lo lea otra familia.
- Que a una cuidadora le aparezcan menos pedidos por haber dicho que no.

## Palabras

- **Círculo**: hasta 5 personas en el orden que puso la familia. Con 3 ya se puede pedir.
- **Pedido**: una necesidad con fecha, horas y tarea.
- **Tarea**: `ayuda` (mandados, trámites, compañía), `cuidado` (baño, comida, traslados, noche) o `enfermeria` (inyecciones, curaciones, medicación).
- **Coordinación**: la persona nuestra que llama cuando el sistema no alcanza.

## Quién puede ir

| Tarea | Quién | Condiciones |
| --- | --- | --- |
| ayuda | ayudante, cuidadora o enfermera | identidad y antecedentes revisados. Si no la conocen, la familia lo tiene que aceptar en ese pedido |
| cuidado | cuidadora o enfermera | lo anterior, más primer encuentro hecho con la persona mayor |
| enfermeria | enfermera | lo anterior, más matrícula vigente el día de la visita y orden médica cargada |

Si la familia o ella pidieron no volver a cruzarse, no aparece, sin explicar por qué.

## A quién se le avisa y cuándo

Pedido para ahora (empieza dentro de las 6 horas):

1. Minuto 0: se le avisa a la primera del orden.
2. Minuto 3: se les avisa a todas las demás que pueden ir.
3. Minuto 15: si nadie aceptó, coordinación llama por teléfono y la familia lo sabe.
4. Minuto 30: la familia recibe la verdad y opciones. El pedido sigue abierto.

Pedido programado: la primera tiene 120 minutos sola, a las 8 horas entra coordinación, a las 24 horas se avisa a la familia. Si falta menos de dos días para la visita, esos tiempos se achican en proporción: la familia se entera, como muy tarde, a mitad de camino.

Si nadie del círculo puede ir (falta papel, matrícula o encuentro), coordinación y la familia se enteran en el minuto 0.

La primera que acepta va. A las demás se les avisa que ya está cubierto y se les agradece. Si la primera dice que no antes de tiempo, se pasa a todas en ese momento.

Por qué no de a una: en una simulación con 3 personas que aceptan la mitad de las veces, avisar de a una consigue a alguien en 15 minutos el 58% de las veces; a todas después de 3 minutos, el 74%. Con 5 personas sube a 90%. La mitad es un supuesto: se reemplaza por el dato real.

## Estados

`buscando` → `aceptado` → `en_camino` → `en_casa` → `terminado` → `cerrado`

Salidas: `cancelado` desde cualquier estado anterior a `en_casa`. Si cancela ella, el pedido vuelve a `buscando`, ella queda afuera de ese pedido, se avisa a todas las demás a la vez y coordinación se entera en el acto.

Reglas:

- Solo puede aceptar alguien a quien se le avisó en ese pedido.
- Solo quien aceptó puede marcar salida, llegada y fin.
- Para marcar la llegada hay que haber marcado la salida.
- Se cierra cuando la familia marca que le pagó a ella. La calificación es opcional y de los dos lados.
- Si pasaron 15 minutos de la hora pactada y no llegó, coordinación llama.

## La puerta

La persona mayor pregunta la palabra del día. Quien va la ve en su teléfono recién cuando marca que salió. Cambia todos los días y por persona, según la fecha argentina en que empieza la visita. Si no la sabe, no se abre: con un toque se avisa, coordinación llama a la casa en el momento y la familia se entera.

La palabra dice que quien está en la puerta es quien tiene que ser. No prueba la hora de llegada, porque ella ya la tenía. Para eso, al tocar "Llegué" se lee la ubicación una sola vez. A 200 metros o menos, vale. Si está más lejos o no dio permiso, coordinación llama a la casa para confirmar. No se la sigue en el camino.

## La plata

- Ella: horas por valor hora, más traslado. Se lo paga la familia directo, todo para ella.
- Valor hora: nunca por debajo del mínimo legal vigente de la categoría (diciembre de 2026, con retiro: $4.522,71). Se guarda con fecha, no en el código.
- Nosotros: con abono, el pedido no suma nada. Sin abono, un cargo fijo por pedido. Los importes son datos y no están en este repositorio.
- El precio no sube por apuro, lluvia ni feriado. Si ella quiere cobrar más un feriado, lo pone en su valor hora y se ve antes.

## Caminos que se miraron

1. **Asignación automática por cercanía.** Se descarta: necesita mucha gente por barrio y manda a un desconocido.
2. **Coordinación a mano por mensajes.** Sirve para empezar. No escala y no deja registro.
3. **Círculo propio con pedido automático y coordinación de respaldo.** Elegido.

## Queda en manos de quien construye

Nombres internos, forma de las pantallas y librerías chicas. Lo demás de este documento se cambia hablándolo primero.
