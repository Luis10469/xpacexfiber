import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alIngresar, panelDe } from '../src/shared/utils/rutas.js';
import { hoyISO, mesCorto, sumarDias } from '../src/shared/utils/fechas.js';
import { buscarFacturas, deuda, estadoVisible, porConfirmar } from '../src/features/facturacion/utils/facturas.js';
import { aMbps, mbpsDelPlan, mediana, textoMbps } from '../src/features/servicio/utils/velocidad.js';
import { describirNavegador } from '../src/features/auditoria/utils/navegador.js';
import { escalaLimpia } from '../src/features/reportes/utils/escala.js';
import { normalizar, plural } from '../src/shared/utils/texto.js';
import { fecha, fechaConHora, pesosCortos } from '../src/shared/utils/formato.js';
import { estadoServicio } from '../src/features/clientes/utils/estadoServicio.js';
import { numeroWhatsapp } from '../src/shared/utils/whatsapp.js';
import { mensajeCliente, saludoEquipo } from '../src/features/tickets/utils/mensajesWhatsapp.js';
import { contactoDePago, mensajeAlCliente, mensajeParaCompartir } from '../src/features/facturacion/utils/mensajesFactura.js';

test('cada rol entra a su propio panel', () => {
  assert.equal(panelDe('admin'), '/admin');
  assert.equal(panelDe('tecnico'), '/tecnico');
  assert.equal(panelDe('cliente'), '/cliente');
});

test('un rol desconocido va al inicio del sitio, no a un panel ajeno', () => {
  assert.equal(panelDe('otro'), '/');
  assert.equal(panelDe(undefined), '/');
});

test('al ingresar se llega a la página que pedía la sesión, solo si es del panel de su rol', () => {
  const factura = '/cliente/facturas?buscar=FAC-01080';
  assert.equal(alIngresar('cliente', factura), factura);
  assert.equal(alIngresar('admin', factura), '/admin');
  assert.equal(alIngresar('cliente', undefined), '/cliente');
  for (const ajena of ['https://otro.example/cliente/', '//otro.example', '/clientes-falsos', '/admin']) assert.equal(alIngresar('cliente', ajena), '/cliente');
  assert.equal(alIngresar('otro', '//otro.example'), '/');
});

const ayer = sumarDias(hoyISO(), -1);
const manana = sumarDias(hoyISO(), 1);
const factura = (estado, fecha_vencimiento, monto = 80000) => ({ estado, fecha_vencimiento, monto });

test('una factura pendiente pasada de fecha se ve vencida; la que vence hoy todavía no', () => {
  assert.equal(estadoVisible(factura('pendiente', ayer)), 'vencida');
  assert.equal(estadoVisible(factura('pendiente', hoyISO())), 'pendiente');
  assert.equal(estadoVisible(factura('pagada', ayer)), 'pagada');
});

test('la deuda suma lo pendiente y lo vencido, y deja fuera lo pagado y lo anulado', () => {
  const d = deuda([factura('pagada', ayer), factura('vencida', ayer, 50000), factura('pendiente', manana), factura('anulada', ayer)]);
  assert.equal(d.total, 130000);
  assert.equal(d.facturas.length, 2);
  assert.equal(d.vencidas, 1);
  assert.equal(d.primera.monto, 50000, 'primero la que venció antes');
});

const avisada = (...datos) => ({ ...factura(...datos), pago_avisado_en: '2026-12-05T15:00:00Z' });

test('con el pago avisado queda por confirmar, aunque ya haya vencido; cuando se confirma, pagada', () => {
  for (const [estado, vence] of [['pendiente', manana], ['pendiente', ayer], ['vencida', ayer]]) {
    assert.equal(estadoVisible(avisada(estado, vence)), 'por_confirmar');
  }
  for (const estado of ['pagada', 'anulada']) assert.equal(estadoVisible(avisada(estado, ayer)), estado);
});

