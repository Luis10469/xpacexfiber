import * as service from './loginLogs.service.js';
import { responderError } from '../../errors/responderError.js';
export const getLoginLogs = async (req, res) => {
  try {
    const resultado = await service.getLoginLogs(req.query);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al obtener historial");
  }
};
