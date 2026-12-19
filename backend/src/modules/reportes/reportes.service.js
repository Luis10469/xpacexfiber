import { obtenerClientesActivos, obtenerIngresosMes, obtenerTicketsAbiertos, obtenerZonasCubiertas, obtenerIngresosMensuales, obtenerClientesPorZona, obtenerTicketsPorEstado, obtenerPlanesMasContratados, obtenerCrecimientoClientes } from './reportes.repository.js';
const MESES_VALIDOS = [3, 6, 12];
const normalizarFiltros = (filtros = {}) => {
  const zonaId = Number(filtros.zona_id);
  const planId = Number(filtros.plan_id);
  const meses = Number(filtros.meses);
  return {
    zonaId: Number.isInteger(zonaId) && zonaId > 0 ? zonaId : null,
    planId: Number.isInteger(planId) && planId > 0 ? planId : null,
    meses: MESES_VALIDOS.includes(meses) ? meses : 6
  };
};
const ultimosMeses = n => {
  const etiquetas = [];
  const hoy = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    const etiqueta = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}`;
    etiquetas.push(etiqueta);
  }
  return etiquetas;
};
const rellenarSerie = (etiquetas, filas) => {
  const mapa = new Map(filas.map(f => [f.periodo, Number(f.total) || 0]));
  return etiquetas.map(periodo => ({
    periodo,
    total: mapa.get(periodo) || 0
  }));
};
export const obtenerReportes = async (filtrosCrudos = {}) => {
  const {
    zonaId,
    planId,
    meses
  } = normalizarFiltros(filtrosCrudos);
  const etiquetas = ultimosMeses(meses);
  const [clientesActivos, ingresosMes, ticketsAbiertos, zonasCubiertas, ingresosMensualesRaw, clientesPorZona, ticketsPorEstado, planesMasContratados, crecimientoClientesRaw] = await Promise.all([obtenerClientesActivos(zonaId, planId), obtenerIngresosMes(zonaId, planId), obtenerTicketsAbiertos(zonaId, planId), obtenerZonasCubiertas(planId), obtenerIngresosMensuales(zonaId, planId, meses), obtenerClientesPorZona(planId), obtenerTicketsPorEstado(zonaId, planId), obtenerPlanesMasContratados(zonaId), obtenerCrecimientoClientes(zonaId, planId, meses)]);
  return {
    resumen: {
      clientesActivos,
      ingresosMes,
      ticketsAbiertos,
      zonasCubiertas
    },
    ingresosMensuales: rellenarSerie(etiquetas, ingresosMensualesRaw),
    clientesPorZona,
    ticketsPorEstado,
    planesMasContratados,
    crecimientoClientes: rellenarSerie(etiquetas, crecimientoClientesRaw)
  };
};
