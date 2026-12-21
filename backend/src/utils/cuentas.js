import { AppError } from '../errors/AppError.js';

// Reglas de una cuenta, iguales en el registro público, el restablecimiento
// de contraseña y las cuentas que crea el administrador.
export const ROLES = ['admin', 'tecnico', 'cliente'];
export const MIN_CONTRASENA = 8;

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONO = /^\+?[\d\s().-]{7,20}$/;
const texto = (v) => (typeof v === 'string' ? v.trim() : '');

/** Mensaje del problema de la contraseña, o null si sirve. */
const problemaContrasena = (contrasena) => {
  if (typeof contrasena !== 'string' || contrasena.length < MIN_CONTRASENA) {
    return `La contraseña debe tener al menos ${MIN_CONTRASENA} caracteres.`;
  }
  // bcrypt solo usa los primeros 72 bytes: más largo daría una falsa sensación de seguridad.
  if (Buffer.byteLength(contrasena, 'utf8') > 72) return 'La contraseña es muy larga (máximo 72 caracteres).';
  return null;
};

export const validarContrasena = (contrasena) => {
  const problema = problemaContrasena(contrasena);
  if (problema) throw new AppError(400, { message: problema, campos: { contraseña: problema } });
};

/**
 * Normaliza y valida nombre, correo, teléfono y, si se pide, contraseña.
 * Lanza 400 con el detalle por campo.
 */
export const datosCuenta = (datos = {}, { conContrasena = true } = {}) => {
  const campos = {};
  const nombre = texto(datos.nombre);
  const correo = texto(datos.correo);
  const telefono = texto(datos.telefono);
  if (nombre.length < 2 || nombre.length > 100) campos.nombre = 'Escribe el nombre (2 a 100 caracteres).';
  if (!CORREO.test(correo) || correo.length > 255) campos.correo = 'Escribe un correo válido.';
  if (telefono && !TELEFONO.test(telefono)) campos.telefono = 'Escribe un teléfono válido.';
  if (conContrasena) {
    const problema = problemaContrasena(datos.contraseña);
    if (problema) campos.contraseña = problema;
  }
  if (Object.keys(campos).length) {
    throw new AppError(400, { message: Object.values(campos)[0], campos });
  }
  return { nombre, correo, telefono: telefono || null, contraseña: datos.contraseña };
};

/** Nombre, teléfono, rol y estado al editar una cuenta (el correo no cambia aquí). */
export const datosEdicion = (datos = {}) => {
  const campos = {};
  const nombre = texto(datos.nombre);
  const telefono = texto(datos.telefono);
  if (nombre.length < 2 || nombre.length > 100) campos.nombre = 'Escribe el nombre (2 a 100 caracteres).';
  if (telefono && !TELEFONO.test(telefono)) campos.telefono = 'Escribe un teléfono válido.';
  if (!ROLES.includes(datos.rol)) campos.rol = 'Elige un rol: administrador, técnico o cliente.';
  if (typeof datos.estado !== 'boolean') campos.estado = 'Indica si la cuenta está activa.';
  if (Object.keys(campos).length) {
    throw new AppError(400, { message: Object.values(campos)[0], campos });
  }
  return { nombre, telefono: telefono || null, rol: datos.rol, estado: datos.estado };
};
