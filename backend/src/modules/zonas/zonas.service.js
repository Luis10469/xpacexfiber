import * as repository from './zonas.repository.js';
import { AppError } from '../../errors/AppError.js';
export const getZonas = async () => {
  const rows = await repository.listar();
  console.log("ZONAS DESDE SQL:", rows);
  return rows;
};
export const getZonaById = async id => {
  const rows = await repository.buscarPorId(id);
  if (rows.length === 0) {
    throw new AppError(404, {
      message: "Zona no encontrada"
    });
  }
  return rows[0];
};
export const createZona = async datos => {
  const {
    nombre,
    descripcion,
    estado
  } = datos;
  await repository.crear(nombre, descripcion, estado);
  return {
    message: "Zona creada correctamente"
  };
};
export const updateZona = async (id, datos) => {
  const {
    nombre,
    descripcion,
    estado
  } = datos;
  await repository.actualizar(nombre, descripcion, estado, id);
  return {
    message: "Zona actualizada correctamente"
  };
};
export const getZonasPublicas = async () => {
  const rows = await repository.listarPublicas();
  return rows;
};
export const deleteZona = async id => {
  await repository.eliminar(id);
  return {
    message: "Zona eliminada"
  };
};
