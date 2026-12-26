/** Valores con fecha de vigencia. Se cargan de afuera porque cambian varias veces por año. */
export interface Tarifa {
  minimoHora: number
  cargoPorPedido: number
}

export interface Turno {
  horas: number
  valorHora: number
  traslado: number
  conAbono: boolean
}

export interface Cuenta {
  paraElla: number
  nuestro: number
  total: number
}

const centavos = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

export function cuenta(d: Turno, t: Tarifa): Cuenta {
  if (!(d.horas > 0)) throw new Error('Las horas tienen que ser más que cero')
  if (!(d.traslado >= 0)) throw new Error('El traslado no puede ser negativo')
  if (!(d.valorHora >= t.minimoHora)) throw new Error(`El valor hora no puede bajar del mínimo legal: ${t.minimoHora}`)
  const paraElla = centavos(d.horas * d.valorHora + d.traslado)
  const nuestro = d.conAbono ? 0 : t.cargoPorPedido
  return { paraElla, nuestro, total: centavos(paraElla + nuestro) }
}
