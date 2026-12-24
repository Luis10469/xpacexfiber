import { query, transaccion } from '../../config/db.js';

// Ejecuta fn(q) en una transacción; insertar y notificar... aceptan `q`.
export const enTransaccion = (fn) => transaccion(fn);

export const obtenerNoticias = async (filtros = {}) => {
  const {
    tipo,
    buscar
  } = filtros;
  let sql = `
    SELECT
      n.id,
      n.titulo,
      n.contenido,
      n.tipo,
      n.fecha_publicacion,
      n.estado,
      n.destinatario_tipo,
      n.emisor_id,
      u.nombre AS emisor_nombre,
      COUNT(not_.id) AS destinatarios_count,
      SUM(CASE WHEN not_.leido THEN 1 ELSE 0 END) AS leidos_count
    FROM noticias n
    LEFT JOIN usuarios u ON u.id = n.emisor_id
    LEFT JOIN notificaciones not_ ON not_.noticia_id = n.id
    WHERE 1 = 1
  `;
  const params = [];
  if (tipo) {
    sql += ` AND n.tipo = @param${params.length}`;
    params.push(tipo);
  }
  if (buscar) {
    sql += ` AND n.titulo ILIKE @param${params.length}`;
    params.push(`%${buscar}%`);
  }
  sql += `
    GROUP BY
      n.id, n.titulo, n.contenido, n.tipo, n.fecha_publicacion,
      n.estado, n.destinatario_tipo, n.emisor_id, u.nombre
    ORDER BY n.fecha_publicacion DESC
  `;
  return await query(sql, params);
};

export const obtenerMisNotificaciones = async (usuarioId, opciones = {}) => {
  const {
    leido,
    limit
  } = opciones;
  const params = [usuarioId];
  let sql = `
    SELECT
      n.id,
      n.noticia_id,
      n.titulo,
      n.mensaje,
      n.leido,
      n.leido_at,
      n.created_at,
      nt.tipo,
      nt.fecha_publicacion
    FROM notificaciones n
    LEFT JOIN noticias nt ON nt.id = n.noticia_id
    WHERE n.usuario_id = @param0
  `;
  if (leido === "0" || leido === false || leido === 0) {
    sql += ` AND n.leido = FALSE`;
  } else if (leido === "1" || leido === true || leido === 1) {
    sql += ` AND n.leido = TRUE`;
  }
  sql += ` ORDER BY n.created_at DESC`;
  const limite = Number.parseInt(limit, 10);
  if (limite > 0) sql += ` LIMIT ${limite}`;
  const notificaciones = await query(sql, params);
  const pendientes = await query(`SELECT COUNT(*) AS total FROM notificaciones WHERE usuario_id = @param0 AND leido = FALSE`, [usuarioId]);
  return {
    notificaciones,
    noLeidas: pendientes[0]?.total || 0
  };
};

export const buscarDestinatarios = idsEspecificos => {
  const params = idsEspecificos;
  const placeholders = params.map((_, i) => `@param${i}`).join(", ");
  return query(`SELECT id FROM usuarios WHERE id IN (${placeholders})`, params);
};

export const insertar = (titulo, contenido, tipo, destinatario_tipo, emisorId, q = query) => {
  return q(`
    INSERT INTO noticias
    (
      titulo,
      contenido,
      tipo,
      destinatario_tipo,
      emisor_id
    )
    VALUES
    (
      @param0,
      @param1,
      @param2,
      @param3,
      @param4
    )
    RETURNING id
    `, [titulo, contenido, tipo, destinatario_tipo, emisorId]);
};

export const notificarTodos = (noticiaId, titulo, contenido, q = query) => {
  return q(`
      INSERT INTO notificaciones
      (
        usuario_id,
        noticia_id,
        titulo,
        mensaje
      )
      SELECT
        id,
        @param0,
        @param1,
        @param2
      FROM usuarios
      WHERE estado = TRUE
      RETURNING id
      `, [noticiaId, titulo, contenido]);
};

export const notificarSeleccionados = (noticiaId, titulo, contenido, idsEspecificos, q = query) => {
  const params = [noticiaId, titulo, contenido, ...idsEspecificos];
  const placeholders = idsEspecificos.map((_, i) => `@param${i + 3}`).join(", ");
  return q(`
      INSERT INTO notificaciones
      (
        usuario_id,
        noticia_id,
        titulo,
        mensaje
      )
      SELECT
        u.id,
        @param0,
        @param1,
        @param2
      FROM usuarios u
      WHERE u.id IN (${placeholders})
      RETURNING id
      `, params);
};

export const marcarLeida = (id, usuarioId) => {
  return query(`
    UPDATE notificaciones
    SET
      leido = TRUE,
      leido_at = NOW()
    WHERE id = @param0 AND usuario_id = @param1
    RETURNING id
    `, [id, usuarioId]);
};

export const marcarTodasLeidas = usuarioId => {
  return query(`
    UPDATE notificaciones
    SET
      leido = TRUE,
      leido_at = NOW()
    WHERE usuario_id = @param0 AND leido = FALSE
    `, [usuarioId]);
};
