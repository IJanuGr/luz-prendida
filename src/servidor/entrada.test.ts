import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import type { Base } from './base.ts'
import { crearEntrada, type Deposito } from './entrada.ts'
import { enlaceDe, firmar, llaveDeCamara } from './firmas.ts'
import { baseDePrueba, familia, vaciar } from './pruebas.ts'

const T0 = new Date('2027-01-12T19:42:00Z')
const SECRETO = 'un-secreto-de-prueba-que-no-se-usa-en-ningun-lado'
const URL_BASE = 'https://luz.example'

let b: Base
let f: Awaited<ReturnType<typeof familia>>
let ahora: Date
let empujones: number
let andaElDeposito: boolean
const deposito: Deposito = {
  origen: 'https://clips.example',
  subir: async (ruta) => (andaElDeposito ? `https://clips.example/subir/${ruta}` : Promise.reject(new Error('caído'))),
  ver: async (ruta) => (andaElDeposito ? `https://clips.example/ver/${ruta}?a=1&b=2` : Promise.reject(new Error('caído'))),
  borrar: async () => {},
}
let entrada: (r: Request) => Promise<Response>

beforeAll(async () => void (b = await baseDePrueba()))
beforeEach(async () => {
  await vaciar(b)
  f = await familia(b, T0)
  ahora = T0
  empujones = 0
  andaElDeposito = true
  entrada = crearEntrada({
    base: b,
    deposito,
    secreto: SECRETO,
    coordinacion: '5491100000099',
    ahora: () => ahora,
    hayAvisos: () => void empujones++,
  })
})
afterAll(() => b.cerrar())

function camara(cuerpo: unknown, cambio: { camara?: string; momento?: number; firma?: string; texto?: string } = {}) {
  const id = cambio.camara ?? f.camara
  const momento = String(cambio.momento ?? Math.floor(ahora.getTime() / 1000))
  const texto = JSON.stringify(cuerpo)
  const firma = cambio.firma ?? firmar(llaveDeCamara(SECRETO, id), `${momento}.${texto}`)
  return entrada(
    new Request(`${URL_BASE}/camara`, {
      method: 'POST',
      headers: { 'x-camara': id, 'x-momento': momento, 'x-firma': firma },
      body: cambio.texto ?? texto,
    }),
  )
}
const detecta = (evento = 'e1', a: string | undefined = T0.toISOString()) => camara({ tipo: 'deteccion', evento, a })
const cuantas = async (tabla: string) => (await b.query(`select count(*)::int as n from ${tabla}`)).rows[0].n
const deteccion = async () => (await b.query('select id, clip, vista_a from detecciones')).rows[0]
const pagina = async (quien: string, resto = '') => {
  const { id } = (await b.query('select id from alarmas order by empezo desc')).rows[0]
  return entrada(new Request(enlaceDe(SECRETO, URL_BASE, id, quien) + resto))
}
const toca = async (quien: string, accion: string) => {
  const { id } = (await b.query('select id from alarmas order by empezo desc')).rows[0]
  return entrada(
    new Request(enlaceDe(SECRETO, URL_BASE, id, quien), { method: 'POST', body: new URLSearchParams({ accion }) }),
  )
}

