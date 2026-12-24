import { query, transaccion } from '../../config/db.js';

// Ejecuta fn(q) en una transacción; las funciones con parámetro `q` la usan.
export const enTransaccion = (fn) => transaccion(fn);

// Lo que va por WhatsApp se responde allá y aquí no queda mensaje: deja de
// estar "por responder" cuando el equipo lo pone en proceso.
const ATENDIDO_POR_WHATSAPP = `(t.canal = 'whatsapp' AND t.estado = 'En proceso')`;

export const obtenerTickets = async (filtros = {}, usuario) => {
  const {
    estado,
    prioridad,
    buscar,
    orden = "recientes"
  } = filtros;
  let sql = `
    WITH UltimoMensaje AS (
      SELECT
        tm.ticket_id,
        tm.fecha AS ultima_actividad,
        u.rol AS ultimo_rol,
        ROW_NUMBER() OVER (
          PARTITION BY tm.ticket_id
          ORDER BY tm.fecha DESC, tm.id DESC
        ) AS fila
      FROM ticket_mensajes tm
      INNER JOIN usuarios u
        ON u.id = tm.usuario_id
    )

    SELECT
      t.id,
      t.asunto,
      t.descripcion,
      t.prioridad,
      t.estado,
      t.canal,
      t.tecnico_id,
      t.fecha_creacion,
      t.fecha_actualizacion,

      um.ultima_actividad,

      CASE
        WHEN (um.ultimo_rol = 'cliente' OR um.ultimo_rol IS NULL)
          AND t.estado NOT IN ('Resuelto', 'Cerrado')
          AND NOT ${ATENDIDO_POR_WHATSAPP}
        THEN TRUE
        ELSE FALSE
      END AS requiere_respuesta_admin,

      CASE
        WHEN um.ultimo_rol IN ('admin', 'tecnico')
          AND t.estado <> 'Cerrado'
        THEN TRUE
        ELSE FALSE
      END AS tiene_respuesta_pendiente,

      c.id AS cliente_id,
      u.nombre AS cliente,
      z.nombre AS zona

    FROM tickets t

    INNER JOIN clientes c
      ON c.id = t.cliente_id

    INNER JOIN usuarios u
      ON u.id = c.usuario_id

    LEFT JOIN zonas z
      ON z.id = c.zona_id

    LEFT JOIN UltimoMensaje um
      ON um.ticket_id = t.id
      AND um.fila = 1

    WHERE 1 = 1
  `;
  const params = [];
  sql += filtroVisibilidad(usuario, params);
  if (estado) {
    sql += ` AND t.estado = @param${params.length}`;
    params.push(estado);
  }
  if (prioridad) {
    sql += ` AND t.prioridad = @param${params.length}`;
    params.push(prioridad);
  }
  if (buscar) {
    sql += `
      AND (
        u.nombre ILIKE @param${params.length}
        OR t.asunto ILIKE @param${params.length}
      )
    `;
    params.push(`%${buscar}%`);
  }
  if (orden === "antiguos") {
    sql += ` ORDER BY t.fecha_creacion ASC`;
  } else if (orden === "prioridad") {
    sql += `
      ORDER BY
        CASE
          WHEN t.prioridad = 'Alta' THEN 1
          WHEN t.prioridad = 'Media' THEN 2
          WHEN t.prioridad = 'Baja' THEN 3
          ELSE 4
        END,
        t.fecha_creacion DESC
    `;
  } else {
    sql += ` ORDER BY t.fecha_creacion DESC`;
  }
  return await query(sql, params);
};

