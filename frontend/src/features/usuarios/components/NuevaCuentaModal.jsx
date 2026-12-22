import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { ROLES } from './roles.js';

const vacio = { nombre: '', correo: '', telefono: '', rol: 'cliente', contraseña: '' };

const NuevaCuentaModal = ({ abierto, onCerrar, onCreada }) => {
  const [form, setForm] = useState(vacio);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    setForm(vacio);
    setErrores({});
  }, [abierto]);

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await api.post('/usuarios', form);
      toast.success('Cuenta creada');
      onCreada();
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos) setErrores(datos.campos);
      else toast.error(datos?.message || 'No se pudo crear la cuenta.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Nueva cuenta"
      descripcion="La persona entra con su correo y la contraseña que pongas aquí."
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton type="submit" form="form-cuenta" cargando={guardando} textoCargando="Creando…">Crear cuenta</Boton>
        </>
      }
    >
      <form id="form-cuenta" onSubmit={guardar} noValidate autoComplete="off" className="space-y-4">
        <Campo etiqueta="Nombre" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} maxLength={100} />
        <Campo etiqueta="Correo" type="email" value={form.correo} onChange={cambiar('correo')} error={errores.correo} maxLength={255} />
        <div className="grid sm:grid-cols-2 gap-4">
          <Campo etiqueta="Teléfono" opcional type="tel" value={form.telefono} onChange={cambiar('telefono')} error={errores.telefono} maxLength={20} />
          <Campo como="select" etiqueta="Rol" value={form.rol} onChange={cambiar('rol')} error={errores.rol} ayuda={ROLES[form.rol].ayuda}>
            {Object.entries(ROLES).map(([id, r]) => <option key={id} value={id}>{r.texto}</option>)}
          </Campo>
        </div>
        <Campo
          etiqueta="Contraseña"
          type="password"
          autoComplete="new-password"
          value={form.contraseña}
          onChange={cambiar('contraseña')}
          error={errores.contraseña}
          ayuda="Mínimo 8 caracteres."
        />
      </form>
    </Modal>
  );
};

export default NuevaCuentaModal;
