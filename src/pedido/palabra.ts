import { createHmac } from 'node:crypto'
import { fechaArgentina } from './fecha.ts'

// Cortas, conocidas y distintas al oído: se dicen a través de una puerta.
const PALABRAS =
  'limón mesa jardín plaza guitarra zapato ventana tomate paraguas domingo tortuga cuchara violeta escalera pájaro reloj naranja farol caballo botella montaña lápiz tambor camisa durazno puente estrella canasta martillo bufanda azúcar barco campana pizarra manteca sombrero jazmín moneda hormiga colchón frutilla antena cebolla tijera molino bandera almendra pelota espejo zanahoria cometa tetera corbata girasol sandía cuaderno trompeta delantal helado ladrillo abeja vereda mandarina panadero'.split(' ')

export function palabraDelDia(secreto: string, personaId: string, inicio: Date): string {
  if (!secreto) throw new Error('Falta el secreto para armar la palabra del día')
  const firma = createHmac('sha256', secreto).update(`${personaId}|${fechaArgentina(inicio)}`).digest()
  return PALABRAS[firma.readUInt32BE(0) % PALABRAS.length]!
}

const limpia = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

export const mismaPalabra = (dicha: string, correcta: string): boolean => limpia(dicha) === limpia(correcta)
