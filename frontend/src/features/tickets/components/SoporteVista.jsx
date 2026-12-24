import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, History, MapPin, MessageCircle, Phone, Search, Send, Wifi } from 'lucide-react';
import Boton from '../../../shared/components/UI/Boton.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import { fechaConHora } from '../../../shared/utils/formato.js';
import { enlaceWhatsapp, numeroWhatsapp } from '../../../shared/utils/whatsapp.js';
import EstadoTicket, { estaAbierto } from './EstadoTicket.jsx';
import { GestionAdmin, GestionTecnico } from './GestionTicket.jsx';
import { normalizar } from '../../../shared/utils/texto.js';
import { mensajeCliente, saludoEquipo } from '../utils/mensajesWhatsapp.js';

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

const enlaceContacto = 'inline-flex items-center gap-1.5 font-semibold text-acento hover:text-acento-fuerte';

/** Cómo ubicar al cliente: teléfono, WhatsApp, dirección y plan. Solo la ve el equipo. */
const DatosCliente = ({ ticket }) => {
  const celular = numeroWhatsapp(ticket.telefono);
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
      {ticket.telefono && (
        <li>
          <a href={`tel:${ticket.telefono.replace(/\s/g, '')}`} className={enlaceContacto}>
            <Phone size={15} className="shrink-0" /> {ticket.telefono}
          </a>
        </li>
      )}
      {celular && (
        <li>
          <a href={enlaceWhatsapp(celular, saludoEquipo(ticket))} target="_blank" rel="noopener noreferrer" className={enlaceContacto}>
            <MessageCircle size={15} className="shrink-0" /> Escribir por WhatsApp
          </a>
        </li>
      )}
      {(ticket.zona || ticket.direccion) && (
        <li className="flex items-start gap-1.5">
          <MapPin size={15} className="shrink-0 mt-0.5 text-tenue" /> {[ticket.zona, ticket.direccion].filter(Boolean).join(' · ')}
        </li>
      )}
      {ticket.plan && (
        <li className="inline-flex items-center gap-1.5">
          <Wifi size={15} className="shrink-0 text-tenue" /> Plan {ticket.plan}
        </li>
      )}
    </ul>
  );
};

/** Le dice al equipo que el cliente espera la respuesta por WhatsApp y cómo sacarlo de "Por responder". */
const PidioWhatsapp = ({ ticket, rol }) => {
  let siguiente = rol === 'tecnico' ? ' Cuando le escribas, toca Empezar.' : ' Cuando le escribas, pon el ticket En proceso.';
  if (ticket.estado === 'En proceso') siguiente = '';
  else if (!numeroWhatsapp(ticket.telefono)) siguiente = ' No tiene un celular guardado: espera su mensaje o respóndele aquí.';
  return (
    <p className="flex items-start gap-2 text-sm bg-info-suave text-info rounded-lg px-3 py-2">
      <MessageCircle size={16} className="shrink-0 mt-0.5" />
      <span><span className="font-semibold">Pidió seguir por WhatsApp.</span>{siguiente}</span>
    </p>
  );
};

const VACIO = {
  admin: 'Todavía no hay tickets.',
  tecnico: 'No tienes tickets asignados. Cuando te asignen uno, aparece aquí.',
  cliente: 'No has pedido ayuda todavía.',
};

/**
 * Lista de tickets y conversación, para los tres roles. `datos` viene de useTickets.
 * Al cliente se le ofrece pasar a `whatsapp`, el número de la empresa, si lo hay.
 */
