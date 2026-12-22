import { MessageCircle } from 'lucide-react';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { enlaceWhatsapp, mostrarWhatsapp } from '../../../shared/utils/whatsapp.js';

const URGENCIA = { Baja: 'Puede esperar', Media: 'Normal', Alta: 'Sin servicio' };
const MAX_DETALLES = 700;

const redactar = ({ id, asunto, categoria, prioridad, descripcion }, nombre) => {
  const detalles = descripcion.length > MAX_DETALLES ? `${descripcion.slice(0, MAX_DETALLES)}…` : descripcion;
  return [
    `Hola, soy ${nombre || 'cliente de SPEFIBER'}. Abrí el ticket #${id}.`,
    '',
    `Asunto: ${asunto}`,
    `Tema: ${categoria}`,
    `Urgencia: ${URGENCIA[prioridad] || prioridad}`,
    '',
    detalles,
  ].join('\n');
};

/** Tras crear el ticket, ofrece mandarlo también al WhatsApp de la empresa. */
const AvisoWhatsappModal = ({ ticket, numero, nombre, onCerrar }) => (
  <Modal
    abierto={Boolean(ticket)}
    onCerrar={onCerrar}
    titulo="Recibimos tu mensaje"
    descripcion={ticket ? `Quedó guardado como el ticket #${ticket.id}.` : ''}
    ancho="max-w-md"
    pie={
      <>
        <Boton variante="secundario" onClick={onCerrar}>Ahora no</Boton>
        <a
          href={ticket ? enlaceWhatsapp(numero, redactar(ticket, nombre)) : undefined}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onCerrar}
          className="inline-flex items-center justify-center gap-2 font-semibold rounded-full text-sm px-5 py-2.5 bg-acento text-sobre-acento hover:bg-acento-fuerte transition-colors"
        >
          <MessageCircle size={16} /> Enviar por WhatsApp
        </a>
      </>
    }
  >
    <p className="text-suave leading-relaxed">
      Envíalo también a nuestro WhatsApp, <span className="whitespace-nowrap">{mostrarWhatsapp(numero)}</span>. El mensaje ya va escrito: solo toca enviar.
    </p>
  </Modal>
);

export default AvisoWhatsappModal;
