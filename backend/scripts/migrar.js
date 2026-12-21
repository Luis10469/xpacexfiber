// Aplica, en orden, las migraciones de database/postgres/migraciones que la
// base de DATABASE_URL todavía no tiene. Cada una corre en su transacción y
// queda anotada en la tabla `migraciones`, así que repetir el comando es seguro.
// Uso: npm run db:migrar
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const carpeta = fileURLToPath(new URL('../../database/postgres/migraciones/', import.meta.url));
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

try {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL no está configurada');
  await client.connect();
  await client.query(`CREATE TABLE IF NOT EXISTS migraciones (
    nombre      VARCHAR(200) PRIMARY KEY,
    aplicada_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);

  const hechas = new Set((await client.query('SELECT nombre FROM migraciones')).rows.map((r) => r.nombre));
  const archivos = (await readdir(carpeta)).filter((a) => a.endsWith('.sql')).sort();
  let aplicadas = 0;

  for (const archivo of archivos) {
    if (hechas.has(archivo)) continue;
    const sql = await readFile(path.join(carpeta, archivo), 'utf8');
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('INSERT INTO migraciones (nombre) VALUES ($1)', [archivo]);
      await client.query('COMMIT');
      aplicadas += 1;
      console.log(`Aplicada: ${archivo}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw new Error(`${archivo}: ${error.message}`);
    }
  }
  console.log(aplicadas ? `${aplicadas} migración(es) aplicada(s).` : 'La base ya estaba al día.');
} catch (error) {
  console.error('No se pudo migrar:', error.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
