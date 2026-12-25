import { expect, test } from 'vitest'
import { cuenta } from './plata.ts'

const tarifa = { minimoHora: 4522.71, cargoPorPedido: 1000 }
const turno = { horas: 4, valorHora: 6000, traslado: 0, conAbono: true }

test('con abono, la familia paga solo lo de ella', () => {
  expect(cuenta(turno, tarifa)).toEqual({ paraElla: 24000, nuestro: 0, total: 24000 })
})

test('sin abono se suma el cargo, separado de lo de ella', () => {
  expect(cuenta({ ...turno, conAbono: false }, tarifa)).toEqual({ paraElla: 24000, nuestro: 1000, total: 25000 })
})

test('el traslado es para ella', () => {
  expect(cuenta({ ...turno, traslado: 1800 }, tarifa)).toEqual({ paraElla: 25800, nuestro: 0, total: 25800 })
})

test('por media hora no quedan centavos sueltos', () => {
  expect(cuenta({ ...turno, horas: 2.5, valorHora: 4522.71 }, tarifa).paraElla).toBe(11306.78)
})

test('no se puede ofrecer menos que el mínimo legal', () => {
  expect(() => cuenta({ ...turno, valorHora: 4522.7 }, tarifa)).toThrow('4522.71')
})

test.each([0, -1, Number.NaN])('%s horas no es un turno', (horas) => {
  expect(() => cuenta({ ...turno, horas }, tarifa)).toThrow('horas')
})

test('el traslado no puede ser negativo', () => {
  expect(() => cuenta({ ...turno, traslado: -5 }, tarifa)).toThrow('traslado')
})
