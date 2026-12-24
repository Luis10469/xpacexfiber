import { useEffect, useState } from 'react';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';

const vacio = { asunto: '', categoria: 'Conexión', prioridad: 'Media', descripcion: '' };

/**
 * El cliente cuenta su problema; queda como el primer mensaje del ticket.
 * `inicial` llega cuando viene de otra pantalla con parte ya escrita y
 * `conWhatsapp`, si al terminar podrá elegir ese medio.
 */
const NuevoTicketModal = ({ abierto, inicial, conWhatsapp, onCerrar, onCrear }) => {
  const [form, setForm] = useState(vacio);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (abierto) {
      setForm({ ...vacio, ...inicial });
      setErrores({});
    }
  }, [abierto, inicial]);

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const enviar = async (e) => {
    e.preventDefault();
    const encontrados = {};
    if (form.asunto.trim().length < 4) encontrados.asunto = 'Escribe en pocas palabras qué pasa.';
    if (form.descripcion.trim().length < 10) encontrados.descripcion = 'Cuéntanos un poco más (mínimo 10 caracteres).';
    setErrores(encontrados);
    if (Object.keys(encontrados).length) return;
    setEnviando(true);
    try {
      await onCrear({ ...form, asunto: form.asunto.trim(), descripcion: form.descripcion.trim() });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Pedir ayuda"
      descripcion={conWhatsapp ? 'Al enviar, eliges si te atendemos por aquí o por WhatsApp.' : 'Te respondemos por aquí mismo.'}
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton type="submit" form="form-ticket" cargando={enviando} textoCargando="Enviando…">Enviar</Boton>
        </>
      }
    >
      <form id="form-ticket" onSubmit={enviar} noValidate className="space-y-4">
        <Campo
          etiqueta="¿Qué pasa?"
          value={form.asunto}
          onChange={cambiar('asunto')}
          error={errores.asunto}
          maxLength={200}
          placeholder="Ej.: el internet se cae en las noches"
        />
        <div className="grid grid-cols-2 gap-4">
          <Campo como="select" etiqueta="Tema" value={form.categoria} onChange={cambiar('categoria')}>
            <option>Conexión</option>
            <option>Facturación</option>
            <option>Instalación</option>
            <option>Soporte general</option>
          </Campo>
          <Campo como="select" etiqueta="Urgencia" value={form.prioridad} onChange={cambiar('prioridad')}>
            <option value="Baja">Puede esperar</option>
            <option value="Media">Normal</option>
            <option value="Alta">Me quedé sin servicio</option>
          </Campo>
        </div>
        <Campo
          como="textarea"
          etiqueta="Detalles"
          value={form.descripcion}
          onChange={cambiar('descripcion')}
          error={errores.descripcion}
          maxLength={2000}
          placeholder="Desde cuándo pasa, a qué hora, si ya reiniciaste el módem…"
        />
      </form>
    </Modal>
  );
};

export default NuevoTicketModal;
