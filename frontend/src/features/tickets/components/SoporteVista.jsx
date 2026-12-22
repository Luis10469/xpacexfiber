import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, History, Search, Send } from 'lucide-react';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { fechaConHora } from '../../../shared/utils/formato.js';
import EstadoTicket, { ESTADOS_TICKET, PRIORIDADES, estaAbierto } from './EstadoTicket.jsx';

const normalizar = (t) =>
  (t || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const selectClase =
  'w-full bg-superficie border border-linea rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-acento';

/** Burbuja de un mensaje. Los propios van a la derecha. */
const Mensaje = ({ propio, autor, texto, fecha }) => (
  <div className={`flex ${propio ? 'justify-end' : 'justify-start'}`}>
    <div className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 ${propio ? 'bg-acento text-sobre-acento rounded-br-md' : 'bg-fondo border border-linea rounded-bl-md'}`}>
      <p className={`text-xs font-semibold mb-0.5 ${propio ? 'opacity-80' : 'text-suave'}`}>{autor}</p>
      <p className="whitespace-pre-line break-words leading-relaxed">{texto}</p>
      <p className={`text-[11px] mt-1 ${propio ? 'opacity-70' : 'text-tenue'}`}>{fechaConHora(fecha)}</p>
    </div>
  </div>
);

/** Controles del administrador: estado, prioridad y técnico. */
const Gestion = ({ ticket, tecnicos, editarTicket }) => {
  const original = { estado: ticket.estado, prioridad: ticket.prioridad, tecnico_id: ticket.tecnico_id ? String(ticket.tecnico_id) : '' };
  const [valores, setValores] = useState(original);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    setValores({ estado: ticket.estado, prioridad: ticket.prioridad, tecnico_id: ticket.tecnico_id ? String(ticket.tecnico_id) : '' });
  }, [ticket.id, ticket.estado, ticket.prioridad, ticket.tecnico_id]);

  const cambiado = valores.estado !== original.estado || valores.prioridad !== original.prioridad || valores.tecnico_id !== original.tecnico_id;

  const guardar = async () => {
    setGuardando(true);
    const ok = await editarTicket(ticket.id, valores);
    setGuardando(false);
    if (ok) toast.success('Ticket actualizado');
    else toast.error('No se pudo actualizar el ticket.');
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_1.3fr_auto] gap-2 items-end">
      <label className="text-xs text-suave">
        Estado
        <select className={`${selectClase} mt-1 text-texto`} value={valores.estado} onChange={(e) => setValores((v) => ({ ...v, estado: e.target.value }))}>
          {ESTADOS_TICKET.map((e) => <option key={e}>{e}</option>)}
        </select>
      </label>
      <label className="text-xs text-suave">
        Prioridad
        <select className={`${selectClase} mt-1 text-texto`} value={valores.prioridad} onChange={(e) => setValores((v) => ({ ...v, prioridad: e.target.value }))}>
          {PRIORIDADES.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label className="text-xs text-suave col-span-2 sm:col-span-1">
        Técnico
        <select className={`${selectClase} mt-1 text-texto`} value={valores.tecnico_id} onChange={(e) => setValores((v) => ({ ...v, tecnico_id: e.target.value }))}>
          <option value="">Sin asignar</option>
          {original.tecnico_id && !tecnicos.some((t) => String(t.id) === original.tecnico_id) && (
            <option value={original.tecnico_id}>{ticket.tecnico || 'Técnico'} (no disponible)</option>
          )}
          {tecnicos.map((t) => <option key={t.id} value={String(t.id)}>{t.nombre}</option>)}
        </select>
      </label>
      <Boton tamano="sm" className="col-span-2 sm:col-span-1" disabled={!cambiado} cargando={guardando} textoCargando="Guardando…" onClick={guardar}>
        Guardar
      </Boton>
    </div>
  );
};

const SoporteVista = ({ rol, usuarioId, datos }) => {
  const {
    tickets, ticketSeleccionado: ticket, mensajes, historial, tecnicos = [], cargando, error,
    seleccionarTicket, setTicketSeleccionado, enviarMensajeTicket, editarTicket,
  } = datos;
  const esAdmin = rol === 'admin';
  const [pestana, setPestana] = useState('abiertos');
  const [busqueda, setBusqueda] = useState('');
  const [respuesta, setRespuesta] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [verHistorial, setVerHistorial] = useState(false);
  const fin = useRef(null);

  const necesitaAtencion = (t) => (esAdmin ? Boolean(t.requiere_respuesta_admin) : Boolean(t.tiene_respuesta_pendiente));

  const pestanas = useMemo(() => {
    const lista = tickets || [];
    return [
      { id: 'abiertos', texto: 'Abiertos', items: lista.filter(estaAbierto) },
      { id: 'atencion', texto: esAdmin ? 'Por responder' : 'Con respuesta', items: lista.filter(necesitaAtencion) },
      { id: 'cerrados', texto: 'Cerrados', items: lista.filter((t) => !estaAbierto(t)) },
      { id: 'todos', texto: 'Todos', items: lista },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickets, esAdmin]);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    const base = pestanas.find((p) => p.id === pestana)?.items || [];
    return base.filter((t) => !q || normalizar(`${t.asunto} ${t.cliente} ${t.id}`).includes(q));
  }, [pestanas, pestana, busqueda]);

  // Baja al último mensaje cuando llegan nuevos.
  useEffect(() => {
    fin.current?.scrollIntoView({ block: 'end' });
  }, [mensajes.length, ticket?.id]);

  useEffect(() => {
    setRespuesta('');
    setVerHistorial(false);
  }, [ticket?.id]);

  const enviar = async (e) => {
    e?.preventDefault();
    if (!respuesta.trim() || !ticket) return;
    setEnviando(true);
    const ok = await enviarMensajeTicket(ticket.id, respuesta);
    setEnviando(false);
    if (ok) setRespuesta('');
    else toast.error('No se pudo enviar el mensaje.');
  };

  const autor = (m) => {
    if (m.usuario_id === usuarioId) return 'Tú';
    if (!esAdmin && m.tipo !== 'cliente') return 'Soporte SPEFIBER';
    return m.tipo === 'tecnico' ? `${m.usuario} · técnico` : m.usuario;
  };

  const cerradoParaCliente = !esAdmin && ticket?.estado === 'Cerrado';

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-4 lg:h-[calc(100vh-13rem)] lg:min-h-[540px]">
      {/* Lista */}
      <aside className={`${ticket ? 'hidden lg:flex' : 'flex'} flex-col min-h-0 bg-superficie border border-linea rounded-xl overflow-hidden`}>
        <div className="flex overflow-x-auto [scrollbar-width:none] border-b border-linea px-1.5" role="tablist">
          {pestanas.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={pestana === p.id}
              onClick={() => setPestana(p.id)}
              className={`px-2 py-2.5 text-[13px] whitespace-nowrap border-b-2 -mb-px transition-colors ${
                pestana === p.id ? 'border-acento text-texto font-semibold' : 'border-transparent text-suave hover:text-texto'
              }`}
            >
              {p.texto} <span className="text-tenue font-normal">{p.items.length}</span>
            </button>
          ))}
        </div>
        <label className="relative block p-3 border-b border-linea">
          <span className="sr-only">Buscar ticket</span>
          <Search size={16} className="absolute left-6 top-1/2 -translate-y-1/2 text-tenue" />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder={esAdmin ? 'Asunto, cliente o número' : 'Buscar'}
            className="w-full bg-fondo border border-linea rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-tenue focus:outline-none focus:border-acento"
          />
        </label>
        <ul className="flex-1 overflow-y-auto divide-y divide-linea min-h-0">
          {cargando && !tickets?.length && [0, 1, 2].map((i) => <li key={i} className="h-16 m-3 rounded-lg bg-fondo animate-pulse" />)}
          {error && !tickets?.length && <li className="px-4 py-6 text-sm text-peligro">{error}</li>}
          {!cargando && !error && visibles.length === 0 && (
            <li className="px-4 py-8 text-sm text-suave text-center">
              {busqueda ? 'Nada coincide con la búsqueda.' : tickets?.length ? 'No hay tickets aquí.' : esAdmin ? 'Todavía no hay tickets.' : 'No has pedido ayuda todavía.'}
            </li>
          )}
          {visibles.map((t) => {
            const activo = ticket?.id === t.id;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => seleccionarTicket(t.id)}
                  aria-current={activo ? 'true' : undefined}
                  className={`w-full text-left px-4 py-3 transition-colors ${activo ? 'bg-fondo' : 'hover:bg-fondo'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-sm leading-snug line-clamp-2">
                      {necesitaAtencion(t) && <span className="inline-block w-2 h-2 rounded-full bg-acento mr-1.5 align-middle" aria-label="Necesita atención" />}
                      {t.asunto}
                    </p>
                    <EstadoTicket estado={t.estado} />
                  </div>
                  <p className="text-xs text-suave mt-1 truncate">
                    {esAdmin ? `${t.cliente} · ` : `#${t.id} · `}
                    {fechaConHora(t.ultima_actividad || t.fecha_actualizacion || t.fecha_creacion)}
                    {t.prioridad === 'Alta' && <span className="text-peligro font-semibold"> · Alta</span>}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Conversación */}
      <section className={`${ticket ? 'flex' : 'hidden lg:flex'} flex-col min-h-0 bg-superficie border border-linea rounded-xl overflow-hidden`}>
        {!ticket ? (
          <div className="m-auto text-center px-6 py-16">
            <p className="font-semibold">Elige un ticket</p>
            <p className="text-sm text-suave mt-1">Aquí verás la conversación.</p>
          </div>
        ) : (
          <>
            <header className="px-4 sm:px-5 py-4 border-b border-linea space-y-3">
              <div className="flex items-start gap-3">
                <button type="button" onClick={() => setTicketSeleccionado(null)} className="lg:hidden text-suave mt-0.5" aria-label="Volver a la lista">
                  <ArrowLeft size={20} />
                </button>
                <div className="flex-1 min-w-0">
                  <h2 className="font-semibold leading-snug">{ticket.asunto}</h2>
                  <p className="text-sm text-suave mt-0.5">
                    #{ticket.id}
                    {esAdmin && ticket.cliente ? ` · ${ticket.cliente}` : ''}
                    {ticket.categoria ? ` · ${ticket.categoria}` : ''}
                    {esAdmin && ticket.telefono && (
                      <>
                        {' · '}
                        <a href={`tel:${ticket.telefono.replace(/\s/g, '')}`} className="text-acento hover:text-acento-fuerte">{ticket.telefono}</a>
                      </>
                    )}
                  </p>
                </div>
                <EstadoTicket estado={ticket.estado} />
              </div>
              {esAdmin && <Gestion ticket={ticket} tecnicos={tecnicos} editarTicket={editarTicket} />}
              {historial?.length > 0 && (
                <div>
                  <button type="button" onClick={() => setVerHistorial((v) => !v)} className="inline-flex items-center gap-1.5 text-xs text-suave hover:text-texto">
                    <History size={14} /> {verHistorial ? 'Ocultar historial' : `Ver historial (${historial.length})`}
                  </button>
                  {verHistorial && (
                    <ol className="mt-2 space-y-1.5 text-xs text-suave max-h-40 overflow-y-auto">
                      {historial.map((h) => (
                        <li key={h.id}>
                          <span className="text-tenue">{fechaConHora(h.fecha)}</span> · {h.accion}
                          {h.usuario ? ` · ${h.usuario}` : ''}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </header>

            <div className="flex-1 overflow-y-auto min-h-0 px-4 sm:px-5 py-5 space-y-3 max-lg:max-h-[60vh]">
              <Mensaje
                propio={!esAdmin}
                autor={esAdmin ? ticket.cliente || 'Cliente' : 'Tú'}
                texto={ticket.descripcion}
                fecha={ticket.fecha_creacion}
              />
              {mensajes.map((m) => (
                <Mensaje key={m.id} propio={m.usuario_id === usuarioId} autor={autor(m)} texto={m.mensaje} fecha={m.fecha} />
              ))}
              <div ref={fin} />
            </div>

            {cerradoParaCliente ? (
              <p className="px-5 py-4 border-t border-linea text-sm text-suave">
                Este ticket está cerrado. Si el problema sigue, pide ayuda de nuevo.
              </p>
            ) : (
              <form onSubmit={enviar} className="border-t border-linea p-3 flex items-end gap-2">
                <label className="flex-1">
                  <span className="sr-only">Escribe tu respuesta</span>
                  <textarea
                    value={respuesta}
                    onChange={(e) => setRespuesta(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) enviar(e);
                    }}
                    rows={2}
                    maxLength={2000}
                    placeholder={esAdmin ? 'Responder al cliente…' : 'Escribe tu mensaje…'}
                    className="w-full resize-none bg-fondo border border-linea rounded-lg px-3 py-2 text-sm placeholder:text-tenue focus:outline-none focus:border-acento"
                  />
                </label>
                <Boton type="submit" aria-label="Enviar" disabled={!respuesta.trim()} cargando={enviando} className="h-10 w-10 !p-0 shrink-0">
                  <Send size={16} />
                </Boton>
              </form>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default SoporteVista;
