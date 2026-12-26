import { conectar } from './base.ts'
import { depositoDeSupabase } from './deposito.ts'
import { prender } from './servidor.ts'

function dato(nombre: string): string {
  const valor = process.env[nombre]
  if (!valor) throw new Error(`Falta ${nombre}. Mirá .env.example`)
  return valor
}

const secreto = dato('SECRETO')
if (secreto.length < 32) throw new Error('SECRETO tiene que tener 32 caracteres o más')
// El envío de verdad es la tarea 7. Hasta entonces no arranca de otra forma, para que nadie crea que avisa.
if (dato('ENVIO') !== 'prueba') throw new Error('Por ahora ENVIO solo puede ser "prueba": los mensajes se escriben en pantalla')

const { apagar, puerto } = await prender({
  base: conectar(dato('DATABASE_URL')),
  deposito: await depositoDeSupabase(dato('SUPABASE_URL'), dato('SUPABASE_LLAVE')),
  mandar: async (e) => console.log(`[prueba] ${e.llamar ? 'mensaje y llamada' : 'mensaje'} a ${e.telefono}: ${e.texto}`),
  secreto,
  url: dato('URL_PUBLICA').replace(/\/$/, ''),
  coordinacion: dato('COORDINACION'),
  puerto: Number(process.env.PORT ?? 3000),
  ahora: () => new Date(),
})
console.log(`Anda en el puerto ${puerto}, en modo de prueba: no le avisa a nadie de verdad`)
for (const s of ['SIGTERM', 'SIGINT']) process.once(s, () => void apagar())
