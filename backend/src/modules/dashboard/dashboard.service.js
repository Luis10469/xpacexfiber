import * as repository from './dashboard.repository.js';

export const getDashboard = async () => {
  const clientes = await repository.contarClientes();
  const planes = await repository.contarPlanes();
  const tickets = await repository.contarTickets();
  const zonas = await repository.contarZonas();
  return {
    clientes: clientes[0].total,
    planes: planes[0].total,
    tickets: tickets[0].total,
    zonas: zonas[0].total
  };
};
