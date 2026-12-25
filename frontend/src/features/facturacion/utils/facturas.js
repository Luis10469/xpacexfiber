import { hoyISO } from '../../../shared/utils/fechas.js';
import { normalizar } from '../../../shared/utils/texto.js';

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

/** "FAC-01080", "fac 01080" y "01080" son el mismo número. */
const soloNumero = (texto) => normalizar(texto).replace(/[^0-9a-z]/g, '').replace(/^fac/, '');

/** Las facturas que coinciden con lo escrito: el número, completo o por partes, o cualquier otro dato. */
export const buscarFacturas = (lista, escrito) => {
  const texto = normalizar(escrito.trim());
  if (!texto) return lista;
  const numero = soloNumero(escrito);
  // Los contratos empiezan casi todos igual: con pocas cifras saldrían todos.
  const contrato = texto.length >= 8;
  return lista.filter(
    (f) =>
      (numero && soloNumero(f.numero).includes(numero)) ||
      [f.cliente_nombre, f.cliente_correo, f.periodo, f.concepto, contrato && f.codigo_contrato].some(
        (dato) => dato && normalizar(dato).includes(texto)
      )
  );
};
