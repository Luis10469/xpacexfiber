import { Router } from 'express';
import { getConfiguracion, updateConfiguracion } from './configuracion.controller.js';
import { verifyToken } from '../../middleware/auth.js';
import { checkRole } from '../../middleware/roles.js';

const router = Router();

router.get('/', verifyToken, getConfiguracion);
router.put('/', verifyToken, checkRole('admin'), updateConfiguracion);

export default router;
