import pg from 'pg'

export interface Conexion {
  // Las filas salen de una consulta escrita a mano: el tipo lo pone quien la escribe.
  query<Fila = any>(texto: string, valores?: unknown[]): Promise<{ rows: Fila[] }>
}

export interface Base extends Conexion {
  /** Todo o nada: si algo falla adentro, no queda guardado nada. */
  transaccion<T>(hacer: (c: Conexion) => Promise<T>): Promise<T>
  cerrar(): Promise<void>
}

export function conectar(url: string): Base {
  // Con topes: una base que no contesta tiene que dar error, no dejar el reloj esperando para siempre.
  const pool = new pg.Pool({
    connectionString: url,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
    query_timeout: 15_000,
  })
  // Sin esto, una conexión que se corta mientras nadie la usa tira abajo el servidor.
  pool.on('error', (e) => console.error('Se cortó una conexión con la base:', e.message))
  return {
    query: (texto, valores) => pool.query(texto, valores) as never,
    cerrar: () => pool.end(),
    async transaccion(hacer) {
      const c = await pool.connect()
      let rota: Error | undefined
      try {
        await c.query('begin')
        const r = await hacer(c as never)
        await c.query('commit')
        return r
      } catch (e) {
        await c.query('rollback').catch((err: Error) => (rota = err))
        throw e
      } finally {
        c.release(rota)
      }
    },
  }
}
