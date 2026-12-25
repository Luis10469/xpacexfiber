import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../shared/services/api.js';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';

const CAMPOS = ['razon_social', 'nit', 'direccion', 'formas_pago'];
const soloCampos = (datos) => Object.fromEntries(CAMPOS.map((campo) => [campo, datos[campo] || '']));

/** Lo que identifica al negocio en la factura y cómo se le paga. */
const DatosFactura = ({ iniciales }) => {
  const [guardado, setGuardado] = useState(() => soloCampos(iniciales));
  const [form, setForm] = useState(guardado);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  const sinCambios = CAMPOS.every((campo) => form[campo].trim() === guardado[campo]);

  const control = (campo) => ({
    value: form[campo],
    error: errores[campo],
    onChange: (e) => {
      const { value } = e.target;
      setForm((f) => ({ ...f, [campo]: value }));
      setErrores(({ [campo]: _, ...resto }) => resto);
    },
  });

  const guardar = async (e) => {
    e.preventDefault();
    setErrores({});
    setGuardando(true);
    try {
      const { data } = await api.put('/configuracion', form);
      const nuevos = soloCampos(data);
      setGuardado(nuevos);
      setForm(nuevos);
      toast.success('Datos guardados. Ya salen en las facturas.');
    } catch (err) {
      const datos = err.response?.data;
      if (datos?.campos) setErrores(datos.campos);
      else toast.error(datos?.message || 'No se pudieron guardar los datos.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={guardar} noValidate className="bg-superficie border border-linea rounded-xl p-6">
      <h2 className="font-titulo text-xl">Datos para las facturas</h2>
      <p className="text-sm text-suave mt-1 mb-5">Salen en el PDF que recibe el cliente. Lo que dejes vacío no aparece.</p>
      <div className="space-y-5">
        <Campo etiqueta="Nombre o razón social" maxLength={120} {...control('razon_social')} />
        <Campo etiqueta="NIT o cédula" maxLength={40} ayuda="Escríbelo como quieres que salga: NIT 900.123.456-7." {...control('nit')} />
        <Campo etiqueta="Dirección" maxLength={200} {...control('direccion')} />
        <Campo
          como="textarea"
          etiqueta="Cómo pagar"
          maxLength={500}
          placeholder={'Nequi: 300 123 4567\nBancolombia, ahorros: 123-456789-00'}
          ayuda="Una forma de pago por renglón. El cliente también las ve al abrir su factura."
          {...control('formas_pago')}
        />
      </div>
      <Boton type="submit" className="mt-6" cargando={guardando} textoCargando="Guardando…" disabled={sinCambios}>
        Guardar
      </Boton>
    </form>
  );
};

export default DatosFactura;
