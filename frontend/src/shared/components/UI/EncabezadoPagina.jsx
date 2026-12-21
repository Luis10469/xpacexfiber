/** Título de una pantalla del panel, con descripción corta y acciones a la derecha. */
const EncabezadoPagina = ({ titulo, descripcion, children }) => (
  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
    <div className="min-w-0">
      <h1 className="font-titulo text-3xl md:text-4xl">{titulo}</h1>
      {descripcion && <p className="text-suave mt-2 max-w-2xl">{descripcion}</p>}
    </div>
    {children && <div className="flex flex-wrap gap-2 shrink-0">{children}</div>}
  </div>
);

export default EncabezadoPagina;
