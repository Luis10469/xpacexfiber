import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ListaPlanes from '../components/ListaPlanes.jsx';
import PreguntasFrecuentes from '../components/PreguntasFrecuentes.jsx';

// Lo que la empresa ya promete en sus preguntas frecuentes; nada inventado.
const compromisos = [
  { titulo: 'Instalación en 24 a 48 horas', texto: 'Hábiles, después de confirmar el servicio.' },
  { titulo: 'Cambias de plan cuando quieras', texto: 'Según la disponibilidad de tu zona.' },
  { titulo: 'Soporte con seguimiento', texto: 'Creas un ticket desde tu cuenta y ves en qué va.' },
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

const Inicio = () => (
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
      <ListaPlanes limite={4} />
    </section>

    <section className="py-12 border-t border-linea grid md:grid-cols-[0.8fr_1.2fr] gap-8">
      <div>
        <h2 className="font-titulo text-3xl">Preguntas frecuentes</h2>
        <Link to="/faq" className="inline-block mt-3 text-sm text-acento font-semibold hover:text-acento-fuerte">
          Ver todas las preguntas
        </Link>
      </div>
      <PreguntasFrecuentes />
    </section>
  </div>
);

export default Inicio;
