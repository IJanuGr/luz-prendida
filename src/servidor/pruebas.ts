import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'
import { conectar, type Base } from './base.ts'

const CARPETA = new URL('../../supabase/migrations/', import.meta.url)
export const tablas = readdirSync(CARPETA)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(new URL(f, CARPETA), 'utf8'))
  .join('\n')

/** Un Postgres de verdad, para probar dos cosas a la vez. En tu máquina puede no estar; en GitHub está siempre. */
export const POSTGRES = process.env.BASE_DE_PRUEBA

/** Una base vacía con las tablas. Sin BASE_DE_PRUEBA corre en memoria y no hay que instalar nada. */
export async function baseDePrueba(): Promise<Base> {
  if (POSTGRES) {
    const nombre = `prueba_${process.pid}_${Math.random().toString(36).slice(2)}`
    const admin = new pg.Client(POSTGRES)
    await admin.connect()
    await admin.query(`create database ${nombre}`)
    await admin.end()
    const url = new URL(POSTGRES)
    url.pathname = nombre
    const base = conectar(url.href)
    await base.query(tablas)
    return base
  }
  const memoria = new PGlite()
  await memoria.exec(tablas)
  return {
    query: (texto, valores) => memoria.query(texto, valores) as never,
    transaccion: (hacer) => memoria.transaction((t) => hacer(t as never)) as never,
    cerrar: () => memoria.close(),
  }
}

export const vaciar = (b: Base) => b.query('truncate personas, reloj cascade')

/** Elsa, con Daniela primera, Martín segundo y Nélida tercera. Solo Daniela puede ver el clip. */
export async function familia(b: Base, desde: Date) {
  const uno = async (texto: string, valores: unknown[]): Promise<string> => (await b.query(texto, valores)).rows[0].id
  const persona = await uno('insert into personas (nombre, emergencias) values ($1, $2) returning id', ['Elsa', '107'])
  const contacto = (nombre: string, orden: number, veClip = false) =>
    uno('insert into contactos (persona_id, nombre, telefono, orden, ve_clip) values ($1, $2, $3, $4, $5) returning id', [
      persona,
      nombre,
      `549110000000${orden}`,
      orden,
      veClip,
    ])
  const camara = (lugar: string) =>
    uno('insert into camaras (persona_id, lugar, permiso_desde, ultimo_latido) values ($1, $2, $3, $4) returning id', [
      persona,
      lugar,
      '2027-01-02',
      desde,
    ])
  return {
    persona,
    daniela: await contacto('Daniela', 1, true),
    martin: await contacto('Martín', 2),
    nelida: await contacto('Nélida', 3),
    camara: await camara('cocina'),
    otraCamara: await camara('living'),
  }
}
