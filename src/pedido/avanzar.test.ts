import { describe, expect, test } from 'vitest'
import { avanzar, pedir, type Estado, type Evento, type Paso } from './avanzar.ts'
import type { Necesidad, Persona } from './tipos.ts'

const T0 = new Date('2027-01-12T13:00:00-03:00')
const min = (n: number) => new Date(T0.getTime() + n * 60_000)
const necesidad: Necesidad = { tarea: 'cuidado', inicio: min(240), horas: 4 }
const cuidadora = (id: string): Persona => ({ id, rol: 'cuidadora', revisada: true, conoce: true })
const circulo = ['laura', 'silvia', 'marta'].map(cuidadora)

const nuevo = (c = circulo, n = necesidad) => pedir('elsa', n, c, T0)
/** Aplica eventos en orden y devuelve el último paso. */
const seguir = (e: Estado, ...evs: Evento[]): Paso =>
  evs.reduce<Paso>((p, ev) => avanzar(p.estado, ev), { estado: e, efectos: [] })
const acepta = (quien: string, a = min(1)): Evento => ({ tipo: 'acepta', quien, a })
const reloj = (n: number): Evento => ({ tipo: 'reloj', a: min(n) })
const enCamino = () => seguir(nuevo().estado, acepta('laura'), { tipo: 'sale', quien: 'laura', minutos: 25, a: min(210) }).estado
const enCasa = () => seguir(enCamino(), { tipo: 'llega', quien: 'laura', metros: 40, a: min(236) }).estado

test('al pedir se le avisa a la primera', () => {
  const p = nuevo()
  expect(p.estado.paso).toBe('buscando')
  expect(p.efectos).toEqual([{ tipo: 'ofrecer', a: ['laura'] }])
})

test('recorrido completo', () => {
  let p = seguir(nuevo().estado, acepta('laura'))
  expect(p.estado).toMatchObject({ paso: 'aceptado', quien: 'laura' })
  expect(p.efectos).toEqual([{ tipo: 'avisar_familia', que: 'acepto' }])
  p = seguir(p.estado, { tipo: 'sale', quien: 'laura', minutos: 25, a: min(210) })
  expect(p.estado.paso).toBe('en_camino')
  expect(p.estado.llegaAprox).toEqual(min(235))
  p = seguir(p.estado, { tipo: 'llega', quien: 'laura', metros: 40, a: min(236) })
  expect(p.estado.paso).toBe('en_casa')
  expect(p.efectos).toEqual([{ tipo: 'avisar_familia', que: 'llego' }])
  p = seguir(p.estado, { tipo: 'termina', quien: 'laura', a: min(480) })
  expect(p.estado.paso).toBe('terminado')
  p = seguir(p.estado, { tipo: 'le_pague', a: min(490) })
  expect(p.estado.paso).toBe('cerrado')
})

describe('el reloj', () => {
  test('a los 3 minutos avisa solo a las que faltan', () => {
    expect(seguir(nuevo().estado, reloj(3)).efectos).toEqual([{ tipo: 'ofrecer', a: ['silvia', 'marta'] }])
  })
  test('pasar dos veces por el mismo minuto no repite avisos', () => {
    expect(seguir(nuevo().estado, reloj(30)).efectos).toHaveLength(3)
    expect(seguir(nuevo().estado, reloj(30), reloj(30), reloj(31)).efectos).toEqual([])
  })
  test('después de que alguien aceptó no sigue buscando', () => {
    expect(seguir(nuevo().estado, acepta('laura'), reloj(40)).efectos).toEqual([])
  })
  test('a los 15 minutos de la hora sin llegar, coordinación llama una sola vez', () => {
    expect(seguir(enCamino(), reloj(254)).efectos).toEqual([])
    expect(seguir(enCamino(), reloj(255)).efectos).toEqual([
      { tipo: 'llamar_coordinacion', porque: 'demora' },
      { tipo: 'avisar_familia', que: 'demora' },
    ])
    expect(seguir(enCamino(), reloj(255), reloj(256)).efectos).toEqual([])
  })
  test('también salta la demora si aceptó y nunca salió', () => {
    expect(seguir(nuevo().estado, acepta('laura'), reloj(255)).efectos).toContainEqual({ tipo: 'llamar_coordinacion', porque: 'demora' })
  })
})

describe('aceptar y rechazar', () => {
  test('si aceptan dos, va la primera y a la otra se le avisa', () => {
    const p = seguir(nuevo().estado, reloj(3), acepta('silvia', min(4)), acepta('marta', min(4)))
    expect(p.estado.quien).toBe('silvia')
    expect(p.efectos).toEqual([{ tipo: 'ya_cubierto', a: ['marta'] }])
  })
  test('al aceptar una, las otras avisadas se enteran', () => {
    expect(seguir(nuevo().estado, reloj(3), acepta('silvia', min(4))).efectos).toContainEqual({ tipo: 'ya_cubierto', a: ['laura', 'marta'] })
  })
  test('tocar aceptar dos veces no cambia nada ni la asusta', () => {
    const p = seguir(nuevo().estado, acepta('laura'), acepta('laura', min(2)))
    expect(p).toMatchObject({ estado: { paso: 'aceptado', quien: 'laura' }, efectos: [] })
    expect(p.error).toBeUndefined()
  })
  test('no puede aceptar alguien a quien no se le avisó', () => {
    const p = seguir(nuevo().estado, acepta('marta'))
    expect(p.estado.paso).toBe('buscando')
    expect(p.error).toBe('A esa persona no se le ofreció este pedido')
  })
  test('si la primera dice que no, se pasa a las demás en el momento', () => {
    expect(seguir(nuevo().estado, { tipo: 'rechaza', quien: 'laura', a: min(1) }).efectos).toEqual([{ tipo: 'ofrecer', a: ['silvia', 'marta'] }])
  })
  test('puede arrepentirse de un no mientras se sigue buscando', () => {
    const p = seguir(nuevo().estado, { tipo: 'rechaza', quien: 'laura', a: min(1) }, acepta('laura', min(5)))
    expect(p.estado).toMatchObject({ paso: 'aceptado', quien: 'laura' })
  })
  test('si todas dicen que no, coordinación y la familia se enteran ya', () => {
    const no = (quien: string): Evento => ({ tipo: 'rechaza', quien, a: min(4) })
    expect(seguir(nuevo().estado, reloj(3), no('laura'), no('silvia'), no('marta')).efectos).toEqual([
      { tipo: 'llamar_coordinacion', porque: 'nadie' },
      { tipo: 'avisar_familia', que: 'nadie' },
    ])
  })
})

