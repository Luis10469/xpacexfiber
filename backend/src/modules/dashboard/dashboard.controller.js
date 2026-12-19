import * as service from './dashboard.service.js';
import { AppError } from '../../errors/AppError.js';
export const getDashboard = async (req, res) => {
  try {
    const resultado = await service.getDashboard();
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al obtener estadísticas",
      error: error.message
    });
  }
};
