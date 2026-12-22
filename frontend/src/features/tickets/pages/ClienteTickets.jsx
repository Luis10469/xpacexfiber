import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import api from '../../../shared/services/api.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import useTickets from '../hooks/useTickets.js';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import SoporteVista from '../components/SoporteVista.jsx';
import NuevoTicketModal from '../components/NuevoTicketModal.jsx';
import AvisoWhatsappModal from '../components/AvisoWhatsappModal.jsx';

const Tickets = () => {
  const { user } = useAuth();
  const datos = useTickets({ modoAdmin: false });
  const [creando, setCreando] = useState(false);
  const [whatsapp, setWhatsapp] = useState(null);
  const [porAvisar, setPorAvisar] = useState(null);

  // Se vuelve a leer al abrir el formulario por si el número cambió.
  // Si falla, el ticket se crea igual y no se ofrece WhatsApp.
  useEffect(() => {
    if (creando) api.get('/configuracion').then(({ data }) => setWhatsapp(data.whatsapp)).catch(() => {});
  }, [creando]);

  const crear = async (form) => {
    const resultado = await datos.agregarTicket(form);
    if (!resultado) {
      toast.error('No se pudo enviar. Intenta de nuevo.');
      return;
    }
    setCreando(false);
    if (whatsapp && resultado.ticketId) setPorAvisar({ ...form, id: resultado.ticketId });
    else toast.success('Listo, ya recibimos tu mensaje');
    if (resultado.ticketId) await datos.seleccionarTicket(resultado.ticketId);
  };

  return (
    <div>
      <EncabezadoPagina titulo="Soporte" descripcion="Cuéntanos qué pasa y te respondemos por aquí.">
        <Boton onClick={() => setCreando(true)}>
          <Plus size={16} /> Pedir ayuda
        </Boton>
      </EncabezadoPagina>
      <SoporteVista rol="cliente" usuarioId={user?.id} datos={datos} />
      <NuevoTicketModal abierto={creando} onCerrar={() => setCreando(false)} onCrear={crear} />
      <AvisoWhatsappModal ticket={porAvisar} numero={whatsapp} nombre={user?.nombre} onCerrar={() => setPorAvisar(null)} />
    </div>
  );
};

export default Tickets;
