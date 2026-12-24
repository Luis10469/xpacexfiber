import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const archivos = (carpeta) =>
  fs.readdirSync(carpeta, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(carpeta, e.name);
    return e.isDirectory() ? archivos(ruta) : /\.(jsx?|css|html)$/.test(e.name) ? [ruta] : [];
  });

const lineasCon = (patron) =>
  [...archivos(path.join(raiz, 'src')), path.join(raiz, 'index.html')].flatMap((ruta) =>
    fs
      .readFileSync(ruta, 'utf8')
      .split('\n')
      .flatMap((linea, i) => (patron.test(linea) ? [`${path.relative(raiz, ruta)}:${i + 1} ${linea.trim().slice(0, 80)}`] : []))
  );

test('no hay emojis en el frontend, ni en los comentarios', () => {
  // ©, ® y ™ cuentan como pictogramas en Unicode, pero son texto normal.
  assert.deepEqual(lineasCon(/(?![©®™])\p{Extended_Pictographic}/u), []);
});

test('la marca visible es SPEFIBER, sin los nombres viejos', () => {
  assert.deepEqual(lineasCon(/wifi ?connect|space ?x/i), []);
});

test('no vuelven los adornos de plantilla: degradados, vidrio, brillos ni botones que crecen', () => {
  assert.deepEqual(lineasCon(/bg-gradient|backdrop-blur|hover:scale|shadow-(xl|2xl)|(bg|text|border)-(slate|blue|cyan|purple)-\d/), []);
});
