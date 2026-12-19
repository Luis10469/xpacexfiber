import { AppError } from '../../errors/AppError.js';
import * as repository from './facturas.repository.js';
const ESTADOS_VALIDOS = ["pendiente", "pagada", "vencida", "anulada"];
export const crearFactura = async (adminId, datos) => {
  const {
    cliente_id,
    plan_id,
    monto,
    periodo,
    concepto,
    fecha_emision,
    fecha_vencimiento,
    estado = "pendiente",
    forzar = false
  } = datos;
  const clienteId = Number(cliente_id);
  if (!Number.isInteger(clienteId) || clienteId <= 0) {
    throw new AppError(400, "Debe seleccionar un cliente válido.");
  }
  const montoNumerico = Number(monto);
  if (!Number.isFinite(montoNumerico) || montoNumerico <= 0) {
    throw new AppError(400, "El valor de la factura debe ser mayor a 0.");
  }
  if (!ESTADOS_VALIDOS.includes(estado)) {
    throw new AppError(400, "El estado de la factura no es válido.");
  }
  if (!fecha_emision) {
    throw new AppError(400, "La fecha de emisión es obligatoria.");
  }
  const clientes = await repository.buscarCliente(clienteId);
  if (!clientes.length) {
    throw new AppError(404, "Cliente no encontrado.");
  }
  const cliente = clientes[0];
  if (periodo) {
    const duplicadas = await repository.buscarDuplicadas(clienteId, periodo);
    if (duplicadas.length && !forzar) {
      throw new AppError(409, `Ya existe la factura ${duplicadas[0].numero} para este cliente durante ${periodo}.`);
    }
  }
  const insertados = await repository.insertar(clienteId, plan_id, montoNumerico, fecha_emision, fecha_vencimiento, periodo, concepto, estado);
  const facturaId = insertados[0]?.id;
  if (!facturaId) {
    throw new AppError(500, "No se pudo crear la factura.");
  }
  const actualizadas = await repository.asignarNumero(facturaId);
  const factura = actualizadas[0];
  const montoFormateado = montoNumerico.toLocaleString("es-CO");
  const periodoTexto = periodo ? ` correspondiente a ${periodo}` : "";
  await repository.notificarPublicacion(cliente, factura, periodoTexto, montoFormateado);
  return {
    factura,
    cliente: {
      nombre: cliente.nombre,
      correo: cliente.correo
    }
  };
};
export const obtenerFacturas = (filtros = {}) => repository.obtenerFacturas(filtros);
export const obtenerFacturaPorId = async (id, usuario) => {
  const rows = await repository.buscarPorIdVisible(id, usuario);
  if (!rows.length) {
    throw new AppError(404, "Factura no encontrada.");
  }
  return rows[0];
};
export const actualizarEstadoFactura = async (id, nuevoEstado) => {
  if (!ESTADOS_VALIDOS.includes(nuevoEstado)) {
    throw new AppError(400, "El estado de la factura no es válido.");
  }
  const actualizadas = await repository.actualizarEstado(nuevoEstado, id);
  if (!actualizadas.length) {
    throw new AppError(404, "Factura no encontrada.");
  }
  return actualizadas[0];
};
export const obtenerMisFacturas = (usuario, filtros = {}) => repository.obtenerMisFacturas(usuario, filtros);
