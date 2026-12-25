import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Boton from '../../../shared/components/UI/Boton.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';

/**
 * El cliente avisa que ya pagó. `ruta` es la de su factura: con sesión o por el
 * enlace. `onAvisado` trae la factura de nuevo; hasta que llegue, el botón espera.
 */
const AvisarPago = ({ ruta, onAvisado, onVolver, className = '' }) => {
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const titulo = useRef(null);

  // El botón que abrió esto ya no está: el foco pasa aquí, sin abrir el teclado del celular.
  useEffect(() => titulo.current.focus(), []);

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      const { data } = await api.post(ruta, { nota });
      toast.success(data.message);
      await onAvisado();
    } catch (err) {
      toast.error(err.response?.data?.message || 'El aviso no salió. Inténtalo de nuevo.');
      // Ya la habían avisado, pagado o anulado: se muestra como quedó.
      if (err.response?.status === 409) await onAvisado();
      else setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className={className}>
      <h3 ref={titulo} tabIndex={-1} className="font-semibold focus:outline-none">Avisar que pagaste</h3>
      <p className="text-sm text-suave mt-1 mb-4">Revisamos que el pago haya llegado y te confirmamos.</p>
      <Campo
        etiqueta="¿Cómo pagaste?"
        opcional
        placeholder="Por dónde y la referencia"
        maxLength={200}
        value={nota}
        onChange={(e) => setNota(e.target.value)}
      />
      <div className="flex flex-wrap justify-end gap-3 mt-5">
        <Boton variante="secundario" onClick={onVolver}>Volver</Boton>
        <Boton type="submit" cargando={enviando} textoCargando="Avisando…">Avisar que pagué</Boton>
      </div>
    </form>
  );
};

export default AvisarPago;
