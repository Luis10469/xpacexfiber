import Boton from '../../../shared/components/UI/Boton.jsx';

/** Para quien ya tiene cuenta pero todavía no tiene internet con nosotros. */
const SinPlan = () => (
  <section className="bg-superficie border border-linea rounded-xl p-6 md:p-8">
    <h2 className="font-titulo text-2xl">Todavía no tienes un plan</h2>
    <p className="text-suave mt-2 max-w-xl leading-relaxed">
      Pide la instalación y te llamamos para acordar el día. Cuando quede lista, aquí verás tu plan y tus facturas.
    </p>
    <div className="mt-6 flex flex-wrap gap-3">
      <Boton a="/solicitar">Pedir instalación</Boton>
      <Boton variante="secundario" a="/planes">Ver planes</Boton>
    </div>
  </section>
);

export default SinPlan;
