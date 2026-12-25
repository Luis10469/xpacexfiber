# Arquitectura de SpaceX Fiber

Esta guía describe la organización del código después de la reorganización del 19 de octubre de 2026. Es la referencia vigente para ubicar archivos y extender el proyecto. La estructura separa transporte HTTP, casos de uso y persistencia, conservando los contratos de la API y las pantallas existentes.

## Diseño general

El sistema tiene una SPA React, una API Express y una base PostgreSQL (Neon en producción; antes SQL Server, ver `docs/Migracion_PostgreSQL_2026-12-19.md`). La API sigue siendo un único proceso desplegable, organizado en módulos de negocio. La reorganización no introduce microservicios, un ORM ni otro motor de base de datos.

```mermaid
flowchart LR
  Pantallas[React features] --> Axios[shared/services/api.js]
  Axios --> Rutas[Rutas y middleware JWT/RBAC]
  Rutas --> Controlador[Controlador HTTP]
  Controlador --> Servicio[Servicio de negocio]
  Servicio --> Repositorio[Repositorio del módulo]
  Repositorio --> SQL[config/db.js y PostgreSQL]
  Servicio --> Correo[config/mail.js y plantillas]
  Job[Job de retención] --> Servicio
```

## Backend

Cada módulo vive en `backend/src/modules/<modulo>/`:

```text
clientes/
├── clientes.routes.js
├── clientes.controller.js
├── clientes.service.js
└── clientes.repository.js
```

| Archivo | Responsabilidad |
|---|---|
| `*.routes.js` | Método, ruta, autenticación y autorización por rol |
| `*.controller.js` | Leer `req`, invocar el servicio y convertir el resultado o error a HTTP |
| `*.service.js` | Validaciones, decisiones del negocio y coordinación de operaciones |
| `*.repository.js` | SQL parametrizado, filtros de filas y acceso a datos mediante `query()` |
| `*.policy.js` | Políticas reutilizadas por más de una capa del mismo módulo |

Los controladores no consultan SQL. Los servicios no reciben `req` o `res` ni importan la conexión. Los repositorios no importan servicios ni controladores. La restricción de propiedad se conserva en las consultas de clientes, tickets, facturas y notificaciones, usando la identidad proveniente del JWT.

Los errores de negocio explícitos se representan con `errors/AppError.js`. Los controladores conservan los códigos y formatos públicos existentes. Algunos módulos heredados aún usan `Error` y responden 500 en determinadas validaciones; esta reorganización no cambia esos contratos.

### Módulos y rutas base

| Módulo | Ruta base | Alcance |
|---|---|---|
| `auth` | `/api/auth` | Login, registro y recuperación de contraseña |
| `usuarios` | `/api/usuarios` | Usuarios y conversión a cliente |
| `clientes` | `/api/clientes` | Servicio, plan, zona, suspensión y fecha de instalación |
| `planes` | `/api/planes` | Catálogo y administración de planes |
| `zonas` | `/api/zonas` | Zonas públicas y administración |
| `dashboard` | `/api/dashboard` | Contadores administrativos |
| `loginLogs` | `/api/login-logs` | Registro y consulta de accesos |
| `tickets` | `/api/tickets` | Tickets, mensajes, historial y retención |
| `facturas` | `/api/facturas` | Publicación, consulta, estado, PDF, envío por correo y enlace público de facturas |
| `noticias` | `/api/noticias` | Publicación y notificaciones por destinatario |
| `reportes` | `/api/reportes` | Indicadores y series para gráficas |

`routes/index.js` monta estos módulos. `app.js` configura Express, CORS, JSON y la ruta raíz. `server.js` conecta la base de datos, inicia las tareas y abre el puerto. Importar `app.js` no ejecuta la retención ni abre una conexión SQL por sí solo.

La relación entre usuarios y clientes es explícita en la base: `clientes.usuario_id` referencia a `usuarios`. El registro público actual crea también un cliente inicial sin plan ni zona; la administración permite crear usuarios y convertirlos después en clientes. Se conservan ambos flujos.

### Persistencia e infraestructura

`config/db.js` exporta `connectDB`, `getPool` y `query`; selecciona conexión Windows/ODBC o SQL auth según `DB_TRUSTED_CONNECTION`. Las consultas usan parámetros `@paramN`. Los filtros y órdenes construidos en código permanecen dentro de los repositorios.

`config/mail.js` conserva el transporte Nodemailer y los adjuntos de `templates/assets`. Las plantillas no se trasladaron, para conservar las rutas de las imágenes.

