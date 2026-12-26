import { avanzar, COORDINACION, detectar, type Estado, type Evento, type Paso } from '../alarma/avanzar.ts'
import type { Base, Conexion } from './base.ts'

const MINUTO = 60_000
const DIA = 24 * 60 * MINUTO
const MUDA = 30 * MINUTO
const RELOJ_PARADO = 2 * MINUTO
const MENSAJE_TRABADO = 2 * MINUTO
const GUARDAR_CLIPS = 7 * DIA

const antes = (a: Date, ms: number) => new Date(a.getTime() - ms)

/** La base guarda las fechas del estado como texto. Se convierten acá y en ningún otro lado. */
function leer(estado: any): Estado {
  const e = { ...estado }
  for (const c of ['empezo', 'tomadaA', 'otraVezA']) if (e[c]) e[c] = new Date(e[c])
  return e
}

/** Todo lo que cambia una alarma de esta persona espera su turno acá. Sin esto, dos podrían tomarla a la vez. */
const unoPorVez = (c: Conexion, persona: string) =>
  c.query('select 1 from personas where id = $1 for no key update', [persona])

interface Mensaje {
  persona: string
  alarma?: string
  para: string
  tipo: string
  quien?: string
  hora: Date
}

export const anotar = (c: Conexion, m: Mensaje, ahora: Date) =>
  c.query(
    `insert into avisos (persona_id, alarma_id, para, tipo, quien, hora, creado, proximo)
     values ($1, $2, $3, $4, $5, $6, $7, $7)`,
    [m.persona, m.alarma ?? null, m.para, m.tipo, m.quien ?? null, m.hora, ahora],
  )

/** Guarda el estado y los mensajes juntos. Va siempre adentro de una transacción. */
async function guardar(c: Conexion, persona: string, alarma: string, p: Paso, hora: Date, ahora: Date) {
  await c.query('update alarmas set estado = $2 where id = $1', [alarma, JSON.stringify(p.estado)])
  for (const e of p.efectos) {
    if (e.tipo === 'coordinacion') await anotar(c, { persona, alarma, para: COORDINACION, tipo: e.porque, hora }, ahora)
    else for (const para of e.a) await anotar(c, { persona, alarma, para, tipo: e.tipo, quien: 'quien' in e ? e.quien : undefined, hora }, ahora)
  }
}

const rutaDelClip = (camara: string, deteccion: string) => `${camara}/${deteccion}`

/** `evento` es el id que le puso la cámara. Mandarlo de nuevo no hace nada y contesta lo mismo. */
export function recibir(b: Base, camara: string, evento: string, vista: Date, ahora: Date): Promise<{ clip: string }> {
  return b.transaccion(async (c) => {
    const persona: string = (await c.query('select persona_id from camaras where id = $1', [camara])).rows[0].persona_id
    await unoPorVez(c, persona)
    const repetida = await c.query('select id from detecciones where camara_id = $1 and evento = $2', [camara, evento])
    if (repetida.rows[0]) return { clip: rutaDelClip(camara, repetida.rows[0].id) }

    await sigueAhi(c, camara, ahora)
    const abierta = (await c.query('select id, estado from alarmas where persona_id = $1 and abierta', [persona])).rows[0]
    let paso: Paso
    let alarma: string
    if (abierta) {
      alarma = abierta.id
      paso = avanzar(leer(abierta.estado), { tipo: 'otra', a: ahora })
    } else {
      const contactos = await c.query('select id from contactos where persona_id = $1 order by orden', [persona])
      paso = detectar(contactos.rows.map((f) => f.id), ahora)
      const nueva = await c.query('insert into alarmas (persona_id, empezo, estado) values ($1, $2, $3) returning id', [
        persona,
        ahora,
        JSON.stringify(paso.estado),
      ])
      alarma = nueva.rows[0].id
    }
    await guardar(c, persona, alarma, paso, vista, ahora)
    const { rows } = await c.query(
      `insert into detecciones (camara_id, evento, alarma_id, vista_a, recibida_a)
       values ($1, $2, $3, $4, $5) returning id`,
      [camara, evento, alarma, vista, ahora],
    )
    return { clip: rutaDelClip(camara, rows[0].id) }
  })
}

