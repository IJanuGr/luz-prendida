/* Lo que comparten las dos páginas: escapar texto, botones de opciones, mensajes para mandar y el día de hoy. */
import { WHATSAPP } from './contacto.js'
import { arranques, enPalabras } from './reglas.js'

/** @param {string} i */
export const $ = (i) => /** @type {HTMLElement} */ (document.getElementById(i))
/** @param {string} s */
export const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** El día en Argentina, esté donde esté quien abre la página. */
export const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())

/** @param {string} campo @param {string} elegido @param {string[][]} l */
export const opciones = (campo, elegido, l) =>
  `<div class="op" role="group">${l.map(([v, t]) => `<button type="button" data-k="${campo}" data-v="${v}" id="${campo}-${v}" aria-pressed="${elegido === v}">${t}</button>`).join('')}</div>`

/** @param {string} elegida @param {string[][]} [antes] @param {string[][]} [despues] */
export const elegirFecha = (elegida, antes = [], despues = []) =>
  `<select class="t" id="vacaciones" name="vacaciones" aria-label="Fecha de las vacaciones">${[...antes, ...arranques(hoy()).map((d) => [d, `Desde el ${enPalabras(d)}`]), ...despues]
    .map(([v, t]) => `<option value="${v}"${elegida === v ? ' selected' : ''}>${t}</option>`)
    .join('')}</select><p class="m" style="font-size:15px;margin-top:8px">Si su semana no arranca el lunes, empiezan su primer día de trabajo de esa semana.</p>`

export const ANTIGUEDAD = [['0', 'Menos de 6 meses'], ['14', 'Hasta 5 años'], ['21', 'De 5 a 10'], ['28', 'De 10 a 20'], ['35', 'Más de 20']]

/** @type {string[]} */
let textos = []
export const limpiarMensajes = () => (textos = [])
/** Un mensaje escrito, con botón de WhatsApp y de copiar. @param {string} texto */
export const mandar = (texto) => {
  const i = textos.push(texto) - 1
  return `<p class="msj" id="m${i}">${esc(texto)}</p><div class="dos"><a class="b" id="w${i}" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texto)}">Mandar por WhatsApp</a><button type="button" class="b s" data-copia="${i}" id="k${i}">Copiar</button></div>`
}

/** @param {HTMLElement} b */
export const copiar = (b) => {
  const i = Number(b.dataset.copia)
  const mal = () => {
    const r = document.createRange()
    r.selectNodeContents($('m' + i))
    getSelection()?.removeAllRanges()
    getSelection()?.addRange(r)
    b.textContent = 'Quedó marcado: copialo a mano'
  }
  try {
    navigator.clipboard.writeText(textos[i] ?? '').then(() => {
      b.textContent = 'Copiado'
      setTimeout(() => b.isConnected && (b.textContent = 'Copiar'), 2200)
    }, mal)
  } catch {
    mal()
  }
}

/**
 * Cómo contestar. Con número cargado, un botón que ya dice de dónde viene. Sin número, una palabra para quien pasó el enlace.
 * @param {string} boton
 * @param {string} mensaje
 * @param {string} palabra
 */
export const contacto = (boton, mensaje, palabra) =>
  WHATSAPP
    ? `<a class="b" id="hablar" target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}">${boton}</a>`
    : `<p style="margin-top:12px">Si te interesa, contestale <b>“${palabra}”</b> a quien te pasó este enlace.</p>`

/** @param {string} clave @param {unknown} datos */
export const guardar = (clave, datos) => {
  try {
    localStorage.setItem(clave, JSON.stringify(datos))
  } catch {}
}
/** @param {string} clave */
export const leer = (clave) => {
  try {
    return JSON.parse(localStorage.getItem(clave) ?? 'null')
  } catch {
    return null
  }
}
