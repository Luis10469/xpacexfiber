import * as repository from './dashboard.repository.js';

const CAMPOS = [
  'clientes', 'planes', 'tickets', 'zonas', 'clientes_activos', 'solicitudes_nuevas',
  'tickets_abiertos', 'facturas_pendientes', 'monto_pendiente', 'facturas_vencidas', 'monto_vencido',
  'pagos_por_confirmar', 'monto_por_confirmar',
];

export const getDashboard = async () => {
  const [fila = {}] = await repository.resumen();
  return Object.fromEntries(CAMPOS.map((campo) => [campo, Number(fila[campo]) || 0]));
};
