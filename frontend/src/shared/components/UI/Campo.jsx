import { useId } from 'react';

const base =
  'w-full bg-superficie border rounded-lg px-4 py-3 text-texto placeholder:text-tenue focus:outline-none transition-colors disabled:opacity-60';

/**
 * Etiqueta + control + ayuda + error. `como` elige el control: 'input' (por
 * defecto), 'select' o 'textarea'. `lateral` va a la derecha de la etiqueta y
 * `accion` dentro del control, por ejemplo el botón para ver la contraseña.
 */
const Campo = ({ etiqueta, opcional, ayuda, error, como = 'input', className = '', lateral, accion, children, ...props }) => {
  const id = useId();
  const idAyuda = `${id}-ayuda`;
  const Control = como;
  const borde = error ? 'border-peligro focus:border-peligro' : 'border-linea focus:border-acento';

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3 mb-1.5">
        <label htmlFor={id} className="block text-sm font-semibold">
          {etiqueta}
          {opcional && <span className="font-normal text-tenue"> (opcional)</span>}
        </label>
        {lateral}
      </div>
      <div className="relative">
        <Control
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? idAyuda : undefined}
          className={`${base} ${borde} ${accion ? 'pr-12' : ''} ${como === 'textarea' ? 'block min-h-28 resize-y' : ''}`}
          {...props}
        >
          {children}
        </Control>
        {accion && <span className="absolute right-3 top-1/2 -translate-y-1/2 flex">{accion}</span>}
      </div>
      {(error || ayuda) && (
        <p id={idAyuda} className={`text-sm mt-1.5 ${error ? 'text-peligro' : 'text-tenue'}`}>
          {error || ayuda}
        </p>
      )}
    </div>
  );
};

export default Campo;
