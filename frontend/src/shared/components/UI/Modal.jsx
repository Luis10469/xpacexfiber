import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Ventana sobre la página. Se cierra con Esc, con el botón o tocando
 * afuera; al abrir, el foco pasa a la ventana y al cerrar vuelve a donde estaba.
 */
const Modal = ({ abierto, onCerrar, titulo, descripcion, children, pie, ancho = 'max-w-lg' }) => {
  const idTitulo = useId();
  const caja = useRef(null);
  // onCerrar suele ser una función nueva en cada render; se guarda en una
  // referencia para que el efecto no se repita (y no robe el foco) al teclear.
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;

  useEffect(() => {
    if (!abierto) return undefined;
    const anterior = document.activeElement;
    caja.current?.focus();
    const alTeclear = (e) => {
      if (e.key === 'Escape') cerrar.current?.();
    };
    document.addEventListener('keydown', alTeclear);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = overflow;
      anterior?.focus?.();
    };
  }, [abierto]);

  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4" onClick={onCerrar}>
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${ancho} max-h-[90vh] flex flex-col bg-superficie text-texto border border-linea rounded-t-2xl sm:rounded-xl focus:outline-none`}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
          <div>
            <h2 id={idTitulo} className="font-titulo text-2xl">{titulo}</h2>
            {descripcion && <p className="text-sm text-suave mt-1">{descripcion}</p>}
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="text-tenue hover:text-texto -mr-1">
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 pb-6">{children}</div>
        {pie && <div className="px-6 py-4 border-t border-linea flex flex-wrap justify-end gap-3">{pie}</div>}
      </div>
    </div>
  );
};

export default Modal;
