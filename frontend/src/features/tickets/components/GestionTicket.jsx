import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { ESTADOS_TICKET, PRIORIDADES } from './EstadoTicket.jsx';

const selectClase =
  'w-full bg-superficie border border-linea rounded-lg px-3 py-2 text-sm mt-1 text-texto focus:outline-none focus:border-acento';

const valoresDe = (t) => ({ estado: t.estado, prioridad: t.prioridad, tecnico_id: t.tecnico_id ? String(t.tecnico_id) : '' });

const useGuardar = (ticket, editar) => {
  const [guardando, setGuardando] = useState(false);
  const guardar = async (cambios, mensaje) => {
    setGuardando(true);
    try {
      await editar(ticket.id, cambios);
      toast.success(mensaje);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setGuardando(false);
    }
  };
  return [guardando, guardar];
};

/** Controles de administración: estado, prioridad y técnico. */
export const GestionAdmin = ({ ticket, tecnicos, editar }) => {
  const original = valoresDe(ticket);
  const [valores, setValores] = useState(original);
  const [guardando, guardar] = useGuardar(ticket, editar);

  useEffect(() => {
    setValores(valoresDe(ticket));
  }, [ticket]);

  const cambiar = (campo) => (e) => setValores((v) => ({ ...v, [campo]: e.target.value }));
  const cambiado = Object.keys(original).some((c) => valores[c] !== original[c]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_1.3fr_auto] gap-2 items-end">
      <label className="text-xs text-suave">
        Estado
        <select className={selectClase} value={valores.estado} onChange={cambiar('estado')}>
          {ESTADOS_TICKET.map((e) => <option key={e}>{e}</option>)}
        </select>
      </label>
      <label className="text-xs text-suave">
        Prioridad
        <select className={selectClase} value={valores.prioridad} onChange={cambiar('prioridad')}>
          {PRIORIDADES.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label className="text-xs text-suave col-span-2 sm:col-span-1">
        Técnico
        <select className={selectClase} value={valores.tecnico_id} onChange={cambiar('tecnico_id')}>
          <option value="">Sin asignar</option>
          {original.tecnico_id && !tecnicos.some((t) => String(t.id) === original.tecnico_id) && (
            <option value={original.tecnico_id}>{ticket.tecnico || 'Técnico'} (no disponible)</option>
          )}
          {tecnicos.map((t) => <option key={t.id} value={String(t.id)}>{t.nombre}</option>)}
        </select>
      </label>
      <Boton
        tamano="sm"
        className="col-span-2 sm:col-span-1 sm:h-[38px]"
        disabled={!cambiado}
        cargando={guardando}
        textoCargando="Guardando…"
        onClick={() => guardar(valores, 'Ticket actualizado')}
      >
        Guardar
      </Boton>
    </div>
  );
};

/** Lo que hace el técnico en la visita, con botones grandes para el celular. */
export const GestionTecnico = ({ ticket, editar }) => {
  const [guardando, guardar] = useGuardar(ticket, editar);

  if (ticket.estado === 'Cerrado') {
    return <p className="text-sm text-suave">Administración cerró este ticket. Si hay que reabrirlo, avísales.</p>;
  }
  const enProceso = { estado: 'En proceso' };
  return (
    <div className="flex flex-wrap gap-2">
      {ticket.estado === 'Resuelto' ? (
        <Boton variante="secundario" disabled={guardando} onClick={() => guardar(enProceso, 'Ticket abierto de nuevo')}>
          Abrir de nuevo
        </Boton>
      ) : (
        <>
          {ticket.estado !== 'En proceso' && (
            <Boton variante="secundario" disabled={guardando} onClick={() => guardar(enProceso, 'Marcado en proceso')}>
              Empezar
            </Boton>
          )}
          <Boton disabled={guardando} onClick={() => guardar({ estado: 'Resuelto' }, 'Marcado como resuelto')}>
            Marcar resuelto
          </Boton>
        </>
      )}
    </div>
  );
};
