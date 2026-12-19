// Carga database/postgres/001_esquema.sql en la base de DATABASE_URL.
// Solo sobre una base vacía: si ya existe la tabla usuarios, no hace nada.
// Uso: npm run db:esquema
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const archivo = fileURLToPath(new URL('../../database/postgres/001_esquema.sql', import.meta.url));
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

try {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL no está configurada');
  await client.connect();
  const { rows } = await client.query("SELECT to_regclass('public.usuarios') IS NOT NULL AS existe");
  if (rows[0].existe) {
    console.error('La base ya tiene el esquema (existe la tabla usuarios). No se aplicó nada.');
    process.exitCode = 1;
  } else {
    await client.query(await readFile(archivo, 'utf8'));
    const tablas = await client.query(
      "SELECT count(*)::int AS total FROM information_schema.tables WHERE table_schema = 'public'"
    );
    console.log(`Esquema aplicado: ${tablas.rows[0].total} tablas.`);
  }
} catch (error) {
  console.error('No se pudo aplicar el esquema:', error.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
