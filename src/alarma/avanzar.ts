const MINUTO = 60_000
/** Cuánto puede tenerla alguien sin cerrarla antes de preguntarle cómo sigue. */
const SIN_CERRAR = 10 * MINUTO
/** Lo mínimo entre un "pasó otra vez" y el siguiente. */
const OTRA_VEZ = 2 * MINUTO

/** Puede tomar y cerrar una alarma igual que un contacto. No ve el clip. */
export const COORDINACION = 'coordinacion'

export type Porque = 'nadie' | 'sin_contactos' | 'sin_cerrar' | 'pidio_ayuda' | 'otra_vez'

export interface Estado {
  paso: 'sonando' | 'tomada' | 'cerrada'
  /** En el orden de la familia, como estaban cuando empezó. */
  contactos: string[]
  empezo: Date
  vuelta: number
  sonaron: string[]
  noPueden: string[]
  /** Por qué se enteró coordinación. */
  coordinacion: Porque[]
  quien?: string
  tomadaA?: Date
  /** Ya se le preguntó cómo sigue a quien la tiene. */
  recordada?: boolean
  otraVezA?: Date
  como?: 'bien' | 'falsa_alarma'
}

export type Evento =
  | { tipo: 'reloj' | 'otra'; a: Date }
  | { tipo: 'la_tomo' | 'no_puedo' | 'pide_ayuda'; quien: string; a: Date }
  | { tipo: 'cierra'; quien: string; como: 'bien' | 'falsa_alarma'; a: Date }

export type Efecto =
  | { tipo: 'suena' | 'sigue_abierta' | 'otra_vez'; a: string[] }
  | { tipo: 'la_tiene' | 'cerrada'; quien: string; a: string[] }
  | { tipo: 'coordinacion'; porque: Porque }

export interface Paso {
  estado: Estado
  efectos: Efecto[]
  /** El evento no corresponde. El estado queda igual. */
  error?: string
}

/** En qué vuelta de avisos estamos: 0, 2, 5, 8, después cada 5 minutos, y desde la media hora cada 15. */
function vueltaDe(minutos: number): number {
  if (minutos < 2) return 1
  if (minutos < 5) return 2
  if (minutos < 8) return 3
  if (minutos < 30) return 4 + Math.floor((minutos - 8) / 5)
  return 9 + Math.floor((minutos - 30) / 15)
}

/** A quiénes les toca en esta vuelta, sin contar a los que ya dijeron que no pueden. */
function leToca(e: Estado, vuelta: number): string[] {
  const cuantos = vuelta < 3 ? 1 : vuelta === 3 ? 2 : Infinity
  return e.contactos.filter((id) => !e.noPueden.includes(id)).slice(0, cuantos)
}

export function detectar(contactos: string[], a: Date): Paso {
  const estado: Estado = {
    paso: 'sonando',
    contactos,
    empezo: a,
    vuelta: 0,
    sonaron: [],
    noPueden: [],
    coordinacion: [],
  }
  return sonar(estado, a, 'todos')
}

/** Suena a todos los que les toca, o solo a los que todavía no les había sonado. */
function sonar(e: Estado, a: Date, aQuien: 'todos' | 'nuevos'): Paso {
  const vuelta = Math.max(e.vuelta, vueltaDe((a.getTime() - e.empezo.getTime()) / MINUTO))
  const toca = leToca(e, vuelta)
  const suena = aQuien === 'todos' ? toca : toca.filter((id) => !e.sonaron.includes(id))
  const estado = { ...e, vuelta, sonaron: [...new Set([...e.sonaron, ...suena])] }
  const efectos: Efecto[] = suena.length > 0 ? [{ tipo: 'suena', a: suena }] : []
  if (e.contactos.length === 0) return aCoordinacion({ estado, efectos }, 'sin_contactos')
  if (toca.length === 0 || vuelta > 3) return aCoordinacion({ estado, efectos }, 'nadie')
  return { estado, efectos }
}

/** Estos se avisan una vez por alarma. Los otros motivos, cada vez que pasan. */
const UNA_VEZ: Porque[] = ['nadie', 'sin_contactos', 'pidio_ayuda']

