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
let correos = [];
const consultaSimulada = async (sql, params = []) => {
      if (sql.startsWith('SELECT id, rol, correo FROM usuarios WHERE id = @param0 AND estado = TRUE')) {
        const rol = sesiones.get(params[0]);
        return rol ? [{ id: params[0], rol, correo: 'sesion@example.invalid' }] : [];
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
  namedExports: { sendMail: async (correo) => { correos.push(correo); return true; } },
});

const { default: app } = await import('../src/app.js');
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const baseURL = `http://127.0.0.1:${server.address().port}`;
after(() => new Promise((resolve) => server.close(resolve)));
beforeEach(() => { respuestas = []; consultas = []; inesperadas = 0; correos = []; sesiones.clear(); });
afterEach(() => {
  assert.equal(inesperadas, 0, 'No deben ejecutarse consultas fuera del escenario de prueba');
  assert.equal(respuestas.length, 0, 'Deben consumirse las respuestas SQL esperadas');
});

async function request(path, { rol, id = 71, method = 'GET', body, token, activo = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (rol && activo) sesiones.set(id, rol);
  if (rol) headers.Authorization = `Bearer ${jwt.sign({ id, rol }, process.env.JWT_SECRET)}`;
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
  respuestas = [[usuarioPrueba], [], []];
  const resultado = await request('/api/auth/login', {
    method: 'POST', body: { correo: usuarioPrueba.correo, contraseña: 'password-de-prueba' },
  });
  assert.equal(resultado.status, 200);
  const token = jwt.verify(resultado.body.token, process.env.JWT_SECRET);
  assert.equal(token.id, 71);
  assert.equal(token.rol, 'cliente');
  assert.equal(resultado.body.user.nombre, usuarioPrueba.nombre);
  assert.match(consultas[2].sql, /INSERT INTO login_logs/);
  assert.equal(consultas[2].params[4], 'Exitoso');
});

test('el quinto intento incorrecto bloquea la cuenta y conserva el 403', async () => {
  respuestas = [[{ ...usuarioPrueba, intentos_fallidos: 4 }], [], []];
  const resultado = await request('/api/auth/login', {
    method: 'POST', body: { correo: usuarioPrueba.correo, contraseña: 'incorrecta' },
  });
  assert.equal(resultado.status, 403);
  assert.equal(resultado.body.message, 'Cuenta bloqueada durante 15 minutos por demasiados intentos.');
  assert.equal(consultas[1].params[1], 71);
  assert.equal(consultas[2].params[4], 'Cuenta bloqueada');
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
  respuestas = [[{ ...usuarioPrueba, intentos_fallidos: 1 }], [], []];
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
  const token = jwt.sign({ id: 71, rol: 'admin' }, process.env.JWT_SECRET);
  assert.equal((await request('/api/clientes', { token })).status, 403);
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
  respuestas = [[], [], [], []]; // BEGIN, UPDATE usuario, UPDATE servicio, COMMIT
  const resultado = await request('/api/clientes/8', {
    rol: 'admin', method: 'PUT', body: {
      usuario_id: 71, nombre: 'Prueba', correo: 'prueba@example.invalid', telefono: '',
      plan_id: 2, zona_id: 3, direccion: 'Dirección de prueba', estado: 'activo', dia_facturacion: 12, dias_vencimiento: 6,
    },
  });
  assert.equal(resultado.status, 200);
  assert.deepEqual(consultas[2].params, [2, 3, 'Dirección de prueba', 'activo', 12, 6, '8']);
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
  respuestas = [[{ id: 71 }, { id: 72 }], [{ id: 9 }], [{ id: 1 }, { id: 2 }]];
  const resultado = await request('/api/noticias', {
    rol: 'admin', method: 'POST', body: {
      titulo: ' Aviso ', contenido: ' Mensaje ', tipo: 'aviso', destinatario_tipo: 'especificos', usuario_ids: [71, 72, 71],
    },
  });
  assert.equal(resultado.status, 201);
  assert.deepEqual(consultas[0].params, [71, 72]);
  assert.deepEqual(consultas[2].params, [9, 'Aviso', 'Mensaje', 71, 72]);
  assert.match(consultas[2].sql, /IN \(@param3, @param4\)/);
});

