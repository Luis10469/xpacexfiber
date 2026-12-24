import { useState } from 'react';
import useDatos from '../../../shared/hooks/useDatos.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import Estadistica from '../../../shared/components/UI/Estadistica.jsx';
import { pesos, pesosCortos } from '../../../shared/utils/formato.js';
import { ESTADOS_TICKET } from '../../tickets/components/EstadoTicket.jsx';
import ColumnasPorMes from '../components/ColumnasPorMes.jsx';
import ListaBarras from '../components/ListaBarras.jsx';

const Filtro = ({ etiqueta, valor, onCambiar, children, className = '' }) => (
  <label className={`text-xs text-suave min-w-0 ${className}`}>
    {etiqueta}
    <select
      value={valor}
      onChange={(e) => onCambiar(e.target.value)}
      className="w-full mt-1 bg-superficie border border-linea rounded-lg px-3 py-2 text-sm text-texto focus:outline-none focus:border-acento"
    >
      {children}
    </select>
  </label>
);

const deMayorAMenor = (lista) => [...lista].sort((a, b) => b.total - a.total);

const Reportes = () => {
  const [meses, setMeses] = useState('6');
  const [zona, setZona] = useState('');
  const [plan, setPlan] = useState('');
  const { datos: zonas } = useDatos('/zonas');
  const { datos: planes } = useDatos('/planes');

  const filtros = new URLSearchParams({ meses });
  if (zona) filtros.set('zona_id', zona);
  if (plan) filtros.set('plan_id', plan);
  const { datos, error, cargando, recargar } = useDatos(`/reportes?${filtros}`);

  const totalPorEstado = Object.fromEntries((datos?.ticketsPorEstado || []).map((t) => [t.estado, t.total]));

  return (
    <div>
      <EncabezadoPagina titulo="Reportes" descripcion="Cómo van los clientes, los cobros y el soporte." />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-2xl mb-6">
        <Filtro etiqueta="Periodo" valor={meses} onCambiar={setMeses} className="col-span-2 sm:col-span-1">
          <option value="3">Últimos 3 meses</option>
          <option value="6">Últimos 6 meses</option>
          <option value="12">Últimos 12 meses</option>
        </Filtro>
        <Filtro etiqueta="Zona" valor={zona} onCambiar={setZona}>
          <option value="">Todas</option>
          {zonas?.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}
        </Filtro>
        <Filtro etiqueta="Plan" valor={plan} onCambiar={setPlan}>
          <option value="">Todos</option>
          {planes?.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </Filtro>
      </div>

      {error && <ErrorCarga mensaje="No se pudieron cargar los reportes." onReintentar={recargar} />}

      {!datos && !error && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-xl bg-superficie border border-linea animate-pulse" />)}
          </div>
          <div className="h-80 rounded-xl bg-superficie border border-linea animate-pulse" />
        </div>
      )}

      {datos && (
        <div className={`space-y-4 transition-opacity ${cargando ? 'opacity-60' : ''}`} aria-busy={cargando}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Estadistica etiqueta="Clientes activos" valor={datos.resumen.clientesActivos} detalle="Hoy" />
            <Estadistica etiqueta="Cobrado este mes" valor={pesos(datos.resumen.ingresosMes)} detalle="Facturas de este mes ya pagadas" />
            <Estadistica etiqueta="Tickets abiertos" valor={datos.resumen.ticketsAbiertos} detalle="Hoy" />
            <Estadistica etiqueta="Zonas con clientes" valor={datos.resumen.zonasCubiertas} detalle="Hoy" />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <ColumnasPorMes
              titulo="Facturas pagadas"
              nota="Por el mes en que se emitieron"
              unidad="Pagado"
              datos={datos.ingresosMensuales}
              formato={pesos}
              formatoEje={pesosCortos}
              vacia="No hay facturas pagadas en estos meses."
            />
            <ColumnasPorMes
              titulo="Instalaciones"
              nota="Servicios nuevos por mes"
              unidad="Instalaciones"
              datos={datos.crecimientoClientes}
              formato={String}
              formatoEje={String}
              vacia="No hay instalaciones en estos meses."
            />
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
            <ListaBarras
              titulo="Clientes por zona"
              nota={zona ? 'Activos hoy, en todas las zonas' : 'Activos hoy'}
              datos={deMayorAMenor(datos.clientesPorZona.map((z) => ({ nombre: z.zona, total: z.total })))}
              vacia="Todavía no hay clientes activos."
            />
            <ListaBarras
              titulo="Clientes por plan"
              nota={plan ? 'Activos hoy, en todos los planes' : 'Activos hoy'}
              datos={deMayorAMenor(datos.planesMasContratados.map((p) => ({ nombre: p.plan, total: p.total })))}
              vacia="Todavía no hay clientes activos."
            />
            <ListaBarras
              titulo="Tickets por estado"
              nota="Todos los que se han creado"
              datos={ESTADOS_TICKET.map((estado) => ({ nombre: estado, total: totalPorEstado[estado] || 0 }))}
              vacia="Todavía no hay tickets."
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Reportes;
