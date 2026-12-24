import { hoyISO } from '../../../shared/utils/fechas.js';

const vence = (factura) => String(factura.fecha_vencimiento || '9999-12-31').slice(0, 10);

/**
 * Estado que ve la gente: una factura pendiente cuya fecha de vencimiento ya
 * pasó se muestra como vencida, igual que la cuenta el resumen del panel.
 */
export const estadoVisible = (factura) =>
  factura.estado === 'pendiente' && vence(factura) < hoyISO() ? 'vencida' : factura.estado;

/** Lo que falta por pagar, empezando por la que vence primero. */
export const deuda = (lista) => {
  const facturas = lista
    .filter((f) => ['pendiente', 'vencida'].includes(estadoVisible(f)))
    .sort((a, b) => vence(a).localeCompare(vence(b)));
  return {
    total: facturas.reduce((suma, f) => suma + Number(f.monto || 0), 0),
    facturas,
    vencidas: facturas.filter((f) => estadoVisible(f) === 'vencida').length,
    primera: facturas[0] || null,
  };
};
