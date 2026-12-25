import { after, afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// Estas pruebas nunca cargan .env, SQL Server, correo ni server.js.
process.env.JWT_SECRET = 'clave-exclusiva-de-pruebas-sin-uso-real';
process.env.JWT_EXPIRES_IN = '2h';
process.env.RATE_LIMIT_MAX = '10000';
process.env.AUTH_RATE_LIMIT_MAX = '10000';
process.env.SOLICITUD_RATE_LIMIT_MAX = '10000';
process.env.FRONTEND_URL = 'https://sitio-de-prueba.example.invalid/';
mock.module('dotenv', { defaultExport: { config() {} } });
let respuestas = [];
let consultas = [];
let inesperadas = 0;
// Sesiones activas simuladas: verifyToken confirma en la base que el usuario
// sigue activo. Esa consulta se resuelve aquí y no cuenta en `consultas`.
const sesiones = new Map();
const claves = new Map(); // id -> contraseña cifrada; sin entrada vale CLAVE_SESION
const CLAVE_SESION = 'clave-cifrada-de-la-sesion-de-prueba';
let correos = [];
let correoFunciona = true;
const consultaSimulada = async (sql, params = []) => {
      if (/^SELECT id, rol, correo\b.* FROM usuarios WHERE id = @param0 AND estado = TRUE/.test(sql)) {
        const rol = sesiones.get(params[0]);
        return rol ? [{ id: params[0], rol, correo: 'sesion@example.invalid', contraseña: claves.get(params[0]) ?? CLAVE_SESION }] : [];
      }
      consultas.push({ sql, params });
      if (!respuestas.length) inesperadas++;
      assert.ok(respuestas.length, 'Consulta inesperada en una prueba aislada');
      const respuesta = respuestas.shift();
      if (respuesta instanceof Error) throw respuesta;
      return respuesta;
};
mock.module(new URL('../src/config/db.js', import.meta.url).href, {
  namedExports: {
    query: consultaSimulada,
    // Igual que la real: BEGIN, fn(q), COMMIT o ROLLBACK. Cada paso cuenta como consulta.
    transaccion: async (fn) => {
      await consultaSimulada('BEGIN');
      try {
        const resultado = await fn(consultaSimulada);
        await consultaSimulada('COMMIT');
        return resultado;
      } catch (error) {
        await consultaSimulada('ROLLBACK').catch(() => {});
        throw error;
      }
    },
  },
});
mock.module(new URL('../src/config/mail.js', import.meta.url).href, {
  namedExports: {
    sendMail: async (correo) => { correos.push(correo); return correoFunciona; },
    correoDisponible: () => correoFunciona,
  },
});

const { default: app } = await import('../src/app.js');
const { firmarSesion } = await import('../src/utils/sesion.js');
const { codigoDeFactura } = await import('../src/utils/enlaceFactura.js');
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const baseURL = `http://127.0.0.1:${server.address().port}`;
after(() => new Promise((resolve) => server.close(resolve)));
beforeEach(() => { respuestas = []; consultas = []; inesperadas = 0; correos = []; correoFunciona = true; sesiones.clear(); claves.clear(); });
afterEach(() => {
  assert.equal(inesperadas, 0, 'No deben ejecutarse consultas fuera del escenario de prueba');
  assert.equal(respuestas.length, 0, 'Deben consumirse las respuestas SQL esperadas');
});

const tokenDe = (id, rol) => firmarSesion({ id, rol, contraseña: claves.get(id) ?? CLAVE_SESION });

async function request(path, { rol, id = 71, method = 'GET', body, token, activo = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (rol && activo) sesiones.set(id, rol);
  if (rol) headers.Authorization = `Bearer ${tokenDe(id, rol)}`;
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(baseURL + path, {
    method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, body: await response.json() };
}

test('la raíz conserva el contrato de disponibilidad sin consultar SQL', async () => {
  assert.deepEqual(await request('/'), {
    status: 200, body: { message: 'API Spacex-fiber funcionando ✅' },
  });
  assert.equal(consultas.length, 0);
});

for (const ruta of ['clientes', 'usuarios', 'zonas', 'tickets', 'dashboard', 'login-logs', 'noticias', 'reportes', 'facturas', 'solicitudes']) {
  test(`${ruta}: rechaza peticiones sin autenticación antes de consultar datos`, async () => {
    assert.equal((await request(`/api/${ruta}`)).status, 401);
    assert.equal(consultas.length, 0);
  });
}

test('el catálogo de planes conserva el acceso público', async () => {
  respuestas = [[{ id: 1, nombre: 'Plan de prueba' }]];
  const resultado = await request('/api/planes');
  assert.equal(resultado.status, 200);
  assert.deepEqual(resultado.body, [{ id: 1, nombre: 'Plan de prueba' }]);
});

test('un cliente no puede listar todos los clientes', async () => {
  assert.equal((await request('/api/clientes', { rol: 'cliente' })).status, 403);
  assert.equal(consultas.length, 0);
});

test('el administrador conserva el listado de clientes como array', async () => {
  respuestas = [[{ id: 8, nombre: 'Cliente de prueba' }]];
  assert.deepEqual(await request('/api/clientes', { rol: 'admin' }), {
    status: 200, body: [{ id: 8, nombre: 'Cliente de prueba' }],
  });
});

test('consultar un cliente ajeno mantiene el filtro de propiedad y el 404', async () => {
  respuestas = [[]];
  assert.deepEqual(await request('/api/clientes/8', { rol: 'cliente' }), {
    status: 404, body: { message: 'Cliente no encontrado' },
  });
  assert.match(consultas[0].sql, /c\.usuario_id\s*=\s*@param1/);
  assert.deepEqual(consultas[0].params, ['8', 71]);
});

test('mi-servicio usa el usuario del JWT', async () => {
  respuestas = [[{ id: 8, estado: 'activo' }]];
  assert.equal((await request('/api/clientes/mi-servicio', { rol: 'cliente' })).status, 200);
  assert.deepEqual(consultas[0].params, [71]);
});

test('una falla de SQL conserva una respuesta de error, no un array vacío', async (t) => {
  t.mock.method(console, 'error', () => {});
  respuestas = [new Error('Fallo simulado de SQL')];
  const resultado = await request('/api/clientes', { rol: 'admin' });
  assert.equal(resultado.status, 500);
  assert.equal(resultado.body.message, 'Error al obtener clientes');
});

test('el registro rechaza correos existentes sin insertar registros', async () => {
  respuestas = [[{ id: 1 }]];
  assert.deepEqual(await request('/api/auth/register', {
    method: 'POST', body: { nombre: 'Prueba', correo: 'prueba@example.invalid', contraseña: 'password-de-prueba' },
  }), { status: 400, body: { message: 'El correo ya está registrado' } });
  assert.equal(consultas.length, 1);
});

test('un enlace de restablecimiento inválido se rechaza antes de SQL', async () => {
  assert.equal((await request('/api/auth/reset-password', {
    method: 'POST', body: { token: 'invalido', contraseña: 'solo-para-pruebas' },
  })).status, 400);
  assert.equal(consultas.length, 0);
});

test('la modificación de instalación exige motivo antes de consultar datos', async () => {
  assert.equal((await request('/api/clientes/8/fecha-instalacion', {
    rol: 'admin', method: 'PUT', body: { motivo: 'corto' },
  })).status, 400);
  assert.equal(consultas.length, 0);
});

test('las facturas de un cliente se filtran por el usuario autenticado', async () => {
  respuestas = [[]];
  const resultado = await request('/api/facturas/mias', { rol: 'cliente' });
  assert.equal(resultado.status, 200);
  assert.match(consultas[0].sql, /c\.usuario_id\s*=\s*@param0/);
  assert.deepEqual(consultas[0].params, [71]);
  // El consecutivo interno diría cuántas facturas hay.
  assert.doesNotMatch(consultas[0].sql, /\bf\.id,/);
});

test('un cliente no puede publicar facturas', async () => {
  assert.equal((await request('/api/facturas', { rol: 'cliente', method: 'POST', body: {} })).status, 403);
  assert.equal(consultas.length, 0);
});

test('las validaciones de facturación rechazan montos inválidos sin escribir datos', async (t) => {
  t.mock.method(console, 'error', () => {});
  assert.equal((await request('/api/facturas', {
    rol: 'admin', method: 'POST', body: { cliente_id: 8, monto: -1 },
  })).status, 400);
  assert.equal(consultas.length, 0);
});

test('un ticket ajeno no expone sus mensajes', async (t) => {
  t.mock.method(console, 'error', () => {});
  respuestas = [[]];
  const resultado = await request('/api/tickets/9/mensajes', { rol: 'cliente' });
  assert.notEqual(resultado.status, 200);
  assert.match(consultas[0].sql, /c\.usuario_id\s*=\s*@param1/);
  assert.deepEqual(consultas[0].params, ['9', 71]);
  assert.equal(consultas.length, 1);
});

const usuarioPrueba = {
  id: 71, nombre: 'Usuario de prueba', correo: 'prueba@example.invalid',
  rol: 'cliente', telefono: '', contraseña: bcrypt.hashSync('password-de-prueba', 4),
};

test('login exitoso conserva el JWT, sus roles y el registro de auditoría', async () => {
  respuestas = [[usuarioPrueba], [{ intentos_fallidos: 1 }], [], []];
  const resultado = await request('/api/auth/login', {
    method: 'POST', body: { correo: usuarioPrueba.correo, contraseña: 'password-de-prueba' },
  });
  assert.equal(resultado.status, 200);
  const token = jwt.verify(resultado.body.token, process.env.JWT_SECRET);
  assert.equal(token.id, 71);
  assert.equal(token.rol, 'cliente');
  assert.equal(resultado.body.user.nombre, usuarioPrueba.nombre);
  assert.match(consultas[3].sql, /INSERT INTO login_logs/);
  assert.equal(consultas[3].params[4], 'Exitoso');
});

test('el quinto intento incorrecto bloquea la cuenta y conserva el 403', async () => {
  respuestas = [[usuarioPrueba], [{ intentos_fallidos: 5 }], [], []];
  const resultado = await request('/api/auth/login', {
    method: 'POST', body: { correo: usuarioPrueba.correo, contraseña: 'incorrecta' },
  });
  assert.equal(resultado.status, 403);
  assert.equal(resultado.body.message, 'Cuenta bloqueada durante 15 minutos por demasiados intentos.');
  assert.match(consultas[2].sql, /bloqueado_hasta = NOW\(\) \+ INTERVAL '15 minutes'/);
  assert.deepEqual(consultas[2].params, [71]);
  assert.equal(consultas[3].params[4], 'Cuenta bloqueada');
});

test('un usuario inexistente queda registrado en la auditoría', async () => {
  respuestas = [[], []];
  const resultado = await request('/api/auth/login', {
    method: 'POST', body: { correo: 'ausente@example.invalid', contraseña: 'incorrecta' },
  });
  assert.equal(resultado.status, 401);
  assert.equal(resultado.body.message, 'Correo o contraseña incorrectos.');
  assert.deepEqual(consultas[1].params.slice(0, 2), [null, 'ausente@example.invalid']);
});

test('una contraseña incorrecta responde igual que un correo inexistente', async () => {
  respuestas = [[usuarioPrueba], [{ intentos_fallidos: 2 }], []];
  const resultado = await request('/api/auth/login', {
    method: 'POST', body: { correo: usuarioPrueba.correo, contraseña: 'incorrecta' },
  });
  assert.deepEqual(resultado, { status: 401, body: { message: 'Correo o contraseña incorrectos.' } });
  assert.equal(consultas[2].params[4], 'Contraseña incorrecta');
});

test('un usuario desactivado o eliminado pierde el acceso aunque su token no haya vencido', async () => {
  const resultado = await request('/api/clientes/mi-servicio', { rol: 'cliente', activo: false });
  assert.equal(resultado.status, 401);
  assert.equal(consultas.length, 0);
});

test('el rol se toma de la base: un token que dice admin no sirve si la cuenta es cliente', async () => {
  sesiones.set(71, 'cliente');
  assert.equal((await request('/api/clientes', { token: tokenDe(71, 'admin') })).status, 403);
  assert.equal(consultas.length, 0);
});

test('un token de recuperación de contraseña no abre la API', async () => {
  sesiones.set(71, 'cliente');
  const token = jwt.sign({ id: 71, correo: 'prueba@example.invalid', proposito: 'password_reset' }, process.env.JWT_SECRET);
  assert.equal((await request('/api/clientes/mi-servicio', { token })).status, 401);
  assert.equal(consultas.length, 0);
});

test('un token de sesión no sirve para restablecer contraseñas', async () => {
  const token = jwt.sign({ id: 71, rol: 'cliente' }, process.env.JWT_SECRET);
  assert.equal((await request('/api/auth/reset-password', {
    method: 'POST', body: { token, contraseña: 'solo-para-pruebas' },
  })).status, 400);
  assert.equal(consultas.length, 0);
});

const mensajeRecuperacion = 'Si el correo está registrado, te enviaremos un enlace para restablecer tu contraseña.';

test('recuperar con un correo no registrado no revela que no existe', async () => {
  respuestas = [[]];
  const resultado = await request('/api/auth/recover-password', {
    method: 'POST', body: { correo: 'ausente@example.invalid' },
  });
  assert.deepEqual(resultado, { status: 200, body: { message: mensajeRecuperacion } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(correos.length, 0);
});

test('el enlace de recuperación usa FRONTEND_URL y el nombre va escapado', async () => {
  respuestas = [[{ ...usuarioPrueba, nombre: '<b>Ana</b>' }], [], []];
  const resultado = await request('/api/auth/recover-password', {
    method: 'POST', body: { correo: usuarioPrueba.correo },
  });
  assert.deepEqual(resultado, { status: 200, body: { message: mensajeRecuperacion } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(correos.length, 1);
  assert.match(correos[0].html, /https:\/\/sitio-de-prueba\.example\.invalid\/reset-password\/[\w-]+\.[\w-]+\.[\w-]+/);
  assert.doesNotMatch(correos[0].html, /localhost/);
  assert.doesNotMatch(correos[0].html, /<b>Ana<\/b>/);
  assert.match(correos[0].html, /&lt;b&gt;Ana&lt;\/b&gt;/);
});

test('las respuestas llevan cabeceras de seguridad (helmet)', async () => {
  const response = await fetch(baseURL + '/');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(response.headers.get('strict-transport-security'));
  assert.equal(response.headers.get('x-powered-by'), null);
  await response.json();
});

test('la creación de usuarios conserva el hash y los parámetros de persistencia', async () => {
  respuestas = [[], []];
  const resultado = await request('/api/usuarios', {
    rol: 'admin', method: 'POST', body: {
      nombre: 'Prueba', correo: 'prueba@example.invalid', contraseña: 'password-de-prueba', telefono: '', rol: 'cliente',
    },
  });
  assert.equal(resultado.status, 201);
  assert.equal(await bcrypt.compare('password-de-prueba', consultas[1].params[2]), true);
  assert.equal(consultas[1].params[4], 'cliente');
});

test('la actualización de clientes conserva los campos de servicio y facturación', async () => {
  respuestas = [[], [{ usuario_id: 71 }], [], []]; // BEGIN, UPDATE servicio, UPDATE usuario, COMMIT
  const resultado = await request('/api/clientes/8', {
    rol: 'admin', method: 'PUT', body: {
      usuario_id: 71, nombre: 'Prueba', correo: 'prueba@example.invalid', telefono: '',
      plan_id: 2, zona_id: 3, direccion: 'Dirección de prueba', estado: 'activo', dia_facturacion: 12, dias_vencimiento: 6,
    },
  });
  assert.equal(resultado.status, 200);
  assert.deepEqual(consultas[1].params, [2, 3, 'Dirección de prueba', 'activo', 12, 6, '8']);
});

test('el cambio de instalación autentica al administrador y conserva la auditoría', async () => {
  respuestas = [[usuarioPrueba], [{ fecha_instalacion: '2026-01-01' }], [], []];
  const resultado = await request('/api/clientes/8/fecha-instalacion', {
    rol: 'admin', method: 'PUT', body: {
      fecha_instalacion: '2026-01-02', password: 'password-de-prueba', motivo: 'Corrección documentada',
    },
  });
  assert.equal(resultado.status, 200);
  assert.deepEqual(consultas[3].params, ['8', 71, 'fecha_instalacion', '2026-01-01', '2026-01-02', 'Corrección documentada']);
});

test('publicar noticias deduplica los destinatarios y conserva parámetros seguros', async () => {
  respuestas = [[{ id: 71 }, { id: 72 }], [], [{ id: 9 }], [{ id: 1 }, { id: 2 }], []];
  const resultado = await request('/api/noticias', {
    rol: 'admin', method: 'POST', body: {
      titulo: ' Aviso ', contenido: ' Mensaje ', tipo: 'aviso', destinatario_tipo: 'especificos', usuario_ids: [71, 72, 71],
    },
  });
  assert.equal(resultado.status, 201);
  assert.equal(resultado.body.destinatarios, 2);
  assert.deepEqual(consultas[0].params, [71, 72]);
  assert.deepEqual(consultas.map((c) => c.sql.trim().split(/\s+/)[0].toUpperCase()), ['SELECT', 'BEGIN', 'INSERT', 'INSERT', 'COMMIT']);
  assert.deepEqual(consultas[3].params, [9, 'Aviso', 'Mensaje', 71, 72]);
  assert.match(consultas[3].sql, /IN \(@param3, @param4\)/);
});

test('el registro público conserva la creación del usuario y su cliente inicial', async () => {
  respuestas = [[], [], [{ id: 71, nombre: 'Prueba', correo: 'prueba@example.invalid', rol: 'cliente' }], [], []];
  const resultado = await request('/api/auth/register', {
    method: 'POST', body: { nombre: 'Prueba', correo: 'prueba@example.invalid', contraseña: 'password-de-prueba', telefono: '' },
  });
  assert.equal(resultado.status, 201);
  assert.equal(resultado.body.user.id, 71);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(correos.length, 1);
  assert.equal(consultas[3].params[0], 71);
  assert.match(consultas[3].params[1], /^WC-\d+$/);
});

test('el bloqueo de factura duplicada conserva el 409 y no hace escrituras', async (t) => {
  t.mock.method(console, 'error', () => {});
  respuestas = [[{ cliente_id: 8, usuario_id: 71 }], [{ id: 1, numero: 'FAC-PRUEBA' }]];
  const resultado = await request('/api/facturas', {
    rol: 'admin', method: 'POST', body: { cliente_id: 8, monto: 100, periodo: 'prueba', fecha_emision: '2026-01-01' },
  });
  assert.equal(resultado.status, 409);
  assert.ok(consultas.every(({ sql }) => !/INSERT|UPDATE|DELETE/.test(sql)));
});

test('reportes conserva los meses vacíos y distingue ausencia de datos de error', async () => {
  respuestas = [[{ total: 0 }], [{ total: 0 }], [{ total: 0 }], [{ total: 0 }], [], [], [], [], []];
  const resultado = await request('/api/reportes?meses=3', { rol: 'admin' });
  assert.equal(resultado.status, 200);
  assert.equal(resultado.body.ingresosMensuales.length, 3);
  assert.ok(resultado.body.ingresosMensuales.every(({ total }) => total === 0));
  assert.equal(consultas.length, 9);
});

test('un cliente responde a su ticket y se conserva la transición de estado', async () => {
  respuestas = [[{ id: 9, estado: 'Respondido' }], [], [], [], [], []];
  const resultado = await request('/api/tickets/9/mensajes', {
    rol: 'cliente', method: 'POST', body: { mensaje: ' Mensaje de prueba ' },
  });
  assert.equal(resultado.status, 201);
  assert.deepEqual(consultas[2].params, ['9', 71, 'Mensaje de prueba']);
  // El mensaje, su historial y el cambio de estado van en una sola transacción.
  assert.deepEqual(verbos(), ['SELECT', 'BEGIN', 'INSERT', 'INSERT', 'UPDATE', 'COMMIT']);
});

// ---------------------------------------------------------------------------
// Solicitudes de servicio (formulario público de Cobertura y Contacto)
// ---------------------------------------------------------------------------
const solicitudValida = {
  tipo: 'instalacion', nombre: 'Persona de Prueba', telefono: '300 123 4567',
  direccion: 'Calle 1 # 2-3', zona_id: 3, plan_id: 2,
};

test('una solicitud de instalación válida verifica zona y plan activos y se guarda', async () => {
  respuestas = [[{ id: 3 }], [{ id: 2 }], [{ id: 10, created_at: '2026-12-21T10:00:00Z' }]];
  const r = await request('/api/solicitudes', { method: 'POST', body: solicitudValida });
  assert.equal(r.status, 201);
  assert.equal(r.body.id, 10);
  assert.match(consultas[0].sql, /FROM zonas WHERE id = @param0 AND estado = TRUE/);
  assert.match(consultas[1].sql, /FROM planes WHERE id = @param0 AND estado = TRUE/);
  assert.match(consultas[2].sql, /INSERT INTO solicitudes/);
  assert.deepEqual(consultas[2].params,
    ['instalacion', 'Persona de Prueba', '300 123 4567', null, 'Calle 1 # 2-3', 3, 2, null]);
});

test('una solicitud de instalación sin teléfono ni dirección se rechaza sin consultar', async () => {
  const r = await request('/api/solicitudes', {
    method: 'POST', body: { ...solicitudValida, telefono: '', direccion: ' ' },
  });
  assert.equal(r.status, 400);
  assert.ok(r.body.campos.telefono);
  assert.ok(r.body.campos.direccion);
  assert.equal(consultas.length, 0);
});

test('una solicitud para una zona sin servicio no se guarda', async () => {
  respuestas = [[]];
  const r = await request('/api/solicitudes', { method: 'POST', body: solicitudValida });
  assert.equal(r.status, 400);
  assert.ok(r.body.campos.zona_id);
  assert.equal(consultas.length, 1);
});

test('un mensaje de contacto exige mensaje y un medio de respuesta', async () => {
  const r = await request('/api/solicitudes', {
    method: 'POST', body: { tipo: 'contacto', nombre: 'Persona de Prueba' },
  });
  assert.equal(r.status, 400);
  assert.ok(r.body.campos.mensaje);
  assert.ok(r.body.campos.telefono);
  assert.equal(consultas.length, 0);
});

test('el campo trampa para robots responde igual pero no guarda nada', async () => {
  const r = await request('/api/solicitudes', {
    method: 'POST', body: { ...solicitudValida, sitio_web: 'http://spam.example.invalid' },
  });
  assert.equal(r.status, 201);
  assert.equal(consultas.length, 0);
});

test('un cliente no puede ver las solicitudes', async () => {
  const r = await request('/api/solicitudes', { rol: 'cliente' });
  assert.equal(r.status, 403);
  assert.equal(consultas.length, 0);
});

test('el administrador lista solicitudes filtradas por estado', async () => {
  respuestas = [[{ id: 10, estado: 'nueva' }]];
  const r = await request('/api/solicitudes?estado=nueva', { rol: 'admin' });
  assert.equal(r.status, 200);
  assert.deepEqual(consultas[0].params, ['nueva']);
});

test('el administrador no puede poner un estado inexistente', async () => {
  const r = await request('/api/solicitudes/10', { rol: 'admin', method: 'PATCH', body: { estado: 'regalada' } });
  assert.equal(r.status, 400);
  assert.equal(consultas.length, 0);
});

test('el administrador marca una solicitud como contactada con nota', async () => {
  respuestas = [[{ id: 10, estado: 'contactada', nota: 'Llamar el lunes' }]];
  const r = await request('/api/solicitudes/10', {
    rol: 'admin', method: 'PATCH', body: { estado: 'contactada', nota: 'Llamar el lunes' },
  });
  assert.equal(r.status, 200);
  assert.deepEqual(consultas[0].params, ['contactada', 'Llamar el lunes', 10]);
});

test('un login sin contraseña o sin correo responde 400, no un error del servidor', async () => {
  for (const body of [{ correo: 'persona@example.invalid' }, { contraseña: 'algo' }, {}]) {
    const r = await request('/api/auth/login', { method: 'POST', body });
    assert.equal(r.status, 400);
  }
  assert.equal(consultas.length, 0);
});

test('el resumen del administrador trae lo pendiente en una sola consulta', async () => {
  respuestas = [[{
    clientes: 12, planes: 4, tickets: 9, zonas: 6, clientes_activos: 10, solicitudes_nuevas: 3,
    tickets_abiertos: 2, facturas_pendientes: 5, monto_pendiente: 400000, facturas_vencidas: 1, monto_vencido: 80000,
    pagos_por_confirmar: 2, monto_por_confirmar: 160000,
  }]];
  const r = await request('/api/dashboard', { rol: 'admin' });
  assert.equal(r.status, 200);
  assert.equal(consultas.length, 1);
  assert.deepEqual(r.body, {
    clientes: 12, planes: 4, tickets: 9, zonas: 6, clientes_activos: 10, solicitudes_nuevas: 3,
    tickets_abiertos: 2, facturas_pendientes: 5, monto_pendiente: 400000, facturas_vencidas: 1, monto_vencido: 80000,
    pagos_por_confirmar: 2, monto_por_confirmar: 160000,
  });
});

test('una zona sin nombre se rechaza antes de escribir', async () => {
  const r = await request('/api/zonas', { rol: 'admin', method: 'POST', body: { nombre: '  ', descripcion: 'x' } });
  assert.equal(r.status, 400);
  assert.equal(consultas.length, 0);
});

test('una zona nueva se guarda limpia y activa por defecto', async () => {
  respuestas = [[]];
  const r = await request('/api/zonas', { rol: 'admin', method: 'POST', body: { nombre: '  San José ', descripcion: '' } });
  assert.equal(r.status, 201);
  assert.deepEqual(consultas[0].params, ['San José', null, true]);
});

test('no se borra una zona con clientes: responde 409 y no ejecuta el DELETE', async () => {
  respuestas = [[{ total: 2 }]];
  const r = await request('/api/zonas/5', { rol: 'admin', method: 'DELETE' });
  assert.equal(r.status, 409);
  assert.match(r.body.message, /clientes/);
  assert.ok(consultas.every(({ sql }) => !/DELETE/.test(sql)));
});

test('una zona sin clientes sí se puede borrar', async () => {
  respuestas = [[{ total: 0 }], [{ id: 5 }]];
  const r = await request('/api/zonas/5', { rol: 'admin', method: 'DELETE' });
  assert.equal(r.status, 200);
  assert.match(consultas[1].sql, /DELETE FROM zonas/);
});

test('crear cliente sin usuario_id responde 400 y no escribe', async () => {
  const r = await request('/api/clientes', { rol: 'admin', method: 'POST', body: { usuario_id: '', nombre: 'Nuevo', plan_id: '1', zona_id: '1', direccion: 'Calle 1' } });
  assert.equal(r.status, 400);
  assert.equal(consultas.length, 0);
});

test('editar cliente con un estado inventado responde 400 y no escribe', async () => {
  const r = await request('/api/clientes/3', { rol: 'admin', method: 'PUT', body: { usuario_id: 7, nombre: 'Ana', correo: 'ana@ejemplo.test', estado: 'borrado' } });
  assert.equal(r.status, 400);
  assert.equal(consultas.length, 0);
});

test('editar cliente convierte plan y zona vacíos en null y escribe en una transacción', async () => {
  respuestas = [[], [{ usuario_id: 7 }], [], []];
  const r = await request('/api/clientes/3', {
    rol: 'admin', method: 'PUT',
    body: { usuario_id: 7, nombre: ' Ana ', correo: 'ana@ejemplo.test', telefono: '', plan_id: '', zona_id: '', direccion: 'Calle 1', estado: 'activo', dia_facturacion: '', dias_vencimiento: '' },
  });
  assert.equal(r.status, 200);
  const sqls = consultas.map((c) => c.sql.trim().split(/\s+/)[0].toUpperCase());
  assert.deepEqual(sqls, ['BEGIN', 'UPDATE', 'UPDATE', 'COMMIT']);
  assert.deepEqual(consultas[1].params.slice(0, 6), [null, null, 'Calle 1', 'activo', null, null]);
  assert.deepEqual(consultas[2].params, ['Ana', 'ana@ejemplo.test', null, 7]);
});

test('contraseña equivocada al cambiar la instalación responde 403 (no 401, que cerraría la sesión) y no escribe', async () => {
  respuestas = [[usuarioPrueba]];
  const r = await request('/api/clientes/8/fecha-instalacion', {
    rol: 'admin', method: 'PUT', body: { fecha_instalacion: '2026-01-02', password: 'otra-clave-distinta', motivo: 'Corrección documentada' },
  });
  assert.equal(r.status, 403);
  assert.equal(consultas.length, 1);
});

test('una fecha de instalación inválida responde 400 sin consultar la base', async () => {
  const r = await request('/api/clientes/8/fecha-instalacion', {
    rol: 'admin', method: 'PUT', body: { fecha_instalacion: '2026-13-45', password: 'password-de-prueba', motivo: 'Corrección documentada' },
  });
  assert.equal(r.status, 400);
  assert.equal(consultas.length, 0);
});

test('una factura con fecha de emisión imposible responde 400 sin consultar la base', async () => {
  const r = await request('/api/facturas', { rol: 'admin', method: 'POST', body: { cliente_id: 8, monto: 80000, fecha_emision: '2026-02-30' } });
  assert.equal(r.status, 400);
  assert.equal(consultas.length, 0);
});

test('una factura que vence antes de emitirse responde 400 sin consultar la base', async () => {
  const r = await request('/api/facturas', {
    rol: 'admin', method: 'POST', body: { cliente_id: 8, monto: 80000, fecha_emision: '2026-12-10', fecha_vencimiento: '2026-12-01' },
  });
  assert.equal(r.status, 400);
  assert.equal(consultas.length, 0);
});

test('publicar una factura inserta, numera y avisa dentro de una sola transacción', async () => {
  respuestas = [
    [{ cliente_id: 8, usuario_id: 71, nombre: 'Ana', correo: 'ana@ejemplo.test' }], // cliente
    [], // sin duplicadas
    [], [{ id: 40, numero: 'FAC-01080' }], [], [], // BEGIN, INSERT, aviso, COMMIT
  ];
  const r = await request('/api/facturas', {
    rol: 'admin', method: 'POST',
    body: { cliente_id: 8, monto: 80000, periodo: 'Diciembre 2026', fecha_emision: '2026-12-01', fecha_vencimiento: '2026-12-11' },
  });
  assert.equal(r.status, 201);
  const primeras = consultas.map((c) => c.sql.trim().split(/\s+/)[0].toUpperCase());
  assert.deepEqual(primeras, ['SELECT', 'SELECT', 'BEGIN', 'INSERT', 'INSERT', 'COMMIT']);
  assert.match(consultas[3].params[0], /^FAC-\d{5}$/);
  assert.match(consultas[4].params[2], /FAC-01080/);
});

test('si el número al azar ya lo tiene otra factura, se prueba con otro y luego con más cifras', async () => {
  const repetido = [];
  respuestas = [
    [{ cliente_id: 8, usuario_id: 71, nombre: 'Ana', correo: 'ana@ejemplo.test' }], [], // cliente, BEGIN
    repetido, repetido, repetido, [{ id: 41, numero: 'FAC-201080' }], [], [], // cuatro INSERT, aviso, COMMIT
  ];
  const r = await request('/api/facturas', { rol: 'admin', method: 'POST', body: { cliente_id: 8, monto: 80000, fecha_emision: '2026-12-01' } });
  assert.equal(r.status, 201);
  assert.equal(r.body.factura.numero, 'FAC-201080');
  const intentos = consultas.filter(({ sql }) => /INSERT INTO facturas/.test(sql));
  for (const { sql } of intentos) assert.match(sql, /ON CONFLICT \(numero\) DO NOTHING/);
  const numeros = intentos.map(({ params }) => params[0]);
  assert.equal(new Set(numeros).size, 4);
  assert.deepEqual(numeros.map((n) => n.length - 'FAC-'.length), [5, 5, 5, 6]);
});

test('si no se consigue un número libre, no se publica nada y se dice', async () => {
  respuestas = [[{ cliente_id: 8, usuario_id: 71, nombre: 'Ana', correo: 'ana@ejemplo.test' }], ...Array.from({ length: 9 }, () => [])];
  const r = await request('/api/facturas', { rol: 'admin', method: 'POST', body: { cliente_id: 8, monto: 80000, fecha_emision: '2026-12-01' } });
  assert.equal(r.status, 500);
  const textos = consultas.map(({ sql }) => sql.trim());
  assert.equal(textos.at(-1), 'ROLLBACK');
  assert.ok(!textos.some((sql) => /INSERT INTO notificaciones/.test(sql)));
});

test('si falla el aviso al cliente, la factura no queda creada (ROLLBACK)', async (t) => {
  t.mock.method(console, 'error', () => {});
  respuestas = [
    [{ cliente_id: 8, usuario_id: 71, nombre: 'Ana', correo: 'ana@ejemplo.test' }], [],
    [], [{ id: 41, numero: 'FAC-01080' }], new Error('fallo simulado'), [],
  ];
  const r = await request('/api/facturas', {
    rol: 'admin', method: 'POST', body: { cliente_id: 8, monto: 80000, periodo: 'Diciembre 2026', fecha_emision: '2026-12-01' },
  });
  assert.equal(r.status, 500);
  assert.equal(consultas.at(-1).sql, 'ROLLBACK');
});

const SECRETO_INTERNO = 'relation "tabla_secreta" does not exist en ep-servidor-interno.neon.tech';

for (const [ruta, rol] of [['/api/tickets', 'admin'], ['/api/zonas', 'admin'], ['/api/facturas', 'admin'], ['/api/clientes', 'admin'], ['/api/planes', 'admin']]) {
  test(`un fallo inesperado en ${ruta} responde 500 sin el texto interno del error`, async (t) => {
    t.mock.method(console, 'error', () => {});
    respuestas = [new Error(SECRETO_INTERNO)];
    const r = await request(ruta, { rol });
    assert.equal(r.status, 500);
    assert.ok(!JSON.stringify(r.body).includes('tabla_secreta'), JSON.stringify(r.body));
    assert.ok(!JSON.stringify(r.body).includes('neon.tech'), JSON.stringify(r.body));
    assert.ok(r.body.message);
  });
}

test('un mensaje vacío en un ticket responde 400, no 500', async () => {
  const r = await request('/api/tickets/9/mensajes', { rol: 'cliente', method: 'POST', body: { mensaje: '   ' } });
  assert.equal(r.status, 400);
  assert.equal(consultas.length, 0);
});

test('los mensajes de un ticket ajeno responden 404', async (t) => {
  t.mock.method(console, 'error', () => {});
  respuestas = [[]];
  const r = await request('/api/tickets/9/mensajes', { rol: 'cliente' });
  assert.equal(r.status, 404);
});

test('quitar el técnico de un ticket guarda null y registra el cambio en una transacción', async () => {
  respuestas = [[{ id: 9, estado: 'Pendiente', prioridad: 'Media', tecnico_id: 4 }], [], [], [], []];
  const r = await request('/api/tickets/9', { rol: 'admin', method: 'PUT', body: { estado: 'En proceso', prioridad: 'Media', tecnico_id: '' } });
  assert.equal(r.status, 200);
  const primeras = consultas.map((c) => c.sql.trim().split(/\s+/)[0].toUpperCase());
  assert.deepEqual(primeras, ['SELECT', 'BEGIN', 'UPDATE', 'INSERT', 'COMMIT']);
  assert.deepEqual(consultas[2].params, ['En proceso', 'Media', null, '9']);
});

test('un técnico que no es un número responde 400 sin escribir', async () => {
  respuestas = [[{ id: 9, estado: 'Pendiente', prioridad: 'Media', tecnico_id: null }]];
  const r = await request('/api/tickets/9', { rol: 'admin', method: 'PUT', body: { tecnico_id: 'abc' } });
  assert.equal(r.status, 400);
  assert.ok(consultas.every(({ sql }) => !/UPDATE|INSERT/.test(sql)));
});

for (const [caso, cuerpo] of [
  ['contraseña corta', { nombre: 'Prueba', correo: 'prueba@example.invalid', contraseña: '1234567' }],
  ['sin contraseña', { nombre: 'Prueba', correo: 'prueba@example.invalid' }],
  ['correo inválido', { nombre: 'Prueba', correo: 'no-es-correo', contraseña: 'password-de-prueba' }],
  ['sin nombre', { nombre: '  ', correo: 'prueba@example.invalid', contraseña: 'password-de-prueba' }],
]) {
  test(`el registro público rechaza ${caso} sin consultar la base`, async () => {
    const r = await request('/api/auth/register', { method: 'POST', body: cuerpo });
    assert.equal(r.status, 400);
    assert.equal(consultas.length, 0);
  });
}

test('restablecer con una contraseña corta responde 400 sin consultar la base', async () => {
  const r = await request('/api/auth/reset-password', { method: 'POST', body: { token: 'x', contraseña: '123' } });
  assert.equal(r.status, 400);
  assert.match(r.body.message, /8 caracteres/);
  assert.equal(consultas.length, 0);
});

test('crear una cuenta desde el panel valida rol y contraseña antes de escribir', async () => {
  let r = await request('/api/usuarios', { rol: 'admin', method: 'POST', body: { nombre: 'Prueba', correo: 'p@example.invalid', contraseña: 'password-de-prueba', rol: 'superadmin' } });
  assert.equal(r.status, 400);
  r = await request('/api/usuarios', { rol: 'admin', method: 'POST', body: { nombre: 'Prueba', correo: 'p@example.invalid', rol: 'tecnico' } });
  assert.equal(r.status, 400);
  assert.equal(consultas.length, 0);
});

test('un administrador no puede quitarse su propio rol ni desactivarse', async () => {
  const sesion = await request('/api/usuarios/71', { rol: 'admin', method: 'PUT', body: { nombre: 'Yo', rol: 'admin', estado: false } });
  assert.equal(sesion.status, 400);
  const rol = await request('/api/usuarios/71', { rol: 'admin', method: 'PUT', body: { nombre: 'Yo', rol: 'cliente', estado: true } });
  assert.equal(rol.status, 400);
  assert.equal(consultas.length, 0);
});

test('la configuración exige sesión y solo el administrador la cambia', async () => {
  assert.equal((await request('/api/configuracion')).status, 401);
  const r = await request('/api/configuracion', { rol: 'cliente', method: 'PUT', body: { whatsapp: '3001234567' } });
  assert.equal(r.status, 403);
  assert.equal(consultas.length, 0);
});

test('un cliente lee el WhatsApp de la empresa; sin número guardado llega null', async () => {
  const vacia = { whatsapp: null, razon_social: null, nit: null, direccion: null, formas_pago: null };
  respuestas = [[{ clave: 'whatsapp', valor: '573001234567' }, { clave: 'otra_cosa', valor: 'no se muestra' }], []];
  assert.deepEqual(await request('/api/configuracion', { rol: 'cliente' }), { status: 200, body: { ...vacia, whatsapp: '573001234567' } });
  assert.deepEqual(await request('/api/configuracion', { rol: 'cliente' }), { status: 200, body: vacia });
});

for (const [escrito, guardado] of [
  ['300 123 4567', '573001234567'],
  ['+57 300-123-4567', '573001234567'],
  ['+1 (581) 430-4445', '15814304445'],
  ['', null],
]) {
  test(`el WhatsApp "${escrito}" se guarda como ${guardado}`, async () => {
    respuestas = [[]];
    const r = await request('/api/configuracion', { rol: 'admin', method: 'PUT', body: { whatsapp: escrito } });
    assert.deepEqual(r, { status: 200, body: { whatsapp: guardado } });
    assert.deepEqual(consultas[0].params, [['whatsapp'], [guardado], 71]);
  });
}

for (const malo of ['12345', 'abc', '6012345678', '+57 300 123 4567 ext 9', '+1234567890123456', 3001234567, null]) {
  test(`el WhatsApp ${JSON.stringify(malo)} responde 400 sin escribir`, async () => {
    const r = await request('/api/configuracion', { rol: 'admin', method: 'PUT', body: { whatsapp: malo } });
    assert.equal(r.status, 400);
    assert.ok(r.body.campos.whatsapp);
    assert.equal(consultas.length, 0);
  });
}

const guardarDatos = (body) => request('/api/configuracion', { rol: 'admin', method: 'PUT', body });

test('los datos para las facturas se guardan juntos, limpios y sin tocar el WhatsApp', async () => {
  respuestas = [[]];
  const r = await guardarDatos({
    razon_social: '  Redes   de Prueba\nS.A.S. ', nit: 'NIT 900.000.000-0', direccion: '', formas_pago: '  Nequi 300 \r\n\n\n Efectivo  ', rol: 'admin',
  });
  const guardado = { razon_social: 'Redes de Prueba S.A.S.', nit: 'NIT 900.000.000-0', direccion: null, formas_pago: 'Nequi 300\nEfectivo' };
  assert.deepEqual(r, { status: 200, body: guardado });
  assert.deepEqual(consultas[0].params, [Object.keys(guardado), Object.values(guardado), 71]);
});

test('un dato de la factura muy largo o que no es texto dice cuál es y no guarda nada', async () => {
  for (const [campo, valor] of [
    ['razon_social', 'x'.repeat(121)], ['nit', 'x'.repeat(41)], ['direccion', 'x'.repeat(201)], ['formas_pago', 'x'.repeat(501)],
    ['formas_pago', 'línea\n'.repeat(9)], ['nit', 900], ['direccion', null], ['formas_pago', { a: 1 }],
  ]) {
    const r = await guardarDatos({ razon_social: 'Bien', nit: '', direccion: '', formas_pago: '', [campo]: valor });
    assert.equal(r.status, 400, campo);
    assert.deepEqual(Object.keys(r.body.campos), [campo]);
  }
  assert.equal(consultas.length, 0);
});

test('guardar la configuración sin ningún dato conocido responde 400', async () => {
  for (const body of [{}, { clave: 'x' }, []]) assert.equal((await guardarDatos(body)).status, 400);
  assert.equal(consultas.length, 0);
});

test('editar una cuenta que no existe responde 404', async () => {
  respuestas = [[]];
  const r = await request('/api/usuarios/999', { rol: 'admin', method: 'PUT', body: { nombre: 'Prueba', rol: 'tecnico', estado: true } });
  assert.equal(r.status, 404);
});

test('editar una cuenta guarda rol y estado', async () => {
  respuestas = [[{ id: 9 }]];
  const r = await request('/api/usuarios/9', { rol: 'admin', method: 'PUT', body: { nombre: 'Prueba', telefono: '', rol: 'tecnico', estado: false } });
  assert.equal(r.status, 200);
  assert.deepEqual(consultas[0].params, ['Prueba', null, 'tecnico', false, '9']);
});

test('solo se ofrecen técnicos con la cuenta activa', async () => {
  respuestas = [[{ id: 4, nombre: 'Técnico' }]];
  assert.equal((await request('/api/tickets/tecnicos', { rol: 'admin' })).status, 200);
  assert.match(consultas[0].sql, /estado = TRUE/);
});

test('si falla el envío a las personas, el aviso no queda publicado (ROLLBACK)', async (t) => {
  t.mock.method(console, 'error', () => {});
  respuestas = [[], [{ id: 9 }], new Error('Fallo simulado de SQL'), []];
  const r = await request('/api/noticias', { rol: 'admin', method: 'POST', body: { titulo: 'Aviso', contenido: 'Mensaje', tipo: 'aviso' } });
  assert.equal(r.status, 500);
  assert.equal(consultas.at(-1).sql, 'ROLLBACK');
});

test('un aviso con un título de más de 200 letras responde 400 sin consultar la base', async () => {
  const r = await request('/api/noticias', { rol: 'admin', method: 'POST', body: { titulo: 'a'.repeat(201), contenido: 'Mensaje' } });
  assert.equal(r.status, 400);
  assert.match(r.body.message, /200/);
  assert.equal(consultas.length, 0);
});

// Técnico: solo lo que tiene asignado
test('un técnico solo lista los tickets que tiene asignados', async () => {
  respuestas = [[]];
  assert.equal((await request('/api/tickets', { rol: 'tecnico' })).status, 200);
  assert.match(consultas[0].sql, /t\.tecnico_id\s*=\s*@param0/);
  assert.deepEqual(consultas[0].params, [71]);
});

for (const ruta of ['', '/mensajes', '/historial']) {
  test(`un técnico no abre un ticket que no tiene asignado (${ruta || 'detalle'})`, async () => {
    respuestas = [[]];
    assert.equal((await request(`/api/tickets/9${ruta}`, { rol: 'tecnico' })).status, 404);
    assert.match(consultas[0].sql, /t\.tecnico_id\s*=\s*@param1/);
    assert.deepEqual(consultas[0].params, ['9', 71]);
  });
}

test('un técnico cambia el estado de su ticket y conserva la prioridad y la asignación', async () => {
  respuestas = [[{ id: 9, estado: 'Pendiente', prioridad: 'Media', tecnico_id: 71 }], [], [], [], []];
  const r = await request('/api/tickets/9', { rol: 'tecnico', method: 'PUT', body: { estado: 'En proceso' } });
  assert.equal(r.status, 200);
  assert.deepEqual(consultas[0].params, ['9', 71]);
  assert.deepEqual(consultas[2].params, ['En proceso', 'Media', 71, '9']);
});

test('un técnico no cambia un ticket ajeno', async () => {
  respuestas = [[]];
  const r = await request('/api/tickets/9', { rol: 'tecnico', method: 'PUT', body: { estado: 'Resuelto' } });
  assert.equal(r.status, 404);
  assert.equal(consultas.length, 1);
});

for (const [caso, estadoActual, cuerpo] of [
  ['la prioridad', 'Pendiente', { prioridad: 'Alta' }],
  ['el técnico asignado', 'Pendiente', { tecnico_id: 4 }],
  ['el estado a Cerrado', 'Resuelto', { estado: 'Cerrado' }],
  ['un ticket ya cerrado', 'Cerrado', { estado: 'En proceso' }],
]) {
  test(`un técnico no puede cambiar ${caso}`, async () => {
    respuestas = [[{ id: 9, estado: estadoActual, prioridad: 'Media', tecnico_id: 71 }]];
    const r = await request('/api/tickets/9', { rol: 'tecnico', method: 'PUT', body: cuerpo });
    assert.equal(r.status, 403);
    assert.equal(consultas.length, 1);
  });
}

test('un cliente no puede cambiar el estado de un ticket', async () => {
  const r = await request('/api/tickets/9', { rol: 'cliente', method: 'PUT', body: { estado: 'Resuelto' } });
  assert.equal(r.status, 403);
  assert.equal(consultas.length, 0);
});

for (const rol of ['cliente', 'tecnico']) {
  test(`las cifras generales de soporte no se le muestran a un ${rol}`, async () => {
    assert.equal((await request('/api/tickets/dashboard', { rol })).status, 403);
    assert.equal(consultas.length, 0);
  });
}

test('un técnico no puede consultar la ficha de un cliente', async () => {
  respuestas = [[]];
  assert.equal((await request('/api/clientes/8', { rol: 'tecnico' })).status, 404);
  assert.match(consultas[0].sql, /c\.usuario_id\s*=\s*@param1/);
  assert.deepEqual(consultas[0].params, ['8', 71]);
});

// Mi cuenta: la misma para los tres roles
const miCuenta = { id: 71, nombre: 'Ana', correo: 'ana@example.invalid', telefono: '300 123 4567', rol: 'cliente' };

for (const [metodo, ruta] of [['GET', '/yo'], ['PUT', '/yo'], ['PUT', '/yo/contrasena']]) {
  test(`mi cuenta exige sesión: ${metodo} ${ruta}`, async () => {
    assert.equal((await request(`/api/usuarios${ruta}`, { method: metodo, ...(metodo === 'PUT' ? { body: {} } : {}) })).status, 401);
    assert.equal(consultas.length, 0);
  });
}

for (const rol of ['admin', 'tecnico', 'cliente']) {
  test(`un ${rol} ve los datos de su propia cuenta`, async () => {
    respuestas = [[{ ...miCuenta, rol }]];
    assert.deepEqual(await request('/api/usuarios/yo', { rol }), { status: 200, body: { ...miCuenta, rol } });
    assert.deepEqual(consultas[0].params, [71]);
    assert.doesNotMatch(consultas[0].sql, /contraseña|\*/);
  });
}

test('en mi cuenta solo se cambian el nombre y el teléfono', async () => {
  respuestas = [[miCuenta]];
  const r = await request('/api/usuarios/yo', {
    rol: 'cliente', method: 'PUT',
    body: { nombre: ' Ana ', telefono: '300 123 4567', rol: 'admin', correo: 'otro@example.invalid', estado: false, id: 1 },
  });
  assert.deepEqual(r, { status: 200, body: miCuenta });
  assert.deepEqual(consultas[0].params, ['Ana', '300 123 4567', 71]);
  assert.doesNotMatch(consultas[0].sql, /(rol|correo|estado)\s*=/);
});

test('mi cuenta sin nombre o con un teléfono imposible responde 400 por campo, sin escribir', async () => {
  const r = await request('/api/usuarios/yo', { rol: 'cliente', method: 'PUT', body: { nombre: ' ', telefono: 'abc' } });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.body.campos).sort(), ['nombre', 'telefono']);
  assert.equal(consultas.length, 0);
});

test('cambiar mi contraseña con la actual equivocada responde 403 (no 401, que cerraría la sesión) y no escribe', async () => {
  respuestas = [[{ contraseña: usuarioPrueba.contraseña }]];
  const r = await request('/api/usuarios/yo/contrasena', { rol: 'cliente', method: 'PUT', body: { actual: 'otra-cosa', nueva: 'contraseña-nueva' } });
  assert.equal(r.status, 403);
  assert.ok(r.body.campos.actual);
  assert.equal(consultas.length, 1);
});

for (const [caso, cuerpo, campo] of [
  ['sin la actual', { nueva: 'contraseña-nueva' }, 'actual'],
  ['con una nueva corta', { actual: 'password-de-prueba', nueva: '1234567' }, 'nueva'],
  ['con la misma de antes', { actual: 'password-de-prueba', nueva: 'password-de-prueba' }, 'nueva'],
]) {
  test(`cambiar mi contraseña ${caso} responde 400 sin consultar la base`, async () => {
    const r = await request('/api/usuarios/yo/contrasena', { rol: 'cliente', method: 'PUT', body: cuerpo });
    assert.equal(r.status, 400);
    assert.ok(r.body.campos[campo]);
    assert.equal(consultas.length, 0);
  });
}

test('cambiar mi contraseña guarda la nueva cifrada en mi propia cuenta', async () => {
  respuestas = [[{ contraseña: usuarioPrueba.contraseña }], []];
  const r = await request('/api/usuarios/yo/contrasena', { rol: 'tecnico', method: 'PUT', body: { actual: 'password-de-prueba', nueva: 'contraseña-nueva' } });
  assert.equal(r.status, 200);
  assert.equal(await bcrypt.compare('contraseña-nueva', consultas[1].params[0]), true);
  assert.equal(consultas[1].params[1], 71);
  assert.ok(!JSON.stringify(r.body).includes('contraseña-nueva'));
});

test('cambiar mi contraseña tiene límite de intentos', async () => {
  sesiones.set(71, 'cliente');
  const r = await fetch(`${baseURL}/api/usuarios/yo/contrasena`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenDe(71, 'cliente')}` },
    body: '{}',
  });
  assert.equal(r.status, 400);
  assert.ok(r.headers.get('ratelimit-limit'));
});

// Ingresos al sistema
test('los ingresos al sistema llegan por páginas, no todos de una vez', async () => {
  respuestas = [[]];
  assert.equal((await request('/api/login-logs', { rol: 'admin' })).status, 200);
  assert.match(consultas[0].sql, /ORDER BY id DESC\s+LIMIT 50/);
  assert.deepEqual(consultas[0].params, []);
});

test('los ingresos se buscan por correo o IP, por resultado y desde un punto', async () => {
  respuestas = [[], []];
  await request('/api/login-logs?buscar=ana&resultado=fallidos&antes=50', { rol: 'admin' });
  assert.deepEqual(consultas[0].params, ['%ana%', 50]);
  assert.match(consultas[0].sql, /estado <> 'Exitoso'/);
  assert.match(consultas[0].sql, /id < @param1/);
  await request('/api/login-logs?resultado=exitosos&antes=abc', { rol: 'admin' });
  assert.deepEqual(consultas[1].params, []);
  assert.match(consultas[1].sql, /estado = 'Exitoso'/);
});

test('el catálogo público no revela cuántos clientes tiene cada plan', async () => {
  respuestas = [[{ id: 1, nombre: 'Hogar' }]];
  assert.equal((await request('/api/planes/public')).status, 200);
  assert.doesNotMatch(consultas[0].sql, /clientes|COUNT/i);
});

test('los correos de bienvenida y de recuperación llevan la marca SPEFIBER', async () => {
  respuestas = [[], [], [{ id: 71, nombre: 'Ana', correo: 'ana@example.invalid', rol: 'cliente' }], [], [], [usuarioPrueba], [], []];
  await request('/api/auth/register', { method: 'POST', body: { nombre: 'Ana', correo: 'ana@example.invalid', contraseña: 'password-de-prueba' } });
  await request('/api/auth/recover-password', { method: 'POST', body: { correo: usuarioPrueba.correo } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(correos.length, 2);
  for (const { subject, html } of correos) {
    assert.match(subject, /SPEFIBER/);
    assert.match(html, /SPEFIBER/);
    assert.doesNotMatch(subject + html, /space ?x|wificonnect/i);
    assert.doesNotMatch(html, /cid:/, 'sin imágenes adjuntas');
    assert.doesNotMatch(html, /\p{Extended_Pictographic}/u);
  }
});

// Quien se registra en el sitio tiene ficha, pero todavía no tiene plan
test('dar servicio a quien se registró en el sitio completa su ficha en vez de rechazarla', async () => {
  respuestas = [[{ id: 8, plan_id: null }], []];
  const r = await request('/api/clientes', { rol: 'admin', method: 'POST', body: { usuario_id: 71, plan_id: 2, zona_id: 3, direccion: ' Calle 1 ' } });
  assert.equal(r.status, 201);
  assert.match(consultas[1].sql, /UPDATE clientes/);
  assert.deepEqual(consultas[1].params, [2, 3, 'Calle 1', 8]);
});

test('una cuenta que ya tiene plan no recibe un segundo servicio', async () => {
  respuestas = [[{ id: 8, plan_id: 1 }]];
  const r = await request('/api/clientes', { rol: 'admin', method: 'POST', body: { usuario_id: 71, plan_id: 2, zona_id: 3 } });
  assert.equal(r.status, 409);
  assert.equal(consultas.length, 1);
});

test('quien no tiene plan no cuenta como cliente activo, ni en el resumen ni en los reportes', async () => {
  respuestas = [[{ clientes_activos: 1 }], [{ total: 1 }], [{ total: 0 }], [{ total: 0 }], [{ total: 0 }], [], [], [], [], []];
  await request('/api/dashboard', { rol: 'admin' });
  assert.match(consultas[0].sql, /estado = 'activo' AND plan_id IS NOT NULL/);
  await request('/api/reportes', { rol: 'admin' });
  assert.match(consultas[1].sql, /estado = 'activo' AND plan_id IS NOT NULL/);
});

test('la lista de cuentas dice quién espera plan', async () => {
  respuestas = [[{ id: 71, nombre: 'Ana', tiene_plan: false }]];
  assert.equal((await request('/api/usuarios', { rol: 'admin' })).status, 200);
  assert.match(consultas[0].sql, /plan_id IS NOT NULL AS tiene_plan/);
});

// ---------------------------------------------------------------------------
// Revisión de seguridad (24 de diciembre de 2026)
// ---------------------------------------------------------------------------
const verbos = () => consultas.map(({ sql }) => sql.trim().split(/\s+/)[0].toUpperCase());
const errorDeBase = (code, extra = {}) => Object.assign(new Error('detalle interno: tabla usuarios'), { code, ...extra });
const ingresar = (contraseña = 'password-de-prueba') =>
  request('/api/auth/login', { method: 'POST', body: { correo: usuarioPrueba.correo, contraseña } });

test('cambiar la contraseña cierra las demás sesiones y deja abierta la actual', async () => {
  respuestas = [[usuarioPrueba], [{ intentos_fallidos: 1 }], [], []];
  const { token } = (await ingresar()).body;
  sesiones.set(71, 'cliente');
  claves.set(71, usuarioPrueba.contraseña);
  respuestas = [[{ contraseña: usuarioPrueba.contraseña }], []];
  const cambio = await request('/api/usuarios/yo/contrasena', {
    token, method: 'PUT', body: { actual: 'password-de-prueba', nueva: 'contraseña-nueva' },
  });
  assert.equal(cambio.status, 200);
  claves.set(71, consultas.at(-1).params[0]); // lo que quedó guardado en la cuenta
  assert.equal((await request('/api/configuracion', { token })).status, 401);
  respuestas = [[]];
  assert.equal((await request('/api/configuracion', { token: cambio.body.token })).status, 200);
});

test('varios intentos a la vez no esquivan el límite: se cuentan en la base antes de comparar', async () => {
  // El sexto intento llega cuando otras cinco peticiones simultáneas ya gastaron el cupo.
  respuestas = [[usuarioPrueba], [{ intentos_fallidos: 6 }], [], []];
  const r = await ingresar();
  assert.equal(r.status, 403);
  assert.match(consultas[1].sql, /intentos_fallidos = intentos_fallidos \+ 1/);
  assert.match(consultas[2].sql, /bloqueado_hasta = NOW\(\) \+ INTERVAL '15 minutes'/);
});

test('una cuenta bloqueada no entra ni con la contraseña correcta', async () => {
  respuestas = [[usuarioPrueba], [], []]; // no se pudo contar el intento: sigue bloqueada
  const r = await ingresar();
  assert.equal(r.status, 403);
  assert.equal(r.body.message, 'Tu cuenta está bloqueada temporalmente. Intenta nuevamente más tarde.');
  assert.equal(consultas[2].params[4], 'Cuenta bloqueada');
});

test('un correo larguísimo también queda en el registro de ingresos, recortado', async () => {
  respuestas = [[], []];
  const correo = `${'a'.repeat(300)}@example.invalid`;
  assert.equal((await request('/api/auth/login', { method: 'POST', body: { correo, contraseña: 'x' } })).status, 401);
  assert.equal(consultas[1].params[1].length, 100);
});

test('el enlace de recuperación no se guarda tal cual, sirve una vez y desbloquea la cuenta', async () => {
  respuestas = [[usuarioPrueba], [], []];
  await request('/api/auth/recover-password', { method: 'POST', body: { correo: usuarioPrueba.correo } });
  await new Promise((resolve) => setImmediate(resolve));
  const enlace = correos[0].html.match(/reset-password\/([\w.-]+)/)[1];
  const guardado = consultas[2].params[1];
  assert.notEqual(guardado, enlace);

  consultas = [];
  respuestas = [[], [{ usuario_id: 71 }], [], []];
  const r = await request('/api/auth/reset-password', { method: 'POST', body: { token: enlace, contraseña: 'contraseña-nueva' } });
  assert.equal(r.status, 200);
  assert.deepEqual(verbos(), ['BEGIN', 'UPDATE', 'UPDATE', 'COMMIT']);
  assert.equal(consultas[1].params[0], guardado);
  assert.match(consultas[1].sql, /usado = FALSE/);
  assert.match(consultas[1].sql, /fecha_expiracion > NOW\(\)/);
  assert.equal(await bcrypt.compare('contraseña-nueva', consultas[2].params[0]), true);
  assert.match(consultas[2].sql, /bloqueado_hasta = NULL/);
});

test('un enlace de recuperación ya usado no cambia nada', async () => {
  respuestas = [[], [], []]; // BEGIN, ningún enlace disponible, ROLLBACK
  const token = jwt.sign({ id: 71, proposito: 'password_reset' }, process.env.JWT_SECRET);
  const r = await request('/api/auth/reset-password', { method: 'POST', body: { token, contraseña: 'contraseña-nueva' } });
  assert.equal(r.status, 400);
  assert.deepEqual(verbos(), ['BEGIN', 'UPDATE', 'ROLLBACK']);
});

test('si falla la ficha del cliente, el registro no deja una cuenta a medias', async (t) => {
  t.mock.method(console, 'error', () => {});
  respuestas = [[], [], [{ id: 71, correo: 'nuevo@example.invalid' }], new Error('falla'), []];
  const r = await request('/api/auth/register', { method: 'POST', body: { nombre: 'Prueba', correo: 'nuevo@example.invalid', contraseña: 'password-de-prueba' } });
  assert.equal(r.status, 500);
  assert.equal(consultas.at(-1).sql, 'ROLLBACK');
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(correos.length, 0);
});

test('dos registros a la vez con el mismo correo: el segundo recibe el aviso, no un error del servidor', async () => {
  respuestas = [[], [], errorDeBase('23505', { constraint: 'usuarios_correo_key' }), []];
  const r = await request('/api/auth/register', { method: 'POST', body: { nombre: 'Prueba', correo: 'nuevo@example.invalid', contraseña: 'password-de-prueba' } });
  assert.deepEqual(r, { status: 400, body: { message: 'El correo ya está registrado' } });
});

for (const facil of ['12345678', '87654321', '11111111', 'qwertyuiop', 'Password1', 'contraseña123', 'cliente2026', 'spefiber']) {
  test(`la contraseña "${facil}" se rechaza por fácil de adivinar`, async () => {
    const r = await request('/api/auth/register', { method: 'POST', body: { nombre: 'Prueba', correo: 'nuevo@example.invalid', contraseña: facil } });
    assert.equal(r.status, 400);
    assert.match(r.body.campos.contraseña, /fácil de adivinar/);
    assert.equal(consultas.length, 0);
  });
}

for (const correo of ['a,b@example.invalid', '<a>@example.invalid', 'a;b@example.invalid', '"a"@example.invalid', 'a(b)@example.invalid']) {
  test(`el correo ${correo} no sirve para una cuenta`, async () => {
    const r = await request('/api/auth/register', { method: 'POST', body: { nombre: 'Prueba', correo, contraseña: 'password-de-prueba' } });
    assert.equal(r.status, 400);
    assert.ok(r.body.campos.correo);
    assert.equal(consultas.length, 0);
  });
}

const crudo = async (path, opciones) => {
  const r = await fetch(baseURL + path, opciones);
  return { status: r.status, tipo: r.headers.get('content-type'), cache: r.headers.get('cache-control'), texto: await r.text() };
};

test('un JSON dañado responde 400 en JSON y sin rutas internas', async () => {
  const r = await crudo('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{mal' });
  assert.equal(r.status, 400);
  assert.match(r.tipo, /application\/json/);
  assert.doesNotMatch(r.texto, /node_modules|SyntaxError/);
});

test('un envío enorme se corta con 413 en JSON', async () => {
  const r = await crudo('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ correo: 'x'.repeat(200_000) }) });
  assert.equal(r.status, 413);
  assert.match(r.tipo, /application\/json/);
});

test('un sitio que no está permitido recibe 403 en JSON', async () => {
  const r = await crudo('/api/planes/public', { headers: { Origin: 'https://otro-sitio.example' } });
  assert.equal(r.status, 403);
  assert.match(r.tipo, /application\/json/);
});

test('una dirección que no existe responde 404 en JSON', async () => {
  const r = await crudo('/api/no-existe');
  assert.equal(r.status, 404);
  assert.match(r.tipo, /application\/json/);
});

test('las respuestas de la API no quedan guardadas en el navegador', async () => {
  respuestas = [[]];
  assert.equal((await crudo('/api/planes/public')).cache, 'no-store');
});

for (const [codigo, estado] of [['22P02', 400], ['22001', 400], ['22003', 400], ['22021', 400], ['23514', 400], ['23503', 409], ['23505', 409]]) {
  test(`un dato que la base rechaza (${codigo}) responde ${estado}, no 500`, async (t) => {
    t.mock.method(console, 'warn', () => {});
    respuestas = [errorDeBase(codigo)];
    const r = await request('/api/tickets/abc', { rol: 'admin' });
    assert.equal(r.status, estado);
    assert.doesNotMatch(r.body.message, /detalle interno/);
  });
}

const ticketValido = { asunto: 'Sin conexión', descripcion: 'Desde anoche', categoria: 'Conexión', prioridad: 'Alta' };
for (const [caso, cambio] of [
  ['con un asunto de más de 200 letras', { asunto: 'x'.repeat(201) }],
  ['con una descripción de más de 2000 letras', { descripcion: 'x'.repeat(2001) }],
  ['con un tema de más de 100 letras', { categoria: 'x'.repeat(101) }],
  ['con una urgencia inventada', { prioridad: 'Urgentísima' }],
  ['con un asunto que no es texto', { asunto: { a: 1 } }],
]) {
  test(`un ticket ${caso} responde 400 sin escribir`, async () => {
    const r = await request('/api/tickets', { rol: 'cliente', method: 'POST', body: { ...ticketValido, ...cambio } });
    assert.equal(r.status, 400);
    assert.equal(consultas.length, 0);
  });
}

test('un ticket y su historial se guardan juntos', async () => {
  respuestas = [[{ id: 8 }], [], [{ id: 9 }], [], []];
  const r = await request('/api/tickets', { rol: 'cliente', method: 'POST', body: ticketValido });
  assert.equal(r.status, 201);
  assert.equal(r.body.ticketId, 9);
  assert.deepEqual(verbos(), ['SELECT', 'BEGIN', 'INSERT', 'INSERT', 'COMMIT']);
  assert.deepEqual(consultas[2].params, [8, 'Sin conexión', 'Desde anoche', 'Conexión', 'Alta']);
});

test('un mensaje de más de 2000 letras o que no es texto responde 400 sin escribir', async () => {
  for (const mensaje of ['x'.repeat(2001), { a: 1 }]) {
    const r = await request('/api/tickets/9/mensajes', { rol: 'cliente', method: 'POST', body: { mensaje } });
    assert.equal(r.status, 400);
  }
  assert.equal(consultas.length, 0);
});

test('crear tickets, enviar mensajes y elegir el medio tiene límite por cuenta', async () => {
  for (const [method, ruta] of [['POST', '/api/tickets'], ['POST', '/api/tickets/9/mensajes'], ['PUT', '/api/tickets/9/canal']]) {
    sesiones.set(71, 'cliente');
    const r = await fetch(baseURL + ruta, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenDe(71, 'cliente')}` }, body: '{}' });
    assert.equal(r.status, 400);
    assert.ok(r.headers.get('ratelimit-limit'), ruta);
  }
});

for (const rol of ['cliente', 'tecnico']) {
  test(`un ${rol} no ve la lista de zonas del panel, que trae cuántos clientes hay en cada una`, async () => {
    assert.equal((await request('/api/zonas', { rol })).status, 403);
    assert.equal((await request('/api/zonas/3', { rol })).status, 403);
    assert.equal(consultas.length, 0);
  });
}

const planValido = { nombre: 'Hogar', velocidad: '300 Mbps', precio: 80000, descripcion: '' };
for (const [caso, cambio, campo] of [
  ['sin nombre', { nombre: ' ' }, 'nombre'],
  ['sin velocidad', { velocidad: undefined }, 'velocidad'],
  ['con un precio que no es número', { precio: 'abc' }, 'precio'],
  ['con precio cero', { precio: 0 }, 'precio'],
  ['con un precio imposible', { precio: 1e12 }, 'precio'],
]) {
  test(`un plan ${caso} responde 400 por campo, sin escribir`, async () => {
    for (const [method, ruta] of [['POST', '/api/planes'], ['PUT', '/api/planes/3']]) {
      const r = await request(ruta, { rol: 'admin', method, body: { ...planValido, ...cambio } });
      assert.equal(r.status, 400);
      assert.ok(r.body.campos[campo]);
    }
    assert.equal(consultas.length, 0);
  });
}

const fichaValida = { nombre: 'Ana Prueba', correo: 'ana@example.invalid', telefono: '', plan_id: 2, zona_id: 3, direccion: 'Calle 1', estado: 'activo' };
for (const [method, ruta, body, filas] of [
  ['PUT', '/api/planes/9', planValido, [[]]],
  ['DELETE', '/api/planes/9', undefined, [[]]],
  ['PUT', '/api/zonas/9', { nombre: 'San José' }, [[]]],
  ['DELETE', '/api/zonas/9', undefined, [[{ total: 0 }], []]],
  ['DELETE', '/api/clientes/9', undefined, [[]]],
  ['PUT', '/api/clientes/9', fichaValida, [[], [], []]], // BEGIN, ninguna ficha, ROLLBACK
]) {
  test(`${method} ${ruta} de algo que ya no existe responde 404, no «guardado»`, async () => {
    respuestas = filas;
    assert.equal((await request(ruta, { rol: 'admin', method, body })).status, 404);
  });
}

test('editar un cliente solo cambia la cuenta de ese cliente, no la que llegue en la petición', async () => {
  respuestas = [[], [{ usuario_id: 71 }], [], []];
  const r = await request('/api/clientes/8', { rol: 'admin', method: 'PUT', body: { ...fichaValida, usuario_id: 999 } });
  assert.equal(r.status, 200);
  assert.match(consultas[2].sql, /UPDATE usuarios/);
  assert.equal(consultas[2].params[3], 71);
});

test('confirmar con contraseña el cambio de instalación tiene límite de intentos', async () => {
  sesiones.set(71, 'admin');
  const r = await fetch(`${baseURL}/api/clientes/8/fecha-instalacion`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenDe(71, 'admin')}` }, body: '{}' });
  assert.equal(r.status, 400);
  assert.ok(r.headers.get('ratelimit-limit'));
});

for (const [ruta, cuerpo] of [
  ['/api/auth/register', { nombre: 'Prueba', contraseña: 'password-de-prueba' }],
  ['/api/solicitudes', { tipo: 'contacto', nombre: 'Prueba', mensaje: 'Hola, buenas' }],
]) {
  test(`un correo larguísimo en ${ruta} se rechaza al instante, sin trabar el servidor`, async () => {
    const inicio = performance.now();
    const r = await request(ruta, { method: 'POST', body: { ...cuerpo, correo: `a@${'.'.repeat(90_000)}@` } });
    assert.equal(r.status, 400);
    assert.ok(performance.now() - inicio < 500, 'validar el correo no puede tardar');
  });
}

// ---------------------------------------------------------------------------
// Por dónde se atiende un ticket: en el sitio o por WhatsApp (24 de diciembre de 2026)
// ---------------------------------------------------------------------------

const elegirCanal = (canal, opciones = {}) =>
  request('/api/tickets/9/canal', { rol: 'cliente', method: 'PUT', body: { canal }, ...opciones });

test('el cliente pasa su ticket a WhatsApp, o lo devuelve, y queda en el historial', async () => {
  for (const [antes, canal, accion] of [
    ['app', 'whatsapp', 'Pidió seguir por WhatsApp'],
    ['whatsapp', 'app', 'Pidió seguir por el sitio'],
  ]) {
    consultas = [];
    respuestas = [[{ id: 9, estado: 'Pendiente', canal: antes }], [], [], [], []];
    assert.equal((await elegirCanal(canal)).status, 200);
    assert.match(consultas[0].sql, /c\.usuario_id = @param1/, 'solo encuentra los tickets propios');
    assert.equal(consultas[1].sql, 'BEGIN');
    assert.match(consultas[2].sql, /UPDATE tickets\s+SET\s+canal/);
    assert.deepEqual(consultas[2].params, [canal, '9']);
    assert.match(consultas[3].sql, /INSERT INTO ticket_historial/);
    assert.deepEqual(consultas[3].params, ['9', 71, accion]);
    assert.equal(consultas[4].sql, 'COMMIT');
  }
});

test('elegir otra vez el mismo medio no repite el historial', async () => {
  respuestas = [[{ id: 9, estado: 'Pendiente', canal: 'whatsapp' }]];
  assert.equal((await elegirCanal('whatsapp')).status, 200);
  assert.equal(consultas.length, 1);
});

test('un medio desconocido se rechaza sin consultar la base', async () => {
  for (const canal of ['correo', '', null, ['app'], { a: 1 }, undefined]) {
    assert.equal((await elegirCanal(canal)).status, 400, JSON.stringify(canal));
  }
  assert.equal(consultas.length, 0);
});

test('solo el cliente dueño elige el medio, y no en un ticket cerrado', async () => {
  for (const rol of ['admin', 'tecnico']) assert.equal((await elegirCanal('whatsapp', { rol })).status, 403);
  assert.equal(consultas.length, 0);
  respuestas = [[]];
  assert.equal((await elegirCanal('whatsapp')).status, 404);
  respuestas = [[{ id: 9, estado: 'Cerrado', canal: 'app' }]];
  assert.equal((await elegirCanal('whatsapp')).status, 409);
});

test('si el cliente vuelve a escribir en el sitio, el ticket se atiende otra vez en el sitio', async () => {
  respuestas = [[{ id: 9, estado: 'Pendiente', canal: 'whatsapp' }], [], [], [], [], []];
  const r = await request('/api/tickets/9/mensajes', { rol: 'cliente', method: 'POST', body: { mensaje: 'Sigo por aquí' } });
  assert.equal(r.status, 201);
  const cambio = consultas.find(({ sql }) => /SET\s+canal/.test(sql));
  assert.deepEqual(cambio?.params, ['app', '9']);
});

test('la respuesta del equipo no cambia el medio que eligió el cliente', async () => {
  respuestas = [[{ id: 9, estado: 'Pendiente', canal: 'whatsapp' }], [], [], [], [], []];
  const r = await request('/api/tickets/9/mensajes', { rol: 'admin', method: 'POST', body: { mensaje: 'Te escribimos por WhatsApp' } });
  assert.equal(r.status, 201);
  assert.ok(!consultas.some(({ sql }) => /SET\s+canal/.test(sql)));
});

test('la lista y el detalle dicen qué medio eligió el cliente', async () => {
  respuestas = [[], [{ id: 9, canal: 'whatsapp' }]];
  await request('/api/tickets', { rol: 'admin' });
  const detalle = await request('/api/tickets/9', { rol: 'admin' });
  assert.match(consultas[0].sql, /t\.canal/);
  assert.match(consultas[1].sql, /t\.canal/);
  assert.equal(detalle.body.ticket.canal, 'whatsapp');
});

// ---------- Descargar y enviar facturas ----------
const NUMERO = 'FAC-01080';
const FACTURA = {
  numero: NUMERO, monto: 80000, periodo: 'Diciembre 2026', concepto: 'Internet Hogar',
  fecha_emision: '2026-12-01', fecha_vencimiento: '2999-12-31', estado: 'pendiente', created_at: '2026-12-01T10:00:00Z',
  cliente_nombre: 'Ana <b>Muñoz</b>', cliente_correo: 'ana@ejemplo.test', cliente_telefono: '3001234567',
  cliente_direccion: 'Calle 1 # 2-3', codigo_contrato: 'WC-7',
};
const EMPRESA = [{ clave: 'whatsapp', valor: '573001234567' }, { clave: 'nit', valor: 'NIT 900' }, { clave: 'formas_pago', valor: 'Nequi 300' }];
const publica = (codigo) => `/api/facturas/publica/${codigo}`;

test('el envío de una factura solo lo preparan su dueño y el administrador', async () => {
  assert.equal((await request('/api/facturas/FAC-01080/compartir')).status, 401);
  for (const rol of ['cliente', 'tecnico']) {
    consultas = [];
    respuestas = [[]];
    assert.equal((await request('/api/facturas/FAC-01080/compartir', { rol })).status, 404);
    assert.match(consultas[0].sql, /c\.usuario_id = @param1/);
    assert.deepEqual(consultas[0].params, [NUMERO, 71]);
  }
});

test('al administrador le llega el enlace, el celular del cliente y si el correo está funcionando', async () => {
  for (const disponible of [true, false]) {
    correoFunciona = disponible;
    respuestas = [[FACTURA]];
    const { status, body } = await request('/api/facturas/FAC-01080/compartir', { rol: 'admin' });
    assert.equal(status, 200);
    assert.equal(body.enlace, `https://sitio-de-prueba.example.invalid/factura/${body.codigo}`);
    assert.equal(body.telefono, '3001234567');
    assert.equal(body.correo_disponible, disponible);
  }
});

