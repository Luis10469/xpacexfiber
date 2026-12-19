import { query } from '../../config/db.js';

export const contarClientes = () => {
  return query("SELECT COUNT(*) AS total FROM clientes");
};

export const contarPlanes = () => {
  return query("SELECT COUNT(*) AS total FROM planes WHERE estado = TRUE");
};

export const contarTickets = () => {
  return query("SELECT COUNT(*) AS total FROM tickets");
};

export const contarZonas = () => {
  return query("SELECT COUNT(*) AS total FROM zonas");
};
