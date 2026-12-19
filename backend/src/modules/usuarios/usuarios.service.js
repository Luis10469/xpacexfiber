import * as repository from './usuarios.repository.js';
import bcrypt from "bcryptjs";
import { AppError } from '../../errors/AppError.js';
export const getUsuarios = async () => {
  const rows = await repository.listar();
  return rows;
};
export const createUsuario = async datos => {
  const {
    nombre,
    correo,
    contraseña,
    telefono,
    rol
  } = datos;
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
export const updateUsuario = async (id, datos) => {
  const {
    nombre,
    telefono,
    rol,
    estado
  } = datos;
  await repository.actualizar(nombre, telefono, rol, estado, id);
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
