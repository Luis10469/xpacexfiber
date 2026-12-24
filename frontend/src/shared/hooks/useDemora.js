import { useEffect, useState } from 'react';

/** El mismo valor, pero solo cuando lleva `ms` sin cambiar. Evita buscar en cada tecla. */
const useDemora = (valor, ms = 300) => {
  const [demorado, setDemorado] = useState(valor);
  useEffect(() => {
    const reloj = setTimeout(() => setDemorado(valor), ms);
    return () => clearTimeout(reloj);
  }, [valor, ms]);
  return demorado;
};

export default useDemora;
