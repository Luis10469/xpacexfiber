import { hoyISO } from '../../../shared/utils/fechas.js';

const ESTADOS = {
  pendiente: { texto: 'Por pagar', clase: 'bg-info-suave text-info' },
  vencida: { texto: 'Vencida', clase: 'bg-peligro-suave text-peligro' },
  pagada: { texto: 'Pagada', clase: 'bg-exito-suave text-exito' },
  anulada: { texto: 'Anulada', clase: 'bg-fondo text-tenue border border-linea' },
};

/**
 * Estado que ve la gente: una factura pendiente cuya fecha de vencimiento ya
 * pasó se muestra como vencida, igual que la cuenta el resumen del panel.
 */
export const estadoVisible = (factura) =>
  factura.estado === 'pendiente' && factura.fecha_vencimiento && String(factura.fecha_vencimiento).slice(0, 10) < hoyISO()
    ? 'vencida'
    : factura.estado;

const EstadoFactura = ({ factura }) => {
  const estado = estadoVisible(factura);
  const e = ESTADOS[estado] || { texto: estado, clase: 'bg-fondo text-tenue' };
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${e.clase}`}>{e.texto}</span>;
};

export default EstadoFactura;
