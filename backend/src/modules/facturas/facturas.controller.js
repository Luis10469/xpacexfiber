import { crearFactura, obtenerFacturas, obtenerFacturaPorId, actualizarEstadoFactura, obtenerMisFacturas } from "./facturas.service.js";
export const createFactura = async (req, res) => {
  try {
    const resultado = await crearFactura(req.user.id, req.body);
    res.status(201).json({
      ok: true,
      message: "Factura publicada correctamente",
      ...resultado
    });
  } catch (error) {
    console.error(error);
    res.status(error.status || 500).json({
      ok: false,
      message: error.message
    });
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
    console.error(error);
    res.status(error.status || 500).json({
      ok: false,
      message: error.message
    });
  }
};
export const getFacturaById = async (req, res) => {
  try {
    const factura = await obtenerFacturaPorId(req.params.id, req.user);
    res.json({
      ok: true,
      factura
    });
  } catch (error) {
    console.error(error);
    res.status(error.status || 500).json({
      ok: false,
      message: error.message
    });
  }
};
export const updateEstadoFactura = async (req, res) => {
  try {
    const factura = await actualizarEstadoFactura(req.params.id, req.body.estado);
    res.json({
      ok: true,
      message: "Estado actualizado correctamente",
      factura
    });
  } catch (error) {
    console.error(error);
    res.status(error.status || 500).json({
      ok: false,
      message: error.message
    });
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
    console.error(error);
    res.status(error.status || 500).json({
      ok: false,
      message: error.message
    });
  }
};
