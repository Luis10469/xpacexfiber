# Revisión de seguridad de toda la app: SPEFIBER internet

**Fecha:** 24 de diciembre de 2026
**Rama:** `feature/rediseno-spefiber` (cambios locales, sin publicar)
**Alcance:** API, sitio, librerías, archivos del repositorio y su historial. De producción solo se leyeron
las cabeceras públicas; no se tocó Render ni Neon.
**Continúa:** `Seguridad_Requisitos_Minimos_2026-12-19.md`

## 1. Resumen

Se corrigieron 7 fallas graves (2.1), 11 puntos medios y menores (2.2) y las librerías con fallas conocidas (2.3).
La sección 4 dice cómo se comprobó. **Producción sigue con la versión anterior** hasta que se publique esta rama.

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

## 3. Compatibilidad y riesgos

- **Al publicar, todos deben ingresar otra vez**, y los enlaces de recuperación ya enviados dejan de servir: los
  tokens viejos no llevan la huella.
- No hay migración nueva. Sigue pendiente la `003` en Neon, de antes.
- `vite`, `react-router-dom` y `nodemailer` subieron de versión mayor. Por eso se repitieron todos los recorridos en
  navegador sobre el sitio ya compilado y se probó el envío contra un servidor de correo local.
- **Para volver atrás:** revertir los commits de esta fecha y ejecutar `npm ci` en `backend` y `frontend`. La base no
  cambia y las sesiones abiertas seguirían sirviendo: según su código, la versión anterior acepta los tokens nuevos.

## 4. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| Pruebas del servidor | 202 de 202. De las 60 nuevas, 58 se vieron fallar antes del arreglo |
| Pruebas del sitio | 20 de 20 |
| 19 comprobaciones contra el servidor y PostgreSQL locales, con cuentas de prueba | Las 19 mostraban la falla antes; ahora ninguna |
| Recorridos en navegador sobre el sitio compilado: administrador, técnico, cliente, público, contraseña y recuperación, WhatsApp | Sin errores |
| 93 vistas a 320, 412 y 768 px de ancho | Ninguna se desborda |
| Política de contenido | Un script insertado no corre, el envío a otro sitio se bloquea y la medición de velocidad funciona |

Las 19 comprobaciones no cubren toda la sección 2: el correo larguísimo se midió aparte y el resto se confirmó con las
pruebas automáticas o leyendo el código y la configuración anteriores. Las pruebas del servidor simulan la base. Nada
de esto se ha verificado en producción.

## 5. Queda pendiente

- **Publicar.** Hasta entonces, producción tiene estas fallas.
- Poner las cabeceras del sitio en Render y comprobar en Ingresos que salga la IP real (`DEPLOY.md`, secciones 2 y 4).
- El `.env` viejo sigue en el historial público. Sus claves no son las que usa hoy la copia local. Falta
  confirmar que producción tampoco las use y que la clave de correo anterior esté eliminada en la cuenta que la creó.
- **Decisiones del negocio:** los mensajes de los tickets se borran a los 7 días, también en tickets abiertos; el
  registro de ingresos guarda correo e IP sin fecha de borrado.
- **Aceptado:** el registro dice si un correo ya tiene cuenta, y cualquiera puede bloquear 15 minutos el ingreso de
  otra persona fallando 5 veces. Recuperar la contraseña quita el bloqueo.
