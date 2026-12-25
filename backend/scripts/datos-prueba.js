// Datos inventados para ver y probar las pantallas en la base LOCAL.
// Se niega a correr contra cualquier base que no esté en este computador.
//   npm run db:datos-prueba
import 'dotenv/config';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import pg from 'pg';
import { crearNumeroFactura } from '../src/utils/numeroFactura.js';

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

// Clientes inventados. El primero es la cuenta para entrar al panel de cliente:
// su contraseña llega por la variable CLIENTE_PRUEBA_CLAVE (si falta, queda una
// contraseña aleatoria que nadie conoce). Nunca se imprime.
const clientes = [
  { nombre: 'Cliente Prueba', correo: 'cliente.prueba@ejemplo.test', zona: 'San José', plan: 'Hogar', direccion: 'Cra. 5 # 12-30', estado: 'activo', meses: 8, acceso: true },
  { nombre: 'Ana Prueba', correo: 'ana.prueba@ejemplo.test', zona: 'Centro', plan: 'Básico', direccion: 'Calle 3 # 4-18', estado: 'activo', meses: 14 },
  { nombre: 'Jorge Prueba', correo: 'jorge.prueba@ejemplo.test', zona: 'El Prado', plan: 'Plus', direccion: 'Mz. B casa 7', estado: 'activo', meses: 5, atrasado: true },
  { nombre: 'Marta Prueba', correo: 'marta.prueba@ejemplo.test', zona: 'La Esperanza', plan: 'Hogar', direccion: 'Calle 20 # 8-41', estado: 'activo', meses: 3 },
  { nombre: 'Tienda Prueba', correo: 'tienda.prueba@ejemplo.test', zona: 'Centro', plan: 'Negocio', direccion: 'Local 2, Calle 2 # 5-10', estado: 'activo', meses: 10 },
  { nombre: 'Luis Prueba', correo: 'luis.prueba@ejemplo.test', zona: 'Los Almendros', plan: 'Básico', direccion: 'Torre 3 apto 201', estado: 'suspendido', meses: 7, vencida: true },
  { nombre: 'Sofía Prueba', correo: 'sofia.prueba@ejemplo.test', zona: 'Villa del Río', plan: 'Hogar', direccion: 'Vía al puente km 1', estado: 'activo', meses: 1 },
  { nombre: 'Pedro Prueba', correo: 'pedro.prueba@ejemplo.test', zona: 'San José', plan: 'Plus', direccion: 'Cra. 7 # 15-02', estado: 'cancelado', meses: 12 },
];

