import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PaginaCuenta from '../components/PaginaCuenta.jsx';
import CampoClave from '../../../shared/components/UI/CampoClave.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import api from '../../../shared/services/api.js';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ nueva: '', repetida: '' });
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const encontrados = {};
    if (form.nueva.length < 8) encontrados.nueva = 'La contraseña debe tener al menos 8 caracteres.';
    if (form.repetida !== form.nueva) encontrados.repetida = 'No coincide con la de arriba.';
    setErrores(encontrados);
    if (Object.keys(encontrados).length) return;

    setEnviando(true);
    try {
      await api.post('/auth/reset-password', { token, contraseña: form.nueva });
      toast.success('Contraseña cambiada. Ya puedes ingresar.');
      navigate('/login', { replace: true });
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos?.contraseña) setErrores({ nueva: datos.campos.contraseña });
      else toast.error(datos?.message || 'No pudimos cambiar la contraseña. Intenta de nuevo.');
      setEnviando(false);
    }
  };

  return (
    <PaginaCuenta
      titulo="Nueva contraseña"
      descripcion="Escríbela dos veces para confirmar."
      pie={
        <>
          ¿El enlace ya no sirve?{' '}
          <Link to="/forgot-password" className="text-acento font-semibold hover:text-acento-fuerte">Pide otro</Link>
        </>
      }
    >
      <form onSubmit={guardar} noValidate className="space-y-5">
        <CampoClave etiqueta="Nueva contraseña" value={form.nueva} onChange={cambiar('nueva')} error={errores.nueva} ayuda="Mínimo 8 caracteres." autoComplete="new-password" />
        <CampoClave etiqueta="Repítela" value={form.repetida} onChange={cambiar('repetida')} error={errores.repetida} autoComplete="new-password" />
        <Boton type="submit" className="w-full" cargando={enviando} textoCargando="Guardando…">Cambiar contraseña</Boton>
      </form>
    </PaginaCuenta>
  );
};

export default ResetPassword;
