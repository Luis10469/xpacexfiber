import { MessageCircle } from 'lucide-react';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { enlaceWhatsapp } from '../../../shared/utils/whatsapp.js';
import { avisoDePago } from '../utils/mensajesFactura.js';

/**
 * Mandar el comprobante o preguntar cómo se paga: por WhatsApp si la empresa puso
 * su número; si no, por Soporte, que solo está para quien ingresó (`conSesion`).
 */
const AvisarPago = ({ factura, empresa, conSesion = false, variante }) => {
  const { boton, mensaje, ticket } = avisoDePago(factura, empresa);
  if (empresa.whatsapp) {
    return (
      <Boton variante={variante} href={enlaceWhatsapp(empresa.whatsapp, mensaje)}>
        <MessageCircle size={16} /> {boton}
      </Boton>
    );
  }
  return conSesion ? <Boton variante={variante} a="/cliente/tickets" state={{ nuevo: ticket }}>{boton}</Boton> : null;
};

export default AvisarPago;
