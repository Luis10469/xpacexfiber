import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import ConfirmModal from '../../../shared/components/Modals/ConfirmModal.jsx';
import { fecha, fechaConHora, pesos } from '../../../shared/utils/formato.js';
import AccionesFactura from './AccionesFactura.jsx';
import EstadoFactura from './EstadoFactura.jsx';
import PagoAvisado from './PagoAvisado.jsx';
import { estadoVisible, seDebe } from '../utils/facturas.js';

const Dato = ({ etiqueta, className, children }) => (
  <div className={className}>
    <dt className="text-sm text-suave">{etiqueta}</dt>
    <dd className="mt-0.5">{children}</dd>
  </div>
);

// Cambios que piden confirmación: deshacen algo ya registrado o le llegan al cliente.
const CONFIRMAR = {
  anular: {
    titulo: '¿Anular esta factura?',
    texto: 'Deja de contar como deuda del cliente. Úsalo para facturas hechas por error.',
    boton: 'Sí, anular',
    color: 'red',
    ruta: 'estado',
    datos: { estado: 'anulada' },
    exito: 'Factura anulada',
  },
  cobrar: {
    titulo: '¿Volver a dejarla por pagar?',
    texto: 'Úsalo si el pago se registró por error.',
    boton: 'Sí, dejar por pagar',
    color: 'blue',
    ruta: 'estado',
    datos: { estado: 'pendiente' },
    exito: 'Factura por pagar de nuevo',
  },
  rechazar: {
    titulo: '¿No llegó el pago?',
    texto: 'La factura vuelve a quedar por pagar y al cliente le llega el aviso con el motivo.',
    boton: 'Sí, avisarle',
    color: 'red',
    ruta: 'pago',
    datos: { recibido: false },
    exito: 'Le avisamos al cliente',
  },
};

const FacturaDetalle = ({ factura, onCerrar, onCambio }) => {
  const [guardando, setGuardando] = useState(false);
  const [confirmar, setConfirmar] = useState(null);
  const [motivo, setMotivo] = useState('');

  if (!factura) return null;
  const estado = estadoVisible(factura);

  const guardar = async (ruta, datos, exito) => {
    setGuardando(true);
    try {
      await api.put(`/facturas/${factura.numero}/${ruta}`, datos);
      toast.success(exito);
      setConfirmar(null);
      onCambio();
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se pudo cambiar la factura.');
      // Otra persona ya respondió este pago: se muestra como quedó.
      if (err.response?.status === 409) {
        setConfirmar(null);
        onCambio();
      }
    } finally {
      setGuardando(false);
    }
  };

  const pedirMotivo = () => {
    setMotivo('');
    setConfirmar('rechazar');
  };

  // Lo que se puede hacer según cómo esté: a la izquierda lo menos común; a la derecha, lo que sigue.
  const [otra, principal] =
    estado === 'por_confirmar'
      ? [
          { texto: 'No llegó el pago', clase: 'hover:text-peligro', alTocar: pedirMotivo },
          { texto: 'Confirmar pago', alTocar: () => guardar('pago', { recibido: true }, 'Pago confirmado') },
        ]
      : seDebe(factura)
        ? [
            { texto: 'Anular', clase: 'hover:text-peligro', alTocar: () => setConfirmar('anular') },
            { texto: 'Registrar pago', alTocar: () => guardar('estado', { estado: 'pagada' }, 'Pago registrado') },
          ]
        : [{ texto: estado === 'pagada' ? 'Deshacer el pago' : 'Volver a cobrarla', clase: 'hover:text-texto', alTocar: () => setConfirmar('cobrar') }];

  const acciones = (
    <>
      <Boton variante="fantasma" className={`text-sm text-suave ${otra.clase} mr-auto`} onClick={otra.alTocar}>
        {otra.texto}
      </Boton>
      <Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton>
      {principal && (
        <Boton onClick={principal.alTocar} cargando={guardando} textoCargando="Guardando…">{principal.texto}</Boton>
      )}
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
        <PagoAvisado factura={factura} esEquipo />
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
          {estado === 'pagada' && factura.pago_nota && (
            <Dato etiqueta="Cómo dijo que pagó" className="col-span-2"><span className="break-words">{factura.pago_nota}</span></Dato>
          )}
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
        onConfirm={() => guardar(c.ruta, confirmar === 'rechazar' ? { ...c.datos, motivo } : c.datos, c.exito)}
        onCancel={() => setConfirmar(null)}
      >
        {confirmar === 'rechazar' && (
          <Campo
            className="mt-5"
            etiqueta="Motivo"
            opcional
            placeholder="No nos aparece el pago."
            maxLength={200}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        )}
      </ConfirmModal>
    </>
  );
};

export default FacturaDetalle;
