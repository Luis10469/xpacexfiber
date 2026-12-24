import * as repository from './usuarios.repository.js';
import bcrypt from "bcryptjs";
import { AppError } from '../../errors/AppError.js';
import { ROLES, datosCuenta, datosEdicion, datosPerfil, esCorreoRepetido, problemaContrasena } from '../../utils/cuentas.js';
import { firmarSesion } from '../../utils/sesion.js';
export const getUsuarios = async () => {
  const rows = await repository.listar();
  return rows;
};
export const createUsuario = async (datos = {}) => {
  const { nombre, correo, contraseña, telefono } = datosCuenta(datos);
  const rol = datos.rol || 'cliente';
  if (!ROLES.includes(rol)) {
    throw new AppError(400, { message: 'Elige un rol: administrador, técnico o cliente.', campos: { rol: 'Rol no válido.' } });
  }
  const existe = await repository.buscarCorreo(correo);
  if (existe.length > 0) {
    throw new AppError(400, {
      message: "El correo ya está registrado."
    });
  }
  const hash = await bcrypt.hash(contraseña, 10);
  try {
    await repository.crear(nombre, correo, hash, telefono, rol);
  } catch (error) {
    if (esCorreoRepetido(error)) throw new AppError(400, { message: "El correo ya está registrado." });
    throw error;
  }
  return {
    message: "Usuario creado correctamente."
  };
};
export const updateUsuario = async (id, datos = {}, usuarioActual = {}) => {
  const { nombre, telefono, rol, estado } = datosEdicion(datos);
  // Evita que el administrador se deje a sí mismo sin acceso al panel.
  if (Number(id) === Number(usuarioActual.id) && (rol !== 'admin' || !estado)) {
    throw new AppError(400, { message: 'No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.' });
  }
  const [cuenta] = await repository.actualizar(nombre, telefono, rol, estado, id);
  if (!cuenta) throw new AppError(404, { message: 'Esa cuenta ya no existe.' });
  return {
    message: "Usuario actualizado correctamente."
  };
};
export const convertirCliente = async id => {
  const existe = await repository.buscarClientePorUsuario(id);
  if (existe.length > 0) {
    throw new AppError(400, {
      message: "Este usuario ya es cliente."
    });
  }
  const codigo = `WC-${Date.now()}`;
  await repository.crearCliente(id, codigo);
  return {
    message: "Usuario convertido en cliente correctamente."
  };
};

const CUENTA_NO_EXISTE = { message: 'Esa cuenta ya no existe.' };
export const getMiCuenta = async (usuario) => {
  const [cuenta] = await repository.buscarCuenta(usuario.id);
  if (!cuenta) throw new AppError(404, CUENTA_NO_EXISTE);
  return cuenta;
};
export const updateMiCuenta = async (usuario, datos = {}) => {
  const { nombre, telefono } = datosPerfil(datos);
  const [cuenta] = await repository.actualizarPerfil(nombre, telefono, usuario.id);
  if (!cuenta) throw new AppError(404, CUENTA_NO_EXISTE);
  return cuenta;
};
export const updateMiContrasena = async (usuario, datos = {}) => {
  const { actual, nueva } = datos;
  const rechazar = (estado, campo, message) => {
    throw new AppError(estado, { message, campos: { [campo]: message } });
  };
  if (typeof actual !== 'string' || !actual) rechazar(400, 'actual', 'Escribe tu contraseña actual.');
  const problema = problemaContrasena(nueva);
  if (problema) rechazar(400, 'nueva', problema);
  if (nueva === actual) rechazar(400, 'nueva', 'La nueva contraseña debe ser distinta de la actual.');
  const [cuenta] = await repository.buscarContrasena(usuario.id);
  if (!cuenta) throw new AppError(404, CUENTA_NO_EXISTE);
  // 403 y no 401: la sesión es válida; un 401 haría que el panel la cerrara.
  if (!(await bcrypt.compare(actual, cuenta.contraseña))) rechazar(403, 'actual', 'La contraseña actual no es correcta.');
  const cifrada = await bcrypt.hash(nueva, 10);
  await repository.actualizarContrasena(cifrada, usuario.id);
  // Las demás sesiones se cierran solas; esta sigue con un token nuevo.
  return {
    message: 'Contraseña actualizada. Las sesiones abiertas en otros equipos se cerraron.',
    token: firmarSesion({ ...usuario, contraseña: cifrada })
  };
};
