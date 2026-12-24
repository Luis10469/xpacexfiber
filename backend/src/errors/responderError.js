import { AppError } from './AppError.js';

// Códigos de PostgreSQL que causa un dato mal escrito, no una falla del sistema.
const DATO_RECHAZADO = {
  '22P02': [400, 'Un dato no tiene el formato correcto.'],
  22003: [400, 'Un número está fuera de lo permitido.'],
  22001: [400, 'Un dato es más largo de lo permitido.'],
  22007: [400, 'Una fecha no es válida.'],
  22008: [400, 'Una fecha no es válida.'],
  22021: [400, 'Un dato tiene caracteres que no se pueden guardar.'],
  23502: [400, 'Falta un dato obligatorio.'],
  23514: [400, 'Un dato no es válido.'],
  23503: [409, 'Un dato relacionado ya no existe o está en uso. Recarga la página.'],
  23505: [409, 'Ya existe un registro con esos datos.'],
};

/**
 * Respuesta de error común a todos los controladores.
 * Un AppError es un error esperado (datos inválidos, no encontrado...) y sale
 * tal cual. Un dato que la base rechaza es un 400 o 409 con mensaje propio.
 * Cualquier otro (falla de SQL, de red, de código) se registra en el servidor y
 * el cliente recibe solo un mensaje genérico: el texto interno puede traer
 * nombres de tablas, restricciones o el servidor de la base.
 */
export const responderError = (res, error, mensaje = 'No se pudo completar la operación. Intenta de nuevo.') => {
  if (error instanceof AppError) {
    return res.status(error.status).json(error.payload);
  }
  const rechazo = DATO_RECHAZADO[error?.code];
  if (rechazo) {
    console.warn('Dato rechazado por la base:', error.code, error.constraint || error.column || '');
    return res.status(rechazo[0]).json({ ok: false, message: rechazo[1] });
  }
  console.error(error);
  return res.status(500).json({ ok: false, message: mensaje });
};