function aCoordinacion({ estado, efectos }: Paso, porque: Porque): Paso {
  if (UNA_VEZ.includes(porque) && estado.coordinacion.includes(porque)) return { estado, efectos }
  return {
    estado: { ...estado, coordinacion: [...new Set([...estado.coordinacion, porque])] },
    efectos: [...efectos, { tipo: 'coordinacion', porque }],
  }
}

/** Todos los que se enteraron de esta alarma, menos quien acaba de tocar el botón. */
function losDemas(e: Estado, quien: string): string[] {
  const enterados = e.coordinacion.length > 0 ? [...e.sonaron, COORDINACION] : e.sonaron
  return enterados.filter((id) => id !== quien)
}

function tomar(e: Estado, quien: string, a: Date): Paso {
  const demas = losDemas(e, quien)
  return {
    estado: { ...e, paso: 'tomada', quien, tomadaA: a, recordada: false, noPueden: e.noPueden.filter((id) => id !== quien) },
    efectos: demas.length > 0 ? [{ tipo: 'la_tiene', quien, a: demas }] : [],
  }
}

export function avanzar(e: Estado, ev: Evento): Paso {
  const mal = (error: string): Paso => ({ estado: e, efectos: [], error })
  const nada: Paso = { estado: e, efectos: [] }

  if (e.paso === 'cerrada') return 'quien' in ev ? mal('Este aviso ya se cerró') : nada
  if ('quien' in ev && ev.quien !== COORDINACION && !e.contactos.includes(ev.quien)) return mal('Este aviso no es tuyo')

  switch (ev.tipo) {
    case 'reloj': {
      if (e.paso === 'sonando') {
        const vuelta = vueltaDe((ev.a.getTime() - e.empezo.getTime()) / MINUTO)
        return vuelta > e.vuelta ? sonar(e, ev.a, 'todos') : nada
      }
      if (e.recordada || ev.a.getTime() < e.tomadaA!.getTime() + SIN_CERRAR) return nada
      const efectos: Efecto[] = e.quien === COORDINACION ? [] : [{ tipo: 'sigue_abierta', a: [e.quien!] }]
      return aCoordinacion({ estado: { ...e, recordada: true }, efectos }, 'sin_cerrar')
    }

    case 'otra': {
      // Si le está sonando a alguien, ya alcanza. Si no queda nadie, tiene que enterarse coordinación otra vez.
      if (e.paso === 'sonando' && leToca(e, e.vuelta).length > 0) return nada
      const ultima = e.otraVezA ?? e.tomadaA ?? e.empezo
      if (ev.a.getTime() < ultima.getTime() + OTRA_VEZ) return nada
      const estado = { ...e, otraVezA: ev.a }
      if (e.quien && e.quien !== COORDINACION) return { estado, efectos: [{ tipo: 'otra_vez', a: [e.quien] }] }
      return aCoordinacion({ estado, efectos: [] }, 'otra_vez')
    }

    case 'la_tomo':
      if (e.quien === ev.quien) return nada
      if (e.quien) return mal('Ya se está ocupando otra persona')
      return tomar(e, ev.quien, ev.a)

    case 'no_puedo': {
      if (e.noPueden.includes(ev.quien)) return nada
      const { quien, tomadaA: _, ...resto } = e
      const noPueden = [...e.noPueden, ev.quien]
      if (quien === ev.quien) return sonar({ ...resto, paso: 'sonando', noPueden }, ev.a, 'todos')
      if (quien) return { estado: { ...e, noPueden }, efectos: [] }
      return sonar({ ...e, noPueden }, ev.a, 'nuevos')
    }

    case 'pide_ayuda':
      return aCoordinacion(e.quien ? nada : tomar(e, ev.quien, ev.a), 'pidio_ayuda')

    case 'cierra': {
      const demas = losDemas(e, ev.quien)
      return {
        estado: { ...e, paso: 'cerrada', quien: ev.quien, como: ev.como },
        efectos: demas.length > 0 ? [{ tipo: 'cerrada', quien: ev.quien, a: demas }] : [],
      }
    }
  }
}
