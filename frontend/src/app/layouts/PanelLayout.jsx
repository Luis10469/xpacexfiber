import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from '../components/Sidebar/Sidebar.jsx';
import Marca from '../../shared/components/Marca/Marca.jsx';
import useTema from '../../shared/hooks/useTema.js';
import { useAuth } from '../../features/auth/context/AuthContext.jsx';
import IdleTimer from '../../features/auth/components/IdleTimer.jsx';
import { panelDe } from '../../shared/utils/rutas.js';
import { useNotificaciones } from '../../features/notificaciones/hooks/useNotificaciones.js';
import NotificationBell from '../../features/notificaciones/components/NotificationBell.jsx';
import NuevasNoticiasModal from '../../features/notificaciones/components/NuevasNoticiasModal.jsx';

const NOMBRE_PANEL = { admin: 'Panel de administración', tecnico: 'Panel del técnico', cliente: 'Mi cuenta' };

/** Plantilla común de los paneles de administrador, técnico y cliente. */
const PanelLayout = ({ rol }) => {
  const { user, logout } = useAuth();
  const { tema, alternar } = useTema();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const notif = useNotificaciones();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [avisoAbierto, setAvisoAbierto] = useState(false);
  const yaMostrado = useRef(false);

  useEffect(() => {
    if (notif.noLeidas > 0 && !yaMostrado.current) {
      yaMostrado.current = true;
      setAvisoAbierto(true);
    }
  }, [notif.noLeidas]);

  // Al cambiar de pantalla se vuelve arriba (el contenedor es la ventana).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  if (!user) return <Navigate to="/login" replace />;
  // Con sesión pero en el panel de otro rol: se le lleva al suyo.
  if (user.rol !== rol) return <Navigate to={panelDe(user.rol)} replace />;

  const salir = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-fondo text-texto">
      <Sidebar
        rol={rol}
        usuario={user}
        tema={tema}
        alternarTema={alternar}
        onSalir={salir}
        abierto={menuAbierto}
        onCerrar={() => setMenuAbierto(false)}
      />

      <div className="lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-fondo border-b border-linea">
          <div className="h-full max-w-6xl mx-auto px-4 md:px-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 lg:hidden">
              <button type="button" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú" className="text-texto">
                <Menu size={24} />
              </button>
              <Marca />
            </div>
            <p className="hidden lg:block text-sm text-suave">{NOMBRE_PANEL[rol]}</p>
            <NotificationBell
              notificaciones={notif.notificaciones}
              noLeidas={notif.noLeidas}
              marcarLeida={notif.marcarLeida}
              marcarTodas={notif.marcarTodas}
            />
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-10 min-w-0">
          <Outlet />
        </main>
      </div>

      <IdleTimer />
      <NuevasNoticiasModal
        open={avisoAbierto}
        notificaciones={notif.notificaciones}
        marcarLeida={notif.marcarLeida}
        marcarTodas={() => {
          notif.marcarTodas();
          setAvisoAbierto(false);
        }}
        onClose={() => setAvisoAbierto(false)}
      />
    </div>
  );
};

export default PanelLayout;
