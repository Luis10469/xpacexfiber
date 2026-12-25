import { fecha, pesos } from '../../../shared/utils/formato.js';
import { estadoVisible } from './facturas.js';

const situacion = (factura) => {
  const valor = pesos(factura.monto);
  const vence = factura.fecha_vencimiento && fecha(factura.fecha_vencimiento);
  const estado = estadoVisible(factura);
  if (estado === 'pagada') return `por ${valor} ya está pagada.`;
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
 * Lo que sigue para quien debe la factura: si ya se ve cómo pagar, mandar el
 * comprobante; si no, preguntar. `ticket` es lo mismo para quien no usa WhatsApp.
 */
export const avisoDePago = (factura, { whatsapp, formas_pago: formas }) => {
  const cual = `la factura ${factura.numero}`;
  const valor = pesos(factura.monto);
  const ticket = (asunto, descripcion) => ({ asunto: `${asunto} ${cual}`, categoria: 'Facturación', descripcion });
  return formas
    ? {
        boton: whatsapp ? 'Enviar el comprobante' : 'Avisar que pagué',
        mensaje: `Hola, ya pagué ${cual} por ${valor}. Aquí va el comprobante.`,
        ticket: ticket('Ya pagué', 'Pagué por: '),
      }
    : {
        boton: 'Preguntar cómo pagar',
        mensaje: `Hola, quiero pagar ${cual} por ${valor}. ¿Cómo la pago?`,
        ticket: ticket('Quiero pagar', '¿Cómo la pago?'),
      };
};
