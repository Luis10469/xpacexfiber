import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { fechaConHora } from '../../../shared/utils/formato.js';
import { MB_MAXIMOS, medirVelocidad } from '../utils/medirVelocidad.js';
import { mbpsDelPlan, textoMbps } from '../utils/velocidad.js';

// Por debajo de esta parte del plan se sugiere repetir la prueba o pedir ayuda.
const POCO = 0.7;

const Medida = ({ etiqueta, valor, unidad, midiendo }) => (
  <div>
    <dt className="text-sm text-suave flex items-center gap-1.5">
      {etiqueta}
      {midiendo && <span className="w-1.5 h-1.5 rounded-full bg-acento animate-pulse" aria-hidden="true" />}
    </dt>
    <dd className={`mt-1 ${midiendo ? 'text-suave' : ''}`}>
      <span className="text-3xl font-semibold tracking-tight tabular-nums">{valor ?? '–'}</span>
      <span className="text-sm text-suave ml-1">{unidad}</span>
    </dd>
  </div>
);

const Conclusion = ({ medida, plan, onPedirAyuda }) => {
  const contratados = mbpsDelPlan(plan);
  if (!contratados) return null;
  const parte = medida.bajada / contratados;
  return (
    <div className="mt-6 pt-5 border-t border-linea text-sm leading-relaxed">
      <p>
        Mediste el <strong>{Math.round(parte * 100)} %</strong> de la velocidad de tu plan ({plan}).
      </p>
      {parte < POCO && (
        <>
          <p className="text-suave mt-1">
            Por wifi casi siempre llega menos. Repítela cerca del router, o con cable, y sin otras descargas. Si sigue igual, avísanos.
          </p>
          <Boton variante="secundario" tamano="sm" className="mt-3" onClick={onPedirAyuda}>Pedir ayuda con esta medida</Boton>
        </>
      )}
    </div>
  );
};

/** Prueba de velocidad real, hecha desde el navegador de quien la pide. */
const PruebaVelocidad = ({ plan }) => {
  const [estado, setEstado] = useState('lista'); // lista | midiendo | terminada | fallo
  const [medida, setMedida] = useState({});
  const control = useRef(null);
  const navigate = useNavigate();

  // Al salir de la pantalla se corta la medición.
  useEffect(() => () => control.current?.abort(), []);

  const medir = async () => {
    const actual = new AbortController();
    control.current = actual;
    setMedida({});
    setEstado('midiendo');
    try {
      const final = await medirVelocidad({ senal: actual.signal, alAvanzar: setMedida });
      setMedida({ ...final, cuando: new Date().toISOString() });
      setEstado('terminada');
    } catch {
      if (control.current !== actual) return;
      setMedida({});
      setEstado(actual.signal.aborted ? 'lista' : 'fallo');
    }
  };

  const pedirAyuda = () =>
    navigate('/cliente/tickets', {
      state: {
        nuevo: {
          asunto: 'El internet va más lento que mi plan',
          categoria: 'Conexión',
          descripcion: `Medí la velocidad el ${fechaConHora(medida.cuando)}: bajada ${textoMbps(medida.bajada)} Mbps, subida ${textoMbps(medida.subida)} Mbps, respuesta ${Math.round(medida.respuesta)} ms. Mi plan es de ${plan}.`,
        },
      },
    });

  const midiendo = estado === 'midiendo';
  const mbps = (valor) => (valor === undefined ? undefined : textoMbps(valor));

  return (
    <section className="bg-superficie border border-linea rounded-xl p-5 md:p-6">
      <h2 className="font-semibold">Prueba de velocidad</h2>
      <p className="text-sm text-suave mt-1 leading-relaxed">
        Mide la conexión de este aparato, en este momento. Puede gastar hasta {MB_MAXIMOS} MB: hazla con tu wifi, no con datos del celular.
      </p>

      <dl className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-5">
        <Medida etiqueta="Bajada" valor={mbps(medida.bajada)} unidad="Mbps" midiendo={midiendo && medida.fase === 'bajada'} />
        <Medida etiqueta="Subida" valor={mbps(medida.subida)} unidad="Mbps" midiendo={midiendo && medida.fase === 'subida'} />
        <Medida
          etiqueta="Respuesta"
          valor={medida.respuesta === undefined ? undefined : Math.round(medida.respuesta)}
          unidad="ms"
          midiendo={midiendo && medida.fase === 'respuesta'}
        />
      </dl>

      {estado === 'terminada' && <Conclusion medida={medida} plan={plan} onPedirAyuda={pedirAyuda} />}
      {estado === 'fallo' && (
        <p className="mt-5 text-sm text-peligro" role="alert">
          No pudimos medir ahora. Revisa tu conexión y vuelve a intentarlo en un momento.
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        {midiendo ? (
          <Boton variante="secundario" onClick={() => control.current?.abort()}>Detener</Boton>
        ) : (
          <Boton onClick={medir}>{estado === 'terminada' ? 'Medir otra vez' : 'Medir ahora'}</Boton>
        )}
        <p className="text-xs text-tenue" aria-live="polite">
          {midiendo ? 'Midiendo, tarda unos 20 segundos…' : 'Se mide contra los servidores de Cloudflare.'}
        </p>
      </div>
    </section>
  );
};

export default PruebaVelocidad;
