import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { pesos } from '../../../shared/utils/formato.js';

const vacio = { usuario_id: '', plan_id: '', zona_id: '', direccion: '' };

/**
 * Le asigna plan a una persona que ya tiene cuenta (se registró en el sitio o
 * se la creaste en Usuarios) y todavía no tiene uno.
 */
const NuevoClienteModal = ({ abierto, cuentaInicial = '', planes, zonas, onCerrar, onCreado }) => {
  const [cuentas, setCuentas] = useState(null);
  const [errorCuentas, setErrorCuentas] = useState(false);
  const [form, setForm] = useState(vacio);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!abierto) return undefined;
    // La lista pedida para otra cuenta puede llegar de última y borrar la elegida: se descarta.
    let vigente = true;
    setForm({ ...vacio, usuario_id: cuentaInicial });
    setErrores({});
    setCuentas(null);
    setErrorCuentas(false);
    api
      .get('/usuarios')
      .then(({ data }) => {
        if (!vigente) return;
        const sinPlan = data.filter((u) => u.rol === 'cliente' && !u.tiene_plan && u.estado);
        setCuentas(sinPlan);
        // La cuenta pedida puede haber quedado desactivada: no se deja elegida sin que se vea.
        if (!sinPlan.some((u) => String(u.id) === cuentaInicial)) setForm((f) => ({ ...f, usuario_id: '' }));
      })
      .catch(() => vigente && setErrorCuentas(true));
    return () => {
      vigente = false;
    };
  }, [abierto, cuentaInicial]);

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const encontrados = {};
    if (!form.usuario_id) encontrados.usuario_id = 'Elige la cuenta de la persona.';
    if (!form.plan_id) encontrados.plan_id = 'Elige el plan.';
    if (!form.zona_id) encontrados.zona_id = 'Elige la zona.';
    if (form.direccion.trim().length < 5) encontrados.direccion = 'Escribe la dirección de instalación.';
    setErrores(encontrados);
    if (Object.keys(encontrados).length) return;

    setGuardando(true);
    try {
      await api.post('/clientes', { ...form, direccion: form.direccion.trim() });
      toast.success('Cliente creado');
      onCreado();
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos) setErrores(datos.campos);
      toast.error(datos?.message || 'No se pudo crear el cliente.');
    } finally {
      setGuardando(false);
    }
  };

  const sinCuentas = cuentas?.length === 0;

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Nuevo cliente"
      descripcion="Asígnale un plan a una persona que ya tiene cuenta."
      pie={
        sinCuentas ? (
          <Boton variante="secundario" onClick={onCerrar}>Entendido</Boton>
        ) : (
          <>
            <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
            <Boton type="submit" form="form-nuevo-cliente" cargando={guardando} textoCargando="Creando…" disabled={!cuentas}>
              Crear cliente
            </Boton>
          </>
        )
      }
    >
      {errorCuentas && <p className="text-peligro text-sm">No se pudieron cargar las cuentas. Cierra y vuelve a intentar.</p>}

      {!errorCuentas && cuentas === null && <div className="h-40 rounded-lg bg-fondo animate-pulse" />}

      {sinCuentas && (
        <div className="text-suave space-y-3">
          <p>No hay cuentas sin plan.</p>
          <p className="text-sm">
            La persona puede registrarse en el sitio, o puedes crearle la cuenta en{' '}
            <Link to="/admin/usuarios" className="text-acento font-semibold hover:text-acento-fuerte" onClick={onCerrar}>
              Usuarios
            </Link>
            . Después vuelve aquí para asignarle el plan.
          </p>
        </div>
      )}

      {cuentas?.length > 0 && (
        <form id="form-nuevo-cliente" onSubmit={guardar} noValidate className="space-y-4">
          <Campo como="select" etiqueta="Cuenta" value={form.usuario_id} onChange={cambiar('usuario_id')} error={errores.usuario_id}>
            <option value="">Elige una persona</option>
            {cuentas.map((u) => (
              <option key={u.id} value={String(u.id)}>{u.nombre} · {u.correo}</option>
            ))}
          </Campo>
          <div className="grid sm:grid-cols-2 gap-4">
            <Campo como="select" etiqueta="Plan" value={form.plan_id} onChange={cambiar('plan_id')} error={errores.plan_id}>
              <option value="">Elige un plan</option>
              {planes.map((p) => (
                <option key={p.id} value={String(p.id)}>{p.nombre} · {p.velocidad} · {pesos(p.precio)}</option>
              ))}
            </Campo>
            <Campo como="select" etiqueta="Zona" value={form.zona_id} onChange={cambiar('zona_id')} error={errores.zona_id}>
              <option value="">Elige una zona</option>
              {zonas.filter((z) => z.estado).map((z) => (
                <option key={z.id} value={String(z.id)}>{z.nombre}</option>
              ))}
            </Campo>
          </div>
          <Campo
            etiqueta="Dirección de instalación"
            value={form.direccion}
            onChange={cambiar('direccion')}
            error={errores.direccion}
            maxLength={200}
            placeholder="Calle, número y alguna referencia"
          />
        </form>
      )}
    </Modal>
  );
};

export default NuevoClienteModal;
