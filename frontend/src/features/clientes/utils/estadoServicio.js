/**
 * Estado que ve la gente. Quien se registra en el sitio tiene ficha marcada
 * como activa, pero todavía no es cliente: le falta el plan.
 */
export const estadoServicio = (cliente) => (cliente.plan_id ? cliente.estado : 'sin-plan');
