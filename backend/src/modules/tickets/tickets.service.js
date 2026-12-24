import * as repository from './tickets.repository.js';
import { AppError } from '../../errors/AppError.js';
export const obtenerTickets = (filtros = {}, usuario) => repository.obtenerTickets(filtros, usuario);
const PRIORIDADES = ["Baja", "Media", "Alta"];
const MAX_TEXTO = 2000;
const CERRADO = "Este ticket ya está cerrado. Si el problema sigue, abre uno nuevo.";
// Por dónde se atiende el ticket y lo que se anota en su historial al elegirlo.
const CANALES = { app: "Pidió seguir por el sitio", whatsapp: "Pidió seguir por WhatsApp" };
const texto = (valor) => (typeof valor === "string" ? valor.trim() : "");
export const crearTicket = async (usuarioId, datos = {}) => {
  const asunto = texto(datos.asunto);
  const descripcion = texto(datos.descripcion);
  const categoria = texto(datos.categoria);
  const { prioridad = "Media" } = datos;
  if (!asunto) {
    throw new AppError(400, "Escribe el asunto.");
  }
  if (!descripcion) {
    throw new AppError(400, "Cuéntanos qué pasa en la descripción.");
  }
  if (asunto.length > 200 || descripcion.length > MAX_TEXTO || categoria.length > 100) {
    throw new AppError(400, `El asunto admite 200 letras y la descripción ${MAX_TEXTO}.`);
  }
  if (!PRIORIDADES.includes(prioridad)) {
    throw new AppError(400, "La urgencia no es válida.");
  }
  const cliente = await repository.buscarClientePorUsuario(usuarioId);
  if (!cliente.length) {
    throw new AppError(403, "Tu cuenta todavía no tiene un servicio registrado.");
  }
  return repository.enTransaccion(async (q) => {
    const [ticket] = await repository.insertar(cliente[0].id, asunto, descripcion, categoria || null, prioridad, q);
    await repository.registrarCreacion(ticket.id, usuarioId, q);
    return ticket.id;
  });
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
// Un técnico solo mueve el estado de lo suyo; cerrar, reabrir, priorizar y asignar es de administración.
const revisarCambioDeTecnico = (ticket, datos) => {
  const estado = datos.estado ?? ticket.estado;
  if ("prioridad" in datos || "tecnico_id" in datos) {
    throw new AppError(403, "La prioridad y el técnico los cambia administración.");
  }
  if (estado !== ticket.estado && [estado, ticket.estado].includes("Cerrado")) {
    throw new AppError(403, "Cerrar o reabrir un ticket lo hace administración.");
  }
};
export const actualizarTicket = async (id, usuario, datos = {}) => {
  const ticket = await obtenerTicketPorId(id, usuario);
  if (!ticket) {
    throw new AppError(404, "Ticket no encontrado.");
  }
  if (usuario.rol === "tecnico") revisarCambioDeTecnico(ticket, datos);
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
  if (!estadosValidos.includes(estado) || !PRIORIDADES.includes(prioridad)) {
    throw new AppError(400, "El estado o la prioridad no son válidos.");
  }
  await repository.enTransaccion(async (q) => {
    await repository.actualizar(estado, prioridad, tecnicoId, id, q);
    await repository.registrarActualizacion(id, usuario.id, estado, prioridad, q);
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
  // La base borra con él sus mensajes y su historial (ON DELETE CASCADE).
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
  const mensaje = texto(datos?.mensaje);
  if (!mensaje) {
    throw new AppError(400, "El mensaje no puede estar vacío.");
  }
  if (mensaje.length > MAX_TEXTO) {
    throw new AppError(400, `El mensaje es muy largo (máximo ${MAX_TEXTO} letras).`);
  }
  const ticket = await obtenerTicketPorId(ticketId, usuario);
  if (!ticket) {
    throw new AppError(404, "Ticket no encontrado.");
  }
  if (usuario.rol === "cliente" && ticket.estado === "Cerrado") {
    throw new AppError(409, CERRADO);
  }
  await repository.enTransaccion(async (q) => {
    await repository.insertarMensaje(ticketId, usuario, mensaje, q);
    await repository.registrarMensaje(ticketId, usuario, q);
    if (usuario.rol === "cliente" && ticket.estado === "Respondido") {
      await repository.actualizarTrasRespuesta(ticketId, q);
    }
    // Si vuelve a escribir en el sitio, espera la respuesta en el sitio.
    if (usuario.rol === "cliente" && ticket.canal === "whatsapp") {
      await repository.cambiarCanal(ticketId, "app", q);
    }
    if (["admin", "tecnico"].includes(usuario.rol) && !["Resuelto", "Cerrado"].includes(ticket.estado)) {
      await repository.reabrirTrasMensaje(ticketId, q);
    }
  });
  return true;
};
export const elegirCanal = async (ticketId, usuario, datos) => {
  const canal = texto(datos?.canal);
  if (!Object.hasOwn(CANALES, canal)) {
    throw new AppError(400, "Elige si te atendemos por aquí o por WhatsApp.");
  }
  const ticket = await obtenerTicketPorId(ticketId, usuario);
  if (!ticket) {
    throw new AppError(404, "Ticket no encontrado.");
  }
  if (ticket.estado === "Cerrado") {
    throw new AppError(409, CERRADO);
  }
  if (ticket.canal === canal) return true;
  await repository.enTransaccion(async (q) => {
    await repository.cambiarCanal(ticketId, canal, q);
    await repository.registrarAccion(ticketId, usuario.id, CANALES[canal], q);
  });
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
