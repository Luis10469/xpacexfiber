import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Megaphone,
  Moon,
  Receipt,
  Settings,
  ShieldCheck,
  Sun,
  UserCog,
  UserRound,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import Marca from '../../../shared/components/Marca/Marca.jsx';
import { panelDe } from '../../../shared/utils/rutas.js';

const menuAdmin = [
  { items: [{ to: '/admin', texto: 'Resumen', icono: LayoutDashboard, fin: true }] },
  {
    titulo: 'Ventas',
    items: [
      { to: '/admin/solicitudes', texto: 'Solicitudes', icono: Inbox },
      { to: '/admin/clientes', texto: 'Clientes', icono: Users },
      { to: '/admin/planes', texto: 'Planes', icono: Wifi },
      { to: '/admin/zonas', texto: 'Zonas', icono: MapPin },
    ],
  },
  {
    titulo: 'Operación',
    items: [
      { to: '/admin/facturacion', texto: 'Facturación', icono: Receipt },
      { to: '/admin/tickets', texto: 'Soporte', icono: LifeBuoy },
      { to: '/admin/noticias', texto: 'Avisos', icono: Megaphone },
    ],
  },
  {
    titulo: 'Control',
    items: [
      { to: '/admin/reportes', texto: 'Reportes', icono: BarChart3 },
      { to: '/admin/usuarios', texto: 'Usuarios', icono: UserCog },
      { to: '/admin/login-logs', texto: 'Ingresos al sistema', icono: ShieldCheck },
      { to: '/admin/configuracion', texto: 'Configuración', icono: Settings },
    ],
  },
];

const menuCliente = [
  {
    items: [
      { to: '/cliente', texto: 'Resumen', icono: LayoutDashboard, fin: true },
      { to: '/cliente/servicio', texto: 'Mi servicio', icono: Wifi },
      { to: '/cliente/facturas', texto: 'Facturas', icono: Receipt },
      { to: '/cliente/tickets', texto: 'Soporte', icono: LifeBuoy },
      { to: '/cliente/perfil', texto: 'Mi perfil', icono: UserRound },
    ],
  },
];

const menuTecnico = [
  {
    items: [
      { to: '/tecnico', texto: 'Mis tickets', icono: LifeBuoy, fin: true },
      { to: '/tecnico/perfil', texto: 'Mi perfil', icono: UserRound },
    ],
  },
];

const MENUS = { admin: menuAdmin, tecnico: menuTecnico, cliente: menuCliente };

const claseItem = ({ isActive }) =>
  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
    isActive ? 'bg-fondo text-texto font-semibold' : 'text-suave hover:text-texto hover:bg-fondo'
  }`;

/**
 * Navegación del panel. En computador es una columna fija; en celular se
 * muestra como cajón cuando `abierto` es true.
 */
const Sidebar = ({ rol, usuario, tema, alternarTema, onSalir, abierto, onCerrar }) => {
  const menu = MENUS[rol];
  const panel = panelDe(rol);

  const contenido = (
    <div className="h-full flex flex-col">
      <div className="h-16 px-5 flex items-center justify-between border-b border-linea shrink-0">
        <NavLink to={panel} onClick={onCerrar} aria-label="Ir al inicio del panel">
          <Marca />
        </NavLink>
        <button type="button" onClick={onCerrar} aria-label="Cerrar menú" className="lg:hidden text-suave">
          <X size={22} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Panel">
        {menu.map((grupo, i) => (
          <div key={grupo.titulo || i}>
            {grupo.titulo && (
              <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-tenue">{grupo.titulo}</p>
            )}
            <ul className="space-y-0.5">
              {grupo.items.map(({ to, texto, icono: Icono, fin }) => (
                <li key={to}>
                  <NavLink to={to} end={fin} className={claseItem} onClick={onCerrar}>
                    <Icono size={18} strokeWidth={1.8} className="shrink-0" />
                    {texto}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-linea p-4 shrink-0">
        <NavLink to={`${panel}/perfil`} onClick={onCerrar} className="block group" title="Mi perfil">
          <p className="text-sm font-semibold truncate group-hover:text-acento transition-colors">{usuario?.nombre}</p>
          <p className="text-xs text-tenue truncate">{usuario?.correo}</p>
        </NavLink>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={alternarTema}
            className="flex-1 flex items-center justify-center gap-2 text-sm text-suave hover:text-texto border border-linea rounded-lg py-2 transition-colors"
          >
            {tema === 'oscuro' ? <Sun size={16} /> : <Moon size={16} />}
            {tema === 'oscuro' ? 'Claro' : 'Oscuro'}
          </button>
          <button
            type="button"
            onClick={onSalir}
            className="flex-1 flex items-center justify-center gap-2 text-sm text-suave hover:text-peligro border border-linea rounded-lg py-2 transition-colors"
          >
            <LogOut size={16} />
            Salir
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 bg-superficie border-r border-linea z-40">{contenido}</aside>

      {abierto && (
        <div className="lg:hidden fixed inset-0 z-[65]">
          <div className="absolute inset-0 bg-black/40" onClick={onCerrar} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-superficie border-r border-linea animate-entrar-izq">
            {contenido}
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
