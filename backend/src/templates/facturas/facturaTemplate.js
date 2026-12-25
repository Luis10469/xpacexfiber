import baseEmail, { boton, parrafo } from "../layouts/baseEmail.js";
import { escapeHtml } from "../../utils/escapeHtml.js";
import { estadoVisible, seDebe } from "../../utils/estadoFactura.js";
import { fechaCorta, pesos } from "../../utils/formato.js";

const resumen = (factura) => {
  const cual = factura.periodo ? `Tu factura de ${escapeHtml(factura.periodo)}` : "Tu factura";
  const valor = pesos(factura.monto);
  const estado = estadoVisible(factura);
  if (estado === "por_confirmar") return `${cual} es de ${valor} y falta confirmar el pago que avisaste.`;
  if (!seDebe(factura)) return `${cual} por ${valor} ya está pagada.`;
  if (!factura.fecha_vencimiento) return `${cual} es de ${valor}.`;
  const vence = fechaCorta(factura.fecha_vencimiento);
  return estado === "vencida" ? `${cual} por ${valor} venció el ${vence}.` : `${cual} es de ${valor} y vence el ${vence}.`;
};

/** Correo con el que llega una factura; el PDF va adjunto. */
const facturaTemplate = ({ factura, empresa, link }) =>
  baseEmail({
    titulo: `Factura ${escapeHtml(factura.numero)}`,
    contenido: [
      parrafo(`Hola, ${escapeHtml(factura.cliente_nombre)}. ${resumen(factura)} Va adjunta en PDF.`),
      seDebe(factura) && empresa.formas_pago
        ? parrafo(`<strong>Cómo pagar</strong><br>${escapeHtml(empresa.formas_pago).replace(/\n/g, "<br>")}`)
        : "",
      boton(link, "Ver la factura"),
    ].join("\n"),
  });

export default facturaTemplate;
