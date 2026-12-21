import { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import useTickets from '../hooks/useTickets.js';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import SoporteVista from '../components/SoporteVista.jsx';
import NuevoTicketModal from '../components/NuevoTicketModal.jsx';

const Tickets = () => {
  const { user } = useAuth();
  const datos = useTickets({ modoAdmin: false });
  const [creando, setCreando] = useState(false);

  const crear = async (form) => {
    const resultado = await datos.agregarTicket(form);
    if (!resultado) {
      toast.error('No se pudo enviar. Intenta de nuevo.');
      return;
    }
    toast.success('Listo, ya recibimos tu mensaje');
    setCreando(false);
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
    </div>
  );
};

export default Tickets;
