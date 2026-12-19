// URL pública del frontend: se usa en los enlaces de los correos y en CORS.
// En producción es obligatoria (FRONTEND_URL); en desarrollo cae en Vite local.
const URL_DESARROLLO = 'http://localhost:5173';

export const obtenerUrlFrontend = () => {
  const url = process.env.FRONTEND_URL?.trim();
  if (url) return url.replace(/\/+$/, '');
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FRONTEND_URL no está configurada en producción');
  }
  return URL_DESARROLLO;
};
