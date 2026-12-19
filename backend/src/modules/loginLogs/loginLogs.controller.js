import * as service from './loginLogs.service.js';
import { AppError } from '../../errors/AppError.js';
export const getLoginLogs = async (req, res) => {
  try {
    const resultado = await service.getLoginLogs();
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    res.status(500).json({
      message: "Error al obtener historial",
      error: error.message
    });
  }
};
