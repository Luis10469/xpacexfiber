import { Router } from 'express';
import { crearSolicitud, listarSolicitudes, actualizarSolicitud } from './solicitudes.controller.js';
import { verifyToken } from '../../middleware/auth.js';
import { checkRole } from '../../middleware/roles.js';
import { crearLimiteSolicitudes } from '../../middleware/rateLimit.js';

const router = Router();

// Público: formulario de Cobertura ("Pedir instalación") y de Contacto.
router.post('/', crearLimiteSolicitudes(), crearSolicitud);

// Solo administración.
router.get('/', verifyToken, checkRole('admin'), listarSolicitudes);
router.patch('/:id', verifyToken, checkRole('admin'), actualizarSolicitud);

export default router;
