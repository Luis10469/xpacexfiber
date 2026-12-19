import * as service from './usuarios.service.js';
import { AppError } from '../../errors/AppError.js';
export const getUsuarios = async (req, res) => {
  try {
    const resultado = await service.getUsuarios();
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al obtener los usuarios",
      error: error.message
    });
  }
};
export const createUsuario = async (req, res) => {
  try {
    const resultado = await service.createUsuario(req.body);
    return res.status(201).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al crear el usuario",
      error: error.message
    });
  }
};
export const updateUsuario = async (req, res) => {
  try {
    const resultado = await service.updateUsuario(req.params.id, req.body);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al actualizar el usuario",
      error: error.message
    });
  }
};
export const convertirCliente = async (req, res) => {
  try {
    const resultado = await service.convertirCliente(req.params.id);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al convertir el usuario",
      error: error.message
    });
  }
};
