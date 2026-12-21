import { AppError } from '../../errors/AppError.js';
import * as repository from './facturas.repository.js';
import { esFechaISO } from '../../utils/fechas.js';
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
  if (!esFechaISO(fecha_emision)) {
    throw new AppError(400, "Elige una fecha de emisión válida.");
  }
  if (fecha_vencimiento && !esFechaISO(fecha_vencimiento)) {
    throw new AppError(400, "Elige una fecha de vencimiento válida.");
  }
  if (fecha_vencimiento && fecha_vencimiento < fecha_emision) {
    throw new AppError(400, "La factura no puede vencer antes de emitirse.");
  }
  const periodoLimpio = typeof periodo === 'string' ? periodo.trim() : '';
  const conceptoLimpio = typeof concepto === 'string' ? concepto.trim() : '';
  if (periodoLimpio.length > 50 || conceptoLimpio.length > 255) {
    throw new AppError(400, "El periodo o el concepto son muy largos.");
  }
  const clientes = await repository.buscarCliente(clienteId);
  if (!clientes.length) {
    throw new AppError(404, "Cliente no encontrado.");
  }
  const cliente = clientes[0];
  if (periodoLimpio) {
    const duplicadas = await repository.buscarDuplicadas(clienteId, periodoLimpio);
    if (duplicadas.length && !forzar) {
      throw new AppError(409, `Ya existe la factura ${duplicadas[0].numero} para este cliente durante ${periodoLimpio}.`);
    }
  }
  // Insertar, numerar y avisar al cliente van juntos: si algo falla, no
  // queda una factura sin número ni un aviso de una factura que no existe.
  const factura = await repository.enTransaccion(async (q) => {
    const insertados = await repository.insertar(
      clienteId, plan_id || null, montoNumerico, fecha_emision, fecha_vencimiento || null,
      periodoLimpio || null, conceptoLimpio || null, estado, q
    );
    const facturaId = insertados[0]?.id;
    if (!facturaId) {
      throw new AppError(500, "No se pudo crear la factura.");
    }
    const [numerada] = await repository.asignarNumero(facturaId, q);
    const montoFormateado = montoNumerico.toLocaleString("es-CO");
    const periodoTexto = periodoLimpio ? ` correspondiente a ${periodoLimpio}` : "";
    await repository.notificarPublicacion(cliente, numerada, periodoTexto, montoFormateado, q);
    return numerada;
  });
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
