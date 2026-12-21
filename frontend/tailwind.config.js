/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2563eb',
        secondary: '#1e40af',
        // Paleta SPEFIBER: los valores cambian con el modo (ver index.css).
        fondo: 'var(--fondo)',
        superficie: 'var(--superficie)',
        texto: 'var(--texto)',
        suave: 'var(--suave)',
        tenue: 'var(--tenue)',
        linea: 'var(--linea)',
        acento: 'var(--acento)',
        'acento-fuerte': 'var(--acento-fuerte)',
        'sobre-acento': 'var(--sobre-acento)',
        exito: 'var(--exito)',
        'exito-suave': 'var(--exito-suave)',
        aviso: 'var(--aviso)',
        'aviso-suave': 'var(--aviso-suave)',
        peligro: 'var(--peligro)',
        'peligro-suave': 'var(--peligro-suave)',
        info: 'var(--info)',
        'info-suave': 'var(--info-suave)',
      },
      fontFamily: {
        titulo: ['Georgia', 'Cambria', '"Times New Roman"', 'serif'],
      },
    },
  },
  plugins: [],
}
