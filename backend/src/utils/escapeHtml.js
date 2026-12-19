// Convierte texto escrito por usuarios en texto seguro para meterlo en HTML
// (correos y plantillas). Evita que un "nombre" con etiquetas se interprete.
const reemplazos = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escapeHtml = (valor) =>
  String(valor ?? '').replace(/[&<>"']/g, (caracter) => reemplazos[caracter]);
