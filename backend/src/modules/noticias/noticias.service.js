import { AppError } from '../../errors/AppError.js';
import * as repository from './noticias.repository.js';
const TIPOS_VALIDOS = ["noticia", "mantenimiento", "aviso", "promocion"];
const DESTINATARIOS_VALIDOS = ["todos", "especificos"];
export const crearNoticia = async (emisorId, datos) => {
  const {
    titulo,
    contenido,
    tipo = "noticia",
    destinatario_tipo = "todos",
    usuario_ids = []
  } = datos;
  if (!titulo?.trim()) {
    throw new AppError(400, "El título es obligatorio.");
  }
  if (!contenido?.trim()) {
    throw new AppError(400, "El contenido es obligatorio.");
  }
  if (!TIPOS_VALIDOS.includes(tipo)) {
    throw new AppError(400, "El tipo de noticia no es válido.");
  }
  if (!DESTINATARIOS_VALIDOS.includes(destinatario_tipo)) {
    throw new AppError(400, "El tipo de destinatario no es válido.");
  }
  let idsEspecificos = [];
  if (destinatario_tipo === "especificos") {
    idsEspecificos = [...new Set((usuario_ids || []).map(Number).filter(id => Number.isInteger(id) && id > 0))];
    if (!idsEspecificos.length) {
      throw new AppError(400, "Debe seleccionar al menos un usuario destinatario.");
    }
    const existentes = await repository.buscarDestinatarios(idsEspecificos);
    const idsExistentes = new Set(existentes.map(u => Number(u.id)));
    const idsInvalidos = idsEspecificos.filter(id => !idsExistentes.has(id));
    if (idsInvalidos.length) {
      throw new AppError(400, `Los siguientes usuario_ids no existen: ${idsInvalidos.join(", ")}`);
    }
  }
  const resultado = await repository.insertar(titulo, contenido, tipo, destinatario_tipo, emisorId);
  const noticiaId = resultado[0]?.id;
  if (!noticiaId) {
    throw new AppError(500, "No se pudo crear la noticia.");
  }
  let destinatarios = 0;
  if (destinatario_tipo === "todos") {
    const insertados = await repository.notificarTodos(noticiaId, titulo, contenido);
    destinatarios = insertados.length;
  } else {
    const insertados = await repository.notificarSeleccionados(noticiaId, titulo, contenido, idsEspecificos);
    destinatarios = insertados.length;
  }
  return {
    noticiaId,
    destinatarios
  };
};
export const obtenerNoticias = (filtros = {}) => repository.obtenerNoticias(filtros);
export const obtenerMisNotificaciones = (usuarioId, opciones = {}) => repository.obtenerMisNotificaciones(usuarioId, opciones);
export const marcarNotificacionLeida = async (id, usuarioId) => {
  const resultado = await repository.marcarLeida(id, usuarioId);
  if (!resultado.length) {
    throw new AppError(404, "Notificación no encontrada.");
  }
  return true;
};
export const marcarTodasLeidas = async usuarioId => {
  await repository.marcarTodasLeidas(usuarioId);
  return true;
};
