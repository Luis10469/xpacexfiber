import Boton from './Boton.jsx';

/** Aviso de que algo no cargó, con el botón para intentarlo de nuevo. */
const ErrorCarga = ({ mensaje, onReintentar, className = 'mb-6' }) => (
  <div className={`text-sm ${className}`} role="alert">
    <p className="text-peligro">{mensaje}</p>
    <Boton variante="secundario" tamano="sm" className="mt-3" onClick={onReintentar}>Reintentar</Boton>
  </div>
);

export default ErrorCarga;
