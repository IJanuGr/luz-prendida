import { $, ANTIGUEDAD, contacto, copiar, elegirFecha, esc, guardar, hoy, leer, limpiarMensajes, mandar, opciones } from '../comun/pagina.js'
import { arranques, avisarHasta, enPalabras, notaVacaciones, sumarDias } from '../comun/reglas.js'

const posibles = arranques(hoy())
/* La primera fecha que todavía se puede avisar a tiempo; si no queda ninguna, la última. */
let S = { cuidadora: '', dias: '14', vacaciones: posibles.find((d) => avisarHasta(d) >= hoy()) ?? posibles.at(-1) ?? '' }

const pintarForm = () => {
  $('form').innerHTML = posibles.length
    ? `<section class="q"><h2>¿Desde cuándo se va?</h2>${elegirFecha(S.vacaciones)}</section>
<section class="q"><h2><label for="cuidadora" style="all:unset">¿Cómo se llama?</label></h2><input class="t" id="cuidadora" name="cuidadora" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="done" maxlength="30" value="${esc(S.cuidadora)}"></section>
<section class="q"><h2>¿Cuánto hace que trabaja con ustedes?</h2>${opciones('dias', S.dias, ANTIGUEDAD)}</section>`
    : ''
}

const pintarResultado = () => {
  limpiarMensajes()
  if (!S.vacaciones) {
    $('fechas').innerHTML = ''
    $('res').innerHTML = '<h2>Por esta temporada ya no hay fechas</h2><p class="m" style="margin-top:8px">Se dan hasta el 30 de marzo. Desde el 31 podés preparar las de noviembre.</p>'
    return
  }
  const tope = avisarHasta(S.vacaciones)
  const dias = Number(S.dias)
  const atiempo = tope >= hoy()
  $('fechas').innerHTML = `<div><dt>${atiempo ? 'Avisale hasta el' : 'Había que avisar hasta el'}</dt><dd>${enPalabras(tope)}</dd></div><div><dt>${dias ? 'Vuelve el' : 'Se va el'}</dt><dd>${enPalabras(dias ? sumarDias(S.vacaciones, dias) : S.vacaciones)}</dd></div>`
  $('res').innerHTML = `<h2>${atiempo ? 'La nota está lista' : 'Para esa fecha no llegás'}</h2><p class="m" style="margin-top:8px">${
    atiempo ? 'Mandásela y pedile que te conteste. O imprimila y firmen las dos.' : 'Se avisa 20 días antes. Elegí otra fecha, o hablen y escriban lo que acuerden.'
  }</p>${mandar(notaVacaciones(S, hoy()))}`
  guardar('vacaciones', S)
}

$('sigue').innerHTML = `<h2>¿Buscás un reemplazo?</h2><p>Estamos armando una forma de que tu mamá o tu papá conozca a alguien antes de que haga falta. Todavía buscamos a las primeras familias.</p>${contacto('Necesito un reemplazo', 'Hola, ya avisé las vacaciones y necesito un reemplazo.', 'reemplazo')}`

document.addEventListener('input', (e) => {
  const t = /** @type {HTMLInputElement} */ (e.target)
  if (t.id !== 'cuidadora' && t.id !== 'vacaciones') return
  S = { ...S, [t.id]: t.value }
  pintarResultado()
})
document.addEventListener('click', (e) => {
  const b = /** @type {HTMLElement} */ (e.target).closest('button')
  if (b?.dataset.copia) return copiar(b)
  if (b?.dataset.k !== 'dias') return
  S = { ...S, dias: b.dataset.v ?? '14' }
  pintarForm()
  pintarResultado()
  $(b.id).focus({ preventScroll: true })
})

const antes = leer('vacaciones')
if (antes && posibles.includes(antes.vacaciones)) S = { ...S, ...antes }
pintarForm()
pintarResultado()
