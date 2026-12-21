import * as service from './dashboard.service.js';
import { responderError } from '../../errors/responderError.js';
export const getDashboard = async (req, res) => {
  try {
    const resultado = await service.getDashboard();
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al obtener estadísticas");
  }
};
