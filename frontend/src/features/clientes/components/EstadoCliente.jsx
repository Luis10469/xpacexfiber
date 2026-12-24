export const ESTADOS_CLIENTE = {
  activo: { texto: 'Activo', clase: 'bg-exito-suave text-exito' },
  suspendido: { texto: 'Suspendido', clase: 'bg-aviso-suave text-aviso' },
  'sin-plan': { texto: 'Sin plan', clase: 'bg-info-suave text-info' },
  cancelado: { texto: 'Cancelado', clase: 'bg-fondo text-tenue border border-linea' },
};

const EstadoCliente = ({ estado }) => {
  const e = ESTADOS_CLIENTE[estado] || { texto: estado || 'Sin estado', clase: 'bg-fondo text-tenue' };
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${e.clase}`}>{e.texto}</span>;
};

export default EstadoCliente;
