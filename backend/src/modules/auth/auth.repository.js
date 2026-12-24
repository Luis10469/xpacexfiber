import { query, transaccion } from '../../config/db.js';

// Ejecuta fn(q) en una transacción; las funciones con parámetro `q` la usan.
export const enTransaccion = (fn) => transaccion(fn);

export const buscarUsuarioActivo = correo => {
  return query("SELECT * FROM usuarios WHERE correo = @param0 AND estado = TRUE", [correo]);
};

// Suma el intento ANTES de comparar la contraseña: así varias peticiones a la
// vez no esquivan el límite. Sin fila, la cuenta sigue bloqueada.
export const contarIntento = user => {
  return query(`
  UPDATE usuarios
  SET intentos_fallidos = intentos_fallidos + 1
  WHERE id = @param0
    AND (bloqueado_hasta IS NULL OR bloqueado_hasta <= NOW())
  RETURNING intentos_fallidos
  `, [user.id]);
};

export const bloquearUsuario = user => {
  return query(`
  UPDATE usuarios
  SET
    intentos_fallidos = 0,
    bloqueado_hasta = NOW() + INTERVAL '15 minutes'
  WHERE id = @param0
  `, [user.id]);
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

export const insertarUsuario = (nombre, correo, hash, telefono, q = query) => {
  return q(`INSERT INTO usuarios (nombre, correo, contraseña, telefono, rol)
       VALUES (@param0, @param1, @param2, @param3, 'cliente')
       RETURNING id, nombre, correo, rol`, [nombre, correo, hash, telefono]);
};

export const crearClienteInicial = (usuarioCreado, codigoContrato, q = query) => {
  return q(`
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

// Gasta el enlace y dice de quién es; sin fila, no existe, venció o ya se usó.
export const usarEnlace = (huella, q = query) => {
  return q(`
      UPDATE password_resets
      SET usado = TRUE
      WHERE token = @param0
        AND usado = FALSE
        AND fecha_expiracion > NOW()
      RETURNING usuario_id
      `, [huella]);
};

export const actualizarPassword = (hash, usuarioId, q = query) => {
  return q(`
      UPDATE usuarios
      SET
        contraseña = @param0,
        intentos_fallidos = 0,
        bloqueado_hasta = NULL
      WHERE id = @param1
      `, [hash, usuarioId]);
};