describe('la puerta de la cámara', () => {
  test('una detección firmada suena y devuelve dónde subir el clip', async () => {
    const r = await detecta()
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ subir: expect.stringContaining(`https://clips.example/subir/${f.camara}/`) })
    expect(await cuantas('avisos')).toBe(1)
    expect(empujones).toBe(1)
  })

  test('la firma sale de la misma cuenta que está escrita en el diseño', () => {
    // openssl dgst -sha256 -hmac llave, sobre "1800000000.{}"
    expect(firmar('llave', '1800000000.{}')).toBe('3e9051c20fa32cc754cba58a1eae5d28aeda2c8f90860206a99be71ab02f69cc')
  })

  test.each([
    ['otra firma', { firma: 'a'.repeat(64) }],
    ['firma vacía', { firma: '' }],
    ['cuerpo cambiado', { texto: '{"tipo":"latido"}' }],
    ['una cámara que no existe', { camara: '00000000-0000-4000-8000-000000000000' }],
    ['un id que no es un id', { camara: "x' or 1=1" }],
    ['un pedido viejo', { momento: Math.floor(T0.getTime() / 1000) - 301 }],
    ['un pedido del futuro', { momento: Math.floor(T0.getTime() / 1000) + 301 }],
  ])('no entra con %s', async (_, cambio) => {
    const r = await camara({ tipo: 'deteccion', evento: 'e1' }, cambio)
    expect(r.status).toBe(401)
    expect(await cuantas('alarmas')).toBe(0)
  })

  test('la llave de una cámara no sirve para otra', async () => {
    const texto = '{"tipo":"latido"}'
    const momento = String(T0.getTime() / 1000)
    const r = await camara({ tipo: 'latido' }, { firma: firmar(llaveDeCamara(SECRETO, f.otraCamara), `${momento}.${texto}`) })
    expect(r.status).toBe(401)
  })

  test('si no anda el depósito, igual suena', async () => {
    andaElDeposito = false
    const r = await detecta()
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ subir: null })
    expect(await cuantas('avisos')).toBe(1)
  })

  test.each([['sin hora', undefined], ['con una hora rota', 'ayer'], ['con una hora del futuro', '2031-01-01T00:00:00Z']])(
    '%s, suena con la hora de llegada',
    async (_, a) => {
      expect((await camara({ tipo: 'deteccion', evento: 'e1', a })).status).toBe(200)
      expect((await deteccion()).vista_a).toEqual(T0)
    },
  )

  test('un cuerpo que no se entiende da 400 y dice por qué', async () => {
    expect((await camara({ tipo: 'deteccion' })).status).toBe(400)
    expect((await camara({ tipo: 'deteccion', evento: 7 })).status).toBe(400)
    expect((await camara({ tipo: 'otra cosa' })).status).toBe(400)
    expect((await camara(null)).status).toBe(400)
  })

  test('el clip se marca como listo, y de un aviso que no existe da 404', async () => {
    await detecta()
    expect((await camara({ tipo: 'clip', evento: 'e1' })).status).toBe(200)
    expect((await camara({ tipo: 'clip', evento: 'e1' })).status).toBe(200)
    expect((await deteccion()).clip).toBe('listo')
    expect((await camara({ tipo: 'clip', evento: 'otro' })).status).toBe(404)
  })

  test('si se cae la base, contesta error para que el puente repita', async () => {
    const rota = crearEntrada({
      base: { ...b, query: () => Promise.reject(new Error('sin base')), transaccion: () => Promise.reject(new Error('sin base')) },
      deposito, secreto: SECRETO, coordinacion: '1', ahora: () => ahora, hayAvisos: () => {},
    })
    const texto = '{"tipo":"latido"}'
    const momento = String(T0.getTime() / 1000)
    const r = await rota(new Request(`${URL_BASE}/camara`, {
      method: 'POST', body: texto,
      headers: { 'x-camara': f.camara, 'x-momento': momento, 'x-firma': firmar(llaveDeCamara(SECRETO, f.camara), `${momento}.${texto}`) },
    }))
    expect(r.status).toBe(500)
    expect(await r.text()).not.toContain('sin base')
    expect((await rota(new Request(`${URL_BASE}/salud`))).status).toBe(503)
    const pagina = await rota(new Request(enlaceDe(SECRETO, URL_BASE, f.persona, f.daniela)))
    expect(pagina.status).toBe(500)
    expect(await pagina.text()).toContain('Llamá directo')
  })
})

describe('el enlace', () => {
  beforeEach(async () => void (await detecta()))

  test('abrirlo no la toma', async () => {
    const r = await pagina(f.daniela)
    expect(r.status).toBe(200)
    expect(await r.text()).toContain('Yo me ocupo')
    expect((await b.query('select estado from alarmas')).rows[0].estado.paso).toBe('sonando')
  })

  test('uno cambiado, de otra persona o de otra alarma no muestra nada', async () => {
    const { id } = (await b.query('select id from alarmas')).rows[0]
    const bueno = enlaceDe(SECRETO, URL_BASE, id, f.daniela)
    const otraFamilia = await familia(b, T0)
    for (const url of [
      bueno.slice(0, -1) + (bueno.endsWith('A') ? 'B' : 'A'),
      bueno.replace(f.daniela, f.martin),
      bueno.replace(id, f.persona),
      enlaceDe('otro-secreto', URL_BASE, id, f.daniela),
      enlaceDe(SECRETO, URL_BASE, id, otraFamilia.daniela),
      `${URL_BASE}/a/`,
      `${URL_BASE}/a/x.y.z`,
      `${URL_BASE}/a/${id}`,
    ]) {
      const r = await entrada(new Request(url))
      expect(r.status, url).toBe(404)
      expect(await r.text()).not.toContain('Elsa')
      expect((await entrada(new Request(url, { method: 'POST', body: new URLSearchParams({ accion: 'bien' }) }))).status).toBe(404)
    }
  })

  test('a los 7 días deja de servir', async () => {
    ahora = new Date(T0.getTime() + 7 * 86_400_000)
    expect((await pagina(f.daniela)).status).toBe(404)
    expect((await toca(f.daniela, 'bien')).status).toBe(404)
  })

  test('si la sacaron de la lista, deja de servir', async () => {
    await b.query('delete from contactos where id = $1', [f.daniela])
    expect((await pagina(f.daniela)).status).toBe(404)
  })

  test('tocar "Yo me ocupo" la toma, y los demás ven quién es', async () => {
    const r = await toca(f.daniela, 'la_tomo')
    expect(r.status).toBe(303)
    expect(empujones).toBe(2)
    expect(await (await pagina(f.martin)).text()).toContain('Daniela se está ocupando')
    expect(await (await pagina(f.daniela)).text()).toContain('Te estás ocupando')
  })

  test('una acción inventada da 400', async () => {
    expect((await toca(f.daniela, 'borrar_todo')).status).toBe(400)
  })

  test('nadie guarda la página, ni la indexa, ni sale la dirección para otro lado', async () => {
    const h = (await pagina(f.daniela)).headers
    expect(h.get('cache-control')).toBe('no-store')
    expect(h.get('referrer-policy')).toBe('no-referrer')
    expect(h.get('x-robots-tag')).toBe('noindex')
    expect(h.get('content-security-policy')).toContain("default-src 'none'")
  })

  test('un nombre con código no se ejecuta', async () => {
    await b.query("update personas set nombre = '<script>x</script>'")
    expect(await (await pagina(f.daniela)).text()).not.toContain('<script')
  })
})

