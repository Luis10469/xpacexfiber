import { useMemo, useState } from 'react';
import Buscador from '../../../shared/components/UI/Buscador.jsx';
import { normalizar, plural } from '../../../shared/utils/texto.js';

/** Lista con casillas para escoger a quién le llega el aviso. `elegidas` son los ids. */
const ElegirPersonas = ({ personas, elegidas, onCambiar }) => {
  const [busqueda, setBusqueda] = useState('');

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return personas.filter((p) => !q || normalizar(`${p.nombre} ${p.correo} ${p.telefono}`).includes(q));
  }, [personas, busqueda]);

  const alternar = (id) => onCambiar(elegidas.includes(id) ? elegidas.filter((e) => e !== id) : [...elegidas, id]);
  const todas = visibles.length > 0 && visibles.every((p) => elegidas.includes(p.id));
  const alternarVisibles = () => {
    const ids = visibles.map((p) => p.id);
    onCambiar(todas ? elegidas.filter((e) => !ids.includes(e)) : [...new Set([...elegidas, ...ids])]);
  };

  return (
    <div>
      <Buscador className="" etiqueta="Buscar persona" placeholder="Nombre, correo o teléfono" valor={busqueda} onCambiar={setBusqueda} />
      <div className="flex items-center justify-between gap-4 text-sm py-2.5">
        <span className="text-suave">{plural(elegidas.length, 'persona elegida', 'personas elegidas')}</span>
        {visibles.length > 0 && (
          <button type="button" onClick={alternarVisibles} className="font-semibold text-acento hover:text-acento-fuerte">
            {todas ? 'Quitar todas' : busqueda.trim() ? 'Elegir las encontradas' : 'Elegir todas'}
          </button>
        )}
      </div>
      {visibles.length === 0 ? (
        <p className="text-sm text-suave py-4">Nadie coincide con la búsqueda.</p>
      ) : (
        <ul className="border border-linea rounded-lg divide-y divide-linea max-h-56 overflow-y-auto">
          {visibles.map((p) => (
            <li key={p.id}>
              <label className="flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-fondo transition-colors">
                <input
                  type="checkbox"
                  checked={elegidas.includes(p.id)}
                  onChange={() => alternar(p.id)}
                  className="w-4 h-4 shrink-0 accent-[var(--acento)]"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold truncate">{p.nombre}</span>
                  <span className="block text-xs text-suave truncate">{p.correo}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ElegirPersonas;
