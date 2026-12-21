import * as service from './solicitudes.service.js';
import { responderError } from '../../errors/responderError.js';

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
