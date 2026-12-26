# Luz prendida

Pedir ayuda o cuidado para tu mamá o tu papá en menos de un minuto, con gente que ya conocen.

**Estado:** empezando. Están las reglas del pedido, los avisos de la cámara con su base y su servidor, y dos páginas gratis en `web/`. Todavía no hay app, y los avisos **no llegan a ningún teléfono**: salen en modo de prueba.

## Probarlo

Hace falta Node 22.18 o más nuevo. No hay que instalar una base de datos.

```bash
npm install
npm run check
```

## Seguir construyendo con Claude Code

1. Cloná el repositorio y abrí Claude Code en la carpeta.
2. Aceptá confiar en la carpeta. El proyecto ya pide dos plugins: [Superpowers](https://github.com/obra/superpowers), que ordena el trabajo, y [ponytail](https://github.com/DietrichGebert/ponytail) 5.4.0, que frena el código de más. Si no aparecen, escribí `/plugin install superpowers@claude-plugins-official` y `/plugin install ponytail@ponytail`.
   Ponytail anota en tu computadora cuánto gastó cada tarea. No lo manda a ningún lado. Se apaga con `/plugin configure ponytail@ponytail`.
3. Elegí una tarea de los [issues](../../issues) y pedile que la haga.

Antes de aceptar un cambio que alguien va a usar, pedile primero “usá el agente qa” y después “usá el agente qac”. El primero lo prueba como una persona y anota las fallas. El segundo controla ese trabajo y decide si pasa. Están en `.claude/agents/`.

Para manejar el navegador usan [webapp-testing](https://github.com/anthropics/skills/tree/main/skills/webapp-testing), la habilidad oficial de Anthropic, copiada en `.claude/skills/`. Hace falta una sola vez: `pip install playwright && playwright install chromium`.

- Qué se construye: [`docs/superpowers/specs`](docs/superpowers/specs)
- En qué orden: [`docs/superpowers/plans`](docs/superpowers/plans)

## Los avisos de la cámara

La cámara detecta algo y le suena a la hija. Si no contesta, vuelve a sonar a los 2 minutos, a los 5 se suma el hermano y a los 8 se enteran todos y coordinación. No se apaga hasta que una persona la cierra. El porqué de cada regla está en [el diseño](docs/superpowers/specs/2026-12-26-avisos-de-camara-design.md).

Para verlo andar con una familia inventada, sin cuentas ni teléfonos:

```bash
npm run probar-avisos
```

Escribe en pantalla cada mensaje. Abrí el enlace que le llega a Daniela y tocá un botón.

Para tenerlo prendido con una base de Supabase:

1. Aplicá `supabase/migrations/` con `npx supabase db push`.
2. En Storage, creá un depósito **privado** que se llame `clips`. Si es público, el servidor no guarda ningún clip.
3. Copiá `.env.example` a `.env`, completalo y corré `npm run servidor`.
4. Poné un monitor de afuera que mire `/salud` cada minuto. Si el servidor se cae, es lo único que te avisa.

`npm run check` usa una base en memoria. En GitHub corre además con un Postgres de verdad, que es donde se prueba qué pasa si dos personas tocan a la vez. Para eso en tu máquina: `BASE_DE_PRUEBA=postgres://usuario:clave@localhost:5432/postgres npm run check`.

## Las dos páginas gratis

- `web/plan-b/`: quién va si mañana falta la cuidadora. También arma los mensajes de la cuidadora, en `#cuidadora`.
- `web/vacaciones/`: la nota para avisar las vacaciones, con el último día para avisar.

Para verlas en tu máquina: `npx serve web`.

Para publicarlas:

1. En Settings > Pages, elegí **GitHub Actions** como fuente.
2. En Settings > Secrets and variables > Actions > Variables, cargá `WHATSAPP` con el número del negocio. Si queda vacío, la página pide contestarle a quien pasó el enlace.
3. En Actions, corré **publicar web**.

Aceptar un pull request no publica nada.
