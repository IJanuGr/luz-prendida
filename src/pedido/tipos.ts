export type Rol = 'ayudante' | 'cuidadora' | 'enfermera'
export type Tarea = 'ayuda' | 'cuidado' | 'enfermeria'

export interface Persona {
  id: string
  rol: Rol
  /** Identidad y antecedentes revisados. */
  revisada: boolean
  /** Ya hizo el primer encuentro con la persona mayor. */
  conoce: boolean
  /** Último día con matrícula vigente, AAAA-MM-DD. */
  matriculaHasta?: string
  /** La familia o ella pidieron no volver a cruzarse. */
  noCruzar?: boolean
}

export interface Necesidad {
  tarea: Tarea
  inicio: Date
  horas: number
  /** Orden médica cargada. Solo hace falta en enfermería. */
  ordenMedica?: boolean
  /** La familia aceptó, en este pedido, que vaya alguien que no conocen. */
  aceptaDesconocida?: boolean
}
