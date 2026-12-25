import { after, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

// La app completa como corre en Render, sin .env, base ni correo. Cada petición
// llega con la cadena "persona, Cloudflare, red interna de Render", y los dos
// intermediarios cambian de una petición a otra.
process.env.NODE_ENV = 'production';
process.env.JWT_SECRET = 'clave-exclusiva-de-pruebas-sin-uso-real';
process.env.FRONTEND_URL = 'https://sitio-de-prueba.example.invalid';
process.env.SOLICITUD_RATE_LIMIT_MAX = '5';
delete process.env.TRUST_PROXY;
mock.module('dotenv', { defaultExport: { config() {} } });
const sinBase = async () => assert.fail('Un formulario vacío no debe llegar a la base');
mock.module(new URL('../src/config/db.js', import.meta.url).href, {
  namedExports: { query: sinBase, transaccion: sinBase },
});
mock.module(new URL('../src/config/mail.js', import.meta.url).href, {
  namedExports: { sendMail: sinBase, correoDisponible: () => false },
});

const { default: app } = await import('../src/app.js');
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
after(() => new Promise((resolve) => server.close(resolve)));

let salto = 0;
/** Envía un formulario vacío y devuelve cuántos envíos le quedan a esa persona. */
const quedan = async (cabeceraDeLaPersona) => {
  salto++;
  const r = await fetch(`http://127.0.0.1:${server.address().port}/api/solicitudes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-For': `${cabeceraDeLaPersona}, 172.70.0.${salto}, 10.0.0.${salto}`,
    },
    body: '{}',
  });
  assert.equal(r.status, 400);
  return Number(r.headers.get('ratelimit-remaining'));
};

test('en Render, una persona conserva su contador aunque cambien los intermediarios', async () => {
  assert.deepEqual([await quedan('192.0.2.10'), await quedan('192.0.2.10')], [4, 3]);
});

test('en Render, los intentos de una persona no gastan los de otra', async () => {
  assert.deepEqual([await quedan('192.0.2.20'), await quedan('192.0.2.21')], [4, 4]);
});

test('en Render, inventar una dirección no da intentos nuevos', async () => {
  assert.deepEqual([
    await quedan('203.0.113.7, 192.0.2.30'),
    await quedan('198.51.100.9, 192.0.2.30'),
  ], [4, 3]);
});
