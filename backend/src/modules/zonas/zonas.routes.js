import { Router } from "express";

import {
  getZonas,
  getZonaById,
  getZonasPublicas,
  createZona,
  updateZona,
  deleteZona,
} from "./zonas.controller.js";

import { verifyToken } from "../../middleware/auth.js";
import { checkRole } from "../../middleware/roles.js";

const router = Router();

// ==========================
// RUTA PÚBLICA
// ==========================

router.get("/public", getZonasPublicas);

// ==========================
// RUTAS PROTEGIDAS
// ==========================

// Trae cuántos clientes hay por zona: solo para el panel de administración.
router.get(
  "/",
  verifyToken,
  checkRole("admin"),
  getZonas
);

router.get(
  "/:id",
  verifyToken,
  checkRole("admin"),
  getZonaById
);

router.post(
  "/",
  verifyToken,
  checkRole("admin"),
  createZona
);

router.put(
  "/:id",
  verifyToken,
  checkRole("admin"),
  updateZona
);

router.delete(
  "/:id",
  verifyToken,
  checkRole("admin"),
  deleteZona
);

export default router;
