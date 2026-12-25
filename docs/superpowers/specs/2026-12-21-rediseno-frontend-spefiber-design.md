# Rediseño del frontend: SPEFIBER internet

Fecha: 21 dic 2026 · Rama: `feature/rediseno-spefiber` (sale de `refactor/arquitectura-modular`)

## Para qué y por qué

La app es el sitio de **SPEFIBER internet** (proveedor de fibra), que irá en spefiber.com. Es un negocio
aparte de SPEFIBER S.A.S. (software). La usarán **clientes reales**, y hoy se ve como una plantilla hecha
por IA: 116 emojis, fondo de estrellas, tarjetas gris-azul con sombras y esquinas grandes repetidas,
textos de relleno, enlaces falsos en el pie de página. Objetivo: que parezca la empresa de internet de
un barrio, seria y cercana, en celular y en computador.

## Metas

- Un solo estilo en **todas** las pantallas: públicas, panel del cliente y panel del administrador.
- **Modo claro** (crema `#f5f1e8`, verde `#1f6b4f`) y **modo oscuro** (carbón cálido `#1a1815`, verde
  `#5fb38f`). Botón para cambiar; la primera vez sigue al sistema; la elección se guarda.
- Marca: la palabra **SPEFIBER** con el símbolo de tres hilos (`shared/components/Marca`). Sin "S.A.S."
  ni la S brillante de la empresa de software.
- Títulos con letra de periódico (Georgia); el resto, letra del sistema.
- **Todo dato visible sale de la API** (planes, precios, zonas, clientes, facturas, tickets).
- Se ve bien de 320 a 412 px y en computador, en claro y en oscuro.

## No metas (esta vez)

- Cambiar reglas del negocio o el backend. Excepción: nada; si una pantalla necesita un dato que la API
  no da, se anota y se pregunta.
- Preguntas frecuentes administrables desde la base: la tabla `faq` existe pero no tiene módulo en el
  backend. Por ahora el texto queda en un único archivo del frontend; hacerlo administrable es otro trabajo.
- Mover el dominio spefiber.com.

## Lo que no debe pasar (anti-metas)

- Emojis en cualquier parte del frontend, incluidos comentarios del código.
- Degradados, brillos, fondos animados, sombras grandes, `hover:scale`, vidrio esmerilado.
- Textos de relleno o promesas no confirmadas ("Soporte 24/7", "Cobertura total", "Bienvenido a…").
- Datos escritos a mano en las pantallas (precios, planes, números de contacto, redes de ejemplo).
- Librerías de componentes prediseñados (dan el mismo aspecto de plantilla).

## Enfoques considerados

1. **Variables de color + juego propio de componentes (elegido).** Los colores viven en variables CSS
   (`index.css`, `:root` y `.dark`) expuestas a Tailwind (`bg-fondo`, `text-suave`, `border-linea`,
   `bg-acento`…). Un juego pequeño de componentes compartidos; cada pantalla se reescribe con ellos.
   Cambiar un color es tocar una línea; el modo oscuro sale gratis.
2. Clases `dark:` de Tailwind en cada elemento. Duplica cada color en cada archivo (62 archivos tienen
   colores fijos hoy); fácil que una pantalla quede a medias. Descartado.
3. Librería de componentes (shadcn, MUI, etc.). Rápido, pero es justo el aspecto genérico que se quiere
   quitar y añade dependencias. Descartado.

## Diseño

### Colores (variables)

Base: `fondo`, `superficie`, `texto`, `suave`, `tenue`, `linea`, `acento`, `acento-fuerte`,
`sobre-acento` (ya en la prueba). Se agregan estados, cada uno con fondo suave y texto, en claro y oscuro:
`exito` (verde), `aviso` (ámbar), `peligro` (rojo ladrillo), `info` (azul pizarra). Gráficas (chart.js)
leen las variables al dibujar y se redibujan al cambiar de modo. Avisos emergentes (react-hot-toast) con
`superficie`, `texto` y `linea`.

