import { Router } from "express";

import {
  createFactura,
  getFacturas,
  getFactura,
  updateEstadoFactura,
  getMisFacturas,
  compartirFactura,
  enviarFacturaPorCorreo,
  getFacturaPublica,
  getPdfPublico,
  avisarPagoFactura,
  avisarPagoPublico,
  responderPagoFactura,
} from "./facturas.controller.js";

import { verifyToken } from "../../middleware/auth.js";
import { checkRole } from "../../middleware/roles.js";
import { limiteCorreoFactura, limiteEscritura, limiteFacturaPublica } from "../../middleware/rateLimit.js";

const router = Router();

// ======================================
// ADMIN
// ======================================

router.post(
  "/",
  verifyToken,
  checkRole("admin"),
  createFactura
);

router.get(
  "/",
  verifyToken,
  checkRole("admin"),
  getFacturas
);

// ======================================
// MIS FACTURAS (CLIENTE)
// ======================================

router.get(
  "/mias",
  verifyToken,
  getMisFacturas
);

// ======================================
// ENLACE DE UNA FACTURA (SIN SESIÓN: EL CÓDIGO VA FIRMADO)
// ======================================

router.get(
  "/publica/:codigo",
  limiteFacturaPublica,
  getFacturaPublica
);

router.get(
  "/publica/:codigo/pdf",
  limiteFacturaPublica,
  getPdfPublico
);

router.post(
  "/publica/:codigo/pago",
  limiteFacturaPublica,
  avisarPagoPublico
);

// ======================================
// ENVIAR O DESCARGAR (ADMIN O DUEÑO)
// ======================================

router.get(
  "/:numero/compartir",
  verifyToken,
  compartirFactura
);

router.post(
  "/:numero/correo",
  verifyToken,
  limiteCorreoFactura,
  enviarFacturaPorCorreo
);

// ======================================
// PAGO: LO AVISA EL CLIENTE Y LO RESPONDE EL ADMIN
// ======================================

router.post(
  "/:numero/pago",
  verifyToken,
  checkRole("cliente"),
  limiteEscritura,
  avisarPagoFactura
);

router.put(
  "/:numero/pago",
  verifyToken,
  checkRole("admin"),
  responderPagoFactura
);

// ======================================
// ACTUALIZAR ESTADO (ADMIN)
// ======================================

router.put(
  "/:numero/estado",
  verifyToken,
  checkRole("admin"),
  updateEstadoFactura
);

// ======================================
// UNA FACTURA (ADMIN O DUEÑO)
// ======================================

router.get(
  "/:numero",
  verifyToken,
  getFactura
);

export default router;