/** `false` si esa cámara nunca avisó ese evento. */
export async function clipListo(b: Base, camara: string, evento: string): Promise<boolean> {
  const { rows } = await b.query(
    "update detecciones set clip = 'listo' where camara_id = $1 and evento = $2 and clip <> 'borrado' returning id",
    [camara, evento],
  )
  return rows.length > 0
}

export const latido = (b: Base, camara: string, ahora: Date) => b.transaccion((c) => sigueAhi(c, camara, ahora))

async function sigueAhi(c: Conexion, camara: string, ahora: Date) {
  const { rows } = await c.query(
    `update camaras n set ultimo_latido = greatest(n.ultimo_latido, $2), muda_desde = null
     from camaras v where n.id = $1 and v.id = n.id returning n.persona_id, v.muda_desde`,
    [camara, ahora],
  )
  if (rows[0]?.muda_desde) await alPrimero(c, rows[0].persona_id, 'camara_volvio', ahora, ahora)
}

async function alPrimero(c: Conexion, persona: string, tipo: string, hora: Date, ahora: Date) {
  const { rows } = await c.query('select id from contactos where persona_id = $1 order by orden limit 1', [persona])
  await anotar(c, { persona, para: rows[0]?.id ?? COORDINACION, tipo, hora }, ahora)
}

export const ACCIONES = ['la_tomo', 'no_puedo', 'pide_ayuda', 'bien', 'falsa_alarma'] as const
export type Accion = (typeof ACCIONES)[number]

export function responder(b: Base, alarma: string, quien: string, accion: Accion, ahora: Date): Promise<{ error?: string }> {
  const ev: Evento =
    accion === 'bien' || accion === 'falsa_alarma'
      ? { tipo: 'cierra', como: accion, quien, a: ahora }
      : { tipo: accion, quien, a: ahora }
  return mover(b, alarma, ev, ahora)
}

function mover(b: Base, alarma: string, ev: Evento, ahora: Date): Promise<{ error?: string }> {
  return b.transaccion(async (c) => {
    const persona: string = (await c.query('select persona_id from alarmas where id = $1', [alarma])).rows[0].persona_id
    await unoPorVez(c, persona)
    const { rows } = await c.query(
      'select estado, (select min(vista_a) from detecciones where alarma_id = $1) as hora from alarmas where id = $1',
      [alarma],
    )
    const previo = leer(rows[0].estado)
    const paso = avanzar(previo, ev)
    if (paso.estado !== previo) await guardar(c, persona, alarma, paso, rows[0].hora, ahora)
    return { error: paso.error }
  })
}

export interface Vista {
  persona: string
  emergencias: string
  estado: Estado
  /** El nombre de quien la tiene o la cerró. */
  quien?: string
  veClip: boolean
  /** Las últimas y, al final, la primera: es la que disparó el aviso. */
  detecciones: { id: string; lugar: string; vista_a: Date; clip: 'esperando' | 'listo' | 'borrado'; ruta: string }[]
  contactos: { id: string; nombre: string; telefono: string }[]
}

/** Lo que ve una persona al abrir su enlace. Nada si el aviso venció o si ya no está en la lista. */
export async function mirar(b: Base, alarma: string, quien: string, ahora: Date): Promise<Vista | undefined> {
  const a = (
    await b.query(
      `select a.estado, a.persona_id, p.nombre, p.emergencias from alarmas a join personas p on p.id = a.persona_id
       where a.id = $1 and a.empezo > $2`,
      [alarma, antes(ahora, GUARDAR_CLIPS)],
    )
  ).rows[0]
  if (!a) return
  const contactos = (
    await b.query('select id, nombre, telefono, ve_clip from contactos where persona_id = $1 order by orden', [a.persona_id])
  ).rows
  const yo = contactos.find((c) => c.id === quien)
  if (!yo && quien !== COORDINACION) return
  const { rows } = await b.query(
    `select d.id, c.lugar, d.vista_a, d.clip, d.camara_id from detecciones d join camaras c on c.id = d.camara_id
     where d.id in (select id from detecciones where alarma_id = $1 order by vista_a, id limit 1)
        or d.id in (select id from detecciones where alarma_id = $1 order by vista_a desc, id desc limit 9)
     order by d.vista_a desc, d.id desc`,
    [alarma],
  )
  const estado = leer(a.estado)
  const nombre = (id: string) =>
    id === COORDINACION ? 'Coordinación' : (contactos.find((c) => c.id === id)?.nombre ?? 'Alguien de la lista')
  return {
    persona: a.nombre,
    emergencias: a.emergencias,
    estado,
    quien: estado.quien && nombre(estado.quien),
    veClip: yo?.ve_clip ?? false,
    detecciones: rows.map((d) => ({ ...d, ruta: rutaDelClip(d.camara_id, d.id) })),
    contactos,
  }
}

