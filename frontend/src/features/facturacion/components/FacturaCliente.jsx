import { useState } from 'react';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import useDatos from '../../../shared/hooks/useDatos.js';
import { fecha, pesos } from '../../../shared/utils/formato.js';
import { seDebe } from '../utils/facturas.js';
import AccionesFactura from './AccionesFactura.jsx';
import AvisarPago from './AvisarPago.jsx';
import ComoPagar from './ComoPagar.jsx';
import ContactoPago from './ContactoPago.jsx';
import EstadoFactura from './EstadoFactura.jsx';
import PagoAvisado from './PagoAvisado.jsx';

const Dato = ({ etiqueta, children }) => (
  <div>
    <dt className="text-sm text-suave">{etiqueta}</dt>
    <dd className="mt-0.5">{children || <span className="text-tenue">Sin dato</span>}</dd>
  </div>
);

/** Detalle de una factura para el cliente: verla, saber cómo pagarla, avisar que la pagó, descargarla y enviarla. */
const FacturaCliente = ({ factura, onCerrar, onCambio }) => {
  const { datos, cargando } = useDatos('/configuracion');
  const [avisando, setAvisando] = useState(false);
  const empresa = datos || {};
  const debe = seDebe(factura);
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={`Factura ${factura.numero}`}
      descripcion={factura.concepto}
      pie={
        !avisando && (
          <>
            <Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton>
            {!cargando && <ContactoPago factura={factura} empresa={empresa} conSesion variante={debe ? 'secundario' : 'primario'} />}
            {debe && <Boton onClick={() => setAvisando(true)}>Ya pagué</Boton>}
          </>
        )
      }
    >
      <div className="flex items-baseline justify-between gap-4 pb-5 mb-5 border-b border-linea">
        <p className="text-3xl font-semibold tracking-tight">{pesos(factura.monto)}</p>
        <EstadoFactura factura={factura} />
      </div>
      {avisando ? (
        <AvisarPago
          ruta={`/facturas/${factura.numero}/pago`}
          onVolver={() => setAvisando(false)}
          onAvisado={async () => {
            await onCambio();
            setAvisando(false);
          }}
        />
      ) : (
        <>
          <PagoAvisado factura={factura} />
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
            <Dato etiqueta="Periodo">{factura.periodo}</Dato>
            <Dato etiqueta="Número">{factura.numero}</Dato>
            <Dato etiqueta="Emitida">{fecha(factura.fecha_emision)}</Dato>
            <Dato etiqueta="Vence">{fecha(factura.fecha_vencimiento)}</Dato>
          </dl>
          {debe && empresa.formas_pago && <ComoPagar texto={empresa.formas_pago} />}
          <AccionesFactura factura={factura} />
        </>
      )}
    </Modal>
  );
};

export default FacturaCliente;
