import { useState } from 'react';

const PRIMERAS = 8;

/** Una barra por fila con su valor escrito al lado. `datos`: [{ nombre, total }]. */
const ListaBarras = ({ titulo, nota, datos, vacia }) => {
  const [todas, setTodas] = useState(false);
  const maximo = Math.max(1, ...datos.map((d) => d.total));

  return (
    <section className="bg-superficie border border-linea rounded-xl p-5 min-w-0">
      <h3 className="font-semibold">{titulo}</h3>
      <p className="text-sm text-suave mt-0.5">{nota}</p>
      {datos.every((d) => !d.total) ? (
        <p className="text-sm text-suave py-8 text-center">{vacia}</p>
      ) : (
        <ul className="mt-5 space-y-3.5">
          {(todas ? datos : datos.slice(0, PRIMERAS)).map((d) => (
            <li key={d.nombre}>
              <p className="flex justify-between gap-4 text-sm">
                <span className="min-w-0 truncate">{d.nombre}</span>
                <span className="font-semibold tabular-nums">{d.total}</span>
              </p>
              <span className="block h-2 mt-1.5 rounded-r bg-grafica" style={{ width: `${(d.total / maximo) * 100}%` }} />
            </li>
          ))}
        </ul>
      )}
      {datos.length > PRIMERAS && (
        <button
          type="button"
          onClick={() => setTodas((v) => !v)}
          className="mt-5 text-sm font-semibold text-acento hover:text-acento-fuerte transition-colors"
        >
          {todas ? 'Ver menos' : `Ver las ${datos.length}`}
        </button>
      )}
    </section>
  );
};

export default ListaBarras;
