const dia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Argentina/Buenos_Aires',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** El día en Argentina, AAAA-MM-DD. A las 21 ya es el día siguiente en UTC. */
export const fechaArgentina = (d: Date): string => dia.format(d)

const hora = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const diaYMes = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: 'numeric',
  month: 'numeric',
})

/** "16:42". Si no fue hoy, "16:42 del 12/1". */
export const cuandoFue = (d: Date, ahora: Date): string =>
  fechaArgentina(d) === fechaArgentina(ahora) ? hora.format(d) : `${hora.format(d)} del ${diaYMes.format(d)}`
