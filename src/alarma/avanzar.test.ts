import { describe, expect, test } from 'vitest'
import { avanzar, detectar, type Estado, type Evento, type Paso } from './avanzar.ts'

const T0 = new Date('2027-01-12T19:42:00Z')
const min = (m: number) => new Date(T0.getTime() + m * 60_000)
const TRES = ['daniela', 'martin', 'nelida']

/** Aplica eventos en orden y junta lo que salió en cada uno. */
function historia(contactos: string[], ...evs: Evento[]) {
  let p: Paso = detectar(contactos, T0)
  const efectos = [p.efectos]
  for (const ev of evs) {
    p = avanzar(p.estado, ev)
    efectos.push(p.efectos)
  }
  return { estado: p.estado, efectos, error: p.error }
}
const reloj = (m: number): Evento => ({ tipo: 'reloj', a: min(m) })
const de = (tipo: 'la_tomo' | 'no_puedo' | 'pide_ayuda', quien: string, m: number): Evento => ({ tipo, quien, a: min(m) })
const cierra = (quien: string, m: number): Evento => ({ tipo: 'cierra', quien, como: 'bien', a: min(m) })
const suena = (...a: string[]) => ({ tipo: 'suena', a })
const coord = (porque: string) => ({ tipo: 'coordinacion', porque })

describe('a quién le suena', () => {
  test('0, 2, 5 y 8 minutos', () => {
    const h = historia(TRES, reloj(1.9), reloj(2), reloj(4.9), reloj(5), reloj(7.9), reloj(8), reloj(9))
    expect(h.efectos).toEqual([
      [suena('daniela')],
      [],
      [suena('daniela')],
      [],
      [suena('daniela', 'martin')],
      [],
      [suena(...TRES), coord('nadie')],
      [],
    ])
  })

  test('después cada 5 minutos, y pasada la media hora cada 15', () => {
    const suenaEn = Array.from({ length: 80 }, (_, m) => m).filter(
      ((e: Estado) => (m: number) => {
        const p = avanzar(e, reloj(m))
        e = p.estado
        return p.efectos.length > 0
      })(detectar(TRES, T0).estado),
    )
    expect(suenaEn).toEqual([2, 5, 8, 13, 18, 23, 28, 30, 45, 60, 75])
  })

  test('si el reloj estuvo parado, suena una vez a quien corresponde ahora', () => {
    const h = historia(TRES, reloj(20), reloj(20))
    expect(h.efectos.slice(1)).toEqual([[suena(...TRES), coord('nadie')], []])
  })

  test('un reloj atrasado no hace nada', () => {
    expect(historia(TRES, reloj(5), reloj(3)).efectos[2]).toEqual([])
  })

  test('sin contactos, coordinación en el minuto 0, y una sola vez', () => {
    expect(historia([], reloj(2), reloj(8)).efectos).toEqual([[coord('sin_contactos')], [], []])
  })

  test('con un solo contacto no se inventa un segundo', () => {
    expect(historia(['daniela'], reloj(5)).efectos[1]).toEqual([suena('daniela')])
  })
})

describe('quien la toma', () => {
  test('deja de sonar y se avisa a los que les había sonado', () => {
    const h = historia(TRES, reloj(5), de('la_tomo', 'martin', 6), reloj(8))
    expect(h.efectos.slice(2)).toEqual([[{ tipo: 'la_tiene', quien: 'martin', a: ['daniela'] }], []])
    expect(h.estado.paso).toBe('tomada')
  })

  test('el segundo que toca se entera de que ya la tiene otra', () => {
    const h = historia(TRES, reloj(5), de('la_tomo', 'martin', 6), de('la_tomo', 'daniela', 6))
    expect(h.error).toBe('Ya se está ocupando otra persona')
    expect(h.estado.quien).toBe('martin')
  })

  test('tocar dos veces no molesta a nadie', () => {
    expect(historia(TRES, de('la_tomo', 'daniela', 1), de('la_tomo', 'daniela', 1)).efectos[2]).toEqual([])
  })

  test('a los 10 minutos sin cerrar, vuelve a sonarle y coordinación se entera, una vez', () => {
    const h = historia(TRES, de('la_tomo', 'daniela', 1), reloj(10.9), reloj(11), reloj(12))
    expect(h.efectos.slice(2)).toEqual([[], [{ tipo: 'sigue_abierta', a: ['daniela'] }, coord('sin_cerrar')], []])
  })
})

describe('coordinación', () => {
  test('la puede tomar y cerrar, y no se avisa a sí misma', () => {
    const h = historia(TRES, reloj(8), de('la_tomo', 'coordinacion', 9), reloj(19), cierra('coordinacion', 20))
    expect(h.efectos.slice(2)).toEqual([
      [{ tipo: 'la_tiene', quien: 'coordinacion', a: TRES }],
      [coord('sin_cerrar')],
      [{ tipo: 'cerrada', quien: 'coordinacion', a: TRES }],
    ])
  })
  test('si ya se había enterado, se entera también de quién la tomó', () => {
    const h = historia(['daniela'], reloj(8), de('la_tomo', 'daniela', 9))
    expect(h.efectos[2]).toEqual([{ tipo: 'la_tiene', quien: 'daniela', a: ['coordinacion'] }])
  })
  test('si no queda a quién sonarle, otra detección le avisa de nuevo', () => {
    const h = historia([], { tipo: 'otra', a: min(1) }, { tipo: 'otra', a: min(300) }, { tipo: 'otra', a: min(301) })
    expect(h.efectos.slice(1)).toEqual([[], [coord('otra_vez')], []])
  })
})

