import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { borrarClips, clipListo, latido, pasarReloj, recibir, responder, salud } from './alarmas.ts'
import type { Base } from './base.ts'
import { baseDePrueba, familia, POSTGRES, vaciar } from './pruebas.ts'

const T0 = new Date('2027-01-12T19:42:00Z')
const min = (m: number) => new Date(T0.getTime() + m * 60_000)

let b: Base
let f: Awaited<ReturnType<typeof familia>>
beforeAll(async () => void (b = await baseDePrueba()))
beforeEach(async () => {
  await vaciar(b)
  f = await familia(b, T0)
})
afterAll(() => b.cerrar())

const detecta = (evento: string, m: number, camara = f.camara) => recibir(b, camara, evento, min(m), min(m))
const avisos = async () =>
  (await b.query<{ para: string; tipo: string }>('select para, tipo from avisos order by creado, tipo, para')).rows
const alarmas = async () => (await b.query('select id, estado from alarmas order by empezo')).rows
const abierta = async () => (await b.query('select id from alarmas where abierta')).rows[0].id as string

describe('recibir', () => {
  test('una detección le suena a la primera', async () => {
    await detecta('e1', 0)
    expect(await avisos()).toEqual([{ para: f.daniela, tipo: 'suena' }])
  })

  test('el mismo aviso repetido no suena dos veces y devuelve lo mismo', async () => {
    const una = await detecta('e1', 0)
    expect(await detecta('e1', 1)).toEqual(una)
    expect(await avisos()).toHaveLength(1)
  })

  test('veinte avisos a la vez, de dos cámaras, son una sola alarma', async () => {
    await Promise.all(Array.from({ length: 20 }, (_, i) => detecta(`e${i}`, 0, i % 2 ? f.camara : f.otraCamara)))
    expect(await alarmas()).toHaveLength(1)
    expect(await avisos()).toHaveLength(1)
    expect((await b.query('select id from detecciones')).rows).toHaveLength(20)
  })

  test('después de cerrarla, otra detección abre una nueva', async () => {
    await detecta('e1', 0)
    await responder(b, await abierta(), f.daniela, 'bien', min(1))
    await detecta('e2', 2)
    expect(await alarmas()).toHaveLength(2)
  })

  test('si no se puede guardar el mensaje, tampoco queda la alarma, y el reintento suena', async () => {
    await b.query("alter table avisos add constraint roto check (tipo <> 'suena')")
    await expect(detecta('e1', 0)).rejects.toThrow()
    expect(await alarmas()).toEqual([])
    await b.query('alter table avisos drop constraint roto')
    await detecta('e1', 1)
    expect(await avisos()).toHaveLength(1)
  })

  test('sin contactos se entera coordinación', async () => {
    await b.query('delete from contactos')
    await detecta('e1', 0)
    expect(await avisos()).toEqual([{ para: 'coordinacion', tipo: 'sin_contactos' }])
  })
})

describe('responder', () => {
  test('si dos la toman a la vez, queda una y la otra se entera', async () => {
    await detecta('e1', 0)
    const id = await abierta()
    const r = await Promise.all([f.daniela, f.martin, f.nelida].map((q) => responder(b, id, q, 'la_tomo', min(6))))
    expect(r.filter((x) => x.error === undefined)).toHaveLength(1)
    expect(r.filter((x) => x.error === 'Ya se está ocupando otra persona')).toHaveLength(2)
  })

  test('las fechas del estado vuelven como fechas', async () => {
    await detecta('e1', 0)
    await responder(b, await abierta(), f.daniela, 'la_tomo', min(1))
    await pasarReloj(b, min(10.9))
    expect(await avisos()).toHaveLength(1)
    await pasarReloj(b, min(11))
    expect((await avisos()).slice(1)).toEqual([
      { para: f.daniela, tipo: 'sigue_abierta' },
      { para: 'coordinacion', tipo: 'sin_cerrar' },
    ])
  })
})

describe('el reloj', () => {
  test('dos relojes a la vez no repiten', async () => {
    await detecta('e1', 0)
    await Promise.all([pasarReloj(b, min(5)), pasarReloj(b, min(5)), pasarReloj(b, min(5))])
    expect(await avisos()).toHaveLength(3)
  })

  test('una alarma rota no frena a las demás, y se nota en la salud', async () => {
    await detecta('e1', 0)
    await pasarReloj(b, min(0))
    const otra = await familia(b, T0)
    await recibir(b, otra.camara, 'x', min(0), min(0))
    await b.query(`update alarmas set estado = '{"paso":"sonando"}' where persona_id = $1`, [f.persona])
    await expect(pasarReloj(b, min(3))).rejects.toThrow()
    expect(await avisos()).toHaveLength(3)
    expect(await salud(b, min(3))).toMatchObject({ bien: false, reloj: false })
  })
})

