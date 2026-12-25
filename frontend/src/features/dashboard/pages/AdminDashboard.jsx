import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, HandCoins, Inbox, LifeBuoy, Receipt } from 'lucide-react';
import api from '../../../shared/services/api.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Estadistica from '../../../shared/components/UI/Estadistica.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import { pesos } from '../../../shared/utils/formato.js';
import { plural } from '../../../shared/utils/texto.js';

const hoy = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

const AdminDashboard = () => {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(false);

  const cargar = useCallback(() => {
    setError(false);
    api
      .get('/dashboard')
      .then(({ data }) => setDatos(data))
      .catch(() => setError(true));
  }, []);

  useEffect(cargar, [cargar]);

  const cargando = !datos && !error;
  const d = datos || {};

  const pendientes = [
    {
      n: d.solicitudes_nuevas,
      texto: plural(d.solicitudes_nuevas, 'solicitud nueva', 'solicitudes nuevas'),
      detalle: 'Personas esperando que las llamen para instalar.',
      a: '/admin/solicitudes',
      icono: Inbox,
    },
    {
      n: d.tickets_abiertos,
      texto: plural(d.tickets_abiertos, 'ticket abierto', 'tickets abiertos'),
      detalle: 'Clientes con una falla o pregunta sin cerrar.',
      a: '/admin/tickets',
      icono: LifeBuoy,
    },
    {
      n: d.pagos_por_confirmar,
      texto: plural(d.pagos_por_confirmar, 'pago por confirmar', 'pagos por confirmar'),
      detalle: `${pesos(d.monto_por_confirmar)} que los clientes avisaron que ya pagaron.`,
      a: '/admin/facturacion?ver=por_confirmar',
      icono: HandCoins,
    },
    {
      n: d.facturas_vencidas,
      texto: plural(d.facturas_vencidas, 'factura vencida', 'facturas vencidas'),
      detalle: `${pesos(d.monto_vencido)} por cobrar fuera de plazo.`,
      a: '/admin/facturacion?ver=vencida',
      icono: Receipt,
    },
  ].filter((p) => p.n > 0);

  return (
    <div>
      <EncabezadoPagina titulo="Resumen" descripcion={hoy.charAt(0).toUpperCase() + hoy.slice(1)} />

      {error && <ErrorCarga mensaje="No se pudo cargar el resumen." onReintentar={cargar} />}

      <section className="mb-10">
        <h2 className="text-sm font-semibold text-suave mb-3">Para atender</h2>
        {cargando ? (
          <div className="h-20 rounded-xl bg-superficie border border-linea animate-pulse" />
        ) : datos && pendientes.length === 0 ? (
          <p className="bg-superficie border border-linea rounded-xl px-5 py-4 text-suave">
            Todo al día: no hay solicitudes nuevas, tickets abiertos, pagos por confirmar ni facturas vencidas.
          </p>
        ) : (
          <ul className="bg-superficie border border-linea rounded-xl divide-y divide-linea">
            {pendientes.map(({ texto, detalle, a, icono: Icono }) => (
              <li key={a}>
                <Link to={a} className="flex items-center gap-4 px-5 py-4 hover:bg-fondo transition-colors rounded-xl">
                  <Icono size={20} strokeWidth={1.8} className="text-acento shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{texto}</p>
                    <p className="text-sm text-suave">{detalle}</p>
                  </div>
                  <ChevronRight size={18} className="text-tenue shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold text-suave mb-3">El negocio hoy</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Estadistica
            cargando={cargando}
            etiqueta="Clientes activos"
            valor={d.clientes_activos}
            detalle={d.clientes > d.clientes_activos ? `de ${d.clientes} en total` : undefined}
          />
          <Estadistica
            cargando={cargando}
            etiqueta="Por cobrar"
            valor={pesos(d.monto_pendiente)}
            detalle={plural(d.facturas_pendientes, 'factura al día', 'facturas al día')}
          />
          <Estadistica cargando={cargando} etiqueta="Planes publicados" valor={d.planes} />
          <Estadistica cargando={cargando} etiqueta="Zonas registradas" valor={d.zonas} />
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;
