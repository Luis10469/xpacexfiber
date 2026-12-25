import { query } from '../../config/db.js';

export const leer = () => query('SELECT clave, valor FROM configuracion');

/** Guarda varios datos a la vez, `{ clave: valor }`: quedan todos o ninguno. */
export const guardar = (valores, usuarioId) =>
  query(
    `INSERT INTO configuracion (clave, valor, actualizado_por)
     SELECT clave, valor, @param2::int
     FROM unnest(@param0::text[], @param1::text[]) AS nuevos (clave, valor)
     ON CONFLICT (clave) DO UPDATE
     SET valor = EXCLUDED.valor, actualizado_por = EXCLUDED.actualizado_por, updated_at = NOW()`,
    [Object.keys(valores), Object.values(valores), usuarioId]
  );