test('el enlace abre esa factura sin sesión y no muestra correo, teléfono, dirección ni números internos', async () => {
  respuestas = [[FACTURA]];
  const { codigo } = (await request('/api/facturas/FAC-01080/compartir', { rol: 'cliente' })).body;
  respuestas = [[FACTURA], EMPRESA];
  const r = await request(publica(codigo));
  assert.deepEqual(consultas[1].params, [NUMERO]);
  assert.deepEqual(r, {
    status: 200,
    body: {
      ok: true,
      factura: {
        numero: 'FAC-01080', cliente_nombre: 'Ana <b>Muñoz</b>', codigo_contrato: 'WC-7', concepto: 'Internet Hogar', periodo: 'Diciembre 2026',
        monto: 80000, fecha_emision: '2026-12-01', fecha_vencimiento: '2999-12-31', estado: 'pendiente',
      },
      empresa: { whatsapp: '573001234567', razon_social: null, nit: 'NIT 900', direccion: null, formas_pago: 'Nequi 300' },
    },
  });
});

for (const [caso, codigo, estado] of [
  ['inventado', 'fac-01080-abc-00000000000000000000000000000000', 404],
  ['de otra factura', codigoDeFactura(NUMERO).replace('01080', '01081'), 404],
  ['vencido', codigoDeFactura(NUMERO, Date.now() - 91 * 86_400_000), 410],
]) {
  test(`un enlace ${caso} responde ${estado} sin consultar la base, en la página y en el PDF`, async () => {
    for (const ruta of [publica(codigo), `${publica(codigo)}/pdf`]) assert.equal((await request(ruta)).status, estado);
    assert.equal(consultas.length, 0);
  });
}

