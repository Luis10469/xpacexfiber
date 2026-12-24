import { query } from '../../config/db.js';

export const registrar = (usuario_id, correo, ip, navegador, estado) => {
  return query(`
      INSERT INTO login_logs
      (
        usuario_id,
        correo,
        ip,
        navegador,
        estado
      )
      VALUES
      (
        @param0,
        @param1,
        @param2,
        @param3,
        @param4
      )
      `, [usuario_id, correo, ip, navegador, estado]);
};

// Del más nuevo al más viejo. `antes` es el último id que ya se mostró.
export const listar = ({ buscar, resultado, antes }) => {
  const params = [];
  const filtros = [];
  if (buscar) {
    filtros.push(`(correo ILIKE @param${params.length} OR ip ILIKE @param${params.length})`);
    params.push(`%${buscar}%`);
  }
  if (resultado === 'exitosos') filtros.push("estado = 'Exitoso'");
  if (resultado === 'fallidos') filtros.push("estado <> 'Exitoso'");
  if (antes) {
    filtros.push(`id < @param${params.length}`);
    params.push(antes);
  }
  return query(`
      SELECT id, usuario_id, correo, ip, navegador, estado, fecha
      FROM login_logs
      ${filtros.length ? `WHERE ${filtros.join(' AND ')}` : ''}
      ORDER BY id DESC
      LIMIT 50
    `, params);
};
