import * as service from './planes.service.js';
import { responderError } from '../../errors/responderError.js';
export const getPlanes = async (req, res) => {
  try {
    const resultado = await service.getPlanes();
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error");
  }
};
export const getPlanesPublicos = async (req, res) => {
  try {
    const resultado = await service.getPlanesPublicos();
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al obtener los planes públicos.");
  }
};
export const createPlan = async (req, res) => {
  try {
    const resultado = await service.createPlan(req.body);
    return res.status(201).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error");
  }
};
export const updatePlan = async (req, res) => {
  try {
    const resultado = await service.updatePlan(req.params.id, req.body);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error");
  }
};
export const deletePlan = async (req, res) => {
  try {
    const resultado = await service.deletePlan(req.params.id);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error");
  }
};