test('el código de una factura no sirve como sesión', async () => {
  assert.equal((await request('/api/facturas/mias', { token: codigoDeFactura(NUMERO) })).status, 401);
});

test('si borraron la factura, su enlace responde 404', async () => {
  respuestas = [[], []];
  for (const ruta of ['', '/pdf']) assert.equal((await request(publica(codigoDeFactura(NUMERO)) + ruta)).status, 404);
});

test('el PDF se descarga con el nombre de la factura y sin quedar guardado en el navegador', async () => {
  respuestas = [[FACTURA], EMPRESA];
  const r = await fetch(`${baseURL}${publica(codigoDeFactura(NUMERO))}/pdf`);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'application/pdf');
  assert.equal(r.headers.get('content-disposition'), 'attachment; filename="Factura-FAC-01080.pdf"');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');
});

const enviarCorreo = (opciones) => request('/api/facturas/FAC-01080/correo', { method: 'POST', body: { to: 'otra@ejemplo.test' }, ...opciones });

test('el correo sale solo al correo del cliente, con el PDF adjunto y sin interpretar su nombre como HTML', async () => {
  for (const rol of ['admin', 'cliente']) {
    correos = [];
    respuestas = [[FACTURA], EMPRESA];
    const r = await enviarCorreo({ rol });
    assert.equal(r.status, 200);
    assert.match(r.body.message, /ana@ejemplo\.test/);
    assert.equal(correos.length, 1);
    const [{ to, subject, html, attachments }] = correos;
    assert.equal(to, 'ana@ejemplo.test');
    assert.match(subject, /FAC-01080/);
    assert.match(html, /Ana &lt;b&gt;Muñoz&lt;\/b&gt;/);
    assert.match(html, /80\.000/);
    assert.match(html, /Nequi 300/);
    assert.match(html, /https:\/\/sitio-de-prueba\.example\.invalid\/factura\/fac-01080-/);
    assert.equal(attachments.length, 1);
    assert.equal(attachments[0].filename, 'Factura-FAC-01080.pdf');
    assert.equal(attachments[0].contentType, 'application/pdf');
    assert.equal(attachments[0].content.subarray(0, 5).toString(), '%PDF-');
  }
});

