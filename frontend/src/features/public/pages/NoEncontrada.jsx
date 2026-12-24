import Boton from '../../../shared/components/UI/Boton.jsx';

const NoEncontrada = () => (
  <div className="max-w-xl mx-auto px-5 py-20 md:py-28">
    <h1 className="font-titulo text-4xl">Esta página no existe</h1>
    <p className="text-suave mt-3 mb-8 leading-relaxed">Puede que el enlace esté mal escrito o que la hayamos movido.</p>
    <Boton a="/">Ir al inicio</Boton>
  </div>
);

export default NoEncontrada;
