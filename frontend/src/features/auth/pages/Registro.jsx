import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PaginaCuenta from '../components/PaginaCuenta.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import CampoClave from '../../../shared/components/UI/CampoClave.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import api from '../../../shared/services/api.js';

const Registro = () => {
  const [form, setForm] = useState({ nombre: '', correo: '', telefono: '', contraseña: '' });
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const registrar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      await api.post('/auth/register', form);
      toast.success('Tu cuenta está lista. Ingresa con tu correo.');
      navigate('/login', { state: { correo: form.correo.trim() } });
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos) setErrores(datos.campos);
      else toast.error(datos?.message || 'No pudimos crear la cuenta. Intenta de nuevo.');
      setEnviando(false);
    }
  };

  return (
    <PaginaCuenta
      titulo="Crear cuenta"
      descripcion="Para ver tu servicio y tus facturas, y pedir ayuda cuando algo falle."
      pie={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-acento font-semibold hover:text-acento-fuerte">Ingresa</Link>
        </>
      }
    >
      <form onSubmit={registrar} noValidate className="space-y-5">
        <Campo etiqueta="Nombre" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} autoComplete="name" maxLength={100} />
        <Campo etiqueta="Correo" type="email" value={form.correo} onChange={cambiar('correo')} error={errores.correo} autoComplete="email" />
        <Campo
          etiqueta="Teléfono"
          opcional
          type="tel"
          inputMode="tel"
          value={form.telefono}
          onChange={cambiar('telefono')}
          error={errores.telefono}
          autoComplete="tel"
          maxLength={20}
        />
        <CampoClave
          etiqueta="Contraseña"
          value={form.contraseña}
          onChange={cambiar('contraseña')}
          error={errores.contraseña}
          ayuda="Mínimo 8 caracteres."
          autoComplete="new-password"
        />
        <Boton type="submit" className="w-full" cargando={enviando} textoCargando="Creando…">Crear cuenta</Boton>
      </form>
    </PaginaCuenta>
  );
};

export default Registro;
