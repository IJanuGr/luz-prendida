import { fechaArgentina } from './fecha.ts'
import type { Necesidad, Persona } from './tipos.ts'

export function puedeIr(p: Persona, n: Necesidad): boolean {
  if (p.noCruzar || !p.revisada) return false
  switch (n.tarea) {
    case 'ayuda':
      return p.conoce || n.aceptaDesconocida === true
    case 'cuidado':
      return p.conoce && p.rol !== 'ayudante'
    case 'enfermeria':
      return (
        p.conoce &&
        p.rol === 'enfermera' &&
        n.ordenMedica === true &&
        p.matriculaHasta !== undefined &&
        p.matriculaHasta >= fechaArgentina(n.inicio)
      )
  }
}

/** Ids de quienes pueden ir, en el orden que puso la familia. */
export const candidatas = (circulo: Persona[], n: Necesidad): string[] =>
  circulo.filter((p) => puedeIr(p, n)).map((p) => p.id)
