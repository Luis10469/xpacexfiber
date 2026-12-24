import { Link } from 'react-router-dom';
import useDatos from '../../../shared/hooks/useDatos.js';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import { pesos } from '../../../shared/utils/formato.js';

const TarjetaPlan = ({ plan }) => (
  <article className="bg-superficie border border-linea rounded-xl p-6 flex flex-col">
    <h3 className="text-sm text-suave">{plan.nombre}</h3>
    <p className="font-titulo text-4xl mt-1 break-words">{plan.velocidad}</p>
    <p className="mt-2 font-semibold">
      {pesos(plan.precio)} <span className="font-normal text-suave">al mes</span>
    </p>
    {plan.descripcion && <p className="text-sm text-suave mt-3 leading-relaxed">{plan.descripcion}</p>}
    <Link
      to="/solicitar"
      state={{ plan_id: plan.id }}
      className="mt-auto pt-6 text-sm font-semibold text-acento hover:text-acento-fuerte transition-colors"
    >
      Pedir este plan
    </Link>
  </article>
);

/** Los planes publicados, del más barato al más caro. `limite` muestra solo los primeros. */
const ListaPlanes = ({ limite }) => {
  const { datos: planes, error, recargar } = useDatos('/planes/public');

  if (error && !planes) return <ErrorCarga className="" mensaje="No pudimos cargar los planes." onReintentar={recargar} />;
  if (!planes) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-44 rounded-xl border border-linea bg-superficie animate-pulse" />)}
      </div>
    );
  }
  if (planes.length === 0) {
    return (
      <p className="text-suave">
        Estamos publicando los planes. Mientras tanto,{' '}
        <Link to="/contacto" className="text-acento font-semibold hover:text-acento-fuerte">escríbenos</Link> y te contamos las
        opciones para tu zona.
      </p>
    );
  }
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {planes.slice(0, limite).map((plan) => <TarjetaPlan key={plan.id} plan={plan} />)}
    </div>
  );
};

export default ListaPlanes;
