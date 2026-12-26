import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { clipListo, pasarReloj, recibir, responder } from './alarmas.ts'
import type { Base } from './base.ts'
import { baseDePrueba, familia, POSTGRES, vaciar } from './pruebas.ts'
import { repartir, type Envio, type Mandar } from './repartir.ts'

const T0 = new Date('2027-01-12T19:42:00Z')
const seg = (s: number) => new Date(T0.getTime() + s * 1000)

let b: Base
let f: Awaited<ReturnType<typeof familia>>
let llegaron: Envio[]
beforeAll(async () => void (b = await baseDePrueba()))
beforeEach(async () => {
  await vaciar(b)
  f = await familia(b, T0)
  llegaron = []
  await recibir(b, f.camara, 'e1', T0, T0)
})
afterAll(() => b.cerrar())

const anda: Mandar = async (e) => void llegaron.push(e)
const falla: Mandar = () => Promise.reject(new Error('sin servicio'))
const reparte = (mandar: Mandar, s: number, limite?: number) =>
  repartir(b, { mandar, coordinacion: '5491100000099', enlace: (_, para) => `https://luz.example/${para}` }, seg(s), limite)
const alarma = async (): Promise<string> => (await b.query('select id from alarmas')).rows[0].id
const estados = async () => (await b.query('select tipo, estado from avisos order by creado, tipo')).rows

test('manda una vez, con nombre, hora y enlace', async () => {
  await reparte(anda, 0)
  await reparte(anda, 60)
  expect(llegaron).toEqual([
    {
      clave: expect.any(String),
      telefono: '5491100000001',
      texto: `Aviso de Elsa, 16:42. Abrilo ahora: https://luz.example/${f.daniela}`,
      llamar: true,
    },
  ])
})

test('dos repartos a la vez no mandan dos veces', async () => {
  await Promise.all([reparte(anda, 0), reparte(anda, 0), reparte(anda, 0)])
  expect(llegaron).toHaveLength(1)
})

// Con la base en memoria va todo en fila: esto solo prueba algo con un Postgres de verdad.
test.runIf(POSTGRES)('cuatro servidores repartiendo a la vez mandan cada mensaje una sola vez', async () => {
  await Promise.all(Array.from({ length: 10 }, () => b.query('select pg_sleep(0.05)')))
  await b.query('delete from avisos')
  for (let i = 0; i < 20; i++) {
    await b.query(
      `insert into avisos (persona_id, para, tipo, hora, creado, proximo)
       select $1, $2, 'camara_muda', $3, $3, $3 from generate_series(1, 30)`,
      [f.persona, f.daniela, T0],
    )
    await Promise.all([1, 2, 3, 4].map(() => reparte(anda, 0)))
  }
  expect(llegaron).toHaveLength(600)
  expect(new Set(llegaron.map((e) => e.clave)).size).toBe(600)
})

test('si falla, prueba a los 10, 20 y 40 segundos. Después se entera coordinación', async () => {
  let intentos = 0
  const cuenta: Mandar = () => (intentos++, falla({} as never, {} as never))
  const cuando: number[] = []
  for (let s = 0; s <= 100; s++) {
    const antes = intentos
    await reparte(cuenta, s)
    if (intentos > antes) cuando.push(s)
    if (s === 70) break
  }
  expect(cuando).toEqual([0, 10, 30, 70])
  expect(await estados()).toEqual([
    { tipo: 'suena', estado: 'fallo' },
    { tipo: 'no_llega', estado: 'pendiente' },
  ])
  await reparte(anda, 71)
  expect(llegaron).toMatchObject([
    { telefono: '5491100000099', texto: 'Coordinación: a Daniela no le llegan los mensajes. https://luz.example/coordinacion' },
  ])
})

test('a coordinación se le reintenta siempre', async () => {
  await b.query('delete from avisos')
  await pasarReloj(b, seg(8 * 60))
  await b.query("delete from avisos where para <> 'coordinacion'")
  for (let s = 480; s < 480 + 3600; s += 60) await reparte(falla, s)
  expect(await estados()).toEqual([{ tipo: 'nadie', estado: 'pendiente' }])
  // Después de días sin servicio tampoco se rompe la cuenta de la espera.
  await b.query('update avisos set intentos = 5000')
  await reparte(falla, 480 + 3900)
  await reparte(anda, 480 + 4200)
  expect(llegaron[0]!.texto).toBe('Coordinación: aviso de Elsa, 16:42. https://luz.example/coordinacion')
})

