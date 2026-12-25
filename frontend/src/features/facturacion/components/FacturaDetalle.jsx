import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import ConfirmModal from '../../../shared/components/Modals/ConfirmModal.jsx';
import { fecha, fechaConHora, pesos } from '../../../shared/utils/formato.js';
import AccionesFactura from './AccionesFactura.jsx';
import EstadoFactura from './EstadoFactura.jsx';
import { estadoVisible } from '../utils/facturas.js';

const Dato = ({ etiqueta, className, children }) => (
  <div className={className}>
    <dt className="text-sm text-suave">{etiqueta}</dt>
    <dd className="mt-0.5">{children}</dd>
  </div>
);

// Cambios que piden confirmación porque deshacen algo ya registrado.
const CONFIRMAR = {
  anulada: {
    titulo: '¿Anular esta factura?',
    texto: 'Deja de contar como deuda del cliente. Úsalo para facturas hechas por error.',
    boton: 'Sí, anular',
    color: 'red',
  },
  pendiente: {
    titulo: '¿Volver a dejarla por pagar?',
    texto: 'Úsalo si el pago se registró por error.',
    boton: 'Sí, dejar por pagar',
    color: 'blue',
  },
};

const FacturaDetalle = ({ factura, onCerrar, onCambio }) => {
  const [guardando, setGuardando] = useState(false);
  const [confirmar, setConfirmar] = useState(null);

  if (!factura) return null;
  const estado = estadoVisible(factura);

  const cambiarEstado = async (nuevo) => {
    setGuardando(true);
    try {
      await api.put(`/facturas/${factura.numero}/estado`, { estado: nuevo });
      toast.success(
        nuevo === 'pagada' ? 'Pago registrado' : nuevo === 'anulada' ? 'Factura anulada' : 'Factura por pagar de nuevo'
      );
      setConfirmar(null);
      onCambio();
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se pudo cambiar la factura.');
    } finally {
      setGuardando(false);
    }
  };

  const acciones =
    estado === 'pendiente' || estado === 'vencida' ? (
      <>
        <Boton variante="fantasma" className="text-sm text-suave hover:text-peligro mr-auto" onClick={() => setConfirmar('anulada')}>
          Anular
        </Boton>
        <Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton>
        <Boton onClick={() => cambiarEstado('pagada')} cargando={guardando} textoCargando="Guardando…">Registrar pago</Boton>
      </>
    ) : (
      <>
        <Boton variante="fantasma" className="text-sm text-suave hover:text-texto mr-auto" onClick={() => setConfirmar('pendiente')}>
          {estado === 'pagada' ? 'Deshacer el pago' : 'Volver a cobrarla'}
        </Boton>
        <Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton>
      </>
    );

  const c = confirmar ? CONFIRMAR[confirmar] : null;

  return (
    <>
      <Modal
        abierto={!confirmar}
        onCerrar={onCerrar}
        titulo={`Factura ${factura.numero}`}
        descripcion={factura.cliente_nombre}
        pie={acciones}
      >
        <div className="flex items-baseline justify-between gap-4 pb-5 mb-5 border-b border-linea">
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{pesos(factura.monto)}</p>
          <EstadoFactura factura={factura} />
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
          <Dato etiqueta="Concepto">{factura.concepto || <span className="text-tenue">Sin concepto</span>}</Dato>
          <Dato etiqueta="Periodo">{factura.periodo || <span className="text-tenue">Sin periodo</span>}</Dato>
          <Dato etiqueta="Emitida">{fecha(factura.fecha_emision)}</Dato>
          <Dato etiqueta="Vence">
            {factura.fecha_vencimiento ? fecha(factura.fecha_vencimiento) : <span className="text-tenue">Sin fecha</span>}
          </Dato>
          <Dato etiqueta="Correo del cliente" className="col-span-2 sm:col-span-1">
            <span className="break-all">{factura.cliente_correo}</span>
          </Dato>
          <Dato etiqueta="Contrato">{factura.codigo_contrato || <span className="text-tenue">Sin número</span>}</Dato>
        </dl>
        <AccionesFactura factura={factura} esEquipo />
        {factura.created_at && <p className="text-xs text-tenue mt-6">Publicada el {fechaConHora(factura.created_at)}</p>}
      </Modal>

      <ConfirmModal
        open={Boolean(c)}
        title={c?.titulo}
        message={c?.texto}
        confirmText={c?.boton}
        color={c?.color}
        cargando={guardando}
        onConfirm={() => cambiarEstado(confirmar)}
        onCancel={() => setConfirmar(null)}
      />
    </>
  );
};

export default FacturaDetalle;
