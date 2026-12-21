import * as service from './clientes.service.js';
import { responderError } from '../../errors/responderError.js';
export const getClientes = async (req, res) => {
  try {
    const resultado = await service.getClientes();
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al obtener clientes");
  }
};
export const getClienteById = async (req, res) => {
  try {
    const resultado = await service.getClienteById(req.params.id, req.user);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error);
  }
};
export const getMiServicio = async (req, res) => {
  try {
    const resultado = await service.getMiServicio(req.user);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error);
  }
};
export const createCliente = async (req, res) => {
  try {
    const resultado = await service.createCliente(req.body);
    return res.status(201).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al crear cliente");
  }
};
export const updateCliente = async (req, res) => {
  try {
    const resultado = await service.updateCliente(req.params.id, req.body);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al actualizar cliente");
  }
};
export const deleteCliente = async (req, res) => {
  try {
    const resultado = await service.deleteCliente(req.params.id);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error, "Error al suspender cliente");
  }
};
export const actualizarFechaInstalacion = async (req, res) => {
  try {
    const resultado = await service.actualizarFechaInstalacion(req.params.id, req.body, req.user);
    return res.status(200).json(resultado);
  } catch (error) {
    return responderError(res, error);
  }
};