test('una factura pagada se manda como pagada, sin decir cómo pagar', async () => {
  respuestas = [[{ ...FACTURA, estado: 'pagada' }], EMPRESA];
  assert.equal((await enviarCorreo({ rol: 'admin' })).status, 200);
  assert.match(correos[0].html, /pagada/);
  assert.doesNotMatch(correos[0].html, /Nequi|vence/i);
});

test('nadie envía por correo la factura de otra persona, ni una anulada', async () => {
  assert.equal((await enviarCorreo()).status, 401);
  respuestas = [[]];
  assert.equal((await enviarCorreo({ rol: 'cliente' })).status, 404);
  respuestas = [[{ ...FACTURA, estado: 'anulada' }]];
  assert.equal((await enviarCorreo({ rol: 'admin' })).status, 409);
  assert.equal(correos.length, 0);
});

test('si el correo no sale, se dice; no responde que se envió', async () => {
  correoFunciona = false;
  respuestas = [[FACTURA], EMPRESA];
  const r = await enviarCorreo({ rol: 'admin' });
  assert.equal(r.status, 502);
  assert.match(r.body.message, /no salió/);
});

test('el estado de una factura se cambia por su número', async () => {
  respuestas = [[{ ...FACTURA, estado: 'pagada' }], []];
  const cambiar = (numero) => request(`/api/facturas/${numero}/estado`, { rol: 'admin', method: 'PUT', body: { estado: 'pagada' } });
  assert.equal((await cambiar(NUMERO)).status, 200);
  assert.match(consultas[0].sql, /WHERE numero = @param1/);
  assert.deepEqual(consultas[0].params, ['pagada', NUMERO]);
  assert.equal((await cambiar('40')).status, 404);
});

