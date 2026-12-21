import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronRight, Plus, Search } from 'lucide-react';
import api from '../../../shared/services/api.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Estadistica from '../../../shared/components/UI/Estadistica.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { fecha, pesos } from '../../../shared/utils/formato.js';
import EstadoFactura, { estadoVisible } from '../components/EstadoFactura.jsx';
import FacturaDetalle from '../components/FacturaDetalle.jsx';
import NuevaFacturaModal from '../components/NuevaFacturaModal.jsx';

const PESTANAS = [
  { id: 'pendiente', texto: 'Por pagar' },
  { id: 'vencida', texto: 'Vencidas' },
  { id: 'pagada', texto: 'Pagadas' },
  { id: 'anulada', texto: 'Anuladas' },
  { id: 'todas', texto: 'Todas' },
];

const normalizar = (t) =>
  (t || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const suma = (lista) => lista.reduce((total, f) => total + Number(f.monto || 0), 0);

const Facturacion = () => {
  const [facturas, setFacturas] = useState(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [pestana, setPestana] = useState('pendiente');
  const [busqueda, setBusqueda] = useState('');
  const [seleccionada, setSeleccionada] = useState(null);
  const [creando, setCreando] = useState(false);

  const cargar = useCallback(() => {
    setErrorCarga(false);
    api
      .get('/facturas')
      .then(({ data }) => setFacturas(data.facturas || []))
      .catch(() => setErrorCarga(true));
  }, []);

  useEffect(cargar, [cargar]);

  const porEstado = useMemo(() => {
    const grupos = { pendiente: [], vencida: [], pagada: [], anulada: [], todas: facturas || [] };
    facturas?.forEach((f) => grupos[estadoVisible(f)]?.push(f));
    return grupos;
  }, [facturas]);

  const visibles = useMemo(() => {
    if (!facturas) return null;
    const q = normalizar(busqueda.trim());
    return porEstado[pestana].filter(
      (f) => !q || normalizar(`${f.numero} ${f.cliente_nombre} ${f.cliente_correo} ${f.periodo} ${f.codigo_contrato}`).includes(q)
    );
  }, [facturas, porEstado, pestana, busqueda]);

  const cargando = !facturas && !errorCarga;

  const alCambiar = () => {
    setSeleccionada(null);
    setCreando(false);
    cargar();
  };

  return (
    <div>
      <EncabezadoPagina titulo="Facturación" descripcion="Las facturas de los clientes. Cuando te paguen, regístralo aquí.">
        <Boton onClick={() => setCreando(true)}>
          <Plus size={16} /> Nueva factura
        </Boton>
      </EncabezadoPagina>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <Estadistica
          cargando={cargando}
          etiqueta="Por cobrar al día"
          valor={pesos(suma(porEstado.pendiente))}
          detalle={`${porEstado.pendiente.length} ${porEstado.pendiente.length === 1 ? 'factura' : 'facturas'}`}
        />
        <Estadistica
          cargando={cargando}
          etiqueta="Vencido"
          valor={pesos(suma(porEstado.vencida))}
          detalle={`${porEstado.vencida.length} ${porEstado.vencida.length === 1 ? 'factura' : 'facturas'}`}
        />
        <div className="col-span-2 lg:col-span-1">
          <Estadistica
            cargando={cargando}
            etiqueta="Pagado"
            valor={pesos(suma(porEstado.pagada))}
            detalle={`${porEstado.pagada.length} ${porEstado.pagada.length === 1 ? 'factura' : 'facturas'}`}
          />
        </div>
      </div>

      {errorCarga && (
        <div className="text-sm mb-6">
          <p className="text-peligro">No se pudieron cargar las facturas.</p>
          <Boton variante="secundario" tamano="sm" className="mt-3" onClick={cargar}>Reintentar</Boton>
        </div>
      )}

      {facturas?.length > 0 && (
        <>
          <div className="flex gap-1 overflow-x-auto border-b border-linea mb-4" role="tablist">
            {PESTANAS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={pestana === p.id}
                onClick={() => setPestana(p.id)}
                className={`px-3 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${
                  pestana === p.id ? 'border-acento text-texto font-semibold' : 'border-transparent text-suave hover:text-texto'
                }`}
              >
                {p.texto} <span className="text-tenue font-normal">{porEstado[p.id].length}</span>
              </button>
            ))}
          </div>
          <label className="relative block sm:w-96 mb-4">
            <span className="sr-only">Buscar factura</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-tenue" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Cliente, número o periodo"
              className="w-full bg-superficie border border-linea rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-tenue focus:outline-none focus:border-acento"
            />
          </label>
        </>
      )}

      {cargando && <div className="h-72 rounded-xl bg-superficie border border-linea animate-pulse" />}

      {facturas?.length === 0 && (
        <div className="bg-superficie border border-linea rounded-xl px-6 py-10 text-center">
          <p className="font-semibold">Todavía no hay facturas.</p>
          <p className="text-suave text-sm mt-1">Publica la primera con "Nueva factura".</p>
        </div>
      )}

      {visibles?.length === 0 && facturas?.length > 0 && (
        <p className="text-suave py-8 text-center">
          {busqueda ? `Ninguna factura coincide con "${busqueda}".` : 'No hay facturas aquí.'}
        </p>
      )}

      {visibles?.length > 0 && (
        <div className="bg-superficie border border-linea rounded-xl overflow-hidden">
          <div className="hidden md:grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_96px_20px] gap-4 px-5 py-3 border-b border-linea text-xs font-semibold uppercase tracking-[0.08em] text-tenue">
            <span>Cliente</span>
            <span>Periodo</span>
            <span className="text-right">Valor</span>
            <span>Vence</span>
            <span>Estado</span>
            <span />
          </div>
          <ul className="divide-y divide-linea">
            {visibles.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => setSeleccionada(f)}
                  className="w-full text-left px-5 py-4 hover:bg-fondo transition-colors grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_96px_20px] gap-x-4 gap-y-1 items-center"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold truncate">{f.cliente_nombre}</span>
                    <span className="block text-sm text-suave">{f.numero}</span>
                  </span>
                  <span className="md:hidden justify-self-end font-semibold tabular-nums">{pesos(f.monto)}</span>
                  <span className="text-sm text-suave md:text-texto min-w-0 truncate">{f.periodo || '—'}</span>
                  <span className="hidden md:block text-right font-semibold tabular-nums">{pesos(f.monto)}</span>
                  <span className="md:hidden justify-self-end"><EstadoFactura factura={f} /></span>
                  <span className="hidden md:block text-sm">{f.fecha_vencimiento ? fecha(f.fecha_vencimiento) : '—'}</span>
                  <span className="hidden md:block"><EstadoFactura factura={f} /></span>
                  <ChevronRight size={18} className="hidden md:block text-tenue" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <FacturaDetalle factura={seleccionada} onCerrar={() => setSeleccionada(null)} onCambio={alCambiar} />
      <NuevaFacturaModal abierto={creando} onCerrar={() => setCreando(false)} onCreada={alCambiar} />
    </div>
  );
};

export default Facturacion;
