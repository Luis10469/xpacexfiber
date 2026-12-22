import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { ROLES } from './roles.js';

/** Edita una cuenta. En la propia, rol y estado quedan bloqueados (el servidor también lo impide). */
const CuentaFicha = ({ cuenta, esPropia, onCerrar, onGuardada }) => {
  const [form, setForm] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    setErrores({});
    setForm(cuenta && { nombre: cuenta.nombre || '', telefono: cuenta.telefono || '', rol: cuenta.rol, estado: Boolean(cuenta.estado) });
  }, [cuenta]);

  if (!cuenta || !form) return null;

  const cambiar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await api.put(`/usuarios/${cuenta.id}`, form);
      toast.success('Cambios guardados');
      onGuardada();
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos) setErrores(datos.campos);
      else toast.error(datos?.message || 'No se pudo guardar la cuenta.');
    } finally {
      setGuardando(false);
    }
  };

  const sinServicio = cuenta.rol === 'cliente' && !Number(cuenta.es_cliente) && cuenta.estado;

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={cuenta.nombre}
      descripcion={cuenta.correo}
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton type="submit" form="form-ficha-cuenta" cargando={guardando} textoCargando="Guardando…">Guardar</Boton>
        </>
      }
    >
      <form id="form-ficha-cuenta" onSubmit={guardar} noValidate className="space-y-4">
        {sinServicio && (
          <div className="bg-fondo border border-linea rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-suave">Todavía no tiene servicio de internet.</p>
            <Boton tamano="sm" a={`/admin/clientes?cuenta=${cuenta.id}`}>Registrar servicio</Boton>
          </div>
        )}
        <Campo etiqueta="Nombre" value={form.nombre} onChange={(e) => cambiar('nombre', e.target.value)} error={errores.nombre} maxLength={100} />
        <Campo etiqueta="Teléfono" opcional type="tel" value={form.telefono} onChange={(e) => cambiar('telefono', e.target.value)} error={errores.telefono} maxLength={20} />
        <div className="grid sm:grid-cols-2 gap-4">
          <Campo como="select" etiqueta="Rol" value={form.rol} onChange={(e) => cambiar('rol', e.target.value)} error={errores.rol} disabled={esPropia} ayuda={ROLES[form.rol]?.ayuda}>
            {Object.entries(ROLES).map(([id, r]) => <option key={id} value={id}>{r.texto}</option>)}
          </Campo>
          <Campo
            como="select"
            etiqueta="Acceso"
            value={form.estado ? 'si' : 'no'}
            onChange={(e) => cambiar('estado', e.target.value === 'si')}
            error={errores.estado}
            disabled={esPropia}
            ayuda={form.estado ? 'Puede entrar con su contraseña.' : 'No podrá entrar; sus datos se conservan.'}
          >
            <option value="si">Activa</option>
            <option value="no">Desactivada</option>
          </Campo>
        </div>
        {esPropia && <p className="text-sm text-tenue">Es tu cuenta: otro administrador debe cambiar tu rol o tu acceso.</p>}
      </form>
    </Modal>
  );
};

export default CuentaFicha;
