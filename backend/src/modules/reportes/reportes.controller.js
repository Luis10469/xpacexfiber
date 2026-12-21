import { obtenerReportes } from "./reportes.service.js";
import { responderError } from '../../errors/responderError.js';
export const getReportes = async (req, res) => {
  try {
    const data = await obtenerReportes(req.query);
    res.json({
      ok: true,
      ...data
    });
  } catch (error) {
    return responderError(res, error);
  }
};
