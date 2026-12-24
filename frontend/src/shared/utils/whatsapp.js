/** Enlace que abre WhatsApp con el mensaje escrito. `numero`: código del país y dígitos. */
export const enlaceWhatsapp = (numero, mensaje) => `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;

/** "573001234567" -> "+57 300 123 4567"; otros países, "+" y los dígitos. */
export const mostrarWhatsapp = (numero) => {
  const co = /^57(\d{3})(\d{3})(\d{4})$/.exec(numero || '');
  if (co) return `+57 ${co[1]} ${co[2]} ${co[3]}`;
  return numero ? `+${numero}` : '';
};

/** El teléfono de una persona como lo pide wa.me, o null si no es un celular. */
export const numeroWhatsapp = (telefono) => {
  const escrito = (telefono || '').trim();
  const digitos = escrito.replace(/\D/g, '');
  if (/^3\d{9}$/.test(digitos)) return `57${digitos}`;
  if (/^573\d{9}$/.test(digitos)) return digitos;
  return escrito.startsWith('+') && !digitos.startsWith('57') && digitos.length >= 8 ? digitos : null;
};
