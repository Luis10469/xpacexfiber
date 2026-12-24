import { Router } from 'express';

import {
  getUsuarios,
  createUsuario,
  updateUsuario,
  convertirCliente,
  getMiCuenta,
  updateMiCuenta,
  updateMiContrasena
} from './usuarios.controller.js';

import { verifyToken } from '../../middleware/auth.js';
import { checkRole } from '../../middleware/roles.js';
import { crearLimiteAuth } from '../../middleware/rateLimit.js';

const router = Router();

// La cuenta propia, para cualquier rol. Va antes de '/:id' para que 'yo' no se lea como un id.
router.get('/yo', verifyToken, getMiCuenta);
router.put('/yo', verifyToken, updateMiCuenta);
router.put('/yo/contrasena', verifyToken, crearLimiteAuth({ soloFallos: true }), updateMiContrasena);

// Solo administración
router.get('/', verifyToken, checkRole('admin'), getUsuarios);
router.post('/', verifyToken, checkRole('admin'), createUsuario);
router.post('/:id/convertir', verifyToken, checkRole('admin'), convertirCliente);
router.put('/:id', verifyToken, checkRole('admin'), updateUsuario);

export default router;
