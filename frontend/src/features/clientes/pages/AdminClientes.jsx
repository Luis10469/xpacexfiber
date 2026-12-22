import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronRight, Plus, Search } from 'lucide-react';
import api from '../../../shared/services/api.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import EstadoCliente from '../components/EstadoCliente.jsx';
import ClienteFicha from '../components/ClienteFicha.jsx';
import NuevoClienteModal from '../components/NuevoClienteModal.jsx';

const PESTANAS = [
  { id: 'todos', texto: 'Todos' },
  { id: 'activo', texto: 'Activos' },
  { id: 'suspendido', texto: 'Suspendidos' },
  { id: 'cancelado', texto: 'Cancelados' },
];

const normalizar = (t) =>
  (t || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const Clientes = () => {
  const [clientes, setClientes] = useState(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [planes, setPlanes] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [pestana, setPestana] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [seleccionado, setSeleccionado] = useState(null);
  // /admin/clientes?cuenta=12 abre "Nuevo cliente" con esa cuenta elegida (viene de Usuarios).
  const [parametros, setParametros] = useSearchParams();
  const cuentaInicial = parametros.get('cuenta') || '';
  const [creando, setCreando] = useState(Boolean(cuentaInicial));

  const cerrarNuevo = () => {
    setCreando(false);
    if (cuentaInicial) setParametros({}, { replace: true });
  };

  const cargar = useCallback(() => {
    setErrorCarga(false);
    api
      .get('/clientes')
      .then(({ data }) => setClientes(data))
      .catch(() => setErrorCarga(true));
  }, []);

  useEffect(() => {
    cargar();
    api.get('/planes').then(({ data }) => setPlanes(data)).catch(() => {});
    api.get('/zonas').then(({ data }) => setZonas(data)).catch(() => {});
  }, [cargar]);

  const conteo = useMemo(() => {
    const c = { todos: clientes?.length ?? 0, activo: 0, suspendido: 0, cancelado: 0 };
    clientes?.forEach((x) => {
      if (c[x.estado] !== undefined) c[x.estado] += 1;
    });
    return c;
  }, [clientes]);

  const visibles = useMemo(() => {
    if (!clientes) return null;
    const q = normalizar(busqueda.trim());
    return clientes.filter(
      (c) =>
        (pestana === 'todos' || c.estado === pestana) &&
        (!q ||
          normalizar(`${c.nombre} ${c.correo} ${c.telefono} ${c.direccion} ${c.nombre_zona} ${c.codigo_contrato}`).includes(q))
    );
  }, [clientes, pestana, busqueda]);

  const alGuardar = () => {
    setSeleccionado(null);
    cerrarNuevo();
    cargar();
  };

  return (
    <div>
      <EncabezadoPagina titulo="Clientes" descripcion="Las personas y negocios con servicio. Toca un cliente para ver o cambiar sus datos.">
        <Boton onClick={() => setCreando(true)}>
          <Plus size={16} /> Nuevo cliente
        </Boton>
      </EncabezadoPagina>

      {errorCarga && (
        <div className="text-sm mb-6">
          <p className="text-peligro">No se pudieron cargar los clientes.</p>
          <Boton variante="secundario" tamano="sm" className="mt-3" onClick={cargar}>Reintentar</Boton>
        </div>
      )}

      {clientes?.length > 0 && (
        <>
          <div className="flex gap-1 overflow-x-auto border-b border-linea mb-4" role="tablist">
            {PESTANAS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={pestana === p.id}
                onClick={() => setPestana(p.id)}
                className={`px-3 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${
                  pestana === p.id ? 'border-acento text-texto font-semibold' : 'border-transparent text-suave hover:text-texto'
                }`}
              >
                {p.texto} <span className="text-tenue font-normal">{conteo[p.id]}</span>
              </button>
            ))}
          </div>
          <label className="relative block sm:w-96 mb-4">
            <span className="sr-only">Buscar cliente</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-tenue" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Nombre, teléfono, dirección o contrato"
              className="w-full bg-superficie border border-linea rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-tenue focus:outline-none focus:border-acento"
            />
          </label>
        </>
      )}

      {!errorCarga && clientes === null && <div className="h-72 rounded-xl bg-superficie border border-linea animate-pulse" />}

      {clientes?.length === 0 && (
        <div className="bg-superficie border border-linea rounded-xl px-6 py-10 text-center">
          <p className="font-semibold">Todavía no hay clientes.</p>
          <p className="text-suave text-sm mt-1">Cuando instales el primer servicio, regístralo con "Nuevo cliente".</p>
        </div>
      )}

      {visibles?.length === 0 && clientes?.length > 0 && (
        <p className="text-suave py-8 text-center">
          {busqueda ? `Ningún cliente coincide con "${busqueda}".` : 'No hay clientes en este estado.'}
        </p>
      )}

      {visibles?.length > 0 && (
        <div className="bg-superficie border border-linea rounded-xl overflow-hidden">
          <div className="hidden md:grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.6fr)_104px_20px] gap-4 px-5 py-3 border-b border-linea text-xs font-semibold uppercase tracking-[0.08em] text-tenue">
            <span>Cliente</span>
            <span>Plan</span>
            <span>Dirección</span>
            <span>Estado</span>
            <span />
          </div>
          <ul className="divide-y divide-linea">
            {visibles.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setSeleccionado(c)}
                  className="w-full text-left px-5 py-4 hover:bg-fondo transition-colors grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.6fr)_104px_20px] gap-x-4 gap-y-1 items-center"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold truncate">{c.nombre}</span>
                    <span className="block text-sm text-suave truncate">{c.telefono || c.correo}</span>
                  </span>
                  <span className="md:hidden justify-self-end"><EstadoCliente estado={c.estado} /></span>
                  <span className="text-sm min-w-0 truncate col-span-2 md:col-span-1">
                    {c.nombre_plan || <span className="text-tenue">Sin plan</span>}
                  </span>
                  <span className="text-sm text-suave min-w-0 truncate col-span-2 md:col-span-1">
                    {[c.nombre_zona, c.direccion].filter(Boolean).join(' · ') || <span className="text-tenue">Sin dirección</span>}
                  </span>
                  <span className="hidden md:block"><EstadoCliente estado={c.estado} /></span>
                  <ChevronRight size={18} className="hidden md:block text-tenue" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ClienteFicha cliente={seleccionado} planes={planes} zonas={zonas} onCerrar={() => setSeleccionado(null)} onGuardado={alGuardar} />
      <NuevoClienteModal abierto={creando} cuentaInicial={cuentaInicial} planes={planes} zonas={zonas} onCerrar={cerrarNuevo} onCreado={alGuardar} />
    </div>
  );
};

export default Clientes;
