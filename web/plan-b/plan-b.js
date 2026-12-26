import { DIRECCION } from '../comun/contacto.js'
import { $, ANTIGUEDAD, contacto, copiar, elegirFecha, esc, guardar, hoy, leer, limpiarMensajes, mandar, opciones } from '../comun/pagina.js'
import { arranques, barra, ella, esFecha, luces, mensajesCuidadora, notaVacaciones, planVacio, resultado, tareas, textoFamilia } from '../comun/reglas.js'

let S = planVacio()
const familia = () => S.modo === 'fam'
const hayFechas = () => arranques(hoy()).length > 0

/** 0 vacía, 1 con nombre, 2 lista y con luz. @param {number} estado @param {string} texto */
const ventana = (estado, texto) =>
  `<div class="v" data-e="${estado}"><svg class="ven" data-e="${estado}" width="26" height="32" viewBox="0 0 32 40" aria-hidden="true"><rect class="in" x="1.5" y="1.5" width="29" height="37" rx="3"/><path d="M16 2v36M2 16h28" fill="none"/></svg><b>${esc(texto)}</b>${estado && familia() ? `<small>${estado === 2 ? 'Puede ir' : 'Le falta algo'}</small>` : ''}</div>`

const pintarCasa = () => {
  const l = luces(S)
  const nombres = familia() ? S.personas.map((p) => p.nombre) : [S.yo, S.colega, S.familiar]
  const vacios = familia() ? ['Primera', 'Segunda', 'Tercera'] : ['Vos', 'Tu colega', 'La familia']
  $('casa').innerHTML = nombres.map((n, i) => ventana(l[i] ?? 0, n.trim() || vacios[i] || '')).join('')
}

const pintarBarra = () => {
  const b = barra(S)
  $('barra').innerHTML = b ? `<div class="w"><span class="mini" aria-hidden="true">${b.luces.map((e) => `<i data-e="${e}"></i>`).join('')}</span><b>${b.texto}</b><a class="b" href="#res">${b.boton}</a></div>` : ''
}

const formFamilia = () => `
<section class="q"><h2><label for="cuidadora" style="all:unset">¿Quién cuida hoy a tu mamá o tu papá?</label></h2><input class="t" id="cuidadora" name="cuidadora" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="done" maxlength="30" placeholder="Su nombre" value="${esc(S.cuidadora)}"></section>
<section class="q"><h2>Mañana a las 8 avisa que no va. ¿Quién puede ir?</h2><p class="m">Familia, vecinos o una colega de ella. En el orden en que los llamarías.</p>${S.personas
  .map(
    (p, i) => `<div class="p"><input class="t" id="p${i}" name="p${i}" data-i="${i}" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="done" maxlength="30" aria-label="Persona ${i + 1}" placeholder="${['Primera persona', 'Segunda persona', 'Tercera persona'][i]}" value="${esc(p.nombre)}"><div class="op"><button type="button" data-i="${i}" data-f="seConocen" id="c${i}" aria-pressed="${p.seConocen}">Ya se conocen</button><button type="button" data-i="${i}" data-f="puede" id="s${i}" aria-pressed="${p.puede}">Puede un día de semana</button></div></div>`,
  )
  .join('')}</section>
<section class="q"><h2>¿Alguna de esas personas tiene llave?</h2>${opciones('llave', S.llave, [['si', 'Sí'], ['no', 'No']])}</section>
<section class="q"><h2>¿Está escrito cómo es su día?</h2><p class="m">Horarios, comida, remedios y a quién llamar.</p>${opciones('rutina', S.rutina, [['si', 'Sí'], ['no', 'No']])}</section>
${hayFechas() ? `<section class="q"><h2>¿Cuándo se toma vacaciones ${esc(ella(S))}?</h2>${elegirFecha(S.vacaciones, [['', 'Elegí'], ['no', 'Todavía no lo hablamos']], [['ya', 'Ya se las tomó']])}${esFecha(S.vacaciones) ? `<p style="font-weight:600;margin-top:16px">¿Cuánto hace que trabaja con ustedes?</p>${opciones('dias', S.dias, ANTIGUEDAD)}` : ''}</section>` : ''}
<section class="q"><h2>¿Está registrada en ARCA?</h2>${opciones('registrada', S.registrada, [['si', 'Sí'], ['no', 'No'], ['nose', 'No sé']])}</section>`

const formCuidadora = () => `
<section class="q"><h2>Para que te vayas tranquila</h2><p class="m">Te armamos el mensaje para la familia y el de tu colega. Vos los leés, los cambiás y los mandás.</p><label for="yo">Tu nombre</label><input class="t" id="yo" name="yo" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="done" maxlength="30" value="${esc(S.yo)}"><label for="colega">Una colega de confianza</label><input class="t" id="colega" name="colega" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="done" maxlength="30" value="${esc(S.colega)}"><label for="familiar">Con quién hablás de la familia</label><input class="t" id="familiar" name="familiar" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="done" maxlength="30" value="${esc(S.familiar)}"></section>
${hayFechas() ? `<section class="q"><h2>¿Cuándo te querés ir?</h2>${elegirFecha(S.vacaciones, [['', 'Elegí'], ['no', 'Todavía no lo hablamos']])}</section>` : ''}
<section class="q"><h2>¿Cuánto hace que trabajás con ellos?</h2>${opciones('dias', S.dias, ANTIGUEDAD)}</section>
<section class="q"><h2>¿Se cubrirían entre las dos?</h2><p class="m">Ella va cuando faltás vos, y vos cuando falta ella.</p>${opciones('mutuo', S.mutuo, [['si', 'Sí'], ['no', 'No, solo ella a mí']])}</section>`

