import { describe, expect, test } from 'vitest'
import { ronda, ventanas } from './rondas.ts'

const pedidoA = new Date('2027-01-12T13:00:00-03:00')
const dentroDe = (horas: number) => new Date(pedidoA.getTime() + horas * 3_600_000)
const circulo = ['laura', 'silvia', 'marta']

describe('pedido para ahora', () => {
  const v = ventanas(pedidoA, dentroDe(4))
  test('al principio se le avisa solo a la primera', () => {
    expect(ronda(0, v, circulo, [])).toEqual({ avisadas: ['laura'], coordinacion: false, familia: false })
    expect(ronda(2, v, circulo, []).avisadas).toEqual(['laura'])
  })
  test('a los 3 minutos se les avisa a todas', () => {
    expect(ronda(3, v, circulo, []).avisadas).toEqual(circulo)
  })
  test('si la primera dice que no, se pasa a todas en el momento', () => {
    expect(ronda(1, v, circulo, ['laura']).avisadas).toEqual(['silvia', 'marta'])
  })
  test('a los 15 minutos entra coordinación y a los 30 se entera la familia', () => {
    expect(ronda(14, v, circulo, [])).toMatchObject({ coordinacion: false, familia: false })
    expect(ronda(15, v, circulo, [])).toMatchObject({ coordinacion: true, familia: false })
    expect(ronda(30, v, circulo, [])).toMatchObject({ coordinacion: true, familia: true })
  })
})

describe('pedido programado', () => {
  const v = ventanas(pedidoA, dentroDe(48))
  test('la primera tiene 2 horas para ella sola', () => {
    expect(ronda(119, v, circulo, []).avisadas).toEqual(['laura'])
    expect(ronda(120, v, circulo, []).avisadas).toEqual(circulo)
  })
  test('coordinación entra a las 8 horas y la familia se entera a las 24', () => {
    expect(ronda(479, v, circulo, []).coordinacion).toBe(false)
    expect(ronda(480, v, circulo, [])).toMatchObject({ coordinacion: true, familia: false })
    expect(ronda(1440, v, circulo, []).familia).toBe(true)
  })
})

test('hasta 6 horas antes cuenta como ahora; un minuto más ya es programado', () => {
  expect(ventanas(pedidoA, dentroDe(6)).todas).toBe(3)
  expect(ventanas(pedidoA, new Date(dentroDe(6).getTime() + 60_000)).todas).toBe(15)
})

test('un programado para mañana temprano no espera más de lo que falta', () => {
  const v = ventanas(pedidoA, dentroDe(12))
  expect(v.familia).toBeLessThanOrEqual(12 * 60 / 2)
  expect(v.coordinacion).toBeLessThan(v.familia)
  expect(v.todas).toBeLessThan(v.coordinacion)
})

test('si no hay a quién avisar, coordinación y la familia lo saben ya', () => {
  const v = ventanas(pedidoA, dentroDe(4))
  expect(ronda(0, v, [], [])).toEqual({ avisadas: [], coordinacion: true, familia: true })
  expect(ronda(1, v, ['laura'], ['laura'])).toEqual({ avisadas: [], coordinacion: true, familia: true })
})
