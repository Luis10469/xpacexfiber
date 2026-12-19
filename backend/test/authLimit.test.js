import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';

// Prueba aislada del límite de intentos de autenticación (sin base ni correo).
process.env.AUTH_RATE_LIMIT_MAX = '3';
const { crearLimiteAuth } = await import('../src/middleware/rateLimit.js');

test('el login se corta con 429 al pasar el límite de intentos por IP', async () => {
  const app = express();
  app.post('/login', crearLimiteAuth(), (req, res) => res.status(401).json({ message: 'no' }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/login`;
  try {
    const estados = [];
    for (let i = 0; i < 4; i++) {
      const r = await fetch(url, { method: 'POST' });
      estados.push(r.status);
      if (r.status === 429) {
        assert.equal((await r.json()).message, 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.');
      } else {
        await r.json();
      }
    }
    assert.deepEqual(estados, [401, 401, 401, 429]);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
