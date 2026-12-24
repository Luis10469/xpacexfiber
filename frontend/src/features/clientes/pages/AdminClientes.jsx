import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import api from '../../../shared/services/api.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import Buscador from '../../../shared/components/UI/Buscador.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import Pestanas from '../../../shared/components/UI/Pestanas.jsx';
import { normalizar } from '../../../shared/utils/texto.js';
import EstadoCliente from '../components/EstadoCliente.jsx';
import ClienteFicha from '../components/ClienteFicha.jsx';
import NuevoClienteModal from '../components/NuevoClienteModal.jsx';
import { estadoServicio } from '../utils/estadoServicio.js';

const PESTANAS = [
  { id: 'activo', texto: 'Activos' },
  { id: 'suspendido', texto: 'Suspendidos' },
  { id: 'cancelado', texto: 'Cancelados' },
  { id: 'sin-plan', texto: 'Sin plan' },
  { id: 'todos', texto: 'Todos' },
];

const VACIO = {
  activo: 'No hay clientes activos.',
  suspendido: 'No hay clientes suspendidos.',
  cancelado: 'No hay clientes cancelados.',
  'sin-plan': 'Nadie espera plan. Aquí aparece quien crea su cuenta en el sitio.',
};

const columnas = 'md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.6fr)_104px_20px]';

const Clientes = () => {
  const [clientes, setClientes] = useState(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [planes, setPlanes] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [pestana, setPestana] = useState('activo');
  const [busqueda, setBusqueda] = useState('');
  const [seleccionado, setSeleccionado] = useState(null);
  // /admin/clientes?cuenta=12 abre "Nuevo cliente" con esa cuenta elegida.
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

  const grupos = useMemo(() => {
    const g = { activo: [], suspendido: [], cancelado: [], 'sin-plan': [], todos: clientes || [] };
    clientes?.forEach((c) => g[estadoServicio(c)]?.push(c));
    return g;
  }, [clientes]);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return grupos[pestana].filter(
      (c) => !q || normalizar(`${c.nombre} ${c.correo} ${c.telefono} ${c.direccion} ${c.nombre_zona} ${c.codigo_contrato}`).includes(q)
    );
  }, [grupos, pestana, busqueda]);

  // A quien no tiene plan se le asigna; a los demás se les abre la ficha.
  const abrir = (cliente) => {
    if (cliente.plan_id) {
      setSeleccionado(cliente);
      return;
    }
    setParametros({ cuenta: String(cliente.usuario_id) }, { replace: true });
    setCreando(true);
  };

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

      {errorCarga && <ErrorCarga mensaje="No se pudieron cargar los clientes." onReintentar={cargar} />}

      {!errorCarga && clientes === null && <div className="h-72 rounded-xl bg-superficie border border-linea animate-pulse" />}

      {clientes?.length === 0 && (
        <div className="bg-superficie border border-linea rounded-xl px-6 py-10 text-center">
          <p className="font-semibold">Todavía no hay clientes.</p>
          <p className="text-suave text-sm mt-1">Cuando instales el primer servicio, regístralo con "Nuevo cliente".</p>
        </div>
      )}

      {clientes?.length > 0 && (
        <>
          <Pestanas
            activa={pestana}
            onCambiar={setPestana}
            opciones={PESTANAS.map((p) => ({ ...p, cuantos: grupos[p.id].length }))}
          />
          <Buscador etiqueta="Buscar cliente" placeholder="Nombre, teléfono, dirección o contrato" valor={busqueda} onCambiar={setBusqueda} />

          {visibles.length === 0 ? (
            <p className="text-suave py-8 text-center">
              {busqueda ? `Ningún cliente coincide con "${busqueda}".` : VACIO[pestana]}
            </p>
          ) : (
            <div className="bg-superficie border border-linea rounded-xl overflow-hidden">
              <div className={`hidden md:grid ${columnas} gap-4 px-5 py-3 border-b border-linea text-xs font-semibold uppercase tracking-[0.08em] text-tenue`}>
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
                      onClick={() => abrir(c)}
                      className={`w-full text-left px-5 py-4 hover:bg-fondo transition-colors grid grid-cols-[minmax(0,1fr)_auto] ${columnas} gap-x-4 gap-y-1 items-center`}
                    >
                      <span className="min-w-0">
                        <span className="block font-semibold truncate">{c.nombre}</span>
                        <span className="block text-sm text-suave truncate">{c.telefono || c.correo}</span>
                      </span>
                      <span className="md:hidden justify-self-end"><EstadoCliente estado={estadoServicio(c)} /></span>
                      <span className="text-sm min-w-0 truncate col-span-2 md:col-span-1">
                        {c.nombre_plan || <span className="text-acento font-semibold">Asignar plan</span>}
                      </span>
                      <span className="text-sm text-suave min-w-0 truncate col-span-2 md:col-span-1">
                        {[c.nombre_zona, c.direccion].filter(Boolean).join(' · ') || <span className="text-tenue">Sin dirección</span>}
                      </span>
                      <span className="hidden md:block"><EstadoCliente estado={estadoServicio(c)} /></span>
                      <ChevronRight size={18} className="hidden md:block text-tenue" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <ClienteFicha cliente={seleccionado} planes={planes} zonas={zonas} onCerrar={() => setSeleccionado(null)} onGuardado={alGuardar} />
      <NuevoClienteModal abierto={creando} cuentaInicial={cuentaInicial} planes={planes} zonas={zonas} onCerrar={cerrarNuevo} onCreado={alGuardar} />
    </div>
  );
};

export default Clientes;
