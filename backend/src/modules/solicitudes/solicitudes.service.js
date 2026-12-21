import * as repository from './solicitudes.repository.js';
import { AppError } from '../../errors/AppError.js';

export const ESTADOS = ['nueva', 'contactada', 'instalada', 'descartada'];
const TIPOS = ['instalacion', 'contacto'];

const RE_TELEFONO = /^\+?[\d\s-]{7,20}$/;
const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const limpio = (valor) => (typeof valor === 'string' ? valor.trim() : '');
const entero = (valor) => {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const rechazar = (campos) => {
  throw new AppError(400, { message: 'Revisa los datos del formulario.', campos });
};

/**
 * Valida y guarda una solicitud pública. `instalacion` pide teléfono,
 * dirección y una zona con servicio; `contacto` pide mensaje y un medio
 * de respuesta (teléfono o correo).
 */
export const crearSolicitud = async (datos = {}) => {
  // Campo trampa: las personas no lo ven; si llega lleno es un robot.
  // Se responde igual que un envío correcto para no darle pistas.
  if (limpio(datos.sitio_web)) return { message: 'Solicitud recibida', id: null };

  const tipo = TIPOS.includes(datos.tipo) ? datos.tipo : 'instalacion';
  const nombre = limpio(datos.nombre);
  const telefono = limpio(datos.telefono);
  const correo = limpio(datos.correo).toLowerCase();
  const direccion = limpio(datos.direccion);
  const mensaje = limpio(datos.mensaje);
  const zonaId = datos.zona_id == null || datos.zona_id === '' ? null : entero(datos.zona_id);
  const planId = datos.plan_id == null || datos.plan_id === '' ? null : entero(datos.plan_id);

  const campos = {};
  if (nombre.length < 2 || nombre.length > 120) campos.nombre = 'Escribe tu nombre.';
  if (telefono && !RE_TELEFONO.test(telefono)) campos.telefono = 'Escribe un teléfono válido.';
  if (correo && (correo.length > 120 || !RE_CORREO.test(correo))) campos.correo = 'Escribe un correo válido.';
  if (mensaje.length > 1000) campos.mensaje = 'El mensaje es muy largo (máximo 1000 caracteres).';
  if (datos.plan_id != null && datos.plan_id !== '' && !planId) campos.plan_id = 'Elige un plan de la lista.';

  if (tipo === 'instalacion') {
    if (!telefono) campos.telefono ??= 'Necesitamos un teléfono para agendar la instalación.';
    if (direccion.length < 5 || direccion.length > 200) campos.direccion = 'Escribe la dirección completa.';
    if (!zonaId) campos.zona_id = 'Elige tu barrio o sector.';
  } else {
    if (!telefono && !correo) campos.telefono ??= 'Déjanos un teléfono o un correo para responderte.';
    if (mensaje.length < 5) campos.mensaje ??= 'Escribe tu mensaje.';
    if (direccion.length > 200) campos.direccion = 'La dirección es muy larga.';
  }
  if (Object.keys(campos).length) rechazar(campos);

  if (zonaId && (await repository.zonaActiva(zonaId)).length === 0) {
    rechazar({ zona_id: 'Todavía no tenemos servicio en esa zona.' });
  }
  if (planId && (await repository.planActivo(planId)).length === 0) {
    rechazar({ plan_id: 'Ese plan ya no está disponible.' });
  }

  const [fila] = await repository.crear({
    tipo,
    nombre,
    telefono: telefono || null,
    correo: correo || null,
    direccion: direccion || null,
    zona_id: zonaId,
    plan_id: planId,
    mensaje: mensaje || null,
  });
  return { message: 'Solicitud recibida', id: fila.id };
};

export const listarSolicitudes = async (estado) => {
  if (estado && !ESTADOS.includes(estado)) {
    throw new AppError(400, { message: 'Estado no válido.' });
  }
  return repository.listar(estado || null);
};

export const actualizarSolicitud = async (idCrudo, datos = {}) => {
  const id = entero(idCrudo);
  if (!id) throw new AppError(400, { message: 'Solicitud no válida.' });
  if (!ESTADOS.includes(datos.estado)) {
    throw new AppError(400, { message: `El estado debe ser: ${ESTADOS.join(', ')}.` });
  }
  const nota = limpio(datos.nota);
  if (nota.length > 1000) throw new AppError(400, { message: 'La nota es muy larga (máximo 1000 caracteres).' });

  const [fila] = await repository.actualizar(id, datos.estado, nota || null);
  if (!fila) throw new AppError(404, { message: 'Solicitud no encontrada.' });
  return fila;
};
