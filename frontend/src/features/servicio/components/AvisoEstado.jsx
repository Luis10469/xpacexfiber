import Boton from '../../../shared/components/UI/Boton.jsx';

const AVISOS = {
  suspendido: {
    titulo: 'Tu servicio está suspendido',
    texto: 'Escríbenos para saber por qué y reactivarlo.',
    asunto: 'Quiero reactivar mi servicio',
  },
  cancelado: {
    titulo: 'Tu servicio está cancelado',
    texto: 'Si quieres volver, escríbenos y lo retomamos.',
    asunto: 'Quiero volver a tener el servicio',
  },
};

/** Avisa arriba de todo cuando el servicio no está activo. */
const AvisoEstado = ({ estado }) => {
  const aviso = AVISOS[estado];
  if (!aviso) return null;
  return (
    <div className="mb-6 bg-aviso-suave rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div>
        <p className="font-semibold text-aviso">{aviso.titulo}</p>
        <p className="text-sm mt-0.5">{aviso.texto}</p>
      </div>
      <Boton a="/cliente/tickets" state={{ nuevo: { asunto: aviso.asunto, categoria: 'Soporte general' } }} variante="secundario" tamano="sm">
        Escribirnos
      </Boton>
    </div>
  );
};

export default AvisoEstado;
