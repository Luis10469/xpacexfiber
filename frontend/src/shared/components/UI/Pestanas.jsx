/** Fila de pestañas. `opciones`: [{ id, texto, cuantos }]. En celular se desliza de lado. */
const Pestanas = ({ opciones, activa, onCambiar }) => (
  <div className="flex gap-1 overflow-x-auto border-b border-linea mb-4" role="tablist">
    {opciones.map((o) => (
      <button
        key={o.id}
        type="button"
        role="tab"
        aria-selected={activa === o.id}
        onClick={() => onCambiar(o.id)}
        className={`px-3 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${
          activa === o.id ? 'border-acento text-texto font-semibold' : 'border-transparent text-suave hover:text-texto'
        }`}
      >
        {o.texto}
        {o.cuantos !== undefined && <span className="text-tenue font-normal"> {o.cuantos}</span>}
      </button>
    ))}
  </div>
);

export default Pestanas;
