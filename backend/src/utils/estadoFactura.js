import { hoyEnColombia } from './fechas.js';

const SIN_PAGAR = ['pendiente', 'vencida'];

/**
 * El estado que ve la gente. Una factura sin pagar está por confirmar si el
 * cliente avisó que la pagó, y vencida si pasó de fecha.
 */
export const estadoVisible = ({ estado, fecha_vencimiento: vence, pago_avisado_en: avisado }, ahora) => {
  if (!SIN_PAGAR.includes(estado)) return estado;
  if (avisado) return 'por_confirmar';
  return vence && vence < hoyEnColombia(ahora) ? 'vencida' : estado;
};

/** true mientras falte pagarla. */
export const seDebe = (factura) => SIN_PAGAR.includes(estadoVisible(factura));
