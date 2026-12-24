const URGENCIA = { Baja: 'Puede esperar', Media: 'Normal', Alta: 'Sin servicio' };
const MAX_DETALLES = 700;

/** Lo que el cliente le manda a la empresa: el ticket completo, para atenderlo sin abrir el panel. */
export const mensajeCliente = ({ id, asunto, categoria, prioridad, descripcion }, nombre) => {
  const lineas = [`Hola, soy ${nombre || 'cliente de SPEFIBER'}. Abrí el ticket #${id}.`, '', `Asunto: ${asunto}`];
  if (categoria) lineas.push(`Tema: ${categoria}`);
  lineas.push(`Urgencia: ${URGENCIA[prioridad] || prioridad}`);
  if (descripcion) lineas.push('', descripcion.length > MAX_DETALLES ? `${descripcion.slice(0, MAX_DETALLES)}…` : descripcion);
  return lineas.join('\n');
};

/** Con lo que el equipo abre la conversación cuando le escribe al cliente. */
export const saludoEquipo = ({ id, asunto, cliente }) =>
  `Hola, ${cliente}. Te escribimos de SPEFIBER por tu ticket #${id}, «${asunto}».`;
