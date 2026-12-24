import * as repository from './planes.repository.js';
import { AppError } from '../../errors/AppError.js';

export const getPlanes = async () => {
  const rows = await repository.listarActivos();
  return rows;
};
export const getPlanesPublicos = async () => {
  const rows = await repository.listarPublicos();
  return rows;
};

const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');
const datosPlan = (datos = {}) => {
  const campos = {};
  const nombre = texto(datos.nombre);
  const velocidad = texto(datos.velocidad);
  const descripcion = texto(datos.descripcion);
  const precio = Number(datos.precio);
  if (!nombre || nombre.length > 100) campos.nombre = 'Ponle un nombre al plan (máximo 100 letras).';
  if (!velocidad || velocidad.length > 50) campos.velocidad = 'Escribe la velocidad, por ejemplo 300 Mbps.';
  if (!(precio > 0 && precio < 100_000_000)) campos.precio = 'Escribe un precio mayor que cero.';
  if (descripcion.length > 1000) campos.descripcion = 'La descripción es muy larga (máximo 1000 letras).';
  if (Object.keys(campos).length) {
    throw new AppError(400, { message: Object.values(campos)[0], campos });
  }
  return { nombre, velocidad, precio, descripcion: descripcion || null, estado: datos.estado !== false };
};
const exigirPlan = ([plan]) => {
  if (!plan) throw new AppError(404, { message: 'Ese plan ya no existe.' });
};

export const createPlan = async datos => {
  const { nombre, velocidad, precio, descripcion } = datosPlan(datos);
  await repository.crear(nombre, velocidad, precio, descripcion);
  return {
    message: 'Plan creado exitosamente'
  };
};
export const updatePlan = async (id, datos) => {
  const { nombre, velocidad, precio, descripcion, estado } = datosPlan(datos);
  exigirPlan(await repository.actualizar(nombre, velocidad, precio, descripcion, estado, id));
  return {
    message: 'Plan actualizado'
  };
};
export const deletePlan = async id => {
  exigirPlan(await repository.desactivar(id));
  return {
    message: 'Plan desactivado'
  };
};