test('un envío colgado no frena a los demás, y se vuelve a probar', async () => {
  await b.query('update alarmas set estado = $1', [JSON.stringify({ paso: 'sonando', noPueden: [] })])
  await b.query(
    `insert into avisos (persona_id, alarma_id, para, tipo, hora, creado, proximo)
     select persona_id, alarma_id, $1, tipo, hora, creado, proximo from avisos`,
    [f.martin],
  )
  const cuelga: Mandar = (e, s) => (e.telefono.endsWith('1') ? new Promise(() => {}) : anda(e, s))
  await reparte(cuelga, 0, 20)
  expect(llegaron).toHaveLength(1)
  await reparte(anda, 10)
  expect(llegaron.map((e) => e.telefono)).toEqual(['5491100000002', '5491100000001'])
})

describe('lo que ya no hace falta no se manda', () => {
  test('si alguien la tomó, no suena más para nadie', async () => {
    await pasarReloj(b, seg(300))
    await responder(b, await alarma(), f.martin, 'la_tomo', seg(301))
    await reparte(anda, 302)
    expect(llegaron.map((e) => e.texto)).toEqual([`Martín se ocupa del aviso de las 16:42. https://luz.example/${f.daniela}`])
  })

  test('si se juntaron tres llamados para la misma persona, sale el último', async () => {
    await pasarReloj(b, seg(120))
    await pasarReloj(b, seg(300))
    await reparte(anda, 301)
    expect(llegaron.map((e) => e.telefono).sort()).toEqual(['5491100000001', '5491100000002'])
  })

  test('si dijo que no puede, no le suena', async () => {
    await responder(b, await alarma(), f.daniela, 'no_puedo', seg(1))
    await reparte(anda, 2)
    expect(llegaron.map((e) => e.telefono)).toEqual(['5491100000002'])
  })
})

test('si sacaron a esa persona de la lista, se entera coordinación en el acto', async () => {
  await b.query('delete from contactos where id = $1', [f.daniela])
  await reparte(anda, 0)
  await reparte(anda, 0)
  expect(llegaron.map((e) => e.texto)).toEqual([
    'Coordinación: hay un contacto al que no le llegan los mensajes. https://luz.example/coordinacion',
  ])
})

test('ningún mensaje cuenta qué pasó ni dónde', async () => {
  const id = await alarma()
  await pasarReloj(b, seg(480))
  await responder(b, id, f.daniela, 'la_tomo', seg(500))
  await recibir(b, f.camara, 'e2', seg(700), seg(700))
  await clipListo(b, f.camara, 'e2')
  await pasarReloj(b, seg(500 + 600))
  await reparte(anda, 1101)
  await responder(b, id, f.daniela, 'pide_ayuda', seg(1200))
  await responder(b, id, f.daniela, 'bien', seg(1201))
  await b.query('update camaras set muda_desde = ultimo_latido')
  await recibir(b, f.camara, 'e3', seg(1300), seg(1300))
  await reparte(anda, 1301)
  const textos = llegaron.map((e) => e.texto)
  expect(textos.length).toBeGreaterThan(8)
  for (const t of textos) {
    expect(t).not.toMatch(/ca[íy]|cocina|clip|video|raro|falsa|emergencia|undefined|null/i)
    expect(t.match(/Elsa|Daniela|Martín|Nélida/g)?.length ?? 0, t).toBeLessThanOrEqual(1)
    expect(t.match(/\d\d:\d\d/g)?.length ?? 0, t).toBeLessThanOrEqual(1)
  }
})

test('un aviso de otro día dice el día', async () => {
  await b.query("update avisos set hora = '2027-01-11T02:05:00Z'")
  await reparte(anda, 0)
  expect(llegaron[0]!.texto).toContain('Aviso de Elsa, 23:05 del 10/1.')
})
