import { describe, expect, test } from 'vitest'
import { candidatas, puedeIr } from './quien-puede.ts'
import type { Necesidad, Persona } from './tipos.ts'

const persona = (p: Partial<Persona> = {}): Persona => ({ id: 'marta', rol: 'cuidadora', revisada: true, conoce: true, ...p })
const pide = (n: Partial<Necesidad> = {}): Necesidad => ({ tarea: 'cuidado', inicio: new Date('2027-01-12T17:00:00-03:00'), horas: 4, ...n })

describe('ayuda', () => {
  test('va una ayudante que ya conocen', () => {
    expect(puedeIr(persona({ rol: 'ayudante' }), pide({ tarea: 'ayuda' }))).toBe(true)
  })
  test('una desconocida va solo si la familia lo aceptó en ese pedido', () => {
    const nueva = persona({ rol: 'ayudante', conoce: false })
    expect(puedeIr(nueva, pide({ tarea: 'ayuda' }))).toBe(false)
    expect(puedeIr(nueva, pide({ tarea: 'ayuda', aceptaDesconocida: true }))).toBe(true)
  })
  test('sin identidad revisada no va nadie', () => {
    expect(puedeIr(persona({ revisada: false }), pide({ tarea: 'ayuda', aceptaDesconocida: true }))).toBe(false)
  })
})

describe('cuidado', () => {
  test('va una cuidadora que ya la conoce', () => {
    expect(puedeIr(persona(), pide())).toBe(true)
  })
  test('no va una desconocida aunque la familia lo acepte', () => {
    expect(puedeIr(persona({ conoce: false }), pide({ aceptaDesconocida: true }))).toBe(false)
  })
  test('no va una ayudante', () => {
    expect(puedeIr(persona({ rol: 'ayudante' }), pide())).toBe(false)
  })
})

describe('enfermería', () => {
  const enfermera = persona({ id: 'noelia', rol: 'enfermera', matriculaHasta: '2027-01-12' })
  const inyeccion = pide({ tarea: 'enfermeria', ordenMedica: true })
  test('va con matrícula y orden médica, incluso el último día de la matrícula', () => {
    expect(puedeIr(enfermera, inyeccion)).toBe(true)
    expect(puedeIr(enfermera, { ...inyeccion, inicio: new Date('2027-01-12T22:30:00-03:00') })).toBe(true)
  })
  test('no va si la matrícula vence antes de la visita', () => {
    expect(puedeIr(enfermera, { ...inyeccion, inicio: new Date('2027-01-13T08:00:00-03:00') })).toBe(false)
  })
  test('no va sin orden médica ni sin matrícula', () => {
    expect(puedeIr(enfermera, { ...inyeccion, ordenMedica: false })).toBe(false)
    expect(puedeIr(persona({ rol: 'enfermera' }), inyeccion)).toBe(false)
  })
  test('no va una cuidadora', () => {
    expect(puedeIr(persona({ matriculaHasta: '2028-01-01' }), inyeccion)).toBe(false)
  })
})

test('quienes pidieron no cruzarse no aparecen', () => {
  expect(puedeIr(persona({ noCruzar: true }), pide())).toBe(false)
})

test('las candidatas salen en el orden que puso la familia', () => {
  const circulo = [persona({ id: 'laura' }), persona({ id: 'bruno', rol: 'ayudante' }), persona({ id: 'marta' })]
  expect(candidatas(circulo, pide())).toEqual(['laura', 'marta'])
})
