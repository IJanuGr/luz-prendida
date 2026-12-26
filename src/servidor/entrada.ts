import { readFileSync } from 'node:fs'
import {
  ACCIONES,
  anotarQueLoVio,
  clipListo,
  existeLaCamara,
  latido,
  mirar,
  recibir,
  responder,
  salud,
  type Accion,
} from './alarmas.ts'
import type { Base } from './base.ts'
import { abrirEnlace, vieneDeLaCamara } from './firmas.ts'
import { ESTILO, paginaDelAviso, paginaRota, paginaVencida, type Clip } from './pagina.ts'

/** Donde viven los clips. Nunca es público: se entra con una dirección que dura minutos. */
export interface Deposito {
  /** El sitio de donde sale el video. La página no carga nada de otro lado. */
  origen: string
  subir(ruta: string): Promise<string>
  ver(ruta: string): Promise<string>
  borrar(rutas: string[]): Promise<unknown>
}

export interface Piezas {
  base: Base
  deposito: Deposito
  secreto: string
  /** El teléfono de coordinación. */
  coordinacion: string
  ahora: () => Date
  /** Se llama cuando quedaron mensajes para mandar, así no esperan a la próxima vuelta. */
  hayAvisos: () => void
}

const estilos = readFileSync(new URL('../../web/comun/estilos.css', import.meta.url), 'utf8')
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

const json = (datos: unknown, status = 200) => Response.json(datos, { status, headers: { 'cache-control': 'no-store' } })
const css = (texto: string) =>
  new Response(texto, { headers: { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'max-age=3600' } })

export function crearEntrada(p: Piezas): (r: Request) => Promise<Response> {
  const html = (texto: string, status = 200) =>
    new Response(texto, {
      status,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'referrer-policy': 'no-referrer',
        'x-robots-tag': 'noindex',
        'x-content-type-options': 'nosniff',
        'content-security-policy': `default-src 'none'; style-src 'self'; media-src ${p.deposito.origen}; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
      },
    })

  async function camara(r: Request): Promise<Response> {
    const ahora = p.ahora()
    const cuerpo = await r.text()
    const id = r.headers.get('x-camara') ?? ''
    const pedido = { camara: id, momento: r.headers.get('x-momento') ?? '', firma: r.headers.get('x-firma') ?? '', cuerpo }
    if (!UUID.test(id) || !vieneDeLaCamara(p.secreto, pedido, ahora) || !(await existeLaCamara(p.base, id))) {
      return json({ error: 'Firma, hora o cámara incorrecta' }, 401)
    }

    let d: { tipo?: unknown; evento?: unknown; a?: unknown } | null
    try {
      d = JSON.parse(cuerpo)
    } catch {
      return json({ error: 'El cuerpo no es JSON' }, 400)
    }
    if (d?.tipo === 'latido') {
      await latido(p.base, id, ahora)
      p.hayAvisos()
      return json({ bien: true })
    }
    if (typeof d?.evento !== 'string' || d.evento === '' || d.evento.length > 200) {
      return json({ error: 'Falta "evento", el id que le puso la cámara' }, 400)
    }
    if (d.tipo === 'clip') {
      return (await clipListo(p.base, id, d.evento)) ? json({ bien: true }) : json({ error: 'No conocemos ese evento' }, 404)
    }
    if (d.tipo !== 'deteccion') return json({ error: '"tipo" tiene que ser deteccion, clip o latido' }, 400)

    // Una hora rota no es motivo para no avisar: vale la de llegada.
    const dicha = new Date(typeof d.a === 'string' ? d.a : NaN)
    const vista = dicha <= ahora ? dicha : ahora
    const { clip } = await recibir(p.base, id, d.evento, vista, ahora)
    p.hayAvisos()
    // El aviso ya salió. Si el depósito no anda, el puente repite el pedido y le damos la dirección después.
    const subir = await p.deposito.subir(clip).catch((e) => (console.error('Depósito:', e.message), null))
    return json({ subir })
  }

  async function aviso(r: Request, ficha: string, clip: string | null): Promise<Response> {
    const ahora = p.ahora()
    const quien = abrirEnlace(p.secreto, ficha)
    const vista = quien && (await mirar(p.base, quien.alarma, quien.quien, ahora))
    if (!vista) return html(paginaVencida(), 404)

    if (r.method === 'POST') {
      const accion = new URLSearchParams(await r.text()).get('accion') as Accion
      if (!ACCIONES.includes(accion)) return json({ error: 'No conocemos esa acción' }, 400)
      // Si llegó tarde, la página ya cuenta quién la tomó o quién la cerró.
      await responder(p.base, quien.alarma, quien.quien, accion, ahora)
      p.hayAvisos()
      return new Response(null, { status: 303, headers: { location: `/a/${ficha}`, 'cache-control': 'no-store' } })
    }

    const pedido = vista.veClip ? vista.detecciones.find((d) => d.id === clip && d.clip === 'listo') : undefined
    let video: Clip | undefined
    if (pedido) {
      const url = await p.deposito.ver(pedido.ruta).catch((e) => void console.error('Depósito:', e.message))
      if (url) await anotarQueLoVio(p.base, pedido.id, quien.quien, ahora)
      video = { url: url ?? undefined }
    }
    return html(paginaDelAviso(vista, quien.quien, p.coordinacion, video, ahora))
  }

  return async (r) => {
    const { pathname, searchParams } = new URL(r.url)
    try {
      if (r.method === 'POST' && pathname === '/camara') return await camara(r)
      if ((r.method === 'GET' || r.method === 'POST') && pathname.startsWith('/a/')) {
        return await aviso(r, pathname.slice(3), searchParams.get('clip'))
      }
      if (r.method === 'GET' && pathname === '/salud') {
        const s = await salud(p.base, p.ahora()).catch(() => ({ bien: false, base: false }))
        return json(s, s.bien ? 200 : 503)
      }
      if (r.method === 'GET' && pathname === '/estilos.css') return css(estilos)
      if (r.method === 'GET' && pathname === '/aviso.css') return css(ESTILO)
      return json({ error: 'No existe' }, 404)
    } catch (e) {
      console.error(`Falló ${r.method} ${pathname.split('/')[1]}:`, e)
      if (pathname.startsWith('/a/')) return html(paginaRota(), 500)
      return json({ error: 'Falló de nuestro lado. Repetí el pedido' }, 500)
    }
  }
}
