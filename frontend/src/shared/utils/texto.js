/** Para buscar sin que importen mayúsculas ni tildes: "Ángela" -> "angela". */
export const normalizar = (texto) =>
  String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** plural(2, 'factura', 'facturas') -> "2 facturas" */
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
