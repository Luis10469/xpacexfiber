import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { plural } from '../../../shared/utils/texto.js';
import ElegirPersonas from './ElegirPersonas.jsx';
import { TIPOS_AVISO } from './TipoAviso.jsx';

const vacio = { titulo: '', contenido: '', tipo: 'noticia', destinatario_tipo: 'todos', usuario_ids: [] };

/** Escribe un aviso y lo envía a todas las cuentas activas o a las que se elijan. */
const NuevoAvisoModal = ({ abierto, onCerrar, onEnviado }) => {
  const [form, setForm] = useState(vacio);
  const [errores, setErrores] = useState({});
  const [personas, setPersonas] = useState(null);
  const [errorPersonas, setErrorPersonas] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    setForm(vacio);
    setErrores({});
    setErrorPersonas(false);
    api
      .get('/usuarios')
      .then(({ data }) => setPersonas(data.filter((u) => u.estado)))
      .catch(() => setErrorPersonas(true));
  }, [abierto]);

  const cambiar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const enviar = async (e) => {
    e.preventDefault();
    const encontrados = {};
    if (!form.titulo.trim()) encontrados.titulo = 'Escribe el título.';
    if (!form.contenido.trim()) encontrados.contenido = 'Escribe el mensaje.';
    if (form.destinatario_tipo === 'especificos' && !form.usuario_ids.length) encontrados.usuario_ids = 'Elige al menos una persona.';
    setErrores(encontrados);
    if (Object.keys(encontrados).length) return;

    setEnviando(true);
    try {
      const { data } = await api.post('/noticias', form);
      toast.success(`Aviso enviado a ${plural(data.destinatarios, 'persona', 'personas')}`);
      onEnviado();
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se pudo enviar el aviso.');
    } finally {
      setEnviando(false);
    }
  };

  const opciones = [
    { id: 'todos', texto: 'A todas las cuentas activas', detalle: personas && plural(personas.length, 'persona', 'personas') },
    { id: 'especificos', texto: 'Solo a quienes yo elija' },
  ];

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Nuevo aviso"
      descripcion="Les llega dentro de la app, en la campana. Después de enviarlo no se puede cambiar ni borrar."
      ancho="max-w-xl"
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton type="submit" form="form-aviso" cargando={enviando} textoCargando="Enviando…">Enviar aviso</Boton>
        </>
      }
    >
      <form id="form-aviso" onSubmit={enviar} noValidate className="space-y-5">
        <Campo etiqueta="Título" value={form.titulo} onChange={(e) => cambiar('titulo', e.target.value)} error={errores.titulo} maxLength={200} />
        <Campo como="textarea" etiqueta="Mensaje" value={form.contenido} onChange={(e) => cambiar('contenido', e.target.value)} error={errores.contenido} />
        <Campo como="select" etiqueta="Tipo" value={form.tipo} onChange={(e) => cambiar('tipo', e.target.value)}>
          {Object.entries(TIPOS_AVISO).map(([id, t]) => <option key={id} value={id}>{t.texto}</option>)}
        </Campo>
        <fieldset>
          <legend className="text-sm font-semibold mb-2">¿A quién le llega?</legend>
          <div className="space-y-2">
            {opciones.map((o) => (
              <label key={o.id} className="flex items-center gap-3 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="destinatarios"
                  checked={form.destinatario_tipo === o.id}
                  onChange={() => cambiar('destinatario_tipo', o.id)}
                  className="w-4 h-4 accent-[var(--acento)]"
                />
                <span>{o.texto}{o.detalle && <span className="text-tenue"> · {o.detalle}</span>}</span>
              </label>
            ))}
          </div>
          {form.destinatario_tipo === 'especificos' && (
            <div className="mt-4">
              {errorPersonas && <p className="text-sm text-peligro">No se pudo cargar la lista de personas. Cierra y vuelve a intentar.</p>}
              {!personas && !errorPersonas && <div className="h-40 rounded-lg bg-fondo animate-pulse" />}
              {personas && <ElegirPersonas personas={personas} elegidas={form.usuario_ids} onCambiar={(ids) => cambiar('usuario_ids', ids)} />}
              {errores.usuario_ids && <p className="text-sm text-peligro mt-2">{errores.usuario_ids}</p>}
            </div>
          )}
        </fieldset>
      </form>
    </Modal>
  );
};

export default NuevoAvisoModal;
