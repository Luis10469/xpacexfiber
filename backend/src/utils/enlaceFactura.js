import { createHmac, timingSafeEqual } from 'node:crypto';

const DIAS_DE_VIDA = 90;
const dia = (milisegundos) => Math.floor(milisegundos / 86_400_000);

const firmar = (datos) =>
  createHmac('sha256', process.env.JWT_SECRET).update(`factura:${datos}`).digest('hex').slice(0, 32);

/**
 * Código del enlace que abre una sola factura sin ingresar, durante 90 días.
 * Solo lleva letras, números y guiones: así WhatsApp lo reconoce entero.
 */
export const codigoDeFactura = (numero, ahora = Date.now()) => {
  const datos = `${numero.toLowerCase()}-${(dia(ahora) + DIAS_DE_VIDA).toString(36)}`;
  return `${datos}-${firmar(datos)}`;
};

/** { numero, vencido } si el código lo hizo esta app; si no, null. */
export const leerCodigoDeFactura = (codigo, ahora = Date.now()) => {
  const partes = /^([0-9a-z-]{1,20})-([0-9a-z]{1,6})-([0-9a-f]{32})$/.exec(codigo);
  if (!partes) return null;
  const [, numero, vence, firma] = partes;
  if (!timingSafeEqual(Buffer.from(firma), Buffer.from(firmar(`${numero}-${vence}`)))) return null;
  return { numero: numero.toUpperCase(), vencido: dia(ahora) > Number.parseInt(vence, 36) };
};
