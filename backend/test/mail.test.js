import { beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';

// Correo simulado: nada sale a internet.
mock.module('dotenv', { defaultExport: { config() {} } });
const enviados = [];
let ajustes;
let revisiones = 0;
let revisar = async () => true;
mock.module('nodemailer', {
  defaultExport: {
    createTransport: (opciones) => {
      ajustes = opciones;
      return {
        sendMail: async (mensaje) => {
          enviados.push(mensaje);
          return { messageId: 'prueba' };
        },
        verify: () => {
          revisiones += 1;
          return revisar();
        },
      };
    },
  },
});
const { comprobarCorreo, correoDisponible, sendMail } = await import('../src/config/mail.js');
beforeEach(() => {
  enviados.length = 0;
  revisiones = 0;
});

test('un correo sale liviano, sin imágenes adjuntas', async (t) => {
  t.mock.method(console, 'log', () => {});
  assert.equal(await sendMail({ to: 'ana@example.invalid', subject: 'Prueba', html: '<p>Hola</p>' }), true);
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0].to, 'ana@example.invalid');
  assert.deepEqual(enviados[0].attachments ?? [], []);
});

test('un correo lleva los archivos que se le adjuntan', async (t) => {
  t.mock.method(console, 'log', () => {});
  const attachments = [{ filename: 'a.pdf', content: Buffer.from('%PDF-') }];
  await sendMail({ to: 'ana@example.invalid', subject: 'Prueba', html: '', attachments });
  assert.deepEqual(enviados[0].attachments, attachments);
});

test('si el servidor de correo no contesta, se deja de esperar en segundos', () => {
  for (const espera of ['connectionTimeout', 'greetingTimeout', 'socketTimeout']) assert.ok(ajustes[espera] <= 20_000, espera);
});

test('el correo se da por disponible solo después de entrar bien al servidor', async (t) => {
  t.mock.method(console, 'warn', () => {});
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-24T12:00:00Z') });
  const minutos = (n) => t.mock.timers.tick(n * 60_000);
  const alTerminar = () => new Promise((listo) => { setImmediate(listo); });

  // Bloqueado: responde de una vez que no, y no insiste hasta que pase un rato.
  revisar = async () => { throw Object.assign(new Error('sin conexión'), { code: 'ETIMEDOUT' }); };
  await comprobarCorreo();
  assert.equal(correoDisponible(), false);
  assert.equal(revisiones, 1);

  // Lo configuran: la siguiente revisión lo nota sola, sin reiniciar nada.
  revisar = async () => true;
  minutos(6);
  assert.equal(correoDisponible(), false);
  await alTerminar();
  assert.equal(correoDisponible(), true);
  assert.equal(revisiones, 2);

  // Vuelve a fallar: deja de ofrecerse.
  revisar = async () => { throw new Error('clave cambiada'); };
  minutos(31);
  correoDisponible();
  await alTerminar();
  assert.equal(correoDisponible(), false);
  assert.equal(revisiones, 3);
});
