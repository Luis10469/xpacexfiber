import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import api from '../../../shared/services/api.js';

const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

// Lo que la empresa ya promete en sus preguntas frecuentes; nada inventado.
const compromisos = [
  { titulo: 'Instalación en 24 a 48 horas', texto: 'Hábiles, después de confirmar el servicio.' },
  { titulo: 'Cambias de plan cuando quieras', texto: 'Según la disponibilidad de tu zona.' },
  { titulo: 'Soporte con seguimiento', texto: 'Creas un ticket desde tu cuenta y ves en qué va.' },
];

const faqs = [
  {
    pregunta: '¿Cómo contrato el servicio?',
    respuesta:
      'Primero consulta la cobertura en tu zona. Si hay disponibilidad, revisa los planes y comienza el proceso de contratación.',
  },
  {
    pregunta: '¿Cuánto tarda la instalación?',
    respuesta: 'Normalmente se programa entre 24 y 48 horas hábiles después de confirmar el servicio.',
  },
  {
    pregunta: '¿Qué métodos de pago manejan?',
    respuesta:
      'Puedes consultarlos durante la contratación o comunicarte con nuestro equipo de soporte.',
  },
  {
    pregunta: '¿Puedo cambiar de plan?',
    respuesta: 'Sí. Puedes solicitar el cambio según la disponibilidad y las condiciones de tu servicio.',
  },
  {
    pregunta: '¿Qué hago si tengo problemas con mi internet?',
    respuesta: 'Contacta a soporte o crea un ticket desde tu cuenta para que te ayudemos.',
  },
];

const ConsultaCobertura = () => {
  const [lugar, setLugar] = useState('');
  const navigate = useNavigate();

  const consultar = (e) => {
    e.preventDefault();
    navigate('/cobertura', { state: { busqueda: lugar.trim() } });
  };

  return (
    <form
      onSubmit={consultar}
      className="flex items-center bg-superficie border border-linea rounded-full p-1.5 max-w-md"
    >
      <label htmlFor="lugar" className="sr-only">Barrio o dirección</label>
      <input
        id="lugar"
        value={lugar}
        onChange={(e) => setLugar(e.target.value)}
        placeholder="¿En qué barrio vives?"
        className="flex-1 min-w-0 bg-transparent px-4 py-2 text-sm text-texto placeholder:text-tenue focus:outline-none"
      />
      <button
        type="submit"
        className="shrink-0 bg-acento text-sobre-acento hover:bg-acento-fuerte text-sm font-semibold px-5 py-2.5 rounded-full transition-colors"
      >
        Ver cobertura
      </button>
    </form>
  );
};

const TarjetaPlan = ({ plan }) => (
  <article className="bg-superficie border border-linea rounded-xl p-6 flex flex-col">
    <p className="text-sm text-suave">{plan.nombre}</p>
    <p className="font-titulo text-4xl mt-1">{plan.velocidad}</p>
    <p className="mt-2 font-semibold">
      {pesos.format(plan.precio)} <span className="font-normal text-suave">al mes</span>
    </p>
    {plan.descripcion && <p className="text-sm text-tenue mt-3 leading-relaxed">{plan.descripcion}</p>}
    <Link
      to="/contacto"
      className="mt-6 text-sm font-semibold text-acento hover:text-acento-fuerte transition-colors"
    >
      Quiero este plan →
    </Link>
  </article>
);

const Planes = () => {
  const [planes, setPlanes] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api
      .get('/planes/public')
      .then(({ data }) => setPlanes(data))
      .catch(() => setError(true));
  }, []);

  if (error) {
    return <p className="text-suave">No pudimos cargar los planes. Intenta de nuevo en un momento.</p>;
  }
  if (planes === null) {
    return (
      <div className="grid md:grid-cols-3 gap-4" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-44 rounded-xl border border-linea bg-superficie animate-pulse" />
        ))}
      </div>
    );
  }
  if (planes.length === 0) {
    return (
      <p className="text-suave">
        Estamos publicando los planes. Mientras tanto,{' '}
        <Link to="/contacto" className="text-acento font-semibold">escríbenos</Link> y te contamos las opciones para tu zona.
      </p>
    );
  }
  return (
    <div className="grid md:grid-cols-3 gap-4">
      {planes.slice(0, 3).map((plan) => (
        <TarjetaPlan key={plan.id} plan={plan} />
      ))}
    </div>
  );
};

const Inicio = () => {
  const [abierta, setAbierta] = useState(null);

  return (
    <div className="max-w-6xl mx-auto px-5">
      <section className="grid md:grid-cols-[1.15fr_0.85fr] gap-10 md:gap-16 py-14 md:py-20 items-end">
        <div>
          <h1 className="font-titulo text-4xl md:text-6xl leading-[1.05] tracking-tight">
            El internet de tu barrio, hecho con fibra.
          </h1>
          <p className="text-suave text-lg mt-5 mb-8 max-w-lg leading-relaxed">
            Instalamos, respondemos y arreglamos rápido porque estamos cerca. Revisa si ya llegamos a tu dirección.
          </p>
          <ConsultaCobertura />
        </div>

        <ul className="border-t border-linea">
          {compromisos.map((c) => (
            <li key={c.titulo} className="py-4 border-b border-linea">
              <p className="font-semibold">{c.titulo}</p>
              <p className="text-sm text-suave mt-0.5">{c.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="py-12 border-t border-linea">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-titulo text-3xl">Planes</h2>
          <Link to="/planes" className="text-sm text-acento font-semibold hover:text-acento-fuerte">
            Ver todos
          </Link>
        </div>
        <Planes />
      </section>

      <section className="py-12 border-t border-linea grid md:grid-cols-[0.8fr_1.2fr] gap-8">
        <div>
          <h2 className="font-titulo text-3xl">Preguntas frecuentes</h2>
          <Link to="/faq" className="inline-block mt-3 text-sm text-acento font-semibold hover:text-acento-fuerte">
            Ver todas las preguntas
          </Link>
        </div>
        <div className="border-t border-linea">
          {faqs.map((faq, i) => {
            const estaAbierta = abierta === i;
            return (
              <div key={faq.pregunta} className="border-b border-linea">
                <button
                  type="button"
                  onClick={() => setAbierta(estaAbierta ? null : i)}
                  aria-expanded={estaAbierta}
                  className="w-full flex items-center justify-between gap-4 py-4 text-left"
                >
                  <span className="font-semibold">{faq.pregunta}</span>
                  <Plus
                    size={18}
                    className={`shrink-0 text-acento transition-transform ${estaAbierta ? 'rotate-45' : ''}`}
                  />
                </button>
                {estaAbierta && <p className="pb-5 text-suave leading-relaxed">{faq.respuesta}</p>}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default Inicio;
