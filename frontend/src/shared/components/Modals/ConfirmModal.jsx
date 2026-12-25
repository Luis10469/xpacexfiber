import Modal from '../UI/Modal.jsx';
import Boton from '../UI/Boton.jsx';

/**
 * Confirmación antes de una acción. Conserva la API anterior
 * (open, title, message, subMessage, confirmText, cancelText, color, onConfirm, onCancel);
 * `color="red"` marca la acción como peligrosa. `icon` ya no se usa. `children` va
 * debajo del mensaje, por ejemplo para pedir un motivo.
 */
const ConfirmModal = ({
  open,
  title,
  message,
  subMessage,
  confirmText = 'Aceptar',
  cancelText = 'Cancelar',
  color = 'blue',
  onConfirm,
  onCancel,
  cargando = false,
  children,
}) => (
  <Modal
    abierto={open}
    onCerrar={onCancel}
    titulo={title}
    ancho="max-w-md"
    pie={
      <>
        <Boton variante="secundario" onClick={onCancel}>{cancelText}</Boton>
        <Boton variante={color === 'red' ? 'peligro' : 'primario'} onClick={onConfirm} cargando={cargando}>
          {confirmText}
        </Boton>
      </>
    }
  >
    {message && <p className="text-suave leading-relaxed">{message}</p>}
    {subMessage && <p className="text-sm text-tenue mt-3">{subMessage}</p>}
    {children}
  </Modal>
);

export default ConfirmModal;
