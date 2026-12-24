import { useEffect } from 'react';

/** Llama a `accion` cuando la persona vuelve a esta pestaña o abre de nuevo la app. */
const useAlVolver = (accion) => {
  useEffect(() => {
    const alCambiar = () => {
      if (document.visibilityState === 'visible') accion();
    };
    document.addEventListener('visibilitychange', alCambiar);
    return () => document.removeEventListener('visibilitychange', alCambiar);
  }, [accion]);
};

export default useAlVolver;
