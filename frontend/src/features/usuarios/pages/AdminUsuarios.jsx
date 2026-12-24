import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import api from '../../../shared/services/api.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import NuevaCuentaModal from '../components/NuevaCuentaModal.jsx';
import CuentaFicha from '../components/CuentaFicha.jsx';
import { ROLES } from '../components/roles.js';
import Pestanas from '../../../shared/components/UI/Pestanas.jsx';
import Buscador from '../../../shared/components/UI/Buscador.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import { normalizar } from '../../../shared/utils/texto.js';

const esperaPlan = (u) => u.rol === 'cliente' && !u.tiene_plan && u.estado;

const PESTANAS = [
  { id: 'todas', texto: 'Todas', incluye: () => true },
  { id: 'equipo', texto: 'Equipo', incluye: (u) => u.rol !== 'cliente' },
  { id: 'clientes', texto: 'Clientes', incluye: (u) => u.rol === 'cliente' },
  { id: 'sin-plan', texto: 'Sin plan', incluye: esperaPlan },
  { id: 'desactivadas', texto: 'Desactivadas', incluye: (u) => !u.estado },
];

const EstadoCuenta = ({ cuenta }) => {
  const [texto, clase] = !cuenta.estado
    ? ['Desactivada', 'bg-fondo text-tenue border border-linea']
    : esperaPlan(cuenta)
      ? ['Sin plan', 'bg-aviso-suave text-aviso']
      : ['Activa', 'bg-exito-suave text-exito'];
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${clase}`}>{texto}</span>;
};

const columnas = 'md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_120px_104px_20px]';

const Usuarios = () => {
  const { user } = useAuth();
  const [cuentas, setCuentas] = useState(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [pestana, setPestana] = useState('todas');
  const [busqueda, setBusqueda] = useState('');
  const [seleccionada, setSeleccionada] = useState(null);
  const [creando, setCreando] = useState(false);

  const cargar = useCallback(() => {
    setErrorCarga(false);
    api.get('/usuarios').then(({ data }) => setCuentas(data)).catch(() => setErrorCarga(true));
  }, []);

  useEffect(cargar, [cargar]);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    const { incluye } = PESTANAS.find((p) => p.id === pestana);
    return (cuentas || []).filter((u) => incluye(u) && (!q || normalizar(`${u.nombre} ${u.correo} ${u.telefono}`).includes(q)));
  }, [cuentas, pestana, busqueda]);

  const alGuardar = () => {
    setSeleccionada(null);
    setCreando(false);
    cargar();
  };

  return (
    <div>
      <EncabezadoPagina titulo="Usuarios" descripcion="Las cuentas que pueden entrar al sistema: tu equipo y los clientes.">
        <Boton onClick={() => setCreando(true)}>
          <Plus size={16} /> Nueva cuenta
        </Boton>
      </EncabezadoPagina>

      {errorCarga && <ErrorCarga mensaje="No se pudieron cargar las cuentas." onReintentar={cargar} />}

      {!errorCarga && cuentas === null && <div className="h-72 rounded-xl bg-superficie border border-linea animate-pulse" />}

      {cuentas && (
        <>
          <Pestanas
            activa={pestana}
            onCambiar={setPestana}
            opciones={PESTANAS.map((p) => ({ id: p.id, texto: p.texto, cuantos: cuentas.filter(p.incluye).length }))}
          />
          <Buscador etiqueta="Buscar cuenta" placeholder="Nombre, correo o teléfono" valor={busqueda} onCambiar={setBusqueda} />

          {visibles.length === 0 ? (
            <p className="text-suave py-8 text-center">
              {busqueda ? `Ninguna cuenta coincide con "${busqueda}".` : 'No hay cuentas en este grupo.'}
            </p>
          ) : (
            <div className="bg-superficie border border-linea rounded-xl overflow-hidden">
              <div className={`hidden md:grid ${columnas} gap-4 px-5 py-3 border-b border-linea text-xs font-semibold uppercase tracking-[0.08em] text-tenue`}>
                <span>Persona</span>
                <span>Teléfono</span>
                <span>Rol</span>
                <span>Estado</span>
                <span />
              </div>
              <ul className="divide-y divide-linea">
                {visibles.map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => setSeleccionada(u)}
                      className={`w-full text-left px-5 py-4 hover:bg-fondo transition-colors grid grid-cols-[minmax(0,1fr)_auto] ${columnas} gap-x-4 gap-y-1 items-center`}
                    >
                      <span className="min-w-0">
                        <span className="block font-semibold truncate">
                          {u.nombre}
                          {u.id === user?.id && <span className="text-tenue font-normal"> (tú)</span>}
                        </span>
                        <span className="block text-sm text-suave truncate">{u.correo}</span>
                      </span>
                      <span className="md:hidden justify-self-end"><EstadoCuenta cuenta={u} /></span>
                      <span className="hidden md:block text-sm text-suave truncate">{u.telefono || <span className="text-tenue">Sin teléfono</span>}</span>
                      <span className="text-sm col-span-2 md:col-span-1">{ROLES[u.rol]?.texto || u.rol}</span>
                      <span className="hidden md:block"><EstadoCuenta cuenta={u} /></span>
                      <ChevronRight size={18} className="hidden md:block text-tenue" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <NuevaCuentaModal abierto={creando} onCerrar={() => setCreando(false)} onCreada={alGuardar} />
      <CuentaFicha cuenta={seleccionada} esPropia={seleccionada?.id === user?.id} onCerrar={() => setSeleccionada(null)} onGuardada={alGuardar} />
    </div>
  );
};

export default Usuarios;