const SoporteVista = ({ rol, usuarioId, nombre, whatsapp, datos }) => {
  const { tickets, ticket, mensajes, historial, tecnicos, errorCarga, cargar, abrir, cerrar, editar, responder, elegirCanal } = datos;
  const esEquipo = rol !== 'cliente';
  const [pestana, setPestana] = useState('abiertos');
  const [busqueda, setBusqueda] = useState('');
  const [respuesta, setRespuesta] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [verHistorial, setVerHistorial] = useState(false);
  const fin = useRef(null);

  const necesitaAtencion = (t) => Boolean(esEquipo ? t.requiere_respuesta_admin : t.tiene_respuesta_pendiente);

  const pestanas = useMemo(() => {
    const lista = tickets || [];
    return [
      { id: 'abiertos', texto: 'Abiertos', items: lista.filter(estaAbierto) },
      { id: 'atencion', texto: esEquipo ? 'Por responder' : 'Con respuesta', items: lista.filter(necesitaAtencion) },
      { id: 'cerrados', texto: 'Cerrados', items: lista.filter((t) => !estaAbierto(t)) },
      { id: 'todos', texto: 'Todos', items: lista },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickets, esEquipo]);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    const base = pestanas.find((p) => p.id === pestana)?.items || [];
    return base.filter((t) => !q || normalizar(`${t.asunto} ${t.cliente} ${t.zona} ${t.id}`).includes(q));
  }, [pestanas, pestana, busqueda]);

  // Baja al último mensaje cuando llegan nuevos.
  useEffect(() => {
    fin.current?.scrollIntoView({ block: 'end' });
  }, [mensajes.length, ticket?.id]);

  useEffect(() => {
    setRespuesta('');
    setVerHistorial(false);
  }, [ticket?.id]);

  const elegir = (id) => abrir(id).catch((error) => toast.error(error.message));

  const enviar = async (e) => {
    e?.preventDefault();
    if (!respuesta.trim() || !ticket) return;
    setEnviando(true);
    try {
      await responder(ticket.id, respuesta.trim());
      setRespuesta('');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setEnviando(false);
    }
  };

  const autor = (m) => {
    if (m.usuario_id === usuarioId) return 'Tú';
    if (!esEquipo && m.tipo !== 'cliente') return 'Soporte SPEFIBER';
    return m.tipo === 'tecnico' ? `${m.usuario} · técnico` : m.usuario;
  };

  const cerradoParaCliente = !esEquipo && ticket?.estado === 'Cerrado';
  const porWhatsapp = ticket?.canal === 'whatsapp';
  const enlaceEmpresa =
    !esEquipo && ticket && !cerradoParaCliente && whatsapp ? enlaceWhatsapp(whatsapp, mensajeCliente(ticket, nombre)) : null;
  const seguirPor = (canal) => elegirCanal(ticket.id, canal).catch((error) => toast.error(error.message));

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
            placeholder={esEquipo ? 'Asunto, cliente, zona o número' : 'Buscar'}
            className="w-full bg-fondo border border-linea rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-tenue focus:outline-none focus:border-acento"
          />
        </label>
        <ul className="flex-1 overflow-y-auto divide-y divide-linea min-h-0">
          {!tickets && !errorCarga && [0, 1, 2].map((i) => <li key={i} className="h-16 m-3 rounded-lg bg-fondo animate-pulse" />)}
          {!tickets && errorCarga && (
            <li className="px-4 py-6"><ErrorCarga className="" mensaje="No se pudieron cargar los tickets." onReintentar={cargar} /></li>
          )}
          {tickets && visibles.length === 0 && (
            <li className="px-4 py-8 text-sm text-suave text-center">
              {busqueda ? 'Nada coincide con la búsqueda.' : tickets.length ? 'No hay tickets aquí.' : VACIO[rol]}
            </li>
          )}
          {visibles.map((t) => {
            const activo = ticket?.id === t.id;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => elegir(t.id)}
                  aria-current={activo ? 'true' : undefined}
                  className={`w-full text-left px-4 py-3 transition-colors ${activo ? 'bg-fondo' : 'hover:bg-fondo'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-sm leading-snug line-clamp-2">
                      {necesitaAtencion(t) && <span className="inline-block w-2 h-2 rounded-full bg-acento mr-1.5 align-middle" aria-label="Necesita atención" />}
                      {t.asunto}
                      {esEquipo && t.canal === 'whatsapp' && (
                        <MessageCircle size={14} role="img" aria-label="Pidió seguir por WhatsApp" className="inline align-middle ml-1.5 text-suave" />
                      )}
                    </p>
                    <EstadoTicket estado={t.estado} />
                  </div>
                  <p className="text-xs text-suave mt-1 truncate">
                    {esEquipo ? `${[t.cliente, t.zona].filter(Boolean).join(' · ')} · ` : `#${t.id} · `}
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
                <button type="button" onClick={cerrar} className="lg:hidden text-suave mt-0.5" aria-label="Volver a la lista">
                  <ArrowLeft size={20} />
                </button>
                <div className="flex-1 min-w-0">
                  <h2 className="font-semibold leading-snug">{ticket.asunto}</h2>
                  <p className="text-sm text-suave mt-0.5">
                    #{ticket.id}
                    {esEquipo && ticket.cliente ? ` · ${ticket.cliente}` : ''}
                    {ticket.categoria ? ` · ${ticket.categoria}` : ''}
                    {rol === 'tecnico' && ticket.prioridad === 'Alta' && <span className="text-peligro font-semibold"> · Prioridad alta</span>}
                  </p>
                </div>
                <EstadoTicket estado={ticket.estado} />
              </div>
              {esEquipo && <DatosCliente ticket={ticket} />}
              {esEquipo && porWhatsapp && estaAbierto(ticket) && <PidioWhatsapp ticket={ticket} rol={rol} />}
              {rol === 'admin' && <GestionAdmin ticket={ticket} tecnicos={tecnicos} editar={editar} />}
              {rol === 'tecnico' && <GestionTecnico ticket={ticket} editar={editar} />}
              {(historial.length > 0 || enlaceEmpresa) && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {historial.length > 0 && (
                      <button type="button" onClick={() => setVerHistorial((v) => !v)} className="inline-flex items-center gap-1.5 text-xs text-suave hover:text-texto">
                        <History size={14} /> {verHistorial ? 'Ocultar historial' : `Ver historial (${historial.length})`}
                      </button>
                    )}
                    {enlaceEmpresa && !porWhatsapp && (
                      <Boton variante="secundario" tamano="sm" href={enlaceEmpresa} onClick={() => seguirPor('whatsapp')}>
                        <MessageCircle size={16} /> Pasar a WhatsApp
                      </Boton>
                    )}
                  </div>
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
                propio={!esEquipo}
                autor={esEquipo ? ticket.cliente || 'Cliente' : 'Tú'}
                texto={ticket.descripcion}
                fecha={ticket.fecha_creacion}
              />
              {mensajes.map((m) => (
                <Mensaje key={m.id} propio={m.usuario_id === usuarioId} autor={autor(m)} texto={m.mensaje} fecha={m.fecha} />
              ))}
              <div ref={fin} />
            </div>

            {cerradoParaCliente && (
              <p className="px-5 py-4 border-t border-linea text-sm text-suave">
                Este ticket está cerrado. Si el problema sigue, pide ayuda de nuevo.
              </p>
            )}
            {enlaceEmpresa && porWhatsapp && (
              <div className="border-t border-linea px-4 sm:px-5 py-4">
                <p className="text-sm text-suave">Este ticket sigue por WhatsApp. Si prefieres, puedes volver a escribirnos aquí.</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Boton tamano="sm" href={enlaceEmpresa}>
                    <MessageCircle size={16} /> Abrir WhatsApp
                  </Boton>
                  <Boton tamano="sm" variante="secundario" onClick={() => seguirPor('app')}>Seguir por aquí</Boton>
                </div>
              </div>
            )}
            {!cerradoParaCliente && !(enlaceEmpresa && porWhatsapp) && (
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
                    placeholder={esEquipo ? 'Responder al cliente…' : 'Escribe tu mensaje…'}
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
