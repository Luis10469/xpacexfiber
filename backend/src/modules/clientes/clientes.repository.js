import { query, transaccion } from '../../config/db.js';

// Ejecuta fn(q) en una transacción; las funciones de abajo aceptan `q`.
export const enTransaccion = (fn) => transaccion(fn);

export const buscarPorIdVisible = async (id, usuario) => {
  const params = [id];
  const filtroPropietario = usuario.rol === "admin" ? "" : " AND c.usuario_id = @param1";
  if (filtroPropietario) {
    params.push(usuario.id);
  }
  const rows = await query(`
      SELECT
        c.id,
        c.usuario_id,
        c.plan_id,
        c.zona_id,
        c.codigo_contrato,
        c.direccion,
        c.estado,
        u.nombre,
        u.correo,
        u.telefono,
        p.nombre AS nombre_plan,
        z.nombre AS zona_nombre
      FROM clientes c
      INNER JOIN usuarios u ON c.usuario_id = u.id
      LEFT JOIN planes p ON c.plan_id = p.id
      LEFT JOIN zonas z ON c.zona_id = z.id
      WHERE c.id = @param0
      ${filtroPropietario}
      `, params);
  return rows;
};

export const listar = () => {
  return query(`
      SELECT
        c.id,
        c.usuario_id,
        c.plan_id,
        c.zona_id,
        c.codigo_contrato,
        u.nombre,
        u.correo,
        u.telefono,
        c.direccion,
        c.estado,
        p.nombre AS nombre_plan,
        p.precio AS precio_plan,
        z.nombre AS nombre_zona,
        c.fecha_instalacion,
        c.dia_facturacion,
        c.dias_vencimiento
      FROM clientes c
      INNER JOIN usuarios u ON c.usuario_id = u.id
      LEFT JOIN planes p ON c.plan_id = p.id
      LEFT JOIN zonas z ON c.zona_id = z.id
      ORDER BY c.id DESC
    `);
};

export const buscarMiServicio = usuarioId => {
  return query(`
      SELECT
        c.*,
        u.nombre,
        u.correo,
        u.telefono,
        p.nombre AS plan_nombre,
        p.velocidad,
        p.precio,
        z.nombre AS zona_nombre
      FROM clientes c
      INNER JOIN usuarios u ON c.usuario_id = u.id
      LEFT JOIN planes p ON c.plan_id = p.id
      LEFT JOIN zonas z ON c.zona_id = z.id
      WHERE c.usuario_id = @param0
      `, [usuarioId]);
};

export const crear = (usuario_id, plan_id, zona_id, codigo, direccion) => {
  return query(`
      INSERT INTO clientes
      (
        usuario_id,
        plan_id,
        zona_id,
        codigo_contrato,
        direccion,
        estado,
        fecha_instalacion
      )
      VALUES
      (
        @param0,
        @param1,
        @param2,
        @param3,
        @param4,
        'activo',
        CURRENT_DATE
      )
      `, [usuario_id, plan_id, zona_id, codigo, direccion]);
};

export const actualizarDatosUsuario = (nombre, correo, telefono, usuario_id, q = query) => {
  return q(`
      UPDATE usuarios
      SET
        nombre = @param0,
        correo = @param1,
        telefono = @param2
      WHERE id = @param3
      `, [nombre, correo, telefono, usuario_id]);
};

export const actualizarServicio = (plan_id, zona_id, direccion, estado, dia_facturacion, dias_vencimiento, id, q = query) => {
  return q(`
      UPDATE clientes
      SET
        plan_id = @param0,
        zona_id = @param1,
        direccion = @param2,
        estado = @param3,
        dia_facturacion = @param4,
        dias_vencimiento = @param5
      WHERE id = @param6
      RETURNING usuario_id
      `, [plan_id, zona_id, direccion, estado, dia_facturacion, dias_vencimiento, id]);
};

export const existePorUsuario = usuario_id => {
  return query('SELECT id, plan_id FROM clientes WHERE usuario_id = @param0', [usuario_id]);
};

// Primer servicio de quien ya tenía ficha porque se registró en el sitio.
export const asignarServicio = (plan_id, zona_id, direccion, id) => {
  return query(`
      UPDATE clientes
      SET
        plan_id = @param0,
        zona_id = @param1,
        direccion = @param2,
        estado = 'activo',
        fecha_instalacion = COALESCE(fecha_instalacion, CURRENT_DATE)
      WHERE id = @param3
      `, [plan_id, zona_id, direccion, id]);
};

export const suspender = id => {
  return query(`
      UPDATE clientes
      SET estado = 'suspendido'
      WHERE id = @param0
      RETURNING id
      `, [id]);
};

export const buscarAdministrador = usuario => {
  return query(`
      SELECT
        id,
        contraseña
      FROM usuarios
      WHERE id = @param0
      `, [usuario.id]);
};

export const buscarFechaInstalacion = id => {
  return query(`
      SELECT
        fecha_instalacion
      FROM clientes
      WHERE id = @param0
      `, [id]);
};

export const actualizarFecha = (fecha_instalacion, id) => {
  return query(`
      UPDATE clientes
      SET fecha_instalacion = @param0
      WHERE id = @param1
      `, [fecha_instalacion, id]);
};

export const registrarCambioFecha = (id, usuario, fechaAnterior, fecha_instalacion, motivo) => {
  return query(`
      INSERT INTO auditoria_clientes
      (
        cliente_id,
        administrador_id,
        campo,
        valor_anterior,
        valor_nuevo,
        motivo
      )
      VALUES
      (
        @param0,
        @param1,
        @param2,
        @param3,
        @param4,
        @param5
      )
      `, [id, usuario.id, "fecha_instalacion", fechaAnterior, fecha_instalacion, motivo]);
};
