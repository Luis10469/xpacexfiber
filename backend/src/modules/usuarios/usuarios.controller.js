import * as service from './usuarios.service.js';
import { responderError } from '../../errors/responderError.js';
export const getUsuarios = async (req, res) => {
  try {
    const resultado = await service.getUsuarios();
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al obtener los usuarios");
  }
};
export const createUsuario = async (req, res) => {
  try {
    const resultado = await service.createUsuario(req.body);
    return res.status(201).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al crear el usuario");
  }
};
export const updateUsuario = async (req, res) => {
  try {
    const resultado = await service.updateUsuario(req.params.id, req.body, req.user);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al actualizar el usuario");
  }
};
export const convertirCliente = async (req, res) => {
  try {
    const resultado = await service.convertirCliente(req.params.id);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al convertir el usuario");
  }
};
export const getMiCuenta = async (req, res) => {
  try {
    return res.status(200).json(await service.getMiCuenta(req.user));
  } catch (error) {
    return responderError(res, error, "No se pudieron cargar tus datos");
  }
};
export const updateMiCuenta = async (req, res) => {
  try {
    return res.status(200).json(await service.updateMiCuenta(req.user, req.body));
  } catch (error) {
    return responderError(res, error, "No se pudieron guardar tus datos");
  }
};
export const updateMiContrasena = async (req, res) => {
  try {
    return res.status(200).json(await service.updateMiContrasena(req.user, req.body));
  } catch (error) {
    return responderError(res, error, "No se pudo cambiar la contraseña");
  }
};
