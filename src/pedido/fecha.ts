const dia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Argentina/Buenos_Aires',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** El día en Argentina, AAAA-MM-DD. A las 21 ya es el día siguiente en UTC. */
export const fechaArgentina = (d: Date): string => dia.format(d)
