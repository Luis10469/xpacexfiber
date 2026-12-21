import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';

await import('../src/config/db.js');

test('una fecha sin hora (DATE) llega como texto AAAA-MM-DD y no se corre por la zona horaria', () => {
  assert.equal(pg.types.getTypeParser(pg.types.builtins.DATE)('2026-12-18'), '2026-12-18');
});
