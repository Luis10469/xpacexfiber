import { Router } from 'express';

import {
  login,
  register,
  recoverPassword,
  resetPassword
} from './auth.controller.js';

import { crearLimiteAuth } from '../../middleware/rateLimit.js';

const router = Router();

// ==========================
// AUTENTICACIÓN
// ==========================

router.post('/login', crearLimiteAuth({ soloFallos: true }), login);

router.post('/register', crearLimiteAuth(), register);

// ==========================
// RECUPERACIÓN DE CONTRASEÑA
// ==========================

router.post('/recover-password', crearLimiteAuth(), recoverPassword);

router.post('/reset-password', crearLimiteAuth(), resetPassword);

export default router;
