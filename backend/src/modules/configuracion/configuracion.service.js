import * as repository from './configuracion.repository.js';
import { AppError } from '../../errors/AppError.js';

const rechazar = (mensaje) => {
  throw new AppError(400, { message: mensaje, campos: { whatsapp: mensaje } });
};

/**
 * Deja el número como lo pide wa.me: código del país y solo dígitos.
 * Un celular colombiano de 10 dígitos recibe el 57; los demás países
 * deben escribirse con "+". Vacío significa "sin WhatsApp" (null).
 */
export const normalizarWhatsapp = (valor) => {
  if (typeof valor !== 'string') rechazar('Escribe el número de WhatsApp.');
  const escrito = valor.trim();
  if (!escrito) return null;
  if (!/^\+?[\d\s().-]+$/.test(escrito)) rechazar('El número solo puede tener dígitos, espacios y el signo +.');

  const digitos = escrito.replace(/\D/g, '');
  if (/^3\d{9}$/.test(digitos) && !escrito.startsWith('+')) return `57${digitos}`;
  if (/^573\d{9}$/.test(digitos)) return digitos;
  if (escrito.startsWith('+') && !digitos.startsWith('57') && /^[1-9]\d{7,14}$/.test(digitos)) return digitos;
  return rechazar('Escribe un celular de 10 dígitos. Si es de otro país, empieza con + y su código.');
};

export const obtener = async () => {
  const [fila] = await repository.leer('whatsapp');
  return { whatsapp: fila?.valor ?? null };
};

export const actualizar = async (datos, usuarioId) => {
  const whatsapp = normalizarWhatsapp(datos?.whatsapp);
  await repository.guardar('whatsapp', whatsapp, usuarioId);
  return { whatsapp };
};
