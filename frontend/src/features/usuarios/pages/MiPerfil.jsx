import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import useDatos from '../../../shared/hooks/useDatos.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import CampoClave from '../../../shared/components/UI/CampoClave.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { useAuth } from '../../auth/context/AuthContext.jsx';

const AYUDA_CORREO = {
  admin: 'Con este correo entras. Desde aquí no se cambia.',
  tecnico: 'Con este correo entras. Si necesitas otro, pídelo a administración.',
  cliente: 'Con este correo entras. Si necesitas otro, escríbenos por Soporte.',
};

const Seccion = ({ titulo, descripcion, children }) => (
  <section className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] gap-x-10 gap-y-5 py-8 border-t border-linea">
    <div>
      <h2 className="font-semibold">{titulo}</h2>
      <p className="text-sm text-suave mt-1">{descripcion}</p>
    </div>
    {children}
  </section>
);

/** Formulario que envía `form` y muestra los errores del servidor en su campo. */
const useFormulario = (inicial) => {
  const [form, setForm] = useState(inicial);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const enviar = async (accion, mensaje) => {
    setGuardando(true);
    try {
      return await accion();
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos) setErrores(datos.campos);
      else toast.error(datos?.message || mensaje);
      return null;
    } finally {
      setGuardando(false);
    }
  };

  return { form, setForm, errores, setErrores, guardando, cambiar, enviar };
};

const MisDatos = ({ cuenta, onGuardado }) => {
  const { form, errores, guardando, cambiar, enviar } = useFormulario({ nombre: cuenta.nombre || '', telefono: cuenta.telefono || '' });
  const sinCambios = form.nombre === (cuenta.nombre || '') && form.telefono === (cuenta.telefono || '');

  const guardar = async (e) => {
    e.preventDefault();
    const respuesta = await enviar(() => api.put('/usuarios/yo', form), 'No se pudieron guardar tus datos.');
    if (respuesta) {
      toast.success('Datos guardados');
      onGuardado(respuesta.data);
    }
  };

  return (
    <form onSubmit={guardar} noValidate className="space-y-4">
      <Campo etiqueta="Nombre" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} autoComplete="name" maxLength={100} />
      <Campo etiqueta="Teléfono" opcional type="tel" inputMode="tel" value={form.telefono} onChange={cambiar('telefono')} error={errores.telefono} autoComplete="tel" maxLength={20} />
      <Campo etiqueta="Correo" value={cuenta.correo} disabled ayuda={AYUDA_CORREO[cuenta.rol]} />
      <Boton type="submit" disabled={sinCambios} cargando={guardando} textoCargando="Guardando…">Guardar datos</Boton>
    </form>
  );
};

const vacia = { actual: '', nueva: '', repetida: '' };

const MiContrasena = () => {
  const { renovarSesion } = useAuth();
  const { form, setForm, errores, setErrores, guardando, cambiar, enviar } = useFormulario(vacia);

  const guardar = async (e) => {
    e.preventDefault();
    if (form.nueva !== form.repetida) {
      setErrores({ repetida: 'No coincide con la nueva.' });
      return;
    }
    const respuesta = await enviar(
      () => api.put('/usuarios/yo/contrasena', { actual: form.actual, nueva: form.nueva }),
      'No se pudo cambiar la contraseña.'
    );
    if (respuesta) {
      renovarSesion(respuesta.data.token);
      toast.success('Contraseña cambiada');
      setForm(vacia);
    }
  };

  return (
    <form onSubmit={guardar} noValidate className="space-y-4">
      <CampoClave etiqueta="Contraseña actual" value={form.actual} onChange={cambiar('actual')} error={errores.actual} autoComplete="current-password" />
      <CampoClave etiqueta="Nueva contraseña" value={form.nueva} onChange={cambiar('nueva')} error={errores.nueva} ayuda="Mínimo 8 caracteres." autoComplete="new-password" />
      <CampoClave etiqueta="Repite la nueva" value={form.repetida} onChange={cambiar('repetida')} error={errores.repetida} autoComplete="new-password" />
      <Boton type="submit" disabled={!form.actual || !form.nueva} cargando={guardando} textoCargando="Guardando…">Cambiar contraseña</Boton>
    </form>
  );
};

/** La cuenta propia. Es la misma pantalla para administrador, técnico y cliente. */
const MiPerfil = () => {
  const { user, actualizarUsuario } = useAuth();
  const { datos, error, recargar } = useDatos('/usuarios/yo');
  const [cuenta, setCuenta] = useState(null);

  useEffect(() => {
    if (datos) setCuenta(datos);
  }, [datos]);

  const alGuardar = (nueva) => {
    setCuenta(nueva);
    actualizarUsuario({ nombre: nueva.nombre, telefono: nueva.telefono });
  };

  return (
    <div className="max-w-3xl">
      <EncabezadoPagina titulo="Mi perfil" descripcion="Tus datos de contacto y tu contraseña." />
      {error && <ErrorCarga mensaje="No se pudieron cargar tus datos." onReintentar={recargar} />}
      {!cuenta && !error && <div className="h-80 rounded-xl bg-superficie border border-linea animate-pulse" />}
      {cuenta && (
        <>
          <Seccion titulo="Datos" descripcion={user?.rol === 'cliente' ? 'Los usamos para llamarte cuando haya algo con tu servicio.' : 'Así te ven las demás personas del equipo.'}>
            <MisDatos cuenta={cuenta} onGuardado={alGuardar} />
          </Seccion>
          <Seccion titulo="Contraseña" descripcion="Cámbiala si crees que otra persona la sabe. Se cierran las sesiones abiertas en otros equipos.">
            <MiContrasena />
          </Seccion>
        </>
      )}
    </div>
  );
};

export default MiPerfil;
