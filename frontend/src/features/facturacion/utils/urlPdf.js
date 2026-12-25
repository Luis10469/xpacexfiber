import api from '../../../shared/services/api.js';

/** Descarga directa, sin sesión: el código firmado ya dice qué factura es. */
export const urlPdf = (codigo) => `${api.defaults.baseURL}/facturas/publica/${encodeURIComponent(codigo)}/pdf`;
