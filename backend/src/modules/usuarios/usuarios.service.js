import * as repository from './usuarios.repository.js';
import bcrypt from "bcryptjs";
import { AppError } from '../../errors/AppError.js';
import { ROLES, datosCuenta, datosEdicion } from '../../utils/cuentas.js';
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
  await repository.crear(nombre, correo, hash, telefono, rol);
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
