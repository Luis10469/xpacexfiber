import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { enlaceWhatsapp, mostrarWhatsapp } from '../../../shared/utils/whatsapp.js';

/** El número al que los clientes escriben para pedir ayuda o mandar un comprobante. */
const WhatsappEmpresa = ({ inicial }) => {
  const [guardado, setGuardado] = useState(inicial);
  const [numero, setNumero] = useState(mostrarWhatsapp(inicial));
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    setGuardando(true);
    try {
      const { data } = await api.put('/configuracion', { whatsapp: numero });
      setGuardado(data.whatsapp);
      setNumero(mostrarWhatsapp(data.whatsapp));
      toast.success(data.whatsapp ? 'Número guardado' : 'WhatsApp desactivado');
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos?.whatsapp) setError(datos.campos.whatsapp);
      else toast.error(datos?.message || 'No se pudo guardar el número.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={guardar} noValidate className="bg-superficie border border-linea rounded-xl p-6">
      <h2 className="font-titulo text-xl">WhatsApp de la empresa</h2>
      <p className="text-sm text-suave mt-1 mb-5">
        Al pedir ayuda, el cliente elige si lo atienden en el sitio o en este número. También sale en las facturas.
      </p>
      <Campo
        etiqueta="Número"
        type="tel"
        value={numero}
        onChange={(e) => {
          setNumero(e.target.value);
          setError('');
        }}
        error={error}
        ayuda="Si lo dejas vacío, no se ofrece WhatsApp. Para otro país, empieza con + y su código."
        maxLength={30}
        placeholder="300 123 4567"
      />
      <div className="flex flex-wrap items-center gap-4 mt-6">
        <Boton type="submit" cargando={guardando} textoCargando="Guardando…" disabled={numero.trim() === mostrarWhatsapp(guardado)}>
          Guardar
        </Boton>
        {guardado && (
          <a
            href={enlaceWhatsapp(guardado, 'Prueba desde el panel de SPEFIBER')}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-acento hover:text-acento-fuerte"
          >
            Probar el número guardado
          </a>
        )}
      </div>
    </form>
  );
};

export default WhatsappEmpresa;
