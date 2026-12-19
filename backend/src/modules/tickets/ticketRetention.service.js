import * as repository from './ticketRetention.repository.js';
const RETENCION_DIAS = 7;
export const ejecutarLimpiezaMensajes = async () => {
  const inicio = Date.now();
  await repository.guardarResumen(RETENCION_DIAS);
  await repository.purgarMensajesAntiguos(RETENCION_DIAS);
  const duracionMs = Date.now() - inicio;
  console.log(`🧹 Limpieza de mensajes de tickets completada en ${duracionMs}ms (retención: ${RETENCION_DIAS} días).`);
};
