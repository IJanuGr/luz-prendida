# Luz prendida

App argentina para pedir ayuda y cuidado para una persona mayor. Se usa como Uber, pero quien va es alguien que la familia ya conoce.

## Comandos

- `npm run check`: tipos y pruebas. Es la definición de "anda". Correlo antes de cada commit.
- `npx vitest run src/pedido/rondas.test.ts`: una sola prueba.
- `BASE_DE_PRUEBA=postgres://… npm run check`: lo mismo con un Postgres de verdad. Es la única forma de probar dos cosas a la vez, y GitHub lo hace siempre.

## Dónde está cada cosa

- `docs/superpowers/specs/`: qué se construye y por qué. Si el código y el diseño no coinciden, manda el diseño.
- `docs/superpowers/plans/`: en qué orden.
- `docs/diseno-visual.md`: colores, tamaños, los siete estados y la lista para revisar. Leelo antes de tocar una pantalla.
- `src/pedido/`: las reglas del pedido. Funciones puras: reciben datos, devuelven datos y una lista de efectos.
- `src/alarma/`: a quién le suena un aviso de la cámara y cuándo. Mismo estilo que `src/pedido/`.
- `src/servidor/`: guarda la alarma y los mensajes en la misma transacción, los manda y atiende a la cámara y al enlace. `npm run probar-avisos` lo muestra andando.
- `supabase/migrations/`: las tablas. Una migración aceptada no se edita: se agrega otra.
- `web/`: las dos páginas gratis, sin compilar. Las reglas están en `web/comun/reglas.js` y sus pruebas en `src/web/`.
- `privado/`: demo, prompts, precios y análisis legal. Git la ignora. Si no existe en esta máquina, pedíselo a Ian.

## Reglas que no se ven en el código

- Lo que cambia una alarma pasa por `unoPorVez` y guarda el mensaje en la misma transacción. Si no, un aviso se puede perder o salir dos veces.
- La hora entra siempre como parámetro. Una regla que lee el reloj no se puede probar.
- Las fechas de la app son de `America/Argentina/Buenos_Aires`. A las 21 ya es el día siguiente en UTC.
- Los importes, el mínimo legal y los minutos de cada ronda son datos con fecha de vigencia. Cambian varias veces por año.
- Las vacaciones arrancan un lunes. Si es feriado, el día hábil siguiente: los lunes feriados son un dato de `web/comun/reglas.js` y hay que cargarlos cada año.
- Los datos de salud quedan adentro de la app. Un mensaje de WhatsApp lleva a lo sumo un nombre de pila, una hora y un enlace.
- Rechazar un pedido no tiene consecuencias para quien trabaja: no se guarda como nota ni cambia el orden. El orden del círculo lo pone la familia.
- No guardamos claves fiscales, contraseñas ni llaves, y no movemos el sueldo de la cuidadora.

## Cómo se escribe

- Castellano rioplatense en pantallas, nombres de dominio y commits. Frases cortas, sin jerga.
- Se prueba primero (superpowers:test-driven-development).
- Lo mínimo que anda completo (ponytail): nada de opciones, capas ni dependencias que nadie pidió. No se recorta lo que evita perder un aviso, lo que protege los datos ni la accesibilidad.
- La persona que mantiene esto es dev junior: preferí código directo y explicá en el pull request qué cambió y cómo probarlo.

## Git

- Se trabaja en una rama y se abre un pull request. Ian acepta.
- El repositorio es público: ni nombres reales, ni teléfonos, ni precios propios, ni opiniones legales. El WhatsApp del negocio va en una variable del repositorio, y lo pone la acción “publicar web”.
