import * as service from './auth.service.js';
import { responderError } from '../../errors/responderError.js';
export const login = async (req, res) => {
  try {
    const resultado = await service.login(req.body, {
      ip: req.ip,
      navegador: req.headers["user-agent"]
    });
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error en el servidor");
  }
};
export const register = async (req, res) => {
  try {
    const resultado = await service.register(req.body);
    return res.status(201).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al registrar");
  }
};
export const recoverPassword = async (req, res) => {
  try {
    const resultado = await service.recoverPassword(req.body);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error);
  }
};
export const resetPassword = async (req, res) => {
  try {
    const resultado = await service.resetPassword(req.body);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al actualizar la contraseña");
  }
};
