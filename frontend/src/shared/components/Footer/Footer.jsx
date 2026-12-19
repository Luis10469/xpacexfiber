import { Link } from 'react-router-dom';
import Marca from '../Marca/Marca.jsx';

const enlaces = [
  { to: '/planes', texto: 'Planes' },
  { to: '/cobertura', texto: 'Cobertura' },
  { to: '/faq', texto: 'Preguntas frecuentes' },
  { to: '/contacto', texto: 'Contacto' },
];

// Las redes sociales y el WhatsApp se agregan cuando existan los reales;
// no se muestran enlaces de relleno.
const Footer = () => (
  <footer className="mt-auto border-t border-linea">
    <div className="max-w-6xl mx-auto px-5 py-10 flex flex-col md:flex-row md:items-start md:justify-between gap-8">
      <div>
        <Marca />
        <p className="text-sm text-suave mt-3 max-w-xs">Internet por fibra óptica para hogares y negocios.</p>
      </div>
      <nav className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm">
        {enlaces.map((e) => (
          <Link key={e.to} to={e.to} className="text-suave hover:text-texto transition-colors">
            {e.texto}
          </Link>
        ))}
      </nav>
    </div>
    <div className="max-w-6xl mx-auto px-5 pb-8 text-xs text-tenue">
      © {new Date().getFullYear()} SPEFIBER
    </div>
  </footer>
);

export default Footer;
