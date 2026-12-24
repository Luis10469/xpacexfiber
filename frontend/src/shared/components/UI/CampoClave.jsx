import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import Campo from './Campo.jsx';

/** Contraseña, con botón para verla mientras se escribe. */
const CampoClave = (props) => {
  const [visible, setVisible] = useState(false);
  const Icono = visible ? EyeOff : Eye;
  return (
    <Campo
      {...props}
      type={visible ? 'text' : 'password'}
      accion={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          className="p-1 text-tenue hover:text-texto transition-colors"
        >
          <Icono size={18} />
        </button>
      }
    />
  );
};

export default CampoClave;
