const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

/** "ene", "feb"… en el mismo orden que Date.getMonth(). */
export const MESES_CORTOS = MESES.map((mes) => mes.slice(0, 3).toLowerCase());

const dosDigitos = (n) => String(n).padStart(2, '0');

/** Hoy en la zona horaria de quien usa el panel, como AAAA-MM-DD. */
export const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
};

/** Suma días a AAAA-MM-DD sin que la zona horaria corra la fecha. */
export const sumarDias = (iso, dias) => {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
};

/** "2026-12-21" -> "Diciembre 2026" */
export const periodoDe = (iso) => {
  const [a, m] = iso.split('-').map(Number);
  return `${MESES[m - 1]} ${a}`;
};

/** "2026-12" -> "dic" */
export const mesCorto = (periodo) => MESES_CORTOS[Number(periodo.slice(5, 7)) - 1];
