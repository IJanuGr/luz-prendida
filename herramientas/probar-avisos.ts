// Prende el servidor de avisos en tu máquina, con una familia inventada y una base en memoria.
// No hace falta instalar nada más ni tener cuentas, y no le avisa a nadie: npm run probar-avisos
import { baseDePrueba, familia } from '../src/servidor/pruebas.ts'
import { firmar, llaveDeCamara } from '../src/servidor/firmas.ts'
import { prender } from '../src/servidor/servidor.ts'

const secreto = 'solo-para-probar-en-tu-maquina-y-nada-mas'
const puerto = Number(process.env.PORT ?? 3000)
const url = `http://localhost:${puerto}`
const base = await baseDePrueba()
const f = await familia(base, new Date())
const hora = () => new Date().toLocaleTimeString('es-AR', { hourCycle: 'h23' })

const { apagar } = await prender({
  base,
  // Sin depósito no hay video: la página muestra cómo se ve mientras el clip no llega.
  deposito: { origen: "'self'", subir: async () => url, ver: () => Promise.reject(new Error('en la prueba no hay clips')), borrar: async () => {} },
  mandar: async (e) => console.log(`${hora()}  ${e.llamar ? 'mensaje y llamada' : 'mensaje          '}  ${e.telefono}  ${e.texto}\n`),
  secreto,
  url,
  coordinacion: '5491100000099',
  puerto,
  ahora: () => new Date(),
})
process.once('SIGINT', () => void apagar())

async function detecta() {
  const cuerpo = JSON.stringify({ tipo: 'deteccion', evento: crypto.randomUUID(), a: new Date().toISOString() })
  const momento = String(Math.floor(Date.now() / 1000))
  const r = await fetch(`${url}/camara`, {
    method: 'POST',
    body: cuerpo,
    headers: { 'x-camara': f.camara, 'x-momento': momento, 'x-firma': firmar(llaveDeCamara(secreto, f.camara), `${momento}.${cuerpo}`) },
  })
  console.log(`${hora()}  La cámara de la cocina detectó algo. El servidor contestó ${r.status}.\n`)
}

console.log(`
Daniela es 5491100000001, Martín termina en 2, Nélida en 3 y coordinación en 99.
Abrí el enlace que le llega a Daniela y tocá un botón. Si no tocás nada, a los 2 minutos vuelve a sonar y a los 5 se suma Martín.
Con Enter, la cámara detecta de nuevo. Con Ctrl+C se apaga.
`)
await detecta()
process.stdin.on('data', () => void detecta())
process.once('SIGINT', () => process.stdin.destroy())
