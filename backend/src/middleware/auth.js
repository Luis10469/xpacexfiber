import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { query } from '../config/db.js';
import { huellaClave } from '../utils/sesion.js';

dotenv.config();

// Valida el JWT y además confirma en la base que el usuario sigue activo.
// El rol se toma de la base, no del token: si un admin desactiva a alguien
// o le cambia el rol, el cambio aplica en la siguiente petición. Lo mismo al
// cambiar la contraseña: las sesiones abiertas con la anterior se cierran.
export const verifyToken = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Token no proporcionado' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: 'Token inválido o expirado' });
  }

  // Solo los tokens de inicio de sesión abren la API; los de
  // recuperación de contraseña (proposito) o sin rol no sirven aquí.
  if (decoded.proposito || !decoded.rol || !decoded.id) {
    return res.status(401).json({ message: 'Token inválido o expirado' });
  }

  try {
    const filas = await query(
      'SELECT id, rol, correo, contraseña FROM usuarios WHERE id = @param0 AND estado = TRUE',
      [decoded.id]
    );
    if (filas.length === 0 || decoded.huella !== huellaClave(filas[0].contraseña)) {
      return res.status(401).json({ message: 'Tu sesión ya no es válida. Inicia sesión de nuevo.' });
    }
    req.user = { ...decoded, id: filas[0].id, rol: filas[0].rol, correo: filas[0].correo };
    next();
  } catch (error) {
    console.error('No se pudo verificar la sesión:', error.message);
    return res.status(503).json({ message: 'No se pudo verificar la sesión. Intenta más tarde.' });
  }
};
