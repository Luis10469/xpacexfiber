/** Dónde se paga, como lo escribió la empresa en Configuración. */
const ComoPagar = ({ texto }) => (
  <div className="mt-6 rounded-lg bg-fondo px-4 py-3.5">
    <h3 className="text-sm font-semibold">Cómo pagar</h3>
    <p className="mt-1 text-sm whitespace-pre-line break-words">{texto}</p>
  </div>
);

export default ComoPagar;
