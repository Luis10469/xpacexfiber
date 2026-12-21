import * as repository from './tickets.repository.js';
import { AppError } from '../../errors/AppError.js';
export const obtenerTickets = (filtros = {}, usuario) => repository.obtenerTickets(filtros, usuario);
export const crearTicket = async (usuarioId, datos) => {
  const {
    asunto,
    descripcion,
    categoria = null,
    prioridad = "Media"
  } = datos;
  if (!asunto?.trim()) {
    throw new AppError(400, "Escribe el asunto.");
  }
  if (!descripcion?.trim()) {
    throw new AppError(400, "Cuéntanos qué pasa en la descripción.");
  }
  const cliente = await repository.buscarClientePorUsuario(usuarioId);
  if (!cliente.length) {
    throw new AppError(403, "Tu cuenta todavía no tiene un servicio registrado.");
  }
  const resultado = await repository.insertar(cliente, asunto, descripcion, categoria, prioridad);
  const ticketId = resultado[0]?.id;
  if (!ticketId) {
    throw new Error("No se pudo crear el ticket.");
  }
  await repository.registrarCreacion(ticketId, usuarioId);
  return ticketId;
};
export const obtenerDashboard = async () => {
  const rows = await repository.consultarEstadisticas();
  return rows[0] || {
    total: 0,
    pendientes: 0,
    proceso: 0,
    respondidos: 0,
    resueltos: 0,
    cerrados: 0,
    prioridadAlta: 0,
    sinAsignar: 0,
    pendientesRespuesta: 0
  };
};
export const obtenerTicketPorId = (id, usuario) => repository.obtenerTicketPorId(id, usuario);
export const actualizarTicket = async (id, usuarioId, datos) => {
  const ticket = await obtenerTicketPorId(id, {
    rol: "admin"
  });
  if (!ticket) {
    throw new AppError(404, "Ticket no encontrado.");
  }
  const estado = datos.estado ?? ticket.estado;
  const prioridad = datos.prioridad ?? ticket.prioridad;
  // Sin la clave se conserva el técnico; '' o null lo quitan; si no, debe ser un id.
  let tecnicoId = ticket.tecnico_id ?? null;
  if (Object.prototype.hasOwnProperty.call(datos, 'tecnico_id')) {
    const valor = datos.tecnico_id;
    if (valor === '' || valor === null) {
      tecnicoId = null;
    } else if (Number.isInteger(Number(valor)) && Number(valor) > 0) {
      tecnicoId = Number(valor);
    } else {
      throw new AppError(400, "El técnico elegido no es válido.");
    }
  }
  const estadosValidos = ["Pendiente", "En proceso", "Respondido", "Resuelto", "Cerrado"];
  const prioridadesValidas = ["Baja", "Media", "Alta"];
  if (!estadosValidos.includes(estado) || !prioridadesValidas.includes(prioridad)) {
    throw new AppError(400, "El estado o la prioridad no son válidos.");
  }
  await repository.enTransaccion(async (q) => {
    await repository.actualizar(estado, prioridad, tecnicoId, id, q);
    await repository.registrarActualizacion(id, usuarioId, estado, prioridad, q);
  });
  return true;
};
export const eliminarTicket = async (id, usuarioId) => {
  const ticket = await obtenerTicketPorId(id, {
    rol: "admin"
  });
  if (!ticket) {
    throw new AppError(404, "Ticket no encontrado.");
  }
  await repository.eliminarMensajes(id);
  await repository.eliminarHistorial(id);
  await repository.eliminar(id);
  return true;
};
export const obtenerMensajes = async (ticketId, usuario) => {
  const ticket = await obtenerTicketPorId(ticketId, usuario);
  if (!ticket) {
    throw new AppError(404, "Ticket no encontrado.");
  }
  return await repository.listarMensajes(ticketId);
};
export const crearMensaje = async (ticketId, usuario, datos) => {
  const mensaje = datos.mensaje?.trim();
  if (!mensaje) {
    throw new AppError(400, "El mensaje no puede estar vacío.");
  }
  const ticket = await obtenerTicketPorId(ticketId, usuario);
  if (!ticket) {
    throw new AppError(404, "Ticket no encontrado.");
  }
  if (usuario.rol === "cliente" && ticket.estado === "Cerrado") {
    throw new AppError(409, "Este ticket ya está cerrado. Si el problema sigue, abre uno nuevo.");
  }
  const operaciones = [repository.insertarMensaje(ticketId, usuario, mensaje), repository.registrarMensaje(ticketId, usuario)];
  if (usuario.rol === "cliente" && ticket.estado === "Respondido") {
    operaciones.push(repository.actualizarTrasRespuesta(ticketId));
  }
  if (["admin", "tecnico"].includes(usuario.rol) && !["Resuelto", "Cerrado"].includes(ticket.estado)) {
    operaciones.push(repository.reabrirTrasMensaje(ticketId));
  }
  await Promise.all(operaciones);
  return true;
};
export const obtenerHistorial = async (ticketId, usuario) => {
  const ticket = await obtenerTicketPorId(ticketId, usuario);
  if (!ticket) {
    throw new AppError(404, "Ticket no encontrado.");
  }
  return await repository.listarHistorial(ticketId);
};
export const obtenerTecnicos = async () => {
  return await repository.listarTecnicos();
};
