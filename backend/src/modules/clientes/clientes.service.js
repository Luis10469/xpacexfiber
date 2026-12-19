import * as repository from './clientes.repository.js';
import bcrypt from "bcryptjs";
import { AppError } from '../../errors/AppError.js';
export const getClientes = async () => {
  const rows = await repository.listar();
  return rows;
};
export const getClienteById = async (id, usuario) => {
  const rows = await repository.buscarPorIdVisible(id, usuario);
  if (!rows.length) {
    throw new AppError(404, {
      message: "Cliente no encontrado"
    });
  }
  return rows[0];
};
export const getMiServicio = async usuario => {
  const usuarioId = usuario.id;
  const rows = await repository.buscarMiServicio(usuarioId);
  if (!rows.length) {
    throw new AppError(404, {
      message: "No tienes servicio activo"
    });
  }
  return rows[0];
};
export const createCliente = async datos => {
  const {
    usuario_id,
    plan_id,
    zona_id,
    direccion
  } = datos;
  const codigo = `WC-${Date.now()}`;
  await repository.crear(usuario_id, plan_id, zona_id, codigo, direccion);
  return {
    message: "Cliente creado correctamente"
  };
};
export const updateCliente = async (id, datos) => {
  const {
    usuario_id,
    nombre,
    correo,
    telefono,
    plan_id,
    zona_id,
    direccion,
    estado,
    dia_facturacion,
    dias_vencimiento
  } = datos;
  await repository.actualizarDatosUsuario(nombre, correo, telefono, usuario_id);
  await repository.actualizarServicio(plan_id, zona_id, direccion, estado, dia_facturacion, dias_vencimiento, id);
  return {
    message: "Cliente actualizado correctamente"
  };
};
export const deleteCliente = async id => {
  await repository.suspender(id);
  return {
    message: "Cliente suspendido correctamente"
  };
};
export const actualizarFechaInstalacion = async (id, datos, usuario) => {
  const {
    fecha_instalacion,
    password,
    motivo
  } = datos;
  if (!motivo || motivo.trim().length < 10) {
    throw new AppError(400, {
      message: "Debe ingresar un motivo de mínimo 10 caracteres."
    });
  }
  const admin = await repository.buscarAdministrador(usuario);
  if (!admin.length) {
    throw new AppError(404, {
      message: "Administrador no encontrado."
    });
  }
  const passwordCorrecta = await bcrypt.compare(password, admin[0].contraseña);
  if (!passwordCorrecta) {
    throw new AppError(401, {
      message: "La contraseña del administrador es incorrecta."
    });
  }
  const cliente = await repository.buscarFechaInstalacion(id);
  if (!cliente.length) {
    throw new AppError(404, {
      message: "Cliente no encontrado."
    });
  }
  const fechaAnterior = cliente[0].fecha_instalacion;
  await repository.actualizarFecha(fecha_instalacion, id);
  await repository.registrarCambioFecha(id, usuario, fechaAnterior, fecha_instalacion, motivo);
  return {
    message: "Fecha de instalación actualizada correctamente."
  };
};
