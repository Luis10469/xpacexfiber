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

// "AAAA-MM-DD" (fecha sin hora) se lee como día local: new Date('2026-12-18')
// sería la medianoche UTC, que en Colombia todavía es el 17.
const aFecha = (valor) => {
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [a, m, d] = valor.split('-').map(Number);
    return new Date(a, m - 1, d);
  }
  return new Date(valor);
};

/** "21 dic 2026" */
export const fecha = (valor) => (valor ? fechaCorta.format(aFecha(valor)) : '');

/** "21 dic, 3:40 p. m." */
export const fechaConHora = (valor) => (valor ? fechaHora.format(new Date(valor)) : '');

/** "Hogar · 300 Mbps · $ 80.000 al mes" */
export const describirPlan = (plan) =>
  plan ? `${plan.nombre} · ${plan.velocidad} · ${pesos(plan.precio)} al mes` : '';
