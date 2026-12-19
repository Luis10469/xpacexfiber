import { useCallback, useEffect, useState } from 'react';

const CLAVE = 'tema';

const leerTemaInicial = () => {
  if (typeof document === 'undefined') return 'claro';
  return document.documentElement.classList.contains('dark') ? 'oscuro' : 'claro';
};

/**
 * Modo claro u oscuro. La primera visita sigue al sistema (lo aplica el
 * script de index.html); cuando la persona elige, se guarda su elección.
 */
const useTema = () => {
  const [tema, setTema] = useState(leerTemaInicial);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'oscuro');
  }, [tema]);

  const alternar = useCallback(() => {
    setTema((actual) => {
      const nuevo = actual === 'oscuro' ? 'claro' : 'oscuro';
      try {
        localStorage.setItem(CLAVE, nuevo);
      } catch {
        // Sin almacenamiento (modo privado): el cambio dura solo esta visita.
      }
      return nuevo;
    });
  }, []);

  return { tema, alternar };
};

export default useTema;
