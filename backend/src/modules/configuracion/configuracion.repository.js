import { query } from '../../config/db.js';

export const leer = (clave) =>
  query('SELECT valor FROM configuracion WHERE clave = @param0', [clave]);

export const guardar = (clave, valor, usuarioId) =>
  query(
    `INSERT INTO configuracion (clave, valor, actualizado_por)
     VALUES (@param0, @param1, @param2)
     ON CONFLICT (clave) DO UPDATE
     SET valor = EXCLUDED.valor, actualizado_por = EXCLUDED.actualizado_por, updated_at = NOW()`,
    [clave, valor, usuarioId]
  );
