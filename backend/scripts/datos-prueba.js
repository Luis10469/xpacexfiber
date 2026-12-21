// Datos inventados para ver y probar las pantallas en la base LOCAL.
// Se niega a correr contra cualquier base que no esté en este computador.
//   npm run db:datos-prueba
import 'dotenv/config';
import pg from 'pg';

const url = process.env.DATABASE_URL || '';
const host = (() => {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
})();

if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
  console.error('Solo se cargan datos de prueba en una base local. DATABASE_URL apunta a otro servidor.');
  process.exit(1);
}

const zonas = [
  ['Centro', 'Calles 1 a 12, alrededor del parque principal.'],
  ['San José', 'Desde la iglesia hasta la avenida del río.'],
  ['La Esperanza', 'Sector alto, incluye las manzanas nuevas.'],
  ['El Prado', 'Casas y conjuntos sobre la vía principal.'],
  ['Los Almendros', 'Conjunto residencial y locales de la entrada.'],
  ['Villa del Río', 'Ribera norte, hasta el puente.'],
];

const cliente = new pg.Client({ connectionString: url });

try {
  await cliente.connect();
  await cliente.query('BEGIN');

  const { rows } = await cliente.query('SELECT nombre FROM zonas');
  const existentes = new Set(rows.map((r) => r.nombre));
  let nuevas = 0;
  for (const [nombre, descripcion] of zonas) {
    if (existentes.has(nombre)) continue;
    await cliente.query('INSERT INTO zonas (nombre, descripcion) VALUES ($1, $2)', [nombre, descripcion]);
    nuevas += 1;
  }

  await cliente.query('COMMIT');
  console.log(`Zonas de prueba: ${nuevas} nuevas (${zonas.length - nuevas} ya estaban).`);
} catch (error) {
  await cliente.query('ROLLBACK').catch(() => {});
  console.error('No se cargaron los datos de prueba:', error.message);
  process.exitCode = 1;
} finally {
  await cliente.end();
}