### Componentes compartidos (`frontend/src/shared/components/UI/`)

| Componente | Uso |
|---|---|
| `Boton` | variantes `primario`, `secundario`, `peligro`, `fantasma`; tamaños `sm` y `md`; estado cargando |
| `Campo` | etiqueta + input/select/textarea + ayuda + error, con `id` y `aria` |
| `Tarjeta` | caja con `superficie`, `linea`, esquinas de 10–12 px, sin sombra |
| `EncabezadoPagina` | título (Georgia), descripción corta y acciones a la derecha |
| `Tabla` | tabla en computador; en celular cada fila pasa a tarjeta |
| `Insignia` | estados (pagada, vencida, pendiente, activo…) con los colores de estado |
| `Modal` y `ConfirmModal` | mismo marco; foco atrapado y cierre con Esc |
| `Vacio` | mensaje cuando no hay datos, con la acción siguiente |
| `Cargando` | esqueletos con la forma del contenido, no un texto "Cargando..." |
| `Estadistica` | número grande + etiqueta, para los tableros |

Se borran los componentes sin uso (`PrimaryButton`, `SecondaryButton`, `DangerButton`, `PageCard`,
`PageHeader`, `SearchInput`, `FormField`, `Forms/Footer`, `StarField`, `useMousePosition`) y se
reemplazan por los de arriba. Íconos: solo `lucide-react`; se quita `react-icons` (ya sin uso).

### Plantillas de página

- **Pública** (hecha en la prueba): menú superior, contenido, pie sin enlaces falsos.
- **Panel** (admin y cliente comparten una): barra lateral en computador; en celular, barra superior con
  menú desplegable. Lleva marca, navegación con íconos de lucide (sin emojis), modo claro/oscuro,
  campana de notificaciones, nombre del usuario y salir.

### Pantallas (orden de trabajo)

1. Públicas: Inicio y Login (hechos), Planes, Cobertura, Contacto, FAQ, Registro, Recuperar y
   Restablecer contraseña.
2. Panel del cliente: Resumen, Mi servicio (con prueba de velocidad), Facturas, Tickets, Perfil.
3. Panel del administrador: Resumen, Clientes, Usuarios, Planes, Zonas, Facturación, Tickets,
   Noticias, Reportes (gráficas), Historial de ingresos.
4. Comunes: notificaciones, modales, temporizador de inactividad.

### Orden y limpieza del código

- `lienteModal.jsx` (nombre roto, lo usa `AdminClientes`) se compara con `ClienteModal.jsx`: queda uno,
  bien nombrado.
- Fuera los separadores decorativos de comentarios (`// =====`) y los comentarios que repiten el código.
- Fuera los `console.log` que muestran datos de sesión.

### Datos

- **Neon (producción):** solo los 4 planes de referencia con precios cercanos al promedio del mercado
  colombiano (Básico 100 Mbps $60.000, Hogar 300 Mbps $80.000, Plus 500 Mbps $95.000, Negocio 900 Mbps
  $130.000), cargados el 21 dic a pedido del usuario para editarlos luego desde el panel. Nada más.
- **Base local:** script `backend/scripts/datos-prueba.js` (`npm run db:datos-prueba`) que se niega a
  correr si `DATABASE_URL` no es local. Crea zonas, clientes, facturas, tickets y noticias inventados
  pero verosímiles, con correos `@ejemplo.test`, para ver y probar cada pantalla llena.

## Solicitudes de servicio (agregado el 21 dic, pedido del usuario)

El formulario de Contacto era falso (decía "enviado" sin enviar nada). Ahora hay un módulo real:

- Tabla `solicitudes` (migración `002_solicitudes.sql`, aplicada en local y en Neon; solo agrega).
- `POST /api/solicitudes` público, con límite de envíos por IP y campo trampa para robots.
  `instalacion` exige zona con servicio, dirección y teléfono; `contacto` exige mensaje y teléfono o correo.