`jobs/ticketRetention.job.js` programa la retención; `modules/tickets/ticketRetention.service.js` coordina el resumen y la purga; `ticketRetention.repository.js` contiene sus consultas. La política existente es siete días por antigüedad del mensaje, independientemente del estado del ticket, con ejecución al iniciar y cada 24 horas. El planificador sigue siendo local al proceso, sin coordinación entre múltiples instancias.

## Frontend

```text
frontend/src/
├── app/
│   ├── App.jsx                # Árbol de rutas públicas, cliente y administrador
│   ├── layouts/
│   └── components/            # Navbar y Sidebar
├── features/
│   ├── auth/                  # Login, registro, recuperación, contexto e inactividad
│   ├── clientes/
│   ├── usuarios/
│   ├── planes/
│   ├── zonas/
│   ├── tickets/               # pages, components, hooks y services
│   ├── facturacion/
│   ├── noticias/
│   ├── notificaciones/
│   ├── reportes/
│   ├── auditoria/
│   ├── dashboard/
│   ├── servicio/
│   └── public/
├── shared/
│   ├── components/            # UI, formularios, modales, footer y fondo
│   ├── hooks/
│   └── services/api.js        # Axios y encabezado Bearer
├── main.jsx
└── index.css
```

`app` compone funcionalidades y navegación. `features` agrupa código del negocio. `shared` contiene piezas genéricas y no importa desde `features` ni `app`. Una funcionalidad no depende de `app`; las dependencias entre funcionalidades existentes, como el consumo del contexto de autenticación, se mantienen explícitas.

Las páginas administrativas y del cliente se distinguen por nombres como `AdminTickets.jsx` y `ClienteTickets.jsx`. Las URL del navegador permanecen iguales. Se conserva un solo hook de tickets en `features/tickets/hooks/useTickets.js`, con su cliente HTTP en `features/tickets/services/ticketService.js`.

La sesión sigue usando `AuthContext` y `localStorage`. Los layouts comprueban el perfil para navegación y la API valida JWT y roles para proteger datos. Las notificaciones y el chat conservan sus mecanismos de polling; no se introdujeron WebSockets.

## Incorporar una funcionalidad

1. Crear el directorio del módulo backend y sus rutas, controlador, servicio y repositorio.
2. Registrar el router en `backend/src/routes/index.js` y establecer autenticación y roles en cada ruta.
3. Mantener el SQL dentro del repositorio y pasar al servicio valores explícitos, sin objetos de Express.
4. Agrupar páginas, componentes y hooks en `frontend/src/features/<funcionalidad>` y componer sus rutas en `app/App.jsx`.
5. Añadir pruebas del comportamiento relevante; ejecutar `npm run verify` antes de integrar.

## Validación y límites

`scripts/check-architecture.mjs` comprueba imports locales, mayúsculas de rutas, dependencias declaradas, ciclos y dirección de capas. También comprueba la sintaxis JavaScript del backend. El build de Vite valida los módulos JSX utilizados por la aplicación.

Las pruebas HTTP utilizan el runner nativo de Node y mocks de módulos para SQL, correo y dotenv. La bandera experimental de mocking está encapsulada en `npm test`. Las pruebas no importan `server.js`, no leen secretos locales y no modifican registros reales. Documentación del runner: <https://nodejs.org/docs/latest-v24.x/api/test.html>.

La separación de archivos no valida por sí sola la ejecución de SQL Server, el correo real ni producción. Tampoco agrega transacciones donde antes había varias consultas independientes. La atomicidad de facturación, registro, noticias y operaciones de tickets requiere un trabajo posterior con pruebas de fallo y concurrencia.

## Deuda técnica que permanece

- Los scripts SQL históricos mezclan etapas de MySQL y SQL Server. No se encontraron definiciones de `login_logs`, `auditoria_clientes`, `intentos_fallidos` y `bloqueado_hasta` en los scripts versionados, aunque el código los utiliza. Resuelto el 19 dic 2026: `database/postgres/001_esquema.sql` las define y se probó desde cero.
- La recuperación de contraseña todavía construye un enlace a `localhost:5173`; parametrizarlo requiere un cambio funcional aparte.
- El JWT sigue almacenado en `localStorage`; no hay revocación centralizada de sesiones.
- La retención sigue realizando resumen y borrado en operaciones separadas y se inicia por cada proceso del servidor.
- El bundle del frontend conserva la advertencia de Vite por superar 500 kB. La carga diferida por rutas se puede abordar por separado.
- El medidor de velocidad es una simulación y la facturación mensual automática continúa sin activarse.
