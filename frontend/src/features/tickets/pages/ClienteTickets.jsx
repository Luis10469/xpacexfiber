import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  const { state, pathname } = useLocation();
  const navigate = useNavigate();
  const datos = useTickets();
  // Otras pantallas abren el formulario con parte escrita: state.nuevo = { asunto, ... }.
  const [inicial] = useState(state?.nuevo);
  const [creando, setCreando] = useState(Boolean(state?.nuevo));
  const [whatsapp, setWhatsapp] = useState(null);
  const [porAvisar, setPorAvisar] = useState(null);

  // Se borra del historial para que al recargar la página no se abra otra vez.
  useEffect(() => {
    if (state?.nuevo) navigate(pathname, { replace: true, state: null });
  }, [state, pathname, navigate]);

  // Se vuelve a leer al abrir el formulario por si el número cambió.
  // Si falla, el ticket se crea igual y no se ofrece WhatsApp.
  useEffect(() => {
    if (creando) api.get('/configuracion').then(({ data }) => setWhatsapp(data.whatsapp)).catch(() => {});
  }, [creando]);

  const crear = async (form) => {
    let id;
    try {
      id = await datos.crear(form);
    } catch (error) {
      toast.error(error.message);
      return;
    }
    setCreando(false);
    if (whatsapp) setPorAvisar({ ...form, id });
    else toast.success('Listo, ya recibimos tu mensaje');
    datos.abrir(id).catch(() => {});
  };

  return (
    <div>
      <EncabezadoPagina titulo="Soporte" descripcion="Cuéntanos qué pasa y te respondemos por aquí.">
        <Boton onClick={() => setCreando(true)}>
          <Plus size={16} /> Pedir ayuda
        </Boton>
      </EncabezadoPagina>
      <SoporteVista rol="cliente" usuarioId={user?.id} datos={datos} />
      <NuevoTicketModal abierto={creando} inicial={inicial} onCerrar={() => setCreando(false)} onCrear={crear} />
      <AvisoWhatsappModal ticket={porAvisar} numero={whatsapp} nombre={user?.nombre} onCerrar={() => setPorAvisar(null)} />
    </div>
  );
};

export default Tickets;