// ---------- El cliente avisa que pagó y la empresa lo confirma ----------
const AVISADA = { ...FACTURA, usuario_id: 71, pago_avisado_en: '2026-12-05T15:00:00Z', pago_nota: 'Nequi, ref. 123', pago_rechazo: null };
const pasos = () => consultas.map(({ sql }) => sql.trim().split(/\s+/).slice(0, 3).join(' '));
const conEspacios = (texto) => texto.replace(/\u00a0/g, ' ');
const RUTAS_AVISO = [
  ['su cuenta', `/api/facturas/${NUMERO}/pago`, { rol: 'cliente' }],
  ['el enlace, sin ingresar', `${publica(codigoDeFactura(NUMERO))}/pago`, {}],
];

for (const [desde, ruta, opciones] of RUTAS_AVISO) {
  const avisar = (body) => request(ruta, { ...opciones, method: 'POST', body });

  test(`desde ${desde}, el cliente avisa que pagó: la factura no queda pagada y a los administradores les llega`, async () => {
    respuestas = [[FACTURA], [], [{ numero: NUMERO }], [], []];
    assert.equal((await avisar({ nota: '  Nequi,\n ref.\u0000 123 ', estado: 'pagada', monto: 1 })).status, 200);
    assert.deepEqual(pasos(), ['SELECT f.numero, f.monto,', 'BEGIN', 'UPDATE facturas SET', 'INSERT INTO notificaciones', 'COMMIT']);
    const [, , cambio, aviso] = consultas;
    assert.deepEqual(cambio.params, ['Nequi, ref. 123', NUMERO]);
    assert.doesNotMatch(cambio.sql, /estado =|pagada/);
    assert.match(aviso.sql, /FROM usuarios\s+WHERE rol = 'admin' AND estado = TRUE/);
    assert.deepEqual(aviso.params.map(conEspacios), [
      'Pago por confirmar',
      'Ana <b>Muñoz</b> avisó que pagó la factura FAC-01080 por $ 80.000. Dice: Nequi, ref. 123',
    ]);
  });

  test(`desde ${desde}, la nota es opcional; si es muy larga o no es texto, se dice y no se guarda nada`, async () => {
    for (const nota of ['x'.repeat(201), 5, {}, ['a']]) {
      const r = await avisar({ nota });
      assert.equal(r.status, 400);
      assert.match(r.body.message, /200/);
    }
    assert.equal(consultas.length, 0);
    for (const body of [undefined, {}, { nota: null }, { nota: '   ' }]) {
      consultas = [];
      respuestas = [[FACTURA], [], [{ numero: NUMERO }], [], []];
      assert.equal((await avisar(body)).status, 200);
      assert.equal(consultas[2].params[0], null);
      assert.doesNotMatch(consultas[3].params[1], /Dice|null/);
    }
  });

  test(`desde ${desde}, no se avisa dos veces ni se avisa el pago de una factura pagada o anulada`, async () => {
    for (const [cambios, dice] of [
      [{ pago_avisado_en: '2026-12-05T15:00:00Z' }, /Ya avisaste/],
      [{ estado: 'pagada' }, /ya está pagada/],
      [{ estado: 'anulada' }, /anulada/],
    ]) {
      consultas = [];
      respuestas = [[{ ...FACTURA, ...cambios }]];
      const r = await avisar({});
      assert.equal(r.status, 409);
      assert.match(r.body.message, dice);
      assert.equal(consultas.length, 1);
    }
  });

  test(`desde ${desde}, si otro aviso o el pago se registró en ese instante, no se repite el aviso`, async () => {
    respuestas = [[FACTURA], [], [], []];
    assert.equal((await avisar({})).status, 409);
    assert.match(consultas[2].sql, /estado IN \('pendiente', 'vencida'\)\s+AND pago_avisado_en IS NULL/);
    assert.equal(consultas.at(-1).sql, 'ROLLBACK');
  });
}

