import Modal from '../../../shared/components/UI/Modal.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { fechaConHora } from '../../../shared/utils/formato.js';

/** Al entrar al panel, muestra los avisos que la persona todavía no ha leído. */
const NuevasNoticiasModal = ({ open, notificaciones, marcarLeida, marcarTodas, onClose }) => {
  const noLeidas = notificaciones.filter((n) => !n.leido);
  if (!open || noLeidas.length === 0) return null;

  return (
    <Modal
      abierto
      onCerrar={onClose}
      titulo={noLeidas.length === 1 ? 'Tienes un aviso nuevo' : `Tienes ${noLeidas.length} avisos nuevos`}
      pie={
        <Boton onClick={marcarTodas} className="w-full sm:w-auto">
          {noLeidas.length === 1 ? 'Entendido' : 'Marcar todos como leídos'}
        </Boton>
      }
    >
      <ul className="divide-y divide-linea border-y border-linea">
        {noLeidas.map((n) => (
          <li key={n.id} className="py-4">
            <p className="font-semibold">{n.titulo}</p>
            <p className="text-suave mt-1.5 whitespace-pre-line break-words leading-relaxed">{n.mensaje}</p>
            <div className="flex items-center justify-between gap-3 mt-3">
              <span className="text-xs text-tenue">{fechaConHora(n.created_at)}</span>
              {noLeidas.length > 1 && (
                <Boton variante="fantasma" onClick={() => marcarLeida(n.id)} className="text-sm">
                  Marcar como leído
                </Boton>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Modal>
  );
};

export default NuevasNoticiasModal;
