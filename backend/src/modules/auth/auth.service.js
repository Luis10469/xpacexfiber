import * as repository from './auth.repository.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { sendMail } from '../../config/mail.js';
import dotenv from 'dotenv';
import resetPasswordTemplate from "../../templates/auth/resetPasswordTemplate.js";
import bienvenidaTemplate from "../../templates/auth/bienvenidaTemplate.js";
import { registrarLogin } from "../loginLogs/loginLogs.service.js";
import { AppError } from '../../errors/AppError.js';
import { obtenerUrlFrontend } from '../../config/frontend.js';

import { datosCuenta, esCorreoRepetido, validarContrasena } from '../../utils/cuentas.js';
import { firmarSesion, huellaEnlace } from '../../utils/sesion.js';
dotenv.config();

// Mismo mensaje si el correo no existe o la contraseña está mal: así nadie
// puede averiguar qué correos están registrados.
const CREDENCIALES_INVALIDAS = "Correo o contraseña incorrectos.";
// Hash de relleno para que un correo inexistente tarde lo mismo que uno real.
const HASH_RELLENO = bcrypt.hashSync("relleno-para-igualar-tiempos", 10);
const MAX_INTENTOS = 5;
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
  const anotar = (estado) => registrarLogin({
    usuario_id: user.id,
    correo: user.correo,
    ip: contexto.ip,
    navegador: contexto.navegador,
    estado
  });
  const [intento] = await repository.contarIntento(user);
  if (!intento || intento.intentos_fallidos > MAX_INTENTOS) {
    // Pasó del cupo sin quedar bloqueada (varias peticiones a la vez): se bloquea aquí.
    if (intento) await repository.bloquearUsuario(user);
    await anotar("Cuenta bloqueada");
    throw new AppError(403, {
      message: "Tu cuenta está bloqueada temporalmente. Intenta nuevamente más tarde."
    });
  }
  if (!(await bcrypt.compare(contraseña, user.contraseña))) {
    if (intento.intentos_fallidos === MAX_INTENTOS) {
      await repository.bloquearUsuario(user);
      await anotar("Cuenta bloqueada");
      throw new AppError(403, {
        message: "Cuenta bloqueada durante 15 minutos por demasiados intentos."
      });
    }
    await anotar("Contraseña incorrecta");
    throw new AppError(401, {
      message: CREDENCIALES_INVALIDAS
    });
  }
  await repository.reiniciarIntentos(user);
  await anotar("Exitoso");
  return {
    message: "Inicio de sesión exitoso",
    token: firmarSesion(user),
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
  let usuario;
  try {
    // La cuenta y su ficha de cliente se crean juntas o no se crea ninguna.
    usuario = await repository.enTransaccion(async (q) => {
      const [nuevo] = await repository.insertarUsuario(nombre, correo, hash, telefono, q);
      await repository.crearClienteInicial(nuevo, `WC-${Date.now()}`, q);
      return nuevo;
    });
  } catch (error) {
    if (esCorreoRepetido(error)) {
      throw new AppError(400, { message: 'El correo ya está registrado' });
    }
    throw error;
  }
  // En segundo plano: si el correo falla, la cuenta queda creada igual.
  setImmediate(async () => {
    try {
      await sendMail({
        to: correo,
        subject: "Tu cuenta de SPEFIBER está lista",
        html: bienvenidaTemplate({
          nombre,
          link: `${obtenerUrlFrontend()}/login`
        })
      });
    } catch (e) {
      console.error("No se pudo enviar el correo:", e.message);
    }
  });
  return {
    message: 'Usuario registrado exitosamente',
    user: usuario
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
  await repository.guardarToken(usuario, huellaEnlace(token), fechaExpiracion);
  const link = `${urlFrontend}/reset-password/${token}`;
  // El correo sale en segundo plano para que la respuesta tarde lo mismo
  // exista o no el correo. Un fallo de envío queda en el log del servidor.
  setImmediate(() => {
    sendMail({
      to: usuario.correo,
      subject: 'Cambia tu contraseña de SPEFIBER',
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
  const hash = await bcrypt.hash(contraseña, 10);
  // El enlace se gasta y la contraseña cambia juntos: no sirve dos veces ni a medias.
  await repository.enTransaccion(async (q) => {
    const [enlace] = await repository.usarEnlace(huellaEnlace(token), q);
    if (!enlace) {
      throw new AppError(400, {
        message: "El enlace no es válido o ya fue utilizado."
      });
    }
    await repository.actualizarPassword(hash, enlace.usuario_id, q);
  });
  return {
    message: "Contraseña actualizada correctamente."
  };
};
