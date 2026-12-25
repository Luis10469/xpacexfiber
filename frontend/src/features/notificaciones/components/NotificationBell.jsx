import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { fechaConHora } from '../../../shared/utils/formato.js';

const NotificationBell = ({ notificaciones, noLeidas, marcarLeida, marcarTodas }) => {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;
    const alTocarFuera = (e) => {
      if (contenedor.current && !contenedor.current.contains(e.target)) setAbierto(false);
    };
    const alTeclear = (e) => {
      if (e.key === 'Escape') setAbierto(false);
    };
    document.addEventListener('mousedown', alTocarFuera);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('mousedown', alTocarFuera);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [abierto]);

  return (
    <div ref={contenedor} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-label={noLeidas > 0 ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones'}
        aria-expanded={abierto}
        className="relative w-10 h-10 rounded-full border border-linea flex items-center justify-center text-suave hover:text-texto transition-colors"
      >
        <Bell size={18} />
        {noLeidas > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-acento text-sobre-acento text-[11px] font-bold flex items-center justify-center">
            {noLeidas > 9 ? '9+' : noLeidas}
          </span>
        )}
      </button>

      {abierto && (
        <div className="absolute right-0 mt-2 w-[min(22rem,calc(100vw-2rem))] max-h-[70vh] overflow-y-auto bg-superficie border border-linea rounded-xl z-50">
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-linea">
            <p className="font-semibold text-sm">Notificaciones</p>
            {noLeidas > 0 && (
              <button type="button" onClick={marcarTodas} className="text-xs font-semibold text-acento hover:text-acento-fuerte">
                Marcar todas como leídas
              </button>
            )}
          </div>
          {notificaciones.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-suave">No tienes notificaciones.</p>
          ) : (
            <ul className="divide-y divide-linea">
              {notificaciones.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => !n.leido && marcarLeida(n.id)}
                    className={`w-full text-left px-4 py-3 transition-colors hover:bg-fondo ${n.leido ? '' : 'bg-fondo'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm ${n.leido ? 'text-suave' : 'font-semibold'}`}>{n.titulo}</p>
                      {!n.leido && <span className="mt-1.5 w-2 h-2 shrink-0 rounded-full bg-acento" aria-label="Sin leer" />}
                    </div>
                    <p className="mt-1 text-sm text-suave line-clamp-2 break-words">{n.mensaje}</p>
                    <p className="mt-1.5 text-xs text-tenue">{fechaConHora(n.created_at)}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
