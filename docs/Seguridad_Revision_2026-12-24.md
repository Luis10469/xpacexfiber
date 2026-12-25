# Revisión de seguridad de toda la app: SPEFIBER internet

**Fecha:** 24 de diciembre de 2026
**Rama:** `feature/rediseno-spefiber`, publicada en Render el mismo día (`9dee90a`)
**Alcance:** API, sitio, librerías, archivos del repositorio y su historial. Durante la revisión, de
producción solo se leyeron las cabeceras públicas. Al publicar se aplicaron en Neon las migraciones `003` y `004`.
**Continúa:** `Seguridad_Requisitos_Minimos_2026-12-19.md`

## 1. Resumen

Se corrigieron 7 fallas graves (2.1), 11 puntos medios y menores (2.2) y las librerías con fallas conocidas (2.3).
La sección 4 dice cómo se comprobó. Ya están publicadas. Al publicar apareció una más, en el límite de intentos (2.4).

No se encontró inyección SQL (todas las consultas van con parámetros) ni código HTML inyectable en el sitio. Las
claves que usa hoy la copia local no aparecen en los archivos, los documentos ni el historial de git; las de
producción no se cotejaron.

## 2. Hallazgos corregidos

### 2.1 Graves

| Antes | Ahora |
|---|---|
| Una petición anónima con un correo larguísimo dejaba el servidor trabado: 40.000 letras, 0,7 s; el tiempo crece al cuadrado y se aceptaba hasta 1 MB | Se mira el largo antes de validar y el envío máximo es de 100 KB |
| Cambiar o recuperar la contraseña no cerraba las sesiones abiertas con la anterior | El token lleva una huella de la contraseña: al cambiarla, los demás dejan de servir y la sesión que la cambió recibe uno nuevo |
| 14 contraseñas probadas a la vez esquivaban el bloqueo de 5 intentos | El intento se cuenta en la base antes de comparar |
| El enlace de recuperación se guardaba tal cual: quien leyera la base podía usarlo | Se guarda su huella SHA-256; se gasta y cambia la contraseña en una sola transacción |
| Guardar la ficha de un cliente cambiaba la cuenta que dijera la petición, aunque fuera de otra persona | Se usa la cuenta de esa ficha |
| El servidor de desarrollo del sitio quedaba abierto a todo el wifi, con una versión de Vite que permitía ejecutar programas en el equipo | Atiende solo a este computador; Vite 6.4.6 |
| Un técnico podía leer todos los tickets y la ficha de cualquier cliente | Solo ve los tickets que tiene asignados |

### 2.2 Medios y menores

- Una cuenta podía enviar mensajes sin límite y de hasta 1 MB, y llenar la base. Ahora 2.000 letras y 100 envíos
  cada 15 minutos por cuenta.
- El límite de ingresos contaba también los correctos, por IP: varios vecinos con la misma dirección pública se
  habrían bloqueado entre ellos. Ahora solo cuentan los fallidos.
- Confirmar con contraseña el cambio de fecha de instalación no tenía límite de intentos.
- Se aceptaban contraseñas como `12345678` y correos con comas o comillas, que en un correo separan destinatarios.
- Un cliente veía cuántos clientes hay por zona; el sitio público, cuántos tiene cada plan; y cualquier sesión, las
  cifras generales de soporte.
- Un registro podía quedar a medias (cuenta sin ficha), y dos a la vez con el mismo correo daban error 500.
- Un ticket o un mensaje podía guardarse sin su historial.
- Editar o borrar algo que ya no existe respondía "guardado". Ahora 404.
- Un dato mal escrito daba error 500; ahora 400 o 409. Un JSON dañado o un origen no permitido devolvía la página de
  error de Express; ahora JSON.
- Las respuestas con datos personales podían quedar guardadas en el navegador (`Cache-Control: no-store`).
- La página publicada no limitaba qué scripts corren: ahora lleva política de contenido.

### 2.3 Librerías

