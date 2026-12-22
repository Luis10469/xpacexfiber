import * as service from './configuracion.service.js';
import { responderError } from '../../errors/responderError.js';

export const getConfiguracion = async (req, res) => {
  try {
    return res.status(200).json(await service.obtener());
  } catch (error) {
    return responderError(res, error, 'No se pudo cargar la configuración.');
  }
};

export const updateConfiguracion = async (req, res) => {
  try {
    return res.status(200).json(await service.actualizar(req.body, req.user.id));
  } catch (error) {
    return responderError(res, error, 'No se pudo guardar la configuración.');
  }
};