test('lo que está por confirmar no es deuda y se cuenta aparte', () => {
  const lista = [avisada('pendiente', ayer), avisada('vencida', ayer, 20000), factura('pendiente', manana, 50000), avisada('pagada', ayer)];
  assert.equal(deuda(lista).total, 50000);
  assert.equal(deuda(lista).vencidas, 0);
  assert.deepEqual(porConfirmar(lista), { total: 100000, cuantas: 2 });
  assert.deepEqual(porConfirmar([factura('pagada', ayer)]), { total: 0, cuantas: 0 });
});

test('sin deudas el total es cero y no hay próxima factura', () => {
  assert.deepEqual(deuda([factura('pagada', ayer)]), { total: 0, facturas: [], vencidas: 0, primera: null });
});

test('los megabits salen de los bytes y del tiempo', () => {
  assert.equal(aMbps(12_500_000, 1000), 100);
  assert.equal(aMbps(1000, 0), 0);
});

test('la mediana no se deja llevar por un valor extremo', () => {
  assert.equal(mediana([10, 500, 12]), 12);
  assert.equal(mediana([10, 20]), 15);
});

test('la velocidad del plan se lee del texto que escribe el administrador', () => {
  assert.equal(mbpsDelPlan('300 Mbps'), 300);
  assert.equal(mbpsDelPlan('1 Gbps'), 1000);
  assert.equal(mbpsDelPlan('900'), 900);
  assert.equal(mbpsDelPlan('Hasta 1,5 Gbps'), 1500);
  assert.equal(mbpsDelPlan('Ilimitado'), null);
  assert.equal(mbpsDelPlan(null), null);
});

test('la medida se escribe con un decimal solo cuando es menor de 100', () => {
  assert.equal(textoMbps(94.27), '94,3');
  assert.equal(textoMbps(312.8), '313');
});

test('el navegador se cuenta en palabras', () => {
  const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
  assert.equal(describirNavegador(chrome), 'Chrome en Windows');
  assert.equal(describirNavegador(`${chrome} Edg/143.0.0.0`), 'Edge en Windows');
  assert.equal(describirNavegador('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'), 'Safari en iPhone');
  assert.equal(describirNavegador('Mozilla/5.0 (Linux; Android 15; SM-A556E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'), 'Chrome en Android');
  assert.equal(describirNavegador('curl/8.9.1'), 'Otro programa');
  assert.equal(describirNavegador(null), 'Sin dato');
});

test('el eje de una gráfica sube a números redondos', () => {
  assert.deepEqual(escalaLimpia(237000), [0, 100000, 200000, 300000]);
  assert.deepEqual(escalaLimpia(3), [0, 1, 2, 3]);
  assert.deepEqual(escalaLimpia(1), [0, 1]);
  assert.deepEqual(escalaLimpia(0), [0]);
});

test('el mes de una gráfica se escribe corto, y con el año cuando cambia', () => {
  assert.equal(mesCorto('2026-12'), 'dic');
  assert.equal(mesCorto('2027-01'), 'ene');
});

test('la búsqueda no distingue mayúsculas ni tildes', () => {
  assert.equal(normalizar('Ángela ÑUÑEZ'), 'angela nunez');
  assert.equal(normalizar(null), '');
  assert.equal(normalizar(120), '120');
});

test('el singular solo se usa para uno', () => {
  assert.equal(plural(1, 'factura', 'facturas'), '1 factura');
  assert.equal(plural(0, 'factura', 'facturas'), '0 facturas');
  assert.equal(plural(3, 'factura', 'facturas'), '3 facturas');
});

test('el eje de una gráfica muestra la plata abreviada', () => {
  const texto = (v) => pesosCortos(v).replace(/\u00a0/g, ' ');
  assert.equal(texto(0), '$ 0');
  assert.equal(texto(500), '$ 500');
  assert.equal(texto(300000), '$ 300 mil');
  assert.equal(texto(1500000), '$ 1,5 M');
});

test('quien se registró y no tiene plan aparece sin plan, no como cliente activo', () => {
  assert.equal(estadoServicio({ plan_id: null, estado: 'activo' }), 'sin-plan');
  assert.equal(estadoServicio({ plan_id: 3, estado: 'activo' }), 'activo');
  assert.equal(estadoServicio({ plan_id: 3, estado: 'suspendido' }), 'suspendido');
});