`npm audit` pasó de 22 avisos (12 en la API, sin contar sus herramientas de desarrollo, y 10 en el sitio) a **0** en
los dos. Se actualizaron `nodemailer` (6 a 11), `vite` (5 a 6.4), `react-router-dom` (6 a 7), `axios` y otras. Se quitaron las que nadie usaba: `multer`,
`swagger-jsdoc`, `swagger-ui-express`, `express-validator` y `nodemon` (Node ya trae `--watch`).

### 2.4 Encontrado al publicar

La API publicada contaba los intentos por la dirección de un intermediario interno de Render y no por la de la
persona. Todas compartían esos contadores: 10 fallos de una podían dejar 15 minutos sin ingresar a las demás. En
**Ingresos** quedaba guardada esa dirección interna. Pasaba también en la versión anterior. El bloqueo de cada
cuenta a los 5 fallos no depende de la dirección y no se vio afectado.

- **Evidencia:** dos envíos seguidos desde el mismo equipo gastaron contadores distintos, y el único ingreso
  guardado en Neon tiene una dirección de red privada.
- **Causa:** `trust proxy` confiaba en un intermediario y Render antepone tres (Cloudflare y dos de su red).
- **Arreglo:** el valor por defecto en producción pasa a 3, con pruebas en `backend/test/proxy.test.js`. Con 1 o 2 se
  confunde a las personas; con 4 cualquiera inventa su dirección y tiene intentos nuevos.
- **Comprobado en producción** el mismo día: los intentos de un mismo equipo bajan de uno en uno (9, 8, 7) y una
  dirección inventada no da intentos nuevos.

### 2.5 Agregado después: facturas con enlace y número al azar

- **Enlace público** (`/api/facturas/publica/:codigo` y su PDF). El código lleva el número, la fecha de vencimiento y una
  firma HMAC-SHA256 de 128 bits hecha con `JWT_SECRET`: cambiar cualquier parte lo anula. Dura 90 días. Quien tenga el
  enlace ve esa factura, así que se trata como el papel: lleva nombre, contrato y valor, y en el PDF también la
  dirección; nunca el correo ni el teléfono del cliente. Límite: 300 aperturas cada 15 minutos por IP.
- **Número al azar** (`FAC-` y 5 cifras). El consecutivo decía cuántas facturas había. Que se pueda adivinar un número no
  abre nada: con sesión, la factura de otra persona responde 404, igual que una que no existe, y sin sesión hace falta
  la firma.
- **Correo:** solo sale a la cuenta del cliente, 5 por hora por cliente. Si falla, se dice.
- **Pruebas:** servidor 255 de 255 y sitio 29 de 29. Con 10 daños a propósito (aceptar firmas falsas, no mirar el
  dueño, número consecutivo…), alguna prueba falló en cada uno. En PostgreSQL local, 40 facturas publicadas a la vez que
  pedían el mismo número quedaron con 40 distintos.

### 2.6 Agregado el 25 dic: el cliente avisa que pagó

- **Avisar no es pagar.** El aviso no cambia el estado en la base: la factura sigue pendiente, no suma en Reportes y se ve
  por confirmar. Solo un administrador la deja pagada (`PUT /api/facturas/:numero/pago`).
- **Quién puede avisar:** solo el dueño, con su sesión. Al principio también se podía desde el enlace; el usuario lo hizo
  quitar antes de publicarlo, porque el enlace se reenvía y lo haría cualquiera. Con el enlace se ve la factura y que hay
  un pago por confirmar, pero no lo que escribió el cliente ni lo que se le respondió.
- **Del enlace a la cuenta.** El enlace invita a ingresar y después se llega a esa factura. Solo se vuelve a páginas del
  panel de ese rol, nunca a otra dirección; con una cuenta que no es la dueña, la factura no aparece.
