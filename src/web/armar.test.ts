import { describe, expect, it } from 'vitest'
import { ponerDireccion, revisarDireccion, revisarNumero } from '../../herramientas/armar-web.mjs'

describe('datos que se ponen al publicar', () => {
  it('acepta el número escrito con espacios y signos, y lo deja en cifras', () => {
    expect(revisarNumero('+54 9 11 0000-0000')).toBe('5491100000000')
    expect(revisarNumero('')).toBe('')
  })
  it('frena un número incompleto o con otra cosa adentro', () => {
    expect(() => revisarNumero('1234')).toThrow()
    expect(() => revisarNumero("549110000000'; alert(1)//")).toThrow()
  })
  it('pide https y agrega la barra final', () => {
    expect(revisarDireccion('https://ejemplo.com.ar')).toBe('https://ejemplo.com.ar/')
    expect(revisarDireccion('https://ejemplo.com.ar/luz')).toBe('https://ejemplo.com.ar/luz/')
    expect(() => revisarDireccion('http://ejemplo.com.ar/')).toThrow()
  })
  it('la vista previa queda con la ruta completa', () => {
    const html = '<meta property="og:image" content="../comun/vista.png">\n<link rel="icon" href="x">'
    const listo = ponerDireccion(html, 'https://ejemplo.com.ar/', 'plan-b')
    expect(listo).toContain('content="https://ejemplo.com.ar/comun/vista.png"')
    expect(listo).toContain('rel="canonical" href="https://ejemplo.com.ar/plan-b/"')
    expect(ponerDireccion(html, '', 'plan-b')).toBe(html)
  })
})