test('una persona de otra familia no puede tocar nada', () => {
  const h = historia(TRES, cierra('intrusa', 1))
  expect(h.error).toBe('Este aviso no es tuyo')
  expect(h.estado.paso).toBe('sonando')
})

describe('no puedo', () => {
  test('pasa al siguiente en el momento', () => {
    expect(historia(TRES, de('no_puedo', 'daniela', 1)).efectos[1]).toEqual([suena('martin')])
  })

  test('a quien no puede no le vuelve a sonar', () => {
    const h = historia(TRES, de('no_puedo', 'daniela', 1), reloj(2), reloj(5), reloj(8))
    expect(h.efectos.slice(2)).toEqual([[suena('martin')], [suena('martin', 'nelida')], [suena('martin', 'nelida'), coord('nadie')]])
  })

  test('si nadie puede, coordinación en el acto', () => {
    const h = historia(['daniela', 'martin'], de('no_puedo', 'daniela', 1), de('no_puedo', 'martin', 1), reloj(8))
    expect(h.efectos.slice(2)).toEqual([[coord('nadie')], []])
  })

  test('quien la había tomado la puede soltar, y vuelve a sonar', () => {
    const h = historia(TRES, de('la_tomo', 'daniela', 1), de('no_puedo', 'daniela', 3))
    expect(h.efectos[2]).toEqual([suena('martin')])
    expect(h.estado).toMatchObject({ paso: 'sonando' })
    expect(h.estado.quien).toBeUndefined()
  })

  test('soltarla tarde no espera a la próxima vuelta', () => {
    const h = historia(TRES, reloj(8), de('la_tomo', 'daniela', 9), de('no_puedo', 'daniela', 12))
    expect(h.efectos[3]).toEqual([suena('martin', 'nelida')])
  })

  test('quien dijo que no puede cambiar de idea', () => {
    expect(historia(TRES, de('no_puedo', 'daniela', 1), de('la_tomo', 'daniela', 2)).estado.quien).toBe('daniela')
  })
})

test('si la suelta una y la toma otra que tampoco cierra, se vuelve a preguntar', () => {
  const h = historia(TRES, de('la_tomo', 'daniela', 1), reloj(11), de('no_puedo', 'daniela', 12), de('la_tomo', 'martin', 13), reloj(23))
  expect(h.efectos[5]).toEqual([{ tipo: 'sigue_abierta', a: ['martin'] }, coord('sin_cerrar')])
})

describe('ayuda y cierre', () => {
  test('pedir ayuda la toma, avisa a coordinación y la deja abierta', () => {
    const h = historia(TRES, de('pide_ayuda', 'daniela', 1), de('pide_ayuda', 'daniela', 1))
    expect(h.efectos.slice(1)).toEqual([[coord('pidio_ayuda')], []])
    expect(h.estado).toMatchObject({ paso: 'tomada', quien: 'daniela' })
  })

  test('puede pedir ayuda alguien que no la tiene', () => {
    const h = historia(TRES, reloj(5), de('la_tomo', 'daniela', 6), de('pide_ayuda', 'martin', 7))
    expect(h.efectos[3]).toEqual([coord('pidio_ayuda')])
    expect(h.estado.quien).toBe('daniela')
  })

  test('cerrar avisa a los demás a los que les sonó', () => {
    const h = historia(TRES, reloj(5), cierra('daniela', 6), reloj(8))
    expect(h.efectos.slice(2)).toEqual([[{ tipo: 'cerrada', quien: 'daniela', a: ['martin'] }], []])
    expect(h.estado).toMatchObject({ paso: 'cerrada', como: 'bien' })
  })

  test('cerrada no cambia más', () => {
    const h = historia(TRES, cierra('daniela', 1), de('la_tomo', 'martin', 2))
    expect(h.error).toBe('Este aviso ya se cerró')
    expect(h.efectos[2]).toEqual([])
  })
})

describe('otra detección con la alarma abierta', () => {
  const otra = (m: number): Evento => ({ tipo: 'otra', a: min(m) })
  test('si está sonando, no suma ruido', () => {
    expect(historia(TRES, otra(1)).efectos[1]).toEqual([])
  })
  test('si está tomada, le suena a quien la tiene, como mucho cada 2 minutos', () => {
    const h = historia(TRES, de('la_tomo', 'daniela', 1), otra(3), otra(4), otra(5))
    const e = [{ tipo: 'otra_vez', a: ['daniela'] }]
    expect(h.efectos.slice(2)).toEqual([e, [], e])
  })
})

test('el estado de entrada no se modifica', () => {
  const e = Object.freeze(detectar(TRES, T0).estado)
  avanzar(e, reloj(8))
  expect(e.vuelta).toBe(1)
})
