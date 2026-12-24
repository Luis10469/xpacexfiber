import { Search } from 'lucide-react';

const Buscador = ({ etiqueta, valor, onCambiar, placeholder, className = 'sm:w-96 mb-4' }) => (
  <label className={`relative block ${className}`}>
    <span className="sr-only">{etiqueta}</span>
    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-tenue" />
    <input
      type="search"
      value={valor}
      onChange={(e) => onCambiar(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-superficie border border-linea rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-tenue focus:outline-none focus:border-acento"
    />
  </label>
);

export default Buscador;
