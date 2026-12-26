import { createServer, type IncomingMessage, type Server } from 'node:http'
import { borrarClips, pasarReloj } from './alarmas.ts'
import type { Base } from './base.ts'
import { crearEntrada, type Deposito } from './entrada.ts'
import { enlaceDe } from './firmas.ts'
import { repartir, type Mandar } from './repartir.ts'

const VUELTA = 5_000
/** Un aviso de cámara pesa menos de 1 KB. El video va directo al depósito. */
const TOPE = 16_384

export interface Partes {
  base: Base
  deposito: Deposito
  mandar: Mandar
  secreto: string
  /** Con qué dirección se abre desde un teléfono, sin barra al final. */
  url: string
  coordinacion: string
  puerto: number
  ahora: () => Date
}

async function leerCuerpo(r: IncomingMessage): Promise<Buffer | undefined> {
  const partes: Buffer[] = []
  let largo = 0
  for await (const parte of r) {
    largo += parte.length
    if (largo > TOPE) return
    partes.push(parte)
  }
  return Buffer.concat(partes)
}

/** Abre la puerta y pone a andar el reloj. Devuelve cómo apagarlo sin cortar nada por la mitad. */
export async function prender(p: Partes): Promise<{ puerto: number; apagar: () => Promise<void> }> {
  const datos = { mandar: p.mandar, coordinacion: p.coordinacion, enlace: (a: string, q: string) => enlaceDe(p.secreto, p.url, a, q) }
  const contar = (que: string) => (e: unknown) => console.error(`${que}:`, e)
  const reparto = () => repartir(p.base, datos, p.ahora()).catch(contar('No se pudo repartir'))

  const enCurso = new Set<Promise<void>>()
  const seguir = (tarea: Promise<void>) => {
    enCurso.add(tarea)
    void tarea.finally(() => enCurso.delete(tarea))
  }
  const entrada = crearEntrada({ ...p, hayAvisos: () => seguir(reparto()) })

  const http: Server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (req, res) => {
    try {
      const cuerpo = req.method === 'POST' ? await leerCuerpo(req) : undefined
      if (req.method === 'POST' && !cuerpo) return void res.writeHead(413, { connection: 'close' }).end()
      const pedido = new Request(new URL(req.url ?? '/', 'http://aca'), {
        method: req.method,
        headers: req.headers as Record<string, string>,
        body: cuerpo as BodyInit | undefined,
      })
      const r = await entrada(pedido)
      res.writeHead(r.status, Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer()))
    } catch {
      if (!res.headersSent) res.writeHead(400)
      res.end()
    }
  })
  await new Promise<void>((listo, mal) => http.once('error', mal).listen(p.puerto, listo))

  let apagado = false
  let espera: NodeJS.Timeout | undefined
  const vuelta = async () => {
    await pasarReloj(p.base, p.ahora()).catch(contar('El reloj no terminó la vuelta'))
    await reparto()
    await borrarClips(p.base, p.deposito.borrar, p.ahora()).catch(contar('No se pudieron borrar clips'))
    if (!apagado) espera = setTimeout(() => seguir(vuelta()), VUELTA)
  }
  seguir(vuelta())

  return {
    puerto: (http.address() as { port: number }).port,
    async apagar() {
      apagado = true
      clearTimeout(espera)
      await new Promise((listo) => (http.close(listo), http.closeIdleConnections()))
      await Promise.all(enCurso)
      await p.base.cerrar()
    },
  }
}
