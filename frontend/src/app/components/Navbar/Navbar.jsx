import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../../features/auth/context/AuthContext.jsx';
import Marca from '../../../shared/components/Marca/Marca.jsx';
import useTema from '../../../shared/hooks/useTema.js';
import { panelDe } from '../../../shared/utils/rutas.js';

const enlaces = [
  { to: '/planes', texto: 'Planes' },
  { to: '/cobertura', texto: 'Cobertura' },
  { to: '/contacto', texto: 'Contacto' },
];

const claseEnlace = ({ isActive }) =>
  `text-sm transition-colors ${isActive ? 'text-texto' : 'text-suave hover:text-texto'}`;

const BotonTema = ({ tema, alternar }) => (
  <button
    type="button"
    onClick={alternar}
    aria-label={tema === 'oscuro' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
    className="w-9 h-9 rounded-full border border-linea flex items-center justify-center text-suave hover:text-texto transition-colors"
  >
    {tema === 'oscuro' ? <Sun size={16} /> : <Moon size={16} />}
  </button>
);

const Navbar = () => {
  const { user, logout } = useAuth();
  const { tema, alternar } = useTema();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const cerrar = () => setMenuAbierto(false);
  const panel = panelDe(user?.rol);

  return (
    <header className="sticky top-0 z-50 bg-fondo border-b border-linea">
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
        <Link to="/" aria-label="SPEFIBER, inicio">
          <Marca />
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          {enlaces.map((e) => (
            <NavLink key={e.to} to={e.to} className={claseEnlace}>
              {e.texto}
            </NavLink>
          ))}
          <BotonTema tema={tema} alternar={alternar} />
          {user ? (
            <>
              <Link to={panel} className="text-sm font-semibold text-texto hover:text-acento transition-colors">
                Mi panel
              </Link>
              <button type="button" onClick={logout} className="text-sm text-suave hover:text-texto transition-colors">
                Salir
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="text-sm font-semibold bg-acento text-sobre-acento hover:bg-acento-fuerte px-4 py-2 rounded-full transition-colors"
            >
              Ingresar
            </Link>
          )}
        </nav>

        <div className="flex md:hidden items-center gap-3">
          <BotonTema tema={tema} alternar={alternar} />
          <button type="button" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú" className="text-texto">
            <Menu size={26} />
          </button>
        </div>
      </div>

      {menuAbierto && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={cerrar} />
          <div className="absolute right-0 top-0 h-full w-72 max-w-[85vw] bg-superficie border-l border-linea p-6 flex flex-col gap-5 animate-slideIn">
            <button type="button" onClick={cerrar} aria-label="Cerrar menú" className="self-end text-suave">
              <X size={24} />
            </button>
            {enlaces.map((e) => (
              <NavLink key={e.to} to={e.to} onClick={cerrar} className={claseEnlace}>
                <span className="text-base">{e.texto}</span>
              </NavLink>
            ))}
            <div className="border-t border-linea pt-5 flex flex-col gap-4">
              {user ? (
                <>
                  <Link to={panel} onClick={cerrar} className="font-semibold text-texto">Mi panel</Link>
                  <button type="button" onClick={() => { logout(); cerrar(); }} className="text-left text-suave">
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={cerrar}
                  className="text-center font-semibold bg-acento text-sobre-acento py-2.5 rounded-full"
                >
                  Ingresar
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
