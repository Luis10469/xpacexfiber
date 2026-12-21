import * as repository from './auth.repository.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { sendMail } from '../../config/mail.js';
import dotenv from 'dotenv';
import resetPasswordTemplate from "../../templates/auth/resetPasswordTemplate.js";
import { registrarLogin } from "../loginLogs/loginLogs.service.js";
import { AppError } from '../../errors/AppError.js';
import { escapeHtml } from '../../utils/escapeHtml.js';
import { obtenerUrlFrontend } from '../../config/frontend.js';

import { datosCuenta, validarContrasena } from '../../utils/cuentas.js';
dotenv.config();

// Mismo mensaje si el correo no existe o la contraseña está mal: así nadie
// puede averiguar qué correos están registrados.
const CREDENCIALES_INVALIDAS = "Correo o contraseña incorrectos.";
// Hash de relleno para que un correo inexistente tarde lo mismo que uno real.
const HASH_RELLENO = bcrypt.hashSync("relleno-para-igualar-tiempos", 10);
const RESPUESTA_RECUPERACION = "Si el correo está registrado, te enviaremos un enlace para restablecer tu contraseña.";

export const login = async (datos, contexto) => {
  const {
    correo,
    contraseña
  } = datos || {};
  if (typeof correo !== "string" || !correo.trim() || typeof contraseña !== "string" || !contraseña) {
    throw new AppError(400, {
      message: "Escribe tu correo y tu contraseña."
    });
  }
  const rows = await repository.buscarUsuarioActivo(correo);
  if (rows.length === 0) {
    await registrarLogin({
      correo,
      estado: "Usuario no encontrado",
      ip: contexto.ip,
      navegador: contexto.navegador
    });
    await bcrypt.compare(contraseña || "", HASH_RELLENO);
    throw new AppError(401, {
      message: CREDENCIALES_INVALIDAS
    });
  }
  const user = rows[0];
  if (user.bloqueado_hasta && new Date(user.bloqueado_hasta) > new Date()) {
    await registrarLogin({
      usuario_id: user.id,
      correo: user.correo,
      ip: contexto.ip,
      navegador: contexto.navegador,
      estado: "Cuenta bloqueada"
    });
    throw new AppError(403, {
      message: "Tu cuenta está bloqueada temporalmente. Intenta nuevamente más tarde."
    });
  }
  const validPassword = await bcrypt.compare(contraseña, user.contraseña);
  if (!validPassword) {
    const intentos = (user.intentos_fallidos || 0) + 1;
    if (intentos >= 5) {
      const bloqueo = new Date(Date.now() + 15 * 60 * 1000);
      await repository.bloquearUsuario(bloqueo, user);
      await registrarLogin({
        usuario_id: user.id,
        correo: user.correo,
        ip: contexto.ip,
        navegador: contexto.navegador,
        estado: "Cuenta bloqueada"
      });
      throw new AppError(403, {
        message: "Cuenta bloqueada durante 15 minutos por demasiados intentos."
      });
    }
    await repository.actualizarIntentos(intentos, user);
    await registrarLogin({
      usuario_id: user.id,
      correo: user.correo,
      ip: contexto.ip,
      navegador: contexto.navegador,
      estado: "Contraseña incorrecta"
    });
    throw new AppError(401, {
      message: CREDENCIALES_INVALIDAS
    });
  }
  await repository.reiniciarIntentos(user);
  await registrarLogin({
    usuario_id: user.id,
    correo: user.correo,
    ip: contexto.ip,
    navegador: contexto.navegador,
    estado: "Exitoso"
  });
  const token = jwt.sign({
    id: user.id,
    rol: user.rol,
    correo: user.correo
  }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN
  });
  return {
    message: "Inicio de sesión exitoso",
    token,
    user: {
      id: user.id,
      nombre: user.nombre,
      rol: user.rol,
      correo: user.correo,
      telefono: user.telefono
    }
  };
};
export const register = async (datos = {}) => {
  const { nombre, correo, contraseña, telefono } = datosCuenta(datos);
  const existe = await repository.buscarCorreo(correo);
  if (existe.length > 0) {
    throw new AppError(400, {
      message: 'El correo ya está registrado'
    });
  }
  const hash = await bcrypt.hash(contraseña, 10);
  await repository.insertarUsuario(nombre, correo, hash, telefono);
  const nuevoUsuario = await repository.buscarUsuarioRegistrado(correo);
  const usuarioCreado = nuevoUsuario[0];
  if (!usuarioCreado) {
    throw new Error("No se pudo obtener el usuario creado.");
  }
  const codigoContrato = `WC-${Date.now()}`;
  await repository.crearClienteInicial(usuarioCreado, codigoContrato);
  setImmediate(() => {
    sendMail({
      to: correo,
      subject: "Bienvenido a Spacex Fiber",
      html: `<h1>Hola ${escapeHtml(nombre)}</h1><p>Tu registro fue exitoso.</p>`
    }).catch(e => {
      console.error("No se pudo enviar el correo:", e.message);
    });
  });
  return {
    message: 'Usuario registrado exitosamente',
    user: nuevoUsuario[0]
  };
};
export const recoverPassword = async datos => {
  const {
    correo
  } = datos;
  // Se calcula antes de buscar el correo: si falta la configuración, falla
  // igual para todos y no revela si el correo existe.
  const urlFrontend = obtenerUrlFrontend();
  const rows = await repository.buscarUsuarioPorCorreo(correo);
  if (rows.length === 0) {
    return {
      message: RESPUESTA_RECUPERACION
    };
  }
  const usuario = rows[0];
  const token = jwt.sign({
    id: usuario.id,
    correo: usuario.correo,
    proposito: "password_reset"
  }, process.env.JWT_SECRET, {
    expiresIn: '30m'
  });
  const fechaExpiracion = new Date(Date.now() + 30 * 60 * 1000);
  await repository.invalidarTokens(usuario);
  await repository.guardarToken(usuario, token, fechaExpiracion);
  const link = `${urlFrontend}/reset-password/${token}`;
  // El correo sale en segundo plano para que la respuesta tarde lo mismo
  // exista o no el correo. Un fallo de envío queda en el log del servidor.
  setImmediate(() => {
    sendMail({
      to: usuario.correo,
      subject: 'Recuperación de contraseña - Spacex Fiber',
      html: resetPasswordTemplate({
        nombre: usuario.nombre,
        link
      })
    }).catch(e => {
      console.error("No se pudo enviar el correo de recuperación:", e.message);
    });
  });
  return {
    message: RESPUESTA_RECUPERACION
  };
};
export const resetPassword = async (datos = {}) => {
  const {
    token,
    contraseña
  } = datos;
  validarContrasena(contraseña);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.proposito !== "password_reset") throw new Error("No es un token de recuperación");
  } catch (error) {
    throw new AppError(400, {
      message: "El enlace ha expirado o no es válido."
    });
  }
  const rows = await repository.buscarTokenDisponible(token);
  if (rows.length === 0) {
    throw new AppError(400, {
      message: "El enlace no es válido o ya fue utilizado."
    });
  }
  const reset = rows[0];
  if (new Date(reset.fecha_expiracion) < new Date()) {
    throw new AppError(400, {
      message: "El enlace ha expirado."
    });
  }
  const hash = await bcrypt.hash(contraseña, 10);
  await repository.actualizarPassword(hash, reset);
  await repository.marcarTokenUsado(reset);
  return {
    message: "Contraseña actualizada correctamente."
  };
};
