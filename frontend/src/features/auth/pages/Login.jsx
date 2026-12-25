import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import PaginaCuenta from '../components/PaginaCuenta.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import CampoClave from '../../../shared/components/UI/CampoClave.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import api from '../../../shared/services/api.js';
import { alIngresar } from '../../../shared/utils/rutas.js';

const Login = () => {
  const { state } = useLocation();
  const [form, setForm] = useState({ correo: state?.correo || '', contraseña: '' });
  const [enviando, setEnviando] = useState(false);
  const { user, login } = useAuth();

  // Con la sesión abierta (o recién iniciada) se pasa a lo que venía a ver o al panel de su rol.
  if (user) return <Navigate to={alIngresar(user.rol, state?.volver)} replace />;

  const entrar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      const { data } = await api.post('/auth/login', form);
      login(data.user, data.token);
    } catch (err) {
      toast.error(err.response?.data?.message || 'No pudimos iniciar sesión. Intenta de nuevo.');
      setEnviando(false);
    }
  };

  return (
    <PaginaCuenta
      titulo="Ingresar"
      descripcion="Consulta tu servicio, tus facturas y tu soporte."
      pie={
        <>
          ¿Aún no tienes cuenta?{' '}
          <Link to="/registro" className="text-acento font-semibold hover:text-acento-fuerte">Regístrate</Link>
        </>
      }
    >
      <form onSubmit={entrar} className="space-y-5">
        <Campo
          etiqueta="Correo"
          type="email"
          autoComplete="email"
          value={form.correo}
          onChange={(e) => setForm({ ...form, correo: e.target.value })}
          placeholder="tu@correo.com"
          required
        />
        <CampoClave
          etiqueta="Contraseña"
          autoComplete="current-password"
          value={form.contraseña}
          onChange={(e) => setForm({ ...form, contraseña: e.target.value })}
          required
          lateral={
            <Link to="/forgot-password" className="text-sm text-acento hover:text-acento-fuerte">¿La olvidaste?</Link>
          }
        />
        <Boton type="submit" className="w-full" cargando={enviando} textoCargando="Ingresando…">Ingresar</Boton>
      </form>
    </PaginaCuenta>
  );
};

export default Login;
