import { useCallback, useEffect, useRef, useState } from 'react';
import useAlVolver from '../../../shared/hooks/useAlVolver.js';
import * as servicio from '../services/ticketService.js';

const REVISAR_MENSAJES_CADA = 3000;

/** Hace la petición y, si falla, lanza un Error con el motivo que dio el servidor. */
const intentar = async (peticion, mensaje) => {
  try {
    return await peticion();
  } catch (error) {
    throw new Error(error.response?.data?.message || mensaje);
  }
};

/**
 * Los tickets que la sesión puede ver (los decide el servidor) y la
 * conversación abierta. Las acciones lanzan un Error listo para mostrar.
 */
const useTickets = ({ conTecnicos = false, orden } = {}) => {
  const [tickets, setTickets] = useState(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);

  // El ticket que se está viendo: lo que llega tarde de otro ticket se descarta.
  const abierto = useRef(null);
  abierto.current = ticket?.id ?? null;

  const cargar = useCallback(async () => {
    try {
      setTickets(await servicio.obtenerTickets(orden ? { orden } : {}));
      setErrorCarga(false);
    } catch {
      setErrorCarga(true);
    }
  }, [orden]);

  useEffect(() => {
    cargar();
  }, [cargar]);
  useAlVolver(cargar);

  useEffect(() => {
    if (conTecnicos) servicio.obtenerTecnicos().then(setTecnicos).catch(() => {});
  }, [conTecnicos]);

  const id = ticket?.id;
  useEffect(() => {
    setMensajes([]);
    setHistorial([]);
    if (!id) return undefined;
    let vigente = true;
    // Si una revisión falla se conserva lo que ya se ve; la siguiente lo intenta de nuevo.
    const leer = () => servicio.obtenerMensajes(id).then((m) => vigente && setMensajes(m)).catch(() => {});
    leer();
    servicio.obtenerHistorial(id).then((h) => vigente && setHistorial(h)).catch(() => {});
    const intervalo = setInterval(leer, REVISAR_MENSAJES_CADA);
    return () => {
      vigente = false;
      clearInterval(intervalo);
    };
  }, [id]);

  // Si se tocan dos tickets seguidos, queda abierto el último, no el que responda de último.
  const elegido = useRef(null);
  const abrir = async (ticketId) => {
    elegido.current = ticketId;
    const encontrado = await intentar(() => servicio.obtenerTicketPorId(ticketId), 'No se pudo abrir el ticket.');
    if (elegido.current === ticketId) setTicket(encontrado);
  };
  const cerrar = () => {
    elegido.current = null;
    setTicket(null);
  };

  const refrescar = async (ticketId) => {
    const [actual, nuevos, pasos] = await Promise.all([
      servicio.obtenerTicketPorId(ticketId),
      servicio.obtenerMensajes(ticketId),
      servicio.obtenerHistorial(ticketId),
      cargar(),
    ]);
    if (abierto.current !== ticketId) return;
    setTicket(actual);
    setMensajes(nuevos);
    setHistorial(pasos);
  };

  const crear = async (datos) => {
    const { ticketId } = await intentar(() => servicio.crearTicket(datos), 'No se pudo enviar. Intenta de nuevo.');
    cargar();
    return ticketId;
  };

  const editar = async (ticketId, cambios) => {
    await intentar(() => servicio.actualizarTicket(ticketId, cambios), 'No se pudo actualizar el ticket.');
    refrescar(ticketId).catch(() => {});
  };

  const responder = async (ticketId, texto) => {
    await intentar(() => servicio.enviarMensaje(ticketId, texto), 'No se pudo enviar el mensaje.');
    refrescar(ticketId).catch(() => {});
  };

  const elegirCanal = async (ticketId, canal) => {
    await intentar(() => servicio.elegirCanal(ticketId, canal), 'No se pudo guardar por dónde seguir. Intenta de nuevo.');
    refrescar(ticketId).catch(() => {});
  };

  return {
    tickets, errorCarga, cargar,
    ticket, mensajes, historial, tecnicos,
    abrir, cerrar,
    crear, editar, responder, elegirCanal,
  };
};

export default useTickets;
