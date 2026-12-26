/* Reglas de las dos herramientas gratis. Funciones puras: el día de hoy entra siempre como 'AAAA-MM-DD'. */

/** @typedef {{ nombre: string, seConocen: boolean, puede: boolean }} Persona */
/**
 * @typedef {{
 *   modo: string, cuidadora: string, personas: Persona[], llave: string, rutina: string,
 *   vacaciones: string, registrada: string, yo: string, colega: string, familiar: string, dias: string, mutuo: string
 * }} Plan
 */
/** @typedef {{ cuando: string, que: string, detalle: string }} Tarea */

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/**
 * Lunes feriados dentro de la temporada. Si el lunes es feriado, las vacaciones arrancan el siguiente día hábil (art. 30).
 * Es un dato con fecha de vencimiento: hay que sumar los de cada año.
 * @type {Record<string, string>}
 */
export const LUNES_FERIADOS = { '2027-02-08': '2027-02-10' }

/** @returns {Plan} */
export const planVacio = () => ({
  modo: 'fam',
  cuidadora: '',
  personas: [0, 1, 2].map(() => ({ nombre: '', seConocen: false, puede: false })),
  llave: '',
  rutina: '',
  vacaciones: '',
  registrada: '',
  yo: '',
  colega: '',
  familiar: '',
  dias: '14',
  mutuo: '',
})

/** @param {string} dia */
const utc = (dia) => new Date(dia + 'T00:00:00Z')
/** @param {string} dia @param {number} n */
export const sumarDias = (dia, n) => new Date(utc(dia).getTime() + n * 864e5).toISOString().slice(0, 10)
/** @param {string} dia */
export const enPalabras = (dia) => `${DIAS[utc(dia).getUTCDay()]} ${utc(dia).getUTCDate()} de ${MESES[utc(dia).getUTCMonth()]}`
/** @param {string} dia */
const corta = (dia) => `${utc(dia).getUTCDate()}/${utc(dia).getUTCMonth() + 1}`
/** @param {string} s */
export const esFecha = (s) => /^\d{4}-\d\d-\d\d$/.test(s)

/** El aviso va con 20 días de anticipación (Ley 26.844, art. 31). @param {string} inicio */
export const avisarHasta = (inicio) => sumarDias(inicio, -20)

/**
 * Los días en que pueden arrancar: lunes entre el 1 de noviembre y el 30 de marzo (arts. 30 y 31).
 * @param {string} hoy
 */
export const arranques = (hoy) => {
  const anio = Number(hoy.slice(0, 4)) - (hoy.slice(5) > '03-30' ? 0 : 1)
  const abre = `${anio}-11-01`
  const cierra = `${anio + 1}-03-30`
  let dia = hoy < abre ? abre : sumarDias(hoy, 1)
  while (utc(dia).getUTCDay() !== 1) dia = sumarDias(dia, 1)
  /** @type {string[]} */
  const lista = []
  for (; dia <= cierra; dia = sumarDias(dia, 7)) lista.push(LUNES_FERIADOS[dia] ?? dia)
  return lista
}

/** @param {string[]} l */
const enumerar = (l) => l.join(', ').replace(/, ([^,]*)$/, ' y $1')
/** @param {Persona} p */
const con = (p) => p.nombre.trim()
/** @param {Persona} p */
export const lista = (p) => con(p) !== '' && p.seConocen && p.puede
/** @param {Plan} p */
const anotadas = (p) => p.personas.filter((x) => con(x))
/** @param {Plan} p */
export const ella = (p) => p.cuidadora.trim() || 'la cuidadora'

/** @param {Plan} p */
export const resultado = (p) => {
  const gente = anotadas(p)
  const listas = gente.filter(lista)
  const primera = listas[0]
  if (!gente.length) return { titulo: 'Empezá por la primera persona', bajada: 'Escribí un nombre arriba y mirá qué ventana se prende.' }
  if (primera && p.llave === 'no') return { titulo: 'Hay quién vaya, pero no puede entrar', bajada: 'Lo primero es la llave.' }
  if (!primera)
    return {
      titulo: 'Si mañana falta, hoy no hay nadie listo',
      bajada: `${gente.length > 1 ? 'Tenés nombres' : 'Tenés un nombre'}. Falta que se conozcan o confirmar los días.`,
    }
  if (listas.length === 1) return { titulo: `Todo depende de ${con(primera)}`, bajada: 'Si esa persona tampoco puede, vas vos.' }
  if (listas.length === 2) return { titulo: 'Tenés dos personas listas', bajada: 'Con una más es más fácil que alguna pueda.' }
  return { titulo: 'Tenés un plan B de verdad', bajada: 'Tres personas que ya se conocen y pueden un día de semana.' }
}

