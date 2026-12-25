import PDFDocument from 'pdfkit';
import { estadoVisible, seDebe } from '../../utils/estadoFactura.js';
import { hoyEnColombia } from '../../utils/fechas.js';
import { fechaCorta, mostrarWhatsapp, pesos } from '../../utils/formato.js';

// Los colores claros del sitio (frontend/src/index.css): el PDF también se imprime.
const COLOR = { texto: '#1e2a24', suave: '#4c5a52', tenue: '#7d877f', linea: '#e0d9c8', fondo: '#f5f1e8', acento: '#1f6b4f' };
const ESTADO = {
  pendiente: { texto: 'Por pagar', tinta: '#2f5470', fondo: '#e0e9f0' },
  vencida: { texto: 'Vencida', tinta: '#9b2f22', fondo: '#f6e0db' },
  por_confirmar: { texto: 'Por confirmar', tinta: '#8a5a12', fondo: '#f6ead2' },
  pagada: { texto: 'Pagada', tinta: '#2f6b3f', fondo: '#e3efe4' },
  anulada: { texto: 'Anulada', tinta: '#4c5a52', fondo: '#f5f1e8' },
};
const NORMAL = 'Helvetica';
const FUERTE = 'Helvetica-Bold';
const TITULO = 'Times-Roman';
const MARGEN = 56;
const ANCHO = 612 - MARGEN * 2; // hoja carta
const DERECHA = MARGEN + ANCHO;

// Las letras incluidas en todo lector de PDF solo tienen los signos de Europa
// occidental: un emoji o una letra china saldrían como símbolos sueltos.
const limpiar = (valor) =>
  String(valor ?? '')
    .normalize('NFC')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/[^\n\x20-\x7e\xa1-\xff–—‘’“”•…€™]/g, '')
    .replace(/ {2,}/g, ' ')
    .trim();

export const nombrePdf = ({ numero }) => `Factura-${numero.replace(/[^\w-]+/g, '-')}.pdf`;

