/**
 * Cifra principal con su etiqueta y un detalle opcional. Si la cifra es larga y
 * la tarjeta angosta, la letra se achica lo justo para que no se salga.
 */
const Estadistica = ({ etiqueta, valor, detalle, cargando }) => (
  <div className="bg-superficie border border-linea rounded-xl p-4 sm:p-5 [container-type:inline-size]">
    <p className="text-sm text-suave">{etiqueta}</p>
    {cargando ? (
      <div className="h-9 w-24 max-w-full mt-2 rounded bg-fondo animate-pulse" />
    ) : (
      <p
        className="text-[length:min(1.5rem,var(--cabe))] sm:text-[length:min(1.875rem,var(--cabe))] leading-9 whitespace-nowrap font-semibold tracking-tight mt-1"
        style={{ '--cabe': `calc(100cqi / ${(String(valor).length * 0.56).toFixed(2)})` }}
      >
        {valor}
      </p>
    )}
    {detalle && !cargando && <p className="text-xs text-tenue mt-1.5">{detalle}</p>}
  </div>
);

export default Estadistica;
