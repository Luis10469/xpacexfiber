import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarClock, Mail, Phone } from 'lucide-react';
import api from '../../../shared/services/api.js';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { fecha, pesos } from '../../../shared/utils/formato.js';
import CambiarFechaModal from './CambiarFechaModal.jsx';
import EstadoCliente from './EstadoCliente.jsx';

const AYUDA_ESTADO = {
  activo: 'Tiene servicio y se le factura cada mes.',
  suspendido: 'Servicio detenido, por ejemplo por falta de pago. Se puede reactivar.',
  cancelado: 'Ya no es cliente. Su historial se conserva.',
};

const aFormulario = (c) => ({
  usuario_id: c.usuario_id,
  nombre: c.nombre ?? '',
  correo: c.correo ?? '',
  telefono: c.telefono ?? '',
  plan_id: c.plan_id ? String(c.plan_id) : '',
  zona_id: c.zona_id ? String(c.zona_id) : '',
  direccion: c.direccion ?? '',
  estado: c.estado ?? 'activo',
  dia_facturacion: c.dia_facturacion ? String(c.dia_facturacion) : '',
  dias_vencimiento: c.dias_vencimiento != null ? String(c.dias_vencimiento) : '',
});

const Seccion = ({ titulo, children }) => (
  <fieldset className="space-y-4">
    <legend className="text-xs font-semibold uppercase tracking-[0.08em] text-tenue mb-3">{titulo}</legend>
    {children}
  </fieldset>
);

/** Ficha de un cliente: ver y cambiar sus datos, su servicio y su cobro. */
const ClienteFicha = ({ cliente, planes, zonas, onCerrar, onGuardado }) => {
  const [form, setForm] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [cambiandoFecha, setCambiandoFecha] = useState(false);

  useEffect(() => {
    if (cliente) {
      setForm(aFormulario(cliente));
      setErrores({});
    }
  }, [cliente]);

  if (!cliente || !form) return null;

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const encontrados = {};
    if (form.nombre.trim().length < 2) encontrados.nombre = 'Escribe el nombre.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) encontrados.correo = 'Escribe un correo válido.';
    setErrores(encontrados);
    if (Object.keys(encontrados).length) return;

    setGuardando(true);
    try {
      await api.put(`/clientes/${cliente.id}`, form);
      toast.success('Cliente actualizado');
      onGuardado();
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos) setErrores(datos.campos);
      toast.error(datos?.message || 'No se pudo guardar el cliente.');
    } finally {
      setGuardando(false);
    }
  };

  // Si el plan o la zona actual ya no están en las listas (plan retirado, zona
  // borrada), se muestran igual para no cambiarlos sin querer.
  const planesVisibles = planes.some((p) => String(p.id) === form.plan_id) || !form.plan_id
    ? planes
    : [...planes, { id: form.plan_id, nombre: cliente.nombre_plan || 'Plan retirado', velocidad: '' }];
  const zonasVisibles = zonas.some((z) => String(z.id) === form.zona_id) || !form.zona_id
    ? zonas
    : [...zonas, { id: form.zona_id, nombre: cliente.nombre_zona || 'Zona borrada' }];

  return (
    <>
      <Modal
        abierto={!cambiandoFecha}
        onCerrar={onCerrar}
        titulo={cliente.nombre}
        descripcion={`Contrato ${cliente.codigo_contrato || 'sin número'}`}
        ancho="max-w-2xl"
        pie={
          <>
            <Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton>
            <Boton type="submit" form="form-cliente" cargando={guardando} textoCargando="Guardando…">Guardar cambios</Boton>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-suave mb-6">
          <EstadoCliente estado={cliente.estado} />
          {cliente.telefono && (
            <a href={`tel:${cliente.telefono.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-texto">
              <Phone size={14} /> {cliente.telefono}
            </a>
          )}
          {cliente.correo && (
            <a href={`mailto:${cliente.correo}`} className="inline-flex items-center gap-1.5 hover:text-texto break-all">
              <Mail size={14} /> {cliente.correo}
            </a>
          )}
        </div>

        <form id="form-cliente" onSubmit={guardar} noValidate className="space-y-8">
          <Seccion titulo="Persona">
            <Campo etiqueta="Nombre" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} maxLength={100} />
            <div className="grid sm:grid-cols-2 gap-4">
              <Campo etiqueta="Correo" type="email" value={form.correo} onChange={cambiar('correo')} error={errores.correo} />
              <Campo etiqueta="Teléfono" type="tel" opcional value={form.telefono} onChange={cambiar('telefono')} error={errores.telefono} />
            </div>
          </Seccion>

          <Seccion titulo="Servicio">
            <div className="grid sm:grid-cols-2 gap-4">
              <Campo como="select" etiqueta="Plan" value={form.plan_id} onChange={cambiar('plan_id')} error={errores.plan_id}>
                <option value="">Sin plan</option>
                {planesVisibles.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.nombre}{p.velocidad ? ` · ${p.velocidad}` : ''}{p.precio ? ` · ${pesos(p.precio)}` : ''}
                  </option>
                ))}
              </Campo>
              <Campo como="select" etiqueta="Zona" value={form.zona_id} onChange={cambiar('zona_id')} error={errores.zona_id}>
                <option value="">Sin zona</option>
                {zonasVisibles.map((z) => (
                  <option key={z.id} value={String(z.id)}>{z.nombre}{z.estado === false ? ' (pausada)' : ''}</option>
                ))}
              </Campo>
            </div>
            <Campo etiqueta="Dirección" value={form.direccion} onChange={cambiar('direccion')} error={errores.direccion} maxLength={200} />
            <Campo
              como="select"
              etiqueta="Estado"
              value={form.estado}
              onChange={cambiar('estado')}
              error={errores.estado}
              ayuda={AYUDA_ESTADO[form.estado]}
            >
              <option value="activo">Activo</option>
              <option value="suspendido">Suspendido</option>
              <option value="cancelado">Cancelado</option>
            </Campo>
            <div className="flex flex-wrap items-center justify-between gap-3 bg-fondo border border-linea rounded-lg px-4 py-3">
              <p className="text-sm">
                <span className="text-suave">Instalado el </span>
                {cliente.fecha_instalacion ? fecha(cliente.fecha_instalacion) : 'sin fecha'}
              </p>
              <Boton variante="fantasma" className="text-sm text-acento hover:text-acento-fuerte" onClick={() => setCambiandoFecha(true)}>
                <CalendarClock size={15} /> Cambiar fecha
              </Boton>
            </div>
          </Seccion>

          <Seccion titulo="Cobro">
            <div className="grid grid-cols-2 gap-4">
              <Campo
                etiqueta="Día de facturación"
                type="number"
                inputMode="numeric"
                min="1"
                max="31"
                opcional
                value={form.dia_facturacion}
                onChange={cambiar('dia_facturacion')}
                error={errores.dia_facturacion}
                ayuda="Día del mes en que se emite la factura."
              />
              <Campo
                etiqueta="Días para pagar"
                type="number"
                inputMode="numeric"
                min="0"
                max="90"
                opcional
                value={form.dias_vencimiento}
                onChange={cambiar('dias_vencimiento')}
                error={errores.dias_vencimiento}
                ayuda="Después de emitida, antes de vencerse."
              />
            </div>
          </Seccion>
        </form>
      </Modal>

      <CambiarFechaModal
        abierto={cambiandoFecha}
        cerrar={() => setCambiandoFecha(false)}
        clienteId={cliente.id}
        fechaActual={cliente.fecha_instalacion}
        recargar={onGuardado}
      />
    </>
  );
};

export default ClienteFicha;
