import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';

// Prueba aislada del límite de intentos de autenticación (sin base ni correo).
process.env.AUTH_RATE_LIMIT_MAX = '3';
process.env.RATE_LIMIT_MAX = '3';
const { crearLimiteAuth, limiteCorreoFactura, limiteEscritura } = await import('../src/middleware/rateLimit.js');

/** Levanta una app mínima, hace las peticiones en orden y devuelve sus estados. */
const estadosDe = async (preparar, cabeceras) => {
  const app = express();
  preparar(app);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const estados = [];
    for (const headers of cabeceras) {
      estados.push((await fetch(`http://127.0.0.1:${server.address().port}/`, { method: 'POST', headers })).status);
    }
    return estados;
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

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

test('los ingresos correctos no gastan intentos: varios vecinos pueden compartir la misma IP', async () => {
  const estados = await estadosDe((app) => {
    app.post('/', crearLimiteAuth({ soloFallos: true }), (req, res) => res.sendStatus(Number(req.headers.responder)));
  }, [200, 200, 200, 200, 401, 401, 401, 200].map((responder) => ({ responder: String(responder) })));
  assert.deepEqual(estados, [200, 200, 200, 200, 401, 401, 401, 429]);
});

test('los mensajes se limitan por cuenta, no por IP', async () => {
  const estados = await estadosDe((app) => {
    app.post('/', (req, res, next) => { req.user = { id: req.headers.cuenta }; next(); }, limiteEscritura, (req, res) => res.sendStatus(201));
  }, ['1', '1', '1', '1', '2'].map((cuenta) => ({ cuenta })));
  assert.deepEqual(estados, [201, 201, 201, 429, 201]);
});

test('un cliente se manda pocas facturas por correo; el administrador puede mandar las del mes', async () => {
  const cuentas = [...Array(6).fill(['7', 'cliente']), ['8', 'cliente'], ...Array(6).fill(['1', 'admin'])];
  const estados = await estadosDe((app) => {
    app.post('/', (req, res, next) => { req.user = { id: req.headers.cuenta, rol: req.headers.rol }; next(); }, limiteCorreoFactura, (req, res) => res.sendStatus(200));
  }, cuentas.map(([cuenta, rol]) => ({ cuenta, rol })));
  assert.deepEqual(estados, [200, 200, 200, 200, 200, 429, 200, ...Array(6).fill(200)]);
});
