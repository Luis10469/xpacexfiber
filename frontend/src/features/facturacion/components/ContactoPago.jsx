import { MessageCircle } from 'lucide-react';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { enlaceWhatsapp } from '../../../shared/utils/whatsapp.js';
import { contactoDePago } from '../utils/mensajesFactura.js';

/**
 * Mandar el comprobante o preguntar cómo se paga: por WhatsApp si la empresa puso
 * su número; si no, por Soporte, que solo está para quien ingresó (`conSesion`).
 */
const ContactoPago = ({ factura, empresa, conSesion = false, variante }) => {
  const contacto = contactoDePago(factura, empresa, conSesion);
  if (!contacto) return null;
  if (empresa.whatsapp) {
    return (
      <Boton variante={variante} href={enlaceWhatsapp(empresa.whatsapp, contacto.mensaje)}>
        <MessageCircle size={16} /> {contacto.boton}
      </Boton>
    );
  }
  return conSesion ? <Boton variante={variante} a="/cliente/tickets" state={{ nuevo: contacto.ticket }}>{contacto.boton}</Boton> : null;
};

export default ContactoPago;
