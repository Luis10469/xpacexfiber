import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { crearPdfFactura, nombrePdf } from '../src/modules/facturas/facturas.pdf.js';

const factura = {
  numero: 'FAC-01080', cliente_nombre: 'Ana Muñoz', codigo_contrato: 'WC-7', cliente_direccion: 'Calle 1 # 2-3',
  concepto: 'Internet Hogar', periodo: 'Diciembre 2026', monto: 80000,
  fecha_emision: '2026-12-01', fecha_vencimiento: '2026-12-11', estado: 'pendiente',
};
const empresa = {
  razon_social: 'Redes de Prueba S.A.S.', nit: 'NIT 900.000.000-0', direccion: 'Carrera 4 # 5-6',
  whatsapp: '573001234567', formas_pago: 'Nequi 300 000 0000\nBanco de Prueba, ahorros 111',
};
const ANTES = new Date('2026-12-05T15:00:00Z');

/** El texto que se lee en el PDF: cada página va comprimida y sus letras, en hexadecimal. */
const leer = (pdf) => {
  const crudo = pdf.toString('latin1');
  let texto = '';
  for (const [, contenido] of crudo.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let pagina;
    try {
      pagina = inflateSync(Buffer.from(contenido, 'latin1')).toString('latin1');
    } catch {
      continue;
    }
    for (const [, linea] of pagina.matchAll(/\[(.*?)\] TJ/g)) {
      for (const [, hex] of linea.matchAll(/<([0-9a-f]*)>/g)) texto += new TextDecoder('windows-1252').decode(Buffer.from(hex, 'hex'));
      texto += '\n';
    }
  }
  return { texto: texto.replace(/[ \u00a0]+/g, ' '), paginas: crudo.match(/\/Type \/Page\b/g).length };
};
const crear = async (cambios = {}, negocio = empresa, ahora = ANTES) => leer(await crearPdfFactura({ ...factura, ...cambios }, negocio, ahora));

test('el PDF lleva los datos de la factura, del cliente y de la empresa en una sola hoja', async () => {
  const pdf = await crearPdfFactura(factura, empresa, ANTES);
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  const { texto, paginas } = leer(pdf);
  assert.equal(paginas, 1);
  for (const dato of [
    'FAC-01080', 'Ana Muñoz', 'WC-7', 'Calle 1 # 2-3', 'Internet Hogar', 'Diciembre 2026', '$ 80.000', '1 dic 2026', '11 dic 2026',
    'Redes de Prueba S.A.S.', 'NIT 900.000.000-0', 'Carrera 4 # 5-6', '+57 300 123 4567', 'Nequi 300 000 0000', 'Banco de Prueba, ahorros 111',
  ]) assert.ok(texto.includes(dato), `falta «${dato}» en:\n${texto}`);
});

test('lo que la empresa no ha llenado no aparece, ni escrito como null', async () => {
  const { texto } = await crear({ codigo_contrato: null, cliente_direccion: '', periodo: null, concepto: null, fecha_vencimiento: null }, {});
  assert.doesNotMatch(texto, /null|undefined|NaN|Cómo pagar|NIT|WhatsApp|Contrato|Vence/);
  assert.match(texto, /Servicio de internet/);
});

for (const [estado, ahora, dice] of [
  ['pendiente', ANTES, 'Por pagar'],
  ['pendiente', new Date('2026-12-12T04:59:00Z'), 'Por pagar'], // en Colombia todavía es 11
  ['pendiente', new Date('2026-12-12T05:01:00Z'), 'Vencida'],
  ['vencida', ANTES, 'Vencida'],
  ['pagada', ANTES, 'Pagada'],
  ['anulada', ANTES, 'Anulada'],
]) {
  test(`una factura ${estado} dice «${dice}» el ${ahora.toISOString()}`, async () => {
    const { texto } = await crear({ estado }, empresa, ahora);
    for (const palabra of ['Por pagar', 'Vencida', 'Pagada', 'Anulada']) assert.equal(texto.includes(palabra), palabra === dice, palabra);
    // Las cuentas para pagar solo sirven si todavía se debe.
    assert.equal(texto.includes('Nequi'), ['Por pagar', 'Vencida'].includes(dice));
  });
}

test('con el pago avisado dice «Por confirmar», sin cobrarla ni darla por pagada, aunque ya haya vencido', async () => {
  for (const ahora of [ANTES, new Date('2026-12-20T15:00:00Z')]) {
    const { texto, paginas } = await crear({ pago_avisado_en: '2026-12-04T15:00:00Z' }, empresa, ahora);
    assert.equal(paginas, 1);
    assert.match(texto, /Por confirmar/);
    assert.match(texto, /Cuando confirmemos el pago, descárgala otra vez/);
    assert.doesNotMatch(texto, /Por pagar|Vencida|Pagada|Nequi|Cuando la pagues/);
  }
  assert.match((await crear({ estado: 'pagada', pago_avisado_en: '2026-12-04T15:00:00Z' })).texto, /Pagada/);
});

test('los caracteres que la letra del PDF no tiene se quitan sin dañar el resto', async () => {
  const { texto } = await crear({ cliente_nombre: 'Jose\u0301 \u{1F600} Pen\u0303a', concepto: 'Internet \u4e2d «Hogar»' });
  assert.match(texto, /José Peña/);
  assert.match(texto, /Internet «Hogar»/);
});

test('con los datos más largos que se pueden guardar sigue siendo una hoja', async () => {
  const largo = (n) => 'Palabra larga '.repeat(40).slice(0, n).trim();
  const { paginas, texto } = await crear(
    { numero: 'FAC-88888888', cliente_nombre: largo(100), cliente_direccion: largo(200), concepto: largo(255), periodo: largo(50), codigo_contrato: 'W'.repeat(50), monto: 99999999 },
    { ...empresa, razon_social: largo(120), nit: largo(40), direccion: largo(200), formas_pago: `${'Una línea para pagar\n'.repeat(7)}Fin de la lista` }
  );
  assert.equal(paginas, 1);
  assert.match(texto, /Fin de la lista/);
  assert.match(texto, /FAC-88888888/, 'el número más largo cabe en un renglón');
  assert.match(texto, /99\.999\.999/);
});

test('el archivo se llama como la factura, sin nada raro', () => {
  assert.equal(nombrePdf(factura), 'Factura-FAC-01080.pdf');
  assert.equal(nombrePdf({ numero: 'A/1"\r\nX: y' }), 'Factura-A-1-X-y.pdf');
});
