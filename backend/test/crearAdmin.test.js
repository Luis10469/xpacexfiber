import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/crear-admin.js', import.meta.url));

/** Ejecuta el script con una base inalcanzable: si valida bien, ni siquiera intenta conectarse. */
const crear = async (datos) => {
  const proceso = spawn(process.execPath, [script], {
    env: {
      ...process.env,
      DATABASE_URL: 'postgresql://nadie@127.0.0.1:1/ninguna',
      ADMIN_NOMBRE: 'Persona de Prueba',
      ADMIN_CORREO: 'persona@example.invalid',
      ADMIN_CLAVE: 'una-frase-larga-7391',
      ...datos,
    },
  });
  let salida = '';
  proceso.stderr.on('data', (d) => { salida += d; });
  proceso.stdout.on('data', (d) => { salida += d; });
  const [codigo] = await once(proceso, 'close');
  return { codigo, salida };
};

test('el administrador se crea con las mismas reglas de contraseña que el resto de cuentas', async () => {
  const facil = await crear({ ADMIN_CLAVE: '1234567890' });
  assert.equal(facil.codigo, 1);
  assert.match(facil.salida, /muy fácil de adivinar/);
  const corta = await crear({ ADMIN_CLAVE: 'x7!kQ2mZ9' });
  assert.match(corta.salida, /al menos 10 caracteres/);
});

test('el administrador no se crea con un correo mal escrito', async () => {
  const { codigo, salida } = await crear({ ADMIN_CORREO: 'persona@example' });
  assert.equal(codigo, 1);
  assert.match(salida, /correo válido/);
});

test('con datos correctos pasa a la base', async () => {
  const { codigo, salida } = await crear({});
  assert.equal(codigo, 1);
  assert.match(salida, /ECONNREFUSED/);
});
