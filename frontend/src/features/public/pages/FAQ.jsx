import { Link } from 'react-router-dom';
import PreguntasFrecuentes from '../components/PreguntasFrecuentes.jsx';

const FAQ = () => (
  <div className="max-w-3xl mx-auto px-5 py-14 md:py-20">
    <h1 className="font-titulo text-4xl md:text-5xl mb-10">Preguntas frecuentes</h1>
    <PreguntasFrecuentes />
    <p className="mt-10 text-suave">
      ¿No está tu pregunta?{' '}
      <Link to="/contacto" className="text-acento font-semibold hover:text-acento-fuerte">Escríbenos</Link>
    </p>
  </div>
);

export default FAQ;
