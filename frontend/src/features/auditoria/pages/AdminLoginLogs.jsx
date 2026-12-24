import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import useDatos from '../../../shared/hooks/useDatos.js';
import useDemora from '../../../shared/hooks/useDemora.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import Buscador from '../../../shared/components/UI/Buscador.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import Pestanas from '../../../shared/components/UI/Pestanas.jsx';
import { fechaConHora } from '../../../shared/utils/formato.js';
import { describirNavegador } from '../utils/navegador.js';

// El servidor entrega de a 50, del más nuevo al más viejo.
const POR_PAGINA = 50;

const PESTANAS = [
  { id: 'todos', texto: 'Todos' },
  { id: 'exitosos', texto: 'Entraron' },
  { id: 'fallidos', texto: 'No pudieron entrar' },
];

const RESULTADOS = {
  Exitoso: { texto: 'Entró', clase: 'bg-exito-suave text-exito' },
  'Contraseña incorrecta': { texto: 'Contraseña incorrecta', clase: 'bg-peligro-suave text-peligro' },
  'Usuario no encontrado': { texto: 'Sin cuenta activa', clase: 'bg-fondo text-suave border border-linea' },
  'Cuenta bloqueada': { texto: 'Bloqueada 15 min', clase: 'bg-aviso-suave text-aviso' },
};

const Resultado = ({ estado }) => {
  const r = RESULTADOS[estado] || { texto: estado, clase: 'bg-fondo text-suave' };
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${r.clase}`}>{r.texto}</span>;
};

const columnas = 'md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_168px]';

/** Quién ha entrado al sistema y quién lo intentó sin lograrlo. */
const IngresosAlSistema = () => {
  const [pestana, setPestana] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const buscar = useDemora(busqueda.trim());

  const filtros = new URLSearchParams();
  if (buscar) filtros.set('buscar', buscar);
  if (pestana !== 'todos') filtros.set('resultado', pestana);
  const { datos, error, cargando, recargar } = useDatos(`/login-logs?${filtros}`);

  // Lo que se va agregando con "Ver más"; se descarta al cambiar la búsqueda.
  const [siguientes, setSiguientes] = useState([]);
  const [trayendo, setTrayendo] = useState(false);
  const primera = useRef(null);
  primera.current = datos;
  useEffect(() => setSiguientes([]), [datos]);

  const paginas = [datos || [], ...siguientes];
  const registros = paginas.flat();
  const hayMas = paginas.at(-1).length === POR_PAGINA;

  const verMas = async () => {
    const desde = datos;
    setTrayendo(true);
    try {
      const params = { ...Object.fromEntries(filtros), antes: registros.at(-1).id };
      const { data } = await api.get('/login-logs', { params });
      if (primera.current === desde) setSiguientes((s) => [...s, data]);
    } catch {
      toast.error('No se pudieron cargar más ingresos.');
    } finally {
      setTrayendo(false);
    }
  };

  return (
    <div>
      <EncabezadoPagina
        titulo="Ingresos al sistema"
        descripcion="Quién entró, desde dónde y qué intentos fallaron. Muchos fallos seguidos de la misma IP suelen ser alguien adivinando contraseñas."
      />

      <Pestanas opciones={PESTANAS} activa={pestana} onCambiar={setPestana} />
      <Buscador etiqueta="Buscar ingreso" placeholder="Correo o dirección IP" valor={busqueda} onCambiar={setBusqueda} />

      {error && <ErrorCarga mensaje="No se pudieron cargar los ingresos." onReintentar={recargar} />}
      {!datos && !error && <div className="h-72 rounded-xl bg-superficie border border-linea animate-pulse" />}

      {datos?.length === 0 && (
        <p className="text-suave py-8 text-center">
          {buscar ? `Ningún ingreso coincide con "${buscar}".` : 'No hay ingresos registrados aquí.'}
        </p>
      )}

      {registros.length > 0 && (
        <div className={cargando ? 'opacity-60 transition-opacity' : 'transition-opacity'} aria-busy={cargando}>
          <div className="bg-superficie border border-linea rounded-xl overflow-hidden">
            <div className={`hidden md:grid ${columnas} gap-4 px-5 py-3 border-b border-linea text-xs font-semibold uppercase tracking-[0.08em] text-tenue`}>
              <span>Correo</span>
              <span>Navegador</span>
              <span>Dirección IP</span>
              <span>Cuándo</span>
              <span>Resultado</span>
            </div>
            <ul className="divide-y divide-linea">
              {registros.map((r) => (
                <li key={r.id} className={`px-5 py-3.5 text-sm grid grid-cols-[minmax(0,1fr)_auto] ${columnas} gap-x-4 gap-y-1 items-center`}>
                  <span className="font-semibold truncate">{r.correo || <span className="text-tenue font-normal">Sin correo</span>}</span>
                  <span className="md:hidden justify-self-end"><Resultado estado={r.estado} /></span>
                  <span className="text-suave truncate" title={r.navegador || undefined}>{describirNavegador(r.navegador)}</span>
                  <span className="text-suave truncate justify-self-end md:justify-self-start" title={r.ip || undefined}>{r.ip || 'Sin dato'}</span>
                  <span className="text-tenue md:text-suave col-span-2 md:col-span-1">{fechaConHora(r.fecha)}</span>
                  <span className="hidden md:block"><Resultado estado={r.estado} /></span>
                </li>
              ))}
            </ul>
          </div>
          {hayMas && (
            <div className="mt-4 text-center">
              <Boton variante="secundario" onClick={verMas} cargando={trayendo} textoCargando="Cargando…">Ver más</Boton>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default IngresosAlSistema;
