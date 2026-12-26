import { StorageClient } from '@supabase/storage-js'
import type { Deposito } from './entrada.ts'

const DEPOSITO = 'clips'
/** Lo que dura la dirección para ver un clip, en segundos. */
const DURA = 5 * 60

export function depositoDeSupabase(url: string, llave: string): Deposito {
  const cliente = new StorageClient(`${url}/storage/v1`, { apikey: llave, authorization: `Bearer ${llave}` }, (u, o) =>
    fetch(u, { ...o, signal: AbortSignal.timeout(5_000) }),
  )
  const clips = cliente.from(DEPOSITO)

  // Se mira antes del primer clip y no al arrancar: si el depósito está caído, los avisos tienen que salir igual.
  let esPrivado = false
  async function queSeaPrivado() {
    if (esPrivado) return
    const { data, error } = await cliente.getBucket(DEPOSITO)
    if (error) throw error
    if (data.public) throw new Error(`el depósito "${DEPOSITO}" es público y cualquiera vería los clips. Pasalo a privado`)
    esPrivado = true
  }

  return {
    origen: new URL(url).origin,
    async subir(ruta) {
      await queSeaPrivado()
      // `upsert`: si la subida se cortó, el puente la puede empezar de nuevo.
      const { data, error } = await clips.createSignedUploadUrl(ruta, { upsert: true })
      if (error) throw error
      return data.signedUrl
    },
    async ver(ruta) {
      const { data, error } = await clips.createSignedUrl(ruta, DURA)
      if (error) throw error
      return data.signedUrl
    },
    async borrar(rutas) {
      const { error } = await clips.remove(rutas)
      if (error) throw error
    },
  }
}
