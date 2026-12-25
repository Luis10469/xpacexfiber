import { estadoVisible } from '../utils/facturas.js';

const ESTADOS = {
  pendiente: { texto: 'Por pagar', clase: 'bg-info-suave text-info' },
  vencida: { texto: 'Vencida', clase: 'bg-peligro-suave text-peligro' },
  por_confirmar: { texto: 'Por confirmar', clase: 'bg-aviso-suave text-aviso' },
  pagada: { texto: 'Pagada', clase: 'bg-exito-suave text-exito' },
  anulada: { texto: 'Anulada', clase: 'bg-fondo text-tenue border border-linea' },
};

const EstadoFactura = ({ factura }) => {
  const estado = estadoVisible(factura);
  const e = ESTADOS[estado] || { texto: estado, clase: 'bg-fondo text-tenue' };
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${e.clase}`}>{e.texto}</span>;
};

export default EstadoFactura;
