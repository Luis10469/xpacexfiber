import { useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Mail, MessageCircle } from 'lucide-react';
import api from '../../../shared/services/api.js';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import useDatos from '../../../shared/hooks/useDatos.js';
import { enlaceWhatsapp, numeroWhatsapp } from '../../../shared/utils/whatsapp.js';
import { mensajeAlCliente, mensajeParaCompartir } from '../utils/mensajesFactura.js';
import { urlPdf } from '../utils/urlPdf.js';

const CLASES =
  'flex-1 min-w-0 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 rounded-lg border border-linea px-2 py-3 text-sm font-semibold transition-colors hover:border-tenue disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:border-linea';

/**
 * Descargar la factura en PDF o mandarla por WhatsApp o por correo. El equipo le
 * escribe al cliente; el cliente elige el chat, por ejemplo el de quien le paga.
 */
const AccionesFactura = ({ factura, esEquipo = false }) => {
  const { datos, error, recargar } = useDatos(`/facturas/${factura.numero}/compartir`);
  const [enviando, setEnviando] = useState(false);

  const enviarCorreo = async () => {
    setEnviando(true);
    try {
      const { data } = await api.post(`/facturas/${factura.numero}/correo`);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'El correo no salió. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  if (error && !datos) {
    return <ErrorCarga className="mt-6 pt-5 border-t border-linea" mensaje="No se pudo preparar la descarga." onReintentar={recargar} />;
  }

  const anulada = factura.estado === 'anulada';
  const celular = esEquipo ? numeroWhatsapp(datos?.telefono) : null;
  const mensaje = datos && (esEquipo ? mensajeAlCliente : mensajeParaCompartir)(factura, datos.enlace);
  const notas = esEquipo && datos && !anulada
    ? [
        !celular && 'El cliente no tiene un celular guardado: en WhatsApp eliges el chat.',
        !datos.correo_disponible && 'El correo se activa cuando lo configures.',
      ].filter(Boolean)
    : [];

  return (
    <section className="mt-6 pt-5 border-t border-linea">
      <h3 className="text-sm text-suave mb-2.5">{anulada ? 'Descargar' : 'Descargar o enviar'}</h3>
      {!datos ? (
        <div className="h-[68px] sm:h-[46px] rounded-lg bg-fondo animate-pulse" />
      ) : (
        <div className="flex gap-2">
          <a href={urlPdf(datos.codigo)} className={CLASES}>
            <Download size={17} /> Descargar
          </a>
          {!anulada && (
            <a href={enlaceWhatsapp(celular || '', mensaje)} target="_blank" rel="noopener noreferrer" className={CLASES}>
              <MessageCircle size={17} /> WhatsApp
            </a>
          )}
          {!anulada && (esEquipo || datos.correo_disponible) && (
            <button type="button" onClick={enviarCorreo} disabled={enviando || !datos.correo_disponible} className={CLASES}>
              <Mail size={17} /> {enviando ? 'Enviando…' : 'Correo'}
            </button>
          )}
        </div>
      )}
      {notas.length > 0 && <p className="text-xs text-tenue mt-2.5">{notas.join(' ')}</p>}
    </section>
  );
};

export default AccionesFactura;
