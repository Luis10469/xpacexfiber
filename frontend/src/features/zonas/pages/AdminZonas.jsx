import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus, Search } from 'lucide-react';
import api from '../../../shared/services/api.js';
import EncabezadoPagina from '../../../shared/components/UI/EncabezadoPagina.jsx';
import Boton from '../../../shared/components/UI/Boton.jsx';
import Campo from '../../../shared/components/UI/Campo.jsx';
import Modal from '../../../shared/components/UI/Modal.jsx';
import ConfirmModal from '../../../shared/components/Modals/ConfirmModal.jsx';

const vacio = { nombre: '', descripcion: '', estado: 'true' };

const normalizar = (t) =>
  (t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const Zonas = () => {
  const [zonas, setZonas] = useState(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [editando, setEditando] = useState(null); // null = cerrado, 'nueva' o la zona
  const [form, setForm] = useState(vacio);
  const [errorNombre, setErrorNombre] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [aBorrar, setABorrar] = useState(null);
  const [borrando, setBorrando] = useState(false);

  const cargar = useCallback(() => {
    setErrorCarga(false);
    api
      .get('/zonas')
      .then(({ data }) => setZonas(data))
      .catch(() => setErrorCarga(true));
  }, []);

  useEffect(cargar, [cargar]);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    if (!zonas || !q) return zonas;
    return zonas.filter((z) => normalizar(`${z.nombre} ${z.descripcion}`).includes(q));
  }, [zonas, busqueda]);

  const activas = zonas?.filter((z) => z.estado).length ?? 0;

  const abrir = (zona) => {
    setEditando(zona || 'nueva');
    setErrorNombre('');
    setForm(zona ? { nombre: zona.nombre, descripcion: zona.descripcion || '', estado: String(Boolean(zona.estado)) } : vacio);
  };

  const guardar = async (e) => {
    e.preventDefault();
    if (form.nombre.trim().length < 2) {
      setErrorNombre('Escribe el nombre del barrio o sector.');
      return;
    }
    const datos = { nombre: form.nombre.trim(), descripcion: form.descripcion.trim(), estado: form.estado === 'true' };
    setGuardando(true);
    try {
      if (editando === 'nueva') {
        await api.post('/zonas', datos);
        toast.success('Zona agregada');
      } else {
        await api.put(`/zonas/${editando.id}`, datos);
        toast.success('Zona actualizada');
      }
      setEditando(null);
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se pudo guardar la zona.');
    } finally {
      setGuardando(false);
    }
  };

  const borrar = async () => {
    setBorrando(true);
    try {
      await api.delete(`/zonas/${aBorrar.id}`);
      toast.success('Zona borrada');
      setABorrar(null);
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se pudo borrar la zona.');
    } finally {
      setBorrando(false);
    }
  };

  return (
    <div>
      <EncabezadoPagina
        titulo="Zonas"
        descripcion="Los barrios y sectores donde llega la fibra. Las zonas con servicio son las que encuentra la gente en Cobertura."
      >
        <Boton onClick={() => abrir(null)}>
          <Plus size={16} /> Nueva zona
        </Boton>
      </EncabezadoPagina>

      {errorCarga && (
        <div className="text-sm mb-6">
          <p className="text-peligro">No se pudieron cargar las zonas.</p>
          <Boton variante="secundario" tamano="sm" className="mt-3" onClick={cargar}>Reintentar</Boton>
        </div>
      )}

      {zonas?.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <label className="relative sm:w-80">
            <span className="sr-only">Buscar zona</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-tenue" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar barrio o sector"
              className="w-full bg-superficie border border-linea rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-tenue focus:outline-none focus:border-acento"
            />
          </label>
          <p className="text-sm text-suave">
            {activas} con servicio · {zonas.length - activas} pausadas
          </p>
        </div>
      )}

      {!errorCarga && zonas === null && <div className="h-64 rounded-xl bg-superficie border border-linea animate-pulse" />}

      {zonas?.length === 0 && (
        <div className="bg-superficie border border-linea rounded-xl px-6 py-10 text-center">
          <p className="font-semibold">Todavía no hay zonas.</p>
          <p className="text-suave text-sm mt-1 max-w-md mx-auto">
            Agrega los barrios donde ya llega la fibra. Mientras no haya ninguna, la página de Cobertura le dice a la gente que escriba por Contacto.
          </p>
        </div>
      )}

      {visibles?.length === 0 && zonas?.length > 0 && (
        <p className="text-suave py-8 text-center">Ninguna zona coincide con "{busqueda}".</p>
      )}

      {visibles?.length > 0 && (
        <ul className="bg-superficie border border-linea rounded-xl divide-y divide-linea">
          {visibles.map((zona) => (
            <li key={zona.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{zona.nombre}</p>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      zona.estado ? 'bg-exito-suave text-exito' : 'bg-aviso-suave text-aviso'
                    }`}
                  >
                    {zona.estado ? 'Con servicio' : 'Pausada'}
                  </span>
                </div>
                {zona.descripcion && <p className="text-sm text-suave mt-0.5">{zona.descripcion}</p>}
                <p className="text-xs text-tenue mt-1">
                  {zona.clientes === 1 ? '1 cliente' : `${zona.clientes ?? 0} clientes`}
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <Boton variante="secundario" tamano="sm" onClick={() => abrir(zona)}>
                  <Pencil size={14} /> Editar
                </Boton>
                {!zona.clientes && (
                  <Boton variante="fantasma" className="text-sm text-suave hover:text-peligro" onClick={() => setABorrar(zona)}>
                    Borrar
                  </Boton>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        abierto={editando !== null}
        onCerrar={() => setEditando(null)}
        titulo={editando === 'nueva' ? 'Nueva zona' : 'Editar zona'}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setEditando(null)}>Cancelar</Boton>
            <Boton type="submit" form="form-zona" cargando={guardando} textoCargando="Guardando…">Guardar</Boton>
          </>
        }
      >
        <form id="form-zona" onSubmit={guardar} noValidate className="space-y-4">
          <Campo
            etiqueta="Barrio o sector"
            value={form.nombre}
            onChange={(e) => {
              setForm((f) => ({ ...f, nombre: e.target.value }));
              setErrorNombre('');
            }}
            error={errorNombre}
            maxLength={100}
          />
          <Campo
            como="textarea"
            etiqueta="Detalle"
            opcional
            value={form.descripcion}
            onChange={(e) => setForm((f) => ({ ...f, descripcion: e.target.value }))}
            placeholder="Calles o puntos de referencia que cubre."
            ayuda="Se muestra en Cobertura para que la gente reconozca su sector."
            maxLength={255}
          />
          <Campo
            como="select"
            etiqueta="Estado"
            value={form.estado}
            onChange={(e) => setForm((f) => ({ ...f, estado: e.target.value }))}
            ayuda={form.estado === 'true' ? 'Aparece en Cobertura y se puede pedir instalación.' : 'No aparece en Cobertura. Los clientes que ya tiene no se ven afectados.'}
          >
            <option value="true">Con servicio</option>
            <option value="false">Pausada</option>
          </Campo>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(aBorrar)}
        title="¿Borrar esta zona?"
        message={aBorrar ? `"${aBorrar.nombre}" se borrará y dejará de aparecer en Cobertura.` : ''}
        subMessage="Si solo quieres dejar de ofrecer servicio ahí por un tiempo, mejor pausala desde Editar."
        confirmText="Sí, borrar"
        color="red"
        cargando={borrando}
        onConfirm={borrar}
        onCancel={() => setABorrar(null)}
      />
    </div>
  );
};

export default Zonas;