describe('el clip', () => {
  const ver = async (quien: string) => (await pagina(quien, `?clip=${(await deteccion()).id}`)).text()
  beforeEach(async () => {
    await detecta()
    await camara({ tipo: 'clip', evento: 'e1' })
  })

  test('lo ve quien tiene permiso, y queda anotado', async () => {
    expect(await (await pagina(f.daniela)).text()).toContain('Ver qué pasó')
    expect(await cuantas('clips_vistos')).toBe(0)
    expect(await ver(f.daniela)).toContain(`<video controls autoplay muted playsinline src="https://clips.example/ver/`)
    expect((await b.query('select contacto_id, a from clips_vistos')).rows).toEqual([{ contacto_id: f.daniela, a: T0 }])
  })

  test('si después la sacan de la lista, queda anotado que lo vio', async () => {
    await ver(f.daniela)
    await b.query('delete from contactos where id = $1', [f.daniela])
    expect((await b.query('select nombre from clips_vistos')).rows).toEqual([{ nombre: 'Daniela' }])
  })

  test('con muchas detecciones, arriba queda la primera, y "Ver qué pasó" abre esa', async () => {
    const primera = (await deteccion()).id
    for (let m = 1; m <= 15; m++) {
      ahora = new Date(T0.getTime() + m * 60_000)
      await detecta(`otra${m}`, ahora.toISOString())
      await camara({ tipo: 'clip', evento: `otra${m}` })
    }
    const html = await (await pagina(f.daniela)).text()
    expect(html).toContain('<p class="cuando">16:42, en la cocina</p>')
    expect(html).toContain(`<a class="b" href="?clip=${primera}">Ver qué pasó</a>`)
    expect(html.match(/<li>/g)).toHaveLength(10)
  })

  test('sin permiso no lo ve, aunque arme la dirección a mano. Coordinación tampoco', async () => {
    for (const quien of [f.martin, 'coordinacion']) {
      const html = await ver(quien)
      expect(html).not.toContain('clips.example')
      expect(html).not.toContain('Ver qué pasó')
    }
    expect(await cuantas('clips_vistos')).toBe(0)
  })

  test('mientras no llegó, o si ya se borró, no se pide el video', async () => {
    for (const clip of ['esperando', 'borrado']) {
      await b.query('update detecciones set clip = $1', [clip])
      expect(await ver(f.daniela)).not.toContain('clips.example')
    }
  })

  test('si le sacan el permiso, deja de verlo en el acto', async () => {
    await b.query('update contactos set ve_clip = false')
    expect(await ver(f.daniela)).not.toContain('clips.example')
  })

  test('el clip de otra alarma no se abre con este enlace', async () => {
    const otra = await familia(b, T0)
    await camara({ tipo: 'deteccion', evento: 'x' }, { camara: otra.camara })
    const ajena = (await b.query('select id from detecciones where camara_id = $1', [otra.camara])).rows[0].id
    await b.query("update detecciones set clip = 'listo'")
    const { id } = (await b.query('select id from alarmas where persona_id = $1', [f.persona])).rows[0]
    const r = await entrada(new Request(`${enlaceDe(SECRETO, URL_BASE, id, f.daniela)}?clip=${ajena}`))
    expect(await r.text()).not.toContain('clips.example')
    const roto = await entrada(new Request(`${enlaceDe(SECRETO, URL_BASE, id, f.daniela)}?clip=x'`))
    expect(roto.status).toBe(200)
  })

  test('si el depósito no anda, la página sigue sirviendo para avisar', async () => {
    andaElDeposito = false
    const html = await ver(f.daniela)
    expect(html).toContain('No pudimos abrir el clip')
    expect(html).toContain('Yo me ocupo')
  })
})

test('coordinación ve a quién llamar', async () => {
  await detecta()
  await toca(f.daniela, 'no_puedo')
  const html = await (await pagina('coordinacion')).text()
  expect(html).toContain('href="tel:+5491100000002"')
  expect(html).toContain('Dijo que no puede')
  expect(await (await pagina(f.martin)).text()).not.toContain('5491100000003')
})

test('lo que no existe da 404', async () => {
  expect((await entrada(new Request(`${URL_BASE}/`))).status).toBe(404)
  expect((await entrada(new Request(`${URL_BASE}/camara`))).status).toBe(404)
})
