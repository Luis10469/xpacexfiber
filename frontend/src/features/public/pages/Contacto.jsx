import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';

const vacio = { nombre: '', telefono: '', correo: '', mensaje: '', sitio_web: '' };

const Contacto = () => {
  const [form, setForm] = useState(vacio);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      await api.post('/solicitudes', { ...form, tipo: 'contacto' });
      setEnviado(true);
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos) setErrores(datos.campos);
      toast.error(datos?.message || 'No pudimos enviar tu mensaje. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 py-14 md:py-20 grid md:grid-cols-[0.9fr_1.1fr] gap-12">
      <div>
        <h1 className="font-titulo text-4xl md:text-5xl">Contacto</h1>
        <p className="text-suave mt-4 leading-relaxed max-w-md">
          Pregúntanos lo que necesites sobre planes, cobertura o tu servicio. Te respondemos por el medio que nos
          dejes.
        </p>
        <div className="mt-8 border-t border-linea pt-6 space-y-3 text-sm">
          <p>
            <span className="text-suave">¿Ya sabes qué plan quieres? </span>
            <Link to="/solicitar" className="text-acento font-semibold hover:text-acento-fuerte">Pide la instalación</Link>
          </p>
          <p>
            <span className="text-suave">¿Ya eres cliente y tienes una falla? </span>
            <Link to="/login" className="text-acento font-semibold hover:text-acento-fuerte">Crea un ticket desde tu cuenta</Link>
          </p>
        </div>
      </div>

      {enviado ? (
        <div className="border-t border-linea pt-6 md:border-t-0 md:pt-0">
          <h2 className="font-titulo text-3xl">Mensaje enviado</h2>
          <p className="text-suave mt-3">Gracias, {form.nombre.trim().split(' ')[0]}. Te responderemos pronto.</p>
          <Boton
            variante="secundario"
            className="mt-6"
            onClick={() => {
              setForm(vacio);
              setEnviado(false);
            }}
          >
            Enviar otro mensaje
          </Boton>
        </div>
      ) : (
        <form onSubmit={enviar} noValidate className="space-y-5">
          <Campo etiqueta="Nombre" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} autoComplete="name" required />
          <div className="grid sm:grid-cols-2 gap-5">
            <Campo
              etiqueta="Teléfono"
              type="tel"
              inputMode="tel"
              value={form.telefono}
              onChange={cambiar('telefono')}
              error={errores.telefono}
              autoComplete="tel"
            />
            <Campo
              etiqueta="Correo"
              type="email"
              value={form.correo}
              onChange={cambiar('correo')}
              error={errores.correo}
              autoComplete="email"
            />
          </div>
          <p className="text-xs text-tenue -mt-2">Déjanos al menos uno de los dos para responderte.</p>
          <Campo
            como="textarea"
            etiqueta="Mensaje"
            value={form.mensaje}
            onChange={cambiar('mensaje')}
            error={errores.mensaje}
            maxLength={1000}
            required
          />
          <div className="hidden" aria-hidden="true">
            <label htmlFor="sitio_web_contacto">No llenar</label>
            <input id="sitio_web_contacto" tabIndex={-1} autoComplete="off" value={form.sitio_web} onChange={cambiar('sitio_web')} />
          </div>
          <Boton type="submit" cargando={enviando} textoCargando="Enviando…">Enviar mensaje</Boton>
        </form>
      )}
    </div>
  );
};

export default Contacto;
