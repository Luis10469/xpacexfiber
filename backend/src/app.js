import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import apiRoutes from './routes/index.js';
import { AppError } from './errors/AppError.js';
import { responderError } from './errors/responderError.js';

dotenv.config();

const app = express();

// En Render la petición pasa por tres intermediarios (Cloudflare y dos de su red).
// Con menos, el límite de intentos confunde a las personas entre sí; con más,
// cualquiera puede inventar su dirección y tener intentos nuevos.
// Se puede ajustar con TRUST_PROXY; en local queda apagado.
const trustProxy = process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? '3' : '0');
app.set('trust proxy', Number(trustProxy));

// Cabeceras de seguridad HTTP. La API responde JSON a un frontend en otro
// dominio, por eso se permite que sus respuestas se lean desde otro origen.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// Dominios permitidos para hacer peticiones al backend
const allowedOrigins = [
  'http://localhost:5173',                       // desarrollo local (Vite)
  'https://xpacexfiber-frontend.onrender.com',   // frontend en producción (Render)
  'https://xpacexfiber.vercel.app',              // frontend en Vercel, si se usa ese despliegue
];

// Dominio definitivo del sitio: basta con ponerlo en FRONTEND_URL.
if (process.env.FRONTEND_URL) {
  allowedOrigins.push(process.env.FRONTEND_URL.trim().replace(/\/+$/, ''));
}

app.use(cors({
  origin: function (origin, callback) {
    // Permite peticiones sin origin (Postman, apps móviles, curl) y las de la lista
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new AppError(403, 'Este sitio no tiene permiso para usar la API.'));
    }
  },
  credentials: true,
}));

// La API solo recibe JSON y ningún formulario pasa de unos pocos KB.
app.use(express.json({ limit: '100kb' }));

// Las respuestas traen datos personales: el navegador no debe guardarlas.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api', apiRoutes);

// Ruta raíz
app.get('/', (req, res) => {
  res.json({ message: 'API Spacex-fiber funcionando ✅' });
});

// Lo que no llegó a ninguna ruta responde en JSON, no con la página de Express.
app.use((req, res) => {
  res.status(404).json({ ok: false, message: 'Esa dirección no existe.' });
});
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.too.large') {
    return responderError(res, new AppError(413, 'Lo que enviaste es demasiado grande.'));
  }
  if (error.status >= 400 && error.status < 500 && !(error instanceof AppError)) {
    return responderError(res, new AppError(error.status, 'No se pudo leer lo que enviaste.'));
  }
  return responderError(res, error);
});

export default app;
