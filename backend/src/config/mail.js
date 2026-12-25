import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: process.env.MAIL_PORT,
  secure: false,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  },
  // Con el puerto bloqueado (plan gratis de Render) nadie contesta: sin esto se esperan dos minutos.
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 20_000,
});

export const sendMail = async ({ to, subject, html, attachments }) => {
  try {
    const info = await transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, html, attachments });
    console.log('Correo enviado:', info.messageId);
    return true;
  } catch (error) {
    console.error('Error al enviar correo:', error);
    return false;
  }
};

let disponible = false;
let revisadoEn = -Infinity;

/** Entra al servidor de correo, sin enviar nada, para saber si los envíos van a salir. */
export const comprobarCorreo = async () => {
  revisadoEn = Date.now();
  try {
    await transporter.verify();
    disponible = true;
  } catch (error) {
    disponible = false;
    console.warn('El correo no está disponible:', error.code || error.message);
  }
};

/**
 * Lo último que se supo del correo, sin hacer esperar a nadie. Cada cierto rato
 * lo vuelve a comprobar por detrás: al configurarlo, se activa solo.
 */
export const correoDisponible = () => {
  const vigencia = (disponible ? 30 : 5) * 60_000;
  if (Date.now() - revisadoEn > vigencia) comprobarCorreo();
  return disponible;
};

export default transporter;
