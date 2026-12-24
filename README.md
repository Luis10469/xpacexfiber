# SpaceX Fiber

Proyecto académico de gestión de servicios de internet para el SENA, también identificado como WiFiConnect en documentos históricos. Incluye portal público y paneles de administración, técnico y cliente.

El proyecto usa React 18, Vite y Tailwind en el frontend, una API REST con Node.js y Express, y PostgreSQL (Neon en producción). El backend es un monolito organizado por módulos de negocio.

## Documentación vigente

- [Arquitectura y reglas de dependencias](docs/ARQUITECTURA.md).
- [Registro de reorganización y validación](docs/REORGANIZACION_2026-10-19.md).
- [Configuración de despliegue](docs/DEPLOY.md).

Los documentos Word, PDF y las bitácoras anteriores describen etapas históricas. Sus rutas de archivos, referencias a MySQL y estados de implementación pueden diferir del código actual. Para ubicar archivos, usar la guía de arquitectura.

## Estructura

```text
APP/
├── backend/
│   ├── src/
│   │   ├── modules/        # 13 módulos: rutas, controladores, servicios y repositorios
│   │   ├── config/         # PostgreSQL y correo
│   │   ├── middleware/     # JWT, roles y límites de intentos
│   │   ├── errors/         # Errores de aplicación
│   │   ├── jobs/           # Planificación de tareas
│   │   ├── routes/         # Composición de la API
│   │   ├── templates/      # Correo y sus imágenes
│   │   ├── utils/
│   │   ├── app.js          # Aplicación Express, sin abrir puerto
│   │   └── server.js       # Conexión, tareas y escucha HTTP
│   └── test/               # Pruebas HTTP con SQL y correo simulados
├── frontend/src/
│   ├── app/                # Rutas, layouts y navegación
│   ├── features/           # Páginas, componentes y hooks por funcionalidad
│   ├── shared/             # Componentes genéricos y cliente Axios
│   └── main.jsx
├── database/               # Scripts SQL y migraciones existentes
├── docs/
└── scripts/                # Verificación de arquitectura
```

## Preparación local

Repositorio: <https://github.com/Luis10469/xpacexfiber.git>.

Usar Node.js 24 para desarrollo y pruebas (`.nvmrc`). Cada aplicación conserva su propio `package.json` y `package-lock.json`; no se usan npm workspaces.

```powershell
npm --prefix backend ci
npm --prefix frontend ci

if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
```

Completar las variables privadas de `backend/.env`, en especial `DATABASE_URL` (PostgreSQL local o Neon). En una base vacía: `npm run db:esquema` y luego `npm run crear-admin` (ver `docs/DEPLOY.md`).

El esquema debe estar preparado antes de iniciar la API. Los scripts históricos no constituyen todavía una instalación completa y automatizada desde cero; revisar las diferencias descritas en la guía de arquitectura antes de aplicar SQL.

**Operación existente:** al iniciar `server.js`, se ejecuta una limpieza de mensajes de tickets con más de siete días y se programa cada 24 horas. También alcanza tickets abiertos. Usar una base de desarrollo para ejecutar el servidor durante pruebas.

En dos terminales, desde la raíz:

```powershell
npm run dev:backend
```

```powershell
npm run dev:frontend
```

Frontend: `http://localhost:5173`. API: `http://localhost:4000/api`. `VITE_API_URL` configura el destino de Axios.

El servidor de desarrollo del sitio solo atiende a este computador. Para verlo un momento desde un celular en el mismo wifi, y solo en una red de confianza:

```powershell
$env:VITE_API_URL="/api"; npm --prefix frontend run dev -- --host
```

## Verificación

```powershell
npm run verify
```

Ejecuta la revisión de imports y capas, las pruebas del backend y la compilación del frontend. También se pueden ejecutar por separado:

```powershell
npm run check:architecture
npm test
npm run build
```

Las pruebas cargan `app.js`, simulan la base de datos y el correo, y no leen `.env` ni ejecutan `server.js`. Validan contratos HTTP y regresiones con datos en memoria; no verifican producción ni la ejecución real de las consultas SQL.

## Módulos

Autenticación y recuperación de contraseña; usuarios; clientes y servicio contratado; planes; zonas; dashboard; auditoría de accesos; tickets con mensajes; noticias y notificaciones; reportes; facturación manual con sugerencias y control de duplicados.

La facturación mensual automática permanece sin activar. El medidor de velocidad del portal del cliente mide de verdad, contra los servidores de Cloudflare.

## Autoría

Luis Villa — proyecto académico de Análisis y Desarrollo de Software.
