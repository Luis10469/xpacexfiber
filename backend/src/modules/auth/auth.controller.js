import * as service from './auth.service.js';
import { AppError } from '../../errors/AppError.js';
export const login = async (req, res) => {
  try {
    const resultado = await service.login(req.body, {
      ip: req.ip,
      navegador: req.headers["user-agent"]
    });
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error en el servidor",
      error: error.message
    });
  }
};
export const register = async (req, res) => {
  try {
    const resultado = await service.register(req.body);
    return res.status(201).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error('Error en register:', error);
    res.status(500).json({
      message: 'Error al registrar',
      error: error.message
    });
  }
};
export const recoverPassword = async (req, res) => {
  try {
    const resultado = await service.recoverPassword(req.body);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: error.message
    });
  }
};
export const resetPassword = async (req, res) => {
  try {
    const resultado = await service.resetPassword(req.body);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al actualizar la contraseña",
      error: error.message
    });
  }
};
