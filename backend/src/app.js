import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import apiRoutes from './routes/index.js';

dotenv.config();

const app = express();

// En Render la petición llega a través de un proxy: sin esto, el límite de
// intentos vería a todos los usuarios como una sola IP (la del proxy).
// Se puede ajustar con TRUST_PROXY; en local queda apagado.
const trustProxy = process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? '1' : '0');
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
      callback(new Error('No permitido por CORS'));
    }
  },
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api', apiRoutes);

// Ruta raíz
app.get('/', (req, res) => {
  res.json({ message: 'API Spacex-fiber funcionando ✅' });
});

export default app;
