import rateLimit from 'express-rate-limit';

const minutos = (valor, porDefecto) => (Number(valor) || porDefecto) * 60 * 1000;

const respuesta = (mensaje) => (req, res) => {
  res.status(429).json({ message: mensaje });
};

// Límite general (se conserva para usos fuera de autenticación).
export const limiter = rateLimit({
  windowMs: minutos(process.env.RATE_LIMIT_WINDOW, 15),
  max: Number(process.env.RATE_LIMIT_MAX) || 100,
  handler: respuesta('Demasiadas solicitudes, intente más tarde'),
  standardHeaders: true,
  legacyHeaders: false,
});

// Límite estricto para login, registro y recuperación: pocos intentos por IP.
// Cada ruta tiene su propio contador para que una no agote la cuota de otra.
export const crearLimiteAuth = () =>
  rateLimit({
    windowMs: minutos(process.env.AUTH_RATE_LIMIT_WINDOW, 15),
    max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 10,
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