const pintarForm = () => {
  $('form').innerHTML =
    `<div class="quien" role="group" aria-label="Quién sos"><button type="button" data-k="modo" data-v="fam" id="modo-fam" aria-pressed="${familia()}">Soy de la familia</button><button type="button" data-k="modo" data-v="cui" id="modo-cui" aria-pressed="${!familia()}">Trabajo cuidando</button></div>` +
    (familia() ? formFamilia() : formCuidadora())
}

const resFamilia = () => {
  const r = resultado(S)
  const t = tareas(S, hoy())
  const hayGente = S.personas.some((p) => p.nombre.trim())
  return `<h2>${esc(r.titulo)}</h2><p class="m" style="margin-top:8px">${esc(r.bajada)}</p>${
    hayGente
      ? `${t.length ? `<h3>Qué hacer, en orden</h3><ol>${t.map((x) => `<li><b>${esc(x.cuando)}</b><div><b>${esc(x.que)}</b><small>${esc(x.detalle)}</small></div></li>`).join('')}</ol>` : ''}<h3>Para el grupo de la familia</h3>${mandar(textoFamilia(S, hoy(), DIRECCION && DIRECCION + 'plan-b/'))}`
      : ''
  }${esFecha(S.vacaciones) ? `<h3>La nota para ${esc(ella(S))}</h3>${mandar(notaVacaciones(S, hoy()))}` : ''}`
}

const resCuidadora = () =>
  `<h2>Tus dos mensajes</h2><p class="m" style="margin-top:8px">${Number(S.dias) ? `Te corresponden ${S.dias} días corridos y pagos.` : 'Con menos de seis meses, te corresponde un día cada 20 trabajados.'} Se cobran antes de irte.</p>${mensajesCuidadora(S, hoy())
    .map((x) => `<h3>${x.para}</h3>${mandar(x.texto)}`)
    .join('')}`

const pintarTapa = () => {
  $('tit').textContent = familia() ? '¿Quién va si mañana ella falta?' : 'Andate de vacaciones tranquila'
  $('baj').textContent = familia()
    ? 'Un minuto. Cada persona lista prende una ventana, y te queda un plan para mandar al grupo de la familia.'
    : 'Un minuto. Te quedan dos mensajes listos: uno para la familia y otro para la colega que te cubre.'
  $('sigue').innerHTML = familia()
    ? `<h2>¿Te falta la segunda persona?</h2><p>Estamos armando una forma de que tu mamá o tu papá conozca a alguien antes de que haga falta. Todavía buscamos a las primeras familias.</p>${contacto('Quiero una segunda persona', 'Hola, armé el plan B y me falta una segunda persona.', 'segunda')}`
    : `<h2>¿No tenés a quién proponer?</h2><p>Estamos juntando cuidadoras que se cubren entre ellas, de a dos. Todavía recién empezamos.</p>${contacto('Quiero cubrirme de a dos', 'Hola, soy cuidadora y me interesa cubrirnos de a dos.', 'de a dos')}`
}

const pintarResultado = () => {
  pintarCasa()
  pintarBarra()
  limpiarMensajes()
  $('res').innerHTML = familia() ? resFamilia() : resCuidadora()
  guardar('planb', S)
}

const pintarTodo = () => {
  const foco = document.activeElement?.id
  pintarForm()
  pintarTapa()
  pintarResultado()
  if (foco) document.getElementById(foco)?.focus({ preventScroll: true })
}

/** @param {string} campo @param {string} valor */
const cambiar = (campo, valor) => {
  if (campo in S && campo !== 'personas') S = { ...S, [campo]: valor }
}

document.addEventListener('input', (e) => {
  const t = /** @type {HTMLInputElement} */ (e.target)
  const persona = S.personas[Number(t.dataset.i ?? -1)]
  if (persona) persona.nombre = t.value
  else cambiar(t.id, t.value)
  if (t.id === 'vacaciones') pintarTodo()
  else pintarResultado()
})

document.addEventListener('click', (e) => {
  const b = /** @type {HTMLElement} */ (e.target).closest('button')
  if (!b) return
  if (b.dataset.copia) return copiar(b)
  const persona = S.personas[Number(b.dataset.i ?? -1)]
  if (persona && b.dataset.f === 'seConocen') persona.seConocen = !persona.seConocen
  else if (persona && b.dataset.f === 'puede') persona.puede = !persona.puede
  else if (b.dataset.k) cambiar(b.dataset.k, b.dataset.v ?? '')
  else return
  pintarTodo()
  if (b.dataset.k === 'modo') scrollTo({ top: 0 })
})

const antes = leer('planb')
if (antes?.personas?.length === 3) S = { ...planVacio(), ...antes }
if (esFecha(S.vacaciones) && !arranques(hoy()).includes(S.vacaciones)) S.vacaciones = ''
if (location.hash === '#cuidadora') S.modo = 'cui'
pintarTodo()
/* La barra sirve mientras se completa. Cuando el resultado ya está a la vista, se corre. */
new IntersectionObserver(([x]) => $('barra').classList.toggle('fuera', !!x && (x.isIntersecting || x.boundingClientRect.top < 0))).observe($('res'))