test('si nadie del círculo puede ir, se sabe en el minuto 0', () => {
  const p = nuevo([{ ...cuidadora('laura'), conoce: false }])
  expect(p.estado.paso).toBe('buscando')
  expect(p.efectos).toEqual([
    { tipo: 'llamar_coordinacion', porque: 'nadie' },
    { tipo: 'avisar_familia', que: 'nadie' },
  ])
})

describe('la puerta y la llegada', () => {
  const llega = (metros: number | null, quien = 'laura'): Evento => ({ tipo: 'llega', quien, metros, a: min(236) })
  test('si no supo la palabra, coordinación llama ya y la familia se entera', () => {
    const p = seguir(enCamino(), { tipo: 'no_supo_la_palabra', a: min(236) })
    expect(p.estado.paso).toBe('en_camino')
    expect(p.efectos).toEqual([
      { tipo: 'llamar_coordinacion', porque: 'palabra' },
      { tipo: 'avisar_familia', que: 'palabra' },
    ])
  })
  test('a 200 metros o menos, la llegada vale sola', () => {
    expect(seguir(enCamino(), llega(200)).efectos).toEqual([{ tipo: 'avisar_familia', que: 'llego' }])
  })
  test('lejos o sin ubicación, coordinación llama a la casa para confirmar', () => {
    for (const metros of [201, null]) {
      const p = seguir(enCamino(), llega(metros))
      expect(p.estado.paso).toBe('en_casa')
      expect(p.efectos).toEqual([
        { tipo: 'llamar_coordinacion', porque: 'confirmar_llegada' },
        { tipo: 'avisar_familia', que: 'llego_sin_confirmar' },
      ])
    }
  })
  test('solo quien aceptó puede marcar la llegada', () => {
    expect(seguir(enCamino(), llega(40, 'silvia')).error).toBe('Este pedido lo tiene otra persona')
  })
  test('primero marca que salió', () => {
    expect(seguir(nuevo().estado, acepta('laura'), llega(40)).error).toBe('Primero marcá que saliste')
  })
})

describe('cancelar', () => {
  test('si cancela ella, se busca de nuevo sin ella y coordinación se entera', () => {
    const p = seguir(nuevo().estado, acepta('laura'), { tipo: 'cancela_ella', quien: 'laura', a: min(100) })
    expect(p.estado.paso).toBe('buscando')
    expect(p.estado.quien).toBeUndefined()
    expect(p.efectos).toEqual([
      { tipo: 'ofrecer', a: ['silvia', 'marta'] },
      { tipo: 'llamar_coordinacion', porque: 'cancelo' },
      { tipo: 'avisar_familia', que: 'cancelo' },
    ])
    expect(seguir(p.estado, acepta('laura', min(101))).error).toBe('A esa persona no se le ofreció este pedido')
  })
  test('después de cancelar, el reloj de búsqueda empieza de nuevo', () => {
    const e = seguir(nuevo().estado, acepta('laura'), { tipo: 'cancela_ella', quien: 'laura', a: min(100) }).estado
    expect(seguir(e, reloj(110)).efectos).toEqual([])
    expect(seguir(e, reloj(130)).efectos).toEqual([{ tipo: 'avisar_familia', que: 'nadie' }])
  })
  test('si cancela la familia, se les avisa a todas las que lo tenían', () => {
    const p = seguir(nuevo().estado, reloj(3), { tipo: 'cancela_familia', a: min(5) })
    expect(p.estado.paso).toBe('cancelado')
    expect(p.efectos).toEqual([{ tipo: 'se_cancelo', a: ['laura', 'silvia', 'marta'] }])
  })
  test('si acepta tarde un pedido cancelado, se entera de que ya no va', () => {
    const p = seguir(nuevo().estado, { tipo: 'cancela_familia', a: min(1) }, acepta('laura', min(2)))
    expect(p.estado.paso).toBe('cancelado')
    expect(p.efectos).toEqual([{ tipo: 'se_cancelo', a: ['laura'] }])
  })
  test('con ella ya en la casa no se cancela: se termina', () => {
    const p = seguir(enCasa(), { tipo: 'cancela_familia', a: min(260) })
    expect(p.estado.paso).toBe('en_casa')
    expect(p.error).toBe('Ya está en la casa. Para cortar antes, se termina la visita')
  })
})

test('un evento fuera de lugar no cambia el estado', () => {
  const e = nuevo().estado
  const p = seguir(e, { tipo: 'termina', quien: 'laura', a: min(5) })
  expect(p.estado).toEqual(e)
  expect(p.error).toBeDefined()
})
