/*
 * Copia web/ a _site/ y le pone los datos que no van en el repositorio: el número del negocio y la dirección.
 * Uso: WHATSAPP=5491100000000 DIRECCION=https://ejemplo.com.ar/ node herramientas/armar-web.mjs
 */
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const PAGINAS = ['plan-b', 'vacaciones']

/** @param {string | undefined} numero */
export const revisarNumero = (numero = '') => {
  const solo = numero.replace(/[\s+()-]/g, '')
  if (solo && !/^\d{10,15}$/.test(solo)) throw new Error('WHATSAPP tiene que ser el número con código de país, solo cifras')
  return solo
}

/** @param {string | undefined} direccion */
export const revisarDireccion = (direccion = '') => {
  if (!direccion) return ''
  const u = new URL(direccion)
  if (u.protocol !== 'https:') throw new Error('DIRECCION tiene que empezar con https://')
  return u.href.endsWith('/') ? u.href : u.href + '/'
}

/** Deja la vista previa de WhatsApp y la dirección oficial con la ruta completa. @param {string} html @param {string} direccion @param {string} pagina */
export const ponerDireccion = (html, direccion, pagina) =>
  direccion
    ? html
        .replace('content="../comun/vista.png"', `content="${direccion}comun/vista.png"`)
        .replace('<link rel="icon"', `<link rel="canonical" href="${direccion}${pagina}/">\n<meta property="og:url" content="${direccion}${pagina}/">\n<link rel="icon"`)
    : html

/** @param {{ WHATSAPP?: string, DIRECCION?: string }} datos @param {string} destino */
export const armar = (datos, destino) => {
  const numero = revisarNumero(datos.WHATSAPP)
  const direccion = revisarDireccion(datos.DIRECCION)
  rmSync(destino, { recursive: true, force: true })
  cpSync('web', destino, { recursive: true })
  writeFileSync(`${destino}/comun/contacto.js`, `export const WHATSAPP = '${numero}'\nexport const DIRECCION = '${direccion}'\n`)
  for (const p of PAGINAS) {
    const ruta = `${destino}/${p}/index.html`
    writeFileSync(ruta, ponerDireccion(readFileSync(ruta, 'utf8'), direccion, p))
  }
  if (direccion)
    writeFileSync(
      `${destino}/sitemap.xml`,
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${PAGINAS.map((p) => `<url><loc>${direccion}${p}/</loc></url>`).join('')}</urlset>\n`,
    )
  return { numero, direccion }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { numero, direccion } = armar(process.env, '_site')
  console.log(`Web armada en _site. WhatsApp: ${numero ? 'cargado' : 'sin cargar'}. Dirección: ${direccion || 'sin cargar'}`)
}