export const obtenerTicketPorId = async (id, usuario) => {
  const params = [id];
  const visibilidad = filtroVisibilidad(usuario, params);
  const rows = await query(`
      SELECT
        t.id,
        t.cliente_id,
        t.asunto,
        t.descripcion,
        t.categoria,
        t.prioridad,
        t.estado,
        t.canal,
        t.tecnico_id,
        t.fecha_creacion,
        t.fecha_actualizacion,

        u.nombre AS cliente,
        u.correo,
        u.telefono,

        c.direccion,
        z.nombre AS zona,
        p.nombre AS plan,

        tecnico.nombre AS tecnico

      FROM tickets t

      INNER JOIN clientes c
        ON c.id = t.cliente_id

      INNER JOIN usuarios u
        ON u.id = c.usuario_id

      LEFT JOIN zonas z
        ON z.id = c.zona_id

      LEFT JOIN planes p
        ON p.id = c.plan_id

      LEFT JOIN usuarios tecnico
        ON tecnico.id = t.tecnico_id

      WHERE t.id = @param0
      ${visibilidad}
    `, params);
  return rows[0] || null;
};

// El administrador ve todo; el técnico, lo que tiene asignado; el cliente, lo suyo.
export const filtroVisibilidad = (usuario, params) => {
  if (usuario?.rol === 'admin') return "";
  params.push(usuario?.id);
  const dueno = usuario?.rol === 'tecnico' ? 't.tecnico_id' : 'c.usuario_id';
  return ` AND ${dueno} = @param${params.length - 1}`;
};

export const buscarClientePorUsuario = usuarioId => {
  return query(`
      SELECT id
      FROM clientes
      WHERE usuario_id = @param0
    `, [usuarioId]);
};

export const insertar = (clienteId, asunto, descripcion, categoria, prioridad, q = query) => {
  return q(`
      INSERT INTO tickets
      (
        cliente_id,
        asunto,
        descripcion,
        categoria,
        prioridad,
        estado
      )
      VALUES
      (
        @param0,
        @param1,
        @param2,
        @param3,
        @param4,
        'Pendiente'
      )
      RETURNING id
    `, [clienteId, asunto, descripcion, categoria, prioridad]);
};

export const registrarCreacion = (ticketId, usuarioId, q = query) => {
  return q(`
      INSERT INTO ticket_historial
      (
        ticket_id,
        usuario_id,
        accion,
        fecha
      )
      VALUES
      (
        @param0,
        @param1,
        'Ticket creado',
        NOW()
      )
    `, [ticketId, usuarioId]);
};

export const consultarEstadisticas = () => {
  return query(`
    WITH UltimoMensaje AS (
      SELECT
        tm.ticket_id,
        tm.fecha AS ultima_actividad,
        u.rol AS ultimo_rol,
        ROW_NUMBER() OVER (
          PARTITION BY tm.ticket_id
          ORDER BY tm.fecha DESC, tm.id DESC
        ) AS fila
      FROM ticket_mensajes tm
      INNER JOIN usuarios u
        ON u.id = tm.usuario_id
    )

    SELECT
      COUNT(*) AS total,

      SUM(
        CASE
          WHEN t.estado IN ('Pendiente', 'Abierto')
          THEN 1
          ELSE 0
        END
      ) AS pendientes,

      SUM(
        CASE
          WHEN t.estado = 'En proceso'
          THEN 1
          ELSE 0
        END
      ) AS proceso,

      SUM(
        CASE
          WHEN t.estado = 'Respondido'
          THEN 1
          ELSE 0
        END
      ) AS respondidos,

      SUM(
        CASE
          WHEN t.estado = 'Resuelto'
          THEN 1
          ELSE 0
        END
      ) AS resueltos,

      SUM(
        CASE
          WHEN t.estado = 'Cerrado'
          THEN 1
          ELSE 0
        END
      ) AS cerrados,

      SUM(
        CASE
          WHEN t.prioridad = 'Alta'
          THEN 1
          ELSE 0
        END
      ) AS "prioridadAlta",

      SUM(
        CASE
          WHEN t.tecnico_id IS NULL
          THEN 1
          ELSE 0
        END
      ) AS "sinAsignar",

      SUM(
        CASE
          WHEN t.estado NOT IN ('Resuelto', 'Cerrado')
            AND (um.ultimo_rol = 'cliente' OR um.ultimo_rol IS NULL)
            AND NOT ${ATENDIDO_POR_WHATSAPP}
          THEN 1
          ELSE 0
        END
      ) AS "pendientesRespuesta"

    FROM tickets t

    LEFT JOIN UltimoMensaje um
      ON um.ticket_id = t.id
      AND um.fila = 1
  `);
};

