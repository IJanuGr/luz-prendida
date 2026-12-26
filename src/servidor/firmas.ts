import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

export const firmar = (llave: string, texto: string): string => createHmac('sha256', llave).update(texto).digest('hex')

/** Compara sin dar pistas por lo que tarda. */
function iguales(a: string, b: string): boolean {
  const huella = (t: string) => createHash('sha256').update(t).digest()
  return timingSafeEqual(huella(a), huella(b))
}

/** La llave de cada cámara sale del secreto del servidor: no se guarda en la base. */
export const llaveDeCamara = (secreto: string, camara: string): string => firmar(secreto, `camara|${camara}`)

/** El pedido vale 5 minutos para cada lado. Repetirlo adentro de ese rato no hace nada nuevo. */
export function vieneDeLaCamara(
  secreto: string,
  p: { camara: string; momento: string; firma: string; cuerpo: string },
  ahora: Date,
): boolean {
  const cerca = Math.abs(ahora.getTime() / 1000 - Number(p.momento)) <= 300
  return cerca && iguales(p.firma, firmar(llaveDeCamara(secreto, p.camara), `${p.momento}.${p.cuerpo}`))
}

const firmaDeEnlace = (secreto: string, alarma: string, quien: string) => firmar(secreto, `enlace|${alarma}|${quien}`)

/** Un enlace por persona y por alarma. Quien lo tiene puede contestar, así que no se comparte. */
export const enlaceDe = (secreto: string, url: string, alarma: string, quien: string): string =>
  `${url}/a/${alarma}.${quien}.${firmaDeEnlace(secreto, alarma, quien)}`

export function abrirEnlace(secreto: string, ficha: string): { alarma: string; quien: string } | undefined {
  const [alarma, quien, firma] = ficha.split('.')
  if (!alarma || !quien || !firma || !iguales(firma, firmaDeEnlace(secreto, alarma, quien))) return
  return { alarma, quien }
}
