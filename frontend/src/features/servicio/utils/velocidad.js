const entero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const unDecimal = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });

/** Megabits por segundo que salen de mover `bytes` en `ms` milisegundos. */
export const aMbps = (bytes, ms) => (ms > 0 ? (bytes * 8) / (ms * 1000) : 0);

export const mediana = (valores) => {
  const orden = [...valores].sort((a, b) => a - b);
  const mitad = Math.floor(orden.length / 2);
  return orden.length % 2 ? orden[mitad] : (orden[mitad - 1] + orden[mitad]) / 2;
};

/** "94,3" o "313": con decimal solo por debajo de 100. */
export const textoMbps = (mbps) => (mbps >= 100 ? entero : unDecimal).format(mbps);

/** "300 Mbps" -> 300; "1 Gbps" -> 1000. Si el texto no trae número, null. */
export const mbpsDelPlan = (texto) => {
  const partes = /(\d+(?:[.,]\d+)?)\s*(g)?/i.exec(texto || '');
  if (!partes) return null;
  return Number(partes[1].replace(',', '.')) * (partes[2] ? 1000 : 1);
};
