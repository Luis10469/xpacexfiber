import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api.js';

/**
 * Lee una ruta de la API. `datos` es null hasta la primera respuesta; al
 * recargar o cambiar de ruta se conserva lo anterior mientras llega lo nuevo.
 */
const useDatos = (ruta) => {
  const [estado, setEstado] = useState({ datos: null, error: null, cargando: true });
  // Solo vale la última petición: una respuesta vieja que llega tarde se descarta.
  const turno = useRef(0);

  const recargar = useCallback(async () => {
    turno.current += 1;
    const mio = turno.current;
    setEstado((e) => ({ ...e, error: null, cargando: true }));
    try {
      const { data } = await api.get(ruta);
      if (mio === turno.current) setEstado({ datos: data, error: null, cargando: false });
    } catch (error) {
      if (mio === turno.current) setEstado((e) => ({ ...e, error, cargando: false }));
    }
  }, [ruta]);

  useEffect(() => {
    recargar();
    return () => {
      turno.current += 1;
    };
  }, [recargar]);

  return { ...estado, recargar };
};

export default useDatos;
