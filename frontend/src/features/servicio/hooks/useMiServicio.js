import useDatos from '../../../shared/hooks/useDatos.js';

/**
 * El servicio de quien tiene la sesión. `sinPlan` es true si la cuenta todavía
 * no tiene uno: el servidor responde 404 o una ficha sin plan.
 */
const useMiServicio = () => {
  const { datos, error, cargando, recargar } = useDatos('/clientes/mi-servicio');
  const noExiste = error?.response?.status === 404;
  return {
    servicio: datos?.plan_id ? datos : null,
    sinPlan: noExiste || Boolean(datos && !datos.plan_id),
    error: noExiste ? null : error,
    cargando,
    recargar,
  };
};

export default useMiServicio;
