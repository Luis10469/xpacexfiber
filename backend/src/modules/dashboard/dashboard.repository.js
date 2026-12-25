import { query } from '../../config/db.js';

// Una sola consulta con todo el resumen del panel. Cada factura cuenta una sola
// vez, en el mismo estado con que se ve (utils/estadoFactura.js), con la fecha de
// Colombia: la del servidor cambia de día a las 7 de la noche. Quien se registró
// en el sitio y aún no tiene plan no cuenta como cliente.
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
      f.*
    FROM (
      SELECT
        COUNT(*) FILTER (WHERE situacion = 'pendiente')                      AS facturas_pendientes,
        COALESCE(SUM(monto) FILTER (WHERE situacion = 'pendiente'), 0)       AS monto_pendiente,
        COUNT(*) FILTER (WHERE situacion = 'vencida')                        AS facturas_vencidas,
        COALESCE(SUM(monto) FILTER (WHERE situacion = 'vencida'), 0)         AS monto_vencido,
        COUNT(*) FILTER (WHERE situacion = 'por_confirmar')                  AS pagos_por_confirmar,
        COALESCE(SUM(monto) FILTER (WHERE situacion = 'por_confirmar'), 0)   AS monto_por_confirmar
      FROM (
        SELECT
          monto,
          CASE
            WHEN estado NOT IN ('pendiente', 'vencida') THEN estado
            WHEN pago_avisado_en IS NOT NULL THEN 'por_confirmar'
            WHEN fecha_vencimiento < (NOW() AT TIME ZONE 'America/Bogota')::date THEN 'vencida'
            ELSE estado
          END AS situacion
        FROM facturas
      ) cada_una
    ) f
  `);
