import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Phone, Mail, MapPin, Wifi } from 'lucide-react';
import api from '../../../shared/services/api.js';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { fechaConHora, pesos } from '../../../shared/utils/formato.js';

const ESTADOS = [
  { valor: 'nueva', plural: 'Nuevas', singular: 'Nueva', color: 'text-info bg-info-suave' },
  { valor: 'contactada', plural: 'Contactadas', singular: 'Contactada', color: 'text-aviso bg-aviso-suave' },
  { valor: 'instalada', plural: 'Instaladas', singular: 'Instalada', color: 'text-exito bg-exito-suave' },
  { valor: 'descartada', plural: 'Descartadas', singular: 'Descartada', color: 'text-tenue bg-fondo' },
];
const porValor = Object.fromEntries(ESTADOS.map((e) => [e.valor, e]));

const Solicitud = ({ s, onGuardada }) => {
  const [estado, setEstado] = useState(s.estado);
  const [nota, setNota] = useState(s.nota || '');
  const [guardando, setGuardando] = useState(false);
  const cambio = estado !== s.estado || nota.trim() !== (s.nota || '');

  const guardar = async () => {
    setGuardando(true);
    try {
      const { data } = await api.patch(`/solicitudes/${s.id}`, { estado, nota });
      onGuardada({ ...s, ...data });
      toast.success('Solicitud actualizada');
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se pudo guardar el cambio.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <article className="bg-superficie border border-linea rounded-xl p-5">
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div>
          <h3 className="font-semibold text-lg">{s.nombre}</h3>
          <p className="text-xs text-tenue">
            {s.tipo === 'instalacion' ? 'Pide instalación' : 'Mensaje de contacto'} · {fechaConHora(s.created_at)}
          </p>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${porValor[s.estado].color}`}>
          {porValor[s.estado].singular}
        </span>
      </header>

      <ul className="mt-4 space-y-1.5 text-sm">
        {s.telefono && (
          <li className="flex items-center gap-2">
            <Phone size={15} className="text-tenue shrink-0" />
            <a href={`tel:${s.telefono.replace(/\s/g, '')}`} className="text-acento font-semibold">{s.telefono}</a>
          </li>
        )}
        {s.correo && (
          <li className="flex items-center gap-2">
            <Mail size={15} className="text-tenue shrink-0" />
            <a href={`mailto:${s.correo}`} className="text-acento break-all">{s.correo}</a>
          </li>
        )}
        {(s.zona || s.direccion) && (
          <li className="flex items-start gap-2">
            <MapPin size={15} className="text-tenue shrink-0 mt-0.5" />
            <span>{[s.zona, s.direccion].filter(Boolean).join(' · ')}</span>
          </li>
        )}
        {s.tipo === 'instalacion' && (
          <li className="flex items-center gap-2">
            <Wifi size={15} className="text-tenue shrink-0" />
            <span>
              {s.plan ? `${s.plan} · ${s.plan_velocidad} · ${pesos(s.plan_precio)} al mes` : 'Quiere asesoría para elegir plan'}
            </span>
          </li>
        )}
      </ul>

      {s.mensaje && <p className="mt-4 text-sm text-suave bg-fondo rounded-lg px-4 py-3 whitespace-pre-line">{s.mensaje}</p>}

      <div className="mt-5 pt-4 border-t border-linea grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-start">
        <label className="sr-only" htmlFor={`estado-${s.id}`}>Estado</label>
        <select
          id={`estado-${s.id}`}
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
          className="bg-superficie border border-linea rounded-lg px-3 py-2 text-sm text-texto focus:outline-none focus:border-acento"
        >
          {ESTADOS.map((e) => (
            <option key={e.valor} value={e.valor}>{e.singular}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor={`nota-${s.id}`}>Nota interna</label>
        <input
          id={`nota-${s.id}`}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          placeholder="Nota interna (solo la ve el equipo)"
          maxLength={1000}
          className="bg-superficie border border-linea rounded-lg px-3 py-2 text-sm text-texto placeholder:text-tenue focus:outline-none focus:border-acento"
        />
        <Boton tamano="sm" onClick={guardar} disabled={!cambio} cargando={guardando} textoCargando="Guardando…" className="sm:py-2">
          Guardar
        </Boton>
      </div>
    </article>
  );
};

const AdminSolicitudes = () => {
  const [solicitudes, setSolicitudes] = useState(null);
  const [error, setError] = useState(false);
  const [filtro, setFiltro] = useState('nueva');

  const cargar = useCallback(() => {
    setError(false);
    api
      .get('/solicitudes')
      .then(({ data }) => setSolicitudes(data))
      .catch(() => setError(true));
  }, []);

  useEffect(cargar, [cargar]);

  const conteo = useMemo(() => {
    const c = { todas: solicitudes?.length || 0 };
    ESTADOS.forEach((e) => {
      c[e.valor] = solicitudes?.filter((s) => s.estado === e.valor).length || 0;
    });
    return c;
  }, [solicitudes]);

  const visibles = (solicitudes || []).filter((s) => filtro === 'todas' || s.estado === filtro);
  const reemplazar = (nueva) => setSolicitudes((lista) => lista.map((s) => (s.id === nueva.id ? nueva : s)));
  const pestanas = [...ESTADOS.map((e) => ({ valor: e.valor, texto: e.plural })), { valor: 'todas', texto: 'Todas' }];

  return (
    <div className="bg-fondo text-texto rounded-xl p-5 md:p-8 min-h-[70vh]">
      <h1 className="font-titulo text-3xl md:text-4xl">Solicitudes</h1>
      <p className="text-suave mt-2">Pedidos de instalación y mensajes que llegan desde el sitio.</p>

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-linea" role="tablist">
        {pestanas.map((p) => (
          <button
            key={p.valor}
            type="button"
            role="tab"
            aria-selected={filtro === p.valor}
            onClick={() => setFiltro(p.valor)}
            className={`shrink-0 px-3 py-2 text-sm border-b-2 -mb-px transition-colors ${
              filtro === p.valor ? 'border-acento text-texto font-semibold' : 'border-transparent text-suave hover:text-texto'
            }`}
          >
            {p.texto} <span className="text-tenue font-normal">{conteo[p.valor]}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {error && (
          <div className="text-sm">
            <p className="text-peligro">No se pudieron cargar las solicitudes.</p>
            <Boton variante="secundario" tamano="sm" className="mt-3" onClick={cargar}>Reintentar</Boton>
          </div>
        )}
        {!error && solicitudes === null &&
          [0, 1].map((i) => <div key={i} className="h-40 rounded-xl bg-superficie border border-linea animate-pulse" />)}
        {!error && solicitudes && visibles.length === 0 && (
          <p className="text-suave py-8">
            {filtro === 'todas' ? 'Todavía no ha llegado ninguna solicitud.' : `No hay solicitudes ${porValor[filtro]?.plural.toLowerCase()}.`}
          </p>
        )}
        {visibles.map((s) => (
          <Solicitud key={`${s.id}-${s.updated_at}`} s={s} onGuardada={reemplazar} />
        ))}
      </div>
    </div>
  );
};

export default AdminSolicitudes;
