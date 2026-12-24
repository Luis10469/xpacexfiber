import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import useTickets from '../hooks/useTickets.js';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import SoporteVista from '../components/SoporteVista.jsx';

const TicketsAdmin = () => {
  const { user } = useAuth();
  const datos = useTickets({ conTecnicos: true });

  return (
    <div>
      <EncabezadoPagina
        titulo="Soporte"
        descripcion="Las fallas y preguntas de los clientes. El punto verde marca las que esperan tu respuesta."
      />
      <SoporteVista rol="admin" usuarioId={user?.id} datos={datos} />
    </div>
  );
};

export default TicketsAdmin;
