import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import Boton from '../../../shared/components/UI/Boton.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import useDatos from '../../../shared/hooks/useDatos.js';
import { fecha, pesos } from '../../../shared/utils/formato.js';
import ComoPagar from '../components/ComoPagar.jsx';
import ContactoPago from '../components/ContactoPago.jsx';
import EstadoFactura from '../components/EstadoFactura.jsx';
import PagoAvisado from '../components/PagoAvisado.jsx';
import { seDebe } from '../utils/facturas.js';
import { urlPdf } from '../utils/urlPdf.js';

const SIN_FACTURA = {
  404: ['Este enlace no es válido', 'Revisa que esté completo o pide que te lo envíen de nuevo.'],
  410: ['Este enlace ya venció', 'Pide que te lo envíen de nuevo o ingresa a tu cuenta para ver tus facturas.'],
};

/** Quien recibe el enlace es una persona: los buscadores no deben guardar la página. */
const useSinBuscadores = () => {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.append(meta);
    return () => meta.remove();
  }, []);
};

const Esperando = () => {
  const [tarda, setTarda] = useState(false);
  useEffect(() => {
    const espera = setTimeout(() => setTarda(true), 4000);
    return () => clearTimeout(espera);
  }, []);
  return (
    <div role="status">
      <span className="sr-only">Abriendo la factura</span>
      <div className="h-9 w-56 rounded bg-linea animate-pulse" />
      <div className="mt-6 h-80 rounded-xl bg-superficie border border-linea animate-pulse" />
      {tarda && <p className="text-sm text-suave mt-4">Está tardando más de lo normal. Puede tomar hasta un minuto; no cierres la página.</p>}
    </div>
  );
};

/** La factura que abre el enlace de WhatsApp o del correo, sin ingresar. */
const FacturaPublica = () => {
  const { codigo } = useParams();
  const { datos, error, recargar } = useDatos(`/facturas/publica/${encodeURIComponent(codigo)}`);
  useSinBuscadores();

  const aviso = SIN_FACTURA[error?.response?.status];
  if (aviso) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 md:py-28">
        <h1 className="font-titulo text-4xl">{aviso[0]}</h1>
        <p className="text-suave mt-3 mb-8 leading-relaxed">{aviso[1]}</p>
        <Boton a="/login">Ingresar a mi cuenta</Boton>
      </div>
    );
  }

  const { factura, empresa } = datos || {};
  const debe = factura && seDebe(factura);

  return (
    <div className="max-w-xl mx-auto px-5 py-10 md:py-16">
      {error && !datos && <ErrorCarga mensaje={error.response?.data?.message || 'No se pudo abrir la factura.'} onReintentar={recargar} />}
      {!error && !datos && <Esperando />}
      {factura && (
        <>
          <h1 className="font-titulo text-3xl md:text-4xl">Factura {factura.numero}</h1>
          {factura.concepto && <p className="text-suave mt-2">{factura.concepto}</p>}
          <div className="mt-6 bg-superficie border border-linea rounded-xl p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-4 pb-5 mb-5 border-b border-linea">
              <p className="text-3xl font-semibold tracking-tight">{pesos(factura.monto)}</p>
              <EstadoFactura factura={factura} />
            </div>
            <PagoAvisado factura={factura} />
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              {[
                ['Cliente', factura.cliente_nombre],
                ['Contrato', factura.codigo_contrato],
                ['Periodo', factura.periodo],
                ['Emitida', fecha(factura.fecha_emision)],
                ['Vence', fecha(factura.fecha_vencimiento)],
              ]
                .filter(([, valor]) => valor)
                .map(([etiqueta, valor]) => (
                  <div key={etiqueta} className="min-w-0">
                    <dt className="text-sm text-suave">{etiqueta}</dt>
                    <dd className="mt-0.5 break-words">{valor}</dd>
                  </div>
                ))}
            </dl>
            {debe && empresa.formas_pago && <ComoPagar texto={empresa.formas_pago} />}
            <div className="flex flex-wrap gap-3 mt-6">
              <Boton href={urlPdf(codigo)} target="_self">
                <Download size={16} /> Descargar PDF
              </Boton>
              <ContactoPago factura={factura} empresa={empresa} variante="secundario" />
            </div>
            {debe && (
              <p className="text-sm text-suave mt-5">
                ¿Ya la pagaste?{' '}
                <Link
                  to="/login"
                  state={{ volver: `/cliente/facturas?buscar=${factura.numero}` }}
                  className="font-semibold text-acento hover:text-acento-fuerte"
                >
                  Ingresa a tu cuenta
                </Link>{' '}
                y avísanos.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default FacturaPublica;
