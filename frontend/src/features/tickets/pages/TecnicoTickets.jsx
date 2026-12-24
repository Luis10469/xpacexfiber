import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import useTickets from '../hooks/useTickets.js';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import SoporteVista from '../components/SoporteVista.jsx';

/** Trabajo del técnico: los tickets que administración le asignó, primero los urgentes. */
const TicketsTecnico = () => {
  const { user } = useAuth();
  const datos = useTickets({ orden: 'prioridad' });

  return (
    <div>
      <EncabezadoPagina
        titulo="Mis tickets"
        descripcion="Lo que tienes asignado, primero lo urgente. El punto verde marca los que esperan respuesta."
      />
      <SoporteVista rol="tecnico" usuarioId={user?.id} datos={datos} />
    </div>
  );
};

export default TicketsTecnico;
