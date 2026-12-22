import { query } from '../../config/db.js';

export const listar = () => {
  return query(`
      SELECT
        u.id,
        u.nombre,
        u.correo,
        u.telefono,
        u.rol,
        u.estado,

        CASE
          WHEN c.id IS NULL THEN 0
          ELSE 1
        END AS es_cliente

      FROM usuarios u

      LEFT JOIN clientes c
        ON c.usuario_id = u.id

      ORDER BY u.id DESC
    `);
};

export const buscarCorreo = correo => {
  return query("SELECT id FROM usuarios WHERE correo = @param0", [correo]);
};

export const crear = (nombre, correo, hash, telefono, rol) => {
  return query(`
      INSERT INTO usuarios
      (
        nombre,
        correo,
        contraseña,
        telefono,
        rol
      )
      VALUES
      (
        @param0,
        @param1,
        @param2,
        @param3,
        @param4
      )
      `, [nombre, correo, hash, telefono, rol]);
};

export const actualizar = (nombre, telefono, rol, estado, id) => {
  return query(`
      UPDATE usuarios
      SET
        nombre = @param0,
        telefono = @param1,
        rol = @param2,
        estado = @param3
      WHERE id = @param4
      RETURNING id
      `, [nombre, telefono, rol, estado, id]);
};

export const buscarClientePorUsuario = id => {
  return query(`
      SELECT id
      FROM clientes
      WHERE usuario_id = @param0
      `, [id]);
};

export const crearCliente = (id, codigo) => {
  return query(`
  INSERT INTO clientes
  (
    usuario_id,
    plan_id,
    zona_id,
    codigo_contrato,
    direccion,
    fecha_instalacion
  )
  VALUES
  (
    @param0,
    NULL,
    NULL,
    @param1,
    '',
    NULL
  )
  `, [id, codigo]);
};
