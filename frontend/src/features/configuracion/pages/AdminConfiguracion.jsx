import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import ErrorCarga from '../../../shared/components/UI/ErrorCarga.jsx';
import useDatos from '../../../shared/hooks/useDatos.js';
import DatosFactura from '../components/DatosFactura.jsx';
import WhatsappEmpresa from '../components/WhatsappEmpresa.jsx';

const Configuracion = () => {
  const { datos, error, recargar } = useDatos('/configuracion');
  return (
    <div>
      <EncabezadoPagina titulo="Configuración" descripcion="Los datos del negocio que usan el sitio y las facturas. Puedes cambiarlos cuando quieras." />
      {error && !datos && <ErrorCarga mensaje="No se pudo cargar la configuración." onReintentar={recargar} />}
      {!error && !datos && <div className="h-56 max-w-xl rounded-xl bg-superficie border border-linea animate-pulse" />}
      {datos && (
        <div className="grid lg:grid-cols-2 gap-6 items-start max-w-5xl">
          <DatosFactura iniciales={datos} />
          <WhatsappEmpresa inicial={datos.whatsapp} />
        </div>
      )}
    </div>
  );
};

export default Configuracion;
