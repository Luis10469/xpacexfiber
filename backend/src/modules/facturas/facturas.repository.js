import { query, transaccion } from '../../config/db.js';

// Ejecuta fn(q) en una transacción; insertar y notificarPublicacion aceptan `q`.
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

// Sin el id: es consecutivo y le diría al cliente cuántas facturas hay.
export const obtenerMisFacturas = async (usuario, filtros = {}) => {
  const {
    estado
  } = filtros;
  const params = [usuario.id];
  let sql = `
    SELECT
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

const DETALLE = `
    SELECT
      f.numero,
      f.monto,
      f.periodo,
      f.concepto,
      f.fecha_emision,
      f.fecha_vencimiento,
      f.estado,
      f.created_at,
      u.nombre AS cliente_nombre,
      u.correo AS cliente_correo,
      u.telefono AS cliente_telefono,
      c.direccion AS cliente_direccion,
      c.codigo_contrato,
      p.nombre AS plan_nombre
    FROM facturas f
    INNER JOIN clientes c ON c.id = f.cliente_id
    INNER JOIN usuarios u ON u.id = c.usuario_id
    LEFT JOIN planes p ON p.id = c.plan_id
    WHERE f.numero = @param0
`;

export const buscarVisible = (numero, usuario) => {
  const params = [numero];
  const visibilidad = filtroPropietarioFactura(usuario, params);
  return query(DETALLE + visibilidad, params);
};

/** Sin mirar de quién es: solo para enlaces firmados, que ya dicen qué factura abren. */
export const buscarPorNumero = (numero) => query(DETALLE, [numero]);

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

/** Devuelve la factura creada, o nada si ese número ya lo tiene otra. */
export const insertar = ({ numero, clienteId, planId, monto, emision, vencimiento, periodo, concepto, estado }, q = query) => {
  return q(`
    INSERT INTO facturas
    (
      numero,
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
      @param7,
      @param8
    )
    ON CONFLICT (numero) DO NOTHING
    RETURNING *
    `, [numero, clienteId, planId, monto, emision, vencimiento, periodo, concepto, estado]);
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

export const actualizarEstado = (nuevoEstado, numero) => {
  return query(`
    UPDATE facturas
    SET
      estado = @param0,
      updated_at = NOW()
    WHERE numero = @param1
    RETURNING *
    `, [nuevoEstado, numero]);
};
