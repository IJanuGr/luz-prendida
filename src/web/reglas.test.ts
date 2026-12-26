import { describe, expect, it } from 'vitest'
import {
  arranques,
  avisarHasta,
  barra,
  enPalabras,
  mensajesCuidadora,
  notaVacaciones,
  planVacio,
  resultado,
  tareas,
  textoFamilia,
} from '../../web/comun/reglas.js'

const hoy = '2026-12-25'
const laura = { nombre: 'Laura', seConocen: true, puede: true }
const martin = { nombre: 'Martín', seConocen: true, puede: false }
const nelida = { nombre: 'Nélida', seConocen: false, puede: true }
const nadie = { nombre: '', seConocen: false, puede: false }
const plan = (cambios = {}) => ({ ...planVacio(), ...cambios })
const esLunes = (d: string) => new Date(d + 'T00:00Z').getUTCDay() === 1

describe('fechas de vacaciones', () => {
  it('ofrece los lunes que quedan hasta el 30 de marzo', () => {
    const l = arranques(hoy)
    expect(l[0]).toBe('2026-12-28')
    expect(l.at(-1)).toBe('2027-03-29')
    expect(l.filter((d) => !esLunes(d))).toEqual(['2027-02-10'])
  })
  it('si el lunes es feriado, arrancan el siguiente día hábil', () => {
    expect(arranques(hoy)).toContain('2027-02-10')
    expect(arranques(hoy)).not.toContain('2027-02-08')
  })
  it('si hoy es lunes, el primero es el siguiente', () => {
    expect(arranques('2027-01-04')[0]).toBe('2027-01-11')
  })
  it('en julio muestra la temporada que viene', () => {
    expect(arranques('2027-07-10')[0]).toBe('2027-11-01')
  })
  it('el 30 de marzo ya no queda ninguno, y el 31 empieza a mirar la próxima', () => {
    expect(arranques('2027-03-30')).toEqual([])
    expect(arranques('2027-03-31')[0]).toBe('2027-11-01')
  })
  it('se avisa 20 días antes', () => {
    expect(avisarHasta('2027-02-01')).toBe('2027-01-12')
    expect(enPalabras('2027-01-12')).toBe('martes 12 de enero')
  })
})

describe('qué tan armado está el plan', () => {
  it('un nombre sin confirmar no alcanza', () => {
    expect(resultado(plan({ personas: [martin, nadie, nadie] })).titulo).toBe('Si mañana falta, hoy no hay nadie listo')
  })
  it('con una sola persona lista, lo dice', () => {
    expect(resultado(plan({ personas: [laura, martin, nadie] })).titulo).toBe('Todo depende de Laura')
  })
  it('sin llave no puede entrar, aunque haya gente', () => {
    expect(resultado(plan({ personas: [laura, laura, laura], llave: 'no' })).titulo).toBe('Hay quién vaya, pero no puede entrar')
  })
  it('un nombre hecho de espacios no cuenta', () => {
    expect(resultado(plan({ personas: [{ ...laura, nombre: '  ' }, nadie, nadie] })).titulo).toBe('Empezá por la primera persona')
  })
})

describe('la barra de abajo', () => {
  it('no aparece hasta que alguien escribe un nombre', () => {
    expect(barra(plan())).toBeNull()
    expect(barra(plan({ cuidadora: 'Marta' }))).toBeNull()
  })
  it('prende una luz por cada persona lista y lo dice corto', () => {
    expect(barra(plan({ personas: [laura, martin, nadie] }))).toEqual({ luces: [2, 1, 0], texto: 'Una persona lista', boton: 'Ver el plan' })
    expect(barra(plan({ personas: [martin, nadie, nadie] }))?.texto).toBe('Nadie está listo todavía')
    expect(barra(plan({ personas: [laura, laura, laura] }))?.texto).toBe('Tres personas listas')
  })
  it('avisa si nadie puede entrar', () => {
    expect(barra(plan({ personas: [laura, laura, nadie], llave: 'no' }))?.texto).toBe('Falta la llave')
  })
  it('a la cuidadora le ofrece sus mensajes', () => {
    expect(barra(plan({ modo: 'cui', yo: 'Marta', personas: [laura, laura, laura] }))).toEqual({ luces: [2, 0, 0], texto: 'Tus dos mensajes', boton: 'Verlos' })
  })
})

