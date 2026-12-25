import { candidatas } from './quien-puede.ts'
import { ronda, ventanas } from './rondas.ts'
import type { Necesidad, Persona } from './tipos.ts'

const MINUTO = 60_000
const DEMORA = 15 * MINUTO
/** Hasta acá, la ubicación de quien toca "Llegué" prueba que está en la casa. */
const CERCA = 200

export type NombrePaso = 'buscando' | 'aceptado' | 'en_camino' | 'en_casa' | 'terminado' | 'cerrado' | 'cancelado'

export interface Estado {
  paso: NombrePaso
  /** La persona mayor. */
  personaId: string
  necesidad: Necesidad
  /** Quienes pueden ir, en el orden de la familia. */
  orden: string[]
  buscaDesde: Date
  ofrecidas: string[]
  dijeronNo: string[]
  quien?: string
  llegaAprox?: Date
  /** Lo que ya se avisó, para no repetirlo en cada vuelta del reloj. */
  avisado: { coordinacion: boolean; familia: boolean; demora: boolean }
}

export type Evento =
  | { tipo: 'reloj'; a: Date }
  | { tipo: 'acepta' | 'rechaza' | 'termina' | 'cancela_ella'; quien: string; a: Date }
  | { tipo: 'sale'; quien: string; minutos: number; a: Date }
  /** `metros` hasta la casa, leído una sola vez. `null` si no dio permiso de ubicación. */
  | { tipo: 'llega'; quien: string; metros: number | null; a: Date }
  | { tipo: 'le_pague' | 'cancela_familia' | 'no_supo_la_palabra'; a: Date }

export type Efecto =
  | { tipo: 'ofrecer' | 'ya_cubierto' | 'se_cancelo'; a: string[] }
  | { tipo: 'llamar_coordinacion'; porque: 'nadie' | 'cancelo' | 'demora' | 'palabra' | 'confirmar_llegada' }
  | {
      tipo: 'avisar_familia'
      que: 'nadie' | 'acepto' | 'salio' | 'llego' | 'llego_sin_confirmar' | 'termino' | 'cancelo' | 'demora' | 'palabra'
    }

export interface Paso {
  estado: Estado
  efectos: Efecto[]
  /** El evento no corresponde. El estado queda igual. */
  error?: string
}

export function pedir(personaId: string, necesidad: Necesidad, circulo: Persona[], a: Date): Paso {
  return buscar(
    {
      paso: 'buscando',
      personaId,
      necesidad,
      orden: candidatas(circulo, necesidad),
      buscaDesde: a,
      ofrecidas: [],
      dijeronNo: [],
      avisado: { coordinacion: false, familia: false, demora: false },
    },
    a,
  )
}

/** Mira en qué minuto de la búsqueda estamos y avisa solo lo que falta avisar. */
function buscar(e: Estado, a: Date): Paso {
  const minutos = (a.getTime() - e.buscaDesde.getTime()) / MINUTO
  const r = ronda(minutos, ventanas(e.buscaDesde, e.necesidad.inicio), e.orden, e.dijeronNo)
  const nuevas = r.avisadas.filter((id) => !e.ofrecidas.includes(id))
  const efectos: Efecto[] = []
  if (nuevas.length > 0) efectos.push({ tipo: 'ofrecer', a: nuevas })
  if (r.coordinacion && !e.avisado.coordinacion) efectos.push({ tipo: 'llamar_coordinacion', porque: 'nadie' })
  if (r.familia && !e.avisado.familia) efectos.push({ tipo: 'avisar_familia', que: 'nadie' })
  return {
    estado: {
      ...e,
      ofrecidas: [...e.ofrecidas, ...nuevas],
      avisado: {
        ...e.avisado,
        coordinacion: e.avisado.coordinacion || r.coordinacion,
        familia: e.avisado.familia || r.familia,
      },
    },
    efectos,
  }
}

const siguenEsperando = (e: Estado) => e.ofrecidas.filter((id) => !e.dijeronNo.includes(id))