test('el registro público conserva la creación del usuario y su cliente inicial', async () => {
  respuestas = [[], [], [{ id: 71, nombre: 'Prueba', correo: 'prueba@example.invalid', rol: 'cliente' }], []];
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
  respuestas = [[{ id: 9, estado: 'Respondido' }], [], [], []];
  const resultado = await request('/api/tickets/9/mensajes', {
    rol: 'cliente', method: 'POST', body: { mensaje: ' Mensaje de prueba ' },
  });
  assert.equal(resultado.status, 201);
  assert.deepEqual(consultas[1].params, ['9', 71, 'Mensaje de prueba']);
  assert.equal(consultas.length, 4);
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
  }]];
  const r = await request('/api/dashboard', { rol: 'admin' });
  assert.equal(r.status, 200);
  assert.equal(consultas.length, 1);
  assert.deepEqual(r.body, {
    clientes: 12, planes: 4, tickets: 9, zonas: 6, clientes_activos: 10, solicitudes_nuevas: 3,
    tickets_abiertos: 2, facturas_pendientes: 5, monto_pendiente: 400000, facturas_vencidas: 1, monto_vencido: 80000,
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
  respuestas = [[{ total: 0 }], []];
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
  respuestas = [[], [], [], []];
  const r = await request('/api/clientes/3', {
    rol: 'admin', method: 'PUT',
    body: { usuario_id: 7, nombre: ' Ana ', correo: 'ana@ejemplo.test', telefono: '', plan_id: '', zona_id: '', direccion: 'Calle 1', estado: 'activo', dia_facturacion: '', dias_vencimiento: '' },
  });
  assert.equal(r.status, 200);
  const sqls = consultas.map((c) => c.sql.trim().split(/\s+/)[0].toUpperCase());
  assert.deepEqual(sqls, ['BEGIN', 'UPDATE', 'UPDATE', 'COMMIT']);
  assert.deepEqual(consultas[1].params, ['Ana', 'ana@ejemplo.test', null, 7]);
  assert.deepEqual(consultas[2].params.slice(0, 6), [null, null, 'Calle 1', 'activo', null, null]);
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
    [], [{ id: 40 }], [{ id: 40, numero: 'FAC-00040' }], [], [], // BEGIN, INSERT, UPDATE, aviso, COMMIT
  ];
  const r = await request('/api/facturas', {
    rol: 'admin', method: 'POST',
    body: { cliente_id: 8, monto: 80000, periodo: 'Diciembre 2026', fecha_emision: '2026-12-01', fecha_vencimiento: '2026-12-11' },
  });
  assert.equal(r.status, 201);
  const primeras = consultas.map((c) => c.sql.trim().split(/\s+/)[0].toUpperCase());
  assert.deepEqual(primeras, ['SELECT', 'SELECT', 'BEGIN', 'INSERT', 'UPDATE', 'INSERT', 'COMMIT']);
});

test('si falla el aviso al cliente, la factura no queda creada (ROLLBACK)', async (t) => {
  t.mock.method(console, 'error', () => {});
  respuestas = [
    [{ cliente_id: 8, usuario_id: 71, nombre: 'Ana', correo: 'ana@ejemplo.test' }], [],
    [], [{ id: 41 }], [{ id: 41, numero: 'FAC-00041' }], new Error('fallo simulado'), [],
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
  respuestas = [[{ valor: '573001234567' }], []];
  assert.deepEqual(await request('/api/configuracion', { rol: 'cliente' }), { status: 200, body: { whatsapp: '573001234567' } });
  assert.deepEqual(await request('/api/configuracion', { rol: 'cliente' }), { status: 200, body: { whatsapp: null } });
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
    assert.deepEqual(consultas[0].params, ['whatsapp', guardado, 71]);
  });
}

for (const malo of ['12345', 'abc', '6012345678', '+57 300 123 4567 ext 9', '+1234567890123456', 3001234567, undefined]) {
  test(`el WhatsApp ${JSON.stringify(malo)} responde 400 sin escribir`, async () => {
    const r = await request('/api/configuracion', { rol: 'admin', method: 'PUT', body: { whatsapp: malo } });
    assert.equal(r.status, 400);
    assert.ok(r.body.campos.whatsapp);
    assert.equal(consultas.length, 0);
  });
}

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
