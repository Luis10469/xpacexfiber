import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, Search } from 'lucide-react';
import api from '../../../shared/services/api.js';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import ConfirmModal from '../../../shared/components/Modals/ConfirmModal.jsx';
import { pesos } from '../../../shared/utils/formato.js';
import { hoyISO, periodoDe, sumarDias } from '../../../shared/utils/fechas.js';
import { normalizar } from '../../../shared/utils/texto.js';

const DIAS_PARA_PAGAR = 10;

const formularioVacio = () => {
  const hoy = hoyISO();
  return {
    cliente: null,
    plan_id: '',
    periodo: periodoDe(hoy),
    concepto: '',
    monto: '',
    fecha_emision: hoy,
    fecha_vencimiento: sumarDias(hoy, DIAS_PARA_PAGAR),
    estado: 'pendiente',
  };
};

/** Publica una factura: el cliente la ve en su panel y le llega un aviso. `onCreada` la recibe para enviarla. */
const NuevaFacturaModal = ({ abierto, onCerrar, onCreada }) => {
  const [clientes, setClientes] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [form, setForm] = useState(formularioVacio);
  const [errores, setErrores] = useState({});
  const [publicando, setPublicando] = useState(false);
  const [duplicada, setDuplicada] = useState(null);

  useEffect(() => {
    if (!abierto) return;
    setForm(formularioVacio());
    setBusqueda('');
    setErrores({});
    setDuplicada(null);
    api
      .get('/clientes')
      .then(({ data }) => setClientes(data.filter((c) => c.estado !== 'cancelado')))
      .catch(() => setClientes([]));
  }, [abierto]);

  const coincidencias = useMemo(() => {
    if (!clientes) return [];
    const q = normalizar(busqueda.trim());
    return clientes.filter((c) => !q || normalizar(`${c.nombre} ${c.direccion} ${c.codigo_contrato}`).includes(q)).slice(0, 8);
  }, [clientes, busqueda]);

  const elegir = (c) => {
    const dias = Number(c.dias_vencimiento) || DIAS_PARA_PAGAR;
    setForm((f) => ({
      ...f,
      cliente: c,
      plan_id: c.plan_id || '',
      monto: c.precio_plan ? String(Number(c.precio_plan)) : '',
      concepto: c.nombre_plan ? `Internet ${c.nombre_plan}` : 'Servicio de internet',
      fecha_vencimiento: sumarDias(f.fecha_emision, dias),
    }));
    setErrores({});
  };

  const cambiar = (campo) => (e) => {
    const valor = e.target.value;
    setForm((f) => {
      const nuevo = { ...f, [campo]: valor };
      // Al mover la emisión, el periodo y el vencimiento la acompañan.
      if (campo === 'fecha_emision' && valor) {
        nuevo.periodo = periodoDe(valor);
        nuevo.fecha_vencimiento = sumarDias(valor, Number(f.cliente?.dias_vencimiento) || DIAS_PARA_PAGAR);
      }
      return nuevo;
    });
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  const enviar = async (forzar) => {
    setPublicando(true);
    try {
      const { data } = await api.post('/facturas', {
        cliente_id: form.cliente.id,
        plan_id: form.plan_id || null,
        monto: Number(form.monto),
        periodo: form.periodo.trim(),
        concepto: form.concepto.trim(),
        fecha_emision: form.fecha_emision,
        fecha_vencimiento: form.fecha_vencimiento || null,
        estado: form.estado,
        forzar,
      });
      toast.success(`Factura ${data.factura.numero} publicada. ${data.cliente.nombre} ya la puede ver.`);
      setDuplicada(null);
      onCreada({
        ...data.factura,
        cliente_nombre: data.cliente.nombre,
        cliente_correo: data.cliente.correo,
        codigo_contrato: form.cliente.codigo_contrato,
      });
    } catch (err) {
      if (err.response?.status === 409) {
        setDuplicada(err.response.data.message);
        return;
      }
      toast.error(err.response?.data?.message || 'No se pudo publicar la factura.');
    } finally {
      setPublicando(false);
    }
  };

  const publicar = (e) => {
    e.preventDefault();
    const encontrados = {};
    if (!form.cliente) encontrados.cliente = 'Elige el cliente.';
    if (!(Number(form.monto) > 0)) encontrados.monto = 'Escribe un valor mayor que cero.';
    if (!form.fecha_emision) encontrados.fecha_emision = 'Elige la fecha.';
    if (form.fecha_vencimiento && form.fecha_vencimiento < form.fecha_emision) {
      encontrados.fecha_vencimiento = 'No puede vencer antes de emitirse.';
    }
    setErrores(encontrados);
    if (!Object.keys(encontrados).length) enviar(false);
  };

  return (
    <>
      <Modal
        abierto={abierto && !duplicada}
        onCerrar={onCerrar}
        titulo="Nueva factura"
        descripcion="El cliente la ve en su panel y recibe un aviso."
        ancho="max-w-xl"
        pie={
          <>
            <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
            <Boton type="submit" form="form-factura" cargando={publicando} textoCargando="Publicando…">Publicar factura</Boton>
          </>
        }
      >
        <form id="form-factura" onSubmit={publicar} noValidate className="space-y-5">
          {form.cliente ? (
            <div className="flex items-start justify-between gap-3 bg-fondo border border-linea rounded-lg px-4 py-3">
              <div className="min-w-0">
                <p className="font-semibold">{form.cliente.nombre}</p>
                <p className="text-sm text-suave truncate">
                  {[form.cliente.nombre_plan, form.cliente.nombre_zona, form.cliente.direccion].filter(Boolean).join(' · ')}
                </p>
              </div>
              <Boton variante="fantasma" className="text-sm text-acento shrink-0" onClick={() => setForm((f) => ({ ...f, cliente: null }))}>
                Cambiar
              </Boton>
            </div>
          ) : (
            <div>
              <p className="text-sm font-semibold mb-1.5">Cliente</p>
              <label className="relative block">
                <span className="sr-only">Buscar cliente</span>
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-tenue" />
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por nombre, dirección o contrato"
                  className={`w-full bg-superficie border rounded-lg pl-9 pr-3 py-2.5 text-sm placeholder:text-tenue focus:outline-none focus:border-acento ${
                    errores.cliente ? 'border-peligro' : 'border-linea'
                  }`}
                />
              </label>
              {errores.cliente && <p className="text-sm text-peligro mt-1.5">{errores.cliente}</p>}
              <ul className="mt-2 border border-linea rounded-lg divide-y divide-linea max-h-56 overflow-y-auto">
                {clientes === null && <li className="px-4 py-3 text-sm text-tenue">Cargando clientes…</li>}
                {clientes && coincidencias.length === 0 && <li className="px-4 py-3 text-sm text-suave">Ningún cliente coincide.</li>}
                {coincidencias.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => elegir(c)} className="w-full text-left px-4 py-2.5 hover:bg-fondo transition-colors">
                      <span className="block text-sm font-semibold">{c.nombre}</span>
                      <span className="block text-xs text-suave truncate">
                        {[c.nombre_plan, c.nombre_zona, c.estado === 'suspendido' ? 'Suspendido' : null].filter(Boolean).join(' · ')}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <Campo etiqueta="Concepto" value={form.concepto} onChange={cambiar('concepto')} maxLength={255} placeholder="Internet Hogar" />
            <Campo etiqueta="Periodo" value={form.periodo} onChange={cambiar('periodo')} maxLength={50} />
          </div>
          <Campo
            etiqueta="Valor"
            type="number"
            inputMode="numeric"
            min="0"
            step="1000"
            value={form.monto}
            onChange={cambiar('monto')}
            error={errores.monto}
            ayuda={form.monto && !errores.monto ? pesos(form.monto) : undefined}
          />
          <div className="grid grid-cols-2 gap-4">
            <Campo etiqueta="Emisión" type="date" value={form.fecha_emision} onChange={cambiar('fecha_emision')} error={errores.fecha_emision} />
            <Campo
              etiqueta="Vence"
              type="date"
              value={form.fecha_vencimiento}
              min={form.fecha_emision}
              onChange={cambiar('fecha_vencimiento')}
              error={errores.fecha_vencimiento}
            />
          </div>
          <Campo
            como="select"
            etiqueta="Al publicarla"
            value={form.estado}
            onChange={cambiar('estado')}
            ayuda={form.estado === 'pagada' ? 'Úsalo si el cliente ya pagó, por ejemplo en efectivo al momento.' : undefined}
          >
            <option value="pendiente">Queda por pagar</option>
            <option value="pagada">Ya está pagada</option>
          </Campo>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(duplicada)}
        title="¿Publicar otra factura del mismo periodo?"
        message={duplicada}
        subMessage="Si fue un error, cancela. Si de verdad es un cobro adicional, publícala."
        confirmText="Sí, publicar"
        cargando={publicando}
        onConfirm={() => enviar(true)}
        onCancel={() => setDuplicada(null)}
      />
    </>
  );
};

export default NuevaFacturaModal;
