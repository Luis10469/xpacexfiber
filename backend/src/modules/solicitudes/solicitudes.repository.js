import { query } from '../../config/db.js';

export const zonaActiva = (id) =>
  query('SELECT id FROM zonas WHERE id = @param0 AND estado = TRUE', [id]);

export const planActivo = (id) =>
  query('SELECT id FROM planes WHERE id = @param0 AND estado = TRUE', [id]);

export const crear = ({ tipo, nombre, telefono, correo, direccion, zona_id, plan_id, mensaje }) =>
  query(
    `INSERT INTO solicitudes (tipo, nombre, telefono, correo, direccion, zona_id, plan_id, mensaje)
     VALUES (@param0, @param1, @param2, @param3, @param4, @param5, @param6, @param7)
     RETURNING id, created_at`,
    [tipo, nombre, telefono, correo, direccion, zona_id, plan_id, mensaje]
  );

const COLUMNAS = `
  s.id, s.tipo, s.nombre, s.telefono, s.correo, s.direccion, s.mensaje, s.estado, s.nota,
  s.created_at, s.updated_at, s.zona_id, z.nombre AS zona, s.plan_id,
  p.nombre AS plan, p.velocidad AS plan_velocidad, p.precio AS plan_precio`;

export const listar = (estado) =>
  query(
    `SELECT ${COLUMNAS}
     FROM solicitudes s
     LEFT JOIN zonas z ON z.id = s.zona_id
     LEFT JOIN planes p ON p.id = s.plan_id
     ${estado ? 'WHERE s.estado = @param0' : ''}
     ORDER BY s.created_at DESC
     LIMIT 500`,
    estado ? [estado] : []
  );

export const actualizar = (id, estado, nota) =>
  query(
    `UPDATE solicitudes SET estado = @param0, nota = @param1, updated_at = NOW()
     WHERE id = @param2
     RETURNING id, estado, nota, updated_at`,
    [estado, nota, id]
  );
