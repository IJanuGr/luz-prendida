import { StorageClient } from '@supabase/storage-js'
import type { Deposito } from './entrada.ts'

const DEPOSITO = 'clips'
/** Lo que dura la dirección para ver un clip, en segundos. */
const DURA = 5 * 60

export async function depositoDeSupabase(url: string, llave: string): Promise<Deposito> {
  const cliente = new StorageClient(`${url}/storage/v1`, { apikey: llave, authorization: `Bearer ${llave}` }, (u, o) =>
    fetch(u, { ...o, signal: AbortSignal.timeout(5_000) }),
  )
  const { data: d, error } = await cliente.getBucket(DEPOSITO)
  if (error) throw new Error(`No pudimos abrir el depósito "${DEPOSITO}": ${error.message}`)
  if (d.public) throw new Error(`El depósito "${DEPOSITO}" es público: cualquiera vería los clips. Pasalo a privado`)

  const clips = cliente.from(DEPOSITO)
  return {
    origen: new URL(url).origin,
    async subir(ruta) {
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
