import { fecha, pesos } from '../../../shared/utils/formato.js';
import { estadoVisible, seDebe } from './facturas.js';

const situacion = (factura) => {
  const valor = pesos(factura.monto);
  const vence = factura.fecha_vencimiento && fecha(factura.fecha_vencimiento);
  const estado = estadoVisible(factura);
  if (estado === 'pagada') return `por ${valor} ya está pagada.`;
  if (estado === 'por_confirmar') return `por ${valor} tiene el pago por confirmar.`;
  if (estado === 'vencida') return `por ${valor} ${vence ? `venció el ${vence}` : 'está vencida'}.`;
  return `es de ${valor}${vence ? ` y vence el ${vence}` : ''}.`;
};

const conEnlace = (inicio, factura, enlace) => {
  const periodo = factura.periodo ? ` (${factura.periodo})` : '';
  return `${inicio} factura ${factura.numero} de SPEFIBER${periodo} ${situacion(factura)}\n\nMírala o descárgala aquí:\n${enlace}`;
};

/** Con lo que la empresa le manda la factura al cliente. */
export const mensajeAlCliente = (factura, enlace) => conEnlace(`Hola, ${factura.cliente_nombre}. Tu`, factura, enlace);

/** Con lo que el cliente se la pasa a otra persona, por ejemplo a quien la paga. */
export const mensajeParaCompartir = (factura, enlace) => conEnlace('Mi', factura, enlace);

/**
 * Lo que el cliente le escribe a la empresa sobre el pago: el comprobante, o cómo
 * se paga si no está a la vista. En su cuenta (`conSesion`) primero avisa que pagó;
 * desde el enlace no puede, y manda el comprobante de una vez. `ticket` es lo mismo
 * para quien no usa WhatsApp; el comprobante no lo tiene porque ahí no van fotos.
 */
export const contactoDePago = (factura, { whatsapp, formas_pago: formas }, conSesion) => {
  const cual = `la factura ${factura.numero}`;
  const valor = pesos(factura.monto);
  const debe = seDebe(factura);
  if (debe && !formas) {
    return {
      boton: 'Preguntar cómo pagar',
      mensaje: `Hola, quiero pagar ${cual} por ${valor}. ¿Cómo la pago?`,
      ticket: { asunto: `Quiero pagar ${cual}`, categoria: 'Facturación', descripcion: '¿Cómo la pago?' },
    };
  }
  if (whatsapp && (estadoVisible(factura) === 'por_confirmar' || (debe && !conSesion))) {
    return { boton: 'Enviar el comprobante', mensaje: `Hola, ya pagué ${cual} por ${valor}. Aquí va el comprobante.` };
  }
  return null;
};
