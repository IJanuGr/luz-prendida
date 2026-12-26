import { COORDINACION } from '../alarma/avanzar.ts'
import { cuandoFue } from '../pedido/fecha.ts'
import { anotar } from './alarmas.ts'
import type { Base } from './base.ts'

/** Tiene que ser menos que la primera espera (10 segundos), o el mismo mensaje saldría dos veces a la vez. */
const LIMITE = 8_000
/** Al cuarto intento fallido, el mensaje para la familia pasa a ser un problema de coordinación. */
const INTENTOS = 4

export interface Envio {
  /** No cambia si se reintenta: el proveedor la usa para no mandar dos veces. */
  clave: string
  telefono: string
  texto: string
  /** Además del mensaje, una llamada: es lo que suena con el teléfono en silencio. */
  llamar: boolean
}
export type Mandar = (e: Envio, corta: AbortSignal) => Promise<unknown>

export interface Datos {
  mandar: Mandar
  /** El teléfono de coordinación. */
  coordinacion: string
  enlace: (alarma: string, para: string) => string
}

interface Fila {
  id: string
  persona_id: string
  alarma_id: string | null
  para: string
  tipo: string
  quien: string | null
  hora: Date
  intentos: number
  persona: string
  telefono: string | null
  nombre_quien: string | null
}

/** Lleva, como mucho, un nombre de pila, una hora y un enlace. Lo que pasó se lee adentro. */
function texto(m: Fila, enlace: string, ahora: Date): string {
  const hora = cuandoFue(m.hora, ahora)
  const quien = m.quien === COORDINACION ? 'Coordinación' : (m.nombre_quien ?? 'Alguien de la lista')
  if (m.tipo === 'camara_muda') return `La cámara de lo de ${m.persona} no contesta desde las ${hora}. Fijate la luz e internet.`
  if (m.tipo === 'camara_volvio') return `La cámara de lo de ${m.persona} volvió a contestar a las ${hora}.`
  if (m.tipo === 'no_llega') {
    const aQuien = m.nombre_quien ? `a ${m.nombre_quien}` : 'hay un contacto al que'
    return `Coordinación: ${aQuien} no le llegan los mensajes. ${enlace}`.trim()
  }
  if (m.tipo === 'la_tiene') return `${quien} se ocupa del aviso de las ${hora}. ${enlace}`
  if (m.tipo === 'cerrada') return `${quien} cerró el aviso de las ${hora}. ${enlace}`
  if (m.para === COORDINACION) return `Coordinación: aviso de ${m.persona}, ${hora}. ${enlace}`
  if (m.tipo === 'sigue_abierta') return `¿Cómo sigue ${m.persona}? El aviso de las ${hora} quedó abierto. ${enlace}`
  if (m.tipo === 'otra_vez') return `Otro aviso de ${m.persona}, ${hora}. Abrilo ahora: ${enlace}`
  return `Aviso de ${m.persona}, ${hora}. Abrilo ahora: ${enlace}`
}

const SIN_APURO = ['la_tiene', 'cerrada', 'camara_muda', 'camara_volvio']

/**
 * Manda lo que está pendiente. Primero lo aparta con fecha de reintento y después lo manda:
 * si el servidor se apaga en el medio, sale de nuevo. Mejor dos veces que ninguna.
 */
export async function repartir(b: Base, d: Datos, ahora: Date, limite = LIMITE): Promise<void> {
  const { rows } = await b.query<Fila & { sobra: boolean }>(
    `with tocan as (
       select v.id, coalesce(
         (v.tipo = 'suena' and (
           a.estado ->> 'paso' <> 'sonando'
           or a.estado -> 'noPueden' ? v.para
           or exists (select 1 from avisos n where n.alarma_id = v.alarma_id and n.para = v.para
                      and n.tipo = 'suena' and n.creado > v.creado)))
         or (v.tipo in ('sigue_abierta', 'otra_vez') and v.para <> $2
             and (a.estado ->> 'paso' <> 'tomada' or a.estado ->> 'quien' <> v.para)), false) as sobra
       from avisos v left join alarmas a on a.id = v.alarma_id
       where v.estado = 'pendiente' and v.proximo <= $1
       order by v.proximo limit 50 for update of v skip locked
     )
     update avisos v set
       estado = case when t.sobra then 'no_hace_falta' else 'pendiente' end,
       intentos = v.intentos + 1,
       proximo = $1::timestamptz + least(10 * 2 ^ least(v.intentos, 5), 300) * interval '1 second'
     from tocan t, personas p where v.id = t.id and p.id = v.persona_id
     returning v.id, v.persona_id, v.alarma_id, v.para, v.tipo, v.quien, v.hora, v.intentos, t.sobra, p.nombre as persona,
       (select telefono from contactos c where c.id::text = v.para) as telefono,
       (select nombre from contactos c where c.id::text = v.quien) as nombre_quien`,
    [ahora, COORDINACION],
  )
  await Promise.all(rows.filter((m) => !m.sobra).map((m) => uno(b, d, m, ahora, limite)))
}

async function uno(b: Base, d: Datos, m: Fila, ahora: Date, limite: number) {
  const telefono = m.para === COORDINACION ? d.coordinacion : m.telefono
  if (telefono) {
    const corta = AbortSignal.timeout(limite)
    const seColgo = new Promise((_, mal) => corta.addEventListener('abort', () => mal(new Error('tardó demasiado'))))
    const envio: Envio = {
      clave: m.id,
      telefono,
      texto: texto(m, m.alarma_id ? d.enlace(m.alarma_id, m.para) : '', ahora),
      llamar: !SIN_APURO.includes(m.tipo),
    }
    try {
      await Promise.race([d.mandar(envio, corta), seColgo])
      await b.query("update avisos set estado = 'entregado' where id = $1", [m.id])
      return
    } catch (e) {
      console.error(`No salió el mensaje ${m.id}, intento ${m.intentos}:`, e instanceof Error ? e.message : e)
      if (m.para === COORDINACION || m.intentos < INTENTOS) return
    }
  }
  await b.transaccion(async (c) => {
    await c.query("update avisos set estado = 'fallo' where id = $1", [m.id])
    const ya = await c.query("select 1 from avisos where tipo = 'no_llega' and alarma_id = $1 and quien = $2", [
      m.alarma_id,
      m.para,
    ])
    if (ya.rows.length > 0) return
    await anotar(c, { persona: m.persona_id, alarma: m.alarma_id ?? undefined, para: COORDINACION, tipo: 'no_llega', quien: m.para, hora: m.hora }, ahora)
  })
}