export const actualizar = (estado, prioridad, tecnicoId, id, q = query) => {
  return q(`
      UPDATE tickets
      SET
        estado = @param0::varchar,
        prioridad = @param1,
        tecnico_id = @param2,
        fecha_actualizacion = NOW(),
        fecha_cierre =
          CASE
            WHEN @param0::varchar = 'Cerrado'
            THEN NOW()
            ELSE NULL
          END
      WHERE id = @param3
    `, [estado, prioridad, tecnicoId, id]);
};

export const registrarActualizacion = (id, usuarioId, estado, prioridad, q = query) => {
  return q(`
      INSERT INTO ticket_historial
      (
        ticket_id,
        usuario_id,
        accion,
        fecha
      )
      VALUES
      (
        @param0,
        @param1,
        @param2,
        NOW()
      )
    `, [id, usuarioId, `Ticket actualizado. Estado: ${estado}, Prioridad: ${prioridad}`]);
};

export const eliminar = id => {
  return query(`
      DELETE FROM tickets
      WHERE id = @param0
    `, [id]);
};

export const listarMensajes = ticketId => {
  return query(`
      SELECT
        tm.id,
        tm.ticket_id,
        tm.usuario_id,
        tm.mensaje,
        tm.fecha,

        u.nombre AS usuario,
        u.rol AS tipo

      FROM ticket_mensajes tm

      INNER JOIN usuarios u
        ON u.id = tm.usuario_id

      WHERE tm.ticket_id = @param0

      ORDER BY tm.fecha ASC
    `, [ticketId]);
};

export const insertarMensaje = (ticketId, usuario, mensaje, q = query) => {
  return q(`
        INSERT INTO ticket_mensajes
        (
          ticket_id,
          usuario_id,
          mensaje
        )
        VALUES
        (
          @param0,
          @param1,
          @param2
        )
      `, [ticketId, usuario.id, mensaje]);
};

export const registrarMensaje = (ticketId, usuario, q = query) => {
  return q(`
        INSERT INTO ticket_historial
        (
          ticket_id,
          usuario_id,
          accion,
          fecha
        )
        VALUES
        (
          @param0,
          @param1,
          'Nuevo mensaje',
          NOW()
        )
      `, [ticketId, usuario.id]);
};

export const actualizarTrasRespuesta = (ticketId, q = query) => {
  return q(`
          UPDATE tickets
          SET
            estado = 'Pendiente',
            fecha_actualizacion = NOW()
          WHERE id = @param0
        `, [ticketId]);
};

export const reabrirTrasMensaje = (ticketId, q = query) => {
  return q(`
          UPDATE tickets
          SET
            estado = 'Respondido',
            fecha_actualizacion = NOW()
          WHERE id = @param0
        `, [ticketId]);
};

export const cambiarCanal = (ticketId, canal, q = query) => {
  return q(`
      UPDATE tickets
      SET
        canal = @param0,
        fecha_actualizacion = NOW()
      WHERE id = @param1
    `, [canal, ticketId]);
};

export const registrarAccion = (ticketId, usuarioId, accion, q = query) => {
  return q(`
      INSERT INTO ticket_historial (ticket_id, usuario_id, accion, fecha)
      VALUES (@param0, @param1, @param2, NOW())
    `, [ticketId, usuarioId, accion]);
};

export const listarHistorial = ticketId => {
  return query(`
      SELECT
        h.id,
        h.ticket_id,
        h.usuario_id,
        h.accion,
        h.fecha,

        u.nombre AS usuario

      FROM ticket_historial h

      INNER JOIN usuarios u
        ON u.id = h.usuario_id

      WHERE h.ticket_id = @param0

      ORDER BY h.fecha DESC
    `, [ticketId]);
};

export const listarTecnicos = () => {
  return query(`
      SELECT
        id,
        nombre
      FROM usuarios
      WHERE rol = 'tecnico' AND estado = TRUE
      ORDER BY nombre ASC
    `);
};
