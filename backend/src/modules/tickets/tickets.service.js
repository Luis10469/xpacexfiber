import * as repository from './tickets.repository.js';
export const obtenerTickets = (filtros = {}, usuario) => repository.obtenerTickets(filtros, usuario);
export const crearTicket = async (usuarioId, datos) => {
  const {
    asunto,
    descripcion,
    categoria = null,
    prioridad = "Media"
  } = datos;
  if (!asunto?.trim()) {
    throw new Error("El asunto es obligatorio.");
  }
  if (!descripcion?.trim()) {
    throw new Error("La descripción es obligatoria.");
  }
  const cliente = await repository.buscarClientePorUsuario(usuarioId);
  if (!cliente.length) {
    throw new Error("Cliente no encontrado.");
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
    throw new Error("Ticket no encontrado.");
  }
  const estado = datos.estado ?? ticket.estado;
  const prioridad = datos.prioridad ?? ticket.prioridad;
  const tecnicoId = datos.tecnico_id ?? ticket.tecnico_id ?? null;
  const estadosValidos = ["Pendiente", "En proceso", "Respondido", "Resuelto", "Cerrado"];
  const prioridadesValidas = ["Baja", "Media", "Alta"];
  if (!estadosValidos.includes(estado) || !prioridadesValidas.includes(prioridad)) {
    throw new Error("El estado o la prioridad no son válidos.");
  }
  await repository.actualizar(estado, prioridad, tecnicoId, id);
  await repository.registrarActualizacion(id, usuarioId, estado, prioridad);
  return true;
};
export const eliminarTicket = async (id, usuarioId) => {
  const ticket = await obtenerTicketPorId(id, {
    rol: "admin"
  });
  if (!ticket) {
    throw new Error("Ticket no encontrado.");
  }
  await repository.eliminarMensajes(id);
  await repository.eliminarHistorial(id);
  await repository.eliminar(id);
  return true;
};
export const obtenerMensajes = async (ticketId, usuario) => {
  const ticket = await obtenerTicketPorId(ticketId, usuario);
  if (!ticket) {
    throw new Error("No tienes acceso a este ticket.");
  }
  return await repository.listarMensajes(ticketId);
};
export const crearMensaje = async (ticketId, usuario, datos) => {
  const mensaje = datos.mensaje?.trim();
  if (!mensaje) {
    throw new Error("El mensaje no puede estar vacío.");
  }
  const ticket = await obtenerTicketPorId(ticketId, usuario);
  if (!ticket) {
    throw new Error("Ticket no encontrado.");
  }
  if (usuario.rol === "cliente" && ticket.estado === "Cerrado") {
    throw new Error("No puedes responder un ticket cerrado.");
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
    throw new Error("No tienes acceso a este ticket.");
  }
  return await repository.listarHistorial(ticketId);
};
export const obtenerTecnicos = async () => {
  return await repository.listarTecnicos();
};