test('las fechas se escriben cortas, igual en todos los navegadores', () => {
  assert.equal(fecha('2026-12-28'), '28 dic 2026');
  assert.equal(fecha(null), '');
  const esteAno = new Date().getFullYear();
  assert.match(fechaConHora(`${esteAno}-12-21T15:40:00`), /^21 dic, 3:40/);
  assert.match(fechaConHora('2020-03-05T15:40:00'), /^5 mar 2020, 3:40/, 'de otro año lleva el año');
});

test('un celular sirve para WhatsApp aunque esté escrito de varias formas; un fijo no', () => {
  for (const escrito of ['300 555 0114', '3005550114', '+57 300 555 0114', '573005550114', '(300) 555-0114']) {
    assert.equal(numeroWhatsapp(escrito), '573005550114', escrito);
  }
  assert.equal(numeroWhatsapp('+58 412 123 4567'), '584121234567');
  for (const escrito of ['604 833 0000', '833 0000', '+57 604 833 0000', '', null, undefined]) {
    assert.equal(numeroWhatsapp(escrito), null, String(escrito));
  }
});

test('el mensaje del cliente lleva el ticket completo y recorta lo muy largo', () => {
  const ticket = { id: 50, asunto: 'Se cae de noche', categoria: 'Conexión', prioridad: 'Alta', descripcion: 'x'.repeat(900) };
  const texto = mensajeCliente(ticket, 'Ana');
  for (const parte of ['soy Ana', 'ticket #50', 'Asunto: Se cae de noche', 'Tema: Conexión', 'Urgencia: Sin servicio']) assert.ok(texto.includes(parte), parte);
  assert.ok(texto.length < 900 && texto.endsWith('…'));
});

test('un ticket viejo sin tema ni detalles no escribe «null»', () => {
  const texto = mensajeCliente({ id: 7, asunto: 'Sin señal', categoria: null, prioridad: 'Media', descripcion: null }, '');
  assert.ok(!/null|undefined/.test(texto), texto);
});

test('el saludo del equipo dice de qué ticket se trata', () => {
  assert.equal(
    saludoEquipo({ id: 50, asunto: 'Se cae de noche', cliente: 'Ana Prueba' }),
    'Hola, Ana Prueba. Te escribimos de SPEFIBER por tu ticket #50, «Se cae de noche».'
  );
});

const enviada = { numero: 'FAC-01080', cliente_nombre: 'Ana', periodo: 'Diciembre 2026', monto: 80000, estado: 'pendiente', fecha_vencimiento: '2999-12-11' };
const ENLACE = 'https://sitio.example/factura/14-abc-0f';
const conEspacios = (texto) => texto.replace(/\u00a0/g, ' ');

test('el mensaje con la factura dice cuánto es, cuándo vence y termina en el enlace', () => {
  assert.equal(
    conEspacios(mensajeAlCliente(enviada, ENLACE)),
    `Hola, Ana. Tu factura FAC-01080 de SPEFIBER (Diciembre 2026) es de $ 80.000 y vence el 11 dic 2999.\n\nMírala o descárgala aquí:\n${ENLACE}`
  );
  assert.match(conEspacios(mensajeParaCompartir(enviada, ENLACE)), /^Mi factura FAC-01080 de SPEFIBER .*\n\nMírala o descárgala aquí:\nhttps:/);
});

test('el mensaje no cobra lo que ya se pagó ni inventa fechas', () => {
  const dice = (cambios) => conEspacios(mensajeAlCliente({ ...enviada, ...cambios }, ENLACE)).split('\n')[0];
  assert.equal(dice({ estado: 'pagada' }), 'Hola, Ana. Tu factura FAC-01080 de SPEFIBER (Diciembre 2026) por $ 80.000 ya está pagada.');
  assert.equal(dice({ pago_avisado_en: '2026-12-05T15:00:00Z' }), 'Hola, Ana. Tu factura FAC-01080 de SPEFIBER (Diciembre 2026) por $ 80.000 tiene el pago por confirmar.');
  assert.equal(dice({ fecha_vencimiento: '2020-01-05' }), 'Hola, Ana. Tu factura FAC-01080 de SPEFIBER (Diciembre 2026) por $ 80.000 venció el 5 ene 2020.');
  assert.equal(dice({ estado: 'vencida', fecha_vencimiento: null }), 'Hola, Ana. Tu factura FAC-01080 de SPEFIBER (Diciembre 2026) por $ 80.000 está vencida.');
  assert.equal(dice({ fecha_vencimiento: null, periodo: null }), 'Hola, Ana. Tu factura FAC-01080 de SPEFIBER es de $ 80.000.');
});

