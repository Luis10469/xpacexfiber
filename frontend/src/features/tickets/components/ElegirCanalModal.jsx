import { MessageCircle, MessagesSquare } from 'lucide-react';
import Modal from '../../../shared/components/UI/Modal.jsx';
import { enlaceWhatsapp, mostrarWhatsapp } from '../../../shared/utils/whatsapp.js';
import { mensajeCliente } from '../utils/mensajesWhatsapp.js';

const clases =
  'w-full flex items-start gap-3 text-left border border-linea rounded-xl px-4 py-3.5 transition-colors hover:border-acento';

const Opcion = ({ Icono, titulo, texto }) => (
  <>
    <Icono size={20} className="shrink-0 mt-0.5 text-acento" />
    <span>
      <span className="block font-semibold">{titulo}</span>
      <span className="block text-sm text-suave leading-relaxed mt-0.5">{texto}</span>
    </span>
  </>
);

/**
 * Con el ticket ya guardado, el cliente elige por dónde lo atienden.
 * Cerrar la ventana es lo mismo que seguir por aquí.
 */
const ElegirCanalModal = ({ ticket, numero, nombre, onAqui, onWhatsapp }) => (
  <Modal
    abierto={Boolean(ticket)}
    onCerrar={onAqui}
    titulo="¿Por dónde te atendemos?"
    descripcion={ticket ? `Tu mensaje ya quedó guardado: es el ticket #${ticket.id}.` : ''}
    ancho="max-w-md"
  >
    {ticket && (
      <div className="space-y-3">
        <button type="button" onClick={onAqui} className={clases}>
          <Opcion Icono={MessagesSquare} titulo="Por aquí" texto="Te respondemos en esta misma página." />
        </button>
        <a
          href={enlaceWhatsapp(numero, mensajeCliente(ticket, nombre))}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onWhatsapp}
          className={clases}
        >
          <Opcion
            Icono={MessageCircle}
            titulo="Por WhatsApp"
            texto={`Se abre el chat con ${mostrarWhatsapp(numero)} y tu mensaje ya escrito: solo toca enviar.`}
          />
        </a>
      </div>
    )}
  </Modal>
);

export default ElegirCanalModal;
