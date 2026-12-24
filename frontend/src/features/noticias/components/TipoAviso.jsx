export const TIPOS_AVISO = {
  noticia: { texto: 'Noticia', clase: 'bg-info-suave text-info' },
  mantenimiento: { texto: 'Mantenimiento', clase: 'bg-aviso-suave text-aviso' },
  aviso: { texto: 'Importante', clase: 'bg-peligro-suave text-peligro' },
  promocion: { texto: 'Promoción', clase: 'bg-exito-suave text-exito' },
};

const TipoAviso = ({ tipo }) => {
  const t = TIPOS_AVISO[tipo];
  if (!t) return null;
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${t.clase}`}>{t.texto}</span>;
};

export default TipoAviso;
