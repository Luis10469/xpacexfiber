import { randomInt } from 'node:crypto';

/** "FAC-01080": cifras al azar, para que el número no diga cuántas facturas hay ni cuál sigue. */
export const crearNumeroFactura = (cifras = 5) => `FAC-${String(randomInt(10 ** cifras)).padStart(cifras, '0')}`;
