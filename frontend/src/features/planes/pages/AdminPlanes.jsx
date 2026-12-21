import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus } from 'lucide-react';
import api from '../../../shared/services/api.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Modal from '../../../shared/components/UI/Modal.jsx';
import ConfirmModal from '../../../shared/components/Modals/ConfirmModal.jsx';
import { pesos } from '../../../shared/utils/formato.js';

const vacio = { nombre: '', velocidad: '', precio: '', descripcion: '' };

const validar = (f) => {
  const e = {};
  if (!f.nombre.trim()) e.nombre = 'Ponle un nombre al plan.';
  if (!f.velocidad.trim()) e.velocidad = 'Escribe la velocidad, por ejemplo 300 Mbps.';
  const precio = Number(f.precio);
  if (f.precio === '' || !Number.isFinite(precio) || precio <= 0) e.precio = 'Escribe un precio mayor que cero.';
  return e;
};

const PlanesAdmin = () => {
  const [planes, setPlanes] = useState(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [editando, setEditando] = useState(null); // null = cerrado, 'nuevo' o el plan
  const [form, setForm] = useState(vacio);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [aDesactivar, setADesactivar] = useState(null);
  const [desactivando, setDesactivando] = useState(false);

  const cargar = useCallback(() => {
    setErrorCarga(false);
    api
      .get('/planes')
      .then(({ data }) => setPlanes(data))
      .catch(() => setErrorCarga(true));
  }, []);

  useEffect(cargar, [cargar]);

  const abrir = (plan) => {
    setEditando(plan || 'nuevo');
    setErrores({});
    setForm(
      plan
        ? { nombre: plan.nombre, velocidad: plan.velocidad, precio: String(Number(plan.precio)), descripcion: plan.descripcion || '' }
        : vacio
    );
  };

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const encontrados = validar(form);
    if (Object.keys(encontrados).length) {
      setErrores(encontrados);
      return;
    }
    const datos = {
      nombre: form.nombre.trim(),
      velocidad: form.velocidad.trim(),
      precio: Number(form.precio),
      descripcion: form.descripcion.trim(),
    };
    setGuardando(true);
    try {
      if (editando === 'nuevo') {
        await api.post('/planes', datos);
        toast.success('Plan creado');
      } else {
        await api.put(`/planes/${editando.id}`, { ...datos, estado: true });
        toast.success('Plan actualizado');
      }
      setEditando(null);
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se pudo guardar el plan.');
    } finally {
      setGuardando(false);
    }
  };

  const desactivar = async () => {
    setDesactivando(true);
    try {
      await api.delete(`/planes/${aDesactivar.id}`);
      toast.success('Plan retirado del sitio');
      setADesactivar(null);
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se pudo retirar el plan.');
    } finally {
      setDesactivando(false);
    }
  };

  return (
    <div>
      <EncabezadoPagina titulo="Planes" descripcion="Lo que publiques aquí es lo que ven los clientes en el sitio y al pedir instalación.">
        <Boton onClick={() => abrir(null)}>
          <Plus size={16} /> Nuevo plan
        </Boton>
      </EncabezadoPagina>

      {errorCarga && (
        <div className="text-sm mb-6">
          <p className="text-peligro">No se pudieron cargar los planes.</p>
          <Boton variante="secundario" tamano="sm" className="mt-3" onClick={cargar}>Reintentar</Boton>
        </div>
      )}

      {!errorCarga && planes === null && (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => <div key={i} className="h-48 rounded-xl bg-superficie border border-linea animate-pulse" />)}
        </div>
      )}

      {planes?.length === 0 && (
        <div className="bg-superficie border border-linea rounded-xl px-6 py-10 text-center">
          <p className="font-semibold">Todavía no hay planes publicados.</p>
          <p className="text-suave text-sm mt-1">Crea el primero para que aparezca en el sitio.</p>
        </div>
      )}

      {planes?.length > 0 && (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {planes.map((plan) => (
            <article key={plan.id} className="bg-superficie border border-linea rounded-xl p-5 flex flex-col">
              <p className="text-sm text-suave">{plan.nombre}</p>
              <p className="text-3xl font-semibold tracking-tight mt-1">{plan.velocidad}</p>
              <p className="mt-2">
                <span className="font-semibold">{pesos(plan.precio)}</span> <span className="text-suave">al mes</span>
              </p>
              {plan.descripcion && <p className="text-sm text-tenue mt-3 leading-relaxed">{plan.descripcion}</p>}
              <div className="mt-auto pt-5 flex items-center gap-4">
                <Boton variante="secundario" tamano="sm" onClick={() => abrir(plan)}>
                  <Pencil size={14} /> Editar
                </Boton>
                <Boton variante="fantasma" className="text-sm text-suave hover:text-peligro" onClick={() => setADesactivar(plan)}>
                  Retirar del sitio
                </Boton>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        abierto={editando !== null}
        onCerrar={() => setEditando(null)}
        titulo={editando === 'nuevo' ? 'Nuevo plan' : 'Editar plan'}
        descripcion={editando !== 'nuevo' ? 'Los cambios de precio se ven de inmediato en el sitio.' : undefined}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setEditando(null)}>Cancelar</Boton>
            <Boton type="submit" form="form-plan" cargando={guardando} textoCargando="Guardando…">Guardar</Boton>
          </>
        }
      >
        <form id="form-plan" onSubmit={guardar} noValidate className="space-y-4">
          <Campo etiqueta="Nombre" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} placeholder="Hogar" />
          <div className="grid grid-cols-2 gap-4">
            <Campo etiqueta="Velocidad" value={form.velocidad} onChange={cambiar('velocidad')} error={errores.velocidad} placeholder="300 Mbps" />
            <Campo
              etiqueta="Precio al mes"
              type="number"
              inputMode="numeric"
              min="0"
              step="1000"
              value={form.precio}
              onChange={cambiar('precio')}
              error={errores.precio}
              ayuda={form.precio && !errores.precio ? pesos(form.precio) : undefined}
            />
          </div>
          <Campo
            como="textarea"
            etiqueta="Para quién es"
            opcional
            value={form.descripcion}
            onChange={cambiar('descripcion')}
            placeholder="Para la familia: series en HD y videollamadas al mismo tiempo."
            maxLength={300}
          />
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(aDesactivar)}
        title="¿Retirar este plan del sitio?"
        message={aDesactivar ? `"${aDesactivar.nombre} · ${aDesactivar.velocidad}" dejará de aparecer para los clientes nuevos.` : ''}
        subMessage="Los clientes que ya lo tienen no se ven afectados."
        confirmText="Sí, retirar"
        color="red"
        cargando={desactivando}
        onConfirm={desactivar}
        onCancel={() => setADesactivar(null)}
      />
    </div>
  );
};

export default PlanesAdmin;
