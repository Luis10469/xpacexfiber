import { test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'clave-exclusiva-de-pruebas-sin-uso-real';
const { codigoDeFactura, leerCodigoDeFactura } = await import('../src/utils/enlaceFactura.js');
const HOY = Date.parse('2026-12-24T12:00:00Z');
const DIA = 86_400_000;
const NUMERO = 'FAC-01080';

test('el código abre su factura y solo lleva letras, números y guiones', () => {
  for (const numero of [NUMERO, 'FAC-12345678']) {
    const codigo = codigoDeFactura(numero, HOY);
    assert.match(codigo, /^[0-9a-z-]+-[0-9a-f]{32}$/);
    assert.deepEqual(leerCodigoDeFactura(codigo, HOY), { numero, vencido: false });
  }
});

test('el código sirve 90 días y después avisa que venció', () => {
  const codigo = codigoDeFactura(NUMERO, HOY);
  assert.equal(leerCodigoDeFactura(codigo, HOY + 90 * DIA).vencido, false);
  assert.equal(leerCodigoDeFactura(codigo, HOY + 91 * DIA).vencido, true);
});

test('cambiar la factura, la fecha o la firma deja el código sin valor', () => {
  const partir = (codigo) => /^(.*)-(\w+)-(\w+)$/.exec(codigo).slice(1);
  const [numero, vence, firma] = partir(codigoDeFactura(NUMERO, HOY));
  const otraFirma = partir(codigoDeFactura('FAC-01081', HOY))[2];
  for (const falso of [
    `fac-01081-${vence}-${firma}`, `${numero}-zzz-${firma}`, `${numero}-${vence}-${otraFirma}`, `${numero}-${vence}-${firma.slice(1)}`,
    `${numero}-${vence}`, `${numero}-${vence}-${firma}\n`, '', NUMERO, jwt.sign({ numero: NUMERO, rol: 'admin' }, process.env.JWT_SECRET),
  ]) assert.equal(leerCodigoDeFactura(falso, HOY), null, JSON.stringify(falso));
});

test('un código hecho con otra clave no abre nada', () => {
  const codigo = codigoDeFactura(NUMERO, HOY);
  process.env.JWT_SECRET = 'otra-clave-de-pruebas';
  assert.equal(leerCodigoDeFactura(codigo, HOY), null);
  process.env.JWT_SECRET = 'clave-exclusiva-de-pruebas-sin-uso-real';
});
