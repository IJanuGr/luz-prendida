import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { Base } from './base.ts'
import { depositoDeSupabase } from './deposito.ts'
import type { Deposito } from './entrada.ts'
import { firmar, llaveDeCamara } from './firmas.ts'
import { baseDePrueba, familia } from './pruebas.ts'
import type { Envio } from './repartir.ts'
import { prender } from './servidor.ts'

const SECRETO = 'un-secreto-de-prueba-que-no-se-usa-en-ningun-lado'
const deposito: Deposito = {
  origen: 'https://clips.example',
  subir: async () => 'https://clips.example/subir',
  ver: async () => 'https://clips.example/ver',
  borrar: async () => {},
}
const apagar: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const a of apagar.splice(0)) await a()
})

async function arrancar(mandar: (e: Envio) => Promise<unknown>, base?: Base) {
  const b = base ?? (await baseDePrueba())
  const f = await familia(b, new Date())
  const s = await prender({ base: b, deposito, mandar, secreto: SECRETO, url: 'http://aca', coordinacion: '5491100000099', puerto: 0, ahora: () => new Date() })
  apagar.push(s.apagar)
  const url = `http://127.0.0.1:${s.puerto}`
  const detecta = () => {
    const cuerpo = JSON.stringify({ tipo: 'deteccion', evento: 'e1' })
    const momento = String(Math.floor(Date.now() / 1000))
    return fetch(`${url}/camara`, {
      method: 'POST',
      body: cuerpo,
      headers: { 'x-camara': f.camara, 'x-momento': momento, 'x-firma': firmar(llaveDeCamara(SECRETO, f.camara), `${momento}.${cuerpo}`) },
    })
  }
  return { url, detecta }
}

test('de punta a punta: la cámara avisa, Daniela abre el enlace, la toma y la cierra', async () => {
  const llegaron: Envio[] = []
  const { url, detecta } = await arrancar(async (e) => void llegaron.push(e))
  expect((await detecta()).status).toBe(200)
  await vi.waitFor(() => expect(llegaron).toHaveLength(1))

  const enlace = url + /\/a\/\S+/.exec(llegaron[0]!.texto)![0]
  expect(await (await fetch(enlace)).text()).toContain('Todavía no se está ocupando nadie')
  const toca = (accion: string) => fetch(enlace, { method: 'POST', body: new URLSearchParams({ accion }) })
  expect(await (await toca('la_tomo')).text()).toContain('Te estás ocupando')
  expect(await (await toca('bien')).text()).toContain('Lo cerraste vos: Elsa está bien')
  expect((await fetch(`${url}/estilos.css`)).status).toBe(200)
  await vi.waitFor(async () => expect((await fetch(`${url}/salud`)).status).toBe(200))
})

test('un cuerpo enorme se corta, y una dirección rota no tira el servidor', async () => {
  const { url } = await arrancar(async () => {})
  const grande = await fetch(`${url}/camara`, { method: 'POST', body: 'x'.repeat(1_000_000) }).catch(() => undefined)
  if (grande) expect(grande.status).toBe(413)
  expect((await fetch(`${url}/a/%E0%A4%A`)).status).toBe(404)
  expect((await fetch(`${url}/salud`)).status).toBeLessThan(600)
})

test('al apagar espera a que termine el mensaje que está saliendo', async () => {
  let termino = false
  const { detecta } = await arrancar(async () => {
    await new Promise((r) => setTimeout(r, 200))
    termino = true
  })
  await detecta()
  await apagar.pop()!()
  expect(termino).toBe(true)
})

describe('el depósito de Supabase', () => {
  async function falso(publico: boolean) {
    const pedidos: string[] = []
    const s = createServer((q, r) => {
      pedidos.push(`${q.method} ${q.url} ${q.headers.apikey}`)
      r.setHeader('content-type', 'application/json')
      if (q.url!.includes('/bucket/')) return void r.end(JSON.stringify({ id: 'clips', public: publico }))
      if (q.url!.includes('/upload/sign/')) return void r.end(JSON.stringify({ url: '/object/upload/sign/clips/c/d?token=t' }))
      if (q.url!.includes('/sign/')) return void r.end(JSON.stringify({ signedURL: '/object/sign/clips/c/d?token=t' }))
      r.end('[]')
    })
    await new Promise<void>((l) => s.listen(0, l))
    apagar.push(() => new Promise((l) => (s.close(() => l()), s.closeAllConnections())))
    return { url: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, pedidos }
  }

  test('si el depósito es público, no se guarda ningún clip', async () => {
    const { url, pedidos } = await falso(true)
    await expect(depositoDeSupabase(url, 'llave').subir('c/d')).rejects.toThrow('es público')
    expect(pedidos).toHaveLength(1)
  })

  test('pide las direcciones donde corresponde', async () => {
    const { url, pedidos } = await falso(false)
    const d = depositoDeSupabase(url, 'llave')
    expect(await d.subir('c/d')).toBe(`${url}/storage/v1/object/upload/sign/clips/c/d?token=t`)
    expect(await d.ver('c/d')).toBe(`${url}/storage/v1/object/sign/clips/c/d?token=t`)
    await d.borrar(['c/d'])
    expect(pedidos).toEqual([
      'GET /storage/v1/bucket/clips llave',
      'POST /storage/v1/object/upload/sign/clips/c/d llave',
      'POST /storage/v1/object/sign/clips/c/d llave',
      'DELETE /storage/v1/object/clips llave',
    ])
  })
})
