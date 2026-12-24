import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { describirPlan } from '../../../shared/utils/formato.js';
import { useAuth } from '../../auth/context/AuthContext.jsx';

const vacio = { nombre: '', telefono: '', correo: '', direccion: '', mensaje: '', sitio_web: '' };

const SolicitarServicio = () => {
  const { state } = useLocation();
  const { user } = useAuth();
  const [planes, setPlanes] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [cargaFallida, setCargaFallida] = useState(false);
  const [form, setForm] = useState({
    ...vacio,
    // Con sesión abierta, sus datos ya van escritos.
    nombre: user?.nombre || '',
    telefono: user?.telefono || '',
    correo: user?.correo || '',
    zona_id: state?.zona_id ? String(state.zona_id) : '',
    plan_id: state?.plan_id ? String(state.plan_id) : '',
  });
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [enviada, setEnviada] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/planes/public'), api.get('/zonas/public')])
      .then(([p, z]) => {
        setPlanes(p.data);
        setZonas(z.data);
      })
      .catch(() => setCargaFallida(true));
  }, []);

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      await api.post('/solicitudes', { ...form, tipo: 'instalacion' });
      setEnviada({
        telefono: form.telefono.trim(),
        plan: planes.find((p) => String(p.id) === form.plan_id),
        zona: zonas.find((z) => String(z.id) === form.zona_id),
        direccion: form.direccion.trim(),
      });
      window.scrollTo({ top: 0 });
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos) setErrores(datos.campos);
      toast.error(datos?.message || 'No pudimos enviar tu solicitud. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  if (enviada) {
    return (
      <div className="max-w-xl mx-auto px-5 py-16 md:py-24">
        <h1 className="font-titulo text-4xl">Recibimos tu solicitud</h1>
        <p className="text-suave mt-4 leading-relaxed">
          Te llamaremos al <strong className="text-texto">{enviada.telefono}</strong> para confirmar los datos y
          acordar el día de la instalación.
        </p>
        <dl className="mt-8 border-t border-linea text-sm">
          {enviada.plan && (
            <div className="flex justify-between gap-4 py-3 border-b border-linea">
              <dt className="text-suave">Plan</dt>
              <dd className="text-right">{describirPlan(enviada.plan)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4 py-3 border-b border-linea">
            <dt className="text-suave">Zona</dt>
            <dd className="text-right">{enviada.zona?.nombre}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3 border-b border-linea">
            <dt className="text-suave">Dirección</dt>
            <dd className="text-right">{enviada.direccion}</dd>
          </div>
        </dl>
        <Boton a="/" variante="secundario" className="mt-8">Volver al inicio</Boton>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-5 py-14 md:py-20">
      <h1 className="font-titulo text-4xl md:text-5xl">Pedir instalación</h1>
      <p className="text-suave mt-3 mb-8 leading-relaxed">
        Déjanos tus datos y te llamamos para confirmar y agendar el día.
      </p>

      {cargaFallida && (
        <p className="mb-6 text-sm text-peligro bg-peligro-suave rounded-lg px-4 py-3">
          No pudimos cargar los planes y las zonas. Recarga la página en un momento.
        </p>
      )}

      <form onSubmit={enviar} noValidate className="space-y-5">
        <Campo como="select" etiqueta="Barrio o sector" value={form.zona_id} onChange={cambiar('zona_id')} error={errores.zona_id} required>
          <option value="">Elige tu zona</option>
          {zonas.map((z) => (
            <option key={z.id} value={z.id}>{z.nombre}</option>
          ))}
        </Campo>

        <Campo
          etiqueta="Dirección"
          value={form.direccion}
          onChange={cambiar('direccion')}
          error={errores.direccion}
          placeholder="Calle, número, apartamento o casa"
          autoComplete="street-address"
          required
        />

        <Campo como="select" etiqueta="Plan" value={form.plan_id} onChange={cambiar('plan_id')} error={errores.plan_id}>
          <option value="">Todavía no sé, quiero que me asesoren</option>
          {planes.map((p) => (
            <option key={p.id} value={p.id}>{describirPlan(p)}</option>
          ))}
        </Campo>

        <div className="grid sm:grid-cols-2 gap-5">
          <Campo etiqueta="Nombre" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} autoComplete="name" required />
          <Campo
            etiqueta="Teléfono"
            type="tel"
            value={form.telefono}
            onChange={cambiar('telefono')}
            error={errores.telefono}
            autoComplete="tel"
            inputMode="tel"
            required
          />
        </div>

        <Campo
          etiqueta="Correo"
          opcional
          type="email"
          value={form.correo}
          onChange={cambiar('correo')}
          error={errores.correo}
          autoComplete="email"
        />

        <Campo
          como="textarea"
          etiqueta="Algo que debamos saber"
          opcional
          value={form.mensaje}
          onChange={cambiar('mensaje')}
          error={errores.mensaje}
          placeholder="Por ejemplo: horario en que te podemos llamar"
          maxLength={1000}
        />

        {/* Campo trampa para robots: oculto para las personas. */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="sitio_web">No llenar</label>
          <input id="sitio_web" tabIndex={-1} autoComplete="off" value={form.sitio_web} onChange={cambiar('sitio_web')} />
        </div>

        <Boton type="submit" cargando={enviando} textoCargando="Enviando…" className="w-full">
          Enviar solicitud
        </Boton>
        <p className="text-xs text-tenue">
          Usamos tus datos solo para contactarte por esta solicitud. ¿Prefieres preguntar algo primero?{' '}
          <Link to="/contacto" className="text-acento">Escríbenos</Link>.
        </p>
      </form>
    </div>
  );
};

export default SolicitarServicio;
