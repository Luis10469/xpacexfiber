import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MapPin, Search } from 'lucide-react';
import api from '../../../shared/services/api.js';

// Compara sin mayúsculas ni tildes: "San Jose" encuentra "San José".
const normalizar = (texto = '') =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const Cobertura = () => {
  const location = useLocation();
  const [busqueda, setBusqueda] = useState(location.state?.busqueda || '');
  const [zonas, setZonas] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api
      .get('/zonas/public')
      .then(({ data }) => setZonas(data))
      .catch(() => setError(true));
  }, []);

  const termino = normalizar(busqueda);
  const resultado = useMemo(() => {
    if (!zonas) return [];
    if (!termino) return zonas;
    return zonas.filter(
      (z) => normalizar(z.nombre).includes(termino) || normalizar(z.descripcion || '').includes(termino)
    );
  }, [zonas, termino]);

  return (
    <div className="max-w-3xl mx-auto px-5 py-14 md:py-20">
      <h1 className="font-titulo text-4xl md:text-5xl">Cobertura</h1>
      <p className="text-suave mt-3 mb-8 max-w-xl leading-relaxed">
        Escribe tu barrio o sector. Si aparece en la lista, ya podemos instalarte.
      </p>

      <div className="relative">
        <label htmlFor="buscar-zona" className="sr-only">Barrio o sector</label>
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-tenue pointer-events-none" />
        <input
          id="buscar-zona"
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Barrio o sector"
          autoFocus={!busqueda}
          className="w-full bg-superficie border border-linea rounded-full pl-11 pr-4 py-3 text-texto placeholder:text-tenue focus:outline-none focus:border-acento transition-colors"
        />
      </div>

      <div className="mt-10" aria-live="polite">
        {error && (
          <p className="text-suave">No pudimos cargar las zonas. Intenta de nuevo en un momento.</p>
        )}

        {!error && zonas === null && (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 rounded-lg bg-superficie border border-linea animate-pulse" />
            ))}
          </div>
        )}

        {!error && zonas?.length === 0 && (
          <div className="border-t border-linea pt-6">
            <p className="font-semibold">Estamos publicando las zonas donde llegamos.</p>
            <p className="text-suave mt-1">
              Mientras tanto,{' '}
              <Link to="/contacto" className="text-acento font-semibold hover:text-acento-fuerte">
                escríbenos con tu dirección
              </Link>{' '}
              y te confirmamos si hay servicio.
            </p>
          </div>
        )}

        {!error && zonas?.length > 0 && resultado.length === 0 && (
          <div className="border-t border-linea pt-6">
            <p className="font-semibold">Todavía no llegamos a «{busqueda.trim()}».</p>
            <p className="text-suave mt-1">
              Puede que estemos cerca.{' '}
              <Link to="/contacto" className="text-acento font-semibold hover:text-acento-fuerte">
                Déjanos tu dirección
              </Link>{' '}
              y te avisamos cuando haya servicio.
            </p>
          </div>
        )}

        {resultado.length > 0 && (
          <>
            <p className="text-sm text-tenue mb-3">
              {termino
                ? `${resultado.length} ${resultado.length === 1 ? 'zona coincide' : 'zonas coinciden'}`
                : `${resultado.length} ${resultado.length === 1 ? 'zona con servicio' : 'zonas con servicio'}`}
            </p>
            <ul className="border-t border-linea">
              {resultado.map((zona) => (
                <li key={zona.id} className="flex items-start gap-4 py-4 border-b border-linea">
                  <MapPin size={18} className="text-acento mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{zona.nombre}</p>
                    {zona.descripcion && <p className="text-sm text-suave mt-0.5">{zona.descripcion}</p>}
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-2">
                    <span className="text-xs font-semibold text-exito bg-exito-suave px-2.5 py-1 rounded-full">
                      Con servicio
                    </span>
                    <Link
                      to="/solicitar"
                      state={{ zona_id: zona.id }}
                      className="text-sm font-semibold text-acento hover:text-acento-fuerte"
                    >
                      Pedir instalación
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
            <Link
              to="/planes"
              className="inline-block mt-8 bg-acento text-sobre-acento hover:bg-acento-fuerte font-semibold px-5 py-2.5 rounded-full transition-colors"
            >
              Ver planes
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default Cobertura;
