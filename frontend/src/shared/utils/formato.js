import { MESES_CORTOS } from './fechas.js';

const pesosCOP = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

/** 80000 -> "$ 80.000" */
export const pesos = (valor) => pesosCOP.format(Number(valor) || 0);

const unDecimal = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });

/** Para el eje de una gráfica: 300000 -> "$ 300 mil"; 1500000 -> "$ 1,5 M" */
export const pesosCortos = (valor) => {
  if (valor >= 1_000_000) return `$\u00a0${unDecimal.format(valor / 1_000_000)}\u00a0M`;
  if (valor >= 1_000) return `$\u00a0${unDecimal.format(valor / 1_000)}\u00a0mil`;
  return `$\u00a0${valor}`;
};

const hora = new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit' });

// "AAAA-MM-DD" (fecha sin hora) se lee como día local: new Date('2026-12-18')
// sería la medianoche UTC, que en Colombia todavía es el 17.
const aFecha = (valor) => {
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [a, m, d] = valor.split('-').map(Number);
    return new Date(a, m - 1, d);
  }
  return new Date(valor);
};

const diaYMes = (f) => `${f.getDate()} ${MESES_CORTOS[f.getMonth()]}`;

/** "21 dic 2026" */
export const fecha = (valor) => {
  if (!valor) return '';
  const f = aFecha(valor);
  return `${diaYMes(f)} ${f.getFullYear()}`;
};

/** "21 dic, 3:40 p. m."; si es de otro año, "21 dic 2025, 3:40 p. m." */
export const fechaConHora = (valor) => {
  if (!valor) return '';
  const f = new Date(valor);
  const dia = f.getFullYear() === new Date().getFullYear() ? diaYMes(f) : fecha(valor);
  return `${dia}, ${hora.format(f)}`;
};

/** "Hogar · 300 Mbps · $ 80.000 al mes" */
export const describirPlan = (plan) =>
  plan ? `${plan.nombre} · ${plan.velocidad} · ${pesos(plan.precio)} al mes` : '';
