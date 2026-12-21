const pesosCOP = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

/** 80000 -> "$ 80.000" */
export const pesos = (valor) => pesosCOP.format(Number(valor) || 0);

const fechaCorta = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
const fechaHora = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

/** "21 dic 2026" */
export const fecha = (valor) => (valor ? fechaCorta.format(new Date(valor)) : '');

/** "21 dic, 3:40 p. m." */
export const fechaConHora = (valor) => (valor ? fechaHora.format(new Date(valor)) : '');

/** "Hogar · 300 Mbps · $ 80.000 al mes" */
export const describirPlan = (plan) =>
  plan ? `${plan.nombre} · ${plan.velocidad} · ${pesos(plan.precio)} al mes` : '';
