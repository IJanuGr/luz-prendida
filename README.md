# Luz prendida

Pedir ayuda o cuidado para tu mamá o tu papá en menos de un minuto, con gente que ya conocen.

**Estado:** empezando. Están las reglas del pedido, con sus pruebas, y dos páginas gratis en `web/`. Todavía no hay app ni base de datos.

## Probarlo

Hace falta Node 22 o más nuevo.

```bash
npm install
npm run check
```

## Seguir construyendo con Claude Code

1. Cloná el repositorio y abrí Claude Code en la carpeta.
2. Aceptá confiar en la carpeta. El proyecto ya pide el plugin [Superpowers](https://github.com/obra/superpowers). Si no aparece, escribí `/plugin install superpowers@claude-plugins-official`.
3. Elegí una tarea de los [issues](../../issues) y pedile que la haga.

- Qué se construye: [`docs/superpowers/specs`](docs/superpowers/specs)
- En qué orden: [`docs/superpowers/plans`](docs/superpowers/plans)

## Las dos páginas gratis

- `web/plan-b/`: quién va si mañana falta la cuidadora. También arma los mensajes de la cuidadora, en `#cuidadora`.
- `web/vacaciones/`: la nota para avisar las vacaciones, con el último día para avisar.

Para verlas en tu máquina: `npx serve web`.

Para publicarlas:

1. En Settings > Pages, elegí **GitHub Actions** como fuente.
2. En Settings > Secrets and variables > Actions > Variables, cargá `WHATSAPP` con el número del negocio. Si queda vacío, la página pide contestarle a quien pasó el enlace.
3. En Actions, corré **publicar web**.

Aceptar un pull request no publica nada.
