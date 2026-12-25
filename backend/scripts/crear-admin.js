// Crea (o reactiva) un administrador. La contraseña no se guarda en ningún
// archivo: se pasa por variable de entorno solo para esta ejecución.
// Uso: npm run crear-admin  (pregunta nombre, correo y contraseña; la
// contraseña no se ve al escribirla). También acepta ADMIN_NOMBRE,
// ADMIN_CORREO y ADMIN_CLAVE como variables de entorno.
import readline from 'node:readline';
import bcrypt from 'bcryptjs';
import pg from 'pg';
import dotenv from 'dotenv';
import { correoValido, problemaContrasena } from '../src/utils/cuentas.js';

dotenv.config();

const preguntar = (texto, oculto = false) => new Promise((resolve) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (oculto) {
    rl._writeToOutput = (cadena) => {
      if (cadena.includes(texto)) rl.output.write(cadena);
      else if (!/[\r\n]/.test(cadena)) rl.output.write('*'.repeat(cadena.length));
    };
  }
  rl.question(texto, (respuesta) => {
    rl.close();
    if (oculto) process.stdout.write('\n');
    resolve(respuesta);
  });
});

const { DATABASE_URL } = process.env;
let { ADMIN_NOMBRE, ADMIN_CORREO, ADMIN_CLAVE } = process.env;
const client = new pg.Client({ connectionString: DATABASE_URL });

try {
  if (!ADMIN_NOMBRE) ADMIN_NOMBRE = await preguntar('Nombre del administrador: ');
  if (!ADMIN_CORREO) ADMIN_CORREO = await preguntar('Correo: ');
  if (!ADMIN_CLAVE) {
    ADMIN_CLAVE = await preguntar('Contraseña (mínimo 10 caracteres): ', true);
    const repetida = await preguntar('Repite la contraseña: ', true);
    if (repetida !== ADMIN_CLAVE) throw new Error('Las contraseñas no coinciden');
  }
  if (!DATABASE_URL) throw new Error('DATABASE_URL no está configurada');
  if (!ADMIN_NOMBRE || !ADMIN_CORREO || !ADMIN_CLAVE) {
    throw new Error('Faltan ADMIN_NOMBRE, ADMIN_CORREO o ADMIN_CLAVE');
  }
  if (!correoValido(ADMIN_CORREO.trim())) throw new Error('Escribe un correo válido');
  // Es la cuenta con más permisos: pide dos caracteres más que las demás.
  if (ADMIN_CLAVE.length < 10) throw new Error('La contraseña debe tener al menos 10 caracteres');
  const problema = problemaContrasena(ADMIN_CLAVE);
  if (problema) throw new Error(problema);
  await client.connect();
  const hash = await bcrypt.hash(ADMIN_CLAVE, 10);
  const { rows } = await client.query(
    `INSERT INTO usuarios (nombre, correo, contraseña, rol, estado)
     VALUES ($1, $2, $3, 'admin', TRUE)
     ON CONFLICT (correo) DO UPDATE
       SET nombre = EXCLUDED.nombre, contraseña = EXCLUDED.contraseña, rol = 'admin',
           estado = TRUE, intentos_fallidos = 0, bloqueado_hasta = NULL
     RETURNING id`,
    [ADMIN_NOMBRE.trim(), ADMIN_CORREO.trim(), hash]
  );
  console.log(`Administrador listo (id ${rows[0].id}).`);
} catch (error) {
  console.error('No se pudo crear el administrador:', error.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
