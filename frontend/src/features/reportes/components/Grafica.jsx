import { useState } from 'react';

const Tabla = ({ cabeceras, filas }) => (
  <table className="w-full text-sm mt-5">
    <thead>
      <tr className="border-b border-linea text-left text-suave">
        <th className="font-normal pb-2">{cabeceras[0]}</th>
        <th className="font-normal pb-2 text-right">{cabeceras[1]}</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-linea">
      {filas.map(([nombre, valor]) => (
        <tr key={nombre}>
          <td className="py-2">{nombre}</td>
          <td className="py-2 text-right font-semibold tabular-nums">{valor}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

/** Tarjeta de una gráfica. Los mismos datos se pueden ver como tabla. */
const Grafica = ({ titulo, nota, cabeceras, filas, vacia, children }) => {
  const [enTabla, setEnTabla] = useState(false);
  return (
    <figure className="bg-superficie border border-linea rounded-xl p-5 min-w-0">
      <figcaption className="flex items-start justify-between gap-4">
        <span>
          <span className="block font-semibold">{titulo}</span>
          <span className="block text-sm text-suave mt-0.5">{nota}</span>
        </span>
        {!vacia && (
          <button
            type="button"
            onClick={() => setEnTabla((v) => !v)}
            className="shrink-0 text-sm font-semibold text-acento hover:text-acento-fuerte transition-colors"
          >
            {enTabla ? 'Ver gráfica' : 'Ver tabla'}
          </button>
        )}
      </figcaption>
      {vacia ? <p className="text-sm text-suave py-12 text-center">{vacia}</p> : enTabla ? <Tabla cabeceras={cabeceras} filas={filas} /> : children}
    </figure>
  );
};

export default Grafica;