export function avanzar(e: Estado, ev: Evento): Paso {
  const mal = (error: string): Paso => ({ estado: e, efectos: [], error })
  const nada: Paso = { estado: e, efectos: [] }

  switch (ev.tipo) {
    case 'reloj': {
      if (e.paso === 'buscando') return buscar(e, ev.a)
      const tendriaQueEstar = e.paso === 'aceptado' || e.paso === 'en_camino'
      const tarde = ev.a.getTime() >= e.necesidad.inicio.getTime() + DEMORA
      if (!tendriaQueEstar || !tarde || e.avisado.demora) return nada
      return {
        estado: { ...e, avisado: { ...e.avisado, demora: true } },
        efectos: [
          { tipo: 'llamar_coordinacion', porque: 'demora' },
          { tipo: 'avisar_familia', que: 'demora' },
        ],
      }
    }

    case 'acepta': {
      if (!e.ofrecidas.includes(ev.quien)) return mal('A esa persona no se le ofreció este pedido')
      if (e.paso === 'cancelado') return { estado: e, efectos: [{ tipo: 'se_cancelo', a: [ev.quien] }] }
      if (e.quien === ev.quien) return nada
      if (e.paso !== 'buscando') return { estado: e, efectos: [{ tipo: 'ya_cubierto', a: [ev.quien] }] }
      const otras = siguenEsperando(e).filter((id) => id !== ev.quien)
      const efectos: Efecto[] = [{ tipo: 'avisar_familia', que: 'acepto' }]
      if (otras.length > 0) efectos.push({ tipo: 'ya_cubierto', a: otras })
      return { estado: { ...e, paso: 'aceptado', quien: ev.quien }, efectos }
    }

    case 'rechaza': {
      if (!e.ofrecidas.includes(ev.quien)) return mal('A esa persona no se le ofreció este pedido')
      if (e.paso !== 'buscando' || e.dijeronNo.includes(ev.quien)) return nada
      return buscar({ ...e, dijeronNo: [...e.dijeronNo, ev.quien] }, ev.a)
    }

    case 'cancela_familia': {
      if (e.paso === 'en_casa') return mal('Ya está en la casa. Para cortar antes, se termina la visita')
      if (e.paso === 'cancelado') return nada
      if (e.paso === 'terminado' || e.paso === 'cerrado') return mal('La visita ya terminó')
      const avisar = e.quien ? [e.quien] : siguenEsperando(e)
      return {
        estado: { ...e, paso: 'cancelado' },
        efectos: avisar.length > 0 ? [{ tipo: 'se_cancelo', a: avisar }] : [],
      }
    }

    case 'le_pague':
      if (e.paso === 'cerrado') return nada
      if (e.paso !== 'terminado') return mal('Se paga cuando la visita termina')
      return { estado: { ...e, paso: 'cerrado' }, efectos: [] }

    case 'no_supo_la_palabra':
      if (e.paso !== 'aceptado' && e.paso !== 'en_camino') return mal('No hay nadie por llegar')
      return {
        estado: e,
        efectos: [
          { tipo: 'llamar_coordinacion', porque: 'palabra' },
          { tipo: 'avisar_familia', que: 'palabra' },
        ],
      }
  }

  // De acá para abajo, solo quien tiene el pedido.
  if (e.quien !== ev.quien) return mal('Este pedido lo tiene otra persona')

  switch (ev.tipo) {
    case 'sale':
      if (e.paso !== 'aceptado') return mal('Ya habías marcado la salida')
      return {
        estado: { ...e, paso: 'en_camino', llegaAprox: new Date(ev.a.getTime() + ev.minutos * MINUTO) },
        efectos: [{ tipo: 'avisar_familia', que: 'salio' }],
      }

    case 'llega': {
      if (e.paso === 'aceptado') return mal('Primero marcá que saliste')
      if (e.paso !== 'en_camino') return mal('La llegada ya estaba marcada')
      const confirmada = ev.metros !== null && ev.metros <= CERCA
      return {
        estado: { ...e, paso: 'en_casa' },
        efectos: confirmada
          ? [{ tipo: 'avisar_familia', que: 'llego' }]
          : [
              { tipo: 'llamar_coordinacion', porque: 'confirmar_llegada' },
              { tipo: 'avisar_familia', que: 'llego_sin_confirmar' },
            ],
      }
    }

    case 'termina':
      if (e.paso !== 'en_casa') return mal('La visita no está en curso')
      return { estado: { ...e, paso: 'terminado' }, efectos: [{ tipo: 'avisar_familia', que: 'termino' }] }

    case 'cancela_ella': {
      if (e.paso !== 'aceptado' && e.paso !== 'en_camino') return mal('Ya no se puede cancelar. Llamá a coordinación')
      const { quien: _, llegaAprox: __, ...resto } = e
      const orden = e.orden.filter((id) => id !== ev.quien)
      const efectos: Efecto[] = orden.length > 0 ? [{ tipo: 'ofrecer', a: orden }] : []
      efectos.push({ tipo: 'llamar_coordinacion', porque: 'cancelo' }, { tipo: 'avisar_familia', que: 'cancelo' })
      return {
        estado: {
          ...resto,
          paso: 'buscando',
          orden,
          ofrecidas: orden,
          dijeronNo: [],
          buscaDesde: ev.a,
              avisado: { coordinacion: true, familia: false, demora: false },
        },
        efectos,
      }
    }
  }
}
