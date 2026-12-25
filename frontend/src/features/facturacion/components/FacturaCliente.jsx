import Modal from '../../../shared/components/UI/Modal.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import useDatos from '../../../shared/hooks/useDatos.js';
import { fecha, pesos } from '../../../shared/utils/formato.js';
import { estadoVisible } from '../utils/facturas.js';
import AccionesFactura from './AccionesFactura.jsx';
import AvisarPago from './AvisarPago.jsx';
import ComoPagar from './ComoPagar.jsx';
import EstadoFactura from './EstadoFactura.jsx';

const Dato = ({ etiqueta, children }) => (
  <div>
    <dt className="text-sm text-suave">{etiqueta}</dt>
    <dd className="mt-0.5">{children || <span className="text-tenue">Sin dato</span>}</dd>
  </div>
);

/** Detalle de una factura para el cliente: verla, saber cómo pagarla, descargarla y enviarla. */
const FacturaCliente = ({ factura, onCerrar }) => {
  const { datos, cargando } = useDatos('/configuracion');
  const empresa = datos || {};
  const debe = ['pendiente', 'vencida'].includes(estadoVisible(factura));
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={`Factura ${factura.numero}`}
      descripcion={factura.concepto}
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton>
          {debe && !cargando && <AvisarPago factura={factura} empresa={empresa} conSesion />}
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
      {debe && empresa.formas_pago && <ComoPagar texto={empresa.formas_pago} />}
      <AccionesFactura factura={factura} />
    </Modal>
  );
};

export default FacturaCliente;