/** Qué ventana se prende: 0 vacía, 1 con nombre, 2 lista y con luz. @param {Plan} p @returns {number[]} */
export const luces = (p) =>
  p.modo === 'cui' ? [p.yo, p.colega, p.familiar].map((x) => (x.trim() ? 2 : 0)) : p.personas.map((x) => (lista(x) ? 2 : con(x) ? 1 : 0))

/** Lo que dice la barra fija de abajo. Nada, hasta que haya un nombre. @param {Plan} p */
export const barra = (p) => {
  const l = luces(p)
  if (!l.some((x) => x > 0)) return null
  if (p.modo === 'cui') return { luces: l, texto: 'Tus dos mensajes', boton: 'Verlos' }
  const listas = l.filter((x) => x === 2).length
  const texto = listas && p.llave === 'no' ? 'Falta la llave' : ['Nadie está listo todavía', 'Una persona lista', 'Dos personas listas', 'Tres personas listas'][listas]
  return { luces: l, texto: texto ?? '', boton: 'Ver el plan' }
}

/**
 * @param {Plan} p
 * @param {string} hoy
 * @returns {Tarea[]}
 */
export const tareas = (p, hoy) => {
  /** @type {(Tarea & { orden: number })[]} */
  const l = []
  /** @param {number} orden @param {string} cuando @param {string} que @param {string} detalle */
  const suma = (orden, cuando, que, detalle) => l.push({ orden, cuando, que, detalle })
  const gente = anotadas(p)
  const guarda = gente.find(lista) ?? gente[0]
  const sinConocer = gente.filter((x) => !x.seConocen).map(con)
  const sinDia = gente.filter((x) => !x.puede).map(con)

  if (p.llave === 'no') suma(1, 'Mañana', 'Hacé una copia de la llave', `Dejásela a ${guarda ? con(guarda) : 'alguien que viva cerca'}.`)
  if (sinConocer.length) suma(2, 'Esta semana', `Que se conozcan con ${enumerar(sinConocer)}`, 'Un mate de 40 minutos, con quien la cuida presente.')
  if (sinDia.length) suma(2, 'Esta semana', `Preguntá qué días puede${sinDia.length > 1 ? 'n' : ''} ${enumerar(sinDia)}`, 'Un sí en general no sirve un martes a las 8.')
  if (gente.length < 3) suma(2, 'Esta semana', `Pedile a ${ella(p)} que proponga a una colega`, 'Conoce el trabajo y sabe quién es de confianza.')
  if (p.rutina === 'no') suma(2, 'Esta semana', 'Escribí cómo es su día en una hoja', 'Horarios, comida, remedios y a quién llamar. Pegala en la heladera.')
  if (p.vacaciones === 'no') suma(2, 'Esta semana', `Preguntale a ${ella(p)} cuándo quiere irse`, 'Las vacaciones se dan hasta el 30 de marzo.')
  if (esFecha(p.vacaciones)) {
    const tope = avisarHasta(p.vacaciones)
    if (tope >= hoy) suma(3, `Hasta el ${corta(tope)}`, `Avisale a ${ella(p)}, por escrito`, `Se va el ${enPalabras(p.vacaciones)}, y se avisa 20 días antes. Abajo tenés la nota.`)
    else suma(0, 'Hoy', `Hablá con ${ella(p)} de la fecha`, `Para irse el ${enPalabras(p.vacaciones)} había que avisar hasta el ${enPalabras(tope)}. Escriban lo que acuerden.`)
  }
  if (p.registrada === 'no' || p.registrada === 'nose')
    suma(4, 'Este mes', p.registrada === 'no' ? `Registrá a ${ella(p)}` : `Fijate si ${ella(p)} está registrada`, 'Es obligatorio aunque vaya pocas horas.')
  return l.sort((a, b) => a.orden - b.orden).map(({ cuando, que, detalle }) => ({ cuando, que, detalle }))
}

