import { query } from '../../config/db.js';

// Antes de borrar mensajes viejos se guarda en el ticket cuántos tuvo y la
// fecha del último, para no perder ese resumen.
export const guardarResumen = dias => {
  return query(`
    UPDATE tickets t
    SET
      mensajes_total = resumen.total,
      fecha_ultimo_mensaje = resumen.ultima_fecha
    FROM (
      SELECT
        tm.ticket_id,
        COUNT(*) AS total,
        MAX(tm.fecha) AS ultima_fecha
      FROM ticket_mensajes tm
      GROUP BY tm.ticket_id
    ) AS resumen
    WHERE resumen.ticket_id = t.id
      AND EXISTS (
        SELECT 1
        FROM ticket_mensajes tm2
        WHERE tm2.ticket_id = t.id
          AND tm2.fecha < NOW() - make_interval(days => @param0::int)
      )
  `, [Number(dias)]);
};

export const purgarMensajesAntiguos = dias => {
  return query(`
    DELETE FROM ticket_mensajes
    WHERE fecha < NOW() - make_interval(days => @param0::int)
  `, [Number(dias)]);
};
