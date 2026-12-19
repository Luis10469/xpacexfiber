import * as service from './zonas.service.js';
import { AppError } from '../../errors/AppError.js';
export const getZonas = async (req, res) => {
  try {
    const resultado = await service.getZonas();
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    return res.status(500).json({
      message: "Error al obtener zonas",
      error: error.message
    });
  }
};
export const getZonaById = async (req, res) => {
  try {
    const resultado = await service.getZonaById(req.params.id);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    res.status(500).json({
      message: "Error",
      error: error.message
    });
  }
};
export const createZona = async (req, res) => {
  try {
    const resultado = await service.createZona(req.body);
    return res.status(201).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al crear la zona",
      error: error.message
    });
  }
};
export const updateZona = async (req, res) => {
  try {
    const resultado = await service.updateZona(req.params.id, req.body);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al actualizar la zona",
      error: error.message
    });
  }
};
export const getZonasPublicas = async (req, res) => {
  try {
    const resultado = await service.getZonasPublicas();
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    console.error(error);
    res.status(500).json({
      message: "Error al obtener las zonas.",
      error: error.message
    });
  }
};
export const deleteZona = async (req, res) => {
  try {
    const resultado = await service.deleteZona(req.params.id);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error instanceof AppError) return res.status(error.status).json(error.payload);
    res.status(500).json({
      message: "Error",
      error: error.message
    });
  }
};
