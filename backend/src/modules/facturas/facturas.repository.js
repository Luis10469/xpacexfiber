import { query, transaccion } from '../../config/db.js';

// Ejecuta fn(q) en una transacción; insertar, asignarNumero y notificarPublicacion aceptan `q`.
export const enTransaccion = (fn) => transaccion(fn);

export const obtenerFacturas = async (filtros = {}) => {
  const {
    estado,
    periodo,
    buscar
  } = filtros;
  const params = [];
  let sql = `
    SELECT
      f.id,
      f.numero,
      f.cliente_id,
      f.monto,
      f.periodo,
      f.concepto,
      f.fecha_emision,
      f.fecha_vencimiento,
      f.estado,
      f.created_at,
      u.nombre AS cliente_nombre,
      u.correo AS cliente_correo,
      c.codigo_contrato
    FROM facturas f
    INNER JOIN clientes c ON c.id = f.cliente_id
    INNER JOIN usuarios u ON u.id = c.usuario_id
    WHERE 1 = 1
  `;
  if (estado) {
    sql += ` AND f.estado = @param${params.length}`;
    params.push(estado);
  }
  if (periodo) {
    sql += ` AND f.periodo ILIKE @param${params.length}`;
    params.push(`%${periodo}%`);
  }
  if (buscar) {
    sql += `
      AND (
        u.nombre ILIKE @param${params.length}
        OR u.correo ILIKE @param${params.length}
        OR f.numero ILIKE @param${params.length}
      )
    `;
    params.push(`%${buscar}%`);
  }
  sql += ` ORDER BY f.id DESC`;
  return await query(sql, params);
};

export const obtenerMisFacturas = async (usuario, filtros = {}) => {
  const {
    estado
  } = filtros;
  const params = [usuario.id];
  let sql = `
    SELECT
      f.id,
      f.numero,
      f.monto,
      f.periodo,
      f.concepto,
      f.fecha_emision,
      f.fecha_vencimiento,
      f.estado
    FROM facturas f
    INNER JOIN clientes c ON c.id = f.cliente_id
    WHERE c.usuario_id = @param0
  `;
  if (estado) {
    sql += ` AND f.estado = @param${params.length}`;
    params.push(estado);
  }
  sql += ` ORDER BY f.fecha_emision DESC, f.id DESC`;
  return await query(sql, params);
};

export const puedeGestionarFacturas = usuario => usuario?.rol === "admin";

export const filtroPropietarioFactura = (usuario, params) => {
  if (puedeGestionarFacturas(usuario)) return "";
  params.push(usuario?.id);
  return ` AND c.usuario_id = @param${params.length - 1}`;
};

export const buscarPorIdVisible = async (id, usuario) => {
  const params = [id];
  const visibilidad = filtroPropietarioFactura(usuario, params);
  const rows = await query(`
    SELECT
      f.id,
      f.numero,
      f.cliente_id,
      f.monto,
      f.periodo,
      f.concepto,
      f.fecha_emision,
      f.fecha_vencimiento,
      f.estado,
      f.created_at,
      u.nombre AS cliente_nombre,
      u.correo AS cliente_correo,
      c.direccion AS cliente_direccion,
      c.codigo_contrato,
      p.nombre AS plan_nombre
    FROM facturas f
    INNER JOIN clientes c ON c.id = f.cliente_id
    INNER JOIN usuarios u ON u.id = c.usuario_id
    LEFT JOIN planes p ON p.id = c.plan_id
    WHERE f.id = @param0
    ${visibilidad}
    `, params);
  return rows;
};

export const buscarCliente = clienteId => {
  return query(`
    SELECT
      c.id AS cliente_id,
      u.id AS usuario_id,
      u.nombre,
      u.correo
    FROM clientes c
    INNER JOIN usuarios u ON u.id = c.usuario_id
    WHERE c.id = @param0
    `, [clienteId]);
};

export const buscarDuplicadas = (clienteId, periodo) => {
  return query(`SELECT id, numero FROM facturas WHERE cliente_id = @param0 AND periodo = @param1`, [clienteId, periodo]);
};

export const insertar = (clienteId, plan_id, montoNumerico, fecha_emision, fecha_vencimiento, periodo, concepto, estado, q = query) => {
  return q(`
    INSERT INTO facturas
    (
      cliente_id,
      plan_id,
      monto,
      fecha_emision,
      fecha_vencimiento,
      periodo,
      concepto,
      estado
    )
    VALUES
    (
      @param0,
      @param1,
      @param2,
      @param3,
      @param4,
      @param5,
      @param6,
      @param7
    )
    RETURNING id
    `, [clienteId, plan_id || null, montoNumerico, fecha_emision, fecha_vencimiento || null, periodo || null, concepto || null, estado]);
};

export const asignarNumero = (facturaId, q = query) => {
  return q(`
    UPDATE facturas
    SET numero = 'FAC-' || LPAD(id::text, GREATEST(5, LENGTH(id::text)), '0')
    WHERE id = @param0
    RETURNING *
    `, [facturaId]);
};

export const notificarPublicacion = (cliente, factura, periodoTexto, montoFormateado, q = query) => {
  return q(`
    INSERT INTO notificaciones
    (
      usuario_id,
      noticia_id,
      titulo,
      mensaje
    )
    VALUES
    (
      @param0,
      NULL,
      @param1,
      @param2
    )
    `, [cliente.usuario_id, "Nueva factura disponible", `Tu factura ${factura.numero}${periodoTexto} ya está disponible por $${montoFormateado}.`]);
};

export const actualizarEstado = (nuevoEstado, id) => {
  return query(`
    UPDATE facturas
    SET
      estado = @param0,
      updated_at = NOW()
    WHERE id = @param1
    RETURNING *
    `, [nuevoEstado, id]);
};
