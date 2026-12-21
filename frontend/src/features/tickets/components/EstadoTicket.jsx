export const ESTADOS_TICKET = ['Pendiente', 'En proceso', 'Respondido', 'Resuelto', 'Cerrado'];
export const PRIORIDADES = ['Baja', 'Media', 'Alta'];

const CLASES = {
  Pendiente: 'bg-aviso-suave text-aviso',
  'En proceso': 'bg-info-suave text-info',
  Respondido: 'bg-info-suave text-info',
  Resuelto: 'bg-exito-suave text-exito',
  Cerrado: 'bg-fondo text-tenue border border-linea',
};

export const estaAbierto = (ticket) => !['Resuelto', 'Cerrado'].includes(ticket.estado);

const EstadoTicket = ({ estado }) => (
  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${CLASES[estado] || 'bg-fondo text-tenue'}`}>
    {estado}
  </span>
);

export default EstadoTicket;
