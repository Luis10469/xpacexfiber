import * as repository from './planes.repository.js';

export const getPlanes = async () => {
  const rows = await repository.listarActivos();
  return rows;
};
export const getPlanesPublicos = async () => {
  const rows = await repository.listarPublicos();
  return rows;
};
export const createPlan = async datos => {
  const {
    nombre,
    velocidad,
    precio,
    descripcion
  } = datos;
  await repository.crear(nombre, velocidad, precio, descripcion);
  return {
    message: 'Plan creado exitosamente'
  };
};
export const updatePlan = async (id, datos) => {
  const {
    nombre,
    velocidad,
    precio,
    descripcion,
    estado
  } = datos;
  await repository.actualizar(nombre, velocidad, precio, descripcion, estado, id);
  return {
    message: 'Plan actualizado'
  };
};
export const deletePlan = async id => {
  await repository.desactivar(id);
  return {
    message: 'Plan desactivado'
  };
};
