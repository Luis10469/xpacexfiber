import * as repository from './clientes.repository.js';
import bcrypt from "bcryptjs";
import { AppError } from '../../errors/AppError.js';

const ESTADOS = ['activo', 'suspendido', 'cancelado'];
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONO = /^\+?[\d\s-]{7,20}$/;

const texto = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());

// '' o null -> null; un entero dentro del rango -> número; cualquier otra cosa -> NaN (inválido).
const enteroOpcional = (v, min, max) => {
  if (v === '' || v == null) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : Number.NaN;
};

const datosServicio = (datos, campos) => {
  const plan_id = enteroOpcional(datos.plan_id, 1, 2147483647);
  const zona_id = enteroOpcional(datos.zona_id, 1, 2147483647);
  const direccion = texto(datos.direccion);
  if (Number.isNaN(plan_id)) campos.plan_id = 'Plan no válido.';
  if (Number.isNaN(zona_id)) campos.zona_id = 'Zona no válida.';
  if (direccion.length > 200) campos.direccion = 'La dirección es muy larga (máximo 200 caracteres).';
  return { plan_id, zona_id, direccion: direccion || null };
};

const rechazar = (campos) => {
  if (Object.keys(campos).length) {
    throw new AppError(400, { message: 'Revisa los datos del cliente.', campos });
  }
};

const esCorreoRepetido = (error) => error?.code === '23505' && /correo/i.test(`${error.constraint} ${error.detail}`);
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
export const createCliente = async (datos = {}) => {
  const campos = {};
  const usuario_id = enteroOpcional(datos.usuario_id, 1, 2147483647);
  if (!usuario_id) campos.usuario_id = 'Elige la cuenta del cliente.';
  const servicio = datosServicio(datos, campos);
  rechazar(campos);
  if ((await repository.existePorUsuario(usuario_id)).length) {
    throw new AppError(409, { message: 'Esa cuenta ya tiene un servicio registrado.' });
  }
  const codigo = `WC-${Date.now()}`;
  await repository.crear(usuario_id, servicio.plan_id, servicio.zona_id, codigo, servicio.direccion);
  return {
    message: "Cliente creado correctamente"
  };
};
export const updateCliente = async (id, datos = {}) => {
  const campos = {};
  const usuario_id = enteroOpcional(datos.usuario_id, 1, 2147483647);
  const nombre = texto(datos.nombre);
  const correo = texto(datos.correo).toLowerCase();
  const telefono = texto(datos.telefono);
  const estado = texto(datos.estado);
  const dia_facturacion = enteroOpcional(datos.dia_facturacion, 1, 31);
  const dias_vencimiento = enteroOpcional(datos.dias_vencimiento, 0, 90);
  if (!usuario_id) campos.usuario_id = 'Falta la cuenta del cliente.';
  if (nombre.length < 2 || nombre.length > 100) campos.nombre = 'Escribe el nombre (2 a 100 caracteres).';
  if (!CORREO.test(correo)) campos.correo = 'Escribe un correo válido.';
  if (telefono && !TELEFONO.test(telefono)) campos.telefono = 'Escribe un teléfono válido.';
  if (!ESTADOS.includes(estado)) campos.estado = 'Elige un estado: activo, suspendido o cancelado.';
  if (Number.isNaN(dia_facturacion)) campos.dia_facturacion = 'El día de facturación va de 1 a 31.';
  if (Number.isNaN(dias_vencimiento)) campos.dias_vencimiento = 'Los días para pagar van de 0 a 90.';
  const servicio = datosServicio(datos, campos);
  rechazar(campos);

  try {
    // Los datos de la persona y los del servicio se guardan juntos o no se guardan.
    await repository.enTransaccion(async (q) => {
      await repository.actualizarDatosUsuario(nombre, correo, telefono || null, usuario_id, q);
      await repository.actualizarServicio(
        servicio.plan_id, servicio.zona_id, servicio.direccion, estado, dia_facturacion, dias_vencimiento, id, q
      );
    });
  } catch (error) {
    if (esCorreoRepetido(error)) {
      throw new AppError(409, { message: 'Ese correo ya lo usa otra cuenta.', campos: { correo: 'Ese correo ya lo usa otra cuenta.' } });
    }
    if (error?.code === '23503') {
      throw new AppError(400, { message: 'El plan o la zona elegidos ya no existen. Recarga la página.' });
    }
    throw error;
  }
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
  const fecha = typeof fecha_instalacion === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha_instalacion)
    ? new Date(`${fecha_instalacion}T00:00:00Z`)
    : null;
  // Rechaza fechas imposibles (2026-13-45, 2026-02-30), que Date corregiría en silencio.
  const valida = fecha && !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === fecha_instalacion;
  if (!valida) {
    throw new AppError(400, {
      message: "Elige una fecha de instalación válida."
    });
  }
  if (typeof password !== 'string' || !password) {
    throw new AppError(400, {
      message: "Escribe tu contraseña para confirmar el cambio."
    });
  }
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
    // 403 y no 401: la sesión es válida; lo que falla es la confirmación.
    // Un 401 haría que el panel cerrara la sesión del administrador.
    throw new AppError(403, {
      message: "La contraseña no es correcta."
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
