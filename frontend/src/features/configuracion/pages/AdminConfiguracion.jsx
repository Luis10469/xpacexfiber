import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import { enlaceWhatsapp, mostrarWhatsapp } from '../../../shared/utils/whatsapp.js';

const Configuracion = () => {
  const [guardado, setGuardado] = useState(undefined);
  const [numero, setNumero] = useState('');
  const [error, setError] = useState('');
  const [errorCarga, setErrorCarga] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const aplicar = ({ whatsapp }) => {
    setGuardado(whatsapp);
    setNumero(mostrarWhatsapp(whatsapp));
  };

  const cargar = useCallback(() => {
    setErrorCarga(false);
    api.get('/configuracion').then(({ data }) => aplicar(data)).catch(() => setErrorCarga(true));
  }, []);

  useEffect(cargar, [cargar]);

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    setGuardando(true);
    try {
      const { data } = await api.put('/configuracion', { whatsapp: numero });
      aplicar(data);
      toast.success(data.whatsapp ? 'Número guardado' : 'WhatsApp desactivado');
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos?.whatsapp) setError(datos.campos.whatsapp);
      else toast.error(datos?.message || 'No se pudo guardar el número.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div>
      <EncabezadoPagina titulo="Configuración" descripcion="Los datos del negocio que usa el sitio. Puedes cambiarlos cuando quieras." />

      {errorCarga && (
        <div className="text-sm">
          <p className="text-peligro">No se pudo cargar la configuración.</p>
          <Boton variante="secundario" tamano="sm" className="mt-3" onClick={cargar}>Reintentar</Boton>
        </div>
      )}

      {!errorCarga && guardado === undefined && <div className="h-56 max-w-xl rounded-xl bg-superficie border border-linea animate-pulse" />}

      {!errorCarga && guardado !== undefined && (
        <form onSubmit={guardar} noValidate className="bg-superficie border border-linea rounded-xl p-6 max-w-xl">
          <h2 className="font-titulo text-xl">WhatsApp de la empresa</h2>
          <p className="text-sm text-suave mt-1 mb-5">
            Cuando un cliente abre un ticket, puede enviarlo también a este número. El cambio vale desde el siguiente ticket.
          </p>
          <Campo
            etiqueta="Número"
            type="tel"
            value={numero}
            onChange={(e) => {
              setNumero(e.target.value);
              setError('');
            }}
            error={error}
            ayuda="Si lo dejas vacío, no se ofrece WhatsApp. Para otro país, empieza con + y su código."
            maxLength={30}
            placeholder="300 123 4567"
          />
          <div className="flex flex-wrap items-center gap-4 mt-6">
            <Boton type="submit" cargando={guardando} textoCargando="Guardando…" disabled={numero.trim() === mostrarWhatsapp(guardado)}>
              Guardar
            </Boton>
            {guardado && (
              <a
                href={enlaceWhatsapp(guardado, 'Prueba desde el panel de SPEFIBER')}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-acento hover:text-acento-fuerte"
              >
                Probar el número guardado
              </a>
            )}
          </div>
        </form>
      )}
    </div>
  );
};

export default Configuracion;