const tickets = [
  { correo: 'cliente.prueba@ejemplo.test', asunto: 'Se cae la conexión en las noches', descripcion: 'Desde el lunes el internet se va unos minutos después de las 9 p. m.', categoria: 'Conexión', prioridad: 'Media', estado: 'Pendiente' },
  { correo: 'tienda.prueba@ejemplo.test', asunto: 'Velocidad baja en horario de atención', descripcion: 'Entre 10 a. m. y 2 p. m. el datáfono y las cámaras van lentos.', categoria: 'Conexión', prioridad: 'Alta', estado: 'En proceso' },
  { correo: 'marta.prueba@ejemplo.test', asunto: 'Cambiar la clave del wifi', descripcion: 'Quiero cambiar la clave de la red.', categoria: 'Soporte general', prioridad: 'Baja', estado: 'Resuelto', respuesta: 'Listo, la cambiamos por llamada. Quedó la que nos indicaste.' },
];

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const iso = (d) => d.toISOString().slice(0, 10);
const inicioDeMes = (atras) => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - atras, 1));
};
const masDias = (d, n) => new Date(d.getTime() + n * 86400000);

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

  const idZona = Object.fromEntries((await cliente.query('SELECT id, nombre FROM zonas')).rows.map((r) => [r.nombre, r.id]));
  const planes = Object.fromEntries(
    (await cliente.query('SELECT id, nombre, precio FROM planes WHERE estado = TRUE')).rows.map((r) => [r.nombre, r])
  );

  let clientesNuevos = 0;
  let facturasNuevas = 0;
  for (const c of clientes) {
    const ya = await cliente.query('SELECT 1 FROM usuarios WHERE correo = $1', [c.correo]);
    if (ya.rowCount) continue;
    const plan = planes[c.plan];
    if (!plan || !idZona[c.zona]) throw new Error(`Falta el plan "${c.plan}" o la zona "${c.zona}" en la base local.`);

    const clave = c.acceso && process.env.CLIENTE_PRUEBA_CLAVE ? process.env.CLIENTE_PRUEBA_CLAVE : crypto.randomBytes(24).toString('hex');
    const hash = await bcrypt.hash(clave, 10);
    const telefono = `300 555 01${String(clientesNuevos + 10).padStart(2, '0')}`;
    const { rows: [u] } = await cliente.query(
      `INSERT INTO usuarios (nombre, correo, contraseña, telefono, rol, estado, created_at)
       VALUES ($1, $2, $3, $4, 'cliente', $5, NOW() - make_interval(months => $6)) RETURNING id`,
      [c.nombre, c.correo, hash, telefono, c.estado !== 'cancelado', c.meses]
    );
    const instalacion = inicioDeMes(c.meses);
    const { rows: [cl] } = await cliente.query(
      `INSERT INTO clientes (usuario_id, plan_id, zona_id, codigo_contrato, direccion, estado, fecha_instalacion, dia_facturacion, dias_vencimiento, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::date, 1, 10, $7::date) RETURNING id`,
      [u.id, plan.id, idZona[c.zona], `PRUEBA-${u.id}`, c.direccion, c.estado, iso(masDias(instalacion, 4))]
    );
    clientesNuevos += 1;

    if (c.estado === 'cancelado') continue;
    // Tres meses de facturas: dos anteriores y la del mes en curso.
    for (const atras of [2, 1, 0]) {
      if (atras >= c.meses) continue;
      // La del mes en curso se emite hace 3 días para que siga al día.
      const emision = atras === 0 ? masDias(new Date(), -3) : inicioDeMes(atras);
      const vence = masDias(emision, 10);
      let estado = atras === 0 ? 'pendiente' : 'pagada';
      if (atras === 1 && c.vencida) estado = 'vencida';
      if (atras === 1 && c.atrasado) estado = 'pendiente'; // pendiente con la fecha ya pasada
      const periodo = `${MESES[emision.getUTCMonth()]} ${emision.getUTCFullYear()}`;
      const { rows: [f] } = await cliente.query(
        `INSERT INTO facturas (cliente_id, plan_id, monto, periodo, concepto, fecha_emision, fecha_vencimiento, estado)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [cl.id, plan.id, plan.precio, periodo, `Internet ${c.plan}`, iso(emision), iso(vence), estado]
      );
      await cliente.query(
        'UPDATE facturas SET numero = $2 WHERE id = $1',
        [f.id, crearNumeroFactura()]
      );
      facturasNuevas += 1;
    }
  }

  let ticketsNuevos = 0;
  for (const t of tickets) {
    const ya = await cliente.query('SELECT 1 FROM tickets WHERE asunto = $1', [t.asunto]);
    if (ya.rowCount) continue;
    const { rows: [cl] } = await cliente.query(
      'SELECT c.id FROM clientes c JOIN usuarios u ON u.id = c.usuario_id WHERE u.correo = $1',
      [t.correo]
    );
    if (!cl) continue;
    const resuelto = t.estado === 'Resuelto';
    await cliente.query(
      `INSERT INTO tickets (cliente_id, asunto, descripcion, categoria, prioridad, estado, respuesta, fecha_creacion, fecha_respuesta, fecha_cierre)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW() - interval '2 days', $8, $8)`,
      [cl.id, t.asunto, t.descripcion, t.categoria, t.prioridad, t.estado, t.respuesta || null, resuelto ? new Date() : null]
    );
    ticketsNuevos += 1;
  }

  // Un aviso para todos y su notificación sin leer para la cuenta de prueba.
  const tituloAviso = 'Mantenimiento de red (prueba)';
  const yaAviso = await cliente.query('SELECT 1 FROM noticias WHERE titulo = $1', [tituloAviso]);
  if (!yaAviso.rowCount) {
    const { rows: [n] } = await cliente.query(
      `INSERT INTO noticias (titulo, contenido, tipo, destinatario_tipo) VALUES ($1, $2, 'mantenimiento', 'todos') RETURNING id`,
      [tituloAviso, 'Aviso inventado para probar la pantalla: ajustes en la red de madrugada, con cortes de pocos minutos.']
    );
    await cliente.query(
      `INSERT INTO notificaciones (usuario_id, noticia_id, titulo, mensaje)
       SELECT u.id, $1, $2, $3 FROM usuarios u WHERE u.correo = 'cliente.prueba@ejemplo.test'`,
      [n.id, tituloAviso, 'Aviso inventado para probar la pantalla: ajustes en la red de madrugada, con cortes de pocos minutos.']
    );
  }

  await cliente.query('COMMIT');
  console.log(`Zonas de prueba: ${nuevas} nuevas (${zonas.length - nuevas} ya estaban).`);
  console.log(`Clientes: ${clientesNuevos} nuevos · facturas: ${facturasNuevas} · tickets: ${ticketsNuevos}.`);
} catch (error) {
  await cliente.query('ROLLBACK').catch(() => {});
  console.error('No se cargaron los datos de prueba:', error.message);
  process.exitCode = 1;
} finally {
  await cliente.end();
}