export const anotarQueLoVio = (b: Base, deteccion: string, contacto: string, ahora: Date) =>
  b.query(
    'insert into clips_vistos (deteccion_id, contacto_id, nombre, a) select $1, id, nombre, $3 from contactos where id = $2',
    [deteccion, contacto, ahora],
  )

export const existeLaCamara = async (b: Base, camara: string): Promise<boolean> =>
  (await b.query('select 1 from camaras where id = $1', [camara])).rows.length > 0

/** Una vuelta del reloj. Puede correr dos veces, tarde, o en dos servidores a la vez. */
export async function pasarReloj(b: Base, ahora: Date): Promise<void> {
  const errores: unknown[] = []
  const { rows } = await b.query('select id from alarmas where abierta')
  for (const { id } of rows) await mover(b, id, { tipo: 'reloj', a: ahora }, ahora).catch((e) => errores.push(e))

  await b.transaccion(async (c) => {
    const reloj = await c.query('select desde from reloj where ultima >= $1', [antes(ahora, RELOJ_PARADO)])
    if (!reloj.rows[0] || reloj.rows[0].desde > antes(ahora, MUDA)) return
    const mudas = await c.query(
      `update camaras set muda_desde = ultimo_latido where muda_desde is null and ultimo_latido <= $1
       returning persona_id, ultimo_latido`,
      [antes(ahora, MUDA)],
    )
    for (const m of mudas.rows) await alPrimero(c, m.persona_id, 'camara_muda', m.ultimo_latido, ahora)
  })

  // Si algo falló, el reloj no se marca: /salud lo muestra y el monitor de afuera avisa.
  if (errores.length > 0) throw new AggregateError(errores, `${errores.length} alarmas no se pudieron revisar`)
  await b.query(
    `insert into reloj (ultima, desde) values ($1, $1) on conflict (unico) do update
     set desde = case when reloj.ultima < $2 then $1 else reloj.desde end, ultima = greatest(reloj.ultima, $1)`,
    [ahora, antes(ahora, RELOJ_PARADO)],
  )
}

export async function borrarClips(b: Base, borrar: (rutas: string[]) => Promise<unknown>, ahora: Date): Promise<void> {
  // También los que quedaron "esperando": el video pudo haber subido sin que la cámara avisara.
  const { rows } = await b.query(
    "select id, camara_id from detecciones where clip <> 'borrado' and recibida_a <= $1 limit 100",
    [antes(ahora, GUARDAR_CLIPS)],
  )
  if (rows.length === 0) return
  await borrar(rows.map((d) => rutaDelClip(d.camara_id, d.id)))
  await b.query("update detecciones set clip = 'borrado' where id = any($1)", [rows.map((d) => d.id)])
}

/** Lo mira un monitor de afuera. No dice nada de ninguna familia. */
export async function salud(b: Base, ahora: Date) {
  const { rows } = await b.query(
    `select exists (select 1 from reloj where ultima >= $1) as reloj,
            (select count(*)::int from avisos where estado = 'pendiente' and creado < $2) as trabados,
            not exists (select 1 from detecciones where clip <> 'borrado' and recibida_a < $3) as clips`,
    [antes(ahora, RELOJ_PARADO), antes(ahora, MENSAJE_TRABADO), antes(ahora, GUARDAR_CLIPS + DIA)],
  )
  const { reloj, trabados, clips } = rows[0] as { reloj: boolean; trabados: number; clips: boolean }
  return { bien: reloj && trabados === 0 && clips, reloj, trabados, clips }
}
