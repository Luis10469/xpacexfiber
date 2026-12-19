import { query } from '../../config/db.js';

export const listarActivos = () => {
  return query('SELECT * FROM planes WHERE estado = TRUE ORDER BY precio ASC');
};

export const listarPublicos = () => {
  return query(`
      SELECT

        p.id,
        p.nombre,
        p.velocidad,
        p.precio,
        p.descripcion,
        p.estado,

        COUNT(c.id) AS total_clientes

      FROM planes p

      LEFT JOIN clientes c
      ON c.plan_id = p.id

      WHERE p.estado = TRUE

      GROUP BY

        p.id,
        p.nombre,
        p.velocidad,
        p.precio,
        p.descripcion,
        p.estado

      ORDER BY total_clientes DESC, precio ASC
      `);
};

export const crear = (nombre, velocidad, precio, descripcion) => {
  return query(`INSERT INTO planes (nombre, velocidad, precio, descripcion)
       VALUES (@param0, @param1, @param2, @param3)`, [nombre, velocidad, precio, descripcion]);
};

export const actualizar = (nombre, velocidad, precio, descripcion, estado, id) => {
  return query(`UPDATE planes SET nombre = @param0, velocidad = @param1, precio = @param2,
       descripcion = @param3, estado = @param4 WHERE id = @param5`, [nombre, velocidad, precio, descripcion, estado, id]);
};

export const desactivar = id => {
  return query(`UPDATE planes SET estado = FALSE WHERE id = @param0`, [id]);
};
