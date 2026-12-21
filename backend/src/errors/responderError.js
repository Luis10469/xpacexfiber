import { AppError } from './AppError.js';

/**
 * Respuesta de error común a todos los controladores.
 * Un AppError es un error esperado (datos inválidos, no encontrado...) y sale
 * tal cual. Cualquier otro (falla de SQL, de red, de código) se registra en el
 * servidor y el cliente recibe solo un mensaje genérico: el texto interno puede
 * traer nombres de tablas, restricciones o el servidor de la base.
 */
export const responderError = (res, error, mensaje = 'No se pudo completar la operación. Intenta de nuevo.') => {
  if (error instanceof AppError) {
    return res.status(error.status).json(error.payload);
  }
  console.error(error);
  return res.status(500).json({ ok: false, message: mensaje });
};
