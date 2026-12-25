import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import useDatos from '../../../shared/hooks/useDatos.js';
import useAlVolver from '../../../shared/hooks/useAlVolver.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import { fecha, fechaConHora, pesos } from '../../../shared/utils/formato.js';
import { plural } from '../../../shared/utils/texto.js';
import { useAuth } from '../../auth/context/AuthContext.jsx';
import EstadoCliente from '../../clientes/components/EstadoCliente.jsx';
import { deuda, estadoVisible, porConfirmar } from '../../facturacion/utils/facturas.js';
import TipoAviso from '../../noticias/components/TipoAviso.jsx';
import { estaAbierto } from '../../tickets/components/EstadoTicket.jsx';
import useMiServicio from '../hooks/useMiServicio.js';
import AvisoEstado from '../components/AvisoEstado.jsx';
import SinPlan from '../components/SinPlan.jsx';

const enlace = 'text-sm font-semibold text-acento hover:text-acento-fuerte transition-colors';

const Cifra = ({ children }) => <p className="text-3xl font-semibold tracking-tight mt-1">{children}</p>;

/** Tarjeta del resumen. `lectura` es lo que devuelve useDatos. */
const Tarjeta = ({ titulo, lateral, lectura, pie, children }) => (
  <section className="bg-superficie border border-linea rounded-xl p-5 flex flex-col">
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-sm text-suave">{titulo}</h2>
      {lateral}
    </div>
    <div className="flex-1">
      {lectura.datos ? (
        children(lectura.datos)
      ) : lectura.error ? (
        <ErrorCarga className="mt-3" mensaje="No se pudo cargar." onReintentar={lectura.recargar} />
      ) : (
        <div className="h-16 mt-3 rounded-lg bg-fondo animate-pulse" />
      )}
    </div>
    <div className="mt-5">{pie}</div>
  </section>
);

const Pagos = ({ facturas }) => {
  const debe = deuda(facturas);
  const avisado = porConfirmar(facturas);
  if (!debe.primera) {
    return (
      <>
        <Cifra>{avisado.cuantas ? 'Por confirmar' : 'Al día'}</Cifra>
        <p className="text-sm text-suave mt-1">
          {avisado.cuantas
            ? `Avisaste que pagaste ${pesos(avisado.total)}. Te decimos cuando lo confirmemos.`
            : 'No tienes facturas por pagar.'}
        </p>
      </>
    );
  }
  const vencida = estadoVisible(debe.primera) === 'vencida';
  const varias = debe.facturas.length > 1 ? `${debe.facturas.length} facturas. ` : '';
  return (
    <>
      <Cifra>{pesos(debe.total)}</Cifra>
      <p className={`text-sm mt-1 ${vencida ? 'text-peligro font-semibold' : 'text-suave'}`}>
        {varias}
        {!debe.primera.fecha_vencimiento
          ? 'Por pagar'
          : `${varias ? 'La primera ' : ''}${vencida ? 'venció' : 'vence'} el ${fecha(debe.primera.fecha_vencimiento)}`.replace(/^v/, 'V')}
      </p>
      {avisado.cuantas > 0 && (
        <p className="text-sm text-suave mt-1">Además, {plural(avisado.cuantas, 'pago', 'pagos')} por confirmar.</p>
      )}
    </>
  );
};

const Soporte = ({ tickets }) => {
  const abiertos = tickets.filter(estaAbierto);
  const respondido = abiertos.find((t) => t.tiene_respuesta_pendiente);
  if (abiertos.length === 0) {
    return (
      <>
        <Cifra>Sin pendientes</Cifra>
        <p className="text-sm text-suave mt-1">¿Algo no funciona? Cuéntanos y te respondemos.</p>
      </>
    );
  }
  return (
    <>
      <Cifra>{abiertos.length} {abiertos.length === 1 ? 'abierto' : 'abiertos'}</Cifra>
      <p className="text-sm text-suave mt-1 line-clamp-2">
        {respondido ? <><strong className="text-texto">Te respondimos:</strong> {respondido.asunto}</> : abiertos[0].asunto}
      </p>
    </>
  );
};

const Avisos = () => {
  const { datos } = useDatos('/noticias/mias?limit=3');
  if (!datos?.notificaciones?.length) return null;
  return (
    <section className="mt-10">
      <h2 className="text-sm font-semibold text-suave mb-3">Últimos avisos</h2>
      <ul className="bg-superficie border border-linea rounded-xl divide-y divide-linea">
        {datos.notificaciones.map((n) => (
          <li key={n.id} className="px-5 py-4">
            <p className="flex items-start justify-between gap-3 font-semibold">{n.titulo} <TipoAviso tipo={n.tipo} /></p>
            <p className="text-sm text-suave mt-0.5 line-clamp-2 break-words">{n.mensaje}</p>
            <p className="text-xs text-tenue mt-1.5">{fechaConHora(n.created_at)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
};

const ClienteResumen = () => {
  const { user } = useAuth();
  const { servicio, sinPlan, error, recargar: recargarServicio } = useMiServicio();
  const facturas = useDatos('/facturas/mias');
  const tickets = useDatos('/tickets');
  const { recargar: recargarFacturas } = facturas;
  const { recargar: recargarTickets } = tickets;

  // Si administración cambió algo mientras la app estaba en segundo plano, se ve al volver.
  useAlVolver(
    useCallback(() => {
      recargarServicio();
      recargarFacturas();
      recargarTickets();
    }, [recargarServicio, recargarFacturas, recargarTickets])
  );

  return (
    <div>
      <EncabezadoPagina
        titulo={`Hola, ${user?.nombre?.split(' ')[0] || ''}`}
        descripcion={sinPlan ? undefined : 'Tu servicio, tus pagos y tu soporte.'}
      />
      {sinPlan ? (
        <SinPlan />
      ) : (
        <>
          <AvisoEstado estado={servicio?.estado} />
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Tarjeta
              titulo="Tu plan"
              lateral={servicio && <EstadoCliente estado={servicio.estado} />}
              lectura={{ datos: servicio, error, recargar: recargarServicio }}
              pie={<Link to="/cliente/servicio" className={enlace}>Ver mi servicio</Link>}
            >
              {(s) => (
                <>
                  <Cifra>{s.velocidad}</Cifra>
                  <p className="text-sm text-suave mt-1">{s.plan_nombre} · {pesos(s.precio)} al mes</p>
                </>
              )}
            </Tarjeta>
            <Tarjeta titulo="Por pagar" lectura={facturas} pie={<Link to="/cliente/facturas" className={enlace}>Ver facturas</Link>}>
              {(d) => <Pagos facturas={d.facturas || []} />}
            </Tarjeta>
            <Tarjeta
              titulo="Soporte"
              lectura={tickets}
              pie={
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  <Link to="/cliente/tickets" className={enlace}>Ver tickets</Link>
                  <Link to="/cliente/tickets" state={{ nuevo: {} }} className={enlace}>Pedir ayuda</Link>
                </div>
              }
            >
              {(d) => <Soporte tickets={d.tickets || []} />}
            </Tarjeta>
          </div>
        </>
      )}
      <Avisos />
    </div>
  );
};

export default ClienteResumen;
