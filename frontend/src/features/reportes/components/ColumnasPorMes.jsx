import { useState } from 'react';
import { mesCorto, periodoDe } from '../../../shared/utils/fechas.js';
import { escalaLimpia } from '../utils/escala.js';
import Grafica from './Grafica.jsx';

const ALTO = 180;
const ALTO_ETIQUETA = 16;

/** Una columna por mes. `datos`: [{ periodo: '2026-12', total }]. */
const ColumnasPorMes = ({ titulo, nota, unidad, datos, formato, formatoEje, vacia }) => {
  const [activa, setActiva] = useState(null);
  const marcas = escalaLimpia(Math.max(0, ...datos.map((d) => d.total)));
  const tope = marcas.at(-1) || 1;
  const alto = (valor) => `${(valor / tope) * 100}%`;

  const elegida = activa === null ? null : datos[activa];
  // Centro de la columna elegida. El globo se corre en la misma proporción,
  // así en los bordes no se sale de la gráfica.
  const x = activa === null ? 0 : ((activa + 0.5) / datos.length) * 100;

  return (
    <Grafica
      titulo={titulo}
      nota={nota}
      cabeceras={['Mes', unidad]}
      filas={datos.map((d) => [periodoDe(d.periodo), formato(d.total)])}
      vacia={datos.every((d) => !d.total) && vacia}
    >
      <div className="mt-12 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 text-xs text-tenue">
        <div
          className="flex flex-col-reverse justify-between text-right whitespace-nowrap"
          style={{ height: ALTO + ALTO_ETIQUETA, marginBlock: -ALTO_ETIQUETA / 2, lineHeight: `${ALTO_ETIQUETA}px` }}
          aria-hidden="true"
        >
          {marcas.map((m) => <span key={m}>{formatoEje(m)}</span>)}
        </div>

        <div className="relative" style={{ height: ALTO }}>
          {marcas.map((m) => <span key={m} className="absolute inset-x-0 border-t border-linea" style={{ bottom: alto(m) }} />)}
          <ol className="absolute inset-0 flex">
            {datos.map((d, i) => (
              <li
                key={d.periodo}
                tabIndex={0}
                aria-label={`${periodoDe(d.periodo)}: ${formato(d.total)}`}
                onPointerEnter={() => setActiva(i)}
                onPointerLeave={() => setActiva(null)}
                onFocus={() => setActiva(i)}
                onBlur={() => setActiva(null)}
                onClick={() => setActiva(i)}
                className="flex-1 flex items-end justify-center px-px focus:outline-none focus-visible:ring-2 focus-visible:ring-acento rounded-t"
              >
                <span
                  className={`w-full max-w-6 rounded-t bg-grafica transition-opacity ${activa !== null && activa !== i ? 'opacity-50' : ''}`}
                  style={{ height: alto(d.total) }}
                />
              </li>
            ))}
          </ol>
          {elegida && (
            <div
              className="absolute z-10 pointer-events-none whitespace-nowrap bg-superficie border border-linea rounded-lg px-3 py-2"
              style={{ left: `${x}%`, transform: `translateX(-${x}%)`, bottom: `calc(${alto(elegida.total)} + 8px)` }}
              aria-hidden="true"
            >
              <p className="text-sm font-semibold text-texto">{formato(elegida.total)}</p>
              <p className="text-suave">{periodoDe(elegida.periodo)}</p>
            </div>
          )}
        </div>

        <span />
        <div className="flex mt-2" aria-hidden="true">
          {datos.map((d, i) => (
            <span
              key={d.periodo}
              // Con un año completo, en celular se rotula un mes sí y uno no.
              className={`flex-1 text-center ${datos.length > 6 && (datos.length - 1 - i) % 2 ? 'invisible sm:visible' : ''}`}
            >
              {mesCorto(d.periodo)}
            </span>
          ))}
        </div>
      </div>
    </Grafica>
  );
};

export default ColumnasPorMes;
