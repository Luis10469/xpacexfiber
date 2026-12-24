import { obtenerTickets, obtenerDashboard, obtenerTicketPorId, crearTicket, actualizarTicket, eliminarTicket, obtenerMensajes, crearMensaje, elegirCanal, obtenerHistorial, obtenerTecnicos } from "./tickets.service.js";
import { responderError } from '../../errors/responderError.js';
export const getTickets = async (req, res) => {
  try {
    const tickets = await obtenerTickets(req.query, req.user);
    res.json({
      ok: true,
      tickets
    });
  } catch (error) {
    return responderError(res, error, "Error al obtener los tickets");
  }
};
export const getTicketById = async (req, res) => {
  const {
    id
  } = req.params;
  try {
    const ticket = await obtenerTicketPorId(id, req.user);
    if (!ticket) {
      return res.status(404).json({
        ok: false,
        message: "Ticket no encontrado"
      });
    }
    res.json({
      ok: true,
      ticket
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const createTicket = async (req, res) => {
  try {
    const ticketId = await crearTicket(req.user.id, req.body);
    res.status(201).json({
      ok: true,
      message: "Ticket creado correctamente",
      ticketId
    });
  } catch (error) {
    return responderError(res, error, "Error al crear el ticket");
  }
};
export const updateTicket = async (req, res) => {
  const {
    id
  } = req.params;
  try {
    await actualizarTicket(id, req.user, req.body);
    res.json({
      ok: true,
      message: "Ticket actualizado correctamente"
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const deleteTicket = async (req, res) => {
  const {
    id
  } = req.params;
  try {
    await eliminarTicket(id, req.user.id);
    res.json({
      ok: true,
      message: "Ticket eliminado correctamente"
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const getDashboard = async (req, res) => {
  try {
    const dashboard = await obtenerDashboard(req.user);
    res.json({
      ok: true,
      dashboard
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const getHistorial = async (req, res) => {
  try {
    const historial = await obtenerHistorial(req.params.id, req.user);
    res.json({
      ok: true,
      historial
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const getTecnicos = async (req, res) => {
  try {
    const tecnicos = await obtenerTecnicos();
    res.json({
      ok: true,
      tecnicos
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const getMensajes = async (req, res) => {
  const {
    id
  } = req.params;
  try {
    const mensajes = await obtenerMensajes(id, req.user);
    res.json({
      ok: true,
      mensajes
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const enviarMensaje = async (req, res) => {
  const {
    id
  } = req.params;
  try {
    await crearMensaje(id, req.user, req.body);
    res.status(201).json({
      ok: true,
      message: "Mensaje enviado correctamente"
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const cambiarCanal = async (req, res) => {
  try {
    await elegirCanal(req.params.id, req.user, req.body);
    res.json({
      ok: true,
      message: "Listo, quedó guardado"
    });
  } catch (error) {
    return responderError(res, error);
  }
};
