import {
  crearFactura, obtenerFacturas, obtenerFactura, actualizarEstadoFactura, obtenerMisFacturas,
  prepararEnvio, enviarPorCorreo, obtenerFacturaPublica, obtenerPdf,
  avisarPago, avisarPagoDelEnlace, responderPago
} from "./facturas.service.js";
import { responderError } from '../../errors/responderError.js';
export const createFactura = async (req, res) => {
  try {
    const resultado = await crearFactura(req.user.id, req.body);
    res.status(201).json({
      ok: true,
      message: "Factura publicada correctamente",
      ...resultado
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const getFacturas = async (req, res) => {
  try {
    const facturas = await obtenerFacturas(req.query);
    res.json({
      ok: true,
      facturas
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const getFactura = async (req, res) => {
  try {
    const factura = await obtenerFactura(req.params.numero, req.user);
    res.json({
      ok: true,
      factura
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const updateEstadoFactura = async (req, res) => {
  try {
    const factura = await actualizarEstadoFactura(req.params.numero, req.body.estado);
    res.json({
      ok: true,
      message: "Estado actualizado correctamente",
      factura
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const getMisFacturas = async (req, res) => {
  try {
    const facturas = await obtenerMisFacturas(req.user, req.query);
    res.json({
      ok: true,
      facturas
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const compartirFactura = async (req, res) => {
  try {
    res.json({ ok: true, ...(await prepararEnvio(req.params.numero, req.user)) });
  } catch (error) {
    return responderError(res, error);
  }
};
export const enviarFacturaPorCorreo = async (req, res) => {
  try {
    const correo = await enviarPorCorreo(req.params.numero, req.user);
    res.json({
      ok: true,
      message: `Factura enviada a ${correo}`
    });
  } catch (error) {
    return responderError(res, error);
  }
};
export const getFacturaPublica = async (req, res) => {
  try {
    res.json({ ok: true, ...(await obtenerFacturaPublica(req.params.codigo)) });
  } catch (error) {
    return responderError(res, error);
  }
};
export const getPdfPublico = async (req, res) => {
  try {
    const { nombre, contenido } = await obtenerPdf(req.params.codigo);
    res.attachment(nombre).send(contenido);
  } catch (error) {
    return responderError(res, error);
  }
};
const PAGO_AVISADO = "Aviso enviado. Te decimos cuando confirmemos el pago.";
export const avisarPagoFactura = async (req, res) => {
  try {
    await avisarPago(req.params.numero, req.user, req.body.nota);
    res.json({ ok: true, message: PAGO_AVISADO });
  } catch (error) {
    return responderError(res, error);
  }
};
export const avisarPagoPublico = async (req, res) => {
  try {
    await avisarPagoDelEnlace(req.params.codigo, req.body.nota);
    res.json({ ok: true, message: PAGO_AVISADO });
  } catch (error) {
    return responderError(res, error);
  }
};
export const responderPagoFactura = async (req, res) => {
  try {
    await responderPago(req.params.numero, req.body);
    res.json({ ok: true, message: req.body.recibido ? "Pago confirmado" : "La factura quedó por pagar" });
  } catch (error) {
    return responderError(res, error);
  }
};