- `GET` y `PATCH /api/solicitudes` solo para administración: estados nueva, contactada, instalada,
  descartada, y nota interna.
- Pantallas: `/solicitar` (desde Cobertura, "Pedir instalación", y desde cada plan del inicio),
  Contacto real, y `Solicitudes` en el panel del administrador.
- `npm run db:migrar` aplica las migraciones pendientes y se puede repetir.

## Verificación

- `npm run verify` (arquitectura, 45+ pruebas del backend, build del frontend) en verde.
- Prueba nueva que falla si hay emojis en `frontend/src`, para que no vuelvan.
- Revisión de cada pantalla a 360 px y en computador, en claro y en oscuro, con los datos de prueba.

## Entrega

Commits en `feature/rediseno-spefiber`, sin subir hasta que el usuario lo vea en local. Publicar en
Render (unir a `refactor/arquitectura-modular`) solo con su autorización.

## Decidido por el usuario

Estilo C (claro crema y verde), oscuro "carbón cálido", nombre SPEFIBER aparte de la empresa de software,
claro y oscuro, todo desde la base, planes de referencia en Neon para editar después.

## Decisiones mías (puede corregirlas)

Georgia para títulos; componentes propios en vez de librería; FAQ en un archivo por ahora; datos
inventados solo en la base local; tabla que pasa a tarjetas en celular.

## WhatsApp de la empresa (agregado el 22 dic, pedido del usuario)

- Tabla `configuracion` (migración `003_configuracion.sql`; aplicada en local y en Neon).
- `GET /api/configuracion` con sesión; `PUT` solo administración. El número se cambia en
  `Configuración` y vale desde el siguiente ticket; vacío desactiva WhatsApp.
- El ticket se guarda primero. Después, el cliente elige por dónde lo atienden (siguiente sección).
  WhatsApp se abre con un enlace `wa.me` y el mensaje escrito; lo envía la persona. No es un envío
  automático: eso exige la API de WhatsApp Business de Meta.

## Elegir por dónde lo atienden (agregado el 24 dic, pedido del usuario)

- Al enviar un ticket, si la empresa tiene número, aparece "¿Por dónde te atendemos?": **Por aquí** o
  **Por WhatsApp**. Cerrar la ventana equivale a seguir por aquí.
- En una conversación abierta, el cliente puede "Pasar a WhatsApp" y después "Seguir por aquí".
- Columna `tickets.canal` (migración `004_ticket_canal.sql`; aplicada en local y en Neon) y
  `PUT /api/tickets/:id/canal`, solo para el cliente dueño del ticket. Cada cambio queda en el historial.
- Administración y técnico ven un ícono en la lista, "Pidió seguir por WhatsApp" en el ticket y un enlace
  para escribirle a su celular con el saludo ya escrito.

Decisiones mías, el usuario puede corregirlas: se atiende por un solo medio a la vez; si el cliente vuelve a
escribir en el sitio, el ticket vuelve al sitio; y lo que va por WhatsApp sale de "Por responder" cuando el
equipo lo pone En proceso, porque esa respuesta no queda en la app.

## Paneles completos y técnico (agregado el 24 dic, pedido del usuario: "mejora las vistas para cliente y todos los roles")

El panel del técnico no estaba en este diseño y varias pantallas pedían datos que la API no daba o daba de
más. Como el pedido fue directo, se hicieron los cambios pequeños del backend que hacían falta. **Decisiones
mías, el usuario puede corregirlas:**

- **Técnico** (`/tecnico`): solo ve los tickets que tiene asignados, primero lo urgente, con teléfono,
  dirección y plan. Puede responder, empezar y marcar resuelto. Cerrar, reabrir un cerrado, cambiar la
  prioridad y asignar es de administración.
