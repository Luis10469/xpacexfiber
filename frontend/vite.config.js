import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Qué puede cargar la página publicada y a dónde puede conectarse. Si algún día
 * se cuela un script ajeno, no corre ni puede enviar la sesión a otro lado.
 * En desarrollo no va: Vite necesita código dentro del HTML para recargar.
 */
const politicaDeContenido = (api) => {
  // '/api' (mismo dominio) ya lo cubre 'self'.
  const origen = api.startsWith('/') ? '' : ` ${new URL(api).origin}`;
  return {
    name: 'politica-de-contenido',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        injectTo: 'head-prepend',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: [
            "default-src 'self'",
            // Los avisos emergentes escriben su propio <style>.
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data:",
            // La API y la prueba de velocidad.
            `connect-src 'self'${origen} https://speed.cloudflare.com`,
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
          ].join('; '),
        },
      },
    ],
  };
};

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    politicaDeContenido(loadEnv(mode, process.cwd()).VITE_API_URL || 'http://localhost:4000/api'),
  ],

  // Solo atiende a este computador: abierto a la red, cualquiera en el mismo wifi lo alcanza.
  // Para verlo un momento desde el celular, ver "Preparación local" en el README.
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        // La API solo admite orígenes conocidos y la dirección del celular no lo es.
        configure: (proxy) => proxy.on('proxyReq', (peticion) => peticion.removeHeader('origin')),
      },
    },
  },
}));
