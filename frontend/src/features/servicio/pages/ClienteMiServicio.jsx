import { Link } from 'react-router-dom';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import useAlVolver from '../../../shared/hooks/useAlVolver.js';
import { fecha, pesos } from '../../../shared/utils/formato.js';
import EstadoCliente from '../../clientes/components/EstadoCliente.jsx';
import useMiServicio from '../hooks/useMiServicio.js';
import AvisoEstado from '../components/AvisoEstado.jsx';
import PruebaVelocidad from '../components/PruebaVelocidad.jsx';
import SinPlan from '../components/SinPlan.jsx';

const Dato = ({ etiqueta, children }) => (
  <div className="flex flex-wrap justify-between gap-x-6 gap-y-0.5 py-3 border-t border-linea text-sm">
    <dt className="text-suave">{etiqueta}</dt>
    <dd className="text-right">{children || <span className="text-tenue">Sin dato</span>}</dd>
  </div>
);

const MiPlan = ({ s }) => (
  <section className="bg-superficie border border-linea rounded-xl p-5 md:p-6">
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-semibold">Plan {s.plan_nombre}</h2>
      <EstadoCliente estado={s.estado} />
    </div>
    <p className="text-3xl font-semibold tracking-tight mt-3">{s.velocidad}</p>
    <p className="text-suave mt-1">{pesos(s.precio)} al mes</p>
    <dl className="mt-5">
      <Dato etiqueta="Dirección">{s.direccion}</Dato>
      <Dato etiqueta="Zona">{s.zona_nombre}</Dato>
      <Dato etiqueta="Instalado">{fecha(s.fecha_instalacion)}</Dato>
      <Dato etiqueta="Contrato"><span className="break-all">{s.codigo_contrato}</span></Dato>
      {s.dia_facturacion && <Dato etiqueta="Día de facturación">El {s.dia_facturacion} de cada mes</Dato>}
    </dl>
    <p className="text-sm text-suave pt-4 border-t border-linea">
      ¿Te mudas o quieres otro plan?{' '}
      <Link
        to="/cliente/tickets"
        state={{ nuevo: { asunto: 'Quiero cambiar mi plan o mi dirección', categoria: 'Soporte general' } }}
        className="text-acento font-semibold hover:text-acento-fuerte"
      >
        Escríbenos
      </Link>
    </p>
  </section>
);

const MiServicio = () => {
  const { servicio, sinPlan, error, recargar } = useMiServicio();
  useAlVolver(recargar);

  return (
    <div>
      <EncabezadoPagina titulo="Mi servicio" descripcion={sinPlan ? undefined : 'Tu plan, dónde está instalado y qué tan rápido va.'} />
      {sinPlan && <SinPlan />}
      {error && !servicio && <ErrorCarga mensaje="No se pudo cargar tu servicio." onReintentar={recargar} />}
      {!servicio && !sinPlan && !error && (
        <div className="grid lg:grid-cols-2 gap-4">
          {[0, 1].map((i) => <div key={i} className="h-80 rounded-xl bg-superficie border border-linea animate-pulse" />)}
        </div>
      )}
      {servicio && (
        <>
          <AvisoEstado estado={servicio.estado} />
          <div className="grid lg:grid-cols-2 gap-4 items-start">
            <MiPlan s={servicio} />
            <PruebaVelocidad plan={servicio.velocidad} />
          </div>
        </>
      )}
    </div>
  );
};

export default MiServicio;
