import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import useDatos from '../../../shared/hooks/useDatos.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import useTickets from '../hooks/useTickets.js';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import SoporteVista from '../components/SoporteVista.jsx';
import NuevoTicketModal from '../components/NuevoTicketModal.jsx';
import ElegirCanalModal from '../components/ElegirCanalModal.jsx';

const Tickets = () => {
  const { user } = useAuth();
  const { state, pathname } = useLocation();
  const navigate = useNavigate();
  const datos = useTickets();
  // Otras pantallas abren el formulario con parte escrita: state.nuevo = { asunto, ... }.
  const [inicial] = useState(state?.nuevo);
  const [creando, setCreando] = useState(Boolean(state?.nuevo));
  const [porElegir, setPorElegir] = useState(null);
  // Si no se puede leer, el ticket se crea igual y no se ofrece WhatsApp.
  const { datos: configuracion, recargar: releerConfiguracion } = useDatos('/configuracion');
  const whatsapp = configuracion?.whatsapp || null;

  // Se borra del historial para que al recargar la página no se abra otra vez.
  useEffect(() => {
    if (state?.nuevo) navigate(pathname, { replace: true, state: null });
  }, [state, pathname, navigate]);

  // Se vuelve a leer al abrir el formulario por si el número cambió.
  useEffect(() => {
    if (creando) releerConfiguracion();
  }, [creando, releerConfiguracion]);

  const crear = async (form) => {
    let id;
    try {
      id = await datos.crear(form);
    } catch (error) {
      toast.error(error.message);
      return;
    }
    setCreando(false);
    if (whatsapp) setPorElegir({ ...form, id });
    else toast.success('Listo, ya recibimos tu mensaje');
    datos.abrir(id).catch(() => {});
  };

  const seguirPorWhatsapp = () => {
    datos.elegirCanal(porElegir.id, 'whatsapp').catch((error) => toast.error(error.message));
    setPorElegir(null);
  };

  return (
    <div>
      <EncabezadoPagina
        titulo="Soporte"
        descripcion={`Cuéntanos qué pasa y te respondemos por aquí${whatsapp ? ' o por WhatsApp' : ''}.`}
      >
        <Boton onClick={() => setCreando(true)}>
          <Plus size={16} /> Pedir ayuda
        </Boton>
      </EncabezadoPagina>
      <SoporteVista rol="cliente" usuarioId={user?.id} nombre={user?.nombre} whatsapp={whatsapp} datos={datos} />
      <NuevoTicketModal
        abierto={creando}
        inicial={inicial}
        conWhatsapp={Boolean(whatsapp)}
        onCerrar={() => setCreando(false)}
        onCrear={crear}
      />
      <ElegirCanalModal
        ticket={porElegir}
        numero={whatsapp}
        nombre={user?.nombre}
        onAqui={() => setPorElegir(null)}
        onWhatsapp={seguirPorWhatsapp}
      />
    </div>
  );
};

export default Tickets;
