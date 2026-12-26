const MINUTO = 60_000

/** Minutos desde el pedido en que pasa cada cosa. */
export interface Ventanas {
  /** Se les avisa a todas, no solo a la primera. */
  todas: number
  /** Coordinación empieza a llamar por teléfono. */
  coordinacion: number
  /** La familia se entera de que todavía no hay nadie y ve opciones. */
  familia: number
}

const AHORA: Ventanas = { todas: 3, coordinacion: 15, familia: 30 }
const PROGRAMADO: Ventanas = { todas: 120, coordinacion: 480, familia: 1440 }
const LIMITE_AHORA = 6 * 60

export function ventanas(pedidoA: Date, inicio: Date): Ventanas {
  const faltan = (inicio.getTime() - pedidoA.getTime()) / MINUTO
  if (faltan <= LIMITE_AHORA) return AHORA
  // La familia se entera, como muy tarde, a mitad de camino: todavía puede resolverlo.
  const escala = Math.min(1, faltan / 2 / PROGRAMADO.familia)
  return {
    todas: Math.floor(PROGRAMADO.todas * escala),
    coordinacion: Math.floor(PROGRAMADO.coordinacion * escala),
    familia: Math.floor(PROGRAMADO.familia * escala),
  }
}

export interface Ronda {
  avisadas: string[]
  coordinacion: boolean
  familia: boolean
}

export function ronda(minutos: number, v: Ventanas, ids: string[], dijeronNo: string[]): Ronda {
  const quedan = ids.filter((id) => !dijeronNo.includes(id))
  if (quedan.length === 0) return { avisadas: [], coordinacion: true, familia: true }
  const soloLaPrimera = minutos < v.todas && quedan[0] === ids[0]
  return {
    avisadas: soloLaPrimera ? quedan.slice(0, 1) : quedan,
    coordinacion: minutos >= v.coordinacion,
    familia: minutos >= v.familia,
  }
}
