import { hoyISO } from '../../../shared/utils/fechas.js';
import { normalizar } from '../../../shared/utils/texto.js';

const vence = (factura) => String(factura.fecha_vencimiento || '9999-12-31').slice(0, 10);

const SIN_PAGAR = ['pendiente', 'vencida'];

/**
 * Estado que ve la gente, el mismo del servidor (utils/estadoFactura.js): una
 * factura sin pagar está por confirmar si el cliente avisó que la pagó, y
 * vencida si pasó de fecha.
 */
export const estadoVisible = (factura) => {
  if (!SIN_PAGAR.includes(factura.estado)) return factura.estado;
  if (factura.pago_avisado_en) return 'por_confirmar';
  return vence(factura) < hoyISO() ? 'vencida' : factura.estado;
};

export const seDebe = (factura) => SIN_PAGAR.includes(estadoVisible(factura));

const suma = (lista) => lista.reduce((total, f) => total + Number(f.monto || 0), 0);

/** Lo que falta por pagar, empezando por la que vence primero. */
export const deuda = (lista) => {
  const facturas = lista.filter(seDebe).sort((a, b) => vence(a).localeCompare(vence(b)));
  return {
    total: suma(facturas),
    facturas,
    vencidas: facturas.filter((f) => estadoVisible(f) === 'vencida').length,
    primera: facturas[0] || null,
  };
};

/** Lo que el cliente ya avisó que pagó y la empresa no ha confirmado. */
export const porConfirmar = (lista) => {
  const facturas = lista.filter((f) => estadoVisible(f) === 'por_confirmar');
  return { total: suma(facturas), cuantas: facturas.length };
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