const dibujar = (doc, factura, empresa, ahora) => {
  /** Escribe un bloque y devuelve dónde termina. Lo vacío no ocupa espacio. */
  const escribir = (valor, x, y, { letra = NORMAL, tamano = 10, color = COLOR.texto, ancho = ANCHO, ...opciones } = {}) => {
    const texto = limpiar(valor);
    if (!texto) return y;
    doc.font(letra).fontSize(tamano).fillColor(color).text(texto, x, y, { width: ancho, lineGap: 2, ...opciones });
    return doc.y;
  };
  const linea = (y, color = COLOR.linea) => doc.lineWidth(0.8).strokeColor(color).moveTo(MARGEN, y).lineTo(DERECHA, y).stroke();
  const visible = estadoVisible(factura, ahora);
  const estado = ESTADO[visible];
  const debe = seDebe(factura);

  // Encabezado: la empresa a la izquierda, el número a la derecha.
  doc.save().translate(MARGEN, MARGEN).scale(1.25);
  doc.lineWidth(3).lineCap('round').strokeColor(COLOR.acento);
  doc.moveTo(1.5, 4).lineTo(16, 4).moveTo(1.5, 9).lineTo(24, 9).moveTo(1.5, 14).lineTo(12, 14).stroke();
  doc.restore();
  escribir('SPEFIBER', MARGEN + 40, MARGEN + 3, { letra: FUERTE, tamano: 17, characterSpacing: 1.3, lineBreak: false });
  let y = MARGEN + 36;
  for (const dato of [empresa.razon_social, empresa.nit, empresa.direccion, empresa.whatsapp && `WhatsApp ${mostrarWhatsapp(empresa.whatsapp)}`]) {
    y = escribir(dato, MARGEN, y, { tamano: 9, color: COLOR.suave, ancho: 290 });
  }
  escribir('Factura', DERECHA - 190, MARGEN, { color: COLOR.suave, ancho: 190, align: 'right' });
  const finNumero = escribir(factura.numero, DERECHA - 190, MARGEN + 14, { letra: TITULO, tamano: 24, ancho: 190, align: 'right' });
  y = Math.max(y, finNumero) + 14;
  linea(y);

  // Lo primero que se busca: cuánto es y si falta pagarlo.
  y += 18;
  escribir(debe ? 'Total a pagar' : 'Total', MARGEN, y, { color: COLOR.suave });
  escribir(pesos(factura.monto), MARGEN, y + 15, { letra: FUERTE, tamano: 27 });
  doc.font(FUERTE).fontSize(10);
  const anchoEstado = doc.widthOfString(estado.texto) + 22;
  doc.roundedRect(DERECHA - anchoEstado, y + 2, anchoEstado, 21, 10.5).fill(estado.fondo);
  escribir(estado.texto, DERECHA - anchoEstado, y + 8, { letra: FUERTE, color: estado.tinta, ancho: anchoEstado, align: 'center' });
  if (debe && factura.fecha_vencimiento) {
    const vence = `${visible === 'vencida' ? 'Venció' : 'Vence'} el ${fechaCorta(factura.fecha_vencimiento)}`;
    escribir(vence, DERECHA - 190, y + 31, { ancho: 190, align: 'right' });
  }
  y += 66;

  // A quién se le cobra. El vencimiento ya salió arriba si todavía se debe.
  escribir('Cliente', MARGEN, y, { tamano: 9, color: COLOR.tenue });
  let izquierda = escribir(factura.cliente_nombre, MARGEN, y + 13, { letra: FUERTE, tamano: 11, ancho: 290 });
  izquierda = escribir(factura.cliente_direccion, MARGEN, izquierda, { color: COLOR.suave, ancho: 290 });
  izquierda = escribir(factura.codigo_contrato && `Contrato ${factura.codigo_contrato}`, MARGEN, izquierda, { color: COLOR.suave, ancho: 290 });
  let derecha = y;
  for (const [nombre, dia] of [['Emitida', factura.fecha_emision], ['Vencimiento', !debe && factura.fecha_vencimiento]]) {
    if (!dia) continue;
    escribir(nombre, DERECHA - 150, derecha, { tamano: 9, color: COLOR.tenue, ancho: 150 });
    derecha = escribir(fechaCorta(dia), DERECHA - 150, derecha + 13, { ancho: 150 }) + 7;
  }
  y = Math.max(izquierda, derecha) + 16;

  // El cobro.
  const COL = { periodo: MARGEN + 290, valor: DERECHA - 90 };
  escribir('Concepto', MARGEN, y, { tamano: 9, color: COLOR.tenue });
  if (factura.periodo) escribir('Periodo', COL.periodo, y, { tamano: 9, color: COLOR.tenue });
  escribir('Valor', COL.valor, y, { tamano: 9, color: COLOR.tenue, ancho: 90, align: 'right' });
  y += 16;
  linea(y);
  y += 11;
  const finConcepto = escribir(factura.concepto || 'Servicio de internet', MARGEN, y, { ancho: 270 });
  const finPeriodo = escribir(factura.periodo, COL.periodo, y, { ancho: 112 });
  escribir(pesos(factura.monto), COL.valor, y, { ancho: 90, align: 'right' });
  y = Math.max(finConcepto, finPeriodo) + 8;
  linea(y);
  y += 11;
  escribir('Total', MARGEN, y, { letra: FUERTE, tamano: 11 });
  escribir(pesos(factura.monto), COL.valor - 40, y, { letra: FUERTE, tamano: 11, ancho: 130, align: 'right' });
  y += 34;

  const pago = debe && limpiar(empresa.formas_pago);
  if (pago) {
    doc.font(NORMAL).fontSize(10);
    const alto = doc.heightOfString(pago, { width: ANCHO - 32, lineGap: 2 }) + 45;
    doc.roundedRect(MARGEN, y, ANCHO, alto, 8).fill(COLOR.fondo);
    escribir('Cómo pagar', MARGEN + 16, y + 14, { letra: FUERTE, tamano: 11 });
    escribir(pago, MARGEN + 16, y + 31, { ancho: ANCHO - 32 });
  }

  // El pie va dentro del margen de abajo, donde pdfkit abriría otra hoja.
  doc.page.margins.bottom = 0;
  const cuando = debe ? 'la pagues' : visible === 'por_confirmar' && 'confirmemos el pago';
  const pie = `Generada el ${fechaCorta(hoyEnColombia(ahora))}.${cuando ? ` Cuando ${cuando}, descárgala otra vez para tenerla como pagada.` : ''}`;
  escribir(pie, MARGEN, 792 - 40, { tamano: 8.5, color: COLOR.tenue, lineBreak: false });
};

/** La factura en una hoja carta. `empresa` son los datos de Configuración; lo que falte no aparece. */
export const crearPdfFactura = (factura, empresa, ahora = new Date()) =>
  new Promise((resolver, rechazar) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: MARGEN, left: MARGEN, right: MARGEN, bottom: 44 },
      lang: 'es-CO',
      displayTitle: true,
      info: { Title: `Factura ${limpiar(factura.numero)}`, Author: 'SPEFIBER' },
    });
    const partes = [];
    doc.on('data', (parte) => partes.push(parte));
    doc.on('end', () => resolver(Buffer.concat(partes)));
    doc.on('error', rechazar);
    dibujar(doc, factura, empresa, ahora);
    doc.end();
  });