- **Sin repetidos.** Cada cambio exige en la misma instrucción SQL que la factura siga como se esperaba, así que dos avisos
  o dos respuestas a la vez no valen por dos. Con el aviso puesto no se puede avisar otra vez: nadie llena de avisos a la
  administración. Los avisos y el cambio van en una sola transacción.
- **Pruebas:** servidor 270 de 270 y sitio 32 de 32. Con 26 daños a propósito, alguna prueba falló en cada uno. En PostgreSQL
  local, de 50 avisos a la vez quedó uno, y de 30 respuestas a la vez valió una.
- **Riesgo que queda:** un cliente puede avisar un pago que no hizo. Por eso se confirma mirando la cuenta, no la nota.

## 3. Compatibilidad y riesgos

- **Al publicar, todos deben ingresar otra vez**, y los enlaces de recuperación ya enviados dejan de servir: los
  tokens viejos no llevan la huella.
- Las migraciones `003`, `004` y `005` solo agregan: la versión anterior funciona igual con ellas.
- `vite`, `react-router-dom` y `nodemailer` subieron de versión mayor. Por eso se repitieron todos los recorridos en
  navegador sobre el sitio ya compilado y se probó el envío contra un servidor de correo local.
- **Para volver atrás:** revertir los commits de esta fecha y ejecutar `npm ci` en `backend` y `frontend`. La base no
  cambia y las sesiones abiertas seguirían sirviendo: según su código, la versión anterior acepta los tokens nuevos.

## 4. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| Pruebas del servidor | 215 de 215 |
| Pruebas del sitio | 24 de 24 |
| 19 comprobaciones contra el servidor y PostgreSQL locales, con cuentas de prueba | Las 19 mostraban la falla antes; ahora ninguna |
| Recorridos en navegador sobre el sitio compilado: administrador, técnico, cliente, público, contraseña y recuperación, WhatsApp | Sin errores |
| 93 vistas a 320, 412 y 768 px de ancho | Ninguna se desborda |
| Política de contenido | Un script insertado no corre, el envío a otro sitio se bloquea y la medición de velocidad funciona |

Las 19 comprobaciones no cubren toda la sección 2: el correo larguísimo se midió aparte y el resto se confirmó con las
pruebas automáticas o leyendo el código y la configuración anteriores. Las pruebas del servidor simulan la base.

**En producción**, sin ingresar a ninguna cuenta ni guardar nada:

- 14 direcciones del sitio a 360 y 1240 px: sin errores ni desbordes. Sin sesión, los tres paneles llevan a Ingresar.
- La API pide sesión en las rutas privadas, rechaza otros sitios, los JSON dañados y los envíos enormes, y ya no dice
  cuántos clientes tiene cada plan.
- El sitio responde con `X-Frame-Options`, `Referrer-Policy` y `Permissions-Policy`, y pasó a `spefiber.com`.
- El primer ingreso real (24 dic, 7:44 p. m.) quedó en Ingresos con la dirección de la persona, no con la de un
  intermediario.
- **No se ha probado allá** lo que exige una cuenta (paneles, permisos, tickets) ni el envío de correos.

## 5. Queda pendiente

- **Correos:** el plan gratis de Render bloquea el puerto de Gmail, así que no salen los de bienvenida ni los de
  recuperar contraseña, aunque la página diga que se enviaron. Cómo resolverlo: `DEPLOY.md`, «Correos en el plan gratis».
- El `.env` viejo sigue en el historial público. Sus claves no son las que usa hoy la copia local. Falta
  confirmar que producción tampoco las use y que la clave de correo anterior esté eliminada en la cuenta que la creó.
- **Decisiones del negocio:** los mensajes de los tickets se borran a los 7 días, también en tickets abiertos; el
  registro de ingresos guarda correo e IP sin fecha de borrado.
- **Aceptado:** el registro dice si un correo ya tiene cuenta, y cualquiera puede bloquear 15 minutos el ingreso de
  otra persona fallando 5 veces. Recuperar la contraseña quita el bloqueo.
