import { MessageCircle } from 'lucide-react';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import useDatos from '../../../shared/hooks/useDatos.js';
import { fecha, pesos } from '../../../shared/utils/formato.js';
import { enlaceWhatsapp } from '../../../shared/utils/whatsapp.js';
import { estadoVisible } from '../utils/facturas.js';
import EstadoFactura from './EstadoFactura.jsx';

const Dato = ({ etiqueta, children }) => (
  <div>
    <dt className="text-sm text-suave">{etiqueta}</dt>
    <dd className="mt-0.5">{children || <span className="text-tenue">Sin dato</span>}</dd>
  </div>
);

/** Lleva a preguntar cómo pagar: por WhatsApp si la empresa puso su número; si no, por Soporte. */
const PreguntarPago = ({ factura }) => {
  const { datos, cargando } = useDatos('/configuracion');
  if (cargando) return null;
  const asunto = `Quiero pagar la factura ${factura.numero || ''}`.trim();
  const mensaje = `Hola, ${asunto.charAt(0).toLowerCase()}${asunto.slice(1)} por ${pesos(factura.monto)}. ¿Cómo la pago?`;
  return datos?.whatsapp ? (
    <Boton href={enlaceWhatsapp(datos.whatsapp, mensaje)}>
      <MessageCircle size={16} /> Preguntar cómo pagar
    </Boton>
  ) : (
    <Boton a="/cliente/tickets" state={{ nuevo: { asunto, categoria: 'Facturación', descripcion: '¿Cómo la pago?' } }}>
      Preguntar cómo pagar
    </Boton>
  );
};

/** Detalle de una factura para el cliente: solo lectura. */
const FacturaCliente = ({ factura, onCerrar }) => {
  if (!factura) return null;
  const debe = ['pendiente', 'vencida'].includes(estadoVisible(factura));
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={`Factura ${factura.numero || ''}`}
      descripcion={factura.concepto}
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton>
          {debe && <PreguntarPago factura={factura} />}
        </>
      }
    >
      <div className="flex items-baseline justify-between gap-4 pb-5 mb-5 border-b border-linea">
        <p className="text-3xl font-semibold tracking-tight">{pesos(factura.monto)}</p>
        <EstadoFactura factura={factura} />
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
        <Dato etiqueta="Periodo">{factura.periodo}</Dato>
        <Dato etiqueta="Número">{factura.numero}</Dato>
        <Dato etiqueta="Emitida">{fecha(factura.fecha_emision)}</Dato>
        <Dato etiqueta="Vence">{fecha(factura.fecha_vencimiento)}</Dato>
      </dl>
    </Modal>
  );
};

export default FacturaCliente;
