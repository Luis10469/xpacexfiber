import { hoyEnColombia } from './fechas.js';

/** El estado que ve la gente: una factura pendiente que ya pasó de fecha está vencida. */
export const estadoVisible = ({ estado, fecha_vencimiento: vence }, ahora) =>
  estado === 'pendiente' && vence && vence < hoyEnColombia(ahora) ? 'vencida' : estado;

/** true mientras falte pagarla. */
export const seDebe = (factura) => ['pendiente', 'vencida'].includes(factura.estado);