test('sobre el pago se escribe para preguntar cómo se hace o para mandar el comprobante', () => {
  const whatsapp = '573001234567';
  const empresa = { whatsapp, formas_pago: 'Nequi' };
  const yaAviso = { ...enviada, pago_avisado_en: '2026-12-05T15:00:00Z' };

  const pregunta = contactoDePago(enviada, { whatsapp, formas_pago: null }, true);
  assert.equal(pregunta.boton, 'Preguntar cómo pagar');
  assert.equal(conEspacios(pregunta.mensaje), 'Hola, quiero pagar la factura FAC-01080 por $ 80.000. ¿Cómo la pago?');
  assert.equal(pregunta.ticket.asunto, 'Quiero pagar la factura FAC-01080');
  assert.equal(pregunta.ticket.categoria, 'Facturación');

  const comprobante = contactoDePago(yaAviso, { whatsapp, formas_pago: null }, true);
  assert.equal(comprobante.boton, 'Enviar el comprobante');
  assert.equal(conEspacios(comprobante.mensaje), 'Hola, ya pagué la factura FAC-01080 por $ 80.000. Aquí va el comprobante.');
  assert.equal(comprobante.ticket, undefined, 'por un ticket no se puede mandar la foto');

  // En su cuenta primero avisa; desde el enlace no puede, así que manda el comprobante de una vez.
  assert.equal(contactoDePago(enviada, empresa, true), null);
  assert.deepEqual(contactoDePago(enviada, empresa, false), comprobante);
  assert.equal(contactoDePago(enviada, { formas_pago: 'Nequi' }, false), null, 'sin WhatsApp no hay a dónde mandarlo');

  for (const estado of ['pagada', 'anulada']) for (const conSesion of [true, false]) assert.equal(contactoDePago({ ...enviada, estado }, empresa, conSesion), null);
});

test('una factura se encuentra por su número, completo o por partes, como lo escriban', () => {
  const lista = [
    { numero: 'FAC-01080', cliente_nombre: 'Ana Muñoz', cliente_correo: 'ana@ejemplo.test', periodo: 'Diciembre 2026', codigo_contrato: 'WC-1766590801234' },
    { numero: 'FAC-73914', cliente_nombre: 'Luis Facundo', periodo: null, concepto: 'Traslado', codigo_contrato: 'WC-1766111111111' },
  ];
  const halla = (texto) => buscarFacturas(lista, texto).map((f) => f.numero).join();
  for (const escrito of ['FAC-01080', 'fac01080', ' Fac 01080 ', '01080', '1080', '010']) assert.equal(halla(escrito), 'FAC-01080', escrito);
  assert.equal(halla('munoz'), 'FAC-01080');
  assert.equal(halla('diciembre'), 'FAC-01080');
  assert.equal(halla('traslado'), 'FAC-73914');
  // «fac» va en todos los números: no puede traerlas todas.
  assert.equal(halla('fac'), 'FAC-73914');
  assert.equal(halla('null'), '');
  assert.equal(halla('99999'), '');
  assert.equal(halla('  '), 'FAC-01080,FAC-73914');
});

test('el contrato se busca casi completo: sus primeras cifras las comparten casi todos', () => {
  const lista = [{ numero: 'FAC-01080', codigo_contrato: 'WC-1766590801234' }, { numero: 'FAC-73914', codigo_contrato: 'WC-1766111111111' }];
  const halla = (texto) => buscarFacturas(lista, texto).map((f) => f.numero).join();
  assert.equal(halla('WC-1766590801234'), 'FAC-01080');
  assert.equal(halla('1766590801234'), 'FAC-01080');
  assert.equal(halla('1766'), '');
});
