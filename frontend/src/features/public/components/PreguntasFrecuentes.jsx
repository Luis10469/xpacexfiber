import { useState } from 'react';
import { Plus } from 'lucide-react';
import { faqs } from '../faqs.js';

/** Preguntas que se abren de a una. */
const PreguntasFrecuentes = () => {
  const [abierta, setAbierta] = useState(null);
  return (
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
              <Plus size={18} className={`shrink-0 text-acento transition-transform ${estaAbierta ? 'rotate-45' : ''}`} />
            </button>
            {estaAbierta && <p className="pb-5 text-suave leading-relaxed">{faq.respuesta}</p>}
          </div>
        );
      })}
    </div>
  );
};

export default PreguntasFrecuentes;
