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

export const listar = () => {
  return query(`
      SELECT
        id,
        usuario_id,
        correo,
        ip,
        navegador,
        estado,
        fecha
      FROM login_logs
      ORDER BY fecha DESC
    `);
};
