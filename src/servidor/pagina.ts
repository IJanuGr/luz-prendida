import { COORDINACION } from '../alarma/avanzar.ts'
import { cuandoFue } from '../pedido/fecha.ts'
import type { Accion, Vista } from './alarmas.ts'

const LETRAS: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const e = (t: string) => t.replace(/[&<>"']/g, (c) => LETRAS[c]!)

const LUGARES: Record<string, string> = {
  cocina: 'en la cocina',
  living: 'en el living',
  comedor: 'en el comedor',
  pasillo: 'en el pasillo',
  entrada: 'en la entrada',
}

const marco = (titulo: string, cuerpo: string, refresca = false) => `<!DOCTYPE html>
<html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(titulo)}</title>${refresca ? '<meta http-equiv="refresh" content="20">' : ''}
<link rel="stylesheet" href="/estilos.css"><link rel="stylesheet" href="/aviso.css"></head>
<body><main class="w aviso"><h1>${e(titulo)}</h1>${cuerpo}</main></body></html>`

export const paginaVencida = () =>
  marco('Este enlace ya no sirve', '<p class="q">Venció, o ya no estás en la lista de contactos. Si te preocupa, llamá directo.</p>')

export const paginaRota = () =>
  marco('No pudimos abrir el aviso', '<p class="q">Es un problema nuestro. Llamá directo y volvé a probar en un minuto.</p>', true)

const boton = (accion: Accion, dice: string, lleno = false) =>
  `<button class="b${lleno ? '' : ' s'}" name="accion" value="${accion}">${dice}</button>`
const llamar = (telefono: string, dice: string) => `<a class="b s" href="tel:+${telefono}">${e(dice)}</a>`

export interface Clip {
  /** `undefined` si el depósito no contestó. */
  url?: string
}

export function paginaDelAviso(v: Vista, quien: string, coordinacion: string, clip: Clip | undefined, ahora: Date): string {
  const { estado } = v
  const cuando = (d: Date) => cuandoFue(d, ahora)
  const esMia = estado.quien === quien
  const abierta = estado.paso !== 'cerrada'
  const conClip = v.veClip ? v.detecciones.findLast((d) => d.clip === 'listo') : undefined
  const primera = v.detecciones.at(-1)
  const faltaMirar = conClip !== undefined && !clip && abierta && !esMia

  const situacion = {
    sonando: estado.noPueden.includes(quien)
      ? 'Dijiste que no podés. Le avisamos a otra persona.'
      : 'Todavía no se está ocupando nadie. Seguimos llamando hasta que alguien toque “Yo me ocupo”.',
    tomada: esMia
      ? `Te estás ocupando desde las ${cuando(estado.tomadaA!)}. Cuando sepas cómo está, cerrá el aviso.`
      : `${v.quien} se está ocupando desde las ${cuando(estado.tomadaA ?? estado.empezo)}.`,
    cerrada: `${esMia ? 'Lo cerraste vos' : `Lo cerró ${v.quien}`}: ${estado.como === 'bien' ? `${v.persona} está bien` : 'fue una falsa alarma'}.`,
  }[estado.paso]

  const video = !clip
    ? ''
    : clip.url
      ? `<video controls autoplay muted playsinline src="${e(clip.url)}"></video>`
      : '<p class="q">No pudimos abrir el clip. Probá de nuevo en un rato, o llamá.</p>'

  const lista = v.detecciones
    .map((d) => {
      const ver = !v.veClip
        ? ''
        : { esperando: 'El clip todavía no llegó', borrado: 'El clip ya se borró', listo: `<a href="?clip=${d.id}">Ver el clip</a>` }[d.clip]
      return `<li><b>${cuando(d.vista_a)}, ${LUGARES[d.lugar]}</b>${ver && `<br><span class="m">${ver}</span>`}</li>`
    })
    .join('')

  const puedeTomar = abierta && estado.paso === 'sonando'
  const principal = faltaMirar
    ? `<a class="b" href="?clip=${conClip.id}">Ver qué pasó</a>`
    : esMia && abierta
      ? boton('bien', `${e(v.persona)} está bien: cerrar el aviso`, true)
      : puedeTomar
        ? boton('la_tomo', 'Yo me ocupo', true)
        : ''
  const otras = [
    faltaMirar && puedeTomar && boton('la_tomo', 'Yo me ocupo'),
    !esMia && boton('bien', `${e(v.persona)} está bien: cerrar el aviso`),
    boton('falsa_alarma', 'Fue una falsa alarma: cerrarlo'),
    quien !== COORDINACION && !estado.coordinacion.includes('pidio_ayuda') && boton('pide_ayuda', 'Necesito ayuda de coordinación'),
    esMia && boton('no_puedo', 'No puedo seguir: que avise a otro'),
    puedeTomar && quien !== COORDINACION && !estado.noPueden.includes(quien) && boton('no_puedo', 'No puedo'),
  ].filter(Boolean)
  const acciones = !abierta
    ? ''
    : `<form method="post" class="dos">${principal}
        <a class="b rojo" href="tel:${v.emergencias}">Llamar a emergencias: ${v.emergencias}</a>
        <div class="dos otras">${otras.join('')}</div></form>`

  const gente =
    quien !== COORDINACION
      ? ''
      : `<section class="q"><h2>A quién llamar</h2><div class="dos">${v.contactos
          .map((c) => llamar(c.telefono, c.nombre) + (estado.noPueden.includes(c.id) ? '<p class="m">Dijo que no puede</p>' : ''))
          .join('')}</div></section>`

  return marco(
    `Aviso en lo de ${v.persona}`,
    `<p class="cuando">${primera ? `${cuando(primera.vista_a)}, ${LUGARES[primera.lugar]}` : ''}</p>
    <p class="q" role="status">${e(situacion)}</p>
    ${video}
    ${acciones}
    ${estado.coordinacion.length > 0 && quien !== COORDINACION && abierta ? `<section class="q"><p>Le avisamos a coordinación.</p>${llamar(coordinacion, 'Llamar a coordinación')}</section>` : ''}
    ${gente}
    <section class="q"><h2>Qué vio la cámara</h2><ul>${lista}</ul>${v.veClip ? '' : `<p class="m">El clip lo ve solo quien ${e(v.persona)} eligió.</p>`}</section>
    <p class="m">La cámara se puede equivocar. Ante la duda, llamá. Este enlace es tuyo: no lo reenvíes.</p>`,
    abierta && !clip,
  )
}

export const ESTILO = `main.aviso{padding:28px 12px calc(40px + env(safe-area-inset-bottom));display:grid;gap:12px}
.aviso h1{font-size:27px;padding:0 4px}.cuando{font-size:19px;padding:0 4px;margin-top:-8px;font-variant-numeric:tabular-nums}.otras{margin-top:14px}.aviso .q{margin:0}.aviso .q .b{margin-top:12px}.aviso>.m{padding:4px;font-size:15px}
.aviso ul{list-style:none;margin-top:8px}.aviso li{padding:12px 0;border-top:1px solid var(--line);font-variant-numeric:tabular-nums}.aviso li a{color:var(--pri);display:inline-block;padding:10px 0}
.aviso video{width:100%;border-radius:18px;background:#101014;aspect-ratio:16/9}
.rojo{background:#b3261e;color:#fff}`
