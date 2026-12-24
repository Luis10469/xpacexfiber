import { useMemo, useState } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import useDatos from '../../../shared/hooks/useDatos.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import Buscador from '../../../shared/components/UI/Buscador.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import Modal from '../../../shared/components/UI/Modal.jsx';
import { fechaConHora } from '../../../shared/utils/formato.js';
import { normalizar, plural } from '../../../shared/utils/texto.js';
import NuevoAvisoModal from '../components/NuevoAvisoModal.jsx';
import TipoAviso from '../components/TipoAviso.jsx';

const destinatarios = (n) =>
  n.destinatario_tipo === 'todos' ? 'Para todos' : `Para ${plural(Number(n.destinatarios_count), 'persona', 'personas')}`;

// Con espacios que no se cortan, para que "1 de 12" no quede en dos renglones.
const leidos = (n) => `Leído por\u00a0${Number(n.leidos_count) || 0}\u00a0de\u00a0${Number(n.destinatarios_count) || 0}`;

const Detalle = ({ aviso, onCerrar }) => {
  if (!aviso) return null;
  return (
    <Modal abierto onCerrar={onCerrar} titulo={aviso.titulo} pie={<Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton>}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-suave mb-5">
        <TipoAviso tipo={aviso.tipo} />
        <span>{fechaConHora(aviso.fecha_publicacion)}</span>
        {aviso.emisor_nombre && <span>{aviso.emisor_nombre}</span>}
      </div>
      <p className="whitespace-pre-line leading-relaxed break-words">{aviso.contenido}</p>
      <p className="mt-6 pt-4 border-t border-linea text-sm text-suave">{destinatarios(aviso)} · {leidos(aviso)}</p>
    </Modal>
  );
};

/** Avisos que la empresa les envía a las personas dentro de la app. */
const Avisos = () => {
  const { datos, error, recargar } = useDatos('/noticias');
  const [busqueda, setBusqueda] = useState('');
  const [abierto, setAbierto] = useState(null);
  const [creando, setCreando] = useState(false);

  const avisos = datos?.noticias;
  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return (avisos || []).filter((a) => !q || normalizar(`${a.titulo} ${a.contenido}`).includes(q));
  }, [avisos, busqueda]);

  const alEnviar = () => {
    setCreando(false);
    recargar();
  };

  return (
    <div>
      <EncabezadoPagina titulo="Avisos" descripcion="Mensajes que les llegan a las personas dentro de la app: cortes, noticias y promociones.">
        <Boton onClick={() => setCreando(true)}>
          <Plus size={16} /> Nuevo aviso
        </Boton>
      </EncabezadoPagina>

      {error && <ErrorCarga mensaje="No se pudieron cargar los avisos." onReintentar={recargar} />}
      {!avisos && !error && <div className="h-72 rounded-xl bg-superficie border border-linea animate-pulse" />}

      {avisos?.length === 0 && (
        <div className="bg-superficie border border-linea rounded-xl px-6 py-10 text-center">
          <p className="font-semibold">Todavía no has enviado avisos.</p>
          <p className="text-suave text-sm mt-1">Úsalos para contar un mantenimiento antes de que la gente llame.</p>
        </div>
      )}

      {avisos?.length > 0 && (
        <>
          <Buscador etiqueta="Buscar aviso" placeholder="Título o contenido" valor={busqueda} onCambiar={setBusqueda} />
          {visibles.length === 0 ? (
            <p className="text-suave py-8 text-center">Ningún aviso coincide con "{busqueda}".</p>
          ) : (
            <ul className="bg-superficie border border-linea rounded-xl divide-y divide-linea overflow-hidden">
              {visibles.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => setAbierto(a)}
                    className="w-full text-left px-5 py-4 hover:bg-fondo transition-colors flex items-center gap-4"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-3">
                        <span className="font-semibold truncate">{a.titulo}</span>
                        <TipoAviso tipo={a.tipo} />
                      </span>
                      <span className="block text-sm text-suave truncate mt-0.5">{a.contenido}</span>
                      <span className="block text-xs text-tenue mt-1.5">
                        {fechaConHora(a.fecha_publicacion)} · {destinatarios(a)} · {leidos(a)}
                      </span>
                    </span>
                    <ChevronRight size={18} className="hidden md:block shrink-0 text-tenue" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Detalle aviso={abierto} onCerrar={() => setAbierto(null)} />
      <NuevoAvisoModal abierto={creando} onCerrar={() => setCreando(false)} onEnviado={alEnviar} />
    </div>
  );
};

export default Avisos;
