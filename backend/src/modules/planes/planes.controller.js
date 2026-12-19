import * as service from './planes.service.js';
import { AppError } from '../../errors/AppError.js';
export const getPlanes = async (req, res) => {
  try {
    const resultado = await service.getPlanes();
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    res.status(500).json({
      message: 'Error',
      error: error.message
    });
  }
};
export const getPlanesPublicos = async (req, res) => {
  try {
    const resultado = await service.getPlanesPublicos();
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al obtener los planes públicos.",
      error: error.message
    });
  }
};
export const createPlan = async (req, res) => {
  try {
    const resultado = await service.createPlan(req.body);
    return res.status(201).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    res.status(500).json({
      message: 'Error',
      error: error.message
    });
  }
};
export const updatePlan = async (req, res) => {
  try {
    const resultado = await service.updatePlan(req.params.id, req.body);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    res.status(500).json({
      message: 'Error',
      error: error.message
    });
  }
};
export const deletePlan = async (req, res) => {
  try {
    const resultado = await service.deletePlan(req.params.id);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    res.status(500).json({
      message: 'Error',
      error: error.message
    });
  }
};
