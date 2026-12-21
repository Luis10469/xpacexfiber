/** Cifra principal con su etiqueta y un detalle opcional. */
const Estadistica = ({ etiqueta, valor, detalle, cargando }) => (
  <div className="bg-superficie border border-linea rounded-xl p-5">
    <p className="text-sm text-suave">{etiqueta}</p>
    {cargando ? (
      <div className="h-9 w-24 mt-2 rounded bg-fondo animate-pulse" />
    ) : (
      <p className="text-3xl font-semibold tracking-tight mt-1 tabular-nums">{valor}</p>
    )}
    {detalle && !cargando && <p className="text-xs text-tenue mt-1.5">{detalle}</p>}
  </div>
);

export default Estadistica;