test('solo el dueño de la factura avisa que la pagó', async () => {
  const avisar = (opciones) => request(`/api/facturas/${NUMERO}/pago`, { method: 'POST', body: {}, ...opciones });
  assert.equal((await avisar()).status, 401);
  for (const rol of ['admin', 'tecnico']) assert.equal((await avisar({ rol })).status, 403);
  assert.equal(consultas.length, 0);
  respuestas = [[]];
  assert.equal((await avisar({ rol: 'cliente' })).status, 404);
  assert.match(consultas[0].sql, /c\.usuario_id = @param1/);
  assert.deepEqual(consultas[0].params, [NUMERO, 71]);
});

test('con un enlace inventado o vencido no se avisa ningún pago', async () => {
  for (const [codigo, estado] of [
    ['fac-01080-abc-00000000000000000000000000000000', 404],
    [codigoDeFactura(NUMERO, Date.now() - 91 * 86_400_000), 410],
  ]) assert.equal((await request(`${publica(codigo)}/pago`, { method: 'POST', body: {} })).status, estado);
  assert.equal(consultas.length, 0);
});

test('el enlace dice cuándo se avisó y por qué no se confirmó, pero no la nota: el enlace se puede reenviar', async () => {
  respuestas = [[{ ...AVISADA, pago_rechazo: 'Llegaron $50.000' }], EMPRESA];
  const { factura } = (await request(publica(codigoDeFactura(NUMERO)))).body;
  assert.equal(factura.pago_avisado_en, AVISADA.pago_avisado_en);
  assert.equal(factura.pago_rechazo, 'Llegaron $50.000');
  assert.ok(!('pago_nota' in factura));
  assert.ok(!('usuario_id' in factura));
});

