import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import PaginaCuenta from '../components/PaginaCuenta.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import api from '../../../shared/services/api.js';

const volver = <Link to="/login" className="text-acento font-semibold hover:text-acento-fuerte">Volver a ingresar</Link>;

const ForgotPassword = () => {
  const [correo, setCorreo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(null);

  const pedir = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      const { data } = await api.post('/auth/recover-password', { correo: correo.trim() });
      setEnviado(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'No pudimos enviar el correo. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  if (enviado) {
    return (
      <PaginaCuenta titulo="Revisa tu correo" descripcion={enviado} pie={volver}>
        <p className="text-sm text-tenue">
          El enlace sirve durante 30 minutos. Si no lo ves, busca en la carpeta de correo no deseado.
        </p>
      </PaginaCuenta>
    );
  }

  return (
    <PaginaCuenta titulo="Recuperar contraseña" descripcion="Escribe el correo de tu cuenta y te enviamos un enlace para cambiarla." pie={volver}>
      <form onSubmit={pedir} className="space-y-5">
        <Campo etiqueta="Correo" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="email" required />
        <Boton type="submit" className="w-full" cargando={enviando} textoCargando="Enviando…">Enviar enlace</Boton>
      </form>
    </PaginaCuenta>
  );
};

export default ForgotPassword;
