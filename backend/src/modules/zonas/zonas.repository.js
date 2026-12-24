import { query } from '../../config/db.js';

export const listar = () => {
  return query(`
    SELECT z.id, z.nombre, z.descripcion, z.estado, COUNT(c.id)::int AS clientes
    FROM zonas z
    LEFT JOIN clientes c ON c.zona_id = z.id
    GROUP BY z.id
    ORDER BY z.nombre ASC`);
};

export const buscarPorId = id => {
  return query("SELECT * FROM zonas WHERE id=@param0", [id]);
};

export const crear = (nombre, descripcion, estado) => {
  return query(`
      INSERT INTO zonas
      (
        nombre,
        descripcion,
        estado
      )
      VALUES
      (
        @param0,
        @param1,
        @param2
      )
      `, [nombre, descripcion, estado]);
};

export const actualizar = (nombre, descripcion, estado, id) => {
  return query(`
      UPDATE zonas
      SET
        nombre = @param0,
        descripcion = @param1,
        estado = @param2
      WHERE id = @param3
      RETURNING id
      `, [nombre, descripcion, estado, id]);
};

export const listarPublicas = () => {
  return query(`
      SELECT
        id,
        nombre,
        descripcion
      FROM zonas
      WHERE estado = TRUE
      ORDER BY nombre
      `);
};

export const contarClientes = id => {
  return query("SELECT COUNT(*)::int AS total FROM clientes WHERE zona_id = @param0", [id]);
};

export const eliminar = id => {
  return query("DELETE FROM zonas WHERE id=@param0 RETURNING id", [id]);
};
