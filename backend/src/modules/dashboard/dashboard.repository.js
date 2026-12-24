import { query } from '../../config/db.js';

// Una sola consulta con todo el resumen del panel. Una factura cuenta como
// vencida si está marcada así o si sigue pendiente después de su fecha. Quien
// se registró en el sitio y aún no tiene plan no cuenta como cliente.
export const resumen = () =>
  query(`
    SELECT
      (SELECT COUNT(*) FROM clientes WHERE plan_id IS NOT NULL)              AS clientes,
      (SELECT COUNT(*) FROM clientes WHERE estado = 'activo' AND plan_id IS NOT NULL) AS clientes_activos,
      (SELECT COUNT(*) FROM planes WHERE estado = TRUE)                      AS planes,
      (SELECT COUNT(*) FROM tickets)                                         AS tickets,
      (SELECT COUNT(*) FROM tickets WHERE estado NOT IN ('Resuelto', 'Cerrado')) AS tickets_abiertos,
      (SELECT COUNT(*) FROM zonas)                                           AS zonas,
      (SELECT COUNT(*) FROM solicitudes WHERE estado = 'nueva')              AS solicitudes_nuevas,
      f.facturas_pendientes, f.monto_pendiente, f.facturas_vencidas, f.monto_vencido
    FROM (
      SELECT
        COUNT(*) FILTER (WHERE estado = 'pendiente' AND (fecha_vencimiento IS NULL OR fecha_vencimiento >= CURRENT_DATE))
          AS facturas_pendientes,
        COALESCE(SUM(monto) FILTER (WHERE estado = 'pendiente' AND (fecha_vencimiento IS NULL OR fecha_vencimiento >= CURRENT_DATE)), 0)
          AS monto_pendiente,
        COUNT(*) FILTER (WHERE estado = 'vencida' OR (estado = 'pendiente' AND fecha_vencimiento < CURRENT_DATE))
          AS facturas_vencidas,
        COALESCE(SUM(monto) FILTER (WHERE estado = 'vencida' OR (estado = 'pendiente' AND fecha_vencimiento < CURRENT_DATE)), 0)
          AS monto_vencido
      FROM facturas
    ) f
  `);
