import { fechaConHora } from '../../../shared/utils/formato.js';
import { estadoVisible, seDebe } from '../utils/facturas.js';

const Cuadro = ({ clase, titulo, children }) => (
  <div className={`mb-5 rounded-lg px-4 py-3.5 ${clase}`}>
    <h3 className="text-sm font-semibold">{titulo}</h3>
    <div className="mt-1 text-sm text-texto space-y-1 break-words">{children}</div>
  </div>
);

/** En qué va el pago que avisó el cliente: por confirmar, o por qué no se confirmó. */
const PagoAvisado = ({ factura, esEquipo = false }) => {
  if (estadoVisible(factura) === 'por_confirmar') {
    return (
      <Cuadro clase="bg-aviso-suave text-aviso" titulo={`Pago avisado: ${fechaConHora(factura.pago_avisado_en)}`}>
        {factura.pago_nota && <p>{factura.pago_nota}</p>}
        {!esEquipo && <p>Te decimos cuando lo confirmemos.</p>}
      </Cuadro>
    );
  }
  if (factura.pago_rechazo && seDebe(factura)) {
    return (
      <Cuadro clase="bg-peligro-suave text-peligro" titulo="No pudimos confirmar el pago avisado">
        <p>{factura.pago_rechazo}</p>
      </Cuadro>
    );
  }
  return null;
};

export default PagoAvisado;
