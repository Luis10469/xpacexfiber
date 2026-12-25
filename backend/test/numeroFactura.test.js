import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearNumeroFactura } from '../src/utils/numeroFactura.js';

test('el número es corto y conserva los ceros de la izquierda', () => {
  const numeros = Array.from({ length: 2000 }, () => crearNumeroFactura());
  for (const numero of numeros) assert.match(numero, /^FAC-\d{5}$/);
  assert.ok(numeros.some((n) => n.startsWith('FAC-0')), 'también salen números como FAC-01080');
  assert.match(crearNumeroFactura(8), /^FAC-\d{8}$/);
});

test('los números no siguen un orden que deje contar las facturas', () => {
  const valores = Array.from({ length: 5000 }, () => Number(crearNumeroFactura().slice(4)));
  const suben = valores.filter((n, i) => i && n > valores[i - 1]).length / valores.length;
  assert.ok(suben > 0.45 && suben < 0.55, `suben ${suben}`);
  // Se reparten por igual: ni empiezan en 1 ni se amontonan en una parte.
  for (let decena = 0; decena < 10; decena++) {
    const parte = valores.filter((n) => Math.floor(n / 10_000) === decena).length / valores.length;
    assert.ok(parte > 0.07 && parte < 0.13, `del ${decena}0000 en adelante: ${parte}`);
  }
});
