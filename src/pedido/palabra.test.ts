import { expect, test } from 'vitest'
import { palabraDelDia } from './palabra.ts'

const secreto = 'solo-para-pruebas'
const a = (hora: string) => new Date(`${hora}-03:00`)

test('a la noche sigue siendo la palabra de ese día, aunque en UTC ya sea mañana', () => {
  expect(palabraDelDia(secreto, 'elsa', a('2027-01-12T23:59:00'))).toBe(palabraDelDia(secreto, 'elsa', a('2027-01-12T00:00:00')))
})

test('cambia con el día y con la persona', () => {
  const dias = Array.from({ length: 30 }, (_, i) => palabraDelDia(secreto, 'elsa', new Date(a('2027-01-01T12:00:00').getTime() + i * 86_400_000)))
  expect(new Set(dias).size).toBeGreaterThan(15)
  const casas = Array.from({ length: 30 }, (_, i) => palabraDelDia(secreto, `casa-${i}`, a('2027-01-12T12:00:00')))
  expect(new Set(casas).size).toBeGreaterThan(15)
})

test('con otro secreto sale otra lista de palabras', () => {
  const de = (s: string) => Array.from({ length: 10 }, (_, i) => palabraDelDia(s, `casa-${i}`, a('2027-01-12T12:00:00'))).join()
  expect(de('uno')).not.toBe(de('dos'))
})

test('sin secreto no hay palabra', () => {
  expect(() => palabraDelDia('', 'elsa', a('2027-01-12T12:00:00'))).toThrow('Falta el secreto')
})

test('en un turno que cruza la medianoche vale la palabra del día en que empieza', () => {
  const empieza = a('2027-01-12T23:50:00')
  expect(palabraDelDia(secreto, 'elsa', empieza)).toBe(palabraDelDia(secreto, 'elsa', a('2027-01-12T09:00:00')))
})