- **Prueba de velocidad:** mide de verdad contra Cloudflare (unos 16 s, hasta 350 MB) y ofrece pedir ayuda si da
  menos del 70 % del plan. Comprobada con la red limitada: 20 Mbps → 19,7; 100 Mbps → 68,1 la
  primera vez y 98,8 y 97,8 al repetir, sin cambiar nada (causa sin establecer). La pantalla pide repetirla antes de
  avisar.
- **Sin plan:** quien se registra y todavía no tiene plan sale en su propia pestaña en Clientes y Usuarios, y no
  cuenta como cliente en el resumen ni en los reportes.
- **Gráficas** de Reportes en HTML propio; se quitó `chart.js`. Tienen su propio verde (`--grafica`) porque el
  de la marca no distinguía bien las barras.
- **Mi perfil** es la misma pantalla para los tres roles. Cambiar la contraseña cierra las demás sesiones.
- Revisión de seguridad de toda la app: `docs/Seguridad_Revision_2026-12-24.md`.

## Facturas: descargar, enviar, buscar y número al azar (agregado el 24 dic, pedido del usuario)

- Cada factura se puede **descargar** en PDF (una hoja), mandar por **WhatsApp** o por **correo**. Al publicar una,
  se abre con esos botones. Nada se envía solo.
- Por WhatsApp va un enlace, porque una página no puede adjuntar archivos. Abre solo esa factura, sin ingresar,
  durante 90 días (`/factura/:codigo`).
- El correo va siempre a la cuenta del cliente, con el PDF adjunto. Mientras los correos no estén configurados, el
  botón sale gris para la administración y no le sale al cliente; se activa solo.
- **Número:** `FAC-` y 5 cifras al azar, como FAC-01080, para que no diga cuántas facturas hay. Es único: la base no
  acepta repetidos y, si sale uno usado, se prueba con otro (con más cifras cuando los cortos estén muy ocupados).
  La API ya no le da al cliente el consecutivo interno.
- **Buscar:** por el número, completo o una parte, en Facturación y en las facturas del cliente. Al buscar se mira en
  todas, no solo en la pestaña abierta.
- En Configuración, "Datos para las facturas": nombre o razón social, NIT, dirección y cómo pagar. Lo que falte no sale.
- El pie de página queda solo en el inicio.
- Las cifras de las tarjetas se achican lo justo en celular: con millones se salían.

Decisiones mías, el usuario puede corregirlas: 90 días de enlace; una factura anulada solo se descarga; el PDF no
reemplaza la factura electrónica de la DIAN.

## El cliente marca la factura como pagada (agregado el 25 dic, pedido del usuario)

Mientras llega la pasarela de pagos:

- El cliente toca **Ya pagué** y, si quiere, escribe cómo pagó. La factura queda **Por confirmar**: deja de salir como
  deuda, pero no cuenta como cobrada hasta que la administración responda.
- Solo se puede desde su cuenta. Lo corrigió el usuario el mismo día: el enlace se reenvía y lo haría cualquiera. El
  enlace deja ver y descargar la factura e invita a ingresar; después de la clave se llega a esa factura.
- La foto del comprobante va por WhatsApp, desde la cuenta o desde el enlace.
- A cada administrador le llega un aviso. En Resumen sale cuántos pagos hay por confirmar y en Facturación tienen su
  pestaña, que se abre primero cuando hay alguno.
- **Confirmar pago** la deja pagada. **No llegó el pago** la devuelve a por pagar, con un motivo opcional. En los dos
  casos le llega el aviso al cliente; el motivo también queda en la factura de su cuenta, no en el enlace.
- **Deshacer el pago** la deja por pagar y sin el aviso anterior.
- En Resumen, "facturas vencidas" ahora abre la pestaña de vencidas, y una factura que vence hoy ya no cuenta como vencida
  desde las 7 de la noche (el servidor usa otra hora).

Decisiones mías, el usuario puede corregirlas: la nota es opcional; no se guardan fotos en la app; una factura vencida con
el pago avisado se ve por confirmar y no vencida. Cuando llegue la pasarela, esto sigue sirviendo para transferencias y
efectivo.