/**
 * El mensaje para el grupo de la familia. Si la página tiene dirección propia, la lleva al final para que el que lo recibe arme el suyo.
 * @param {Plan} p
 * @param {string} hoy
 * @param {string} [enlace]
 */
export const textoFamilia = (p, hoy, enlace = '') => {
  const orden = anotadas(p).map((x, i) => `${i + 1}. ${con(x)}${lista(x) ? '' : x.seConocen ? ' (ver qué días puede)' : ' (falta que se conozcan)'}`)
  const falta = tareas(p, hoy)
  return [
    `*Plan B, por si ${ella(p)} falta*`,
    orden.length ? 'Llamamos en este orden:\n' + orden.join('\n') : 'Todavía no tenemos a nadie.',
    falta.length
      ? 'Lo que falta:\n' + falta.map((t) => `- ${t.que} (${t.cuando.toLowerCase()})`).join('\n') + '\n\n¿Quién se ocupa de cada cosa?'
      : 'No falta nada. Lo revisamos en tres meses.',
    ...(enlace ? [`Se arma acá, gratis: ${enlace}`] : []),
  ].join('\n\n')
}

/**
 * La nota con que la familia avisa la fecha. No nombra la ley ni reemplaza a un profesional: dice qué días, cuándo vuelve y cuándo se paga.
 * @param {{ cuidadora: string, dias: string, vacaciones: string }} p
 * @param {string} hoy
 */
export const notaVacaciones = (p, hoy) => {
  const dias = Number(p.dias)
  const nombre = p.cuidadora.trim()
  return [
    `${enPalabras(hoy)} de ${hoy.slice(0, 4)}`,
    `${nombre || 'Hola'}:`,
    `Te aviso que tus vacaciones empiezan el ${enPalabras(p.vacaciones)} de ${p.vacaciones.slice(0, 4)}.` +
      (dias
        ? ` Son ${dias} días corridos y volvés el ${enPalabras(sumarDias(p.vacaciones, dias))}.`
        : ' Como llevás menos de seis meses, te corresponde un día por cada 20 trabajados. Los contamos juntos.'),
    'Te las pago antes de que empiecen.',
    'Si necesitás otra fecha o partirlas en dos, avisame y lo vemos.',
    'Firma de quien emplea: ____________\nRecibí esta nota. Firma: ____________',
  ].join('\n\n')
}

/**
 * Los dos mensajes de la cuidadora: para la familia y para la colega.
 * @param {Plan} p
 * @param {string} hoy
 */
export const mensajesCuidadora = (p, hoy) => {
  const inicio = esFecha(p.vacaciones) ? p.vacaciones : ''
  const dias = Number(p.dias)
  const colega = p.colega.trim()
  const familiar = p.familiar.trim()
  const firma = p.yo.trim() ? [p.yo.trim()] : []
  const fecha = inicio
    ? `Me gustaría irme desde el ${enPalabras(inicio)}.` +
      (dias ? ` Por mi antigüedad son ${dias} días.` : '') +
      (avisarHasta(inicio) >= hoy ? ` Se avisa 20 días antes, así que habría que definirlo hasta el ${enPalabras(avisarHasta(inicio))}.` : '')
    : '¿Qué fecha te queda bien? Van hasta el 30 de marzo y se definen 20 días antes.'
  return [
    {
      para: 'Para la familia',
      texto: [
        `Hola${familiar ? ' ' + familiar : ''}, ¿cómo estás? Quería organizar mis vacaciones con tiempo, para que no te quedes sin nadie.`,
        fecha,
        `Para esos días pensé en ${colega || 'una colega'}, que es de mi confianza. ¿Te parece si viene una tarde, toman unos mates y se conocen antes?`,
        ...firma,
      ].join('\n\n'),
    },
    {
      para: 'Para tu colega',
      texto: [
        `Hola${colega ? ' ' + colega : ''}, ¿cómo andás? Me voy de vacaciones${inicio ? ' desde el ' + enPalabras(inicio) : ''} y pensé en vos para cubrirme. Yo te presento antes, con un mate.`,
        ...(p.mutuo === 'si' ? ['Y si querés, después te cubro yo a vos. Así ninguna de las dos se queda sin vacaciones.'] : []),
        '¿Podrías? Si no, no pasa nada, decime igual.',
        ...firma,
      ].join('\n\n'),
    },
  ]
}
