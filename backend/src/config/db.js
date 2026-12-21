import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

// ======================================
// CONEXIÓN POSTGRESQL (Neon en producción, PostgreSQL local en desarrollo)
// ======================================
// Toda la app consulta a través de `query(sql, params)`. Los repositorios
// escriben los parámetros como @param0, @param1, ... y aquí se traducen al
// formato de PostgreSQL ($1, $2, ...). Así el SQL de los módulos no depende
// del driver y cambiar de proveedor solo toca DATABASE_URL.

// COUNT/SUM devuelven BIGINT y NUMERIC: se entregan como número, igual que
// antes con SQL Server (los montos de este sistema caben de sobra en un double).
pg.types.setTypeParser(pg.types.builtins.INT8, (valor) => Number.parseInt(valor, 10));
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (valor) => Number.parseFloat(valor));

// DATE (fecha sin hora: emisión, vencimiento, instalación) se entrega tal cual,
// "AAAA-MM-DD". Como Date sería la medianoche del servidor: en Render (UTC) un
// navegador en Colombia (UTC-5) mostraría el día anterior.
pg.types.setTypeParser(pg.types.builtins.DATE, (valor) => valor);

let pool = null;

const crearPool = () => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL no está configurada");
  }
  const nuevoPool = new pg.Pool({
    connectionString,
    max: Number(process.env.DB_POOL_MAX) || 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });
  // Un error en una conexión inactiva (p. ej. Neon la cierra) no debe tumbar
  // el proceso: el pool la descarta y abre otra en la siguiente consulta.
  nuevoPool.on("error", (error) => {
    console.error("Conexión inactiva de PostgreSQL cerrada:", error.message);
  });
  return nuevoPool;
};

export const connectDB = async () => {
  if (pool) return pool;
  const nuevoPool = crearPool();
  try {
    const { rows } = await nuevoPool.query("SELECT current_database() AS base");
    pool = nuevoPool;
    console.log(`✅ PostgreSQL conectado (base: ${rows[0].base})`);
    return pool;
  } catch (error) {
    await nuevoPool.end().catch(() => {});
    console.error("❌ Error al conectar con PostgreSQL:", error.message);
    throw error;
  }
};

export const getPool = async () => {
  if (!pool) await connectDB();
  return pool;
};

// @param0 -> $1, @param1 -> $2 ... (el mismo @paramN puede repetirse).
export const traducirParametros = (texto) =>
  texto.replace(/@param(\d+)\b/g, (_, indice) => `$${Number(indice) + 1}`);

export const query = async (texto, params = []) => {
  const conexion = await getPool();
  const resultado = await conexion.query(traducirParametros(texto), params);
  return resultado.rows;
};

// Ejecuta fn(q) dentro de una transacción: si algo falla, no queda nada a medias.
// `q` tiene la misma forma que `query`, pero usa la conexión de la transacción.
export const transaccion = async (fn) => {
  const conexion = await (await getPool()).connect();
  const q = async (texto, params = []) => (await conexion.query(traducirParametros(texto), params)).rows;
  try {
    await q('BEGIN');
    const resultado = await fn(q);
    await q('COMMIT');
    return resultado;
  } catch (error) {
    await q('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    conexion.release();
  }
};

export const cerrarDB = async () => {
  if (!pool) return;
  const actual = pool;
  pool = null;
  await actual.end();
};
