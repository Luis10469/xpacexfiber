const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const enPesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

/** 80000 -> "$ 80.000" */
export const pesos = (valor) => enPesos.format(valor);

/** "2026-12-24" -> "24 dic 2026" */
export const fechaCorta = (iso) => {
  const [anio, mes, dia] = iso.split('-').map(Number);
  return `${dia} ${MESES[mes - 1]} ${anio}`;
};

/** "573001234567" -> "+57 300 123 4567"; otros países, "+" y los dígitos. */
export const mostrarWhatsapp = (numero) => `+${numero.replace(/^57(\d{3})(\d{3})(\d{4})$/, '57 $1 $2 $3')}`;
