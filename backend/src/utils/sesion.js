import { createHash, createHmac } from 'node:crypto';
import jwt from 'jsonwebtoken';

/**
 * Cambia cuando cambia la contraseña guardada y viaja en el token de sesión:
 * al cambiar o restablecer la contraseña, los tokens anteriores dejan de servir.
 */
export const huellaClave = (contrasenaCifrada) =>
  createHmac('sha256', process.env.JWT_SECRET).update(contrasenaCifrada).digest('base64url').slice(0, 16);

/** Token de sesión de una fila de `usuarios`, con su contraseña cifrada. */
export const firmarSesion = ({ id, rol, correo, contraseña }) =>
  jwt.sign({ id, rol, correo, huella: huellaClave(contraseña) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });

/** Lo que se guarda de un enlace de recuperación: quien lea la base no puede usarlo. */
export const huellaEnlace = (token) => createHash('sha256').update(token).digest('hex');