describe('tareas', () => {
  it('van en orden, y la llave es la primera', () => {
    const p = plan({ cuidadora: 'Marta', personas: [laura, martin, nelida], llave: 'no', rutina: 'no', vacaciones: '2027-02-01', registrada: 'nose' })
    const t = tareas(p, hoy)
    expect(t.map((x) => x.cuando)).toEqual(['Mañana', 'Esta semana', 'Esta semana', 'Esta semana', 'Hasta el 12/1', 'Este mes'])
    expect(t[0]?.detalle).toBe('Dejásela a Laura.')
  })
  it('si ya pasó la fecha para avisar, lo dice y va primero', () => {
    const t = tareas(plan({ cuidadora: 'Marta', personas: [laura, laura, laura], vacaciones: '2027-01-04' }), hoy)
    expect(t[0]).toMatchObject({ cuando: 'Hoy', que: 'Hablá con Marta de la fecha' })
  })
  it('el último día para avisar todavía sirve', () => {
    const t = tareas(plan({ personas: [laura, laura, laura], vacaciones: '2027-01-18' }), '2026-12-29')
    expect(t[0]?.cuando).toBe('Hasta el 29/12')
  })
  it('con todo resuelto no inventa nada', () => {
    const p = plan({ cuidadora: 'Marta', personas: [laura, laura, laura], llave: 'si', rutina: 'si', vacaciones: 'ya', registrada: 'si' })
    expect(tareas(p, hoy)).toEqual([])
    expect(textoFamilia(p, hoy)).toContain('No falta nada')
  })
})

describe('mensaje para los hermanos', () => {
  const p = plan({ cuidadora: 'Marta', personas: [laura, martin, nelida] })
  it('ordena a quién llamar y dice qué falta de cada uno', () => {
    expect(textoFamilia(p, hoy)).toContain('1. Laura\n2. Martín (ver qué días puede)\n3. Nélida (falta que se conozcan)')
  })
  it('lleva el enlace solo si la página tiene dirección propia', () => {
    expect(textoFamilia(p, hoy)).not.toContain('http')
    expect(textoFamilia(p, hoy, 'https://ejemplo.com.ar/')).toMatch(/Se arma acá, gratis: https:\/\/ejemplo\.com\.ar\/$/)
  })
})

describe('nota para avisar las vacaciones', () => {
  it('dice cuándo empieza, cuántos días son y cuándo vuelve', () => {
    const n = notaVacaciones({ cuidadora: 'Marta', dias: '14', vacaciones: '2027-02-01' }, hoy)
    expect(n).toContain('viernes 25 de diciembre de 2026')
    expect(n).toContain('empiezan el lunes 1 de febrero de 2027. Son 14 días corridos y volvés el lunes 15 de febrero.')
    expect(n).toContain('Te las pago antes de que empiecen.')
  })
  it('con menos de seis meses no inventa la cantidad', () => {
    const n = notaVacaciones({ cuidadora: '', dias: '0', vacaciones: '2027-02-01' }, hoy)
    expect(n).toContain('un día por cada 20 trabajados')
    expect(n).not.toContain('volvés')
  })
})

describe('mensajes de la cuidadora', () => {
  it('llevan la fecha, los días y el límite para avisar', () => {
    const [familia, colega] = mensajesCuidadora(plan({ yo: 'Marta', colega: 'Rosa', familiar: 'Daniela', vacaciones: '2027-02-01', dias: '14', mutuo: 'si' }), hoy)
    expect(familia?.texto).toContain('desde el lunes 1 de febrero. Por mi antigüedad son 14 días.')
    expect(familia?.texto).toContain('hasta el martes 12 de enero')
    expect(colega?.texto).toContain('después te cubro yo a vos')
  })
  it('si no se cubren entre las dos, no lo ofrece', () => {
    const [, colega] = mensajesCuidadora(plan({ mutuo: 'no' }), hoy)
    expect(colega?.texto).not.toContain('te cubro yo a vos')
  })
  it('si ya venció el aviso, no pide definirlo en el pasado', () => {
    const [familia] = mensajesCuidadora(plan({ vacaciones: '2027-01-04' }), hoy)
    expect(familia?.texto).not.toContain('habría que definirlo hasta')
  })
})
