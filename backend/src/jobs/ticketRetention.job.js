import { ejecutarLimpiezaMensajes } from '../modules/tickets/ticketRetention.service.js';
const INTERVALO_MS = 24 * 60 * 60 * 1000;
export const programarLimpiezaMensajes = () => {
  const ejecutarConManejoDeErrores = async () => {
    try {
      await ejecutarLimpiezaMensajes();
    } catch (error) {
      console.error("❌ Error en limpieza de mensajes de tickets:", error);
    }
  };
  ejecutarConManejoDeErrores();
  setInterval(ejecutarConManejoDeErrores, INTERVALO_MS);
};
