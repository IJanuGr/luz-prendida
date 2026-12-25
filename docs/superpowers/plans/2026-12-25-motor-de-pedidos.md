# Motor de pedidos: plan de implementación

> **Para quien lo ejecuta:** usar superpowers:executing-plans o superpowers:subagent-driven-development, tarea por tarea. Los pasos llevan casillas (`- [ ]`).

**Objetivo:** las reglas del pedido (quién puede ir, a quién se avisa, cuándo, la puerta y la plata) como funciones puras, probadas, sin base de datos ni pantallas.

**Arquitectura:** cada módulo recibe datos y devuelve datos. `avanzar` toma el estado y un evento, y devuelve el estado nuevo más una lista de efectos ("avisar a", "llamar coordinación"). Quien lo use guarda el estado y ejecuta los efectos. Así las reglas se prueban en milisegundos y no dependen de WhatsApp ni de Supabase.

**Herramientas:** TypeScript estricto, Vitest, Node 22 o más nuevo.

**Diseño:** `docs/superpowers/specs/2026-12-25-pedido-como-uber-design.md`

## Reglas para todas las tareas

- Sin dependencias de producción en este plan.
- La hora entra siempre como parámetro. Ninguna función lee el reloj.
- Los minutos de cada ronda, el mínimo legal y el cargo por pedido entran como datos.
- Un evento que no corresponde devuelve `error` y el mismo estado. No tira excepción.
- Nombres y textos en castellano rioplatense.

## Dónde es más probable que falle con gente real

1. Dos personas aceptan al mismo tiempo: va una sola y la otra se entera.
2. Nadie del círculo puede ir: la familia lo sabe en el minuto 0, no en el 30.
3. A las 21 en Argentina ya es el día siguiente en UTC: la palabra no puede cambiar a esa hora.
4. Turno de noche que cruza la medianoche: vale la palabra del día en que empieza.
5. La matrícula vence entre el pedido y la visita: se mira la fecha de la visita.

---

### Tarea 1: Quién puede ir

**Archivos:** crear `src/pedido/tipos.ts`, `src/pedido/quien-puede.ts`; prueba `src/pedido/quien-puede.test.ts`

**Entrega:** `puedeIr(p: Persona, n: Necesidad): boolean` y `candidatas(circulo: Persona[], n: Necesidad): string[]`, en el orden de la familia.

- [ ] Escribir las pruebas: una por fila de la tabla "Quién puede ir", más matrícula que vence antes de la visita y más "no cruzar".
- [ ] `npx vitest run src/pedido/quien-puede.test.ts` → falla porque el módulo no existe
- [ ] Implementar
- [ ] Misma orden → pasa. Commit.

### Tarea 2: A quién se le avisa

**Archivos:** crear `src/pedido/rondas.ts`; prueba `src/pedido/rondas.test.ts`

**Usa:** los ids que devuelve `candidatas`.
**Entrega:** `ventanas(pedidoA: Date, inicio: Date): Ventanas` y `ronda(minutos: number, v: Ventanas, ids: string[], dijeronNo: string[]): { avisadas: string[]; coordinacion: boolean; familia: boolean }`

- [ ] Pruebas: minuto 0, 3, 15 y 30 para "ahora"; 0, 120, 480 y 1440 para programado; el límite de 6 horas; la primera dice que no en el minuto 1; todas dicen que no; lista vacía.
- [ ] Ver que falla, implementar, ver que pasa, commit.

### Tarea 3: La palabra de la puerta

**Archivos:** crear `src/pedido/palabra.ts`; prueba `src/pedido/palabra.test.ts`

**Entrega:** `palabraDelDia(secreto: string, personaId: string, inicio: Date): string` y `mismaPalabra(a: string, b: string): boolean`

- [ ] Pruebas: misma fecha argentina a las 20:59 y 23:59 da la misma palabra; días seguidos y personas distintas cambian; "LIMON " vale por "limón"; sin secreto falla con mensaje claro.
- [ ] Ver que falla, implementar con HMAC-SHA256, ver que pasa, commit.

### Tarea 4: La plata

**Archivos:** crear `src/pedido/plata.ts`; prueba `src/pedido/plata.test.ts`

**Entrega:** `cuenta(d: { horas: number; valorHora: number; traslado: number; conAbono: boolean }, t: Tarifa): { paraElla: number; nuestro: number; total: number }`

- [ ] Pruebas: 4 horas a $6.000 con abono da 24.000, 0 y 24.000; sin abono suma el cargo de la tarifa; por debajo del mínimo legal falla y dice cuál es; horas en cero o negativas fallan.
- [ ] Ver que falla, implementar, ver que pasa, commit.

### Tarea 5: El recorrido completo

**Archivos:** crear `src/pedido/avanzar.ts`, `src/pedido/index.ts`; prueba `src/pedido/avanzar.test.ts`

**Usa:** `candidatas`, `ventanas`, `ronda`, `palabraDelDia`, `mismaPalabra`.
**Entrega:** `pedir(n: Necesidad, circulo: Persona[], a: Date): Paso` y `avanzar(e: Estado, ev: Evento, secreto: string): Paso`, donde `Paso = { estado: Estado; efectos: Efecto[]; error?: string }`

- [ ] Pruebas: recorrido feliz hasta `cerrado`; dos aceptan; acepta alguien sin aviso; llega con palabra mal tres veces; cancela ella y se reabre; cancela la familia antes y después de `en_casa`; demora de 15 minutos; el reloj pasa dos veces por el mismo minuto y no repite avisos; círculo sin nadie que pueda.
- [ ] Ver que falla, implementar, ver que pasa.
- [ ] `npm run check` → tipos y pruebas en verde. Commit.
