import { Router } from "express";

import {
  getDashboard,
  getTickets,
  getTicketById,
  createTicket,
  updateTicket,
  deleteTicket,
  getMensajes,
  enviarMensaje,
  cambiarCanal,
  getHistorial,
  getTecnicos,
} from "./tickets.controller.js";

import { verifyToken } from "../../middleware/auth.js";
import { checkRole } from "../../middleware/roles.js";
import { limiteEscritura } from '../../middleware/rateLimit.js';

const router = Router();

// Solo administración
router.get("/dashboard", verifyToken, checkRole("admin"), getDashboard);
router.get("/tecnicos", verifyToken, checkRole("admin"), getTecnicos);
router.delete("/:id", verifyToken, checkRole("admin"), deleteTicket);

// El técnico solo alcanza los que tiene asignados (lo filtra el repositorio)
router.put("/:id", verifyToken, checkRole("admin", "tecnico"), updateTicket);

// El cliente elige si lo atienden en el sitio o por WhatsApp
router.put("/:id/canal", verifyToken, checkRole("cliente"), limiteEscritura, cambiarCanal);

// Cualquier sesión: cada quien ve lo suyo
router.get("/", verifyToken, getTickets);
router.post("/", verifyToken, limiteEscritura, createTicket);
router.get("/:id", verifyToken, getTicketById);
router.get("/:id/mensajes", verifyToken, getMensajes);
router.post("/:id/mensajes", verifyToken, limiteEscritura, enviarMensaje);
router.get("/:id/historial", verifyToken, getHistorial);

export default router;
