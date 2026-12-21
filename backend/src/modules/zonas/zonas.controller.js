import * as service from './zonas.service.js';
import { responderError } from '../../errors/responderError.js';
export const getZonas = async (req, res) => {
  try {
    const resultado = await service.getZonas();
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al obtener zonas");
  }
};
export const getZonaById = async (req, res) => {
  try {
    const resultado = await service.getZonaById(req.params.id);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error");
  }
};
export const createZona = async (req, res) => {
  try {
    const resultado = await service.createZona(req.body);
    return res.status(201).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al crear la zona");
  }
};
export const updateZona = async (req, res) => {
  try {
    const resultado = await service.updateZona(req.params.id, req.body);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al actualizar la zona");
  }
};
export const getZonasPublicas = async (req, res) => {
  try {
    const resultado = await service.getZonasPublicas();
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al obtener las zonas.");
  }
};
export const deleteZona = async (req, res) => {
  try {
    const resultado = await service.deleteZona(req.params.id);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error");
  }
};