const responderPago = (body, opciones = { rol: 'admin' }) => request(`/api/facturas/${NUMERO}/pago`, { method: 'PUT', body, ...opciones });

test('el administrador confirma el pago: queda pagada y al cliente le llega', async () => {
  respuestas = [[AVISADA], [], [{ numero: NUMERO }], [], []];
  assert.equal((await responderPago({ recibido: true })).status, 200);
  assert.deepEqual(pasos().slice(1), ['BEGIN', 'UPDATE facturas SET', 'INSERT INTO notificaciones', 'COMMIT']);
  const [, , cambio, aviso] = consultas;
  assert.match(cambio.sql, /estado = 'pagada'/);
  assert.match(cambio.sql, /pago_avisado_en IS NOT NULL/);
  assert.deepEqual(aviso.params.map((p) => (typeof p === 'string' ? conEspacios(p) : p)), [
    71, 'Pago confirmado', 'Recibimos el pago de tu factura FAC-01080 por $ 80.000. Ya está pagada.',
  ]);
});

test('si el pago no llegó, la factura vuelve a quedar por pagar y al cliente se le dice por qué', async () => {
  for (const [motivo, guardado] of [
    [' Llegaron  $50.000 ', 'Llegaron $50.000'],
    [undefined, 'No nos aparece el pago.'],
  ]) {
    consultas = [];
    respuestas = [[AVISADA], [], [{ numero: NUMERO }], [], []];
    assert.equal((await responderPago({ recibido: false, motivo })).status, 200);
    const [, , cambio, aviso] = consultas;
    assert.match(cambio.sql, /pago_avisado_en = NULL/);
    assert.doesNotMatch(cambio.sql, /estado = /);
    assert.deepEqual(cambio.params, [guardado, NUMERO]);
    assert.equal(aviso.params[0], 71);
    assert.equal(aviso.params[1], 'No pudimos confirmar tu pago');
    assert.match(conEspacios(aviso.params[2]), /FAC-01080 por \$ 80\.000/);
    assert.ok(aviso.params[2].includes(guardado));
  }
});

