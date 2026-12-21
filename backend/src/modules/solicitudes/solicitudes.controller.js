import * as service from './solicitudes.service.js';
import { AppError } from '../../errors/AppError.js';

// Los errores inesperados se registran en el servidor; al público solo le
// llega un mensaje genérico, sin detalles internos.
const responderError = (res, error, mensaje) => {
  if (error instanceof AppError) return res.status(error.status).json(error.payload);
  console.error(mensaje, error);
  return res.status(500).json({ message: mensaje });
};

export const crearSolicitud = async (req, res) => {
  try {
    return res.status(201).json(await service.crearSolicitud(req.body));
  } catch (error) {
    return responderError(res, error, 'No pudimos registrar tu solicitud. Intenta de nuevo en unos minutos.');
  }
};

export const listarSolicitudes = async (req, res) => {
  try {
    return res.status(200).json(await service.listarSolicitudes(req.query.estado));
  } catch (error) {
    return responderError(res, error, 'No se pudieron cargar las solicitudes.');
  }
};

export const actualizarSolicitud = async (req, res) => {
  try {
    return res.status(200).json(await service.actualizarSolicitud(req.params.id, req.body));
  } catch (error) {
    return responderError(res, error, 'No se pudo actualizar la solicitud.');
  }
};
