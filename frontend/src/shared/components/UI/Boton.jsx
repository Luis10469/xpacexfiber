import { Link } from 'react-router-dom';

const variantes = {
  primario: 'bg-acento text-sobre-acento hover:bg-acento-fuerte',
  secundario: 'bg-superficie text-texto border border-linea hover:border-tenue',
  peligro: 'bg-peligro-suave text-peligro hover:brightness-95',
  fantasma: 'text-acento hover:text-acento-fuerte',
};

const tamanos = {
  sm: 'text-sm px-3.5 py-1.5',
  md: 'text-sm px-5 py-2.5',
};

/**
 * Botón de la app. Con `a` se vuelve enlace interno (react-router) y con
 * `href`, enlace a otro sitio, que se abre aparte.
 * `cargando` lo deshabilita y cambia el texto por `textoCargando`.
 */
const Boton = ({
  variante = 'primario',
  tamano = 'md',
  a,
  href,
  cargando = false,
  textoCargando,
  className = '',
  children,
  type = 'button',
  disabled,
  ...props
}) => {
  const clases = `inline-flex items-center justify-center gap-2 font-semibold rounded-full transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${variantes[variante]} ${variante === 'fantasma' ? 'px-0 py-0' : tamanos[tamano]} ${className}`;

  if (a) {
    return (
      <Link to={a} className={clases} {...props}>
        {children}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={clases} {...props}>
        {children}
      </a>
    );
  }
  return (
    <button type={type} className={clases} disabled={disabled || cargando} {...props}>
      {cargando ? textoCargando || children : children}
    </button>
  );
};

export default Boton;
