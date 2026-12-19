import { mock, test } from 'node:test';
import assert from 'node:assert/strict';

const consultas = [];
const parametros = [];
mock.module(new URL('../src/config/db.js', import.meta.url).href, {
  namedExports: {
    query: async (sql, params = []) => { consultas.push(sql); parametros.push(params); return []; },
  },
});

test('importar la tarea de retención no inicia consultas ni intervalos', async (t) => {
  const interval = t.mock.method(globalThis, 'setInterval', () => {
    throw new Error('No se debe programar trabajo durante la importación');
  });
  const job = await import('../src/jobs/ticketRetention.job.js');
  assert.equal(typeof job.programarLimpiezaMensajes, 'function');
  assert.equal(interval.mock.callCount(), 0);
  assert.equal(consultas.length, 0);
});

test('el servicio de retención conserva resumen y purga en ese orden, con SQL simulado', async (t) => {
  t.mock.method(console, 'log', () => {});
  const { ejecutarLimpiezaMensajes } = await import('../src/modules/tickets/ticketRetention.service.js');
  await ejecutarLimpiezaMensajes();
  assert.equal(consultas.length, 2);
  assert.match(consultas[0], /UPDATE t/);
  assert.match(consultas[1], /DELETE FROM ticket_mensajes/);
  assert.ok(consultas.every((sql) => sql.includes('NOW() - make_interval(days => @param0::int)')));
  assert.deepEqual(parametros, [[7], [7]]);
});
