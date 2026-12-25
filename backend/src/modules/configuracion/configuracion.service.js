import * as repository from './configuracion.repository.js';
import { AppError } from '../../errors/AppError.js';

const RENGLONES_DE_PAGO = 8;

const rechazar = (campo, mensaje) => {
  throw new AppError(400, { message: mensaje, campos: { [campo]: mensaje } });
};

/**
 * Deja el número como lo pide wa.me: código del país y solo dígitos.
 * Un celular colombiano de 10 dígitos recibe el 57; los demás países
 * deben escribirse con "+". Vacío significa "sin WhatsApp" (null).
 */
export const normalizarWhatsapp = (valor) => {
  if (typeof valor !== 'string') rechazar('whatsapp', 'Escribe el número de WhatsApp.');
  const escrito = valor.trim();
  if (!escrito) return null;
  if (!/^\+?[\d\s().-]+$/.test(escrito)) rechazar('whatsapp', 'El número solo puede tener dígitos, espacios y el signo +.');

  const digitos = escrito.replace(/\D/g, '');
  if (/^3\d{9}$/.test(digitos) && !escrito.startsWith('+')) return `57${digitos}`;
  if (/^573\d{9}$/.test(digitos)) return digitos;
  if (escrito.startsWith('+') && !digitos.startsWith('57') && /^[1-9]\d{7,14}$/.test(digitos)) return digitos;
  return rechazar('whatsapp', 'Escribe un celular de 10 dígitos. Si es de otro país, empieza con + y su código.');
};

/** Texto para la factura, sin renglones vacíos ni espacios de más. Vacío significa "no mostrarlo" (null). */
const texto = (campo, maximo, renglones = 1) => (valor) => {
  if (typeof valor !== 'string') rechazar(campo, 'Escribe un texto.');
  const partes = (renglones > 1 ? valor.split('\n') : [valor]).map((parte) => parte.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const limpio = partes.join('\n');
  if (limpio.length > maximo) rechazar(campo, `Es muy largo: usa máximo ${maximo} caracteres.`);
  if (partes.length > renglones) rechazar(campo, `Usa máximo ${renglones} renglones, para que la factura quepa en una hoja.`);
  return limpio || null;
};

const CAMPOS = {
  whatsapp: normalizarWhatsapp,
  razon_social: texto('razon_social', 120),
  nit: texto('nit', 40),
  direccion: texto('direccion', 200),
  formas_pago: texto('formas_pago', 500, RENGLONES_DE_PAGO),
};

/** Los datos del negocio. Ninguno es reservado: salen en el sitio y en las facturas. */
export const obtener = async () => {
  const guardados = new Map((await repository.leer()).map(({ clave, valor }) => [clave, valor]));
  return Object.fromEntries(Object.keys(CAMPOS).map((campo) => [campo, guardados.get(campo) ?? null]));
};

/** Cambia solo los datos que llegan; los demás quedan como estaban. */
export const actualizar = async (datos, usuarioId) => {
  const valores = {};
  for (const [campo, normalizar] of Object.entries(CAMPOS)) {
    if (datos?.[campo] !== undefined) valores[campo] = normalizar(datos[campo]);
  }
  if (!Object.keys(valores).length) throw new AppError(400, 'No llegó ningún dato para guardar.');
  await repository.guardar(valores, usuarioId);
  return valores;
};
