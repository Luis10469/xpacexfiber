import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../../../shared/services/api.js';

const campo =
  'w-full px-4 py-3 bg-superficie border border-linea rounded-lg text-texto placeholder:text-tenue focus:outline-none focus:border-acento transition-colors';

const Login = () => {
  const [form, setForm] = useState({ correo: '', contraseña: '' });
  const [loading, setLoading] = useState(false);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      login(data.user, data.token);
      navigate(data.user.rol === 'admin' ? '/admin' : '/cliente');
    } catch (err) {
      toast.error(err.response?.data?.message || 'No pudimos iniciar sesión. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 py-16 md:py-24 flex justify-center">
      <div className="w-full max-w-sm">
        <h1 className="font-titulo text-4xl">Ingresar</h1>
        <p className="text-suave mt-2 mb-8">Consulta tu servicio, tus facturas y tus solicitudes.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="correo" className="block text-sm font-semibold mb-1.5">Correo</label>
            <input
              id="correo"
              type="email"
              autoComplete="email"
              value={form.correo}
              onChange={(e) => setForm({ ...form, correo: e.target.value })}
              placeholder="tu@correo.com"
              required
              className={campo}
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="clave" className="text-sm font-semibold">Contraseña</label>
              <Link to="/forgot-password" className="text-sm text-acento hover:text-acento-fuerte">
                ¿La olvidaste?
              </Link>
            </div>
            <div className="relative">
              <input
                id="clave"
                type={mostrarPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={form.contraseña}
                onChange={(e) => setForm({ ...form, contraseña: e.target.value })}
                required
                className={`${campo} pr-12`}
              />
              <button
                type="button"
                onClick={() => setMostrarPassword(!mostrarPassword)}
                aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-tenue hover:text-texto transition-colors"
              >
                {mostrarPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-acento text-sobre-acento hover:bg-acento-fuerte font-semibold py-3 rounded-full transition-colors disabled:opacity-60"
          >
            {loading ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>

        <p className="text-sm text-suave mt-8 pt-6 border-t border-linea">
          ¿Aún no tienes cuenta?{' '}
          <Link to="/registro" className="text-acento font-semibold hover:text-acento-fuerte">
            Regístrate
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
