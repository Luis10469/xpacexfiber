import { query } from '../../config/db.js';

export const obtenerClientesActivos = async (zonaId, planId) => {
  const params = [];
  let sql = `SELECT COUNT(*) AS total FROM clientes WHERE estado = 'activo' AND plan_id IS NOT NULL`;
  if (zonaId) {
    sql += ` AND zona_id = @param${params.length}`;
    params.push(zonaId);
  }
  if (planId) {
    sql += ` AND plan_id = @param${params.length}`;
    params.push(planId);
  }
  const rows = await query(sql, params);
  return Number(rows[0]?.total) || 0;
};

export const obtenerIngresosMes = async (zonaId, planId) => {
  const params = [];
  const conFiltro = Boolean(zonaId || planId);
  let sql = `
    SELECT COALESCE(SUM(f.monto), 0) AS total
    FROM facturas f
    ${conFiltro ? "INNER JOIN clientes c ON c.id = f.cliente_id" : ""}
    WHERE f.estado = 'pagada'
      AND f.fecha_emision >= date_trunc('month', CURRENT_DATE)
      AND f.fecha_emision < date_trunc('month', CURRENT_DATE) + INTERVAL '1 month'
  `;
  if (zonaId) {
    sql += ` AND c.zona_id = @param${params.length}`;
    params.push(zonaId);
  }
  if (planId) {
    sql += ` AND c.plan_id = @param${params.length}`;
    params.push(planId);
  }
  const rows = await query(sql, params);
  return Number(rows[0]?.total) || 0;
};

export const obtenerTicketsAbiertos = async (zonaId, planId) => {
  const params = TICKETS_ABIERTOS.slice();
  const placeholdersEstados = TICKETS_ABIERTOS.map((_, i) => `@param${i}`).join(", ");
  let sql = `
    SELECT COUNT(*) AS total
    FROM tickets t
    INNER JOIN clientes c ON c.id = t.cliente_id
    WHERE t.estado IN (${placeholdersEstados})
  `;
  if (zonaId) {
    sql += ` AND c.zona_id = @param${params.length}`;
    params.push(zonaId);
  }
  if (planId) {
    sql += ` AND c.plan_id = @param${params.length}`;
    params.push(planId);
  }
  const rows = await query(sql, params);
  return Number(rows[0]?.total) || 0;
};

export const obtenerZonasCubiertas = async planId => {
  const params = [];
  let sql = `
    SELECT COUNT(DISTINCT z.id) AS total
    FROM zonas z
    INNER JOIN clientes c ON c.zona_id = z.id AND c.estado = 'activo'
    WHERE z.estado = TRUE
  `;
  if (planId) {
    sql += ` AND c.plan_id = @param${params.length}`;
    params.push(planId);
  }
  const rows = await query(sql, params);
  return Number(rows[0]?.total) || 0;
};

export const obtenerIngresosMensuales = async (zonaId, planId, meses) => {
  const params = [meses];
  const conFiltro = Boolean(zonaId || planId);
  let sql = `
    SELECT
      to_char(f.fecha_emision, 'YYYY-MM') AS periodo,
      COALESCE(SUM(f.monto), 0) AS total
    FROM facturas f
    ${conFiltro ? "INNER JOIN clientes c ON c.id = f.cliente_id" : ""}
    WHERE f.estado = 'pagada'
      AND f.fecha_emision >= date_trunc('month', CURRENT_DATE) - make_interval(months => @param0::int)
  `;
  if (zonaId) {
    sql += ` AND c.zona_id = @param${params.length}`;
    params.push(zonaId);
  }
  if (planId) {
    sql += ` AND c.plan_id = @param${params.length}`;
    params.push(planId);
  }
  sql += ` GROUP BY to_char(f.fecha_emision, 'YYYY-MM') ORDER BY periodo`;
  return await query(sql, params);
};

export const obtenerClientesPorZona = async planId => {
  const params = [];
  const filtroPlan = planId ? ` AND c.plan_id = @param${params.length}` : "";
  if (planId) params.push(planId);
  const sql = `
    SELECT z.nombre AS zona, COUNT(c.id) AS total
    FROM zonas z
    LEFT JOIN clientes c ON c.zona_id = z.id AND c.estado = 'activo' ${filtroPlan}
    WHERE z.estado = TRUE
    GROUP BY z.id, z.nombre
    ORDER BY z.nombre
  `;
  const rows = await query(sql, params);
  return rows.map(r => ({
    zona: r.zona,
    total: Number(r.total) || 0
  }));
};

export const obtenerTicketsPorEstado = async (zonaId, planId) => {
  const params = [];
  let sql = `
    SELECT t.estado, COUNT(*) AS total
    FROM tickets t
    INNER JOIN clientes c ON c.id = t.cliente_id
    WHERE 1 = 1
  `;
  if (zonaId) {
    sql += ` AND c.zona_id = @param${params.length}`;
    params.push(zonaId);
  }
  if (planId) {
    sql += ` AND c.plan_id = @param${params.length}`;
    params.push(planId);
  }
  sql += ` GROUP BY t.estado ORDER BY total DESC`;
  const rows = await query(sql, params);
  return rows.map(r => ({
    estado: r.estado,
    total: Number(r.total) || 0
  }));
};

export const obtenerPlanesMasContratados = async zonaId => {
  const params = [];
  let sql = `
    SELECT p.nombre AS nombre_plan, COUNT(c.id) AS total
    FROM planes p
    INNER JOIN clientes c ON c.plan_id = p.id AND c.estado = 'activo'
  `;
  if (zonaId) {
    sql += ` AND c.zona_id = @param${params.length}`;
    params.push(zonaId);
  }
  sql += ` GROUP BY p.id, p.nombre HAVING COUNT(c.id) > 0 ORDER BY total DESC LIMIT 10`;
  const rows = await query(sql, params);
  return rows.map(r => ({
    plan: r.nombre_plan,
    total: Number(r.total) || 0
  }));
};

export const obtenerCrecimientoClientes = async (zonaId, planId, meses) => {
  const params = [meses];
  let sql = `
    SELECT
      to_char(c.fecha_instalacion, 'YYYY-MM') AS periodo,
      COUNT(*) AS total
    FROM clientes c
    WHERE c.fecha_instalacion >= date_trunc('month', CURRENT_DATE) - make_interval(months => @param0::int)
  `;
  if (zonaId) {
    sql += ` AND c.zona_id = @param${params.length}`;
    params.push(zonaId);
  }
  if (planId) {
    sql += ` AND c.plan_id = @param${params.length}`;
    params.push(planId);
  }
  sql += ` GROUP BY to_char(c.fecha_instalacion, 'YYYY-MM') ORDER BY periodo`;
  return await query(sql, params);
};

export const TICKETS_ABIERTOS = ["Pendiente", "En proceso", "Respondido"];
