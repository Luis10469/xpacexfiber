import { useId } from 'react';

const base =
  'w-full bg-superficie border rounded-lg px-4 py-3 text-texto placeholder:text-tenue focus:outline-none transition-colors';

/**
 * Etiqueta + control + ayuda + error. `como` elige el control:
 * 'input' (por defecto), 'select' o 'textarea'.
 */
const Campo = ({ etiqueta, opcional, ayuda, error, como = 'input', className = '', children, ...props }) => {
  const id = useId();
  const idAyuda = `${id}-ayuda`;
  const Control = como;
  const borde = error ? 'border-peligro focus:border-peligro' : 'border-linea focus:border-acento';

  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold mb-1.5">
        {etiqueta}
        {opcional && <span className="font-normal text-tenue"> (opcional)</span>}
      </label>
      <Control
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || ayuda ? idAyuda : undefined}
        className={`${base} ${borde} ${como === 'textarea' ? 'min-h-28 resize-y' : ''}`}
        {...props}
      >
        {children}
      </Control>
      {(error || ayuda) && (
        <p id={idAyuda} className={`text-sm mt-1.5 ${error ? 'text-peligro' : 'text-tenue'}`}>
          {error || ayuda}
        </p>
      )}
    </div>
  );
};

export default Campo;
