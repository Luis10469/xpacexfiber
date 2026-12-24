import Boton from '../../../shared/components/UI/Boton.jsx';
import ListaPlanes from '../components/ListaPlanes.jsx';

const Planes = () => (
  <div className="max-w-6xl mx-auto px-5 py-14 md:py-20">
    <h1 className="font-titulo text-4xl md:text-5xl">Planes</h1>
    <p className="text-suave mt-3 mb-10 max-w-xl leading-relaxed">
      Elige la velocidad que te sirve. Si no estás seguro, pide la instalación sin escoger plan y te ayudamos a decidir.
    </p>
    <ListaPlanes />
    <section className="mt-14 pt-10 border-t border-linea flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
      <div>
        <h2 className="font-titulo text-2xl">¿Llegamos a tu barrio?</h2>
        <p className="text-suave mt-1">Revísalo antes de pedir el servicio.</p>
      </div>
      <Boton variante="secundario" a="/cobertura">Ver cobertura</Boton>
    </section>
  </div>
);

export default Planes;
