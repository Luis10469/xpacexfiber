import rateLimit from 'express-rate-limit';

const minutos = (valor, porDefecto) => (Number(valor) || porDefecto) * 60 * 1000;

const respuesta = (mensaje) => (req, res) => {
  res.status(429).json({ message: mensaje });
};

// Tickets y mensajes: por cuenta y no por IP, porque varios vecinos pueden
// salir a internet con la misma dirección. Va después de verifyToken.
export const limiteEscritura = rateLimit({
  windowMs: minutos(process.env.RATE_LIMIT_WINDOW, 15),
  max: Number(process.env.RATE_LIMIT_MAX) || 100,
  keyGenerator: (req) => String(req.user.id),
  handler: respuesta('Enviaste muchos mensajes seguidos. Espera unos minutos.'),
  standardHeaders: true,
  legacyHeaders: false,
});

// Límite estricto para login, registro y recuperación: pocos intentos por IP.
// Cada ruta tiene su propio contador para que una no agote la cuota de otra.
// Con `soloFallos` lo que sale bien no cuenta: los vecinos que comparten IP
// pueden ingresar, y quien prueba contraseñas se frena igual.
export const crearLimiteAuth = ({ soloFallos = false } = {}) =>
  rateLimit({
    windowMs: minutos(process.env.AUTH_RATE_LIMIT_WINDOW, 15),
    max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 10,
    skipSuccessfulRequests: soloFallos,
    handler: respuesta('Demasiados intentos. Espera unos minutos e inténtalo de nuevo.'),
    standardHeaders: true,
    legacyHeaders: false,
  });

// Formularios públicos (pedir instalación, contacto): pocos envíos por IP
// para frenar el spam sin estorbar a una persona real.
export const crearLimiteSolicitudes = () =>
  rateLimit({
    windowMs: minutos(process.env.SOLICITUD_RATE_LIMIT_WINDOW, 15),
    max: Number(process.env.SOLICITUD_RATE_LIMIT_MAX) || 5,
    handler: respuesta('Ya recibimos varios envíos desde tu conexión. Espera unos minutos e inténtalo de nuevo.'),
    standardHeaders: true,
    legacyHeaders: false,
  });
