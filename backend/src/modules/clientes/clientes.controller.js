import * as service from './clientes.service.js';
import { AppError } from '../../errors/AppError.js';
export const getClientes = async (req, res) => {
  try {
    const resultado = await service.getClientes();
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al obtener clientes",
      error: error.message
    });
  }
};
export const getClienteById = async (req, res) => {
  try {
    const resultado = await service.getClienteById(req.params.id, req.user);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: error.message
    });
  }
};
export const getMiServicio = async (req, res) => {
  try {
    const resultado = await service.getMiServicio(req.user);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: error.message
    });
  }
};
export const createCliente = async (req, res) => {
  try {
    const resultado = await service.createCliente(req.body);
    return res.status(201).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al crear cliente",
      error: error.message
    });
  }
};
export const updateCliente = async (req, res) => {
  try {
    const resultado = await service.updateCliente(req.params.id, req.body);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al actualizar cliente",
      error: error.message
    });
  }
};
export const deleteCliente = async (req, res) => {
  try {
    const resultado = await service.deleteCliente(req.params.id);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al suspender cliente",
      error: error.message
    });
  }
};
export const actualizarFechaInstalacion = async (req, res) => {
  try {
    const resultado = await service.actualizarFechaInstalacion(req.params.id, req.body, req.user);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: error.message
    });
  }
};
