import { query } from '../../config/db.js';

export const buscarUsuarioActivo = correo => {
  return query("SELECT * FROM usuarios WHERE correo = @param0 AND estado = TRUE", [correo]);
};

export const bloquearUsuario = (bloqueo, user) => {
  return query(`
  UPDATE usuarios
  SET
    intentos_fallidos = 0,
    bloqueado_hasta = @param0
  WHERE id = @param1
  `, [bloqueo, user.id]);
};

export const actualizarIntentos = (intentos, user) => {
  return query(`
        UPDATE usuarios
        SET intentos_fallidos = @param0
        WHERE id = @param1
        `, [intentos, user.id]);
};

export const reiniciarIntentos = user => {
  return query(`
      UPDATE usuarios
      SET
        intentos_fallidos = 0,
        bloqueado_hasta = NULL
      WHERE id = @param0
      `, [user.id]);
};

export const buscarCorreo = correo => {
  return query('SELECT id FROM usuarios WHERE correo = @param0', [correo]);
};

export const insertarUsuario = (nombre, correo, hash, telefono) => {
  return query(`INSERT INTO usuarios (nombre, correo, contraseña, telefono, rol)
       VALUES (@param0, @param1, @param2, @param3, 'cliente')`, [nombre, correo, hash, telefono]);
};

export const buscarUsuarioRegistrado = correo => {
  return query(`
  SELECT id, nombre, correo, rol
  FROM usuarios
  WHERE correo = @param0
  `, [correo]);
};

export const crearClienteInicial = (usuarioCreado, codigoContrato) => {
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
  `, [usuarioCreado.id, codigoContrato]);
};

export const buscarUsuarioPorCorreo = correo => {
  return query('SELECT * FROM usuarios WHERE correo = @param0', [correo]);
};

export const invalidarTokens = usuario => {
  return query(`
      UPDATE password_resets
      SET usado = TRUE
      WHERE usuario_id = @param0
        AND usado = FALSE
      `, [usuario.id]);
};

export const guardarToken = (usuario, token, fechaExpiracion) => {
  return query(`
      INSERT INTO password_resets
      (
        usuario_id,
        token,
        fecha_expiracion
      )
      VALUES
      (
        @param0,
        @param1,
        @param2
      )
      `, [usuario.id, token, fechaExpiracion]);
};

export const buscarTokenDisponible = token => {
  return query(`
      SELECT *
      FROM password_resets
      WHERE token = @param0
        AND usado = FALSE
      `, [token]);
};

export const actualizarPassword = (hash, reset) => {
  return query(`
      UPDATE usuarios
      SET contraseña = @param0
      WHERE id = @param1
      `, [hash, reset.usuario_id]);
};

export const marcarTokenUsado = reset => {
  return query(`
      UPDATE password_resets
      SET usado = TRUE
      WHERE id = @param0
      `, [reset.id]);
};
