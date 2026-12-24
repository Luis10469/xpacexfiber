import api from '../../../shared/services/api.js';

export const obtenerTickets = async (filtros = {}) => (await api.get('/tickets', { params: filtros })).data.tickets;

export const obtenerTicketPorId = async (id) => (await api.get(`/tickets/${id}`)).data.ticket;

export const crearTicket = async (datos) => (await api.post('/tickets', datos)).data;

export const actualizarTicket = async (id, datos) => (await api.put(`/tickets/${id}`, datos)).data;

export const obtenerMensajes = async (id) => (await api.get(`/tickets/${id}/mensajes`)).data.mensajes;

export const enviarMensaje = async (id, mensaje) => (await api.post(`/tickets/${id}/mensajes`, { mensaje })).data;

export const elegirCanal = async (id, canal) => (await api.put(`/tickets/${id}/canal`, { canal })).data;

export const obtenerHistorial = async (id) => (await api.get(`/tickets/${id}/historial`)).data.historial;

export const obtenerTecnicos = async () => (await api.get('/tickets/tecnicos')).data.tecnicos;
