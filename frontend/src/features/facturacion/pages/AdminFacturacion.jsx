import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import api from '../../../shared/services/api.js';
import useAlVolver from '../../../shared/hooks/useAlVolver.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Estadistica from '../../../shared/components/UI/Estadistica.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { fecha, pesos } from '../../../shared/utils/formato.js';
import { plural } from '../../../shared/utils/texto.js';
import EstadoFactura from '../components/EstadoFactura.jsx';
import { buscarFacturas, estadoVisible } from '../utils/facturas.js';
import FacturaDetalle from '../components/FacturaDetalle.jsx';
import NuevaFacturaModal from '../components/NuevaFacturaModal.jsx';
import Pestanas from '../../../shared/components/UI/Pestanas.jsx';
import Buscador from '../../../shared/components/UI/Buscador.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';

const PESTANAS = [
  { id: 'pendiente', texto: 'Por pagar' },
  { id: 'vencida', texto: 'Vencidas' },
  { id: 'por_confirmar', texto: 'Por confirmar' },
  { id: 'pagada', texto: 'Pagadas' },
  { id: 'anulada', texto: 'Anuladas' },
  { id: 'todas', texto: 'Todas' },
];

const suma = (lista) => lista.reduce((total, f) => total + Number(f.monto || 0), 0);

// `id` es el estado de las facturas que suma cada tarjeta.
const TARJETAS = [
  { id: 'pendiente', etiqueta: 'Por cobrar al día' },
  { id: 'vencida', etiqueta: 'Vencido' },
  { id: 'por_confirmar', etiqueta: 'Por confirmar' },
  { id: 'pagada', etiqueta: 'Pagado' },
];

const Facturacion = () => {
  const [facturas, setFacturas] = useState(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [parametros] = useSearchParams();
  const [elegida, setPestana] = useState(() => PESTANAS.find((p) => p.id === parametros.get('ver'))?.id);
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
  useAlVolver(cargar);

  const porEstado = useMemo(() => {
    const grupos = { pendiente: [], vencida: [], por_confirmar: [], pagada: [], anulada: [], todas: facturas || [] };
    facturas?.forEach((f) => grupos[estadoVisible(f)]?.push(f));
    return grupos;
  }, [facturas]);

  // Sin elegir ninguna, primero lo que espera una respuesta.
  const pestana = elegida || (porEstado.por_confirmar.length ? 'por_confirmar' : 'pendiente');

  const visibles = useMemo(
    () => (facturas ? buscarFacturas(porEstado[pestana], busqueda) : null),
    [facturas, porEstado, pestana, busqueda]
  );

  // Quien busca un número no sabe si ya está pagada o vencida: se busca en todas.
  const buscar = (texto) => {
    setBusqueda(texto);
    if (texto.trim()) setPestana('todas');
  };

  const cargando = !facturas && !errorCarga;

  const alCambiar = () => {
    setSeleccionada(null);
    cargar();
  };

  // Queda abierta para enviarla o descargarla de una vez.
  const alPublicar = (nueva) => {
    setCreando(false);
    setSeleccionada(nueva);
    cargar();
  };

  return (
    <div>
      <EncabezadoPagina titulo="Facturación" descripcion="Las facturas de los clientes. Cuando te paguen, regístralo aquí.">
        <Boton onClick={() => setCreando(true)}>
          <Plus size={16} /> Nueva factura
        </Boton>
      </EncabezadoPagina>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {TARJETAS.map(({ id, etiqueta }) => (
          <Estadistica
            key={id}
            cargando={cargando}
            etiqueta={etiqueta}
            valor={pesos(suma(porEstado[id]))}
            detalle={plural(porEstado[id].length, 'factura', 'facturas')}
          />
        ))}
      </div>

      {errorCarga && <ErrorCarga mensaje="No se pudieron cargar las facturas." onReintentar={cargar} />}

      {facturas?.length > 0 && (
        <>
          <Pestanas
            activa={pestana}
            onCambiar={setPestana}
            opciones={PESTANAS.map((p) => ({ ...p, cuantos: porEstado[p.id].length }))}
          />
          <Buscador etiqueta="Buscar factura" placeholder="Número, cliente o periodo" valor={busqueda} onCambiar={buscar} />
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
          <div className="hidden md:grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_108px_20px] gap-4 px-5 py-3 border-b border-linea text-xs font-semibold uppercase tracking-[0.08em] text-tenue">
            <span>Cliente</span>
            <span>Periodo</span>
            <span className="text-right">Valor</span>
            <span>Vence</span>
            <span>Estado</span>
            <span />
          </div>
          <ul className="divide-y divide-linea">
            {visibles.map((f) => (
              <li key={f.numero}>
                <button
                  type="button"
                  onClick={() => setSeleccionada(f)}
                  className="w-full text-left px-5 py-4 hover:bg-fondo transition-colors grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_108px_20px] gap-x-4 gap-y-1 items-center"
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
      <NuevaFacturaModal abierto={creando} onCerrar={() => setCreando(false)} onCreada={alPublicar} />
    </div>
  );
};

export default Facturacion;
