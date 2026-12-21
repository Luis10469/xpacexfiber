import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Modal from '../../../shared/components/UI/Modal.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';

/**
 * Cambiar la fecha de instalación exige la contraseña del administrador y un
 * motivo; el servidor deja el cambio en la auditoría del cliente.
 */
const CambiarFechaModal = ({ abierto, cerrar, clienteId, fechaActual, recargar }) => {
  const [fecha, setFecha] = useState('');
  const [password, setPassword] = useState('');
  const [motivo, setMotivo] = useState('');
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    setFecha(fechaActual ? String(fechaActual).substring(0, 10) : '');
    setPassword('');
    setMotivo('');
    setErrores({});
  }, [abierto, fechaActual]);

  const guardar = async (e) => {
    e.preventDefault();
    const encontrados = {};
    if (!fecha) encontrados.fecha = 'Elige la fecha.';
    if (motivo.trim().length < 10) encontrados.motivo = 'Explica el motivo (mínimo 10 caracteres).';
    if (!password) encontrados.password = 'Escribe tu contraseña.';
    setErrores(encontrados);
    if (Object.keys(encontrados).length) return;

    setGuardando(true);
    try {
      await api.put(`/clientes/${clienteId}/fecha-instalacion`, { fecha_instalacion: fecha, password, motivo: motivo.trim() });
      toast.success('Fecha de instalación actualizada');
      recargar();
      cerrar();
    } catch (err) {
      const mensaje = err.response?.data?.message || 'No se pudo cambiar la fecha.';
      if (err.response?.status === 403) setErrores({ password: mensaje });
      else toast.error(mensaje);
    } finally {
      setGuardando(false);
      setPassword('');
    }
  };

  return (
    <Modal
      abierto={abierto}
      onCerrar={cerrar}
      titulo="Cambiar fecha de instalación"
      descripcion="Afecta el cálculo de las facturas. El cambio queda registrado con tu nombre y el motivo."
      ancho="max-w-md"
      pie={
        <>
          <Boton variante="secundario" onClick={cerrar}>Cancelar</Boton>
          <Boton type="submit" form="form-fecha" cargando={guardando} textoCargando="Guardando…">Cambiar fecha</Boton>
        </>
      }
    >
      <form id="form-fecha" onSubmit={guardar} noValidate className="space-y-4">
        <Campo etiqueta="Nueva fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} error={errores.fecha} />
        <Campo
          como="textarea"
          etiqueta="Motivo"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          error={errores.motivo}
          placeholder="Ej.: la instalación se hizo el día siguiente por lluvia."
          maxLength={300}
        />
        <Campo
          etiqueta="Tu contraseña"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errores.password}
        />
      </form>
    </Modal>
  );
};

export default CambiarFechaModal;
