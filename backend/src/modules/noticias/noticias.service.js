import { AppError } from '../../errors/AppError.js';
import * as repository from './noticias.repository.js';
const TIPOS_VALIDOS = ["noticia", "mantenimiento", "aviso", "promocion"];
const DESTINATARIOS_VALIDOS = ["todos", "especificos"];
const texto = (v) => (typeof v === "string" ? v.trim() : "");
export const crearNoticia = async (emisorId, datos = {}) => {
  const titulo = texto(datos.titulo);
  const contenido = texto(datos.contenido);
  const {
    tipo = "noticia",
    destinatario_tipo = "todos",
    usuario_ids = []
  } = datos;
  if (!titulo) {
    throw new AppError(400, "El título es obligatorio.");
  }
  if (titulo.length > 200) {
    throw new AppError(400, "El título es muy largo (máximo 200 letras).");
  }
  if (!contenido) {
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
  // El aviso y su reparto se guardan juntos: nunca queda publicado sin llegarle a nadie.
  return repository.enTransaccion(async (q) => {
    const resultado = await repository.insertar(titulo, contenido, tipo, destinatario_tipo, emisorId, q);
    const noticiaId = resultado[0]?.id;
    if (!noticiaId) {
      throw new AppError(500, "No se pudo crear la noticia.");
    }
    const insertados = destinatario_tipo === "todos"
      ? await repository.notificarTodos(noticiaId, titulo, contenido, q)
      : await repository.notificarSeleccionados(noticiaId, titulo, contenido, idsEspecificos, q);
    return {
      noticiaId,
      destinatarios: insertados.length
    };
  });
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