test('solo el administrador responde un pago, diciendo si llegó o no', async () => {
  assert.equal((await responderPago({ recibido: true }, {})).status, 401);
  for (const rol of ['cliente', 'tecnico']) assert.equal((await responderPago({ recibido: true }, { rol })).status, 403);
  for (const body of [{}, { recibido: 'no' }, { recibido: 0 }, { recibido: false, motivo: 'x'.repeat(201) }]) {
    assert.equal((await responderPago(body)).status, 400);
  }
  assert.equal(consultas.length, 0);
});

test('un pago que ya no está por confirmar no se confirma ni se rechaza', async () => {
  for (const recibido of [true, false]) {
    for (const cambios of [{ estado: 'pagada' }, { pago_avisado_en: null }, { estado: 'anulada' }]) {
      consultas = [];
      respuestas = [[{ ...AVISADA, ...cambios }]];
      assert.equal((await responderPago({ recibido })).status, 409);
      assert.equal(consultas.length, 1);
    }
    // Otro administrador respondió en ese instante.
    respuestas = [[AVISADA], [], [], []];
    assert.equal((await responderPago({ recibido })).status, 409);
    assert.equal(consultas.at(-1).sql, 'ROLLBACK');
  }
  respuestas = [[]];
  assert.equal((await responderPago({ recibido: true })).status, 404);
});

test('al dejar una factura por pagar de nuevo se borra el aviso anterior; al pagarla o anularla se conserva', async () => {
  for (const [estado, borra] of [['pendiente', true], ['vencida', true], ['pagada', false], ['anulada', false]]) {
    consultas = [];
    respuestas = [[{ ...FACTURA, estado }]];
    assert.equal((await request(`/api/facturas/${NUMERO}/estado`, { rol: 'admin', method: 'PUT', body: { estado } })).status, 200);
    assert.equal(/pago_avisado_en = NULL, pago_nota = NULL, pago_rechazo = NULL/.test(consultas[0].sql), borra, estado);
  }
});

test('el correo de una factura con el pago avisado no la cobra ni dice que ya está pagada', async () => {
  respuestas = [[AVISADA], EMPRESA];
  assert.equal((await enviarCorreo({ rol: 'admin' })).status, 200);
  assert.match(correos[0].html, /falta confirmar el pago/);
  assert.doesNotMatch(correos[0].html, /ya está pagada|Nequi 300|vence/i);
});

test('el administrador ve qué dijo el cliente al avisar; el cliente ve en qué va su aviso', async () => {
  for (const [ruta, rol] of [['/api/facturas', 'admin'], ['/api/facturas/mias', 'cliente']]) {
    consultas = [];
    respuestas = [[]];
    assert.equal((await request(ruta, { rol })).status, 200);
    for (const columna of ['pago_avisado_en', 'pago_nota', 'pago_rechazo']) assert.match(consultas[0].sql, new RegExp(`f\\.${columna}`));
  }
});
