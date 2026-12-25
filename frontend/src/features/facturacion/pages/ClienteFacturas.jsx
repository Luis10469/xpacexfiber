import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import useDatos from '../../../shared/hooks/useDatos.js';
import useAlVolver from '../../../shared/hooks/useAlVolver.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import Estadistica from '../../../shared/components/UI/Estadistica.jsx';
import Pestanas from '../../../shared/components/UI/Pestanas.jsx';
import Buscador from '../../../shared/components/UI/Buscador.jsx';
import { fecha, pesos } from '../../../shared/utils/formato.js';
import { plural } from '../../../shared/utils/texto.js';
import EstadoFactura from '../components/EstadoFactura.jsx';
import FacturaCliente from '../components/FacturaCliente.jsx';
import { buscarFacturas, deuda, estadoVisible, porConfirmar } from '../utils/facturas.js';

const VACIO = {
  deuda: 'No tienes facturas por pagar.',
  pagadas: 'Todavía no hay pagos registrados.',
  todas: 'No hay facturas.',
};

/** De lo que se debe importa cuándo vence; de lo avisado, cuándo se avisó; de lo demás, cuándo se emitió. */
const fechaClave = (f) => {
  const estado = estadoVisible(f);
  if (estado === 'vencida') return `Venció ${fecha(f.fecha_vencimiento)}`;
  if (estado === 'pendiente') return f.fecha_vencimiento ? `Vence ${fecha(f.fecha_vencimiento)}` : '';
  if (estado === 'por_confirmar') return `Pago avisado ${fecha(f.pago_avisado_en)}`;
  return f.fecha_emision ? `Emitida ${fecha(f.fecha_emision)}` : '';
};

const ClienteFacturas = () => {
  const { datos, error, recargar } = useDatos('/facturas/mias');
  const [pestana, setPestana] = useState('todas');
  // Quien viene del enlace de una factura la encuentra ya buscada.
  const [parametros] = useSearchParams();
  const [busqueda, setBusqueda] = useState(parametros.get('buscar') || '');
  const [abierta, setAbierta] = useState(null);
  useAlVolver(recargar);

  const facturas = datos?.facturas;
  const debe = useMemo(() => deuda(facturas || []), [facturas]);
  const avisadas = useMemo(() => porConfirmar(facturas || []).cuantas, [facturas]);
  const grupos = useMemo(
    () => ({
      todas: facturas || [],
      deuda: debe.facturas,
      pagadas: (facturas || []).filter((f) => estadoVisible(f) === 'pagada'),
    }),
    [facturas, debe]
  );
  const cargando = !facturas && !error;
  const visibles = buscarFacturas(grupos[pestana], busqueda);
  const factura = facturas?.find((f) => f.numero === abierta);

  // Quien busca un número no sabe si ya la pagó: se busca en todas.
  const buscar = (texto) => {
    setBusqueda(texto);
    if (texto.trim()) setPestana('todas');
  };

  return (
    <div>
      <EncabezadoPagina titulo="Facturas" descripcion="Lo que debes y lo que ya pagaste." />

      {error && !facturas && <ErrorCarga mensaje="No se pudieron cargar tus facturas." onReintentar={recargar} />}

      {(cargando || facturas?.length > 0) && (
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          <Estadistica
            cargando={cargando}
            etiqueta="Por pagar"
            valor={pesos(debe.total)}
            detalle={
              [
                debe.facturas.length && plural(debe.facturas.length, 'factura', 'facturas'),
                debe.vencidas && plural(debe.vencidas, 'vencida', 'vencidas'),
                avisadas && plural(avisadas, 'pago por confirmar', 'pagos por confirmar'),
              ]
                .filter(Boolean)
                .join(', ') || 'Estás al día'
            }
          />
          <Estadistica
            cargando={cargando}
            etiqueta={debe.vencidas ? 'Venció' : 'Próximo vencimiento'}
            valor={debe.primera?.fecha_vencimiento ? fecha(debe.primera.fecha_vencimiento) : 'Ninguno'}
            detalle={debe.primera ? `Factura ${debe.primera.numero}` : undefined}
          />
        </div>
      )}

      {cargando && <div className="h-56 rounded-xl bg-superficie border border-linea animate-pulse" />}

      {facturas?.length === 0 && (
        <div className="bg-superficie border border-linea rounded-xl px-6 py-10 text-center">
          <p className="font-semibold">Todavía no tienes facturas.</p>
          <p className="text-suave text-sm mt-1">Cuando se emita la primera, la verás aquí y te llegará un aviso.</p>
        </div>
      )}

      {facturas?.length > 0 && (
        <>
          <Pestanas
            activa={pestana}
            onCambiar={setPestana}
            opciones={[
              { id: 'todas', texto: 'Todas', cuantos: grupos.todas.length },
              { id: 'deuda', texto: 'Por pagar', cuantos: grupos.deuda.length },
              { id: 'pagadas', texto: 'Pagadas', cuantos: grupos.pagadas.length },
            ]}
          />
          <Buscador etiqueta="Buscar factura" placeholder="Número de factura o periodo" valor={busqueda} onCambiar={buscar} />
          {visibles.length === 0 ? (
            <p className="text-suave py-8 text-center">{busqueda ? `Ninguna factura coincide con "${busqueda}".` : VACIO[pestana]}</p>
          ) : (
            <ul className="bg-superficie border border-linea rounded-xl divide-y divide-linea overflow-hidden">
              {visibles.map((f) => (
                <li key={f.numero}>
                  <button
                    type="button"
                    onClick={() => setAbierta(f.numero)}
                    className="w-full text-left px-5 py-4 hover:bg-fondo transition-colors grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_108px_auto_18px] gap-x-4 gap-y-1 items-center"
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold truncate">{f.periodo || f.concepto || 'Factura'}</span>
                      <span className="block text-sm text-suave">{f.numero}</span>
                    </span>
                    <span className="sm:hidden justify-self-end font-semibold tabular-nums">{pesos(f.monto)}</span>
                    <span className="text-sm text-suave">{fechaClave(f)}</span>
                    <span className="justify-self-end sm:justify-self-start"><EstadoFactura factura={f} /></span>
                    <span className="hidden sm:block justify-self-end font-semibold tabular-nums">{pesos(f.monto)}</span>
                    <ChevronRight size={18} className="hidden sm:block text-tenue" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {factura && <FacturaCliente factura={factura} onCerrar={() => setAbierta(null)} onCambio={recargar} />}
    </div>
  );
};

export default ClienteFacturas;
