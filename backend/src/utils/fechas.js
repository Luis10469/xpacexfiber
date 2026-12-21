// true solo para una fecha real con forma AAAA-MM-DD. Rechaza fechas
// imposibles (2026-02-30, 2026-13-45) que Date corregiría en silencio.
export const esFechaISO = (texto) => {
  if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const fecha = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto;
};
