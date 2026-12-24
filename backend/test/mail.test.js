import { mock, test } from 'node:test';
import assert from 'node:assert/strict';

// Correo simulado: nada sale a internet.
mock.module('dotenv', { defaultExport: { config() {} } });
const enviados = [];
mock.module('nodemailer', {
  defaultExport: {
    createTransport: () => ({
      sendMail: async (mensaje) => {
        enviados.push(mensaje);
        return { messageId: 'prueba' };
      },
    }),
  },
});
const { sendMail } = await import('../src/config/mail.js');

test('un correo sale liviano, sin imágenes adjuntas', async (t) => {
  t.mock.method(console, 'log', () => {});
  assert.equal(await sendMail({ to: 'ana@example.invalid', subject: 'Prueba', html: '<p>Hola</p>' }), true);
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0].to, 'ana@example.invalid');
  assert.deepEqual(enviados[0].attachments ?? [], []);
});