describe('la cámara muda', () => {
  const quietas = () => b.query('delete from camaras where id = $1', [f.otraCamara])
  const andando = async (hasta: number) => {
    for (let m = 0; m <= hasta; m++) await pasarReloj(b, min(m))
  }

  test('a los 30 minutos avisa una vez, y avisa cuando vuelve', async () => {
    await quietas()
    await andando(29)
    expect(await avisos()).toEqual([])
    await pasarReloj(b, min(30))
    await pasarReloj(b, min(31))
    expect(await avisos()).toEqual([{ para: f.daniela, tipo: 'camara_muda' }])
    await latido(b, f.camara, min(40))
    await latido(b, f.camara, min(45))
    expect((await avisos()).slice(1)).toEqual([{ para: f.daniela, tipo: 'camara_volvio' }])
  })

  test('si los que estuvimos apagados fuimos nosotros, no le echa la culpa a la cámara', async () => {
    await quietas()
    await pasarReloj(b, min(0))
    for (let m = 120; m < 150; m++) await pasarReloj(b, min(m))
    expect(await avisos()).toEqual([])
    await pasarReloj(b, min(150))
    expect(await avisos()).toHaveLength(1)
  })

  test('sin contactos, se entera coordinación', async () => {
    await quietas()
    await b.query('delete from contactos')
    await andando(30)
    expect(await avisos()).toEqual([{ para: 'coordinacion', tipo: 'camara_muda' }])
  })
})

describe('los clips', () => {
  test('se borran a los 7 días, y si el depósito falla queda para la próxima', async () => {
    const { clip } = await detecta('e1', 0)
    await clipListo(b, f.camara, 'e1')
    const borrados: string[][] = []
    const borrar = async (rutas: string[]) => void borrados.push(rutas)
    const dia = 24 * 60
    await borrarClips(b, borrar, min(7 * dia - 1))
    expect(borrados).toEqual([])
    await expect(borrarClips(b, () => Promise.reject(new Error('caído')), min(7 * dia))).rejects.toThrow('caído')
    await pasarReloj(b, min(8 * dia + 1))
    await b.query("update avisos set estado = 'entregado'")
    expect(await salud(b, min(8 * dia + 1))).toMatchObject({ bien: false, clips: false })
    await borrarClips(b, borrar, min(8 * dia + 1))
    await borrarClips(b, borrar, min(8 * dia + 1))
    expect(borrados).toEqual([[clip]])
    expect(await salud(b, min(8 * dia + 1))).toMatchObject({ bien: true })
  })
})

describe('la salud', () => {
  test('mal si el reloj nunca corrió, se paró, o hay un mensaje trabado', async () => {
    expect((await salud(b, T0)).bien).toBe(false)
    await pasarReloj(b, T0)
    expect((await salud(b, min(2))).bien).toBe(true)
    expect((await salud(b, min(2.1))).bien).toBe(false)
    await detecta('e1', 3)
    await pasarReloj(b, min(5.5))
    expect(await salud(b, min(5.5))).toMatchObject({ bien: false, reloj: true, trabados: 1 })
  })
})

// En memoria hay una sola conexión y todo va en fila: esto solo prueba algo con un Postgres de verdad.
describe.runIf(POSTGRES)('muchas veces a la vez', () => {
  const VECES = 30
  // Las conexiones ya abiertas, para que todos salgan juntos.
  beforeAll(async () => void (await Promise.all(Array.from({ length: 10 }, () => b.query('select pg_sleep(0.05)')))))

  test('dos cámaras avisan juntas: siempre una sola alarma y ningún error', async () => {
    for (let i = 0; i < VECES; i++) {
      await b.query('truncate alarmas cascade')
      await Promise.all([f.camara, f.otraCamara].map((c) => detecta(`v${i}`, 0, c)))
      expect(await alarmas()).toHaveLength(1)
      expect(await avisos()).toHaveLength(1)
    }
  })

  test('tres la toman juntos: siempre queda una persona', async () => {
    for (let i = 0; i < VECES; i++) {
      await b.query('truncate alarmas cascade')
      await detecta(`v${i}`, 0)
      const id = await abierta()
      const r = await Promise.all([f.daniela, f.martin, f.nelida].map((q) => responder(b, id, q, 'la_tomo', min(1))))
      expect(r.filter((x) => x.error === undefined)).toHaveLength(1)
    }
  })
})

describe('lo que la base no deja', () => {
  const camara = (lugar: string, permiso: string | null) =>
    b.query('insert into camaras (persona_id, lugar, permiso_desde) values ($1, $2, $3)', [f.persona, lugar, permiso])
  test('una cámara en el baño o en el dormitorio', async () => {
    await expect(camara('baño', '2027-01-02')).rejects.toThrow()
    await expect(camara('dormitorio', '2027-01-02')).rejects.toThrow()
  })
  test('una cámara sin el permiso de la persona', async () => {
    await expect(camara('cocina', null)).rejects.toThrow()
  })
  test('que alguien de afuera lea o escriba', async () => {
    await detecta('e1', 0)
    await b.transaccion(async (c) => {
      await c.query('create role afuera')
      await c.query('grant all on all tables in schema public to afuera')
      const { rows } = await c.query("select relname, relkind from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'")
      expect(rows.length).toBe(8)
      await c.query('set local role afuera')
      for (const t of rows) expect((await c.query(`select * from ${t.relname}`)).rows, t.relname).toEqual([])
      await c.query('reset role')
      await c.query('drop owned by afuera')
      await c.query('drop role afuera')
    })
  })
})
