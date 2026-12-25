import { AppError } from '../../errors/AppError.js';
import * as repository from './facturas.repository.js';
import { crearPdfFactura, nombrePdf } from './facturas.pdf.js';
import { obtener as obtenerEmpresa } from '../configuracion/configuracion.service.js';
import { obtenerUrlFrontend } from '../../config/frontend.js';
import { correoDisponible, sendMail } from '../../config/mail.js';
import facturaTemplate from '../../templates/facturas/facturaTemplate.js';
import { codigoDeFactura, leerCodigoDeFactura } from '../../utils/enlaceFactura.js';
import { estadoVisible } from '../../utils/estadoFactura.js';
import { esFechaISO } from '../../utils/fechas.js';
import { pesos } from '../../utils/formato.js';
import { crearNumeroFactura } from '../../utils/numeroFactura.js';
const ESTADOS_VALIDOS = ["pendiente", "pagada", "vencida", "anulada"];

// Cifras del número en cada intento: solo crece cuando los cortos ya están muy ocupados.
const CIFRAS_POR_INTENTO = [5, 5, 5, 6, 6, 7, 8];

/** La base no acepta números repetidos: si el que salió al azar ya existe, se prueba con otro. */
const insertarConNumero = async (datos, q) => {
  for (const cifras of CIFRAS_POR_INTENTO) {
    const [factura] = await repository.insertar({ ...datos, numero: crearNumeroFactura(cifras) }, q);
    if (factura) return factura;
  }
  throw new AppError(500, "No se pudo crear la factura.");
};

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
  // Crearla y avisar al cliente van juntos: si algo falla, no queda una
  // factura sin aviso ni un aviso de una factura que no existe.
  const factura = await repository.enTransaccion(async (q) => {
    const nueva = await insertarConNumero({
      clienteId,
      planId: plan_id || null,
      monto: montoNumerico,
      emision: fecha_emision,
      vencimiento: fecha_vencimiento || null,
      periodo: periodoLimpio || null,
      concepto: conceptoLimpio || null,
      estado
    }, q);
    const montoFormateado = montoNumerico.toLocaleString("es-CO");
    const periodoTexto = periodoLimpio ? ` correspondiente a ${periodoLimpio}` : "";
    await repository.notificarCliente(
      cliente.usuario_id,
      "Nueva factura disponible",
      `Tu factura ${nueva.numero}${periodoTexto} ya está disponible por $${montoFormateado}.`,
      q
    );
    return nueva;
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
export const obtenerFactura = async (numero, usuario) => {
  const rows = await repository.buscarVisible(numero, usuario);
  if (!rows.length) {
    throw new AppError(404, "Factura no encontrada.");
  }
  return rows[0];
};
export const actualizarEstadoFactura = async (numero, nuevoEstado) => {
  if (!ESTADOS_VALIDOS.includes(nuevoEstado)) {
    throw new AppError(400, "El estado de la factura no es válido.");
  }
  const actualizadas = await repository.actualizarEstado(nuevoEstado, numero);
  if (!actualizadas.length) {
    throw new AppError(404, "Factura no encontrada.");
  }
  return actualizadas[0];
};
export const obtenerMisFacturas = (usuario, filtros = {}) => repository.obtenerMisFacturas(usuario, filtros);

const enlaceDe = (codigo) => `${obtenerUrlFrontend()}/factura/${codigo}`;

/** Lo que hace falta para descargar o enviar una factura: su enlace, a qué celular y si el correo funciona. */
export const prepararEnvio = async (numero, usuario) => {
  const factura = await obtenerFactura(numero, usuario);
  const codigo = codigoDeFactura(factura.numero);
  return {
    codigo,
    enlace: enlaceDe(codigo),
    telefono: repository.puedeGestionarFacturas(usuario) ? factura.cliente_telefono : null,
    correo_disponible: correoDisponible()
  };
};

/** Va siempre al correo de la cuenta: nadie elige a quién le llega. */
export const enviarPorCorreo = async (numero, usuario) => {
  const factura = await obtenerFactura(numero, usuario);
  if (factura.estado === "anulada") {
    throw new AppError(409, "Esta factura está anulada. No hay nada que enviar.");
  }
  const empresa = await obtenerEmpresa();
  const enviado = await sendMail({
    to: factura.cliente_correo,
    subject: `Tu factura ${factura.numero} de SPEFIBER`,
    html: facturaTemplate({ factura, empresa, link: enlaceDe(codigoDeFactura(factura.numero)) }),
    attachments: [{
      filename: nombrePdf(factura),
      content: await crearPdfFactura(factura, empresa),
      contentType: "application/pdf"
    }]
  });
  if (!enviado) {
    throw new AppError(502, "El correo no salió. Inténtalo de nuevo o envíala por WhatsApp.");
  }
  return factura.cliente_correo;
};

const facturaDelEnlace = async (codigo) => {
  const leido = leerCodigoDeFactura(codigo);
  if (leido?.vencido) {
    throw new AppError(410, "Este enlace ya venció.");
  }
  const [factura] = leido ? await repository.buscarPorNumero(leido.numero) : [];
  if (!factura) {
    throw new AppError(404, "Este enlace no es válido.");
  }
  return factura;
};

/** Lo que ve quien abre el enlace. No lleva correo, teléfono, dirección ni la nota del pago: el enlace se puede reenviar. */
export const obtenerFacturaPublica = async (codigo) => {
  const {
    numero, cliente_nombre, codigo_contrato, concepto, periodo, monto, fecha_emision, fecha_vencimiento, estado,
    pago_avisado_en, pago_rechazo
  } = await facturaDelEnlace(codigo);
  return {
    factura: {
      numero, cliente_nombre, codigo_contrato, concepto, periodo, monto, fecha_emision, fecha_vencimiento, estado,
      pago_avisado_en, pago_rechazo
    },
    empresa: await obtenerEmpresa()
  };
};

export const obtenerPdf = async (codigo) => {
  const factura = await facturaDelEnlace(codigo);
  return { nombre: nombrePdf(factura), contenido: await crearPdfFactura(factura, await obtenerEmpresa()) };
};

const MAXIMO_NOTA = 200;

/** Un texto opcional en un solo renglón; null si lo dejaron vacío. */
const textoCorto = (valor, cual) => {
  if (valor === undefined || valor === null) return null;
  const limpio = typeof valor === "string" && valor.replace(/[\s\p{Cc}]+/gu, " ").trim();
  if (limpio === false || limpio.length > MAXIMO_NOTA) {
    throw new AppError(400, `${cual} puede tener hasta ${MAXIMO_NOTA} letras.`);
  }
  return limpio || null;
};

const NADA_QUE_AVISAR = {
  por_confirmar: "Ya avisaste este pago. Falta que lo confirmemos.",
  pagada: "Esta factura ya está pagada.",
  anulada: "Esta factura está anulada. No hay nada que pagar."
};

/** El aviso no la da por pagada: queda por confirmar hasta que un administrador responda. */
const registrarAviso = async (nota, factura) => {
  const motivo = NADA_QUE_AVISAR[estadoVisible(factura)];
  if (motivo) {
    throw new AppError(409, motivo);
  }
  const { numero, cliente_nombre, monto } = factura;
  await repository.enTransaccion(async (q) => {
    const [avisada] = await repository.avisarPago(numero, nota, q);
    if (!avisada) {
      throw new AppError(409, "Esta factura acaba de cambiar. Actualiza la página.");
    }
    await repository.notificarAdministradores(
      "Pago por confirmar",
      `${cliente_nombre} avisó que pagó la factura ${numero} por ${pesos(monto)}.${nota ? ` Dice: ${nota}` : ""}`,
      q
    );
  });
};

export const avisarPago = async (numero, usuario, nota) =>
  registrarAviso(textoCorto(nota, "La nota"), await obtenerFactura(numero, usuario));

export const avisarPagoDelEnlace = async (codigo, nota) =>
  registrarAviso(textoCorto(nota, "La nota"), await facturaDelEnlace(codigo));

/** La respuesta del administrador a un pago avisado: llegó o no llegó. */
export const responderPago = async (numero, { recibido, motivo }) => {
  if (typeof recibido !== "boolean") {
    throw new AppError(400, "Falta decir si el pago llegó.");
  }
  const porque = textoCorto(motivo, "El motivo") || "No nos aparece el pago.";
  const [factura] = await repository.buscarPorNumero(numero);
  if (!factura) {
    throw new AppError(404, "Factura no encontrada.");
  }
  const yaNoEspera = new AppError(409, "Este pago ya no está por confirmar. Actualiza la página.");
  if (estadoVisible(factura) !== "por_confirmar") {
    throw yaNoEspera;
  }
  const cual = `tu factura ${numero} por ${pesos(factura.monto)}`;
  const [titulo, mensaje] = recibido
    ? ["Pago confirmado", `Recibimos el pago de ${cual}. Ya está pagada.`]
    : ["No pudimos confirmar tu pago", `No pudimos confirmar el pago de ${cual}. Revísalo y avísanos de nuevo. Motivo: ${porque}`];
  await repository.enTransaccion(async (q) => {
    const [cambiada] = recibido ? await repository.confirmarPago(numero, q) : await repository.rechazarPago(numero, porque, q);
    if (!cambiada) {
      throw yaNoEspera;
    }
    await repository.notificarCliente(factura.usuario_id, titulo, mensaje, q);
  });
};
