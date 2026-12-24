import * as repository from './zonas.repository.js';
import { AppError } from '../../errors/AppError.js';

// Normaliza y valida lo que llega del formulario de zonas.
const datosZona = (datos = {}) => {
  const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
  const descripcion = typeof datos.descripcion === 'string' ? datos.descripcion.trim() : '';
  if (nombre.length < 2 || nombre.length > 100) {
    throw new AppError(400, { message: 'Escribe el nombre de la zona (2 a 100 caracteres).' });
  }
  const estado = datos.estado === undefined ? true : datos.estado === true || datos.estado === 1 || datos.estado === '1';
  return { nombre, descripcion: descripcion || null, estado };
};
const exigirZona = ([zona]) => {
  if (!zona) throw new AppError(404, { message: "Zona no encontrada" });
  return zona;
};
export const getZonas = async () => {
  const rows = await repository.listar();
  return rows;
};
export const getZonaById = async id => {
  return exigirZona(await repository.buscarPorId(id));
};
export const createZona = async datos => {
  const { nombre, descripcion, estado } = datosZona(datos);
  await repository.crear(nombre, descripcion, estado);
  return {
    message: "Zona creada correctamente"
  };
};
export const updateZona = async (id, datos) => {
  const { nombre, descripcion, estado } = datosZona(datos);
  exigirZona(await repository.actualizar(nombre, descripcion, estado, id));
  return {
    message: "Zona actualizada correctamente"
  };
};
export const getZonasPublicas = async () => {
  const rows = await repository.listarPublicas();
  return rows;
};
export const deleteZona = async id => {
  const [{ total = 0 } = {}] = await repository.contarClientes(id);
  if (Number(total) > 0) {
    throw new AppError(409, {
      message: `Esta zona tiene ${total} ${Number(total) === 1 ? 'cliente' : 'clientes'}. Pausa la zona en vez de borrarla.`
    });
  }
  exigirZona(await repository.eliminar(id));
  return {
    message: "Zona eliminada"
  };
};
